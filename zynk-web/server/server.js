/* Zynk server: static site + accounts API. No dependencies (Node 18+).
   Run:  node server/server.js        (PORT=3000, DATA_DIR=server/data by default)
   Data is a JSON file. Fine for a pilot; move to a real database before you have thousands of users. */
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const DB_FILE = path.join(DATA_DIR, "db.json");
const PORT = +process.env.PORT || 3000;
const SECURE = process.env.COOKIE_SECURE === "1"; // set to 1 behind HTTPS
const SESSION_DAYS = 30;
const THEMES = ["#16171a", "#1f2a44", "#2b4c7e", "#2f5d50", "#6b2737", "#8a6d46"];
const PLATFORMS = new Set(["whatsapp","instagram","facebook","tiktok","linkedin","x","youtube","telegram","viber","messenger","snapchat","threads","pinterest","github","behance","dribbble","medium","discord","spotify","calendly","paypal","googlemaps","google"]);
const USER_RE = /^[a-z0-9][a-z0-9-]{2,29}$/;
const RESERVED = new Set(["api", "admin", "login", "signup", "dashboard", "u", "p", "pricing", "about", "cards", "solutions", "zynk", "www", "help", "support"]);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8" };

/* ---------- tiny JSON database ---------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { users: {}, sessions: {} };
try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch (e) { if (e.code !== "ENOENT") throw e; }
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
    fs.renameSync(tmp, DB_FILE); // atomic replace
  }, 50);
}
module.exports = { db, save, DB_FILE };

/* ---------- helpers ---------- */
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString("hex");
const send = (res, code, obj, headers = {}) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }); res.end(JSON.stringify(obj)); };
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const safeUrl = (u) => { u = String(u || "").trim(); if (!u) return ""; if (!/^[a-z]+:/i.test(u)) u = "https://" + u; return /^https?:\/\//i.test(u) ? u : ""; };
function blankProfile(name) { return { name: str(name, 40), headline: "", company: "", location: "", bio: "", phone: "", email: "", theme: THEMES[0], layout: "classic", photo: "", cover: "", socials: [], links: [], gallery: [], exchange: true }; }
const isImg = (v, max) => typeof v === "string" && v.length <= max && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
function cleanProfile(p = {}) {
  return {
    name: str(p.name, 40).trim(), headline: str(p.headline, 60), company: str(p.company, 60), location: str(p.location, 60), bio: str(p.bio, 300),
    phone: str(p.phone, 20), email: str(p.email, 80),
    theme: THEMES.includes(p.theme) ? p.theme : THEMES[0], layout: ["classic", "cover", "split"].includes(p.layout) ? p.layout : "classic",
    photo: isImg(p.photo, 260000) ? p.photo : "", cover: isImg(p.cover, 420000) ? p.cover : "", exchange: p.exchange !== false,
    socials: (Array.isArray(p.socials) ? p.socials : []).slice(0, 24).filter((x) => x && PLATFORMS.has(x.k) && str(x.v, 200).trim()).map((x) => ({ k: x.k, v: str(x.v, 200).trim() })),
    links: (Array.isArray(p.links) ? p.links : []).slice(0, 8).map((l) => ({ label: str(l && l.label, 30).trim(), url: safeUrl(str(l && l.url, 200)) })).filter((l) => l.label && l.url),
    gallery: (Array.isArray(p.gallery) ? p.gallery : []).filter((g) => isImg(g, 320000)).slice(0, 6),
  };
}
const stats = (u) => (u.stats = u.stats || { views: u.views || 0, saves: 0, clicks: {}, daily: {} });
const pub = (u) => ({ username: u.username, login: u.login, plan: u.plan, profile: Object.assign(blankProfile(""), u.profile), orders: u.orders || [], leads: u.leads || [], stats: stats(u), created: u.created });

function cookies(req) { const out = {}; (req.headers.cookie || "").split(";").forEach((c) => { const i = c.indexOf("="); if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim()); }); return out; }
function sessionUser(req) {
  const t = cookies(req).zynk_session; if (!t) return null;
  const s = db.sessions[crypto.createHash("sha256").update(t).digest("hex")];
  if (!s || s.expires < Date.now()) return null;
  return db.users[s.username] || null;
}
function startSession(res, username) {
  const token = crypto.randomBytes(32).toString("base64url");
  db.sessions[crypto.createHash("sha256").update(token).digest("hex")] = { username, expires: Date.now() + SESSION_DAYS * 864e5 };
  save();
  res.setHeader("Set-Cookie", `zynk_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${SECURE ? "; Secure" : ""}`);
}
function endSession(req, res) {
  const t = cookies(req).zynk_session; if (t) { delete db.sessions[crypto.createHash("sha256").update(t).digest("hex")]; save(); }
  res.setHeader("Set-Cookie", `zynk_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${SECURE ? "; Secure" : ""}`);
}
function body(req, limit = 32 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0, chunks = [];
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(Object.assign(new Error("Request too large."), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {}); } catch { reject(Object.assign(new Error("Invalid JSON."), { status: 400 })); } });
    req.on("error", reject);
  });
}
/* simple login rate limit: 10 failed attempts per IP per 15 minutes */
const fails = new Map();
/* generic per-key rate limiter for public endpoints */
const hits = new Map();
function tooMany(key, max, ms) { const now = Date.now(), h = hits.get(key); if (!h || now - h.t > ms) { hits.set(key, { n: 1, t: now }); return false; } return ++h.n > max; }
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (now - v.t > 3600e3) hits.delete(k); }, 600e3).unref();
function limited(ip) { const f = fails.get(ip); return f && f.n >= 10 && Date.now() - f.t < 15 * 60e3; }
function failed(ip) { const f = fails.get(ip); if (!f || Date.now() - f.t > 15 * 60e3) fails.set(ip, { n: 1, t: Date.now() }); else f.n++; }

