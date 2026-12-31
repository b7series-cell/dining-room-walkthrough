'use strict';
/* TV mode (?tv=1): plays the movie, then five days of John driving and working by himself, then starts over. ?days=3 changes that.
   On New Year's Eve it counts down to midnight, Eastern time. ?ny=60 rehearses midnight, 60 seconds from now.
   It presses the same buttons a player would. Nothing is saved, so real games on the same device are never touched. */
(()=>{
const $=i=>document.getElementById(i),tv=window.__tv,A=()=>window.__a;
const css=document.createElement('style');css.textContent=`body:not(.stir),body:not(.stir) *{cursor:none!important}body #hud~#fs#fs{left:3vw;right:auto;top:auto;bottom:4vh;width:64px;height:64px;opacity:0;transition:opacity .4s}body.stir #hud~#fs#fs{opacity:1}#fs svg{width:28px;height:28px}#pads,#pause,#skip,#ld #trn,#lgo{display:none!important}#hud{zoom:var(--z,1)}#pn{zoom:var(--z,1)}#pn button{pointer-events:none}.press{box-shadow:0 0 0 5px #ffd45a!important;transform:scale(1.03)}
#snd{position:fixed;left:50%;bottom:5vh;transform:translateX(-50%);z-index:120;font:700 clamp(15px,1.7vw,34px)/1.2 Poppins,sans-serif;color:#fff;background:#07101fd0;border-radius:14px;padding:.6em 1.1em;transition:opacity .6s}`;document.head.append(css);
const fitZ=()=>document.documentElement.style.setProperty('--z',Math.max(1,Math.min(3,Math.min(innerWidth/1180,innerHeight/640))).toFixed(2));addEventListener('resize',fitZ);fitZ();
// browsers keep a page silent until somebody presses something once
const tip=document.createElement('div');tip.id='snd';tip.textContent='Press OK or click once for sound and full screen';tip.hidden=true;document.body.append(tip);let tipT=0;
let first=true;const wakeUp=e=>{const a=A();if(!a)return;a.audio();if(first&&!e.target.closest?.('#fs')&&!/^f$/i.test(e.key||'')){const d=document.documentElement;if(!document.fullscreenElement&&!document.webkitFullscreenElement)try{(d.requestFullscreen||d.webkitRequestFullscreen)?.call(d)?.catch?.(()=>{})}catch{}}first=false};
addEventListener('pointerup',wakeUp);addEventListener('keydown',wakeUp);
// the full screen button and the pointer show up when the mouse moves, then get out of the way
let idle=0;const stir=()=>{document.body.classList.add('stir');clearTimeout(idle);idle=setTimeout(()=>document.body.classList.remove('stir'),3500)};for(const t of['pointermove','pointerdown','keydown'])addEventListener(t,stir);stir();
let pt='',t=0,pressed=null,nT=0,got=0,callT=0,overT=0,busy=false,loops=0,toy=0;
const press=b=>{if(!b||pressed)return;b.classList.add('press');pressed=b;setTimeout(()=>{pressed=null;b.classList.remove('press');if(b.isConnected&&!b.disabled)b.click()},tv.fast?0:420)};
const has=(l,r)=>l.find(b=>r.test(b.textContent));
async function again(){if(busy)return;busy=true;loops++;try{await A().replay()}finally{busy=false;t=overT=0;pt=''}}
function fishing(N,dt){nT+=dt;const n=N.N;if(N.got.length>=2&&!n.f||nT>45){press([...$('pn').querySelectorAll('button')].pop());return}
  if(n.f){N.move(n.x,.09);return}const f=N.F.slice().sort((a,b)=>Math.hypot(a.x-n.x,a.y-n.y)-Math.hypot(b.x-n.x,b.y-n.y))[0];if(!f)return;const dx=f.x+f.d*.03-n.tx,dy=f.y-.02-n.ty,d=Math.hypot(dx,dy)||1,s=Math.min(d,.36*dt);N.move(n.tx+dx/d*s,n.ty+dy/d*s)}
// between days John shows off: one upgrade, one new toy, then back to work
const DAYS=Math.max(1,+(/[?&]days=(\d+)/.exec(location.search)||[])[1]||5);let dayN=1,ph=0,tab=0,nb=0;
const btns=()=>[...$('pn').querySelectorAll('button')].filter(b=>!b.disabled);
function between(dt){const a=A();overT+=dt;const go=t=>{ph=t;overT=0},left=NY.left(),near=left<420&&left>-200;
  if(ph===0){if(overT<8)return;if(near){dayN++;a.startDay();return}if(dayN>=DAYS){dayN=1;ph=0;again();return}{const g=a.G();g.cash=Math.max(g.cash,65000)}a.garage();go(1)}
  else if(ph===1){if(overT<3)return;{const l=[...$('pn').querySelectorAll('#list button:not(:disabled)')];press(l[Math.random()*l.length|0])}go(2)}
  else if(ph===2){if(overT<3)return;press(has(btns(),/^John's toys/));go(3)}
  // the toy garage: a different toy every night, up to three new extras, each one shown off
  else if(ph===3){if(!tab){if(overT>1.6){tab=1;nb=0;overT=0;const l=[...$('pn').querySelectorAll('.tabs button')];l[(dayN-1)%l.length]?.click()}return}
    if(overT<(nb?5:3.5))return;const l=btns().filter(b=>b.closest('.ups')&&!b.classList.contains('got'));if(nb<3&&l.length){nb++;overT=0;press(l[Math.random()*l.length|0]);return}tab=0;go(4)}
  else if(ph===4){if(overT<2)return;press(btns().filter(b=>!b.closest('.ups')&&!b.closest('.tabs')).pop());go(5)}
  else if(overT>2.5){dayN++;if(a.SH.on){btns().filter(b=>!b.closest('.ups')&&!b.closest('.tabs')).pop()?.click()}a.startDay()}}
// nobody is there to help him at a party, so if he ever gets wedged, set him back on the road; if that fails, begin the next day
let sx=0,sz=0,sT=0,sN=0,stT=0,stS='';function stuck(dt,st){const a=A(),P=a.P;if(st!==stS){stS=st;stT=0}stT+=dt;if(stT>200&&st!=='drive'&&st!=='cine'){stT=0;a.startDay();return}
  if(st!=='drive')return;if(Math.hypot(P.x-sx,P.z-sz)>8){sx=P.x;sz=P.z;sT=0;sN=0;return}sT+=dt;if(sT>14){sT=0;if(++sN>3){sN=0;a.startDay()}else a.unstick()}}
document.getElementById('cv').addEventListener('webglcontextlost',()=>setTimeout(()=>location.reload(),1500));
/* ---- New Year's Eve ---- */
const NY=(()=>{const fake=+(/[?&]ny=(\d+)/.exec(location.search)||[])[1]||0,born=Date.now();let off=0,at=fake?born+fake*1000:Date.UTC(2027,0,1,5),last=99,shown=false,t0=0,cx,c,raf=0;
  // trust the web server's clock over a TV that was set wrong
  if(!fake)(async()=>{try{const a=Date.now(),r=await fetch('icon.png?t='+a,{method:'HEAD',cache:'no-store'}),b=Date.now(),d=Date.parse(r.headers.get('date'));if(d&&Math.abs(d+500-(a+b)/2)>4000&&!(+r.headers.get('age')>0))off=d+500-(a+b)/2}catch{}})();
  const now=()=>Date.now()+off,left=()=>(at-now())/1000,st=document.createElement('style');
  st.textContent=`#nye{position:fixed;left:50%;top:1.6vh;transform:translateX(-50%);z-index:110;text-align:center;color:#fff;text-shadow:0 2px 10px #000c;white-space:nowrap;pointer-events:none;background:#07101f8c;border-radius:1.4vh;padding:.7vh 2vh .9vh}#nye b{display:block;font:400 3.4vh/1.15 Anton,sans-serif;color:#ffd45a;letter-spacing:.03em}#nye span{font:700 2.5vh/1.2 Poppins,sans-serif}#nye i{font:400 5.8vh/1 Anton,sans-serif;font-style:normal;font-variant-numeric:tabular-nums;margin-left:.25em;display:inline-block;min-width:3.9em;text-align:left}
#nyb{position:fixed;inset:0;z-index:125;pointer-events:none;display:grid;place-items:center;text-align:center;color:#fff;background:#050a1e00;transition:background 1.2s}#nyb.on{background:#050a1e8c}#nyb.yr.on{background:#050a1e66}body:has(#nyb.yr.on) #hud{visibility:hidden}#nyb canvas{position:absolute;inset:0;width:100%;height:100%}#nyb div{position:relative;display:grid;gap:1.5vh}#nyb b{font:400 min(56vh,40vw)/.95 Anton,sans-serif;text-shadow:0 .02em 0 #0a4fb8,0 .08em .3em #000c}#nyb b.hit{animation:nyh .9s cubic-bezier(.2,1.4,.4,1) both}#nyb.yr div{align-self:end;margin-bottom:9vh}#nyb.yr b{font-size:min(21vh,12vw);color:#ffd45a;text-shadow:0 .05em 0 #b3202a,0 .12em .4em #000c}#nyb p{margin:0;font:400 min(9vh,5.4vw)/1.1 Anton,sans-serif}@keyframes nyh{from{opacity:0;transform:scale(1.7)}to{opacity:1;transform:none}}`;document.head.append(st);
  const w=document.createElement('div');w.id='nye';w.hidden=true;const h=document.createElement('b'),sp=document.createElement('span'),d=document.createElement('i');w.append(h,sp,d);const big=document.createElement('div');big.id='nyb';big.hidden=true;c=document.createElement('canvas');const box=document.createElement('div'),bn=document.createElement('b'),bp=document.createElement('p');box.append(bn,bp);big.append(c,box);document.body.append(w,big);
  const bday=()=>fake||now()>=Date.UTC(2026,11,31,5),two=n=>String(n).padStart(2,'0');
  /* fireworks */let P=[],R=[],F=[],nx=0,lt=0;const COL=['#ffd45a','#ff5a5a','#5ab8ff','#7dffb0','#ff9ad8','#ffffff','#c79bff'];
  const boom=(x,y,W)=>{const col=COL[Math.random()*COL.length|0],c2=Math.random()<.4?COL[Math.random()*COL.length|0]:col,n=130,v=W*(.20+.13*Math.random()),ring=Math.random()<.25;for(let i=0;i<n;i++){const a=Math.random()*6.283,q=ring?1:Math.sqrt(Math.random());P.push({x,y,vx:Math.cos(a)*v*q,vy:Math.sin(a)*v*q,l:1,d:.34+.26*Math.random(),c:i%3?col:c2,s:W*.0030})}F.push({x,y,l:1,c:col});const S=A()?.S;if(S&&left()>-75){S.hit?.()}};
  function draw(t){raf=0;if(big.hidden)return;raf=requestAnimationFrame(draw);const dt=Math.min(.05,(t-lt)/1000||0);lt=t;const W=c.width=Math.min(1280,innerWidth),H=c.height=Math.round(W*innerHeight/innerWidth);cx=cx||c.getContext('2d');if(!shown)return;const age=-left();if(age<118&&(nx-=dt)<=0){nx=age<8?.2:.28+.5*Math.random();R.push({x:W*(.1+.8*Math.random()),y:H,ty:H*(.10+.36*Math.random()),v:H*(.8+.25*Math.random())})}
    cx.globalCompositeOperation='lighter';for(let i=R.length;i--;){const q=R[i];q.y-=q.v*dt;cx.fillStyle='#ffe9b0';cx.fillRect(q.x-1.2,q.y,2.4,H*.03);if(q.y<=q.ty){R.splice(i,1);boom(q.x,q.y,W)}}
    for(let i=F.length;i--;){const q=F[i];q.l-=dt*2.2;if(q.l<=0){F.splice(i,1);continue}const g=cx.createRadialGradient(q.x,q.y,0,q.x,q.y,W*.17);g.addColorStop(0,'#fff');g.addColorStop(.12,q.c);g.addColorStop(1,'#0000');cx.globalAlpha=q.l*q.l*.75;cx.fillStyle=g;cx.fillRect(q.x-W*.17,q.y-W*.17,W*.34,W*.34)}cx.lineCap='round';
    for(let i=P.length;i--;){const q=P[i];q.l-=dt*q.d;if(q.l<=0){P.splice(i,1);continue}const k=Math.exp(-dt*1.5);q.vx*=k;q.vy=q.vy*k+H*.09*dt;const ox=q.x,oy=q.y;q.x+=q.vx*dt;q.y+=q.vy*dt;cx.globalAlpha=Math.min(1,q.l*1.6)*(q.l<.4&&Math.random()<.35?.3:1);cx.strokeStyle=q.c;cx.lineWidth=q.s*(.6+q.l);cx.beginPath();cx.moveTo(ox-q.vx*.075,oy-q.vy*.075);cx.lineTo(q.x,q.y);cx.stroke()}cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}
  let lastS='';function tick(st,busy){const l=left(),s=Math.ceil(l),S=A()?.S;
    // night falls for the countdown, so the fireworks have a dark sky
    if(l<100&&l>-125&&st==='drive')A().setT(.93);
    w.hidden=busy&&l>30||st==='load'||st==='ready'||l<=11&&l>-125||l<-4*3600;const k=l>0?s:'n';if(k!==lastS){lastS=k;h.textContent=bday()&&l>0?'Happy Birthday John!':'';h.hidden=!h.textContent;if(l>0){sp.textContent='2027 in';d.hidden=false;d.textContent=s>=3600?Math.floor(s/3600)+':'+two(Math.floor(s/60)%60)+':'+two(s%60):Math.floor(s/60)+':'+two(s%60);d.style.minWidth=s>=36000?'4.1em':s>=3600?'3.6em':'2.4em'}else{h.hidden=false;h.textContent='Happy New Year 2027!';sp.textContent=bday()?'What a birthday, John':'';d.hidden=true}}
    if(l<=10.99&&l>-125){if(big.hidden){big.hidden=false;void big.offsetWidth;big.className='on';if(!raf)raf=requestAnimationFrame(draw)}
      if(l>0){if(s!==last){last=s;bn.textContent=s;bp.textContent='';bn.className='';void bn.offsetWidth;bn.className='hit';S?.ding?.()}}
      else if(!shown){shown=true;nx=0;big.classList.add('yr');bn.textContent='Happy New Year!';bp.textContent='2027. Happy Birthday John!';bn.className='';void bn.offsetWidth;bn.className='hit';S?.cash?.();S?.hit?.()}
      if(l<-112)big.classList.remove('on')}
    else if(!big.hidden){big.hidden=true;P=[];R=[];if(fake){shown=false}}}
  return{left,tick}})();tv.ny=NY;
tv.tick=dt=>{const a=A();NY.tick(a?a.st().state:'load',busy);if(!a||busy)return;const st=a.st().state;
  tipT+=dt;tip.hidden=a.snd()==='running'||st==='load';tip.style.opacity=tipT%40<14?1:0;
  if(st==='ready'){if($('lgo').hidden===false)$('lgo').click();return}
  if(st==='title'){t+=dt;if(t>.1){t=0;a.tvNew();a.startDay()}return}
  if(st==='pause'){if(!document.hidden)$('pn').querySelector('button')?.click();return}
  if(st==='over'){between(dt);return}overT=0;ph=0;stuck(dt,st);
  if(!$('call').hidden){callT+=dt;if(callT>2.6){callT=-9;$('call').querySelector('button').click()}}else callT=0;
  if($('ov').hidden||st!=='panel'){pt='';t=0;nT=0;toy=0;return}
  const n=$('pn'),k=n.querySelector('h2')?.textContent+'|'+n.querySelectorAll('button').length;if(k!==pt){pt=k;t=0}t+=dt;
  const N=a.netT();if(N&&!N.done()){fishing(N,dt);return}nT=0;
  const bar=$('bar');if(bar){const g=bar.querySelector('i'),y=bar.querySelector('b'),w=parseFloat(g.style.width),c=parseFloat(g.style.left)+w/2;if(t>1.5&&Math.abs(parseFloat(y.style.left)-c)<w*.36)$('close')?.click();return}
  if(t<2.8)return;const l=[...n.querySelectorAll('button')].filter(b=>!b.disabled&&!b.closest('.tabs')&&!b.closest('#list'));
  const al=n.querySelector('canvas.tk');if(/algae/.test(n.textContent)&&al&&al.auto){al.auto();t=0;return}
  if(!l.length){if(t>12){t=0;a.goOn()}return}
  let b;const up=l.filter(b=>b.closest('.ups')&&!b.classList.contains('got'));
  if(n.querySelector('.ups')){if(!toy&&up.length){toy=1;b=up.find(b=>b.classList.contains('deal'))||up[0]}else{if(t<4.5&&toy)return;b=l.filter(b=>!b.closest('.ups')).pop()}}
  else b=(Math.random()<.5?has(l,/^Heads$/):has(l,/^Tails$/))||has(l,/^Whole pie/)||has(l,/^Ultra perm/)||has(l,/^Polish the glass/)||l.find(b=>b.classList.contains('go'))||l[l.length-1];
  if(t>40)b=l[l.length-1];press(b);t=0};
/* ---- a few camera angles between the normal driving view ---- */
const CUT=[{n:'front',p:[2.1,1.05,6.4],q:[0,.85,0],f:44},{n:'side',p:[-5.4,1.25,1.2],q:[0,.8,.2],f:46},{n:'crane',p:[3,7.5,-12],q:[0,.6,5],f:48},{n:'low',p:[-2.6,.65,-5.2],q:[.4,.9,2.5],f:52},{n:'john',p:[1.7,1.75,2.7],q:[-.2,1.15,-.4],f:40}];
let ci=0,ct=0,cut=null,yaw=0;
tv.cam=dt=>{const a=A(),P=a.P,c=a.cam(),st=a.st().state;ct+=dt;if(st!=='drive'){cut=null;return false}const g=a.target(),near=g?Math.hypot(g.x-P.x,g.z-P.z):999;
  if(!cut){if(ct>11&&P.v>9&&near>150&&Math.abs(a.E.e||0)<.12){cut=CUT[ci++%CUT.length];ct=0;yaw=P.y}else return false}
  let d=P.y-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw+=d*(1-Math.exp(-dt*4));const w=(r,u,f)=>[P.x-r*Math.cos(yaw)+f*Math.sin(yaw),u,P.z+r*Math.sin(yaw)+f*Math.cos(yaw)],k=ct/6.5,[x,y,z]=w(cut.p[0]*(1-.25*k),cut.p[1]*(1+.12*k),cut.p[2]*(1-.1*k)),q=w(...cut.q);
  if(ct>6.5||near<60||Math.abs(d)>.5||MAP.hit(x,z,.9)||a.traffic.some(o=>Math.hypot(o.x-x,o.z-z)<3.4)){cut=null;ct=0;c.fov=60;return false}
  c.position.set(x,y,z);c.lookAt(...q);const f=cut.f*(c.aspect<1?1.4:1);if(c.fov!==f){c.fov=f;c.updateProjectionMatrix()}return true};
let last=0;const run=t0=>{requestAnimationFrame(run);const dt=Math.min(.1,(t0-last)/1000||0);last=t0;if(!window.__hold)try{tv.tick(dt)}catch(e){console.warn('tv',e)}};requestAnimationFrame(run);
tv.info=()=>({loops,dayN,ph,ci,cut:cut&&cut.n});
})();
