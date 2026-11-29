/* Zynk dashboard: edit the profile, preview it live, share it, upgrade. */
(function(){
  var Z=window.Zynk, $=function(s){return document.querySelector(s)}, user=null, store=null, dirty=false;
  var F=["name","headline","bio","phone","whatsapp","email"];
  var PLAN_TEXT={free:"Free plan · visitors see a Zynk banner",pro:"Pro · ad-free",card:"NFC Card · ad-free"};

  Z.ready.then(function(s){store=s;return s.me()}).then(function(u){
    if(!u){location.replace("login.html");return}
    user=u; fill(); $("#dash-app").hidden=false; $("#dash-loading").hidden=true;
    if(store.mode==="demo") $("#demoBox").hidden=false;
  }).catch(function(e){$("#dash-loading").textContent=e.message});

  function profile(){
    var p={theme:($("#themes2 .sw[aria-pressed=true]")||{}).dataset.c};
    F.forEach(function(k){p[k]=$("#p_"+k).value.trim()});
    p.links=Array.prototype.map.call(document.querySelectorAll(".linkrow"),function(r){return {label:r.children[0].value.trim(),url:r.children[1].value.trim()}}).filter(function(l){return l.label||l.url});
    return p;
  }
  function fill(){
    var p=user.profile||Z.blankProfile();
    F.forEach(function(k){$("#p_"+k).value=p[k]||""});
    document.querySelectorAll("#themes2 .sw").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.c===(p.theme||Z.THEMES[0]))});
    $("#linkList").innerHTML=""; (p.links||[]).forEach(function(l){addRow(l.label,l.url)});
    $("#hello").textContent="Hi, "+((p.name||user.username).split(" ")[0])+".";
    var pill=$("#planPill"); pill.className="pill-plan "+user.plan; pill.textContent=PLAN_TEXT[user.plan]||user.plan;
    $("#views").textContent=(user.views||0).toLocaleString("en-US");
    var url=store.profileUrl(user.username); $("#myLink").textContent=url.replace(/^https?:\/\//,""); $("#openLink").href=url;
    Z.drawQR($("#qr"),url);
    $("#upgrade").hidden=user.plan!=="free";
    $("#adfree").hidden=user.plan==="free";
    renderOrders(); preview();
  }
  function preview(){var p=profile();Z.renderProfile($("#pvBox"),p,{small:true});$("#pvUrl").textContent="zynk.lk/"+user.username;$("#pvWall").classList.toggle("show",user.plan==="free"&&$("#pvAd").checked)}
  function addRow(label,url){
    var r=Z.el("div",{class:"linkrow"});
    var a=Z.el("input",{class:"field",placeholder:"Button text, e.g. Portfolio",maxlength:"30","aria-label":"Button text"}); a.value=label||"";
    var b=Z.el("input",{class:"field",placeholder:"https://…",maxlength:"200","aria-label":"Link address",inputmode:"url"}); b.value=url||"";
    var x=Z.el("button",{type:"button",class:"icon-btn","aria-label":"Remove link"}); x.innerHTML='<svg><use href="#i-minus"/></svg>';
    x.addEventListener("click",function(){r.remove();changed()});
    r.appendChild(a);r.appendChild(b);r.appendChild(x);$("#linkList").appendChild(r);
  }
  function changed(){dirty=true;$("#saveState").textContent="Unsaved changes";preview()}
  function renderOrders(){
    var box=$("#orders"); box.innerHTML="";
    (user.orders||[]).forEach(function(o){
      var row=Z.el("div",{class:"order"}), left=Z.el("div");
      left.appendChild(Z.el("b",null,o.type==="pro"?"Pro plan":(o.qty+" × "+o.material)));
      left.appendChild(Z.el("span",null," · "+new Date(o.created).toLocaleDateString()+" · #"+o.id));
      row.appendChild(left); row.appendChild(Z.el("span",{class:"status"},o.status==="requested"?"Requested":o.status)); box.appendChild(row);
    });
    $("#noOrders").hidden=(user.orders||[]).length>0;
  }

  document.addEventListener("input",function(e){if(e.target.closest("#editor")&&!e.target.closest("#orderForm"))changed()});
  $("#pvAd").addEventListener("change",preview);
  document.querySelectorAll("#themes2 .sw").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll("#themes2 .sw").forEach(function(x){x.setAttribute("aria-pressed",x===b)});changed()})});
  $("#addLink").addEventListener("click",function(){if(document.querySelectorAll(".linkrow").length>=8)return;addRow();changed();var rows=document.querySelectorAll(".linkrow");rows[rows.length-1].children[0].focus()});

  $("#saveBtn").addEventListener("click",function(){
    var btn=this,p=profile();
    if(!p.name){$("#saveState").textContent="Add your name before saving.";$("#p_name").focus();return}
    var bad=p.links.filter(function(l){return !l.label||!Z.safeUrl(l.url)});
    if(bad.length){$("#saveState").textContent="Each link needs button text and a web address.";return}
    btn.disabled=true;$("#saveState").textContent="Saving…";
    store.saveProfile(p).then(function(u){user=u;dirty=false;$("#saveState").textContent="Saved. Your profile is live.";$("#hello").textContent="Hi, "+(u.profile.name.split(" ")[0])+"."})
      .catch(function(e){$("#saveState").textContent=e.message}).then(function(){btn.disabled=false});
  });
  addEventListener("beforeunload",function(e){if(dirty){e.preventDefault();e.returnValue=""}});

  $("#copyLink").addEventListener("click",function(){
    var t=store.profileUrl(user.username),b=this;
    var ok=function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy link"},1600)};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){selectLink()})}else selectLink();
  });
  function selectLink(){var r=document.createRange();r.selectNodeContents($("#myLink"));var s=getSelection();s.removeAllRanges();s.addRange(r)}
  $("#dlQR").addEventListener("click",function(){var c=$("#qr");if(!c.toDataURL)return;var a=document.createElement("a");a.href=c.toDataURL("image/png");a.download="zynk-"+user.username+"-qr.png";document.body.appendChild(a);a.click();a.remove()});

  $("#orderForm").addEventListener("submit",function(e){
    e.preventDefault(); var f=this, err=f.querySelector(".err");
    var o={type:"card",material:f.querySelector("#oMat").value,qty:f.querySelector("#oQty").value,address:f.querySelector("#oAddr").value.trim(),phone:f.querySelector("#oPhone").value.trim()};
    if(!o.address||!o.phone){err.textContent="Add a delivery address and a phone number.";err.classList.add("show");return}
    err.classList.remove("show");
    store.order(o).then(function(u){user=u;renderOrders();f.reset();f.closest("details").open=false;$("#orderMsg").textContent="Card requested. We'll call you to confirm the design and payment."}).catch(function(x){err.textContent=x.message;err.classList.add("show")});
  });
  $("#proBtn").addEventListener("click",function(){
    store.order({type:"pro"}).then(function(u){user=u;renderOrders();$("#orderMsg").textContent="Pro requested. We'll send you a payment link."}).catch(function(x){$("#orderMsg").textContent=x.message});
  });
  document.querySelectorAll("[data-demo-plan]").forEach(function(b){b.addEventListener("click",function(){
    store.setPlan(b.dataset.demoPlan).then(function(u){user=u;fill()});
  })});
  $("#logout").addEventListener("click",function(){store.logout().then(function(){location.href="index.html"})});
})();