/* ---------- API ---------- */
async function apiRoute(req, res, url) {
  const p = url.pathname, m = req.method, ip = req.socket.remoteAddress;
  if (m !== "GET" && m !== "HEAD") { // CSRF guard: JSON-only + same-origin
    if (!(req.headers["content-type"] || "").startsWith("application/json") && p !== "/api/logout") return send(res, 415, { error: "Send JSON." });
    const origin = req.headers.origin; if (origin && new URL(origin).host !== req.headers.host) return send(res, 403, { error: "Cross-site request blocked." });
  }
  if (p === "/api/health") return send(res, 200, { ok: true, app: "zynk" });

  if (p === "/api/signup" && m === "POST") {
    const d = await body(req);
    const name = str(d.name, 40).trim(), login = str(d.login, 80).trim().toLowerCase(), username = str(d.username, 30).toLowerCase().trim(), pw = String(d.password || "");
    if (!name) return send(res, 400, { error: "Add your name." });
    if (!/^\S+@\S+\.\S+$/.test(login) && !/^\+?\d[\d\s-]{8,}$/.test(login)) return send(res, 400, { error: "Enter a valid email address or mobile number." });
    if (!USER_RE.test(username) || RESERVED.has(username)) return send(res, 400, { error: "Your link needs 3–30 letters, numbers or dashes, and can't be a reserved word." });
    if (pw.length < 8 || pw.length > 200) return send(res, 400, { error: "Use a password with at least 8 characters." });
    if (db.users[username]) return send(res, 409, { error: "That link is taken. Try another one." });
    if (Object.values(db.users).some((u) => u.login === login)) return send(res, 409, { error: "An account with that email or mobile already exists. Log in instead." });
    const salt = crypto.randomBytes(16).toString("hex");
    db.users[username] = { username, login, salt, hash: hashPw(pw, salt), plan: "free", wants: ["free", "pro", "business"].includes(d.plan) ? d.plan : "free", profile: blankProfile(name), orders: [], leads: [], stats: { views: 0, saves: 0, clicks: {}, daily: {} }, created: new Date().toISOString() };
    startSession(res, username);
    return send(res, 201, { user: pub(db.users[username]) });
  }
  if (p === "/api/login" && m === "POST") {
    if (limited(ip)) return send(res, 429, { error: "Too many attempts. Wait 15 minutes and try again." });
    const d = await body(req), login = str(d.login, 80).trim().toLowerCase();
    const u = db.users[login] || Object.values(db.users).find((x) => x.login === login);
    const ok = u && crypto.timingSafeEqual(Buffer.from(hashPw(String(d.password || ""), u.salt), "hex"), Buffer.from(u.hash, "hex"));
    if (!ok) { failed(ip); return send(res, 401, { error: "Email, mobile or password is incorrect." }); }
    fails.delete(ip); startSession(res, u.username);
    return send(res, 200, { user: pub(u) });
  }
  if (p === "/api/logout" && m === "POST") { endSession(req, res); return send(res, 200, { ok: true }); }

  const pm = p.match(/^\/api\/u\/([a-z0-9-]+)$/);
  if (pm && m === "GET") {
    const u = db.users[pm[1].toLowerCase()];
    if (!u) return send(res, 404, { error: "Profile not found." });
    const st = stats(u), day = new Date().toISOString().slice(0, 10);
    if (!tooMany("v:" + ip + ":" + u.username, 30, 600e3)) {
      st.views++; st.daily[day] = (st.daily[day] || 0) + 1;
      const keys = Object.keys(st.daily).sort(); while (keys.length > 60) delete st.daily[keys.shift()];
      save();
    }
    return send(res, 200, { profile: { username: u.username, plan: u.plan, profile: Object.assign(blankProfile(""), u.profile) } });
  }
  const em = p.match(/^\/api\/u\/([a-z0-9-]+)\/(event|lead)$/);
  if (em && m === "POST") {
    const u = db.users[em[1].toLowerCase()];
    if (!u) return send(res, 404, { error: "Profile not found." });
    const d = await body(req, 4096);
    if (em[2] === "event") {
      const k = str(d.k, 40);
      if (!/^(save|call|email|[a-z]{1,15}|link:.{1,30})$/.test(k)) return send(res, 400, { error: "Unknown event." });
      if (tooMany("e:" + ip + ":" + u.username, 60, 600e3)) return send(res, 200, { ok: true });
      const st = stats(u); if (k === "save") st.saves++; else if (Object.keys(st.clicks).length < 60 || st.clicks[k]) st.clicks[k] = (st.clicks[k] || 0) + 1;
      save(); return send(res, 200, { ok: true });
    }
    if (u.profile && u.profile.exchange === false) return send(res, 403, { error: "This profile isn't accepting contact details." });
    if (tooMany("l:" + ip, 5, 600e3)) return send(res, 429, { error: "Too many submissions. Try again in a few minutes." });
    const lead = { id: "L" + crypto.randomBytes(5).toString("hex"), name: str(d.name, 60).trim(), contact: str(d.contact, 80).trim(), note: str(d.note, 300).trim(), created: new Date().toISOString() };
    if (!lead.name || !lead.contact) return send(res, 400, { error: "Add your name and a phone number or email." });
    u.leads = u.leads || []; u.leads.unshift(lead); u.leads.length = Math.min(u.leads.length, 500); save();
    return send(res, 201, { ok: true });
  }

  const me = sessionUser(req);
  if (p === "/api/me" && m === "GET") return me ? send(res, 200, { user: pub(me) }) : send(res, 401, { error: "Not logged in." });
  if (!me) return send(res, 401, { error: "Your session has ended. Log in again." });
  if (p === "/api/leads/delete" && m === "POST") {
    const d = await body(req); me.leads = (me.leads || []).filter((l) => l.id !== d.id); save();
    return send(res, 200, { user: pub(me) });
  }
  if (p === "/api/profile" && m === "PUT") {
    const d = await body(req, 3 * 1024 * 1024); const prof = cleanProfile(d.profile);
    if (!prof.name) return send(res, 400, { error: "Add your name before saving." });
    me.profile = prof; save();
    return send(res, 200, { user: pub(me) });
  }
  if (p === "/api/orders" && m === "POST") {
    const d = await body(req);
    if ((me.orders || []).filter((o) => o.status === "requested").length >= 10) return send(res, 429, { error: "You have 10 open requests. We'll be in touch soon." });
    const type = d.type === "pro" ? "pro" : "card";
    if (type === "card" && (!str(d.address, 200).trim() || !str(d.phone, 20).trim())) return send(res, 400, { error: "Add a delivery address and a phone number." });
    me.orders = me.orders || [];
    me.orders.unshift({ id: "ZK" + crypto.randomBytes(4).toString("hex").toUpperCase(), type, material: type === "card" ? str(d.material, 60) : "", qty: Math.min(200, Math.max(1, parseInt(d.qty, 10) || 1)), address: str(d.address, 200), phone: str(d.phone, 20), status: "requested", created: new Date().toISOString() });
    save();
    return send(res, 201, { user: pub(me) });
  }
  return send(res, 404, { error: "Not found." });
}

