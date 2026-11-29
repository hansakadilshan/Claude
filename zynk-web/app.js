/* Zynk app layer: accounts, profiles, contacts, stats, social platforms, QR.
   Uses the Node server (server/server.js) when /api/health answers.
   Otherwise (static hosting, file://, previews) runs in demo mode, storing data in this browser only. */
(function(){
  var Z=window.Zynk={};
  /* profile accent colours: deliberately muted so every profile looks professional */
  Z.THEMES=[["#16171a","Graphite"],["#1f2a44","Midnight"],["#2b4c7e","Navy"],["#2f5d50","Forest"],["#6b2737","Burgundy"],["#8a6d46","Bronze"]];
  var THEME_HEX=Z.THEMES.map(function(t){return t[0]});
  Z.LAYOUTS=[["classic","Classic"],["cover","Cover photo"],["split","Split"]];
  var USER_RE=/^[a-z0-9][a-z0-9-]{2,29}$/;
  var RESERVED=["api","admin","login","signup","dashboard","u","p","pricing","about","cards","solutions","zynk","www","help","support"];

  /* ---------- social platforms: quick-add buttons ---------- */
  var h=function(pre){return function(v){return pre+v.replace(/^@/,"")}};
  var digits=function(v){var d=v.replace(/\D/g,"");if(d.charAt(0)==="0")d="94"+d.slice(1);return d};
  Z.PLATFORMS=[
    {k:"whatsapp",n:"WhatsApp",ph:"07X XXX XXXX",pre:"",url:function(v){return "https://wa.me/"+digits(v)}},
    {k:"instagram",n:"Instagram",ph:"username",pre:"instagram.com/",url:h("https://instagram.com/")},
    {k:"facebook",n:"Facebook",ph:"page or username",pre:"facebook.com/",url:h("https://facebook.com/")},
    {k:"tiktok",n:"TikTok",ph:"username",pre:"tiktok.com/@",url:h("https://www.tiktok.com/@")},
    {k:"linkedin",n:"LinkedIn",ph:"profile name",pre:"linkedin.com/in/",url:h("https://www.linkedin.com/in/")},
    {k:"x",n:"X",ph:"username",pre:"x.com/",url:h("https://x.com/")},
    {k:"youtube",n:"YouTube",ph:"channel handle",pre:"youtube.com/@",url:h("https://www.youtube.com/@")},
    {k:"telegram",n:"Telegram",ph:"username",pre:"t.me/",url:h("https://t.me/")},
    {k:"viber",n:"Viber",ph:"07X XXX XXXX",pre:"",url:function(v){return "viber://chat?number=%2B"+digits(v)}},
    {k:"messenger",n:"Messenger",ph:"page or username",pre:"m.me/",url:h("https://m.me/")},
    {k:"snapchat",n:"Snapchat",ph:"username",pre:"snapchat.com/add/",url:h("https://www.snapchat.com/add/")},
    {k:"threads",n:"Threads",ph:"username",pre:"threads.net/@",url:h("https://www.threads.net/@")},
    {k:"pinterest",n:"Pinterest",ph:"username",pre:"pinterest.com/",url:h("https://www.pinterest.com/")},
    {k:"github",n:"GitHub",ph:"username",pre:"github.com/",url:h("https://github.com/")},
    {k:"behance",n:"Behance",ph:"username",pre:"behance.net/",url:h("https://www.behance.net/")},
    {k:"dribbble",n:"Dribbble",ph:"username",pre:"dribbble.com/",url:h("https://dribbble.com/")},
    {k:"medium",n:"Medium",ph:"username",pre:"medium.com/@",url:h("https://medium.com/@")},
    {k:"discord",n:"Discord",ph:"invite link",pre:"",url:null},
    {k:"spotify",n:"Spotify",ph:"profile or playlist link",pre:"",url:null},
    {k:"calendly",n:"Calendly",ph:"username",pre:"calendly.com/",url:h("https://calendly.com/")},
    {k:"paypal",n:"PayPal",ph:"username",pre:"paypal.me/",url:h("https://paypal.me/")},
    {k:"googlemaps",n:"Location",ph:"Google Maps link",pre:"",url:null},
    {k:"google",n:"Google review",ph:"review link",pre:"",url:null}
  ];
  Z.platform=function(k){for(var i=0;i<Z.PLATFORMS.length;i++)if(Z.PLATFORMS[i].k===k)return Z.PLATFORMS[i];return null};
  Z.socialUrl=function(s){var p=Z.platform(s.k),v=String(s.v||"").trim();if(!p||!v)return "";
    if(/^https?:\/\//i.test(v))return v; if(!p.url)return Z.safeUrl(v);
    if(/^(www\.)?[a-z0-9-]+\.[a-z]{2,}\//i.test(v))return "https://"+v; return p.url(v)};

  /* ---------- helpers ---------- */
  Z.el=function(tag,attrs,text){var e=document.createElement(tag);if(attrs)for(var k in attrs){if(k==="class")e.className=attrs[k];else e.setAttribute(k,attrs[k])}if(text!=null)e.textContent=text;return e};
  Z.icon=function(id,cls){var s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("aria-hidden","true");if(cls)s.setAttribute("class",cls);var u=document.createElementNS("http://www.w3.org/2000/svg","use");u.setAttribute("href","#"+id);s.appendChild(u);return s};
  Z.initials=function(n){return String(n||"").trim().split(/\s+/).slice(0,2).map(function(w){return w.charAt(0)}).join("").toUpperCase()||"Z"};
  Z.safeUrl=function(u){u=String(u||"").trim();if(!u)return "";if(!/^[a-z]+:/i.test(u))u="https://"+u;return /^https?:\/\//i.test(u)?u:""};
  Z.cleanUser=function(u){return String(u||"").toLowerCase().trim().replace(/[^a-z0-9-]/g,"")};
  Z.validUser=function(u){return USER_RE.test(u)&&RESERVED.indexOf(u)<0};
  Z.blankProfile=function(name){return {name:name||"",headline:"",company:"",location:"",bio:"",phone:"",email:"",theme:THEME_HEX[0],layout:"classic",photo:"",cover:"",socials:[],links:[],gallery:[],exchange:true}};
  var isImg=function(v,max){return typeof v==="string"&&/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(v)&&v.length<=max};
  function sanitizeProfile(p){
    p=p||{}; var s=function(v,n){return String(v||"").slice(0,n)};
    return {name:s(p.name,40).trim(),headline:s(p.headline,60),company:s(p.company,60),location:s(p.location,60),bio:s(p.bio,300),phone:s(p.phone,20),email:s(p.email,80),
      theme:THEME_HEX.indexOf(p.theme)>=0?p.theme:THEME_HEX[0], layout:["classic","cover","split"].indexOf(p.layout)>=0?p.layout:"classic",
      photo:isImg(p.photo,260000)?p.photo:"", cover:isImg(p.cover,420000)?p.cover:"", exchange:p.exchange!==false,
      socials:(p.socials||[]).slice(0,24).filter(function(x){return Z.platform(x.k)&&String(x.v||"").trim()}).map(function(x){return {k:x.k,v:s(x.v,200).trim()}}),
      links:(p.links||[]).slice(0,8).map(function(l){return {label:s(l.label,30).trim(),url:s(l.url,200).trim()}}).filter(function(l){return l.label&&Z.safeUrl(l.url)}),
      gallery:(p.gallery||[]).filter(function(g){return isImg(g,320000)}).slice(0,6)};
  }
  Z.sanitizeProfile=sanitizeProfile;
  function validateSignup(d,u,login){
    if(!String(d.name||"").trim()) return "Add your name.";
    if(!login) return "Add your email or mobile number.";
    if(!/^\S+@\S+\.\S+$/.test(login)&&!/^\+?\d[\d\s-]{8,}$/.test(login)) return "Enter a valid email address or mobile number.";
    if(!Z.validUser(u)) return "Your link needs 3–30 letters, numbers or dashes, and can't be a reserved word.";
    if(String(d.password||"").length<8) return "Use a password with at least 8 characters.";
    return "";
  }
  Z.validateSignup=validateSignup;

  /* ---------- API store ---------- */
  function api(method,path,body){
    return fetch(path,{method:method,credentials:"same-origin",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined})
      .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.error||"Something went wrong. Try again.");e.status=r.status;throw e}return j})});
  }
  var apiStore={
    mode:"api",
    me:function(){return api("GET","/api/me").then(function(j){return j.user}).catch(function(e){if(e.status===401)return null;throw e})},
    signup:function(d){return api("POST","/api/signup",d).then(function(j){return j.user})},
    login:function(d){return api("POST","/api/login",d).then(function(j){return j.user})},
    logout:function(){return api("POST","/api/logout")},
    saveProfile:function(p){return api("PUT","/api/profile",{profile:p}).then(function(j){return j.user})},
    order:function(o){return api("POST","/api/orders",o).then(function(j){return j.user})},
    deleteLead:function(id){return api("POST","/api/leads/delete",{id:id}).then(function(j){return j.user})},
    publicProfile:function(u){return api("GET","/api/u/"+encodeURIComponent(u)).then(function(j){return j.profile}).catch(function(e){if(e.status===404)return null;throw e})},
    track:function(u,k){return fetch("/api/u/"+encodeURIComponent(u)+"/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({k:k}),keepalive:true}).catch(function(){})},
    lead:function(u,d){return api("POST","/api/u/"+encodeURIComponent(u)+"/lead",d)},
    profileUrl:function(u){return location.origin+"/u/"+u}
  };

  /* ---------- demo store (this browser only) ---------- */
  var mem=null, KEY="zynk-demo-db";
  function load(){try{var j=localStorage.getItem(KEY);if(j)return JSON.parse(j)}catch(e){}return mem||{users:{},session:null}}
  function save(db){mem=db;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){throw new Error("This browser is out of storage space. Use smaller photos or remove some gallery images.")}}
  function hash(pw,salt){
    var data=new TextEncoder().encode(salt+":"+pw);
    if(window.crypto&&crypto.subtle)return crypto.subtle.digest("SHA-256",data).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ("0"+x.toString(16)).slice(-2)}).join("")});
    var x=0;for(var i=0;i<data.length;i++){x=(x*31+data[i])|0}return Promise.resolve(String(x));
  }
  function blankStats(){return {views:0,saves:0,clicks:{},daily:{}}}
  function pub(u){return u?{username:u.username,login:u.login,plan:u.plan,profile:u.profile,orders:u.orders||[],leads:u.leads||[],stats:u.stats||blankStats(),created:u.created}:null}
  function fail(msg){return Promise.reject(new Error(msg))}
  function withUser(fn){return new Promise(function(res,rej){var db=load(),u=db.users[db.session];if(!u)return rej(new Error("Your session has ended. Log in again."));try{fn(u);save(db);res(pub(u))}catch(e){rej(e)}})}
  var today=function(){return new Date().toISOString().slice(0,10)};
  var demoStore={
    mode:"demo",
    me:function(){var db=load();return Promise.resolve(pub(db.users[db.session]))},
    signup:function(d){
      var db=load(), u=Z.cleanUser(d.username), login=String(d.login||"").trim().toLowerCase();
      var err=validateSignup(d,u,login); if(err) return fail(err);
      if(db.users[u]) return fail("That link is taken. Try another one.");
      for(var k in db.users){if(db.users[k].login===login)return fail("An account with that email or mobile already exists. Log in instead.")}
      var salt=Math.random().toString(36).slice(2);
      return hash(d.password,salt).then(function(hh){
        db.users[u]={username:u,login:login,salt:salt,hash:hh,plan:"free",profile:Z.blankProfile(String(d.name).trim()),orders:[],leads:[],stats:blankStats(),created:new Date().toISOString(),wants:d.plan||"free"};
        db.session=u; save(db); return pub(db.users[u]);
      });
    },
    login:function(d){
      var db=load(), login=String(d.login||"").trim().toLowerCase(), user=null;
      for(var k in db.users){if(db.users[k].login===login||k===Z.cleanUser(login))user=db.users[k]}
      if(!user) return fail("Email, mobile or password is incorrect.");
      return hash(d.password||"",user.salt).then(function(hh){if(hh!==user.hash)throw new Error("Email, mobile or password is incorrect.");db.session=user.username;save(db);return pub(user)});
    },
    logout:function(){var db=load();db.session=null;save(db);return Promise.resolve()},
    saveProfile:function(p){return withUser(function(u){u.profile=sanitizeProfile(p)})},
    order:function(o){return withUser(function(u){u.orders=u.orders||[];u.orders.unshift({id:"ZK"+Date.now().toString(36).toUpperCase(),type:o.type,material:o.material||"",qty:+o.qty||1,address:o.address||"",phone:o.phone||"",status:"requested",created:new Date().toISOString()})})},
    deleteLead:function(id){return withUser(function(u){u.leads=(u.leads||[]).filter(function(l){return l.id!==id})})},
    publicProfile:function(name){var db=load(),u=db.users[Z.cleanUser(name)];if(!u)return Promise.resolve(null);
      u.stats=u.stats||blankStats();u.stats.views++;u.stats.daily[today()]=(u.stats.daily[today()]||0)+1;try{save(db)}catch(e){}
      return Promise.resolve({username:u.username,plan:u.plan,profile:u.profile})},
    track:function(name,k){var db=load(),u=db.users[Z.cleanUser(name)];if(!u)return;u.stats=u.stats||blankStats();if(k==="save")u.stats.saves++;else u.stats.clicks[k]=(u.stats.clicks[k]||0)+1;try{save(db)}catch(e){}},
    lead:function(name,d){var db=load(),u=db.users[Z.cleanUser(name)];if(!u)return fail("Profile not found.");
      if(!String(d.name||"").trim()||!String(d.contact||"").trim())return fail("Add your name and a phone number or email.");
      u.leads=u.leads||[];u.leads.unshift({id:"L"+Date.now().toString(36),name:String(d.name).slice(0,60),contact:String(d.contact).slice(0,80),note:String(d.note||"").slice(0,300),created:new Date().toISOString()});save(db);return Promise.resolve({ok:true})},
    profileUrl:function(u){return new URL("p.html#"+u,location.href).href},
    setPlan:function(plan){return withUser(function(u){u.plan=plan;(u.orders||[]).forEach(function(o){if(plan!=="free")o.status="active"})})}
  };

  Z.ready=(function(){
    if(location.protocol==="file:") return Promise.resolve(demoStore);
    var ctl=window.AbortController?new AbortController():null; var t=setTimeout(function(){ctl&&ctl.abort()},2500);
    return fetch("/api/health",{cache:"no-store",signal:ctl&&ctl.signal}).then(function(r){return r.ok?r.json():null}).then(function(j){clearTimeout(t);return j&&j.ok&&j.app==="zynk"?apiStore:demoStore}).catch(function(){clearTimeout(t);return demoStore});
  })().then(function(s){Z.store=s;return s});

  /* ---------- profile renderer (dashboard preview + public page) ----------
     opts: {compact:true} inside the phone preview; {onEvent:fn} for click tracking; {onExchange:fn}; {onPhoto:fn(index)} */
  Z.renderProfile=function(root,p,opts){
    opts=opts||{}; var el=Z.el, ev=opts.onEvent||function(){};
    root.innerHTML=""; root.className="prof pl-"+(p.layout||"classic")+(opts.compact?" compact":"");
    root.style.setProperty("--pa",p.theme||THEME_HEX[0]);
    var head=el("div",{class:"prof-head"});
    var cover=el("div",{class:"prof-cover"}); if(p.cover) cover.style.backgroundImage="url("+p.cover+")";
    head.appendChild(cover);
    var av=el("div",{class:"prof-avatar"}); if(p.photo){var im=el("img",{src:p.photo,alt:""});av.appendChild(im)}else av.textContent=Z.initials(p.name);
    head.appendChild(av);
    var id=el("div",{class:"prof-id"});
    id.appendChild(el(opts.compact?"h4":"h1",{class:"prof-name"},p.name||"Your name"));
    var sub=[p.headline,p.company].filter(Boolean).join(" · "); if(sub||opts.compact) id.appendChild(el("p",{class:"prof-sub"},sub||"Your title · Company"));
    if(p.location){var lo=el("p",{class:"prof-loc"});lo.appendChild(Z.icon("i-pin"));lo.appendChild(document.createTextNode(p.location));id.appendChild(lo)}
    head.appendChild(id); root.appendChild(head);

    /* primary actions */
    var acts=el("div",{class:"prof-actions"});
    var saveB=el("button",{type:"button",class:"pa-main"});saveB.appendChild(Z.icon("i-download"));saveB.appendChild(document.createTextNode("Save contact"));
    saveB.addEventListener("click",function(){if(opts.compact)return;ev("save");Z.downloadVcard(p)}); acts.appendChild(saveB);
    if(p.exchange!==false){var ex=el("button",{type:"button",class:"pa-alt"});ex.appendChild(Z.icon("i-swap"));ex.appendChild(document.createTextNode("Exchange"));
      ex.addEventListener("click",function(){if(opts.onExchange)opts.onExchange()});acts.appendChild(ex)}
    root.appendChild(acts);

    /* quick contact + socials as an icon grid */
    var quick=[];
    if(p.phone) quick.push({k:"call",n:"Call",ic:"i-phone",href:"tel:"+String(p.phone).replace(/[^\d+]/g,"")});
    if(p.email) quick.push({k:"email",n:"Email",ic:"i-mail",href:"mailto:"+p.email});
    (p.socials||[]).forEach(function(s){var pl=Z.platform(s.k),u=Z.socialUrl(s);if(pl&&u)quick.push({k:s.k,n:pl.n,ic:"b-"+s.k,href:u})});
    if(quick.length){
      var g=el("div",{class:"prof-socials"});
      quick.forEach(function(q){var a=el("a",{href:q.href,target:"_blank",rel:"noopener","aria-label":q.n,title:q.n});a.appendChild(Z.icon(q.ic));a.appendChild(el("span",null,q.n));
        a.addEventListener("click",function(e){if(opts.compact){e.preventDefault();return}ev(q.k)});g.appendChild(a)});
      root.appendChild(g);
    }
    if(p.bio&&!opts.compact) root.appendChild(el("p",{class:"prof-bio"},p.bio));
    if((p.links||[]).length){
      var ls=el("div",{class:"prof-links"});
      p.links.forEach(function(l,i){var u=Z.safeUrl(l.url);if(!u)return;var a=el("a",{href:u,target:"_blank",rel:"noopener"});a.appendChild(Z.icon("i-link"));a.appendChild(el("span",null,l.label));a.appendChild(Z.icon("i-arrow","go"));
        a.addEventListener("click",function(e){if(opts.compact){e.preventDefault();return}ev("link:"+l.label)});ls.appendChild(a)});
      root.appendChild(ls);
    }
    if(p.bio&&opts.compact) root.appendChild(el("p",{class:"prof-bio"},p.bio));
    if((p.gallery||[]).length){
      var gal=el("div",{class:"prof-gallery"});
      p.gallery.forEach(function(src,i){var b=el("button",{type:"button","aria-label":"Open photo "+(i+1)});b.appendChild(el("img",{src:src,alt:"",loading:"lazy"}));
        b.addEventListener("click",function(){if(opts.onPhoto)opts.onPhoto(i)});gal.appendChild(b)});
      root.appendChild(gal);
    }
  };

  Z.downloadVcard=function(p){
    var esc=function(v){return String(v||"").replace(/[\\,;]/g,function(c){return "\\"+c}).replace(/\n/g," ")};
    var lines=["BEGIN:VCARD","VERSION:3.0","FN:"+esc(p.name),"N:"+esc(p.name)+";;;;"];
    if(p.headline)lines.push("TITLE:"+esc(p.headline)); if(p.company)lines.push("ORG:"+esc(p.company));
    if(p.phone)lines.push("TEL;TYPE=CELL:"+esc(p.phone)); if(p.email)lines.push("EMAIL:"+esc(p.email));
    if(p.location)lines.push("ADR:;;"+esc(p.location)+";;;;"); if(p.bio)lines.push("NOTE:"+esc(p.bio));
    (p.socials||[]).forEach(function(s){var u=Z.socialUrl(s);if(u&&/^https/.test(u))lines.push("URL:"+u)});
    (p.links||[]).forEach(function(l){lines.push("URL:"+esc(Z.safeUrl(l.url)))});
    if(p.photo&&/^data:image\/jpeg;base64,/.test(p.photo))lines.push("PHOTO;ENCODING=b;TYPE=JPEG:"+p.photo.split(",")[1]);
    lines.push("END:VCARD");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/vcard"}));a.download=(p.name||"contact").replace(/\s+/g,"-")+".vcf";document.body.appendChild(a);a.click();a.remove();
  };

  /* ---------- clean QR: low error correction (fewer modules), rounded dots, soft finder eyes ---------- */
  Z.drawQR=function(canvas,text,o){
    o=o||{}; var fg=o.color||"#0d0e11", bg=("bg" in o)?o.bg:"#ffffff";
    if(typeof window.qrcode!=="function"){
      /* the QR library loads in the background: draw as soon as it arrives */
      if(document.readyState!=="complete"){if(!canvas._qrWait){canvas._qrWait=1;addEventListener("load",function(){canvas._qrWait=0;Z.drawQR(canvas,text,o)},{once:true})}return}
      var c0=canvas.getContext("2d");canvas.width=canvas.height=200;c0.clearRect(0,0,200,200);c0.fillStyle=fg;c0.font="600 14px system-ui";c0.textAlign="center";c0.fillText("QR needs a connection",100,104);return}
    var q=qrcode(0,o.ecl||"L");q.addData(text);q.make();
    var n=q.getModuleCount(), m=o.margin==null?2:o.margin, s=o.scale||10, size=(n+m*2)*s;
    canvas.width=canvas.height=size; var c=canvas.getContext("2d"); c.clearRect(0,0,size,size);
    if(bg){c.fillStyle=bg;c.fillRect(0,0,size,size)}
    c.fillStyle=fg;
    var finder=function(r,k){return (r<7&&k<7)||(r<7&&k>=n-7)||(r>=n-7&&k<7)};
    for(var r=0;r<n;r++)for(var k=0;k<n;k++){ if(!q.isDark(r,k)||finder(r,k))continue;
      c.beginPath();c.arc((k+m+.5)*s,(r+m+.5)*s,s*.42,0,Math.PI*2);c.fill() }
    var rr=function(x,y,w,rad){c.beginPath();c.moveTo(x+rad,y);c.arcTo(x+w,y,x+w,y+w,rad);c.arcTo(x+w,y+w,x,y+w,rad);c.arcTo(x,y+w,x,y,rad);c.arcTo(x,y,x+w,y,rad);c.closePath()};
    [[0,0],[0,n-7],[n-7,0]].forEach(function(e){var x=(e[1]+m)*s,y=(e[0]+m)*s;
      rr(x,y,7*s,2.2*s);c.fill();
      c.save();c.globalCompositeOperation=bg?"source-over":"destination-out";c.fillStyle=bg||"#000";rr(x+s,y+s,5*s,1.6*s);c.fill();c.restore();
      c.fillStyle=fg;rr(x+2*s,y+2*s,3*s,1*s);c.fill()});
  };

  /* ---------- nav: logged-in state ---------- */
  Z.ready.then(function(s){return s.me()}).then(function(u){
    if(!u) return;
    document.querySelectorAll(".nav .cta, .sheet .btn.primary").forEach(function(a){a.textContent="My dashboard";a.href="dashboard.html"});
    document.querySelectorAll(".nav-login, .sheet .sheet-login").forEach(function(a){a.textContent="Log out";a.href="#";a.addEventListener("click",function(e){e.preventDefault();Z.store.logout().then(function(){location.href="index.html"})})});
  }).catch(function(){});

  /* ---------- sign-up and login forms ---------- */
  function bindForm(id,run){
    var f=document.getElementById(id); if(!f) return;
    var err=f.querySelector(".err"), btn=f.querySelector("button[type=submit]");
    f.addEventListener("submit",function(e){
      e.preventDefault(); err.classList.remove("show"); btn.disabled=true; var label=btn.textContent; btn.textContent="Please wait…";
      Z.ready.then(function(s){return run(s,f)}).then(function(){location.href="dashboard.html"})
        .catch(function(x){err.textContent=x.message;err.classList.add("show");btn.disabled=false;btn.textContent=label});
    });
  }
  bindForm("signupForm",function(s,f){
    var v=function(id){return f.querySelector("#"+id).value};
    var plan=(f.querySelector("input[name=plan]:checked")||{}).value||"free";
    var d={name:v("fName"),login:v("fLogin"),username:Z.cleanUser(v("fUser")),password:v("fPass"),plan:plan};
    var e=validateSignup(d,d.username,String(d.login).trim().toLowerCase()); if(e) return Promise.reject(new Error(e));
    return s.signup(d);
  });
  bindForm("loginForm",function(s,f){return s.login({login:f.querySelector("#lLogin").value,password:f.querySelector("#lPass").value})});
  var uf=document.getElementById("fUser"), nf=document.getElementById("fName");
  if(uf&&nf){
    var touched=false; uf.addEventListener("input",function(){touched=true;uf.value=Z.cleanUser(uf.value)});
    nf.addEventListener("input",function(){if(!touched)uf.value=Z.cleanUser(nf.value.split(/\s+/)[0]||"")});
  }
  var pick=document.querySelector("input[name=plan][value='"+(location.hash||"").slice(1)+"']"); if(pick) pick.checked=true;
  document.querySelectorAll("[data-mode-note]").forEach(function(box){Z.ready.then(function(s){if(s.mode==="demo")box.hidden=false})});
})();
