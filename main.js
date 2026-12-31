(function(){
"use strict";
var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var finePointer = window.matchMedia("(pointer: fine)").matches;

/* duplicate marquee track for seamless loop */
var track = document.getElementById("marquee-track");
if (track) track.innerHTML += track.innerHTML;

/* spotlight cards (rect cached on enter, updates throttled to rAF) */
if (finePointer) {
  document.querySelectorAll(".card").forEach(function(card){
    var rect=null, raf=0, lastE=null;
    card.addEventListener("pointerenter", function(){ rect=card.getBoundingClientRect(); });
    card.addEventListener("pointermove", function(e){
      lastE=e;
      if (raf) return;
      raf=requestAnimationFrame(function(){
        raf=0; if(!rect||!lastE) return;
        var x=(lastE.clientX-rect.left)/rect.width, y=(lastE.clientY-rect.top)/rect.height;
        card.style.setProperty("--mx",(x*100)+"%");
        card.style.setProperty("--my",(y*100)+"%");
        if (!reduced) card.style.transform="rotateX("+((y-.5)*-7)+"deg) rotateY("+((x-.5)*9)+"deg) translateY(-4px)";
      });
    });
    card.addEventListener("pointerleave", function(){ rect=null; card.style.transform=""; });
  });
}

/* restrained cursor ring (transform-only, loop sleeps when settled) */
if (finePointer && !reduced) {
  var ring=document.createElement("div");
  ring.className="cursor-ring"; ring.setAttribute("aria-hidden","true");
  document.body.appendChild(ring);
  var ringX=-100,ringY=-100,curX=-100,curY=-100,ringRaf=0;
  function ringLoop(){
    ringX+=(curX-ringX)*0.16; ringY+=(curY-ringY)*0.16;
    ring.style.transform="translate("+(ringX-17)+"px,"+(ringY-17)+"px)";
    if (Math.abs(curX-ringX)>0.1||Math.abs(curY-ringY)>0.1) ringRaf=requestAnimationFrame(ringLoop);
    else ringRaf=0;
  }
  window.addEventListener("pointermove",function(e){
    curX=e.clientX; curY=e.clientY;
    if(!ringRaf) ringRaf=requestAnimationFrame(ringLoop);
  },{passive:true});
  document.querySelectorAll("a, button, input").forEach(function(el){
    el.addEventListener("pointerenter",function(){ring.classList.add("grow");});
    el.addEventListener("pointerleave",function(){ring.classList.remove("grow");});
  });
}

/* magnetic buttons (vanilla, rAF-throttled) */
if (finePointer && !reduced) {
  document.querySelectorAll(".magnetic").forEach(function(btn){
    var rect=null,raf=0,lastE=null;
    btn.addEventListener("pointerenter",function(){rect=btn.getBoundingClientRect();btn.style.transition="transform .12s ease-out";});
    btn.addEventListener("pointermove",function(e){
      lastE=e; if(raf) return;
      raf=requestAnimationFrame(function(){
        raf=0; if(!rect||!lastE) return;
        btn.style.transform="translate("+((lastE.clientX-rect.left-rect.width/2)*0.22)+"px,"+((lastE.clientY-rect.top-rect.height/2)*0.32)+"px)";
      });
    });
    btn.addEventListener("pointerleave",function(){
      rect=null; btn.style.transition="transform .45s cubic-bezier(.22,1.4,.36,1)"; btn.style.transform="";
    });
  });
}

/* entrance + scroll reveals + counters (vanilla IntersectionObserver) */
function initReveals(){
  if (reduced) return;
  document.querySelectorAll(".hero-anim").forEach(function(el,i){
    el.style.animation="fadeUp .9s cubic-bezier(.22,1,.36,1) "+(0.1+i*0.11)+"s both";
  });
  var io=("IntersectionObserver" in window)?new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(!en.isIntersecting) return;
      en.target.classList.add("in"); io.unobserve(en.target);
      if(en.target.classList.contains("count")) countUp(en.target);
    });
  },{rootMargin:"0px 0px -8% 0px"}):null;
  document.querySelectorAll(".reveal").forEach(function(el){
    el.classList.add("reveal-init");
    if(io) io.observe(el); else el.classList.add("in");
  });
  document.querySelectorAll(".count").forEach(function(el){
    if(io) io.observe(el); else countUp(el);
  });
}
function countUp(el){
  if(el.dataset.done) return; el.dataset.done="1";
  var target=parseFloat(el.dataset.count),dec=parseInt(el.dataset.decimals||"0",10);
  var t0=null;
  function step(ts){
    if(!t0) t0=ts;
    var p=Math.min(1,(ts-t0)/1600), e=1-Math.pow(1-p,3), v=target*e;
    el.textContent=dec?v.toFixed(dec):Math.round(v).toLocaleString("en-US");
    if(p<1) requestAnimationFrame(step);
    else el.textContent=dec?target.toFixed(dec):target.toLocaleString("en-US");
  }
  requestAnimationFrame(step);
}