/* ---------- static files ---------- */
function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  const um = p.match(/^\/u\/([a-z0-9-]+)\/?$/i);
  if (um) p = "/p.html"; // public profile: /u/<name>
  if (p === "/") p = "/index.html";
  const file = path.resolve(ROOT, "." + p);
  const ext = path.extname(file).toLowerCase();
  if (!file.startsWith(ROOT + path.sep) || file.startsWith(path.join(ROOT, "server") + path.sep) || !TYPES[ext] || path.basename(file).startsWith(".")) return notFound(res);
  fs.readFile(file, (err, buf) => {
    if (err) return notFound(res);
    if (um) buf = Buffer.from(buf.toString("utf8").replace("<head>", '<head>\n<base href="/">')); // assets resolve from site root under /u/<name>
    res.writeHead(200, { "Content-Type": TYPES[ext], "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" });
    res.end(req.method === "HEAD" ? undefined : buf);
  });
}
function notFound(res) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("Not found"); }

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://" + (req.headers.host || "localhost"));
  try {
    if (url.pathname.startsWith("/api/")) return await apiRoute(req, res, url);
    if (req.method !== "GET" && req.method !== "HEAD") return notFound(res);
    serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : "Server error. Try again." });
    if (!e.status) console.error(e);
  }
});
if (require.main === module) server.listen(PORT, () => console.log(`Zynk running at http://localhost:${PORT}`));
