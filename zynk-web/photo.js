/* Zynk Photo Builder: crop, zoom, rotate and finish a photo, export a compressed JPEG data URL.
   Zynk.photoBuilder.open({kind:"photo"|"cover", src?}) -> Promise<dataURL|null>
   Zynk.resizeImage(file, maxSide, maxChars) -> Promise<dataURL>  (gallery uploads) */
(function(){
  var Z=window.Zynk=window.Zynk||{};
  var FILTERS=[["none","Original"],["grayscale(1) contrast(1.08)","Mono"],["contrast(1.15) saturate(1.1)","Crisp"],["sepia(.22) saturate(1.1) brightness(1.03)","Warm"],["saturate(.85) hue-rotate(-8deg) brightness(1.04)","Cool"],["brightness(1.06) contrast(.92) saturate(.9)","Soft"]];
  var KIND={photo:{fw:300,fh:300,ow:520,oh:520,max:250000,round:true,title:"Profile photo"},cover:{fw:420,fh:150,ow:1200,oh:430,max:400000,round:false,title:"Cover photo"}};
  var canFilter=(function(){try{return "filter" in document.createElement("canvas").getContext("2d")}catch(e){return false}})();

  function loadFile(file){return new Promise(function(res,rej){
    if(!file||!/^image\//.test(file.type))return rej(new Error("Choose a JPG, PNG or WebP image."));
    if(file.size>15*1024*1024)return rej(new Error("That image is over 15 MB. Choose a smaller one."));
    var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){res(im)};im.onerror=function(){rej(new Error("That file couldn't be opened as an image."))};im.src=r.result};r.onerror=function(){rej(new Error("That file couldn't be read."))};r.readAsDataURL(file)})}
  function encode(canvas,max){var q=.88,d=canvas.toDataURL("image/jpeg",q);while(d.length>max&&q>.4){q-=.08;d=canvas.toDataURL("image/jpeg",q)}return d}

  Z.resizeImage=function(file,maxSide,maxChars){return loadFile(file).then(function(im){
    var k=Math.min(1,(maxSide||1000)/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");
    c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);return encode(c,maxChars||300000)})};

  function build(){
    var w=document.createElement("div"); w.className="pb-wrap"; w.hidden=true;
    w.innerHTML='<div class="pb glass strong" role="dialog" aria-modal="true" aria-labelledby="pbTitle">'+
      '<div class="pb-top"><h3 id="pbTitle">Photo</h3><button type="button" class="icon-btn" data-x aria-label="Close"><svg><use href="#i-x"/></svg></button></div>'+
      '<div class="pb-body">'+
        '<div class="pb-stage"><div class="pb-frame"><canvas class="pb-cv"></canvas><div class="pb-mask"></div>'+
          '<label class="pb-empty"><input type="file" accept="image/*" hidden><svg><use href="#i-camera"/></svg><b>Choose a photo</b><span>or drop it here</span></label></div>'+
          '<p class="pb-hint">Drag to position · scroll or use the slider to zoom</p></div>'+
        '<div class="pb-tools">'+
          '<div><label class="pb-lab" for="pbZoom">Zoom</label><input type="range" id="pbZoom" min="1" max="4" step="0.01" value="1"></div>'+
          '<div><label class="pb-lab" for="pbLight">Brightness</label><input type="range" id="pbLight" min="0.7" max="1.3" step="0.01" value="1"></div>'+
          '<div class="pb-filters-wrap"><span class="pb-lab">Finish</span><div class="pb-filters"></div></div>'+
          '<div class="pb-row"><button type="button" class="btn ghost glass sm" data-rot><svg><use href="#i-rotate"/></svg>Rotate</button><label class="btn ghost glass sm pb-change"><input type="file" accept="image/*" hidden><svg><use href="#i-image"/></svg>Change photo</label></div>'+
        '</div>'+
      '</div>'+
      '<p class="err pb-err" role="alert"></p>'+
      '<div class="pb-foot"><button type="button" class="btn ghost glass" data-x>Cancel</button><button type="button" class="btn primary" data-use disabled>Use photo</button></div>'+
    '</div>';
    document.body.appendChild(w); return w;
  }

  var ui=null;
  Z.photoBuilder={open:function(o){
    o=o||{}; var K=KIND[o.kind]||KIND.photo; if(!ui) ui=build();
    var w=ui, cv=w.querySelector(".pb-cv"), ctx=cv.getContext("2d"), frame=w.querySelector(".pb-frame"), zoomEl=w.querySelector("#pbZoom"), lightEl=w.querySelector("#pbLight"), useB=w.querySelector("[data-use]"), err=w.querySelector(".pb-err");
    var dpr=Math.min(2,window.devicePixelRatio||1), img=null, rot=0, zoom=1, ox=0, oy=0, filt="none", light=1, lastFocus=document.activeElement;
    w.querySelector("#pbTitle").textContent=K.title;
    frame.style.width=K.fw+"px"; frame.style.aspectRatio=K.fw+"/"+K.fh; frame.classList.toggle("round",K.round);
    var fw=function(){return frame.clientWidth}, fh=function(){return frame.clientHeight};
    var fbox=w.querySelector(".pb-filters"); fbox.innerHTML="";
    w.querySelector(".pb-filters-wrap").hidden=!canFilter;
    FILTERS.forEach(function(f,i){var b=document.createElement("button");b.type="button";b.className="pb-chip";b.textContent=f[1];b.setAttribute("aria-pressed",i===0);
      b.onclick=function(){filt=f[0];fbox.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",x===b)});draw()};fbox.appendChild(b)});
    zoomEl.value=1; lightEl.value=1; err.classList.remove("show");

    function dims(){var sw=rot%180?img.naturalHeight:img.naturalWidth, sh=rot%180?img.naturalWidth:img.naturalHeight;return {sw:sw,sh:sh,base:Math.max(fw()/sw,fh()/sh)}}
    function clamp(){var d=dims(),s=d.base*zoom,mx=Math.max(0,(d.sw*s-fw())/2),my=Math.max(0,(d.sh*s-fh())/2);ox=Math.max(-mx,Math.min(mx,ox));oy=Math.max(-my,Math.min(my,oy))}
    function paint(c,W,H,k){var d=dims(),s=d.base*zoom*k;c.save();c.fillStyle="#fff";c.fillRect(0,0,W,H);
      if(canFilter)c.filter=(filt==="none"?"":filt+" ")+"brightness("+light+")";
      c.translate(W/2+ox*k,H/2+oy*k);c.rotate(rot*Math.PI/180);c.scale(s,s);c.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);c.restore()}
    function draw(){cv.width=fw()*dpr;cv.height=fh()*dpr;cv.style.width=fw()+"px";cv.style.height=fh()+"px";if(!img){ctx.clearRect(0,0,cv.width,cv.height);return}clamp();paint(ctx,cv.width,cv.height,dpr)}
    function setImg(im){img=im;rot=0;zoom=1;ox=oy=0;zoomEl.value=1;w.classList.add("has-img");useB.disabled=false;draw()}
    function pick(file){loadFile(file).then(setImg).catch(function(e){err.textContent=e.message;err.classList.add("show")})}

    w.querySelectorAll("input[type=file]").forEach(function(inp){inp.value="";inp.onchange=function(){if(inp.files[0])pick(inp.files[0])}});
    frame.ondragover=function(e){e.preventDefault()}; frame.ondrop=function(e){e.preventDefault();if(e.dataTransfer.files[0])pick(e.dataTransfer.files[0])};
    zoomEl.oninput=function(){zoom=+zoomEl.value;draw()}; lightEl.oninput=function(){light=+lightEl.value;draw()};
    w.querySelector("[data-rot]").onclick=function(){if(img){rot=(rot+90)%360;draw()}};
    var drag=null;
    frame.onpointerdown=function(e){if(!img)return;drag={x:e.clientX,y:e.clientY,ox:ox,oy:oy};frame.setPointerCapture(e.pointerId)};
    frame.onpointermove=function(e){if(!drag)return;ox=drag.ox+e.clientX-drag.x;oy=drag.oy+e.clientY-drag.y;draw()};
    frame.onpointerup=frame.onpointercancel=function(){drag=null};
    frame.onwheel=function(e){if(!img)return;e.preventDefault();zoom=Math.max(1,Math.min(4,zoom-e.deltaY*.0015));zoomEl.value=zoom;draw()};
    frame.onkeydown=function(e){if(!img)return;var st=e.shiftKey?20:6;if(e.key==="ArrowLeft")ox-=st;else if(e.key==="ArrowRight")ox+=st;else if(e.key==="ArrowUp")oy-=st;else if(e.key==="ArrowDown")oy+=st;else return;e.preventDefault();draw()};
    frame.tabIndex=0;

    w.classList.remove("has-img"); useB.disabled=true; img=null;
    w.hidden=false; requestAnimationFrame(function(){w.classList.add("show");draw()});
    if(o.src){var im=new Image();im.onload=function(){setImg(im)};im.src=o.src}
    setTimeout(function(){(w.querySelector(".pb-empty")||useB).focus&&frame.focus()},60);

    return new Promise(function(resolve){
      function close(v){w.classList.remove("show");setTimeout(function(){w.hidden=true},300);document.removeEventListener("keydown",esc);lastFocus&&lastFocus.focus&&lastFocus.focus();resolve(v)}
      function esc(e){if(e.key==="Escape")close(null)}
      document.addEventListener("keydown",esc);
      w.querySelectorAll("[data-x]").forEach(function(b){b.onclick=function(){close(null)}});
      w.onclick=function(e){if(e.target===w)close(null)};
      useB.onclick=function(){if(!img)return;var out=document.createElement("canvas");out.width=K.ow;out.height=K.oh;paint(out.getContext("2d"),K.ow,K.oh,K.ow/fw());close(encode(out,K.max))};
    });
  }};
})();
