/* Zynk app layer: accounts, profiles and orders.
   Talks to the Node server (server/server.js) when /api is reachable.
   Otherwise (static hosting, file://, previews) it runs in demo mode and keeps data in this browser only. */
(function(){
  var Z=window.Zynk={};
  var THEMES=["#0a7cff","#13a89e","#ff6b4a","#d99a12","#16181d"];
  Z.THEMES=THEMES;
  var USER_RE=/^[a-z0-9][a-z0-9-]{2,29}$/;
  var RESERVED=["api","admin","login","signup","dashboard","u","p","pricing","about","cards","solutions","zynk","www","help","support"];

  /* ---------- helpers ---------- */
  Z.el=function(tag,attrs,text){var e=document.createElement(tag);if(attrs)for(var k in attrs){if(k==="class")e.className=attrs[k];else e.setAttribute(k,attrs[k])}if(text!=null)e.textContent=text;return e};
  Z.initials=function(n){return String(n||"").trim().split(/\s+/).slice(0,2).map(function(w){return w.charAt(0)}).join("").toUpperCase()||"Z"};
  Z.safeUrl=function(u){u=String(u||"").trim();if(!u)return "";if(!/^[a-z]+:/i.test(u))u="https://"+u;return /^https?:\/\//i.test(u)?u:""};
  Z.waUrl=function(n){var d=String(n||"").replace(/\D/g,"");if(!d)return "";if(d.charAt(0)==="0")d="94"+d.slice(1);return "https://wa.me/"+d};
  Z.cleanUser=function(u){return String(u||"").toLowerCase().trim().replace(/[^a-z0-9-]/g,"")};
  Z.validUser=function(u){return USER_RE.test(u)&&RESERVED.indexOf(u)<0};
  Z.blankProfile=function(name){return {name:name||"",headline:"",bio:"",phone:"",whatsapp:"",email:"",theme:THEMES[0],links:[]}};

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
    publicProfile:function(u){return api("GET","/api/u/"+encodeURIComponent(u)).then(function(j){return j.profile}).catch(function(e){if(e.status===404)return null;throw e})},
    profileUrl:function(u){return location.origin+"/u/"+u}
  };

  /* ---------- demo store (this browser only) ---------- */
  var mem=null, KEY="zynk-demo-db";
  function load(){try{var j=localStorage.getItem(KEY);if(j)return JSON.parse(j)}catch(e){}return mem||{users:{},session:null}}
  function save(db){mem=db;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}}
  function hash(pw,salt){
    var data=new TextEncoder().encode(salt+":"+pw);
    if(window.crypto&&crypto.subtle)return crypto.subtle.digest("SHA-256",data).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ("0"+x.toString(16)).slice(-2)}).join("")});
    var h=0;for(var i=0;i<data.length;i++){h=(h*31+data[i])|0}return Promise.resolve(String(h));
  }
  function pub(u){return u?{username:u.username,login:u.login,plan:u.plan,profile:u.profile,orders:u.orders||[],views:u.views||0,created:u.created}:null}
  function fail(msg){return Promise.reject(new Error(msg))}
  var demoStore={
    mode:"demo",
    me:function(){var db=load();return Promise.resolve(pub(db.users[db.session]))},
    signup:function(d){
      var db=load(), u=Z.cleanUser(d.username), login=String(d.login||"").trim().toLowerCase();
      var err=validateSignup(d,u,login); if(err) return fail(err);
      if(db.users[u]) return fail("That link is taken. Try another one.");
      for(var k in db.users){if(db.users[k].login===login)return fail("An account with that email or mobile already exists. Log in instead.")}
      var salt=Math.random().toString(36).slice(2);
      return hash(d.password,salt).then(function(h){
        db.users[u]={username:u,login:login,salt:salt,hash:h,plan:"free",profile:Z.blankProfile(String(d.name).trim()),orders:[],views:0,created:new Date().toISOString(),wants:d.plan||"free"};
        db.session=u; save(db); return pub(db.users[u]);
      });
    },
    login:function(d){
      var db=load(), login=String(d.login||"").trim().toLowerCase(), user=null;
      for(var k in db.users){if(db.users[k].login===login||k===Z.cleanUser(login))user=db.users[k]}
      if(!user) return fail("Email, mobile or password is incorrect.");
      return hash(d.password||"",user.salt).then(function(h){if(h!==user.hash)throw new Error("Email, mobile or password is incorrect.");db.session=user.username;save(db);return pub(user)});
    },
    logout:function(){var db=load();db.session=null;save(db);return Promise.resolve()},
    saveProfile:function(p){var db=load(),u=db.users[db.session];if(!u)return fail("Your session has ended. Log in again.");u.profile=sanitizeProfile(p);save(db);return Promise.resolve(pub(u))},
    order:function(o){var db=load(),u=db.users[db.session];if(!u)return fail("Your session has ended. Log in again.");
      u.orders=u.orders||[];u.orders.unshift({id:"ZK"+Date.now().toString(36).toUpperCase(),type:o.type,material:o.material||"",qty:+o.qty||1,address:o.address||"",phone:o.phone||"",status:"requested",created:new Date().toISOString()});
      save(db);return Promise.resolve(pub(u))},
    publicProfile:function(name){var db=load(),u=db.users[Z.cleanUser(name)];if(!u)return Promise.resolve(null);u.views=(u.views||0)+1;save(db);return Promise.resolve({username:u.username,plan:u.plan,profile:u.profile})},
    profileUrl:function(u){return new URL("p.html#"+u,location.href).href},
    setPlan:function(plan){var db=load(),u=db.users[db.session];if(!u)return fail("Log in first.");u.plan=plan;(u.orders||[]).forEach(function(o){if(plan!=="free")o.status="active"});save(db);return Promise.resolve(pub(u))}
  };

  function validateSignup(d,u,login){
    if(!String(d.name||"").trim()) return "Add your name.";
    if(!login) return "Add your email or mobile number.";
    if(!/^\S+@\S+\.\S+$/.test(login)&&!/^\+?\d[\d\s-]{8,}$/.test(login)) return "Enter a valid email address or mobile number.";
    if(!Z.validUser(u)) return "Your link needs 3–30 letters, numbers or dashes, and can't be a reserved word.";
    if(String(d.password||"").length<8) return "Use a password with at least 8 characters.";
    return "";
  }
  function sanitizeProfile(p){
    p=p||{}; var s=function(v,n){return String(v||"").slice(0,n)};
    return {name:s(p.name,40),headline:s(p.headline,60),bio:s(p.bio,240),phone:s(p.phone,20),whatsapp:s(p.whatsapp,20),email:s(p.email,80),
      theme:THEMES.indexOf(p.theme)>=0?p.theme:THEMES[0],
      links:(p.links||[]).slice(0,8).map(function(l){return {label:s(l.label,30),url:s(l.url,200)}}).filter(function(l){return l.label&&Z.safeUrl(l.url)})};
  }
  Z.validateSignup=validateSignup;

  /* pick a store: server if /api/health answers, demo otherwise */
  Z.ready=(function(){
    if(location.protocol==="file:") return Promise.resolve(demoStore);
    var ctl=window.AbortController?new AbortController():null; var t=setTimeout(function(){ctl&&ctl.abort()},2500);
    return fetch("/api/health",{cache:"no-store",signal:ctl&&ctl.signal}).then(function(r){return r.ok?r.json():null}).then(function(j){clearTimeout(t);return j&&j.ok&&j.app==="zynk"?apiStore:demoStore}).catch(function(){clearTimeout(t);return demoStore});
  })().then(function(s){Z.store=s;return s});

  /* ---------- render a profile into a container (dashboard preview + public page) ---------- */
  Z.renderProfile=function(box,p,opts){
    opts=opts||{}; box.innerHTML=""; var el=Z.el;
    box.style.setProperty("--pa",p.theme||THEMES[0]);
    var av=el("div",{class:"avatar"},Z.initials(p.name)); av.style.background="linear-gradient(135deg,"+(p.theme||THEMES[0])+",color-mix(in srgb,"+(p.theme||THEMES[0])+" 45%,#ffbd3a))";
    box.appendChild(av);
    box.appendChild(el(opts.small?"h4":"h1",opts.small?{style:"margin:6px 0 0"}:null,p.name||"Your name"));
    if(p.headline||opts.small) box.appendChild(el("p",{class:opts.small?"s":"head2"},p.headline||"Your headline"));
    if(p.bio&&!opts.small) box.appendChild(el("p",{class:"bio"},p.bio));
    var list=el("div",{class:opts.small?"":"pbtns"}); if(opts.small){list.style.cssText="width:100%;display:grid;gap:8px;margin-top:6px"}
    var items=[];
    if(p.whatsapp) items.push({t:"WhatsApp",href:Z.waUrl(p.whatsapp)});
    if(p.phone) items.push({t:"Call "+p.phone,href:"tel:"+String(p.phone).replace(/[^\d+]/g,"")});
    if(p.email) items.push({t:"Email",href:"mailto:"+p.email});
    (p.links||[]).forEach(function(l){var u=Z.safeUrl(l.url);if(u&&l.label)items.push({t:l.label,href:u})});
    if(!opts.small||items.length) items.push({t:"Save contact",save:true});
    items.forEach(function(it,i){
      var b;
      if(opts.small){b=el("button",{class:"sbtn"+(i?" alt":""),tabindex:"-1"},it.t)}
      else if(it.save){b=el("button",{type:"button"},it.t);b.addEventListener("click",function(){Z.downloadVcard(p)})}
      else{b=el("a",{href:it.href,target:"_blank",rel:"noopener"},it.t);if(i===0)b.className="main"}
      list.appendChild(b);
    });
    box.appendChild(list);
  };
  Z.downloadVcard=function(p){
    var esc=function(v){return String(v||"").replace(/[\\,;]/g,function(c){return "\\"+c}).replace(/\n/g," ")};
    var v=["BEGIN:VCARD","VERSION:3.0","FN:"+esc(p.name),p.headline?"TITLE:"+esc(p.headline):"",p.phone?"TEL;TYPE=CELL:"+esc(p.phone):"",p.email?"EMAIL:"+esc(p.email):"",p.whatsapp?"X-WHATSAPP:"+esc(p.whatsapp):""]
      .concat((p.links||[]).map(function(l){return "URL:"+esc(Z.safeUrl(l.url))})).concat(["END:VCARD"]).filter(Boolean).join("\r\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([v],{type:"text/vcard"}));a.download=(p.name||"contact").replace(/\s+/g,"-")+".vcf";document.body.appendChild(a);a.click();a.remove();
  };
  Z.drawQR=function(canvas,text){
    if(typeof window.qrcode!=="function"){canvas.replaceWith(Z.el("small",{style:"color:#333;text-align:center"},"QR unavailable offline"));return}
    var q=qrcode(0,"M");q.addData(text);q.make();var n=q.getModuleCount(),s=8,m=2,size=(n+m*2)*s;
    canvas.width=canvas.height=size;var c=canvas.getContext("2d");c.fillStyle="#fff";c.fillRect(0,0,size,size);c.fillStyle="#0b1220";
    for(var r=0;r<n;r++)for(var k=0;k<n;k++)if(q.isDark(r,k))c.fillRect((k+m)*s,(r+m)*s,s,s);
  };
  Z.modeNote=function(box){Z.ready.then(function(s){if(s.mode==="demo"&&box){box.hidden=false}})};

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
  document.querySelectorAll("[data-mode-note]").forEach(Z.modeNote);
})();
