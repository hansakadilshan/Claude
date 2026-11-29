/* Public profile page: zynk.lk/u/<name> (server) or p.html#<name> (static/demo). */
(function(){
  var Z=window.Zynk, $=function(s){return document.querySelector(s)};
  function name(){
    var m=location.pathname.match(/\/u\/([a-z0-9-]+)/i); if(m) return m[1];
    return Z.cleanUser((location.hash||"").slice(1)||new URLSearchParams(location.search).get("u")||"");
  }
  function load(){
    var u=name(), card=$("#pcard");
    if(!u){notFound("No profile name in this link.");return}
    Z.ready.then(function(s){return s.publicProfile(u)}).then(function(p){
      if(!p){notFound("We couldn't find zynk.lk/"+u+".");return}
      document.title=(p.profile.name||p.username)+" · Zynk";
      Z.renderProfile(card,p.profile);
      if(p.plan==="free"){
        var made=Z.el("a",{class:"made",href:"signup.html"}); made.innerHTML='<svg aria-hidden="true"><use href="#i-logo"/></svg>';
        made.appendChild(document.createTextNode("Made with Zynk · Create yours free")); card.appendChild(made);
        showWall(p.profile.name);
      }
    }).catch(function(e){notFound(e.message)});
  }
  function notFound(msg){
    var c=$("#pcard"); c.innerHTML=""; c.classList.add("pempty");
    c.appendChild(Z.el("h1",{style:"font-size:1.8rem"},"Profile not found"));
    c.appendChild(Z.el("p",{class:"head2"},msg));
    var a=Z.el("a",{class:"btn primary",href:"signup.html",style:"margin-top:20px"},"Create your free profile"); c.appendChild(a);
  }
  function showWall(n){
    var w=$("#pwall"), b=$("#pwCont"), t=3;
    var label=n?("Continue to "+n.split(" ")[0]+"'s profile"):"Continue to profile";
    w.hidden=false; requestAnimationFrame(function(){w.classList.add("show")}); w.setAttribute("aria-hidden","false");
    b.disabled=true; b.textContent="Continue in "+t;
    var iv=setInterval(function(){t--;if(t>0){b.textContent="Continue in "+t}else{clearInterval(iv);b.disabled=false;b.textContent=label;b.focus()}},1000);
    b.addEventListener("click",function(){if(b.disabled)return;w.classList.remove("show");w.setAttribute("aria-hidden","true");setTimeout(function(){w.hidden=true},450)});
  }
  addEventListener("hashchange",function(){location.reload()});
  load();
})();
