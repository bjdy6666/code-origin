/* Original procedural vistas, particles, and synthesized sound. */
(() => {
  'use strict';
  const W = 1280, H = 720, cache = new Map();
  const palettes = {
    c: ['#080c10','#151b20','#3c291c','#f49854','#a65a36'],
    python: ['#071011','#102421','#263d2c','#b6e48c','#538b63'],
    js: ['#0c0a19','#1d142d','#3f2355','#d1a0ff','#8760bd'],
    java: ['#101013','#26231e','#53422b','#ffdc93','#aa8b51']
  };
  let audio, master, bed, muted = false;
  function sound(name, world='c') {
    if (muted) return;
    try {
      if (!audio) {
        audio = new (window.AudioContext || window.webkitAudioContext)();
        master = audio.createGain();
        master.gain.value = .22;
        master.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const t = audio.currentTime;
      const presets = {
        tap:[[440,.075,1]], hit:[[180,.16,.65],[510,.37,.85],[750,.31,.8]],
        wrong:[[155,.24,.45],[90,.32,.58]], finish:[[260,.38,1.18],[392,.48,1.16],[523,.65,1.14]],
        warp:[[100,.28,2.3],[260,.42,1.8]]
      };
      const tones = presets[name] || presets.tap;
      tones.forEach(([hz,d,ratio],i) => {
        const o = audio.createOscillator(), g = audio.createGain(), at = t + .055*i;
        o.type = name === 'wrong' ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(hz,at);
        o.frequency.exponentialRampToValueAtTime(hz*ratio,at+d);
        g.gain.setValueAtTime(.0001,at);
        g.gain.exponentialRampToValueAtTime(name === 'tap' ? .09 : .26,at+.022);
        g.gain.exponentialRampToValueAtTime(.0001,at+d);
        o.connect(g).connect(master);
        o.start(at); o.stop(at+d+.035);
      });
      if (!bed || bed.world !== world) {
        if (bed) {
          bed.gain.gain.setTargetAtTime(.00001,t,.11);
          for (const oscillator of bed.notes) oscillator.stop(t+.55);
        }
        const gain = audio.createGain();
        gain.gain.setValueAtTime(.00001,t);
        gain.gain.setTargetAtTime(.040,t,.6);
        gain.connect(master);
        const n = {c:49,python:65.4,js:55,java:73.4}[world] || 49;
        const notes = [n,n*1.5,n*2.004].map((hz,i) => {
          const o = audio.createOscillator(), v = audio.createGain();
          o.frequency.value = hz; v.gain.value = .48 / (i+1);
          o.connect(v).connect(gain); o.start(); return o;
        });
        bed = {world,gain,notes};
      }
    } catch { /* Sound is optional where Web Audio is unavailable. */ }
  }
  function mute(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(value ? 0 : .22,audio.currentTime,.06);
  }
  function render(id) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    let seed = {c:431,python:28811,js:5751,java:33152}[id];
    const rand = () => { seed = (Math.imul(1664525,seed) + 1013904223) >>> 0; return seed/4294967296; };
    const [dark,mid,air,light,material] = palettes[id];
    const simplex = (x,o=0) => Math.sin(x*.011+o)*.47 + Math.sin(x*.025+o*2)*.32 + Math.sin(x*.059+o*.7)*.21;
    const path = (points,fill,stroke=null,wide=1) => {
      g.beginPath();
      points.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
      if (fill) {g.closePath(); g.fillStyle=fill; g.fill();}
      if (stroke) {g.strokeStyle=stroke; g.lineWidth=wide; g.stroke();}
    };
    const line = (a,b,stroke,wide=1) => path([a,b],null,stroke,wide);
    const dot = (x,y,r,fill) => {
      g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fillStyle=fill; g.fill();
    };
    const rect = (x,y,w,h,fill) => { g.fillStyle=fill; g.fillRect(x,y,w,h); };
    const grad = g.createLinearGradient(0,0,0,H);
    [[0,dark],[.55,air],[.76,mid],[1,dark]].forEach(([k,v]) => grad.addColorStop(k,v));
    rect(0,0,W,H,grad);
    const sun = {c:[917,216,144],python:[886,219,96],js:[941,236,88],java:[942,224,106]}[id];
    const [sx,sy,sr] = sun;
    const glow = g.createRadialGradient(sx,sy,sr*.3,sx,sy,sr*2.1);
    glow.addColorStop(0,light+'48'); glow.addColorStop(1,light+'00');
    rect(0,0,W,H,glow);
    for (let i=0;i<520;i++) {
      const x=rand()*W, y=rand()*H*.85;
      dot(x,y,rand()*1.1,rand()>.88 ? light+'a0' : '#e1e8ef22');
    }
    g.save();
    g.beginPath(); g.arc(sx,sy,sr,0,Math.PI*2); g.clip();
    const sunInk = g.createLinearGradient(sx,sy-sr,sx,sy+sr);
    sunInk.addColorStop(0,light); sunInk.addColorStop(.56,material); sunInk.addColorStop(1,air);
    rect(sx-sr,sy-sr,sr*2,sr*2,sunInk);
    for(let i=0;i<330;i++) {
      const x=sx-sr+rand()*sr*2, y=sy-sr+rand()*sr*2;
      rect(x,y,rand()*150,rand()*1.8,i%3 ? dark+'44' : light+'23');
    }
    if (id === 'c' || id === 'js') dot(sx+sr*.36,sy-sr*.39,sr*.92,dark);
    g.restore();
    for(let i=0;i<3;i++) {
      g.beginPath(); g.arc(sx,sy,sr+10+i*8,.11+i*.3,Math.PI*1.79-i*.56);
      g.strokeStyle = light + (i ? '32' : '76'); g.lineWidth=i ? .6 : 1; g.stroke();
    }
    for (let i=0;i<9;i++) {
      const p=[[0,H]];
      for(let x=0;x<=W;x+=16) {
        const wave = simplex(x,i*.21);
        p.push([x,355+i*25+wave*(54+i*6) + Math.sin(x*.0009)*-38]);
      }
      p.push([W,H]);
      path(p,i%2 ? mid : dark,material+(i<5?'36':'28'),1);
    }
    // Contour lines over fractured terrain.
    for(let i=0;i<43;i++){
      const p=[];
      for(let x=0;x<=W;x+=12) p.push([x,453+i*7.4+simplex(x,i*.107)*(44+i*1.8) - x*.056]);
      path(p,null,material+(i%7===0?'64':'27'),i%7===0?1.15:.6);
    }
    for(let i=0;i<140;i++){
      const x=rand()*W, y=400+rand()*335;
      const dx=rand()*28+5;
      path([[x,y],[x+dx*.7,y-7],[x+dx,y-7]],null,material+'35',.65);
    }
    function slab(x,y,w,h,depth,paint=material) {
      const rise=-depth*.46;
      path([[x,y-h],[x+depth,y-h+rise],[x+w+depth,y-h+rise],[x+w,y-h]],paint+'88',paint+'ab');
      path([[x+w,y-h],[x+w+depth,y-h+rise],[x+w+depth,y+rise],[x+w,y]],dark,paint+'aa');
      path([[x,y-h],[x+w,y-h],[x+w,y],[x,y]],mid,paint+'84');
    }
    if (id === 'c') {
      // Factory gantries, rail cuts, quarry pits.
      for (let i=0;i<110;i++) {
        const x=rand()*W, y=354+rand()*280, w=13+rand()*56, h=9+rand()*40;
        if ((x<310 && y<470) || rand()<.12) continue;
        slab(x,y,w,h,9+rand()*16);
        if(i%3===0) {
          for(let j=3;j<w-4;j+=5) rect(x+j,y-h+4,2,2,light+(rand()>.55?'9c':'24'));
        }
      }
      const rail = [[-62,683],[223,580],[390,620],[579,530],[771,513],[870,451],[1200,376],[1330,322]];
      for(let i=0;i<rail.length-1;i++){
        const [x1,y1]=rail[i],[x2,y2]=rail[i+1];
        line([x1,y1],[x2,y2],dark,24);
        line([x1,y1-8],[x2,y2-8],material,1.8);
        line([x1,y1+8],[x2,y2+8],light+'6a',1.2);
        for(let t=0;t<1;t+=.044){
          const x=x1+t*(x2-x1), y=y1+t*(y2-y1);
          line([x-3,y-8],[x+4,y+8],material+'80',2);
        }
      }
      for(const [x,y,scale] of [[240,514,.62],[580,490,.85],[865,398,1],[1032,431,1.26],[1179,575,1.5]]) {
        g.save(); g.translate(x,y); g.scale(scale,scale);
        slab(-45,0,87,116,36);
        slab(-23,-115,33,52,19);
        slab(19,-129,16,79,15);
        rect(-40,-91,76,25,dark);
        for(let j=0;j<8;j++){rect(-35+j*9,-84,3,9,light+(j%2?'da':'49')); line([-40+j*10,-66],[-30+j*10,-92],material+'a0');}
        path([[-43,-54],[35,-54],[35,-40]],null,light+'8f',2);
        for(let j=0;j<4;j++) line([-42,-41+j*9],[36,-41+j*9],material+'78');
        path([[-12,-168],[-8,-208],[1,-208],[1,-168]],dark,material);
        rect(-8,-211,8,3,light);
        g.restore();
      }
    } else if (id === 'python') {
      // Growth rings and interlaced root canopies.
      for(let i=0;i<210;i++){
        const x=rand()*W, y=330+rand()*385, size=2+rand()*12*(y/450);
        if(i%3===0) {
          path([[x-size,y],[x,y-size*4],[x+size,y],[x,y-size]],mid,material+'85');
          line([x,y+6],[x,y-size*3],light+'65',.6);
        } else dot(x,y,size/4,rand()>.75?light+'70':material+'42');
      }
      const grove=[[80,595,1.27],[210,389,.68],[410,526,.78],[664,507,1.13],[835,410,.87],[1006,461,1.45],[1189,603,1.6]];
      for(const [x,y,s] of grove) {
        g.save();g.translate(x,y);g.scale(s,s);
        for(let p=0;p<11;p++) {
          const reach=(p-5)*27;
          g.beginPath();g.moveTo(0,-49);g.quadraticCurveTo(reach*.54,-6,reach,18+Math.abs(reach)*.12);
          g.strokeStyle=material+(p%2?'8f':'55');g.lineWidth=1.2;g.stroke();
        }
        path([[-19,0],[-6,-85],[-13,-151],[4,-184],[12,-111],[9,-64],[26,0],[5,-7]],dark,light+'74');
        for(let i=0;i<39;i++) {
          const a=rand()*6.28, r=rand()*101;
          const xx=Math.cos(a)*r,yy=-133+Math.sin(a)*r*.57, rr=8+rand()*22;
          path([[0,-79],[xx*.43,yy+41],[xx,yy]],null,material+'8b',.8);
          path([[xx-rr,yy],[xx,yy-rr*.62],[xx+rr,yy-2],[xx,yy+rr*.66]],i%3 ? mid : material+'78',light+(i%7?'45':'ba'));
          if(i%4===0) dot(xx,yy,1.7,light);
        }
        g.restore();
      }
    } else if(id === 'js') {
      // Deep neon street canyons and asymmetric elevated tracks.
      for(let i=0;i<126;i++) {
        const col=i%21, row=Math.floor(i/21);
        const x=col*66-row*26+rand()*24-20, y=349+row*65-x*.04;
        let h=15+rand()*97+row*7;
        if (col===15 || col===18) h*=1.4;
        const w=12+rand()*29;
        slab(x,y,w,h,15+rand()*17, i%4 ? material : '#ec719e');
        for(let yy=y-h+7;yy<y-4;yy+=7) {
          for(let xx=x+4;xx<x+w-3;xx+=5) if(rand()>.52) rect(xx,yy,2,2,rand()>.84?'#ff9dcc':light+'73');
        }
        if(i%5===0) {
          line([x+w*.6,y-h],[x+w*.6,y-h-15],light+'90');
          dot(x+w*.6,y-h-15,1.5,light);
        }
      }
      const tracks=[[[0,664],[341,606],[514,468],[823,417],[981,337],[1280,309]],
        [[0,541],[265,510],[371,428],[656,394],[832,313],[1280,252]]];
      for(const t of tracks) {
        path(t,null,dark,15);
        path(t,null,material,7);
        path(t,null,light+'b5',1.3);
        t.forEach(([x,y])=>{dot(x,y,4,light);line([x,y+4],[x,y+59],material,3);});
        for(let k=0;k<t.length-1;k++) {
          const [x,y]=t[k],[xx,yy]=t[k+1];
          for(let k=0;k<7;k++) {const z=rand(); rect(x+z*(xx-x),y+z*(yy-y)-2,8,2,'#f1d1ff');}
        }
      }
    } else {
      // Ordered plazas, stepped archives, and an axial crown.
      for(let i=0;i<73;i++) {
        const x=21+rand()*1210, y=376+rand()*334;
        const w=18+rand()*97, h=7+rand()*58;
        slab(x,y,w,h,8+rand()*24);
        for(let k=5;k<w-5;k+=8) line([x+k,y-h+5],[x+k,y-5],light+'40');
      }
      for(const [x,y,s] of [[292,485,.61],[560,523,.78],[784,408,.92],[982,489,1.36],[1150,567,1.06]]) {
        g.save();g.translate(x,y);g.scale(s,s);
        for(let i=0;i<6;i++) slab(-84+i*10,-i*9,168-i*20,9,31);
        slab(-38,-54,76,94,27);
        slab(-28,-147,56,32,19);
        path([[-29,-178],[0,-238],[29,-178]],mid,light+'a2');
        dot(0,-238,3,light);
        for(let k=-29;k<=27;k+=9){
          rect(k,-133,3,71,light+'a4');rect(k+2,-133,2,71,material);
        }
        path([[-53,-39],[-32,-62],[32,-62],[53,-39]],null,light+'d5');
        g.restore();
      }
      for(let i=0;i<10;i++){
        const x=132+i*104,y=656-i*20;
        slab(x,y,60,14,14);
        path([[x+4,y-18],[x+30,y-32],[x+56,y-18]],null,light+'98');
      }
    }
    const overlay=g.createLinearGradient(0,0,0,H);
    overlay.addColorStop(0,dark+'1a');overlay.addColorStop(.48,dark+'00');overlay.addColorStop(1,dark+'c9');
    rect(0,0,W,H,overlay);
    for(let i=0;i<12;i++){
      const x=210+rand()*1030,y=250+rand()*435;
      if(i%3===0) {
        line([x,y-13],[x,y+13],light+'7a');
        line([x-13,y],[x+13,y],light+'7a');
      }
      rect(x+2,y+3,2,2,light+'a0');
    }
    const grain=Math.min(W,H);
    for(let i=0;i<grain*10;i++) rect(rand()*W,rand()*H,1,1,i%3 ? '#ffffff0b' : '#00000023');
    return canvas;
  }
  function paint(canvas,world) {
    if (!canvas) return;
    if (!cache.has(world)) cache.set(world,render(world));
    canvas.width=W;canvas.height=H;
    canvas.getContext('2d').drawImage(cache.get(world),0,0);
  }
  const bossArt = {
    c:'<path d="M60 12 77 35 77 70 60 89 43 70 43 35ZM41 38 20 52 11 87 24 72 47 63M79 38l21 14 9 35-13-15-23-9M60 90v16"/><path class="core" d="m60 33 9 19-9 20-9-20Z"/><path d="M33 30l-13 8-5 18m72-26 13 8 5 18"/>',
    python:'<path d="M60 108V73m0 19C52 69 29 73 25 52L14 39 22 19l24 10 4 19-14 9m24 28c8-23 31-19 35-40l11-12-11-22-23 12-3 20 15 6m-24 26V39L49 25 54 9h13l7 16-14 14"/><circle class="core" cx="60" cy="77" r="8"/><path d="m15 34 20 9m71-12L86 42M54 22l8 6 7-6"/>',
    js:'<path d="M60 10 104 37 88 85 60 109 31 86 15 37ZM60 24l27 18-10 32-17 20-17-20-10-32ZM8 58h21m62 0h21M60 4v16m0 80v16"/><path class="core" d="m48 45 27 4-18 16 14 13-26-4 16-18Z"/><path d="m12 89 18-8m78 8-18-8M27 18l13 13m53-13L80 31"/>',
    java:'<path d="M60 9 105 30v41L82 95l-22 13-22-13-23-24V30Zm0 15 32 16v25L75 83l-15 9-15-9-17-18V40Z"/><path class="core" d="m40 48 12 9 8-20 8 20 12-9-4 23H44Z"/><path d="M10 32v43l25 27m75-70v43l-25 27"/>'
  };
  function sigil(id) {
    return '<svg aria-hidden="true" class="sigil '+id+'" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><circle cx="60" cy="60" r="57" stroke-dasharray="2 7" opacity=".4"/>'+bossArt[id]+'</svg>';
  }
  globalThis.OriginArt={paint,sound,mute,sigil};
})();