/* Three.js DNA double helix — high-quality build:
   instanced clearcoat spheres, smooth tube backbones, base-pair colour-coded
   rung cylinders (A teal / T amber / G navy / C cyan), halo sprites,
   floating base letters, layered particles, orbiting rim/fill lights and a
   travelling pulse light. ACES tone mapping, sRGB output, antialiased. */
function initHelix(){
  var canvas = document.getElementById("helix-canvas");
  if (!canvas || !window.THREE) return;
  var mobile = window.innerWidth <= 860;
  var lowEnd = mobile || (navigator.hardwareConcurrency||8) <= 4 || (navigator.deviceMemory||8) <= 4;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({canvas: canvas, alpha: true, antialias: !lowEnd, powerPreference: "high-performance"}); }
  catch(e){ return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 13);
  scene.fog = new THREE.Fog(0xf6f9fb, 15, 30);

  var group = new THREE.Group();
  scene.add(group);

  /* lighting: hemisphere ambient + key + orbiting amber rim / cyan fill */
  scene.add(new THREE.HemisphereLight(0xeaf6fb, 0x9db8c6, 0.85));
  var key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(5, 8, 9); scene.add(key);
  var rim = new THREE.PointLight(0xd97706, 1.5, 34); rim.position.set(-8, -4, 6); scene.add(rim);
  var fill = new THREE.PointLight(0x0891b2, 1.25, 34); fill.position.set(8, -6, 5); scene.add(fill);
  var pulse = new THREE.PointLight(0x22d3ee, 1.0, 10); scene.add(pulse);

  /* deterministic sequence so the molecule is identical on every load */
  var seed = 20261225;
  function rand(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  var BASES = ["A", "T", "G", "C"];
  var COMP = {A: "T", T: "A", G: "C", C: "G"};
  var BASE_COLOR = {A: 0x0e7490, T: 0xd97706, G: 0x1b4a73, C: 0x0891b2};

  var N = lowEnd ? 72 : 110, turns = 3.6, height = 16.5, radius = 1.72;
  var seq = [], strandPts = [[], []], rungPairs = [];
  for (var i = 0; i < N; i++){
    var t = i / (N - 1), ang = t * turns * Math.PI * 2, y = (t - 0.5) * height;
    var base = BASES[Math.floor(rand() * 4)];
    seq.push(base);
    for (var s = 0; s < 2; s++){
      var a = ang + s * Math.PI;
      strandPts[s].push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
    }
    if (i % 2 === 0) rungPairs.push(i);
  }

  function physical(color, rough){
    return new THREE.MeshStandardMaterial({
      color: color, roughness: rough, metalness: 0.08});
  }

  /* backbone spheres: one InstancedMesh per base, varied sizes */
  var sphereGeo = new THREE.SphereGeometry(0.135, lowEnd ? 12 : 18, lowEnd ? 10 : 14);
  var dummy = new THREE.Object3D();
  BASES.forEach(function(b){
    var spots = [];
    for (var i = 0; i < N; i++){
      if (seq[i] === b) spots.push([strandPts[0][i], i]);
      if (COMP[seq[i]] === b) spots.push([strandPts[1][i], i]);
    }
    var inst = new THREE.InstancedMesh(sphereGeo, physical(BASE_COLOR[b], 0.26), spots.length);
    spots.forEach(function(sp, k){
      dummy.position.copy(sp[0]);
      var sc = (sp[1] % 5 === 0 ? 1.38 : 0.88 + ((sp[1] * 37) % 10) / 10 * 0.34);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });

  /* rungs: two half-cylinders per pair, each coloured by its base,
     meeting at a small pale centre cap */
  var cylGeo = new THREE.CylinderGeometry(0.037, 0.037, 1, 8, 1);
  var up = new THREE.Vector3(0, 1, 0);
  BASES.forEach(function(b){
    var halves = [];
    rungPairs.forEach(function(i){
      if (seq[i] === b) halves.push([strandPts[0][i], i]);
      if (COMP[seq[i]] === b) halves.push([strandPts[1][i], i]);
    });
    var inst = new THREE.InstancedMesh(cylGeo, physical(BASE_COLOR[b], 0.38), halves.length);
    halves.forEach(function(h, k){
      var from = h[0], mid = new THREE.Vector3(0, from.y, 0);
      var dir = mid.clone().sub(from), len = dir.length();
      dummy.position.copy(from).add(mid).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(up, dir.normalize());
      dummy.scale.set(1, len, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(k, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  });
  var capInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.062, 10, 8), physical(0xe8f4f8, 0.3), rungPairs.length);
  rungPairs.forEach(function(i, k){
    dummy.position.set(0, strandPts[0][i].y, 0);
    dummy.quaternion.identity();
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capInst.setMatrixAt(k, dummy.matrix);
  });
  capInst.instanceMatrix.needsUpdate = true;
  group.add(capInst);

  /* smooth backbone tubes through the strand points */
  [0x0b5f56, 0x0a2540].forEach(function(c, s){
    var curve = new THREE.CatmullRomCurve3(strandPts[s]);
    var tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, lowEnd ? 240 : 380, 0.052, 10, false),
      physical(c, 0.34));
    group.add(tube);
  });

  /* soft halo sprites along the helix (bloom feel without postprocessing) */
  function glowTexture(){
    var c = document.createElement("canvas"); c.width = c.height = 128;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.32)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  var glowTex = glowTexture();
  for (var hI = 0; hI < rungPairs.length; hI += 10){
    var hi = rungPairs[hI];
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: BASE_COLOR[seq[hi]], transparent: true,
      opacity: 0.16, depthWrite: false}));
    halo.position.set(0, strandPts[0][hi].y, -0.4);
    var hs = 3.4 + (hI % 3) * 0.7;
    halo.scale.set(hs, hs, 1);
    group.add(halo);
  }

  /* floating base letters drifting around the molecule */
  var letterSprites = [];
  if (!lowEnd){
    BASES.forEach(function(b){
      var c = document.createElement("canvas"); c.width = c.height = 96;
      var g = c.getContext("2d");
      g.font = "700 58px 'JetBrains Mono', monospace";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#" + BASE_COLOR[b].toString(16).padStart(6, "0");
      g.fillText(b, 48, 52);
      var tex = new THREE.CanvasTexture(c);
      for (var k = 0; k < 2; k++){
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: tex, transparent: true, opacity: 0.42, depthWrite: false}));
        var ang2 = rand() * Math.PI * 2, rr = 2.7 + rand() * 1.6;
        sp.position.set(Math.cos(ang2) * rr, (rand() - 0.5) * 15, Math.sin(ang2) * rr - 1);
        var ls = 0.42 + rand() * 0.3;
        sp.scale.set(ls, ls, 1);
        sp.userData = {y: sp.position.y, phase: rand() * Math.PI * 2, speed: 0.35 + rand() * 0.4};
        group.add(sp);
        letterSprites.push(sp);
      }
    });
  }

  /* layered ambient particles with round soft sprites */
  function particleLayer(count, size, opacity, spread, zBase){
    var geo = new THREE.BufferGeometry();
    var pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    var palette = [new THREE.Color(0x0e7490), new THREE.Color(0xd97706),
                   new THREE.Color(0x0891b2), new THREE.Color(0x3f556b)];
    for (var j = 0; j < count; j++){
      pos[j*3] = (rand() - 0.5) * spread;
      pos[j*3+1] = (rand() - 0.5) * 17;
      pos[j*3+2] = (rand() - 0.5) * 9 + zBase;
      var cc = palette[Math.floor(rand() * 4)];
      col[j*3] = cc.r; col[j*3+1] = cc.g; col[j*3+2] = cc.b;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({
      size: size, map: glowTex, vertexColors: true, transparent: true,
      opacity: opacity, depthWrite: false, sizeAttenuation: true}));
    scene.add(pts);
    return pts;
  }
  var particlesFar = particleLayer(lowEnd ? 80 : 180, 0.11, 0.4, 30, -4);
  var particlesNear = particleLayer(lowEnd ? 30 : 60, 0.2, 0.5, 22, -1);

  var mouseTX = 0, mouseTY = 0, mouseX = 0, mouseY = 0;
  if (finePointer) window.addEventListener("pointermove", function(e){
    mouseTX = (e.clientX / window.innerWidth - 0.5);
    mouseTY = (e.clientY / window.innerHeight - 0.5);
  }, {passive: true});

  function resize(){
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    /* helix frames the portrait on the left */
    group.position.x = w > 900 ? -3.55 : 0;
    group.position.y = w > 900 ? 0 : 2.9;
    var sc = w > 900 ? 1.04 : 0.7;
    group.scale.set(sc, sc, sc);
  }
  resize();
  window.addEventListener("resize", resize);

  var visible = true, rafId = 0, burst = 0, extraRot = 0;
  window.__helixBurst = function(){ burst = 1; kick(); };
  var clock = new THREE.Clock();
  function loop(){
    rafId = 0;
    if (!visible || document.hidden) return;
    var t = clock.getElapsedTime();
    if (!reduced){
      mouseX += (mouseTX - mouseX) * 0.045;
      mouseY += (mouseTY - mouseY) * 0.045;
      var sp = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
      burst *= 0.965; extraRot += burst * 0.22;
      group.rotation.y = t * 0.32 + sp * 2.6 + mouseX * 0.55 + extraRot;
      group.rotation.x = Math.sin(t * 0.22) * 0.05 + mouseY * 0.18;
      group.rotation.z = Math.sin(t * 0.25) * 0.055 + sp * 0.32;
      group.position.y = (canvas.clientWidth > 900 ? 0 : 2.9) + sp * 2.4 + Math.sin(t * 0.6) * 0.14;
      particlesFar.rotation.y = t * 0.016;
      particlesNear.rotation.y = -t * 0.024;
      letterSprites.forEach(function(sp2){
        sp2.position.y = sp2.userData.y + Math.sin(t * sp2.userData.speed + sp2.userData.phase) * 0.32;
      });
      var py = Math.sin(t * 0.45) * (height * 0.42);
      pulse.position.set(group.position.x + Math.cos(t * 1.15) * radius * 1.5,
                         group.position.y + py * 0.9, 2.2);
      camera.position.z = 13 - sp * 2.7;
      camera.position.x += ((mouseX * 1.8) - camera.position.x) * 0.04;
      camera.position.y += ((-mouseY * 1.25) - camera.position.y) * 0.04;
      camera.lookAt(group.position.x * 0.35, 0, 0);
      rim.position.x = Math.sin(t * 0.7) * 8.5;
      rim.position.y = Math.cos(t * 0.5) * 5 - 2;
      fill.position.y = Math.cos(t * 0.55) * 6.5;
      fill.position.x = Math.cos(t * 0.42) * 8;
      rafId = requestAnimationFrame(loop);
    }
    renderer.render(scene, camera);
  }
  function kick(){ if (!rafId && visible && !document.hidden) rafId = requestAnimationFrame(loop); }
  if ("IntersectionObserver" in window){
    new IntersectionObserver(function(en){ visible = en[0].isIntersecting; kick(); }).observe(canvas);
  }
  document.addEventListener("visibilitychange", kick);
  kick();
}


