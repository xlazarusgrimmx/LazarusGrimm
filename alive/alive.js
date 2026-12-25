/* Lazarus Grimm: brings the artwork to life. The pictures in the page stay as they are; this draws
   a moving copy on top. If anything here fails, the still pictures simply show. */
(function () {
  'use strict';
  var HERE = document.currentScript.src.replace(/[^\/]*$/, '');   // this folder, whatever page we are on
  var FPS = 30, MAX = 900, quality = 1, slow = 0;

  // Candle flames on the Woe cover, as fractions of the picture (x, y).
  var CANDLES = [[.3535,.532],[.648,.539],[.1177,.612],[.319,.652],[.6817,.638],[.886,.623],[.5,.776],[.234,.808],[.789,.805]];

  // One entry per picture. mode picks its own weather in the shader below.
  var SCENES = {
    'woe-unto-the-devourers': { mode: 0, plate: 'woe-plate', mask: 'woe-mask', pts: CANDLES },
    'the-new-design': { mode: 1, plate: 'the-new-design-plate', pts: [[.29,.15]] },
    'wake-up': { mode: 2, plate: 'wake-up-plate', pts: [[.286,.15]] },
    'lanterns-to-the-line': { mode: 3, pts: [[.286,.15]] },
    'shadowwork': { mode: 4, pts: [[.283,.145]] },
    'quiet-place': { mode: 5, pts: [[.277,.125]] },
    'destroying-your-legacy': { mode: 6, pts: [[.293,.15]] },
    'woe-backdrop': { mode: 7, pts: [], max: 420, noMask: true },
    'backdrop': { mode: 9, pts: [], max: 300, noMask: true },   // every other album page
    'robert': { mode: 8, pts: [[.355,.66]] }
  };

  var FRAG = [
  'precision highp float;varying vec2 v;uniform sampler2D art,plate,mask;uniform float par,breath,t,lit,hover,beat,asp;uniform int mode;uniform vec2 ptr;uniform vec4 pt[9];',
  // Random numbers come from a small texture: calculated ones turn blocky on some Macs.
  'uniform sampler2D rnd;float h(vec2 p){return texture2D(rnd,(mod(p,256.)+.5)/256.).r;}',
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
  'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}',
  // Pull the still picture along a current, cross-fading two copies so it never snaps back.
  'vec3 flow(vec2 u,vec2 vel,float rate){float a=fract(t*rate),b=fract(a+.5);return mix(texture2D(plate,u-vel*(a-.5)).rgb,texture2D(plate,u-vel*(b-.5)+.0).rgb,abs(1.-2.*a));}',
  'void main(){vec2 u=v;vec3 o=texture2D(art,u).rgb;vec4 m=texture2D(mask,u);float R=m.r,G=m.g,B=m.b;vec3 c=o;float T=t;',
  'vec2 w=vec2(fbm(u*4.+vec2(0,T*.12)),fbm(u*4.+vec2(7.3,T*.1)))-.47;',
  'vec2 d=(u-ptr)*vec2(asp,1.);float near=hover*exp(-dot(d,d)*14.);',
  'vec2 pu=.5+(u-.5)*.88+vec2(0,par*.04);',
  'if(mode==0){vec2 vel=vec2(w.x*.04,-.028-.03*beat)+near*vec2(d.x*.4,-.02);vec3 s=flow(u+w*.02,vel,.10);',
  ' float f=fbm(vec2(u.x*7.+w.x*3.,u.y*4.+T*.32));s+=vec3(.62,.56,.52)*smoothstep(.45,.85,f)*(.07+.2*beat+near*.15);s=mix(s,s*1.12,smoothstep(.12,.5,s.g));c=mix(o,s,R);}',
  'else if(mode==1){vec3 s=flow(pu,vec2(.026,-.003)+w*.025,.05);c=mix(o,s,R);float g=exp(-length((u-vec2(.95,.03))*vec2(1.,1.))*3.2);c+=vec3(1.,.95,.8)*g*(.04+.04*sin(T*.5))+G*vec3(.16)*smoothstep(.06,0.,abs(u.x+u.y*.5-fract(T*.09)*2.4+.3));}',
  'else if(mode==2){vec3 s=flow(pu+w*.03,vec2(.06,-.025)+w*.17,.06);float f=fbm(u*3.+vec2(-T*.1,T*.05)+w);s+=vec3(.42,.48,.56)*smoothstep(.45,.9,f)*.22;c=mix(o,s,R);}',
  'else if(mode==3){vec2 l=mix(vec2(.5+.42*sin(T*.37),.5+.28*sin(T*.53+1.)),ptr,hover);vec2 q=u-l;float g=exp(-dot(q,q)*7.);c=o*(.88+lit*g*.6*(.95+.05*n(vec2(T*4.,2.))))+o*vec3(1.,.6,.25)*g*.18*lit;}',
  'else if(mode==4){float k=.93+.1*n(vec2(T*1.4,1.));float x=fract(T*.045)*1.9-.4;float y=u.x-x-.02*sin(T*2.6);',
  // One hooded figure: hood, neck, shoulders and robe overlap, so nothing can come apart.
  ' float hood=smoothstep(1.25,.8,length(vec2(y/.036,(u.y-.365)/.055)));float wide=mix(.026,.074,smoothstep(.385,.475,u.y))+.02*smoothstep(.47,1.,u.y);',
  ' float robe=smoothstep(wide+.012,wide-.012,abs(y))*smoothstep(.365,.385,u.y);float body=max(hood,robe);c=o*k*(1.-.34*clamp(body,0.,1.)*(1.-G));}',
  'else if(mode==5){vec2 q=(u-vec2(.505,.9));float k=.85+.3*n(vec2(T*4.,4.));float box=smoothstep(.07,.03,abs(q.x))*smoothstep(.12,.05,abs(q.y+.02));vec2 j=vec2((n(vec2(u.y*26.+T*5.,3.))-.5)*.018*clamp(-q.y*14.,0.,1.),0.);c=mix(o,texture2D(art,u+j).rgb*(.8+.5*k),box);',
  ' float g=exp(-dot(q,q)*9.);c+=(o*1.6+.02)*vec3(1.,.5,.18)*g*k*.38;float f=fbm(vec2(u.x*3.-T*.07,u.y*6.+w.x));c+=vec3(.16,.21,.27)*smoothstep(.4,.85,f)*(1.-G)*.28*smoothstep(1.,.3,abs(u.y-.6)*2.);}',
  'else if(mode==6){float e=smoothstep(.5,.75,fbm(u*vec2(9.,9.)+vec2(0,T*.2))+.18*sin(u.y*9.+T*.6));c=o+vec3(1.,.36,.08)*e*(G*.17+.04*smoothstep(.12,.4,o.g)*smoothstep(.45,.9,u.y));}',
  'else if(mode==7){vec3 s=flow(u+w*.05,vec2(.05,-.22)+w*.3+near*d*.8,.06);float f=fbm(vec2(u.x*4.+w.x*2.,u.y*3.+T*.16));s+=vec3(.30,.25,.22)*smoothstep(.42,.85,f)*(.55+beat*.7+near);c=s;}',
  'else if(mode==8){float br=breath;float ch=max(smoothstep(.66,.80,u.x)*smoothstep(.48,.62,u.y),smoothstep(.76,.90,u.y));',
  ' vec2 mv=vec2(-(u.x-.53)*.016*ch,.0055+.012*ch)*br*G*(1.-R)*smoothstep(1.,.95,u.y);c=texture2D(art,u+mv).rgb;',
  ' float k=n(vec2(T*4.,4.));vec2 j=vec2((n(vec2(u.y*40.+T*4.,3.))-.5)*.014,(n(vec2(u.x*30.,T*3.))-.5)*.012);vec3 s=texture2D(art,u+j).rgb*(.85+.45*k);c=mix(c,s,R);c+=vec3(.9,.38,.1)*R*k*.12+o*vec3(1.6,.9,.4)*B*(k*.7-.15)*(1.+beat);}',
  'else if(mode==9){vec3 s=flow(u+w*.06,vec2(.10,-.10)+w*.4+near*d*.5,.05);float f=fbm(vec2(u.x*3.+w.x*2.-T*.03,u.y*3.+T*.09));c=s*(.72+.75*smoothstep(.3,.8,f));}',
  // Firelight. pt = x, y, brightness now.
  'if(mode<7){for(int i=0;i<9;i++){if(pt[i].w<.5)break;vec2 q=u-pt[i].xy;float f=pt[i].z;',
  ' if(mode==0){vec2 z=q/vec2(.011,.021);float box=smoothstep(1.5,.7,length(z));float up=clamp(.012-q.y,0.,.04)/.03;float j=(n(vec2(u.y*60.+T*4.,float(i)*9.))-.5)*.010*up;',
  '  vec3 fl=texture2D(art,u+vec2(j,(f-.9)*.012*up)).rgb;c=mix(c,fl*(.65+.5*f),box);float r=dot(q,q);c+=(o*2.2+.012)*vec3(1.,.56,.24)*(f-.55)*exp(-r*85.)*.62+vec3(1.,.55,.2)*exp(-r*1500.)*f*.11;}',
  ' else{float r=dot(q,q);c+=(o*.9+.05)*vec3(1.,.5,.18)*exp(-r*38.)*f*lit*.30;}}',
  // The flame on top of the L burns on every cover.
  ' if(mode>0){vec2 j=vec2((n(vec2(u.y*34.+T*2.6,5.))-.5)*.012*clamp((pt[0].y+.03-u.y)*14.,0.,1.),0.);float b=max(B*.75,texture2D(mask,u+j).b);float y=clamp((pt[0].y+.03-u.y)/.1,0.,1.);',
  '  float q=fbm(vec2(u.x*30.,u.y*22.+T*1.7));vec3 fire=mix(vec3(1.,.86,.5),vec3(.93,.36,.07),clamp(y*.9+q*.6-.2,0.,1.))*(.75+.4*pt[0].z);c=mix(c,fire,b*lit*.68);}}',
  'gl_FragColor=vec4(c,1.);}'].join('\n');

  var gl, prog, U = {}, glc, items = [], running = false, raf = 0, last = 0, clock = 0, beat = 0, analyser, bins, glow;

  function noise(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); function r(k) { var s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); } return r(i) * (1 - f) + r(i + 1) * f; }
  function flicker(t, i) { var a = noise(t * 7 + i * 31), slow = noise(t * .8 + i * 57); return .62 + .5 * a * .7 + .25 * slow - (slow < .12 ? .3 : 0) + beat * .75; }

  // One breath about every five and a half seconds: in, a short hold, a longer way out, a rest.
  function breathing(t) { var x = (t / 5.6) % 1, e = function (v) { return v * v * (3 - 2 * v); }; return x < .36 ? e(x / .36) : x < .42 ? 1 : x < .88 ? 1 - e((x - .42) / .46) : 0; }

  function setup() {
    glc = document.createElement('canvas');
    // No graphics chip: every frame would freeze the page, so the still pictures show instead.
    gl = glc.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    function sh(k, s) { var x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['par','breath','art','plate','mask','t','lit','hover','beat','asp','mode','ptr','pt'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    gl.uniform1i(U.art, 0); gl.uniform1i(U.plate, 1); gl.uniform1i(U.mask, 2); gl.uniform1i(gl.getUniformLocation(prog, 'rnd'), 4);
    var N = 256, px = new Uint8Array(N * N), seed = 7; for (var i = 0; i < px.length; i++) { seed = (seed * 16807) % 2147483647; px[i] = seed >> 8 & 255; }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, N, N, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    glc.width = glc.height = MAX;
    return true;
  }
  function texture(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.blob(); }).then(createImageBitmap).then(function (b) {
      var x = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return x;
    });
  }

  function add(img) {
    var src = img.getAttribute('src'), name = src.split('/').pop().replace(/\.\w+$/, ''), s = SCENES[name] || (/-backdrop$/.test(name) && SCENES.backdrop);
    if (!s) return;
    var box = img;
    if (!img.classList.contains('hero-backdrop')) { box = document.createElement('span'); box.className = 'alive ' + img.className; img.className = ''; box.style.aspectRatio = img.closest('.story') ? '3 / 2' : (img.getAttribute('width') || 1) + ' / ' + (img.getAttribute('height') || 1); img.parentNode.insertBefore(box, img); box.appendChild(img); }
    var c = document.createElement('canvas'); c.className = 'alive-canvas'; c.setAttribute('aria-hidden', 'true');
    if (box === img) { c.className += ' hero-backdrop'; img.after(c); } else box.appendChild(c);
    var it = { s: s, name: name, img: img, c: c, x: c.getContext('2d'), seen: false, lit: 0, par: 1, hover: 0, over: false, ptr: [.5,.5], delay: 0, tex: null };
    items.push(it);
    var zone = box === img ? img.closest('.hero') : (img.closest('a') || box);
    zone.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var r = c.getBoundingClientRect(); it.over = true; it.ptr = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; });
    zone.addEventListener('pointerleave', function () { it.over = false; });
    new IntersectionObserver(function (es) {
      it.seen = es[es.length - 1].isIntersecting;
      if (it.seen && !it.tex) {
        it.tex = 'loading';
        var art = texture(img.currentSrc || src), path = HERE;   // the size already on screen, not a second download
        Promise.all([art, s.plate ? texture(path + s.plate + '.webp') : art, s.noMask ? art : texture(path + (s.mask || name + '-mask') + '.webp')])
          .then(function (a) { it.tex = a; it.born = clock; }).catch(function () { it.tex = 'failed'; });
      }
    }, { rootMargin: '120px' }).observe(c);
  }

  function draw(it, dt) {
    var r = it.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.75), cap = (it.s.max || MAX) * quality;
    var iw = it.img.naturalWidth || 1, ih = it.img.naturalHeight || 1, asp = iw / ih;
    var W = Math.round(Math.min(cap, Math.max(r.width, r.height * asp) * dpr)); if (W < 2) return;
    var H = Math.min(MAX, Math.round(W / asp));
    if (it.c.width !== W || it.c.height !== H) { it.c.width = W; it.c.height = H; }
    // Each cover catches light as it arrives on screen, left to right.
    if (r.top < 0) it.lit = 1;   // already scrolled past: no second show on the way back up
    var on = r.top < innerHeight * .82 && clock - it.born > .25 + (r.left / innerWidth) * .9;
    if (on) it.lit = Math.min(1, it.lit + dt * .9);
    it.hover += ((it.over ? 1 : 0) - it.hover) * Math.min(1, dt * 4);
    var p = new Float32Array(36);
    it.s.pts.forEach(function (q, i) { p[i*4] = q[0]; p[i*4+1] = q[1]; p[i*4+2] = .86 + (flicker(clock * .6, i + it.s.mode * 11) - .86) * .5 + it.hover * .15 * (it.s.mode ? 1 : 0); p[i*4+3] = 1; });
    for (var k = 0; k < 3; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, it.tex[k]); }
    gl.viewport(0, 0, W, H);
    gl.uniform1f(U.t, clock + it.s.mode * 13); gl.uniform1f(U.lit, it.lit * it.lit * (3 - 2 * it.lit)); gl.uniform1f(U.hover, it.hover); gl.uniform1f(U.beat, beat); gl.uniform1f(U.asp, asp);
    it.par = Math.min(it.par, Math.max(0, Math.min(1, ((r.top + r.height / 2) / innerHeight - .5) * 1.6)));
    gl.uniform1f(U.par, it.par); gl.uniform1f(U.breath, breathing(clock));
    gl.uniform1i(U.mode, it.s.mode); gl.uniform2f(U.ptr, it.ptr[0], it.ptr[1]); gl.uniform4fv(U.pt, p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    it.x.drawImage(glc, 0, MAX - H, W, H, 0, 0, W, H);
    if (!it.shown) { it.shown = true; it.c.classList.add('on'); }
  }

  // Embers rising through the hero.
  var hero = document.querySelector('.hero'), ec, ex, embers = [], pale = !!document.querySelector('.accent-the-new-design, .accent-wake-up'), HALO = pale ? 'rgba(170,195,220,' : 'rgba(226,130,60,', CORE = pale ? 'rgba(225,235,245,' : 'rgba(255,196,120,';
  function ember(o, first) { o.x = Math.random(); o.y = first ? Math.random() : 1.04; o.v = .035 + Math.random() * .06; o.r = .7 + Math.random() * 1.5; o.p = Math.random() * 100; return o; }
  function drawEmbers(dt) {
    if (!ec) return; var r = hero.getBoundingClientRect(); if (r.bottom < 0) return;
    var W = Math.round(r.width), H = Math.round(r.height); if (ec.width !== W || ec.height !== H) { ec.width = W; ec.height = H; }
    ex.clearRect(0, 0, W, H); ex.globalCompositeOperation = 'lighter';
    embers.forEach(function (o) {
      o.y -= o.v * dt * (1 + beat * 2.5); if (o.y < -.04) ember(o);
      var x = (o.x + Math.sin(clock * .5 + o.p) * .018) * W, y = o.y * H, a = Math.min(1, o.y * 1.6) * (.25 + .55 * noise(clock * 3 + o.p));
      ex.fillStyle = HALO + a * .16 + ')'; ex.beginPath(); ex.arc(x, y, o.r * 4, 0, 7); ex.fill();
      ex.fillStyle = CORE + a + ')'; ex.beginPath(); ex.arc(x, y, o.r, 0, 7); ex.fill();
    });
  }

  function hear() {
    var v = 0;
    if (analyser) { analyser.getByteFrequencyData(bins); for (var i = 1; i < 9; i++) v += bins[i]; v = Math.pow(v / 8 / 255, 3); }
    beat += (v - beat) * (v > beat ? .55 : .14);
  }
  function step(now) {
    raf = requestAnimationFrame(step);
    if (now - last < 1000 / FPS - 3) return;
    var gap = now - last, dt = Math.min(.1, gap / 1000 || 0); last = now; tick(dt);
    // Older phones: draw smaller if it can't keep up.
    slow = gap > 60 && gap < 500 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 25 && quality > .4) { quality *= .7; slow = 0; }
  }
  function tick(dt) {
    clock += dt; hear();
    items.forEach(function (it) { if (it.seen && Array.isArray(it.tex)) draw(it, dt); });
    drawEmbers(dt);
    if (glow) glow.style.opacity = (.25 + flicker(clock, 3) * .5).toFixed(3);
  }
  function play(on) {
    running = on; document.documentElement.classList.toggle('is-alive', on);
    cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(step); }
  }

  try { if (!setup()) return; } catch (e) { console.error(e); return; }
  document.querySelectorAll('.hero-backdrop, .hero-cover, .album-card img, .story img, .about-intro img, .disco-row > img, .lyr-album-cover, .collab-album > img').forEach(add);
  if (hero) {
    glow = document.createElement('div'); glow.className = 'hero-glow'; ec = document.createElement('canvas'); ec.className = 'embers'; ec.setAttribute('aria-hidden', 'true'); ex = ec.getContext('2d');
    var inside = hero.querySelector('.hero-in'); hero.insertBefore(glow, inside); hero.insertBefore(ec, inside);
    for (var i = 0; i < (innerWidth < 700 ? 12 : pale ? 18 : 30); i++) embers.push(ember({}, true));
  }

  var still = matchMedia('(prefers-reduced-motion: reduce)');

  // The flame on the logo in the header.
  var logo = document.querySelector('.brand > img');
  if (logo) {
    var mark = document.createElement('span'), flame = new Image(); mark.className = 'brand-mark'; flame.className = 'brand-flame'; flame.alt = ''; flame.src = HERE + 'lg-flame.svg';
    logo.parentNode.insertBefore(mark, logo); mark.appendChild(logo); mark.appendChild(flame);
  }

  // Anyone can stop the motion from the footer, on every page, and it stays stopped.
  var saved = null; try { saved = localStorage.getItem('lg-motion'); } catch (e) {}
  var foot = document.querySelector('.site-footer .copyright'), stop = document.createElement('button');
  stop.type = 'button'; stop.className = 'motion-toggle';
  function label() { stop.textContent = running ? 'Pause motion' : 'Start motion'; }
  stop.addEventListener('click', function () { play(!running); label(); try { localStorage.setItem('lg-motion', running ? 'on' : 'off'); } catch (e) {} });
  play(saved ? saved === 'on' : !still.matches); label();
  if (foot) { foot.appendChild(document.createTextNode(' ')); foot.appendChild(stop); }

  window.LGAlive = {
    toggle: function () { play(!running); return running; },
    running: function () { return running; },
    // Hand it an <audio> element and the fire follows the low end of the song.
    listen: function (audio) { var A = new (window.AudioContext || window.webkitAudioContext)(), src = A.createMediaElementSource(audio); analyser = A.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = .5; bins = new Uint8Array(analyser.frequencyBinCount); src.connect(analyser); analyser.connect(A.destination); return A; },
    replay: function () { items.forEach(function (it) { it.lit = 0; it.par = 1; it.born = clock; }); }, tick: tick, setBeat: function (b) { beat = b; }, play: play, items: items
  };
})();
