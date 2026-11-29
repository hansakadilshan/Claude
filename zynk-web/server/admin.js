/* Zynk admin CLI (run while the server is stopped, or restart the server afterwards).
   node server/admin.js list
   node server/admin.js orders
   node server/admin.js set-plan <username> <free|pro|card>
   node server/admin.js order-status <username> <orderId> <requested|paid|printing|shipped|active> */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const DB_FILE = path.join(path.resolve(process.env.DATA_DIR || path.join(__dirname, "data")), "db.json");
let db; try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch { console.log("No data yet. Start the server and create an account first."); process.exit(0); }
const write = () => { fs.writeFileSync(DB_FILE + ".tmp", JSON.stringify(db, null, 1)); fs.renameSync(DB_FILE + ".tmp", DB_FILE); };
const [cmd, a, b, c] = process.argv.slice(2);

if (cmd === "list") {
  console.table(Object.values(db.users).map((u) => ({ username: u.username, login: u.login, plan: u.plan, wants: u.wants, views: (u.stats && u.stats.views) || u.views || 0, leads: (u.leads || []).length, orders: (u.orders || []).length, created: u.created.slice(0, 10) })));
} else if (cmd === "orders") {
  const rows = []; Object.values(db.users).forEach((u) => (u.orders || []).forEach((o) => rows.push({ username: u.username, id: o.id, type: o.type, item: o.material, qty: o.qty, phone: o.phone, address: o.address, status: o.status, date: o.created.slice(0, 10) })));
  console.table(rows);
} else if (cmd === "set-plan" && db.users[a] && ["free", "pro", "card"].includes(b)) {
  db.users[a].plan = b; write(); console.log(`${a} is now on ${b}.`);
} else if (cmd === "order-status" && db.users[a]) {
  const o = (db.users[a].orders || []).find((x) => x.id === b); if (!o || !c) { console.log("Order not found."); process.exit(1); }
  o.status = c; write(); console.log(`Order ${b} is now ${c}.`);
} else {
  console.log("Usage:\n  node server/admin.js list\n  node server/admin.js orders\n  node server/admin.js set-plan <username> <free|pro|card>\n  node server/admin.js order-status <username> <orderId> <status>");
}