/* floating nucleotide letters (lightweight 2D canvas, pauses off-screen) */
function initBand(){
  var holder=document.getElementById("p5-holder");
  if(!holder) return;
  var canvas=document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");
  holder.appendChild(canvas);
  var ctx=canvas.getContext("2d");
  var letters=[],bases="ATGC",cols=["#67e8f9","#f59e0b","#eef6fa","#22d3ee"];
  var W=0,H=0,mx=-9999,my=-9999,raf=0,visible=false;
  function resize(){
    var dpr=Math.min(window.devicePixelRatio||1,1.25);
    W=holder.clientWidth; H=holder.clientHeight;
    canvas.width=W*dpr; canvas.height=H*dpr;
    canvas.style.width=W+"px"; canvas.style.height=H+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var n=Math.min(48,Math.floor(W/26));
    letters=[];
    for(var i=0;i<n;i++) letters.push({
      x:Math.random()*W,y:Math.random()*H,
      vx:(Math.random()-.5)*.5,vy:-.08-Math.random()*.27,
      ch:bases[Math.floor(Math.random()*4)],
      c:cols[Math.floor(Math.random()*4)],
      s:13+Math.random()*17,a:.2+Math.random()*.4});
  }
  function draw(){
    raf=0;
    if(!visible||document.hidden) return;
    ctx.clearRect(0,0,W,H);
    ctx.textAlign="center"; ctx.textBaseline="middle";
    letters.forEach(function(L){
      var dx=L.x-mx,dy=L.y-my,d2=dx*dx+dy*dy;
      if(d2<16900&&d2>1){var d=Math.sqrt(d2),f=(130-d)/130*1.6;L.x+=dx/d*f;L.y+=dy/d*f;}
      L.x+=L.vx; L.y+=L.vy;
      if(L.y<-24){L.y=H+24;L.x=Math.random()*W;}
      if(L.x<-24)L.x=W+24; if(L.x>W+24)L.x=-24;
      ctx.globalAlpha=L.a; ctx.fillStyle=L.c;
      ctx.font="600 "+L.s+"px 'JetBrains Mono',monospace";
      ctx.fillText(L.ch,L.x,L.y);
    });
    ctx.globalAlpha=1;
    if(!reduced) raf=requestAnimationFrame(draw);
  }
  function kick(){ if(!raf&&visible&&!document.hidden) raf=requestAnimationFrame(draw); }
  resize();
  var rT; window.addEventListener("resize",function(){clearTimeout(rT);rT=setTimeout(function(){resize();kick();},150);});
  if(finePointer) holder.addEventListener("pointermove",function(e){
    var r=holder.getBoundingClientRect(); mx=e.clientX-r.left; my=e.clientY-r.top;
  },{passive:true});
  if("IntersectionObserver" in window){
    new IntersectionObserver(function(en){visible=en[0].isIntersecting;kick();},{rootMargin:"120px"}).observe(holder);
  } else { visible=true; kick(); }
  document.addEventListener("visibilitychange",kick);
}

