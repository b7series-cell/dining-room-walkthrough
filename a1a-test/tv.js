'use strict';
/* TV mode (?tv=1): plays the movie, then one whole day of John driving and working by himself, then starts over.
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
tv.tick=dt=>{const a=A();if(!a||busy)return;const st=a.st().state;
  tipT+=dt;tip.hidden=a.snd()==='running'||st==='load';tip.style.opacity=tipT%40<14?1:0;
  if(st==='ready'){if($('lgo').hidden===false)$('lgo').click();return}
  if(st==='title'){t+=dt;if(t>.1){t=0;a.tvNew();a.startDay()}return}
  if(st==='pause'){if(!document.hidden)$('pn').querySelector('button')?.click();return}
  if(st==='over'){overT+=dt;if(overT>9)again();return}overT=0;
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
tv.info=()=>({loops,ci,cut:cut&&cut.n});
})();
