/* Zynk dashboard: overview stats, profile editor with live preview, QR + card, contacts, plan. */
(function(){
  var Z=window.Zynk, $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var user=null, store=null, dirty=false, draft=null, qrColor="#0d0e11", cardMat="m-black";
  var TEXT=["name","headline","company","location","bio","phone","email"];
  var PLAN_TEXT={free:"Free plan",pro:"Pro · ad-free",card:"NFC Card · ad-free"};
  var MATS=[["m-black","Matte black","#f3f4f6"],["m-white","Pearl white","#0d0e11"],["m-wood","Walnut","#fdf2e3"],["m-steel","Brushed steel","#141820"],["m-gold","Gold finish","#2b1f05"]];
  var TABS=["overview","profile","share","contacts","plan"];

  Z.ready.then(function(s){store=s;return s.me()}).then(function(u){
    if(!u){location.replace("login.html");return}
    user=u; draft=JSON.parse(JSON.stringify(u.profile||Z.blankProfile()));
    draft=Object.assign(Z.blankProfile(),draft);
    buildStatic(); fillAll(); route();
    $("#dash-app").hidden=false; $("#dash-loading").hidden=true;
    if(store.mode==="demo") $("#demoBox").hidden=false;
  }).catch(function(e){$("#dash-loading").textContent=e.message});

  /* ---------- tabs (hash routing) ---------- */
  function route(){
    var t=(location.hash||"").slice(1); if(TABS.indexOf(t)<0) t="overview";
    TABS.forEach(function(x){$("#t-"+x).hidden=x!==t});
    $$(".dside a").forEach(function(a){var on=a.dataset.tab===t;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    if(t==="share") drawShare();
  }
  addEventListener("hashchange",function(){route();scrollTo({top:0,behavior:"smooth"})});
  document.addEventListener("click",function(e){
    var a=e.target.closest("[data-go]"); if(!a) return;
    var target={photo:"#sec-photo",socials:"#sec-socials",order:"#sec-order"}[a.dataset.go];
    setTimeout(function(){var el=$(target);if(el)el.scrollIntoView({behavior:"smooth",block:"start"})},80);
  });

  /* ---------- one-time UI ---------- */
  function buildStatic(){
    var lay=$("#layouts");
    Z.LAYOUTS.forEach(function(l){var b=Z.el("button",{type:"button",class:"lay lay-"+l[0],role:"radio","aria-checked":"false","data-l":l[0]});
      b.innerHTML='<span class="lay-art"><i class="la-cover"></i><i class="la-av"></i><i class="la-l1"></i><i class="la-l2"></i><i class="la-btn"></i></span>';
      b.appendChild(Z.el("span",{class:"lay-name"},l[1])); b.addEventListener("click",function(){draft.layout=l[0];syncLayout();changed()}); lay.appendChild(b)});
    var th=$("#themes2");
    Z.THEMES.forEach(function(t){var b=Z.el("button",{type:"button",class:"sw","aria-label":t[1],title:t[1],"data-c":t[0],"aria-pressed":"false"});b.style.background=t[0];
      b.addEventListener("click",function(){draft.theme=t[0];syncTheme();changed()});th.appendChild(b)});
    var grid=$("#platGrid");
    Z.PLATFORMS.forEach(function(p){var b=Z.el("button",{type:"button",class:"plat","data-k":p.k,"aria-pressed":"false"});b.appendChild(Z.icon("b-"+p.k));b.appendChild(Z.el("span",null,p.n));
      b.addEventListener("click",function(){addSocial(p.k)});grid.appendChild(b)});
    var qc=$("#qrColors");
    [["#0d0e11","Black"],["#1f2a44","Midnight"],["#2b4c7e","Navy"],["#2f5d50","Forest"],["#6b2737","Burgundy"]].forEach(function(c,i){var b=Z.el("button",{type:"button",class:"sw","aria-label":c[1],"data-c":c[0],"aria-pressed":String(i===0)});b.style.background=c[0];
      b.addEventListener("click",function(){qrColor=c[0];$$("#qrColors .sw").forEach(function(x){x.setAttribute("aria-pressed",x===b)});drawShare()});qc.appendChild(b)});
    var mm=$("#mcMats");
    MATS.forEach(function(m,i){var b=Z.el("button",{type:"button",class:"sw "+m[0],"aria-label":m[1],title:m[1],"aria-pressed":String(i===0)});
      b.addEventListener("click",function(){cardMat=m[0];$$("#mcMats .sw").forEach(function(x){x.setAttribute("aria-pressed",x===b)});drawShare()});mm.appendChild(b)});
    $("#flipCard").addEventListener("click",function(){$("#myCard").classList.toggle("flipped")});
    $("#myCard").addEventListener("click",function(){this.classList.toggle("flipped")});
  }

  /* ---------- fill everything from user + draft ---------- */
  function fillAll(){
    TEXT.forEach(function(k){$("#p_"+k).value=draft[k]||""});
    $("#p_exchange").checked=draft.exchange!==false;
    syncLayout(); syncTheme(); renderSocials(); renderLinks(); renderGallery(); renderPhotos();
    header(); overview(); renderLeads(); renderOrders(); planState(); preview();
  }
  function header(){
    var n=(draft.name||user.username);
    $("#hello").textContent="Hi, "+n.split(" ")[0]+".";
    var av=$("#dAv"); av.innerHTML=""; if(draft.photo)av.appendChild(Z.el("img",{src:draft.photo,alt:""}));else av.textContent=Z.initials(n);
    var pill=$("#planPill"); pill.className="pill-plan "+user.plan; pill.textContent=PLAN_TEXT[user.plan]||user.plan;
    $("#openLink").href=store.profileUrl(user.username);
  }
  function syncLayout(){$$("#layouts .lay").forEach(function(b){b.setAttribute("aria-checked",b.dataset.l===draft.layout)})}
  function syncTheme(){$$("#themes2 .sw").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.c===draft.theme)})}

  /* ---------- photos ---------- */
  function renderPhotos(){
    var av=$("#phAv"); av.innerHTML=""; if(draft.photo)av.appendChild(Z.el("img",{src:draft.photo,alt:"Your profile photo"}));else av.textContent=Z.initials(draft.name);
    var cv=$("#phCover"); cv.style.backgroundImage=draft.cover?"url("+draft.cover+")":""; cv.classList.toggle("has",!!draft.cover);
    $("#rmPhoto").hidden=!draft.photo; $("#rmCover").hidden=!draft.cover;
    $("#editCover").lastChild.textContent=draft.cover?"Edit cover":"Add cover";
  }
  $("#editPhoto").addEventListener("click",function(){Z.photoBuilder.open({kind:"photo",src:draft.photo}).then(function(d){if(d){draft.photo=d;renderPhotos();header();changed()}})});
  $("#editCover").addEventListener("click",function(){Z.photoBuilder.open({kind:"cover",src:draft.cover}).then(function(d){if(d){draft.cover=d;if(draft.layout==="classic")draft.layout="cover";syncLayout();renderPhotos();changed()}})});
  $("#rmPhoto").addEventListener("click",function(){draft.photo="";renderPhotos();header();changed()});
  $("#rmCover").addEventListener("click",function(){draft.cover="";renderPhotos();changed()});

  /* ---------- socials ---------- */
  function addSocial(k){
    var row=$('.soc-row[data-k="'+k+'"]'); if(row){row.querySelector("input").focus();row.classList.remove("pulse");void row.offsetWidth;row.classList.add("pulse");return}
    draft.socials.push({k:k,v:""}); renderSocials(); var r=$('.soc-row[data-k="'+k+'"] input'); if(r) r.focus(); changed();
  }
  function renderSocials(){
    var box=$("#socList"); box.innerHTML="";
    draft.socials.forEach(function(s,i){
      var p=Z.platform(s.k); if(!p) return;
      var row=Z.el("div",{class:"soc-row","data-k":s.k}); var ic=Z.el("span",{class:"soc-ic"}); ic.appendChild(Z.icon("b-"+s.k)); row.appendChild(ic);
      var fld=Z.el("label",{class:"soc-field"}); fld.appendChild(Z.el("span",{class:"soc-name"},p.n));
      var line=Z.el("span",{class:"soc-line"}); if(p.pre) line.appendChild(Z.el("span",{class:"soc-pre"},p.pre));
      var inp=Z.el("input",{class:"soc-in",placeholder:p.ph,maxlength:"200","aria-label":p.n,autocapitalize:"off",spellcheck:"false"}); inp.value=s.v;
      inp.addEventListener("input",function(){s.v=inp.value;changed()}); line.appendChild(inp); fld.appendChild(line); row.appendChild(fld);
      var up=Z.el("button",{type:"button",class:"icon-btn sm","aria-label":"Move "+p.n+" up"}); up.appendChild(Z.icon("i-arrow","up")); up.disabled=i===0;
      up.addEventListener("click",function(){var a=draft.socials;a.splice(i-1,0,a.splice(i,1)[0]);renderSocials();changed()});
      var rm=Z.el("button",{type:"button",class:"icon-btn sm","aria-label":"Remove "+p.n}); rm.appendChild(Z.icon("i-x"));
      rm.addEventListener("click",function(){draft.socials.splice(i,1);renderSocials();changed()});
      row.appendChild(up); row.appendChild(rm); box.appendChild(row);
    });
    $$("#platGrid .plat").forEach(function(b){b.setAttribute("aria-pressed",draft.socials.some(function(s){return s.k===b.dataset.k}))});
  }

  /* ---------- custom links ---------- */
  function renderLinks(){
    var box=$("#linkList"); box.innerHTML="";
    draft.links.forEach(function(l,i){
      var r=Z.el("div",{class:"linkrow"});
      var a=Z.el("input",{class:"field",placeholder:"Button text",maxlength:"30","aria-label":"Button text"}); a.value=l.label;
      var b=Z.el("input",{class:"field",placeholder:"https://…",maxlength:"200","aria-label":"Link address",inputmode:"url"}); b.value=l.url;
      a.addEventListener("input",function(){l.label=a.value;changed()}); b.addEventListener("input",function(){l.url=b.value;changed()});
      var x=Z.el("button",{type:"button",class:"icon-btn","aria-label":"Remove link"}); x.appendChild(Z.icon("i-x"));
      x.addEventListener("click",function(){draft.links.splice(i,1);renderLinks();changed()});
      r.appendChild(a);r.appendChild(b);r.appendChild(x);box.appendChild(r);
    });
    $("#addLink").hidden=draft.links.length>=8;
  }
  $("#addLink").addEventListener("click",function(){draft.links.push({label:"",url:""});renderLinks();var rows=$$(".linkrow");rows[rows.length-1].querySelector("input").focus();changed()});

  /* ---------- gallery ---------- */
  function renderGallery(){
    var box=$("#galEdit"); box.innerHTML="";
    draft.gallery.forEach(function(src,i){var t=Z.el("div",{class:"gal-tile"});t.appendChild(Z.el("img",{src:src,alt:"Gallery photo "+(i+1)}));
      var x=Z.el("button",{type:"button",class:"icon-btn sm","aria-label":"Remove photo "+(i+1)});x.appendChild(Z.icon("i-x"));
      x.addEventListener("click",function(){draft.gallery.splice(i,1);renderGallery();changed()});t.appendChild(x);box.appendChild(t)});
    if(draft.gallery.length<6){var add=Z.el("button",{type:"button",class:"gal-add"});add.appendChild(Z.icon("i-plus"));add.appendChild(Z.el("span",null,"Add photos"));
      add.addEventListener("click",function(){$("#galInput").click()});box.appendChild(add)}
  }
  $("#galInput").addEventListener("change",function(){
    var files=Array.prototype.slice.call(this.files,0,6-draft.gallery.length); this.value="";
    $("#saveState").textContent="Processing photos…";
    Promise.all(files.map(function(f){return Z.resizeImage(f,1000,300000).catch(function(e){return {err:e.message}})})).then(function(list){
      var bad=list.filter(function(x){return x&&x.err}); list.forEach(function(d){if(typeof d==="string")draft.gallery.push(d)});
      renderGallery(); changed(); if(bad.length) $("#saveState").textContent=bad[0].err;
    });
  });

  /* ---------- text fields + preview ---------- */
  TEXT.forEach(function(k){$("#p_"+k).addEventListener("input",function(){draft[k]=this.value;if(k==="name"){renderPhotos();header()}changed()})});
  $("#p_exchange").addEventListener("change",function(){draft.exchange=this.checked;changed()});
  $("#pvAd").addEventListener("change",preview);
  var pvTimer=null;
  function changed(){dirty=true;$("#saveState").textContent="Unsaved changes";clearTimeout(pvTimer);pvTimer=setTimeout(preview,60)}
  function preview(){Z.renderProfile($("#pvBox"),draft,{compact:true});$("#pvWall").classList.toggle("show",user.plan==="free"&&$("#pvAd").checked)}

  $("#saveBtn").addEventListener("click",function(){
    var btn=this;
    if(!String(draft.name).trim()){$("#saveState").textContent="Add your name before saving.";location.hash="profile";$("#p_name").focus();return}
    var badLink=draft.links.filter(function(l){return (l.label||l.url)&&(!l.label.trim()||!Z.safeUrl(l.url))});
    if(badLink.length){$("#saveState").textContent="Each custom link needs button text and a web address.";return}
    var emptySoc=draft.socials.filter(function(s){return !String(s.v).trim()});
    btn.disabled=true;$("#saveState").textContent="Saving…";
    store.saveProfile(draft).then(function(u){user=u;draft=Object.assign(Z.blankProfile(),JSON.parse(JSON.stringify(u.profile)));dirty=false;fillAll();
      $("#saveState").textContent=emptySoc.length?"Saved. Empty social fields were skipped.":"Saved. Your profile is live."})
      .catch(function(e){$("#saveState").textContent=e.message}).then(function(){btn.disabled=false});
  });
  addEventListener("beforeunload",function(e){if(dirty){e.preventDefault();e.returnValue=""}});

  /* ---------- overview ---------- */
  function overview(){
    var st=user.stats||{views:0,saves:0,clicks:{},daily:{}}, clicks=st.clicks||{}, total=0, k;
    for(k in clicks) total+=clicks[k];
    var days=[],today=new Date(); for(var i=13;i>=0;i--){var d=new Date(today);d.setDate(today.getDate()-i);var key=d.toISOString().slice(0,10);days.push({k:key,d:d,v:(st.daily||{})[key]||0})}
    var last7=days.slice(7).reduce(function(a,b){return a+b.v},0);
    $("#sViews").textContent=(st.views||0).toLocaleString("en-US"); $("#sViews7").textContent=last7+" in the last 7 days";
    $("#sClicks").textContent=total.toLocaleString("en-US"); $("#sSaves").textContent=(st.saves||0).toLocaleString("en-US");
    $("#sLeads").textContent=(user.leads||[]).length;
    var max=Math.max(1,Math.max.apply(null,days.map(function(x){return x.v}))), vb=$("#vBars"), va=$("#vAxis"); vb.innerHTML=""; va.innerHTML="";
    days.forEach(function(x,i){var b=Z.el("span",{class:"vbar"+(i===13?" now":""),title:x.d.toLocaleDateString()+": "+x.v+" views"});b.style.setProperty("--h",(x.v/max*100).toFixed(1));
      if(x.v)b.appendChild(Z.el("em",null,String(x.v)));vb.appendChild(b);va.appendChild(Z.el("span",null,i%2?"":x.d.getDate()+"/"+(x.d.getMonth()+1)))});
    var top=Object.keys(clicks).map(function(k){return [k,clicks[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,5), tl=$("#topLinks"); tl.innerHTML="";
    var tmax=top.length?top[0][1]:1;
    top.forEach(function(t){var name=t[0].indexOf("link:")===0?t[0].slice(5):((Z.platform(t[0])||{}).n||({call:"Call",email:"Email"})[t[0]]||t[0]);
      var li=Z.el("li"); var row=Z.el("div"); row.appendChild(Z.el("span",null,name)); row.appendChild(Z.el("span",null,String(t[1]))); li.appendChild(row);
      var m=Z.el("span",{class:"meter"}); var bar=Z.el("i"); bar.style.setProperty("--w",(t[1]/tmax*100).toFixed(0)); m.appendChild(bar); li.appendChild(m); tl.appendChild(li)});
    $("#topEmpty").hidden=top.length>0;
    var checks=[["Add a profile photo",!!draft.photo,"photo"],["Add your title",!!draft.headline,"profile"],["Write a short bio",!!draft.bio,"profile"],["Add 3 or more socials",draft.socials.filter(function(s){return s.v}).length>=3,"socials"],["Add gallery photos",draft.gallery.length>0,"profile"],["Get an NFC card",user.plan!=="free"||(user.orders||[]).some(function(o){return o.type==="card"}),"order"]];
    var done=checks.filter(function(c){return c[1]}).length, pct=Math.round(done/checks.length*100);
    $("#ring").style.setProperty("--p",pct); $("#ringNum").textContent=pct+"%";
    var ul=$("#checks"); ul.innerHTML="";
    checks.forEach(function(c){var li=Z.el("li",{class:c[1]?"is-done":""});li.appendChild(Z.icon(c[1]?"i-check":"i-plus"));
      if(c[1])li.appendChild(Z.el("span",null,c[0]));else{var a=Z.el("a",{href:c[2]==="order"?"#plan":"#profile","data-go":c[2]==="profile"?"":c[2]},c[0]);li.appendChild(a)}ul.appendChild(li)});
  }

  /* ---------- share: QR + card ---------- */
  function drawShare(){
    var url=store.profileUrl(user.username); $("#myLink").textContent=url.replace(/^https?:\/\//,"");
    var qr=$("#qr"); if(qr) Z.drawQR(qr,url,{color:qrColor,scale:12});
    var m=MATS.filter(function(x){return x[0]===cardMat})[0];
    $$("#myCard .ncard").forEach(function(c){c.className=c.className.replace(/\bm-\w+/,"")+" "+cardMat});
    $("#mcName").textContent=draft.name||"Your name"; $("#mcTitle").textContent=[draft.headline,draft.company].filter(Boolean).join(" · ");
    $("#mcUrl").textContent=url.replace(/^https?:\/\//,"").replace(/^www\./,"").slice(0,40);
    var mq=$("#mcQR"); if(mq) Z.drawQR(mq,url,{color:m[2],bg:null,scale:8,margin:0});
  }
  $("#copyLink").addEventListener("click",function(){
    var t=store.profileUrl(user.username),b=this,ok=function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy link"},1600)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,sel);else sel();
    function sel(){var r=document.createRange();r.selectNodeContents($("#myLink"));var s=getSelection();s.removeAllRanges();s.addRange(r)}
  });
  $("#dlQR").addEventListener("click",function(){var c=$("#qr");if(!c||!c.toDataURL)return;var a=document.createElement("a");a.href=c.toDataURL("image/png");a.download="zynk-"+user.username+"-qr.png";document.body.appendChild(a);a.click();a.remove()});

  /* ---------- contacts ---------- */
  function renderLeads(){
    var L=user.leads||[], box=$("#leads"); box.innerHTML="";
    $("#leadCount").hidden=!L.length; $("#leadCount").textContent=L.length; $("#leadsEmpty").hidden=L.length>0; $("#exportCsv").hidden=!L.length;
    L.forEach(function(l){
      var row=Z.el("div",{class:"lead"}); var av=Z.el("div",{class:"lead-av"},Z.initials(l.name)); row.appendChild(av);
      var info=Z.el("div",{class:"lead-info"}); info.appendChild(Z.el("b",null,l.name)); info.appendChild(Z.el("span",null,l.contact+" · "+new Date(l.created).toLocaleDateString()));
      if(l.note) info.appendChild(Z.el("p",null,l.note)); row.appendChild(info);
      var acts=Z.el("div",{class:"lead-acts"}), isMail=/@/.test(l.contact);
      var href=isMail?"mailto:"+l.contact:"https://wa.me/"+l.contact.replace(/\D/g,"").replace(/^0/,"94");
      var a=Z.el("a",{class:"btn ghost glass sm",href:href,target:"_blank",rel:"noopener"},isMail?"Email":"WhatsApp"); acts.appendChild(a);
      var del=Z.el("button",{type:"button",class:"icon-btn sm","aria-label":"Delete "+l.name}); del.appendChild(Z.icon("i-x"));
      del.addEventListener("click",function(){store.deleteLead(l.id).then(function(u){user=u;renderLeads();overview()})}); acts.appendChild(del);
      row.appendChild(acts); box.appendChild(row);
    });
  }
  $("#exportCsv").addEventListener("click",function(){
    var q=function(v){return '"'+String(v||"").replace(/"/g,'""')+'"'};
    var csv=["Name,Contact,Note,Date"].concat((user.leads||[]).map(function(l){return [q(l.name),q(l.contact),q(l.note),q(l.created.slice(0,10))].join(",")})).join("\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="zynk-contacts.csv";document.body.appendChild(a);a.click();a.remove();
  });

  /* ---------- plan + orders ---------- */
  function planState(){$("#upgrade").hidden=user.plan!=="free";$("#adfree").hidden=user.plan==="free"}
  function renderOrders(){
    var box=$("#orders"); box.innerHTML="";
    (user.orders||[]).forEach(function(o){var row=Z.el("div",{class:"order"}),left=Z.el("div");
      left.appendChild(Z.el("b",null,o.type==="pro"?"Pro plan":(o.qty+" × "+o.material)));
      left.appendChild(Z.el("span",null," · "+new Date(o.created).toLocaleDateString()+" · #"+o.id));
      row.appendChild(left); row.appendChild(Z.el("span",{class:"status"},o.status==="requested"?"Requested":o.status)); box.appendChild(row)});
    $("#noOrders").hidden=(user.orders||[]).length>0;
  }
  $("#orderForm").addEventListener("submit",function(e){
    e.preventDefault(); var f=this, err=$(".err",f);
    var o={type:"card",material:$("#oMat").value,qty:$("#oQty").value,address:$("#oAddr").value.trim(),phone:$("#oPhone").value.trim()};
    if(!o.address||!o.phone){err.textContent="Add a delivery address and a phone number.";err.classList.add("show");return}
    err.classList.remove("show");
    store.order(o).then(function(u){user=u;renderOrders();overview();f.reset();$("#orderMsg").textContent="Card requested. We'll call you to confirm the design and payment."}).catch(function(x){err.textContent=x.message;err.classList.add("show")});
  });
  $("#proBtn").addEventListener("click",function(){store.order({type:"pro"}).then(function(u){user=u;renderOrders();$("#orderMsg").textContent="Pro requested. We'll send you a payment link."}).catch(function(x){$("#orderMsg").textContent=x.message})});
  $$("[data-demo-plan]").forEach(function(b){b.addEventListener("click",function(){store.setPlan(b.dataset.demoPlan).then(function(u){user=u;header();planState();renderOrders();overview();preview()})})});
  $("#logout").addEventListener("click",function(){store.logout().then(function(){location.href="index.html"})});
})();
