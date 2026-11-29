/* Public profile: /u/<name> (server) or p.html#<name> (static / demo). */
(function(){
  var Z=window.Zynk, $=function(s){return document.querySelector(s)}, uname="", data=null;
  function name(){
    var m=location.pathname.match(/\/u\/([a-z0-9-]+)/i); if(m) return m[1].toLowerCase();
    return Z.cleanUser((location.hash||"").slice(1)||new URLSearchParams(location.search).get("u")||"");
  }
  function load(){
    uname=name(); var card=$("#pcard");
    if(!uname){notFound("This link doesn't include a profile name.");return}
    Z.ready.then(function(s){return s.publicProfile(uname)}).then(function(p){
      if(!p){notFound("We couldn't find zynk.lk/"+uname+".");return}
      data=p; document.title=(p.profile.name||p.username)+" · Zynk";
      Z.renderProfile(card,p.profile,{onEvent:function(k){Z.store.track(uname,k)},onExchange:openLead,onPhoto:openPhoto});
      if(p.plan==="free"){
        var made=Z.el("a",{class:"made",href:"signup.html"}); made.appendChild(Z.icon("i-logo"));
        made.appendChild(document.createTextNode("Made with Zynk · Create yours free")); card.appendChild(made);
        showWall(p.profile.name);
      }
      card.classList.add("in");
    }).catch(function(e){notFound(e.message)});
  }
  function notFound(msg){
    var c=$("#pcard"); c.innerHTML=""; c.className="pcard glass strong pempty in";
    c.appendChild(Z.el("h1",null,"Profile not found"));
    c.appendChild(Z.el("p",null,msg));
    c.appendChild(Z.el("a",{class:"btn primary",href:"signup.html"},"Create your free profile"));
  }
  function showWall(n){
    var w=$("#pwall"), b=$("#pwCont"), t=3, label=n?("Continue to "+n.split(" ")[0]+"'s profile"):"Continue to profile";
    w.hidden=false; requestAnimationFrame(function(){w.classList.add("show")}); w.setAttribute("aria-hidden","false");
    b.disabled=true; b.textContent="Continue in "+t;
    var iv=setInterval(function(){t--;if(t>0){b.textContent="Continue in "+t}else{clearInterval(iv);b.disabled=false;b.textContent=label;b.focus()}},1000);
    b.addEventListener("click",function(){if(b.disabled)return;w.classList.remove("show");w.setAttribute("aria-hidden","true");setTimeout(function(){w.hidden=true},450)});
  }
  /* exchange contact sheet */
  var sheet=$("#leadSheet");
  function openLead(){sheet.hidden=false;requestAnimationFrame(function(){sheet.classList.add("show")});$("#leadTo").textContent=(data.profile.name||"").split(" ")[0]||"them";setTimeout(function(){$("#ldName").focus()},200)}
  function closeLead(){sheet.classList.remove("show");setTimeout(function(){sheet.hidden=true},350)}
  sheet.addEventListener("click",function(e){if(e.target===sheet||e.target.closest("[data-close]"))closeLead()});
  $("#leadForm").addEventListener("submit",function(e){
    e.preventDefault(); var f=this, err=f.querySelector(".err"), btn=f.querySelector("button[type=submit]");
    var d={name:$("#ldName").value.trim(),contact:$("#ldContact").value.trim(),note:$("#ldNote").value.trim()};
    if(!d.name||!d.contact){err.textContent="Add your name and a phone number or email.";err.classList.add("show");return}
    err.classList.remove("show"); btn.disabled=true;
    Z.store.lead(uname,d).then(function(){f.hidden=true;$("#leadDone").hidden=false;$("#leadDoneName").textContent=(data.profile.name||"").split(" ")[0]||"They"})
      .catch(function(x){err.textContent=x.message;err.classList.add("show")}).then(function(){btn.disabled=false});
  });
  /* photo lightbox */
  var lb=$("#lightbox"), li=0;
  function openPhoto(i){li=i;show();lb.hidden=false;requestAnimationFrame(function(){lb.classList.add("show")})}
  function show(){var g=data.profile.gallery;$("#lbImg").src=g[li];$("#lbCount").textContent=(li+1)+" / "+g.length}
  function closeLb(){lb.classList.remove("show");setTimeout(function(){lb.hidden=true},300)}
  lb.addEventListener("click",function(e){var g=data.profile.gallery;if(e.target.closest("[data-prev]")){li=(li-1+g.length)%g.length;show()}else if(e.target.closest("[data-next]")){li=(li+1)%g.length;show()}else if(e.target===lb||e.target.closest("[data-close]"))closeLb()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(!lb.hidden)closeLb();if(!sheet.hidden)closeLead()}});
  addEventListener("hashchange",function(){location.reload()});
  load();
})();