/* project filters */
document.querySelectorAll(".filters button").forEach(function(btn){
  btn.addEventListener("click", function(){
    document.querySelectorAll(".filters button").forEach(function(b){
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    var f = btn.dataset.filter;
    document.querySelectorAll("#project-grid .card").forEach(function(card){
      card.hidden = f !== "all" && (card.dataset.cat || "").split(" ").indexOf(f) === -1;
    });
  });
});

/* back to top */
var toTop = document.getElementById("to-top");
if (toTop) {
  var sRaf=0;
  window.addEventListener("scroll", function(){
    if(sRaf) return;
    sRaf=requestAnimationFrame(function(){sRaf=0;toTop.classList.toggle("show",window.scrollY>700);});
  }, {passive: true});
  toTop.addEventListener("click", function(){
    window.scrollTo({top: 0, behavior: reduced ? "auto" : "smooth"});
  });
}


/* insane pass: scramble headings, DNA strip, nav spy, terminal, easter egg */
(function(){
  var bases="ATGC";
  if(!reduced){
    document.querySelectorAll(".eyebrow,.kicker").forEach(function(el){
      var final=el.textContent, started=false;
      function scramble(){
        if(started) return; started=true;
        var frame=0, total=22;
        (function tick(){
          frame++;
          el.textContent=final.split("").map(function(ch,i){
            if(ch===" "||ch==="·"||ch==="—") return ch;
            return (i/final.length < frame/total) ? ch : bases[Math.floor(Math.random()*4)];
          }).join("");
          if(frame<total) setTimeout(tick,28); else el.textContent=final;
        })();
      }
      if("IntersectionObserver" in window){
        var o=new IntersectionObserver(function(en){if(en[0].isIntersecting){scramble();o.disconnect();}},{threshold:.6});
        o.observe(el);
      } else scramble();
    });
  }
  var strip=document.querySelector(".seq-strip");
  if(strip){
    var seq=strip.textContent.trim(), comp={A:"T",T:"A",G:"C",C:"G"};
    strip.textContent="";
    seq.split("").forEach(function(ch){
      var s=document.createElement("span"); s.textContent=ch; s.dataset.base=ch; strip.appendChild(s);
    });
    if(finePointer){
      strip.addEventListener("pointerover",function(e){
        var t=e.target; if(!t.dataset||!t.dataset.base) return;
        strip.querySelectorAll("span").forEach(function(s){
          s.classList.toggle("pair", s===t||s.dataset.base===comp[t.dataset.base]);
        });
      });
      strip.addEventListener("pointerleave",function(){
        strip.querySelectorAll("span.pair").forEach(function(s){s.classList.remove("pair");});
      });
    }
  }
  var navLinks={};
  document.querySelectorAll("nav ul a").forEach(function(a){ var h=a.getAttribute("href"); if(h&&h.charAt(0)==="#") navLinks[h.slice(1)]=a; });
  if("IntersectionObserver" in window){
    var spy=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          Object.values(navLinks).forEach(function(a){a.classList.remove("active");});
          var a=navLinks[en.target.id]; if(a) a.classList.add("active");
        }
      });
    },{rootMargin:"-38% 0px -55% 0px"});
    Object.keys(navLinks).forEach(function(id){
      var s=document.getElementById(id); if(s) spy.observe(s);
    });
  }
  var term=document.getElementById("term-body");
  if(term){
    var lines=[
      ["$ ","nextflow run main.nf --reads 'SRR*.fastq.gz'"],
      ["","  ✓ FastQC · fastp · BWA-MEM · bcftools call"],
      ["$ ","amrfinder -n assembly.fasta --plus"],
      ["","  ✓ resistance genes screened · 100% concordance"],
      ["$ ","python variantscope/predict.py TP53 p.Arg248Gln"],
      ["","  → pathogenic probability 0.94 · AUROC 0.896 gene-disjoint"]
    ];
    function render(upto,partial){
      var html="";
      for(var i=0;i<upto;i++) html+='<span class="'+(lines[i][0]?"prompt":"out")+'">'+lines[i][0]+lines[i][1]+"</span>\n";
      if(partial!==null&&upto<lines.length) html+='<span class="prompt">'+lines[upto][0]+partial+'</span>';
      term.innerHTML=html+'<span class="caret"></span>';
    }
    if(reduced){ render(lines.length,null); }
    else{
      var played=false;
      var play=function(){
        if(played) return; played=true;
        var li=0,ci=0;
        (function type(){
          if(document.hidden){ setTimeout(type,400); return; }
          if(li>=lines.length){ render(lines.length,null); return; }
          if(!lines[li][0]){ li++; render(li,null); setTimeout(type,420); return; }
          ci++;
          render(li,lines[li][1].slice(0,ci));
          if(ci>=lines[li][1].length){ li++; ci=0; setTimeout(type,300); }
          else setTimeout(type,26+Math.random()*34);
        })();
      };
      if("IntersectionObserver" in window){
        var to=new IntersectionObserver(function(en){if(en[0].isIntersecting){play();to.disconnect();}},{threshold:.35});
        to.observe(term);
      } else play();
    }
  }
  var ring=document.querySelector(".cursor-ring");
  if(ring){
    var lab=document.createElement("span"); lab.className="cursor-label"; ring.appendChild(lab);
    document.querySelectorAll("[data-cursor]").forEach(function(el){
      el.addEventListener("pointerenter",function(){ lab.textContent=el.dataset.cursor; ring.classList.add("labelled"); });
      el.addEventListener("pointerleave",function(){ ring.classList.remove("labelled"); });
    });
  }
  var typed="";
  window.addEventListener("keydown",function(e){
    if(e.metaKey||e.ctrlKey||e.altKey||e.key.length!==1) return;
    typed=(typed+e.key.toUpperCase()).slice(-3);
    if(typed==="DNA"&&window.__helixBurst) window.__helixBurst();
  });
  var hero=document.querySelector("header.hero");
  if(hero&&!reduced) hero.addEventListener("click",function(e){
    if(e.target.closest("a,button,figure")||!window.__helixBurst) return;
    window.__helixBurst();
  });
})();

initReveals();
initBand();
function loadHelix(){
  if (window.THREE) { initHelix(); return; }
  var sc=document.createElement("script");
  sc.src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  sc.integrity="sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu";
  sc.crossOrigin="anonymous"; sc.referrerPolicy="no-referrer";
  sc.onload=initHelix;
  document.head.appendChild(sc);
}
if ("requestIdleCallback" in window) requestIdleCallback(loadHelix,{timeout:1500});
else window.addEventListener("load",function(){setTimeout(loadHelix,250);});
})();

/* email reveal: address is assembled on click, not present in page source */
var revealBtn = document.getElementById("reveal-email");
if (revealBtn) {
  revealBtn.addEventListener("click", function(){
    var addr = ["mtaha", ".42413020", "@", "ncb.qau", ".edu.pk"].join("");
    var a = document.createElement("a");
    a.className = "btn btn-primary magnetic";
    a.href = "mailto:" + addr;
    a.textContent = addr;
    revealBtn.replaceWith(a);
  });
}
