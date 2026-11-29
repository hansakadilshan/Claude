/* Zynk site behaviour. Every feature checks that its elements exist, so one script serves all pages. */
(function(){
  var d=document.documentElement; d.classList.add("js");
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var fmt=function(n){return "LKR "+Math.round(n).toLocaleString("en-US")};
  var IO="IntersectionObserver" in window;

  /* ---------- light / dark theme ---------- */
  var mq=window.matchMedia?matchMedia("(prefers-color-scheme: dark)"):null;
  function current(){var t=d.getAttribute("data-theme");return t||(mq&&mq.matches?"dark":"light")}
  function paint(){var dark=current()==="dark";$$(".theme-btn").forEach(function(b){b.setAttribute("aria-label",dark?"Switch to light theme":"Switch to dark theme");b.title=dark?"Light theme":"Dark theme"})}
  $$(".theme-btn").forEach(function(b){b.addEventListener("click",function(){
    var next=current()==="dark"?"light":"dark"; d.setAttribute("data-theme",next);
    try{localStorage.setItem("zynk-theme",next)}catch(e){}
    paint();
  })});
  if(mq&&mq.addEventListener)mq.addEventListener("change",paint);
  paint();

  /* ---------- glass highlight follows pointer ---------- */
  document.addEventListener("pointermove",function(e){
    var g=e.target.closest&&e.target.closest(".glass"); if(!g) return;
    var r=g.getBoundingClientRect(); g.style.setProperty("--mx",(e.clientX-r.left)+"px"); g.style.setProperty("--my",(e.clientY-r.top)+"px");
    if(!g.classList.contains("lit")){$$(".glass.lit").forEach(function(x){x.classList.remove("lit")});g.classList.add("lit")}
  },{passive:true});

  /* ---------- liquid blob helper (nav links, segmented controls) ---------- */
  function blobFor(container){
    var blob=$(".blob",container);
    return function(el){ if(!blob||!el) return; blob.style.left=el.offsetLeft+"px"; blob.style.width=el.offsetWidth+"px"; blob.style.opacity=1 };
  }

  /* ---------- nav ---------- */
  var nav=$("#nav");
  if(nav) addEventListener("scroll",function(){nav.classList.toggle("compact",scrollY>60)},{passive:true});
  var links=$("#links");
  if(links){
    var toLink=blobFor(links), active=$("a.active",links);
    function rest(){ if(active) toLink(active); else $(".blob",links).style.opacity=0 }
    $$("a",links).forEach(function(a){a.addEventListener("mouseenter",function(){toLink(a)})});
    links.addEventListener("mouseleave",rest);
    rest(); addEventListener("resize",rest); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(rest);
  }
  var mb=$("#menuBtn"), sheet=$("#sheet");
  if(mb&&sheet){
    var setSheet=function(o){sheet.classList.toggle("open",o);mb.setAttribute("aria-expanded",o);var s=$$("span",mb);s[0].style.transform=o?"translateY(3px) rotate(45deg)":"";s[1].style.transform=o?"translateY(-3px) rotate(-45deg)":""};
    mb.addEventListener("click",function(){setSheet(!sheet.classList.contains("open"))});
    $$("a",sheet).forEach(function(a){a.addEventListener("click",function(){setSheet(false)})});
  }

  /* ---------- reveal on scroll (content stays readable at rest) ---------- */
  if(IO&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.remove("pre");io.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px"});
    $$(".rv").forEach(function(el){if(el.getBoundingClientRect().top>innerHeight){el.classList.add("pre");io.observe(el)}});
  }

  function show(phone,i){$$(".view",phone).forEach(function(v,k){v.classList.toggle("on",k===i)})}

  /* ---------- home hero: phone taps the stand ---------- */
  var stage=$("#stage"), heroPhone=$("#heroPhone");
  if(stage&&heroPhone){
    var toast=$("#heroToast"), hi=0, n=$$(".view",heroPhone).length;
    var tap=function(){
      hi=(hi+1)%n;
      if(reduce){show(heroPhone,hi);return}
      stage.classList.add("tap");
      setTimeout(function(){toast&&toast.classList.add("show")},500);
      setTimeout(function(){show(heroPhone,hi)},900);
      setTimeout(function(){stage.classList.remove("tap")},1500);
      setTimeout(function(){toast&&toast.classList.remove("show")},2300);
    };
    setTimeout(function(){tap();setInterval(tap,4200)},1600);
  }

  /* ---------- solutions: sticky scroll story ---------- */
  var steps=$$(".step"), storyPhone=$("#storyPhone");
  if(steps.length&&storyPhone){
    var activate=function(i){steps.forEach(function(s,k){s.classList.toggle("active",k===i)});show(storyPhone,i)};
    activate(0);
    if(IO){var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)activate(+e.target.dataset.i)})},{rootMargin:"-45% 0px -45% 0px"});steps.forEach(function(s){so.observe(s)})}
  }

  /* ---------- cards: profile builder demo (uses the real profile renderer) ---------- */
  var bBox=$("#bBox"), Z=window.Zynk;
  if(bBox&&Z&&Z.renderProfile){
    var demo={name:"Nadeesha Perera",headline:"Wedding photographer",company:"",location:"Kandy, Sri Lanka",bio:"",phone:"0771234567",email:"",photo:"",cover:"",layout:"classic",theme:Z.THEMES[0][0],exchange:true,
      socials:[{k:"whatsapp",v:"0771234567"},{k:"instagram",v:"nadeesha.studio"},{k:"linkedin",v:"nadeesha"},{k:"behance",v:"nadeesha"}],links:[{label:"View my portfolio",url:"nadeesha.lk"}],gallery:[]};
    var wall=$("#adwall"), cont=$("#adCont"), plan="free", timer=null;
    var renderB=function(){Z.renderProfile(bBox,demo,{compact:true});var t=$("#bThumb");t.innerHTML="";if(demo.photo){var im=document.createElement("img");im.src=demo.photo;im.alt="";t.appendChild(im)}else t.textContent=Z.initials(demo.name)};
    $("#bInName").addEventListener("input",function(){demo.name=this.value;renderB()});
    $("#bInTitle").addEventListener("input",function(){demo.headline=this.value;renderB()});
    $("#bPhotoBtn").addEventListener("click",function(){Z.photoBuilder.open({kind:"photo",src:demo.photo}).then(function(d){if(d){demo.photo=d;renderB()}})});
    var lays=$("#bLayouts"), toLay=blobFor(lays);
    Z.LAYOUTS.forEach(function(l,i){var b=document.createElement("button");b.type="button";b.textContent=l[1];b.setAttribute("aria-pressed",i===0);
      b.addEventListener("click",function(){$$("button",lays).forEach(function(x){x.setAttribute("aria-pressed",x===b)});toLay(b);demo.layout=l[0];renderB()});lays.appendChild(b)});
    var th=$("#themes");
    Z.THEMES.forEach(function(t,i){var b=document.createElement("button");b.type="button";b.className="sw";b.style.background=t[0];b.setAttribute("aria-label",t[1]);b.setAttribute("aria-pressed",i===0);
      b.addEventListener("click",function(){$$(".sw",th).forEach(function(x){x.setAttribute("aria-pressed",x===b)});demo.theme=t[0];renderB()});th.appendChild(b)});
    var soc=$("#bSoc"), SAMPLE={whatsapp:"0771234567",instagram:"nadeesha.studio",linkedin:"nadeesha",behance:"nadeesha",facebook:"nadeesha",tiktok:"nadeesha",youtube:"nadeesha",x:"nadeesha"};
    Object.keys(SAMPLE).forEach(function(k){var p=Z.platform(k);var b=document.createElement("button");b.type="button";b.className="plat";
      b.setAttribute("aria-pressed",demo.socials.some(function(s){return s.k===k}));b.appendChild(Z.icon("b-"+k));var sp=document.createElement("span");sp.textContent=p.n;b.appendChild(sp);
      b.addEventListener("click",function(){var on=b.getAttribute("aria-pressed")==="true";if(on)demo.socials=demo.socials.filter(function(s){return s.k!==k});else demo.socials.push({k:k,v:SAMPLE[k]});b.setAttribute("aria-pressed",!on);renderB()});soc.appendChild(b)});
    var closeWall=function(){clearInterval(timer);wall.classList.remove("show")};
    var scan=function(){
      closeWall(); if(plan!=="free") return;
      var c=3; cont.textContent="Continue in "+c; cont.disabled=true;
      setTimeout(function(){wall.classList.add("show")},reduce?0:250);
      timer=setInterval(function(){c--;if(c>0){cont.textContent="Continue in "+c}else{clearInterval(timer);cont.textContent="Continue to profile";cont.disabled=false}},1000);
    };
    cont.addEventListener("click",function(){if(!cont.disabled)closeWall()});
    $("#replay").addEventListener("click",scan);
    var plansEl=$("#plans"), toPlan=blobFor(plansEl);
    var notes={free:"Visitors see a Zynk banner first, then tap Continue.",pro:"Pro plan: visitors go straight to your profile.",card:"NFC card owners get an ad-free profile, with no monthly fee."};
    $$("button",plansEl).forEach(function(b){b.addEventListener("click",function(){
      $$("button",plansEl).forEach(function(x){x.setAttribute("aria-pressed",x===b)});toPlan(b);plan=b.dataset.p;$("#planNote").textContent=notes[plan];scan();
    })});
    var placeSeg=function(){toPlan($("button[aria-pressed=true]",plansEl));toLay($("button[aria-pressed=true]",lays))};
    renderB(); placeSeg(); addEventListener("resize",placeSeg); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(placeSeg);
    if(IO){new IntersectionObserver(function(es,o){if(es[0].isIntersecting){scan();o.disconnect()}},{threshold:.5}).observe($("#bPhone"))}
  }

  /* ---------- cards: 3D card designer with QR on the back ---------- */
  var cfInner=$("#cfInner"), cs=$("#cardStage");
  if(cfInner&&cs){
    var flipped=false, tiltX=0, tiltY=0, mat="m-black", QRC={"m-black":"#f3f4f6","m-white":"#0d0e11","m-wood":"#fdf2e3","m-steel":"#141820","m-gold":"#2b1f05"};
    var apply=function(){cfInner.style.transform="rotateY("+((flipped?180:0)+tiltY)+"deg) rotateX("+tiltX+"deg)"};
    var slugN=function(){return (($("#inName").value||"you").trim().split(/\s+/)[0]||"you").toLowerCase().replace(/[^a-z0-9]/g,"")||"you"};
    var drawCardQR=function(){var url="https://zynk.lk/u/"+slugN();$("#cUrl").textContent="zynk.lk/u/"+slugN();var c=$("#cQR");if(c&&window.Zynk&&Zynk.drawQR)Zynk.drawQR(c,url,{color:QRC[mat],bg:null,scale:8,margin:0})};
    cs.addEventListener("pointermove",function(e){
      if(reduce) return; var r=cs.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      tiltY=(x-.5)*20; tiltX=(.5-y)*14; cfInner.style.transition="transform .25s ease-out"; apply();
      $$(".ncard",cfInner).forEach(function(c){c.style.setProperty("--gx",(x*100)+"%");c.style.setProperty("--gy",(y*100)+"%")});
    });
    cs.addEventListener("pointerleave",function(){tiltX=tiltY=0;cfInner.style.transition="";apply()});
    $("#cFlip").addEventListener("click",function(){flipped=!flipped;cfInner.style.transition="";apply();this.lastChild.textContent=flipped?"Flip to see the front":"Flip to see the back"});
    $("#inName").addEventListener("input",function(e){$("#cName").textContent=e.target.value||"Your name";drawCardQR()});
    $("#inTitle").addEventListener("input",function(e){$("#cTitle").textContent=e.target.value||"Title · Company"});
    $$("#swatches .sw").forEach(function(b){b.addEventListener("click",function(){
      $$("#swatches .sw").forEach(function(x){x.setAttribute("aria-pressed","false")}); b.setAttribute("aria-pressed","true");
      mat=b.dataset.m; $("#ncard").className="ncard cf-front "+mat; $("#ncardBack").className="ncard cf-back "+mat;
      $("#matName").textContent=b.dataset.name; $("#cPrice").textContent=fmt(+b.dataset.p); drawCardQR();
    })});
    drawCardQR();
  }

  /* ---------- solutions: dashboard ---------- */
  var dash=$("#dash");
  if(dash){
    var taps=[12,8,6,9,22,48,64,38,30,52,96,118,84,40], hours=["8a","9a","10a","11a","12p","1p","2p","3p","4p","5p","6p","7p","8p","9p"];
    var max=Math.max.apply(null,taps), barsEl=$("#bars"), axisEl=$("#axis");
    taps.forEach(function(v,i){var b=document.createElement("span");b.className="bar"+(v===max?" peak":"");b.style.setProperty("--h",(v/max*100).toFixed(1));b.style.transitionDelay=(i*45)+"ms";b.title=hours[i]+": "+v+" taps";barsEl.appendChild(b);
      var a=document.createElement("span");a.textContent=hours[i];axisEl.appendChild(a)});
    $(".chart-h small",dash).textContent="Peak "+max+" taps at "+hours[taps.indexOf(max)].replace("p"," PM").replace("a"," AM");
    var counted=false, count=function(){ if(counted) return; counted=true; dash.classList.add("on");
      $$("[data-count]",dash).forEach(function(el){var t=+el.dataset.count,p=el.dataset.prefix||"",s=performance.now(),dur=reduce?1:1400;
        (function f(now){var k=Math.min(1,(now-s)/dur),e=1-Math.pow(1-k,3);el.textContent=p+Math.round(t*e).toLocaleString("en-US");if(k<1)requestAnimationFrame(f)})(s)})};
    if(IO){new IntersectionObserver(function(es,o){if(es[0].isIntersecting){count();o.disconnect()}},{threshold:.25}).observe(dash)}else count();
  }

  /* ---------- solutions: multilingual menu ---------- */
  var langs=$("#langs");
  if(langs){
    var L={
      en:["Chicken Kottu Roti","Chopped roti stir-fried on the griddle with chicken, vegetables, egg and spices."],
      si:["චිකන් කොත්තු රොටි","කුකුළු මස්, එළවළු, බිත්තර සහ කුළුබඩු සමඟ කපා බැදූ රොටි."],
      ta:["சிக்கன் கொத்து ரொட்டி","கோழி, காய்கறிகள், முட்டை மற்றும் மசாலாவுடன் வறுத்த நறுக்கிய ரொட்டி."],
      de:["Chicken Kottu Roti","Gehacktes Roti, auf der heißen Platte mit Hähnchen, Gemüse, Ei und Gewürzen gebraten."],
      ru:["Котту роти с курицей","Рубленый роти, обжаренный на плите с курицей, овощами, яйцом и специями."],
      zh:["斯里兰卡鸡肉炒饼","切碎的罗蒂饼，与鸡肉、蔬菜、鸡蛋和香料一起在铁板上翻炒。"]
    };
    var toLang=blobFor(langs), dn=$("#dName"), dd=$("#dDesc");
    var setLang=function(btn){
      $$("button",langs).forEach(function(b){b.setAttribute("aria-pressed",b===btn)}); toLang(btn);
      var t=L[btn.dataset.l]; dn.classList.add("fade"); dd.classList.add("fade");
      setTimeout(function(){dn.textContent=t[0];dd.textContent=t[1];dn.lang=dd.lang=btn.dataset.l;dn.classList.remove("fade");dd.classList.remove("fade")},reduce?0:220);
    };
    $$("button",langs).forEach(function(b){b.addEventListener("click",function(){setLang(b)})});
    var placeLang=function(){toLang($("button[aria-pressed=true]",langs))};
    placeLang(); addEventListener("resize",placeLang); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(placeLang);
  }

  /* ---------- solutions: menu savings calculator ---------- */
  if($("#rT")){
    var STAND=3500, FEE=1000; /* first 3 months of hosting free */
    var calc=function(){
      var t=+$("#rT").value,m=+$("#rM").value,c=+$("#rC").value,r=+$("#rR").value;
      $("#oT").textContent=t;$("#oM").textContent=m;$("#oC").textContent=fmt(c);$("#oR").textContent=r;
      var print=m*c*r, y1=t*STAND+FEE*9, y2=FEE*12, save=print-y2;
      $("#xPrint").textContent=fmt(print);$("#xY1").textContent=fmt(y1);$("#xY2").textContent=fmt(y2);
      $("#xSave").textContent=save>0?fmt(save):"LKR 0";
      var monthly=print/12-FEE, be=monthly>0?Math.ceil(t*STAND/monthly):0;
      $("#xNote").textContent=be?"The stands pay for themselves in about "+be+" month"+(be===1?"":"s")+", before counting new reviews.":"At this size, the extra Google reviews are the main win.";
    };
    ["rT","rM","rC","rR"].forEach(function(id){$("#"+id).addEventListener("input",calc)}); calc();
  }

  /* ---------- page transitions ----------
     Browsers with cross-document View Transitions animate via CSS (@view-transition).
     Others get a JS fade: blur out on link click, blur in on load. */
  if(!("onpagereveal" in window)&&!reduce){
    d.classList.add("no-vt");
    document.addEventListener("click",function(e){
      var a=e.target.closest&&e.target.closest("a[href]"); if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||a.target==="_blank"||a.hasAttribute("download")) return;
      var href=a.getAttribute("href"); if(!/^[\w-]+\.html(#[\w-]*)?$/.test(href)) return;
      var here=location.pathname.split("/").pop()||"index.html"; if(href.split("#")[0]===here) return;
      e.preventDefault(); d.classList.add("leaving"); setTimeout(function(){location.href=href},260);
    });
    addEventListener("pageshow",function(e){if(e.persisted)d.classList.remove("leaving")});
  }
})();
