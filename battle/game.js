'use strict';
{
const $=i=>document.getElementById(i),T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),rnd=(a=1,b=0)=>b+Math.random()*(a-b),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TOUCH=matchMedia('(pointer:coarse)').matches,cv=$('cv');
// Everything is in real metres. The player stands about two inches tall.
const FLOOR=.0071,EYE=.056,GRAV=.95,RAD=.016;
let ren,scene,cam,vscene,vcam,room=[],state='menu',time=0,diff=1,shake=0;
let A,H;                                    // arena info and height of whatever is solid in each cell
const U={flash:{value:new T.Vector4(0,-9,0,0)},time:{value:0}};
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* ---------- sound, all synthesised ---------- */
let ac,master,noiseBuf;const VOL=1.1;
let keep;
// iPhones mute web sound in silent mode unless the page says it is playing media
function unmute(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  if(!TOUCH)return;try{if(!keep){const n=4000,b=new DataView(new ArrayBuffer(44+n)),w=(o,t)=>{for(let i=0;i<t.length;i++)b.setUint8(o+i,t.charCodeAt(i))};w(0,'RIFF');b.setUint32(4,36+n,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);w(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);
    let t='';const u=new Uint8Array(b.buffer);for(const c of u)t+=String.fromCharCode(c);keep=new Audio('data:audio/wav;base64,'+btoa(t));keep.loop=true;keep.setAttribute('playsinline','')}if(keep.paused)keep.play()?.catch?.(()=>{})}catch{}}
function audio(){if($('snd').checked)unmute();if(ac){if(ac.state!=='running')ac.resume?.()?.catch?.(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=$('snd').checked?VOL:0;const cp=ac.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=6;master.connect(cp).connect(ac.destination);ac.resume?.()?.catch?.(()=>{});
  noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{}}
function tone(f,t,v=.3,type='square',f2=f,del=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+del;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(master);o.start(n);o.stop(n+t)}
function hiss(t,v=.4,f=1800,q=.7,f2=f,del=0){if(!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime+del;s.buffer=noiseBuf;b.type='bandpass';b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(Math.max(40,f2),n+t);b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(b).connect(g).connect(master);s.start(n,Math.random()*.5);s.stop(n+t)}
const vol=p=>clamp(1-p.distanceTo(P.pos)/2.6,.06,1);
const SFX={rifle(){hiss(.11,.7,2300,.6,500);tone(210,.09,.35,'triangle',70)},pop(){hiss(.25,1,1100,.4,200);tone(130,.2,.6,'triangle',40)},long(){hiss(.35,.9,3200,.4,250);tone(320,.28,.5,'sawtooth',50)},hit(){tone(1500,.05,.18,'square',1200)},kill(){tone(900,.07,.2,'square',900);tone(1350,.12,.2,'square',1350,.07)},
  empty(){tone(700,.04,.15)},load(){tone(420,.04,.2,'square',300);hiss(.06,.3,3000,1,3000,.25);tone(620,.05,.22,'square',400,.5)},boom(p){const v=vol(p);hiss(.7,1.1*v,700,.3,60);tone(95,.6,.9*v,'sine',28)},tin(p){const v=vol(p)*.35;tone(980,.06,v,'triangle',400);hiss(.06,v,2600,.8)},clank(p){const v=vol(p)*.5;for(const f of[1900,2600,1400,3100])tone(f*rnd(1.1,.9),.18,v*.35,'triangle',f*.5,Math.random()*.2)},hurt(){tone(170,.18,.5,'sawtooth',80)},get(){tone(660,.08,.25,'triangle',660);tone(990,.14,.25,'triangle',990,.08)},meow(){tone(520,.22,.22,'sawtooth',900);tone(900,.5,.2,'sawtooth',430,.2);tone(1040,.45,.08,'triangle',860,.22)},mrrp(){for(let i=0;i<5;i++)tone(190+i*22,.05,.22,'sawtooth',210+i*30,i*.055)},hiss(){hiss(.9,.7,4200,.5,2600)},purr(){for(let i=0;i<14;i++)hiss(.06,.3,190,1.5,150,i*.085)},paw(v){tone(62,.16,.75*v,'sine',30);hiss(.09,.25*v,260,.7,120)},zip(){tone(500,1.6,.09,'sawtooth',1100);hiss(1.5,.18,2600,2,4200)},cannon(){hiss(.3,1,700,.4,120);tone(90,.3,.8,'sine',35);tone(1700,.12,.12,'triangle',900,.03)},jump(){hiss(.08,.15,900,.6,1500)},step(){hiss(.035,.07,650,.8)},
  wave(){[392,523,659,784].forEach((f,i)=>tone(f,.22,.22,'triangle',f,i*.13))},tick(){tone(1300,.03,.12)}};
// a quiet original music-box and drum loop
const TUNE=[69,0,72,76,0,74,72,0,71,0,74,77,0,76,71,0,69,0,72,76,0,81,79,0,77,76,74,71,0,68,69,0];let beat=0,nextBeat=0;
function music(){if(!ac||ac.state!=='running')return;while(nextBeat<ac.currentTime+.15){if(nextBeat<ac.currentTime)nextBeat=ac.currentTime+.05;const d=nextBeat-ac.currentTime,n=TUNE[beat%32],hot=enemies.length>0;if(n)tone(440*2**((n-69)/12+1),.45,.05,'sine',440*2**((n-69)/12+1),d);
  if(hot){if(beat%4===0)tone(70,.16,.3,'sine',38,d);if(beat%8===4)hiss(.09,.13,1500,.7,900,d);if(beat%2)hiss(.025,.04,6500,1,6500,d);if(beat%8===0)tone(beat%32<16?55:49,.8,.1,'triangle',beat%32<16?55:49,d)}beat++;nextBeat+=.165}}

/* ---------- models and shadows ---------- */
let MT,KIT={};const MD=Models;
let shadowTex;const shadow=r=>{const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.75}));m.rotation.x=-Math.PI/2;return m};
function makeShadowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,3,32,32,32);g.addColorStop(0,'rgba(8,5,4,.8)');g.addColorStop(.45,'rgba(8,5,4,.45)');g.addColorStop(1,'rgba(8,5,4,0)');x.fillStyle=g;x.fillRect(0,0,64,64);shadowTex=new T.CanvasTexture(c)}

/* ---------- arena ---------- */
const at=(x,z)=>{const c=Math.floor((x-A.x0)/A.cell),r=Math.floor((z-A.z0)/A.cell);return c<0||r<0||c>=A.w||r>=A.h?9:H[r*A.w+c]};
// thin things you can walk both over and under, like a chair seat
const SLABS=[{x:-1.40,z:3.09,w:.40,d:.28,yaw:-.635,y0:.33,y1:.485},{x:-1.565,z:3.32,w:.44,d:.17,yaw:-.635,y0:.33,y1:1.02}];for(const s of SLABS){s.c=Math.cos(s.yaw);s.s=Math.sin(s.yaw)}
const inS=(s,x,z)=>{x-=s.x;z-=s.z;return Math.abs(x*s.c-z*s.s)<s.w/2&&Math.abs(x*s.s+z*s.c)<s.d/2};
const top=(x,z,fy)=>{let h=at(x,z);for(const s of SLABS)if(fy+.075>s.y0&&inS(s,x,z))h=Math.max(h,s.y1);return h};
const floorAt=(x,z,y)=>{let h=Math.max(FLOOR,at(x,z));for(const s of SLABS)if(y>s.y1-.03&&inS(s,x,z))h=Math.max(h,s.y1);return h};
const ground=(x,z,fy)=>{let m=0;for(const[a,b]of[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6]]){const h=top(x+a*RAD,z+b*RAD,fy);if(h<=fy+.016&&h>m)m=h}return m};
const hard=(x,y,z)=>{if(y<at(x,z))return true;for(const s of SLABS)if(y>s.y0&&y<s.y1&&inS(s,x,z))return true;return false};
function blocked(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.011);for(let i=1;i<n;i++){const t=i/n;if(hard(a.x+dx*t,a.y+dy*t,a.z+dz*t))return true}return false}
function ray(o,d,max=6){const s=.008;for(let t=.02;t<max;t+=s){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(y<FLOOR||y>2.37||hard(x,y,z))return t}return max}
function solid(x,z,w,d,h,yaw=0,base=FLOOR){const c=Math.cos(yaw),s=Math.sin(yaw),R=Math.hypot(w,d)/2;for(let r=(z-R-A.z0)/A.cell|0;r<=(z+R-A.z0)/A.cell;r++)for(let q=(x-R-A.x0)/A.cell|0;q<=(x+R-A.x0)/A.cell;q++){if(r<0||q<0||r>=A.h||q>=A.w)continue;const X=A.x0+(q+.5)*A.cell-x,Z=A.z0+(r+.5)*A.cell-z;if(Math.abs(X*c-Z*s)<w/2+.003&&Math.abs(X*s+Z*c)<d/2+.003)H[r*A.w+q]=Math.max(H[r*A.w+q],h+base)}}
const props=[],PALC=['#b3202a','#1f6a50','#d79a22','#2a5fa0','#efe6d2','#7a3a86'];
const put=(it,x,y,z,yaw)=>props.push(...MD.place(it,x,y,z,yaw)),SH=[];
function gift(x,z,w,h,d,yaw,i,fine=true){const y=floorAt(x,z,2);put(MD.gift(w,h,d,i,fine),x,y,z,yaw);solid(x,z,w,d,h,yaw,y);SH.push([x,y,z,Math.max(w,d)*.95])}
function block(x,z,y,yaw,s=.036){put(MD.block(s),x,y,z,yaw);solid(x,z,s,s,s,yaw,y);SH.push([x,y,z,s*.95])}
function pile(x,z,a){const y=floorAt(x,z,2);block(x,z,y,a);block(x+.0425,z+.005,y,a+.14);block(x+.021,z+.002,y+.036,a+.6)}
function book(x,z,w,d,h,y,yaw,c){put(MD.book(w,h,d,c),x,y,z,yaw);solid(x,z,w,d,h,yaw,y);if(y<.02||y>.4)SH.push([x,y,z,w*.8])}
function cane(x,z,yaw,y=FLOOR){put(MD.cane(),x,y,z,yaw);solid(x,z,.016,.016,.13,0,y)}
function ball(x,z,r,c){const y=floorAt(x,z,2);put(MD.ornament(r,c),x,y,z,x*9);solid(x,z,r*1.5,r*1.5,r*1.9,0,y);SH.push([x,y,z,r*1.2])}
function car(x,z,yaw,c){const y=floorAt(x,z,2);put(MD.car(c),x,y,z,yaw);solid(x,z,.13,.055,.047,yaw,y);SH.push([x,y,z,.085])}
// ribbons to climb: face of the furniture, outward direction, height
const RIB=[{id:'dresser',x:-2.335,z:1.52,nx:1,nz:0},{id:'dresser',x:-2.325,z:2.5,nx:1,nz:0},{id:'cabinet',x:-1.19,z:-.352,nx:0,nz:1},{id:'recliner',x:-.26,z:2.095,nx:.05,nz:-1},{id:'chair',x:-1.31,z:2.965,nx:.593,nz:-.805}];
const ZIPS=[[[-2.41,1.22],[-1.02,-.425]],[[-.80,-.415],[.12,1.1]],[[.2,3.0],[-1.0,1.6]]];const LINES=[];let glowG;
function buildArena(){let i=0;
  for(let z=-.74;z<1.08;){const w=.13+((i*37)%7)*.012;gift(.86,z+w/2,.11,.13+((i*53)%9)*.012,w-.006,0,i++,false);z+=w}
  for(let x=-.06;x<.8;){const w=.12+((i*41)%7)*.012;gift(x+w/2,-.79,w-.006,.12+((i*29)%9)*.013,.1,0,i++,false);x+=w}
  for(let x=-2.82;x<-1.98;){const w=.13+((i*31)%6)*.012;gift(x+w/2,3.61,w-.006,.13+((i*47)%8)*.013,.1,0,i++,false);x+=w}
  // keep the barriers out of reach of a jump
  for(let k=0;k<H.length;k++){const x=A.x0+(k%A.w+.5)*A.cell,z=A.z0+((k/A.w|0)+.5)*A.cell;if((x>.80&&z<1.1)||(z<-.74&&x>-.1)||(z>3.56&&x<-1.96))H[k]=Math.max(H[k],.3)}
  gift(-1.05,.95,.12,.085,.1,.4,1);gift(-.93,1.05,.07,.05,.07,-.2,4);gift(.3,1.45,.13,.11,.1,-.5,3);gift(-1.9,2.75,.12,.1,.12,.7,0);gift(-2.1,.45,.14,.075,.1,.15,2);gift(-.35,.1,.1,.09,.1,.9,5);gift(.45,-.25,.12,.06,.09,.3,1);
  book(-1.45,1.75,.22,.15,.022,FLOOR,.35,'#6d2230');book(-1.44,1.75,.18,.13,.02,FLOOR+.022,.2,'#24505f');book(-1.42,1.76,.13,.1,.02,FLOOR+.042,.5,'#b57d24');
  book(.35,.55,.2,.14,.024,FLOOR,-.6,'#2b4468');book(.35,.55,.15,.11,.022,FLOOR+.024,-.3,'#863024');
  car(-.4,1.55,.9,'#b81f24');car(-1.75,-.15,-.5,'#1f6fa3');car(-1.05,2.75,2.2,'#d99b1c');
  for(const[x,z]of[[-.75,1.45],[-1.7,1.05],[.05,.85],[-2.2,1.05],[-1.25,.3],[-1.6,2.3],[.55,1.9],[-.05,1.85]])pile(x,z,x*3);
  for(let k=0;k<11;k++){const a=k*.11,x=-.72+k*.034,z=.52+Math.sin(a*2)*.05;put(MD.domino(k),x,FLOOR,z,-a);solid(x,z,.01,.022,.044);SH.push([x,FLOOR,z,.018])}
  cane(-1.62,1.42,.3);cane(-.2,.72,2);cane(-2.25,3.05,1);ball(-.62,1.98,.034,'#b01c22');ball(-1.98,1.6,.03,'#cf9a2a');ball(.15,.25,.036,'#1f6e52');ball(-1.35,2.7,.032,'#2759a0');ball(-.05,.42,.026,'#c9ccd4');
  const P0=(it,x,z,a)=>{const y=floorAt(x,z,2);put(it,x,y,z,a)};P0(MD.pencil(),-1.15,1.42,.5);P0(MD.pencil('#b3202a'),-.15,1.25,2.2);P0(MD.pencil('#1f6a50'),-1.95,.95,-.7);P0(MD.crayon('#7a3a86'),-.95,.62,1.2);P0(MD.crayon('#d8622a'),-.88,.66,.2);P0(MD.crayon('#2a5fa0'),-1.6,.72,2.4);P0(MD.coin(),-.62,1.18,0);P0(MD.coin(),-1.36,1.12,0);P0(MD.coin(),.12,1.6,0);for(const[x,z]of[[-1.12,.7],[-.5,.85],[-1.78,1.98],[.5,1.1]]){P0(MD.bell(),x,z,x*5);solid(x,z,.018,.018,.026);SH.push([x,FLOOR,z,.017])}
  // cover on top of the furniture
  gift(-2.52,2.08,.08,.06,.07,.3,3);pile(-2.42,2.28,.5);ball(-2.45,1.78,.024,'#b01c22');book(-2.46,2.72,.13,.09,.02,floorAt(-2.46,2.72,2),1.2,'#24505f');gift(-.98,-.43,.055,.045,.05,.4,0);block(-1.24,-.5,floorAt(-1.24,-.5,2),.4);gift(-.05,2.62,.09,.06,.08,.6,4);pile(.12,2.75,1);block(-1.47,3.03,.485,.5);
  for(const b of RIB){b.y=floorAt(b.x-b.nx*.05,b.z-b.nz*.05,2);b.bx=b.x+b.nx*.03;b.bz=b.z+b.nz*.03;b.lx=b.x-b.nx*.055;b.lz=b.z-b.nz*.055;const p=[];const n=26;p.push([b.x-b.nx*.05,b.y+.003,b.z-b.nz*.05],[b.x-b.nx*.02,b.y+.004,b.z-b.nz*.02]);for(let k=0;k<=n;k++){const t=k/n,o=.006+Math.sin(t*9+b.z)*.0025;p.push([b.x+b.nx*o,b.y+.003-(b.y-FLOOR)*t,b.z+b.nz*o])}p.push([b.x+b.nx*.03,FLOOR+.002,b.z+b.nz*.03],[b.x+b.nx*.055,FLOOR+.006,b.z+b.nz*.055],[b.x+b.nx*.07,FLOOR+.001,b.z+b.nz*.07]);const wd=[-b.nz,0,b.nx];props.push([MD.strip(p,wd,.034),'satin','#c8282a']);
    for(let k=0;k*.045<b.y-.05;k++){const y=.05+k*.045;props.push([MD.rbox(.038,.0035,.0035,.0012),'multi','#e3b84e',[b.x+b.nx*.0095,y,b.z+b.nz*.0095],[0,Math.atan2(b.nx,b.nz),0],,.22,1])}props.push(...MD.place(MD.bow(.03,'#c8282a'),b.x-b.nx*.03,b.y+.006,b.z-b.nz*.03,1))}
  const glow=[],BC=['#ff5a4a','#ffd35a','#5fe08a','#5ab8ff','#ff8bd0'];
  for(const[a,b]of ZIPS){const ya=floorAt(a[0],a[1],2),yb=floorAt(b[0],b[1],2);cane(a[0],a[1],1,ya);cane(b[0],b[1],1,yb);const p=V(a[0],ya+.137,a[1]),q=V(b[0],yb+.137,b[1]);LINES.push({a:p,b:q,len:p.distanceTo(q)});const c=[];for(let k=0;k<=20;k++){const t=k/20,w=p.clone().lerp(q,t);w.y-=Math.sin(t*Math.PI)*.03;c.push([w.x,w.y,w.z])}props.push([MD.tube(c,.0012,40,6),'multi','#1d4a35',,,,.6]);const n=Math.round(p.distanceTo(q)/.085);for(let k=1;k<n;k++){const t=k/n,w=p.clone().lerp(q,t);w.y-=Math.sin(t*Math.PI)*.03;props.push([MD.cyl(.0024,.0024,.006,8),'multi','#1d4a35',[w.x,w.y-.003,w.z],,,.6]);glow.push([MD.sph(.0042,10,8),'glow',BC[k%5],[w.x,w.y-.0095,w.z],,[1,1.5,1]])}}
  const g=MD.build(props,MT,{recv:true});scene.add(g);glowG=MD.build(glow,MT);scene.add(glowG);
  for(const[x,y,z,r]of SH){const m=shadow(r);m.position.set(x,y+.0012,z);scene.add(m)}}

/* ---------- navigation for the toys ---------- */
let nav,NW,NH,NC,flow;
function buildNav(){NC=A.cell*2;NW=A.w>>1;NH=A.h>>1;nav=new Uint8Array(NW*NH);for(let r=0;r<NH;r++)for(let c=0;c<NW;c++){let ok=1;for(let a=-1;a<3&&ok;a++)for(let b=-1;b<3;b++){const y=r*2+a,x=c*2+b;if(y<0||x<0||y>=A.h||x>=A.w||H[y*A.w+x]>.02){ok=0;break}}nav[r*NW+c]=ok}flow=new Int32Array(NW*NH)}
const ncell=(x,z)=>clamp((z-A.z0)/NC|0,0,NH-1)*NW+clamp((x-A.x0)/NC|0,0,NW-1),npos=i=>[A.x0+(i%NW+.5)*NC,A.z0+((i/NW|0)+.5)*NC];
function nearNav(x,z){let b=0,bd=1e9;for(let i=0;i<nav.length;i++)if(nav[i]){const[p,q]=npos(i),d=(p-x)**2+(q-z)**2;if(d<bd){bd=d;b=i}}return b}
const queue=new Int32Array(60000);
function runFlow(){flow.fill(-1);let q=P.pos;P.rib=null;if(P.plat){let bd=9;for(const b of RIB)if(b.id===P.plat){const d=Math.hypot(b.x-P.pos.x,b.z-P.pos.z);if(d<bd){bd=d;P.rib=b}}if(P.rib)q={x:P.rib.bx,z:P.rib.bz}}const s=nearNav(q.x,q.z);let a=0,b=0;queue[b++]=s;flow[s]=0;while(a<b){const i=queue[a++],d=flow[i]+1;for(const j of[i-1,i+1,i-NW,i+NW])if(j>=0&&j<nav.length&&nav[j]&&flow[j]<0){flow[j]=d;queue[b++]=j}}}
function flowDir(x,z,out){let i=ncell(x,z);if(flow[i]<0)i=nearNav(x,z);let best=i,b=flow[i]<0?1e9:flow[i];for(let r=-2;r<=2;r++)for(let c=-2;c<=2;c++){const j=i+r*NW+c;if(j>=0&&j<nav.length&&nav[j]&&flow[j]>=0&&flow[j]<b){b=flow[j];best=j}}const[p,q]=npos(best);out.set(p-x,0,q-z);if(out.lengthSq()>1e-9)out.normalize();return out}

/* ---------- effects ---------- */
const NP=420,pp=[];let pts,pgeo,pi=0;const tracers=[],rings=[];
function initFx(){pgeo=new T.BufferGeometry();pgeo.setAttribute('position',new T.BufferAttribute(new Float32Array(NP*3).fill(-9),3));pgeo.setAttribute('color',new T.BufferAttribute(new Float32Array(NP*3),3));pts=new T.Points(pgeo,new T.PointsMaterial({size:.0055,vertexColors:true}));pts.frustumCulled=false;scene.add(pts);for(let i=0;i<NP;i++)pp.push({v:V(0,0,0),l:0});
  for(let i=0;i<14;i++){const m=new T.Mesh(new T.CylinderGeometry(.0011,.0011,1,5),new T.MeshBasicMaterial({color:'#ffdf8f',transparent:true}));m.visible=false;scene.add(m);tracers.push({m,l:0})}
  for(let i=0;i<6;i++){const m=new T.Mesh(new T.SphereGeometry(1,18,12),new T.MeshBasicMaterial({color:'#ffb347',transparent:true,depthWrite:false}));m.visible=false;scene.add(m);rings.push({m,l:0})}}
const pc=new T.Color();
function spark(p,n,cols,sp=.35,life=.6){for(let k=0;k<n;k++){const q=pp[pi],i=pi;pi=(pi+1)%NP;pgeo.attributes.position.setXYZ(i,p.x,p.y,p.z);pc.set(cols[k%cols.length]);pgeo.attributes.color.setXYZ(i,pc.r,pc.g,pc.b);q.v.set(rnd(1,-1),rnd(1.3,-.2),rnd(1,-1)).multiplyScalar(sp*rnd(1,.3));q.l=life*rnd(1.2,.5)}pgeo.attributes.color.needsUpdate=true}
function tracer(a,b,c='#ffdf8f'){const t=tracers.reduce((x,y)=>y.l<x.l?y:x),d=a.distanceTo(b);t.m.position.copy(a).lerp(b,.5);t.m.scale.set(1,d,1);t.m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());t.m.material.color.set(c);t.l=.07;t.m.visible=true}
function flash(p,i){U.flash.value.set(p.x,p.y,p.z,i);flashL.position.copy(p);flashL.intensity=i}
let flashL;
function fx(dt){const a=pgeo.attributes.position;for(let i=0;i<NP;i++){const q=pp[i];if(q.l<=0)continue;q.l-=dt;if(q.l<=0){a.setXYZ(i,0,-9,0);continue}q.v.y-=GRAV*dt;let y=a.getY(i)+q.v.y*dt;const gy=y<1.2?Math.min(floorAt(a.getX(i),a.getZ(i),a.getY(i)),a.getY(i)+.01)+.002:0;if(y<gy){y=gy;q.v.y*=-.45;q.v.x*=.7;q.v.z*=.7}a.setXYZ(i,a.getX(i)+q.v.x*dt,y,a.getZ(i)+q.v.z*dt)}a.needsUpdate=true;
  for(const t of tracers)if(t.l>0){t.l-=dt;t.m.material.opacity=Math.max(0,t.l/.07);if(t.l<=0)t.m.visible=false}
  for(const r of rings)if(r.l>0){r.l-=dt;const k=1-r.l/.35;r.m.scale.setScalar(r.r*(.3+.7*Math.sqrt(k)));r.m.material.opacity=.75*(1-k);if(r.l<=0)r.m.visible=false}
  U.flash.value.w*=Math.exp(-dt*14);flashL.intensity=U.flash.value.w}
function boom(p,r,dmg,mine){const g=rings.reduce((x,y)=>y.l<x.l?y:x);g.l=.35;g.r=r*.8;g.m.position.copy(p);g.m.visible=true;flash(p.clone().setY(p.y+.04),2.4);spark(p,46,['#ffb347','#ff6a3d','#fff3dc','#d8322f','#7fe0c4'],.8,.9);SFX.boom(p);
  const d=p.distanceTo(P.pos);shake=Math.max(shake,clamp(1-d/1.2,0,1)*1.1);if(d<r&&!(mine&&d<.02)&&!blocked(p.clone().setY(p.y+.03),P.eye()))hurt((mine?.35:1)*dmg*(1-d/r*.6),p);
  if(mine)for(const e of[...enemies]){const q=e.mid();const k=q.distanceTo(p);if(k<r+e.r)damage(e,dmg*(1-k/(r+e.r)*.55),false,q)}}

/* ---------- player and weapons ---------- */
const WEP=[
 {n:'Dart rifle',mag:30,res:240,rate:.1,dmg:26,spread:.014,ads:.004,rec:.011,auto:1,rel:1.5,zoom:1.45,sfx:'rifle',n1:1},
 {n:'Confetti popper',mag:6,res:36,rate:.62,dmg:17,spread:.075,ads:.05,rec:.05,auto:0,rel:2,zoom:1.2,sfx:'pop',n1:9,fall:.75},
 {n:'Long shot',mag:5,res:25,rate:1.05,dmg:170,spread:.05,ads:0,rec:.07,auto:0,rel:2.3,zoom:4.2,sfx:'long',n1:1,scope:1},
 {n:'Marble cannon',mag:3,res:15,rate:.7,dmg:130,spread:.02,ads:.008,rec:.06,auto:0,rel:2.4,zoom:1.25,sfx:'cannon',n1:0,shell:1}];
// what the workshop sells
const SHOP=[{k:'hp',n:'Thicker tin',d:'+25 health',c:90,m:4},{k:'rel',n:'Quick hands',d:'Load 18% faster',c:80,m:4},{k:'dmg',n:'Sharper darts',d:'+18% damage',c:120,m:5},{k:'bomb',n:'Bigger bombs',d:'+20% blast, carry one more',c:100,m:4},{k:'spd',n:'Spring boots',d:'Faster, jump higher',c:90,m:3},{k:'nip',n:'Catnip',d:'Rosie hunts only toys for a while',c:70,m:99},{k:'plane',n:'Paper planes',d:'One airstrike',c:130,m:99},{k:'gun',n:'Marble cannon',d:'New weapon: heavy glass, big smash',c:260,m:1}];
const P={up:{},max:100,nip:1,coins:0,plat:null,pos:V(-.9,FLOOR,2.35),vel:V(0,0,0),yaw:0,pitch:0,hp:100,since:9,gnd:true,w:0,am:[],cool:0,rel:0,ads:0,adsOn:false,bombs:3,kick:0,bob:0,streak:0,planes:0,eye(){return V(this.pos.x,this.pos.y+EYE,this.pos.z)}};
const inp={x:0,y:0,fire:false,jump:false,run:false},keys={};
let lowT=3,score=0,kills=0,wave=0,toSpawn=[],spawnT=0,breakT=0,flowT=0,view={g:[]},stepT=0,planesT=[];
function forward(){return V(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch))}
function buildGuns(env){vscene=new T.Scene();vscene.environment=env;vcam=new T.PerspectiveCamera(52,1,.01,10);vscene.add(new T.HemisphereLight('#c9d4ff','#6a4a35',.45));const l=new T.DirectionalLight('#ffd9a0',1.1);l.position.set(1,2,1.2);vscene.add(l);const l2=new T.DirectionalLight('#8fb4ff',.35);l2.position.set(-2,.5,.5);vscene.add(l2);
  view.root=new T.Group();vscene.add(view.root);view.g=MD.guns().map(d=>{const m=MD.build(d,MT,{cast:false});m.visible=false;view.root.add(m);return m});
  view.fl=new T.Mesh(new T.IcosahedronGeometry(.06,0),new T.MeshBasicMaterial({color:'#ffe9a8'}));view.fl.visible=false;view.root.add(view.fl)}
const L=k=>P.up[k]||0,gunsN=()=>L('gun')?4:3;
function equip(i){if(i===P.w&&P.eq)return;P.w=i;P.rel=0;P.eq=.35;P.cool=Math.max(P.cool,.3);P.adsOn=P.adsOn&&!WEP[i].scope;$('ads').classList.toggle('on',P.adsOn);hudGun()}
function reload(){const w=WEP[P.w],a=P.am[P.w];if(P.rel||a.m>=w.mag||a.r<=0)return;P.rel=w.rel*Math.pow(.82,L('rel'));P.relT=P.rel;SFX.load();hudGun()}
function shoot(){const w=WEP[P.w],a=P.am[P.w];if(P.cool>0||P.rel>0||P.eq>.1)return;if(!a.m){SFX.empty();P.cool=.25;reload();return}
  a.m--;P.cool=w.rate;SFX[w.sfx]();const o=P.eye(),f=forward(),R=V(Math.cos(P.yaw),0,-Math.sin(P.yaw)),up=R.clone().cross(f),sp=P.ads>.7?w.ads:w.spread*(1+Math.hypot(P.vel.x,P.vel.z)*.9)*(P.gnd?1:1.7);
  const muz=o.clone().addScaledVector(f,.03).addScaledVector(R,P.ads>.7?0:.011).addScaledVector(up,-.008);let hitAny=0,killed=false;const pow=1+.18*L('dmg');
  if(w.shell){const m=MD.build(MD.marble(),MT);m.position.copy(muz);scene.add(m);bombs.push({m,v:f.clone().multiplyScalar(2.1).add(V(0,.1,0)),t:2.2,mine:true,shell:w.dmg*pow})}
  for(let k=0;k<w.n1;k++){const an=rnd(6.283),rr=Math.sqrt(Math.random())*sp,d=f.clone().addScaledVector(R,Math.cos(an)*rr).addScaledVector(up,Math.sin(an)*rr).normalize();const wall=ray(o,d);let best=wall,tgt=null,head=false;
    for(const e of enemies){for(const s of e.parts()){const c=s.p.clone().sub(o),t=c.dot(d);if(t<0||t>best+s.r)continue;const q=c.lengthSq()-t*t,rad=s.r+(TOUCH?.004:.0015);if(q<rad*rad){const tt=t-Math.sqrt(rad*rad-q);if(tt<best||(tgt===e&&s.h&&tt<best+.02)){best=Math.min(best,tt);tgt=e;head=!!s.h}}}}
    if(cat.on){for(const s of cat.spheres){const c=s.p.clone().sub(o),t=c.dot(d);if(t<0||t>best)continue;const q=c.lengthSq()-t*t;if(q<s.r*s.r){best=Math.max(.02,t-Math.sqrt(s.r*s.r-q));tgt=null;cat.hit=1}}}
    const e1=o.clone().addScaledVector(d,best);if(cat.hit){cat.hit=0;catAnnoy()}if(k%3===0)tracer(muz,e1,w.scope?'#9fe8ff':'#ffdf8f');
    if(tgt){hitAny=Math.max(hitAny,head?2:1);const fall=w.fall?clamp(1.15-best/w.fall,.15,1):1;if(damage(tgt,w.dmg*pow*fall*(head?tgt.crit:1),head,e1))killed=true}
    else if(best<5.9){const n=w.n1>1?3:7;spark(e1,n,at(e1.x+d.x*.01,e1.z+d.z*.01)>.02?['#fff3dc','#e0a32e']:['#c9a27a','#8a6b52'],.16,.4)}
    if(w.n1>1&&k<5)spark(muz,2,PALC,.5,.7)}
  if(hitAny){hm(hitAny,killed);if(!killed)SFX.hit()}
  flash(muz,.9);P.kick=1;P.pitch=clamp(P.pitch+w.rec*(P.ads>.7?.75:1),-1.4,1.4);P.yaw+=rnd(w.rec*.35,-w.rec*.35);view.fl.visible=true;view.flT=.045;if(!a.m)setTimeout(()=>state==='play'&&reload(),250);hudGun()}
const bombs=[];const bombG=()=>MD.build(MD.bomb(),MT);
function throwBomb(){if(P.bombs<1||P.nc>0)return;P.bombs--;P.nc=.6;const f=forward(),m=bombG();m.position.copy(P.eye()).addScaledVector(f,.03);scene.add(m);bombs.push({m,v:f.multiplyScalar(.95).add(V(P.vel.x,.24,P.vel.z)),t:1.5,mine:true});SFX.jump();hudGun()}
function updBombs(dt){for(let i=bombs.length-1;i>=0;i--){const b=bombs[i],p=b.m.position;b.t-=dt;b.v.y-=GRAV*dt*(b.shell?.55:1);const nx=p.x+b.v.x*dt,nz=p.z+b.v.z*dt,r=.012;let bump=0;if(hard(nx,p.y,p.z)){b.v.x*=-.5;bump=1}else p.x=nx;if(hard(p.x,p.y,nz)){b.v.z*=-.5;bump=1}else p.z=nz;p.y+=b.v.y*dt;const g=floorAt(p.x,p.z,p.y)+r;if(p.y<g){p.y=g;if(b.v.y<-.1)SFX.tick();b.v.y*=-.4;b.v.x*=b.shell?.92:.75;b.v.z*=b.shell?.92:.75}b.m.rotation.x+=b.v.z*dt*40;b.m.rotation.z-=b.v.x*dt*40;
  let go=b.t<=0||(b.shell&&bump);if(b.mine&&!go)for(const e of enemies)if(e.mid().distanceTo(p)<e.r+.018){go=true;if(b.shell)damage(e,b.shell,false,p.clone());break}if(!b.mine&&p.distanceTo(P.pos)<.05)go=true;const K=1+.2*L('bomb');if(go){scene.remove(b.m);bombs.splice(i,1);boom(p.clone(),b.shell?.2*K:b.mine?.3*K:.17,b.shell?95:b.mine?190*K:32,b.mine)}}}
function callPlanes(){if(!P.planes)return;P.planes--;$('air').hidden=!P.planes;banner('Paper planes inbound','',1.6);const f=forward().setY(0).normalize(),s=V(-f.z,0,f.x);for(let i=0;i<5;i++){const m=new T.Mesh(planeG,planeM);const c=P.pos.clone().addScaledVector(f,.75).addScaledVector(s,(i-2)*.24);m.position.copy(c).addScaledVector(f,-3-i*.18).setY(.62);m.lookAt(m.position.clone().add(f));scene.add(m);planesT.push({m,f,c,n:0,t:0})}tone(500,1.6,.12,'sawtooth',900)}
let planeG,planeM;
function updPlanes(dt){for(let i=planesT.length-1;i>=0;i--){const q=planesT[i];q.t+=dt;q.m.position.addScaledVector(q.f,1.9*dt);q.m.position.y=.62-.26*Math.sin(clamp(q.t/3,0,1)*Math.PI);const k=q.m.position.clone().sub(q.c).dot(q.f);if(q.n<3&&k>-.3+q.n*.38){q.n++;const m=bombG();m.position.copy(q.m.position);scene.add(m);bombs.push({m,v:q.f.clone().multiplyScalar(.35),t:.9,mine:true})}if(q.t>3.2){scene.remove(q.m);planesT.splice(i,1)}}}
function hurt(d,from){if(state!=='play'||P.inv>0)return;P.hp-=d*[.55,1,1.45][diff];P.since=0;SFX.hurt();shake=Math.max(shake,.3);$('hurt').style.opacity=.75;const a=Math.atan2(-(from.x-P.pos.x),-(from.z-P.pos.z));P.hitA=a;P.hitT=1.1;if(P.hp<=0)over()}
function move(dt){let mx=inp.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),mz=inp.y+(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);if(inp.lock&&state==='play')mz=1;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  const jp=inp.jump||(keys[' ']&&!P.jHeld);P.jHeld=!!keys[' '];
  if(P.zip){const z=P.zip,q=z.l;z.t+=dt*1.0/q.len;const w=q.a.clone().lerp(q.b,Math.min(1,z.t));w.y-=Math.sin(Math.min(1,z.t)*Math.PI)*.03;const d=q.b.clone().sub(q.a).setLength(1.0);P.pos.set(w.x,w.y-EYE-.038,w.z);P.vel.set(d.x*.6,0,d.z*.6);inp.jump=false;if(z.t>=1||(jp&&z.t>.08)){P.zip=null;P.gnd=false;P.vel.y=jp?.2:0}return}
  if(P.climb){const b=P.climb,k=1-Math.exp(-dt*14);P.pos.x+=(b.bx-P.pos.x)*k;P.pos.z+=(b.bz-P.pos.z)*k;P.pos.y+=mz*.46*dt;P.vel.set(0,0,0);P.bob+=Math.abs(mz)*dt*11;stepT+=Math.abs(mz)*dt;if(stepT>.28){stepT=0;SFX.step()}inp.jump=false;if(P.pos.y>=b.y-.004){P.climb=null;P.pos.set(b.lx,b.y+.002,b.lz);P.gnd=true}else if(P.pos.y<=FLOOR&&mz<0){P.pos.y=FLOOR;P.climb=null;P.gnd=true}else if(jp){P.climb=null;P.vel.set(b.nx*.3,.15,b.nz*.3);P.gnd=false}return}
  if(jp)for(const l of LINES)if(Math.hypot(P.pos.x-l.a.x,P.pos.z-l.a.z)<.085&&Math.abs(P.pos.y+.137-l.a.y)<.05){P.zip={l,t:.03};inp.jump=false;P.yaw=Math.atan2(-(l.b.x-l.a.x),-(l.b.z-l.a.z));SFX.zip();return}
  if(mz>.3||mx)for(const b of RIB)if(P.pos.y<b.y-.03&&Math.hypot(P.pos.x-b.bx,P.pos.z-b.bz)<(TOUCH||padOn?.062:.036)){const c=Math.cos(P.yaw),s=Math.sin(P.yaw);if((c*mx-s*mz)*-b.nx+(-s*mx-c*mz)*-b.nz>(TOUCH||padOn?.15:.35)){P.climb=b;return}}
  const run=(inp.run||inp.lock||keys.shift)&&mz>.5&&!P.adsOn&&!inp.fire&&!P.af,sp=(run?.56:.36)*(P.ads>.5?.55:1)*(1+.1*L('spd')),c=Math.cos(P.yaw),s=Math.sin(P.yaw),tx=(c*mx-s*mz)*sp,tz=(-s*mx-c*mz)*sp,k=1-Math.exp(-dt*(P.gnd||P.hop>0?13:3.5));P.hop=(P.hop||0)-dt;P.vel.x+=(tx-P.vel.x)*k;P.vel.z+=(tz-P.vel.z)*k;P.run=run;
  if((inp.jump||keys[' '])&&P.gnd){P.vel.y=.375+.04*L('spd');P.gnd=false;SFX.jump()}inp.jump=false;
  P.vel.y-=GRAV*dt;const step=P.gnd?.013:.004;
  // walk the edge of things: each axis on its own, checked with the body radius
  const can=(x,z)=>{for(const[a,b]of[[RAD,0],[-RAD,0],[0,RAD],[0,-RAD],[.011,.011],[-.011,.011],[.011,-.011],[-.011,-.011]])if(top(x+a,z+b,P.pos.y)>P.pos.y+step+.002)return false;return true};
  // low things in the way: hop up without a button
  const want=Math.hypot(tx,tz);if(P.gnd&&P.hop<=0&&want>.12){const ux=tx/want,uz=tz/want;if(!can(P.pos.x+ux*.012,P.pos.z+uz*.012)){let h=0;for(const q of[-.012,0,.012])for(const e of[RAD+.008,RAD+.022])h=Math.max(h,top(P.pos.x+ux*e-uz*q,P.pos.z+uz*e+ux*q,P.pos.y));const up=h-P.pos.y;if(up>.012&&up<.078){P.vel.y=Math.sqrt(2*GRAV*(up+.012));P.gnd=false;P.hop=.5;SFX.jump()}}}
  const nx=P.pos.x+P.vel.x*dt,nz=P.pos.z+P.vel.z*dt;if(can(nx,P.pos.z))P.pos.x=nx;else P.vel.x=0;if(can(P.pos.x,nz))P.pos.z=nz;else P.vel.z=0;
  if(inp.lock){P.wall=Math.hypot(P.vel.x,P.vel.z)<.08&&P.gnd?(P.wall||0)+dt:0;if(P.wall>.7)unlock()}
  P.pos.y+=P.vel.y*dt;const g=Math.max(FLOOR,ground(P.pos.x,P.pos.z,P.pos.y));if(P.pos.y<=g){if(P.pos.y<g-.0005&&P.gnd)P.pos.y+=(g-P.pos.y)*Math.min(1,dt*18);else P.pos.y=g;P.vel.y=0;P.gnd=true}else if(P.pos.y>g+.006)P.gnd=false;
  const v=Math.hypot(P.vel.x,P.vel.z);if(P.gnd&&v>.05){P.bob+=v*dt*32;stepT+=v*dt;if(stepT>.095){stepT=0;SFX.step()}}}
const opt={auto:TOUCH,turn:false};let padOn=false,lookIdle=9;
const angTo=v=>{let y=Math.atan2(-v.x,-v.z)-P.yaw;return[Math.atan2(Math.sin(y),Math.cos(y)),Math.asin(clamp(v.y/v.length(),-1,1))-P.pitch]};
// picks the toy nearest the crosshair, slows the view over it, follows it a little and fires when lined up
const RANGE=[2.7,.85,4.5,1.5];let tgtE=null,tgtA=null,dwell=0;
function assist(dt){lookIdle+=dt;P.af=false;P.slow=1;const help=TOUCH||padOn;if(!help){tgtE=null;return}
  const o=P.eye(),f=forward();let b=null,bs=9,near=null,nd=2.6;
  for(const e of enemies){const m=e.mid(),d=m.clone().sub(o),D=d.length();if(D>3.2)continue;const a=d.angleTo(f),s=a-e.r/D*.8;if((s<.24&&s<bs)||(D<nd&&opt.turn)){if(blocked(o,m))continue;if(s<.24&&s<bs){bs=s;b={e,d,D,a}}if(D<nd){nd=D;near={e,d}}}}
  if(opt.turn&&lookIdle>.35&&near&&!P.zip){const[y,p]=angTo(near.d);P.yaw+=clamp(y*5,-2.8,2.8)*dt;P.pitch+=clamp(p*5,-1.8,1.8)*dt}
  else if(opt.turn&&lookIdle>.35&&!P.climb&&!P.zip){P.yaw-=inp.x*1.7*dt;P.pitch*=Math.exp(-dt*2)}
  if(!b){tgtE=null;dwell=0;return}
  const size=b.e.r/b.D,[y,p]=angTo(b.d),busy=inp.fire||P.adsOn||P.kick>.2,moving=Math.hypot(inp.x,inp.y)>.15||lookIdle<.25;
  P.slow=b.a<size*1.3+.02?.5:b.a<size*2+.07?.72:1;
  // follow: cancel most of the drift between you and the toy
  if(tgtE===b.e&&tgtA&&moving&&b.a<size*2+.09){const wy=Math.atan2(-b.d.x,-b.d.z),wp=Math.asin(b.d.y/b.D);let dy=wy-tgtA[0];dy=Math.atan2(Math.sin(dy),Math.cos(dy));P.yaw+=clamp(dy,-.06,.06)*.6;P.pitch+=clamp(wp-tgtA[1],-.05,.05)*.6}
  const reach=busy?.17:.1;if(b.a<reach+size&&(busy||moving)){const k=1-Math.exp(-dt*(busy?5.5:2.2));P.yaw+=y*k;P.pitch+=p*k}
  tgtE=b.e;tgtA=[Math.atan2(-b.d.x,-b.d.z),Math.asin(b.d.y/b.D)];
  if(!opt.auto)return;const w=WEP[P.w];let lined=b.a<Math.max(size*1.05,.02)&&b.D<RANGE[P.w]&&(!w.scope||P.ads>.8);
  if(lined&&cat.on)for(const q of cat.spheres){const c=q.p.clone().sub(o),t=c.dot(f);if(t>0&&t<b.D+.05&&c.lengthSq()-t*t<(q.r+.02)**2)lined=false}
  dwell=lined?dwell+dt:0;if(dwell>.07){P.af=true;P.seen=0;if(!inp.fire)shoot()}}
function player(dt){const w=WEP[P.w];P.cool-=dt;P.nc=(P.nc||0)-dt;P.eq=Math.max(0,(P.eq||0)-dt);P.inv=(P.inv||0)-dt;P.since+=dt;if(P.since>4&&P.hp<P.max)P.hp=Math.min(P.max,P.hp+32*dt);
  P.seen=(P.seen||0)+dt;if(inp.fire)P.seen=0;if((TOUCH||padOn)&&!P.rel&&P.seen>1.6&&P.am[P.w].m<=w.mag*.6)reload();
  if(P.rel>0){P.rel-=dt;if(P.rel<=0){P.rel=0;const a=P.am[P.w],n=Math.min(w.mag-a.m,a.r);a.m+=n;a.r-=n;hudGun()}}
  P.ads+=((P.adsOn&&!P.rel?1:0)-P.ads)*(1-Math.exp(-dt*14));P.kick*=Math.exp(-dt*13);
  if(inp.fire){if(w.auto||!inp.held){inp.held=true;shoot()}}else inp.held=false;
  assist(dt);
  move(dt);const px=P.pos.x,pz=P.pos.z;P.plat=P.pos.y<.3?null:px<-2.3&&pz>1.05?'dresser':pz<-.32?'cabinet':px<-1.05&&pz>2.6?'chair':pz>1.95?'recliner':null;
  let hint='';if(!P.climb&&!P.zip){for(const l of LINES)if(Math.hypot(px-l.a.x,pz-l.a.z)<.085&&Math.abs(P.pos.y+.137-l.a.y)<.05)hint=TOUCH&&!padOn?'Tap Ride to take the lights':'Jump to ride the lights';for(const b of RIB)if(P.pos.y<b.y-.05&&Math.hypot(px-b.bx,pz-b.bz)<.11)hint='Walk into the ribbon to climb'}if(hint!==P.hint){P.hint=hint;$('hint').textContent=hint;const j=$('jump'),z=hint.includes('lights');j.textContent=z?'Ride':'Jump';j.classList.toggle('on',z)}
  for(let i=drops.length-1;i>=0;i--){const q=drops[i];q.t-=dt;q.m.rotation.y+=dt*2;q.m.position.y=q.y+.022+Math.sin(time*3+i)*.004;const d=Math.hypot(q.m.position.x-P.pos.x,q.m.position.z-P.pos.z);if(d<.055&&Math.abs(q.y-P.pos.y)<.08){SFX.get();if(q.k==='ammo'){P.am.forEach((a,j)=>a.r=Math.min(WEP[j].res,a.r+WEP[j].mag*2));P.bombs=Math.min(5+L('bomb'),P.bombs+1);pop('Ammo and a bomb')}else{P.hp=P.max;pop('Gumdrop: full health')}hudGun();q.t=0}if(q.t<=0){scene.remove(q.m);drops.splice(i,1)}}}
const drops=[];
function drop(p,k){const m=MD.build(k==='ammo'?MD.battery():MD.gumdrop(['#3fb56c','#d8432f','#e0a020'][Math.random()*3|0]),MT);const y=floorAt(p.x,p.z,p.y+.03);m.position.set(p.x,y+.022,p.z);scene.add(m);const h=shadow(.016);h.position.y=-.02;m.add(h);drops.push({m,k,t:25,y})}
// a clear spot close to the player, on the same level
function nearBy(r){for(let i=0;i<30;i++){const a=rnd(6.28),x=P.pos.x+Math.cos(a)*rnd(r,r*.3),z=P.pos.z+Math.sin(a)*rnd(r,r*.3),y=floorAt(x,z,P.pos.y+.03);if(Math.abs(y-P.pos.y)<.025&&at(x+.03,z)<y+.03&&at(x-.03,z)<y+.03)return V(x,y,z)}if(P.plat)return P.pos.clone();const[x,z]=npos(nearNav(P.pos.x+r*.7,P.pos.z));return V(x,FLOOR,z)}

/* ---------- the toys ---------- */
const enemies=[],shots=[];const PRE={};
function kits(){KIT.tin=MD.soldier('#b3202a','#c8282a','#c8282a');KIT.vet=MD.soldier('#1f5f48','#e8dcc0','#f1ebdd');KIT.ball=MD.bauble();const w=MD.whirl();KIT.fly=w.body;KIT.rot=w.rot;KIT.boss=MD.captain();KIT.chute=MD.chute();
  const pre=(k,it)=>PRE[k]=MD.build(it,MT,{recv:true});for(const t of['tin','vet','boss'])for(const p in KIT[t])pre(t+p,KIT[t][p]);for(const k of['ball','fly','rot','chute'])pre(k,KIT[k])}
class Toy{constructor(k,x,z){this.k=k;this.pos=V(x,FLOOR,z);this.g=new T.Group();this.yaw=0;this.t=rnd(9);this.fire=rnd(1.5,.6);this.los=false;this.losT=rnd(.3);this.str=Math.random()<.5?-1:1;this.crit=2;this.vel=V(0,0,0);this.burst=0;const m=(g,p)=>{const o=PRE[g].clone();if(p)o.position.set(...p);this.g.add(o);return o};this.lv=null;const lv=1+wave*.05;
  if(k==='tin'||k==='vet'){m(k+'body');this.arm=m(k+'arm',[.0185,.0525,0]);this.arm2=m(k+'arm2',[-.0185,.0525,0]);this.l=[m(k+'leg',[-.0072,.0292,0]),m(k+'leg',[.0072,.0292,0])];this.key=m(k+'key',[0,.045,.0115]);this.hp=(k==='vet'?125:70)*lv;this.sp=k==='vet'?.2:.16;this.range=k==='vet'?1.9:1.45;this.r=.025;this.pts=100+(k==='vet')*60;this.sh=.034}
  else if(k==='ball'){this.b=m('ball',[0,.018,0]);this.hp=38*lv;this.sp=.33+wave*.006;this.r=.02;this.pts=80;this.sh=.026}
  else if(k==='fly'){m('fly');this.rot=m('rot');this.hp=48*lv;this.sp=.24;this.range=1.5;this.r=.026;this.pts=130;this.sh=.035;this.alt=rnd(.24,.15)}
  else{m('bossbody');this.arms=[m('bossarm',[-.068,.168,0]),m('bossarm',[.068,.168,0])];this.wh=[[-.05,.034,-.03],[.05,.034,-.03],[-.05,.034,.035],[.05,.034,.035]].map(p=>m('bosswheel',p));this.key=m('bosskey',[0,.14,.035]);this.key.scale.setScalar(3.4);this.max=this.hp=(1500+wave*160)*[.7,1,1.25][diff];this.sp=.085;this.range=2.4;this.r=.075;this.pts=1500;this.sh=.11;this.crit=1.8;this.lob=3}
  this.shd=shadow(this.sh);scene.add(this.g,this.shd)}
 mid(){return this.pos.clone().setY(this.pos.y+(this.k==='boss'?.15:this.k==='ball'?.018:this.k==='fly'?0:.045))}
 parts(){const p=this.pos,o=(y,r,h)=>({p:V(p.x,p.y+y,p.z),r,h});switch(this.k){case'ball':return[o(.018,.02)];case'fly':return[o(0,.024)];case'boss':return[o(.06,.055),o(.135,.06),o(.225,.042,1),o(.28,.038,1)];default:return[o(.018,.015),o(.043,.02),o(.0705,.0155,1),o(.09,.0145,1)]}}
 update(dt){this.t+=dt;const eye=P.eye(),d=V(P.pos.x-this.pos.x,0,P.pos.z-this.pos.z),D=d.length();d.normalize();const m=this.mid();this.losT-=dt;if(this.losT<=0){this.losT=.22;this.los=D<this.range*1.25&&!blocked(m,eye)}
  if(this.chute){this.pos.y-=.2*dt;this.pos.x+=Math.sin(this.t*2)*.02*dt;const g=floorAt(this.pos.x,this.pos.z,this.pos.y+.02);this.chute.rotation.z=Math.sin(this.t*2)*.12;if(this.pos.y<=g){this.pos.y=g;this.g.remove(this.chute);this.chute=null;this.lv=g>.3?platAt(this.pos):null}}
  else if(this.fall!==undefined){this.fall-=GRAV*dt;this.pos.y+=this.fall*dt;if(this.pos.y<=FLOOR){this.pos.y=FLOOR;this.fall=undefined;this.lv=null}}
  else if(this.climb){const b=this.climb;this.pos.x+=(b.bx-this.pos.x)*dt*8;this.pos.z+=(b.bz-this.pos.z)*dt*8;this.pos.y+=.2*dt;if(this.pos.y>=b.y){this.pos.set(b.lx,b.y,b.lz);this.lv=b.id;this.climb=null}}
  const mv=V(0,0,0);let face=d;
  const busy=this.chute||this.climb||this.fall!==undefined;
  if(busy){if(this.climb)face=V(-this.climb.nx,0,-this.climb.nz)}
  else if(this.k==='fly'){const want=.55;if(D>want+.12)mv.copy(d);else if(D<want-.12)mv.copy(d).negate();mv.addScaledVector(V(-d.z,0,d.x),this.str*.7);if(Math.random()<dt*.35)this.str*=-1;this.pos.x+=mv.x*this.sp*dt;this.pos.z+=mv.z*this.sp*dt;this.pos.x=clamp(this.pos.x,-2.75,.75);this.pos.z=clamp(this.pos.z,-.7,3.5);const g=Math.max(Math.min(1.35,Math.max(at(this.pos.x,this.pos.z),FLOOR)),P.pos.y-.02);this.pos.y+=(g+this.alt+Math.sin(this.t*2.2)*.02-this.pos.y)*Math.min(1,dt*3);this.rot.rotation.y+=dt*30}
  else{const hold=this.los&&D<(this.k==='boss'?.85:this.range*.8);if(!this.lv&&P.rib&&this.k!=='boss'&&Math.hypot(this.pos.x-P.rib.bx,this.pos.z-P.rib.bz)<.075){this.climb=P.rib;return this.pose(d)}
    if(this.lv&&P.plat!==this.lv){let b=null,q=9;for(const z of RIB)if(z.id===this.lv){const w=Math.hypot(z.lx-this.pos.x,z.lz-this.pos.z);if(w<q){q=w;b=z}}if(b&&q<.05){this.pos.x=b.bx;this.pos.z=b.bz;this.fall=.05;return this.pose(d)}if(b)mv.set(b.lx-this.pos.x,0,b.lz-this.pos.z).normalize();this.stuckT=(this.stuckT||0)+dt;if(this.stuckT>7&&b){this.stuckT=0;this.pos.x=b.lx;this.pos.z=b.lz}}
    else if(this.lv){if(!hold||this.k==='ball')mv.copy(d);else mv.set(-d.z*this.str,0,d.x*this.str).multiplyScalar(.5)}
    else if(this.k==='ball'||!hold)flowDir(this.pos.x,this.pos.z,mv);else if(this.k!=='boss'){mv.set(-d.z*this.str,0,d.x*this.str).multiplyScalar(this.burst?.25:.65);if(D<.35)mv.addScaledVector(d,-.6);if(Math.random()<dt*.5)this.str*=-1}if(this.k==='ball'&&this.los&&D<.6)mv.copy(d);if(!this.los)face=mv.lengthSq()>.01?mv:d;
    for(const o of enemies)if(o!==this&&o.k!=='fly'){const ex=this.pos.x-o.pos.x,ez=this.pos.z-o.pos.z,q=Math.hypot(ex,ez),w=this.r+o.r+.014;if(q<w&&q>1e-5){mv.x+=ex/q*(1-q/w)*2;mv.z+=ez/q*(1-q/w)*2}}
    this.vel.lerp(mv.multiplyScalar(this.sp),Math.min(1,dt*7));const y0=this.pos.y,ok=this.lv?(x,z)=>{for(const[a,b]of[[0,0],[.013,0],[-.013,0],[0,.013],[0,-.013]])if(Math.abs(floorAt(x+a,z+b,y0+.03)-y0)>.02)return false;return true}:(x,z)=>at(x,z)<.02&&(this.k==='boss'||(at(x+.012,z)<.02&&at(x-.012,z)<.02&&at(x,z+.012)<.02&&at(x,z-.012)<.02)),nx=this.pos.x+this.vel.x*dt,nz=this.pos.z+this.vel.z*dt,stuck=!ok(this.pos.x,this.pos.z);let bl=0;if(stuck||ok(nx,this.pos.z))this.pos.x=nx;else bl=1;if(stuck||ok(this.pos.x,nz))this.pos.z=nz;else bl=1;if(bl&&hold)this.str*=-1;this.pos.x=clamp(this.pos.x,-2.8,.86);this.pos.z=clamp(this.pos.z,-.8,3.61);this.pos.y=this.lv?floorAt(this.pos.x,this.pos.z,this.pos.y+.03):FLOOR}
  this.pose(face,dt,eye,D,d,m)}
 pose(face,dt=0,eye=P.eye(),D=1,d=face,m=this.mid()){
  const ty=Math.atan2(-face.x,-face.z);let dy=ty-this.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));this.yaw+=dy*Math.min(1,dt*(this.k==='boss'?2.5:8));
  const v=this.vel.length();if(this.l){const s=Math.sin(this.t*17)*Math.min(1,v*8)*.75;this.l[0].rotation.x=s;this.l[1].rotation.x=-s;this.g.rotation.z=Math.sin(this.t*8.5)*Math.min(1,v*8)*.07;this.key.rotation.z+=dt*5;this.arm.rotation.x=this.climb?1.2:this.los?Math.atan2(eye.y-.058-this.pos.y,D):-.7;this.arm2.rotation.x=this.climb?1.6+Math.sin(this.t*9)*.5:-this.l[0].rotation.x*.8}
  if(this.b){this.b.rotation.x-=v*dt/.018;if(this.los&&D<.5&&(this.t%.24)<dt)SFX.tick();if(D<.062&&Math.abs(this.pos.y-P.pos.y)<.08){this.die(true);boom(this.mid(),.16,38,false);return}}
  if(this.wh){for(const w of this.wh)w.rotation.x-=v*dt/.034;this.key.rotation.z+=dt*4;for(const a of this.arms)a.rotation.x+=((this.los?-.05:.25)-a.rotation.x)*dt*4;$('boss').style.setProperty('--p',this.hp/this.max*100+'%');$('boss').lastChild.style.setProperty('--p',Math.max(0,this.hp/this.max*100)+'%');this.lob-=dt;if(this.lob<0&&D<2.6){this.lob=rnd(4.5,3);for(let i=0;i<3;i++){const b=bombG(),t=.95;b.position.copy(m).setY(.3);scene.add(b);const tx=P.pos.x+P.vel.x*.5+rnd(.16,-.16)*i,tz=P.pos.z+P.vel.z*.5+rnd(.16,-.16)*i;bombs.push({m:b,v:V((tx-m.x)/t,.17,(tz-m.z)/t),t:1.5+i*.15,mine:false})}SFX.jump()}}
  if(this.range&&this.los&&D<this.range){this.fire-=dt;if(this.fire<=0){if(!this.burst)this.burst=this.k==='boss'?7:this.k==='vet'?4:this.k==='fly'?2:3;this.burst--;this.shoot(m,eye,D);this.fire=this.burst?(this.k==='boss'?.11:.17):rnd(2.3,1.2)*[1.4,1,.72][diff]}}
  if(this.hitT>0){this.hitT-=dt;this.g.scale.setScalar(1+this.hitT*.9)}
  this.g.position.copy(this.pos);this.g.rotation.y=this.yaw;const g=floorAt(this.pos.x,this.pos.z,this.pos.y+.03);this.shd.position.set(this.pos.x,g+.0016,this.pos.z)}
 shoot(m,eye,D){const s=V(-Math.sin(this.yaw),0,-Math.cos(this.yaw)),o=m.clone().addScaledVector(s,this.r+.02);if(this.k==='boss'){const q=this.burst%2?-1:1;o.x+=Math.cos(this.yaw)*.066*q;o.z-=Math.sin(this.yaw)*.066*q;o.y=.1+FLOOR;this.arms[q>0?1:0].rotation.x-=.12}const spd=1.05+diff*.2,t=D/spd,e=.055*[1.5,1,.6][diff]*(D+.25),aim=eye.clone().add(V(P.vel.x*t*.55+rnd(e,-e),rnd(e*.6,-e*.8)-.008,P.vel.z*t*.55+rnd(e,-e)));let b=shots.find(q=>!q.on);if(!b){b={m:new T.Mesh(new T.CylinderGeometry(.0024,.0024,.022,8),new T.MeshBasicMaterial({color:'#ff7a4d'}))};scene.add(b.m);shots.push(b)}b.on=true;b.v=aim.sub(o).normalize().multiplyScalar(spd);b.m.position.copy(o);b.m.quaternion.setFromUnitVectors(V(0,1,0),b.v.clone().normalize());b.m.visible=true;b.l=3;b.d=this.k==='boss'?9:this.k==='vet'?11:9;SFX.tin(o);spark(o,2,['#ffdf8f'],.1,.15)}
 die(silent){const i=enemies.indexOf(this);if(i<0)return;enemies.splice(i,1);scene.remove(this.g,this.shd);const p=this.mid();spark(p,this.k==='boss'?130:26,this.k==='ball'?['#7a3aa0','#ffc24b','#c79be0']:['#d9b34a','#c9302c','#9aa3b0','#fff3dc','#2b3f73'],this.k==='boss'?.9:.45,1.1);if(!silent)SFX.clank(p);if(this.k==='boss'){boom(p,.05,0,false);$('boss').hidden=true}}}
function damage(e,d,head,p){if(!enemies.includes(e))return false;e.hp-=d;e.hitT=.09;spark(p,4,['#fff3dc','#d9b34a'],.2,.3);if(e.hp>0)return false;e.die();kills++;P.streak++;const pts=Math.round((e.pts+(head?50:0))*[.7,1,1.5][diff]);score+=pts;P.coins+=Math.round(pts/6);pop((head?'Headshot +':'+')+pts);SFX.kill();if(e.k==='ball')boom(e.mid(),.12,55,true);if(P.streak%10===0){P.planes++;$('air').hidden=false;banner('Paper planes ready',TOUCH?'Tap the gold button':'Press F',2)}
  if(e.k==='boss'){drop(e.pos,'hp');drop(e.pos.clone().add(V(.08,0,0)),'ammo')}else if(Math.random()<.2)drop(e.pos,Math.random()<.62?'ammo':'hp');hud();return true}
function updShots(dt){for(const b of shots)if(b.on){const p=b.m.position;b.l-=dt;p.addScaledVector(b.v,dt);const e=P.eye(),dy=p.y-P.pos.y;if(Math.hypot(p.x-e.x,p.z-e.z)<.017&&dy>0&&dy<.068){b.on=false;hurt(b.d,p.clone().addScaledVector(b.v,-.3))}else if(b.l<0||p.y<FLOOR||hard(p.x,p.y,p.z)){b.on=false;spark(p,3,['#ff7a4d','#fff3dc'],.12,.25)}if(!b.on)b.m.visible=false}}
const platAt=p=>p.x<-2.3&&p.z>1.05?'dresser':p.z<-.32?'cabinet':p.x<-1.05&&p.z>2.6?'chair':'recliner';
const GATES=[[-2.4,3.42],[-2.72,-.3],[-1.95,-.68],[.7,.1],[.35,-.62],[.74,1.65],[-2.3,1.0],[.72,3.45],[-1.1,3.45],[-.3,-.6]];
function spawn(k){const s=GATES.map(([x,z])=>({x,z,d:Math.hypot(x-P.pos.x,z-P.pos.z)})).filter(g=>g.d>1.1);const q=s.length?s[Math.random()*s.length|0]:{x:-2.4,z:3.4},[x,z]=npos(nearNav(q.x+rnd(.12,-.12),q.z+rnd(.12,-.12))),e=new Toy(k,x,z);if(k==='fly')e.pos.y=Math.max(.3,P.pos.y+.1);
  if(P.plat&&(k==='tin'||k==='vet')&&Math.random()<.55){const q=nearBy(.42);e.pos.set(q.x,q.y+.42,q.z);e.chute=PRE.chute.clone();e.chute.position.y=.165;e.g.add(e.chute)}enemies.push(e);spark(e.mid(),12,['#fff3dc','#c9a27a'],.2,.5);if(k==='boss'){$('boss').hidden=false}return e}
function nextWave(){wave++;const n=3+Math.round(wave*1.9),l=[];for(let i=0;i<n;i++){const r=Math.random();l.push(wave>=2&&r<.2?'ball':wave>=3&&r<.38?'fly':wave>=4&&r<.38+Math.min(.4,wave*.05)?'vet':'tin')}if(wave%5===0)l.unshift('boss');cat.due=wave>=2&&wave%2===0?rnd(14,7):0;toSpawn=l;spawnT=1.6;SFX.wave();banner('Wave '+wave,wave%5===0?'Captain Cracker is coming. Aim for his face.':wave===2?'New: rolling baubles. Shoot them before they reach you.':wave===3?'New: whirligigs. Look up.':wave===1?'They come from the doors. Red ribbons climb the furniture.':'',2.8);hud()}

/* ---------- Rosie ---------- */
const cat={on:false,spheres:[],nipT:0,mad:0};let ringM;
const WAY=[[[-2.38,4.35],[-2.3,3.62],[-1.95,2.95],[-1.72,2.1],[-1.15,1.5],[-.45,2.2],[.35,1.35],[-.2,.75],[-1.2,1.15],[-1.95,1.45],[-1.9,.35],[-1.0,.2],[-.2,.35],[.4,.2],[1.25,-.1],[1.9,-.3]],[[1.9,-.3],[1.2,-.05],[.35,.15],[-.55,.35],[-1.5,.15],[-2.05,.75],[-1.6,1.45],[-.8,1.75],[.1,1.45],[.4,.75],[-.6,1.0],[-1.55,1.9],[-1.95,2.75],[-2.3,3.6],[-2.4,4.35]]];
function catIn(){if(cat.on)return;cat.on=true;cat.w=WAY[Math.random()*2|0].slice();cat.i=1;cat.p=V(cat.w[0][0],FLOOR,cat.w[0][1]);cat.yaw=Math.atan2(-(cat.w[1][0]-cat.p.x),-(cat.w[1][1]-cat.p.z));cat.ph=0;cat.v=0;cat.sw=0;cat.st=0;cat.next=3;cat.hy=0;cat.hx=0;cat.mode='walk';cat.t=0;cat.m.root.visible=true;SFX.meow();banner('Rosie is awake!',cat.nipT>0?'Catnip: she only wants the toys.':'Keep clear of her paws. She swats anything that moves.',3)}
function catOut(){cat.on=false;if(cat.m)cat.m.root.visible=false;cat.spheres.length=0;if(ringM)ringM.visible=false}
function catAnnoy(){if(cat.nipT>0||cat.mad>0)return;cat.mad=5;cat.next=Math.min(cat.next,.3);SFX.hiss();pop('You annoyed Rosie!')}
function catTarget(){let b=null,bs=1e9;const f=V(-Math.sin(cat.yaw),0,-Math.cos(cat.yaw)),see=(p,w,o)=>{const x=p.x-cat.p.x,z=p.z-cat.p.z,d=Math.hypot(x,z);if(d>.72||d<.2||p.y>.35)return;const a=(x*f.x+z*f.z)/d;if(a<.35)return;const s=d*w;if(s<bs){bs=s;b=o}};for(const e of enemies)see(e.pos,cat.mad>0?3:1,{e,p:e.pos});if(cat.nipT<=0)see(P.pos,cat.mad>0?.2:Math.hypot(P.vel.x,P.vel.z)>.2?.8:1.6,{p:P.pos});return b}
function updCat(dt){cat.nipT-=dt;cat.mad-=dt;if(!cat.on){if(cat.due>0&&(cat.due-=dt)<=0)catIn();return}
  cat.t+=dt;cat.next-=dt;const M=cat.m,near=clamp(1-cat.p.distanceTo(P.pos)/1.4,0,1);let hy=Math.sin(cat.t*.7)*.25,hp=.05,cr=0;
  if(cat.mode==='walk'){const w=cat.w[cat.i],dx=w[0]-cat.p.x,dz=w[1]-cat.p.z,D=Math.hypot(dx,dz);let dy=Math.atan2(-dx,-dz)-cat.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));cat.yaw+=clamp(dy,-1.5*dt,1.5*dt);const go=Math.abs(dy)>1.1?.35:1;cat.v+=(go-cat.v)*Math.min(1,dt*3);const sp=.36*cat.v;cat.p.x-=Math.sin(cat.yaw)*sp*dt;cat.p.z-=Math.cos(cat.yaw)*sp*dt;const a=cat.ph;cat.ph+=sp*dt*17;hy=clamp(dy,-.7,.7);if(Math.floor(a/Math.PI*2)!==Math.floor(cat.ph/Math.PI*2)&&near>0){SFX.paw(near);shake=Math.max(shake,near*near*.28)}
    if(D<.16){cat.i++;if(cat.i>=cat.w.length)return catOut()}
    // hop over the gift walls
    const hz=cat.p.x>.62?1-Math.abs(cat.p.x-.88)/.3:cat.p.z>3.3?1-Math.abs(cat.p.z-3.62)/.32:0;cat.p.y=FLOOR+Math.max(0,hz)*(2-Math.max(0,hz))*.17;
    if(cat.next<=0&&hz<=0){const q=catTarget();if(q){cat.mode='stalk';cat.st=0;cat.tg=q;if(!q.e)SFX.mrrp()}else cat.next=.5}
    for(const[i,q]of M.paws().entries()){if(q.y>cat.p.y+.028)continue;for(const e of[...enemies])if(e.pos.y<.1&&Math.hypot(e.pos.x-q.x,e.pos.z-q.z)<e.r+.03)damage(e,400,false,e.mid());if((cat.stomp||0)<cat.t&&P.pos.y<.1&&Math.hypot(P.pos.x-q.x,P.pos.z-q.z)<.045){cat.stomp=cat.t+1.2;hurt(26,q);const l=Math.hypot(P.pos.x-q.x,P.pos.z-q.z)||1;P.vel.x+=(P.pos.x-q.x)/l*.8;P.vel.z+=(P.pos.z-q.z)/l*.8;P.vel.y=.2;P.gnd=false}}}
  else{cat.v*=Math.exp(-dt*7);cat.st+=dt;const alive=!cat.tg.e||enemies.includes(cat.tg.e);if(cat.st<.75&&alive)cat.spot=V(cat.tg.p.x,FLOOR+.004,cat.tg.p.z);const q=cat.spot||cat.p;let dy=Math.atan2(-(q.x-cat.p.x),-(q.z-cat.p.z))-cat.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));cat.yaw+=clamp(dy,-1.3*dt,1.3*dt);hy=clamp(dy,-.8,.8);hp=-.35;cr=Math.min(1,cat.st*2.5);const D=Math.hypot(q.x-cat.p.x,q.z-cat.p.z);if(cat.mode==='stalk'){ringM.visible=true;ringM.position.set(q.x,FLOOR+.003,q.z);ringM.material.opacity=.35+.35*Math.sin(cat.st*22);if(D>.4){cat.p.x+=(q.x-cat.p.x)/D*.3*dt;cat.p.z+=(q.z-cat.p.z)/D*.3*dt;cat.ph+=dt*6;cat.v=.5}if(cat.st>1.05){cat.mode='swat';cat.sw=.001}}
    else{cat.sw+=dt/.42;if(D>.27){cat.p.x+=(q.x-cat.p.x)/D*.7*dt;cat.p.z+=(q.z-cat.p.z)/D*.7*dt}if(cat.sw>.6&&!cat.done){cat.done=true;SFX.paw(1);shake=Math.max(shake,near*.9);spark(q.clone().setY(.02),18,['#c9a27a','#8a6b52','#fff3dc'],.5,.6);for(const e of[...enemies])if(e.pos.y<.3&&Math.hypot(e.pos.x-q.x,e.pos.z-q.z)<.12+e.r)damage(e,320,false,e.mid());if(cat.nipT<=0&&P.pos.y<.12&&Math.hypot(P.pos.x-q.x,P.pos.z-q.z)<.1){hurt(42,cat.p);const l=Math.hypot(P.pos.x-cat.p.x,P.pos.z-cat.p.z)||1;P.vel.set((P.pos.x-cat.p.x)/l*1.5,.32,(P.pos.z-cat.p.z)/l*1.5);P.gnd=false}}if(cat.sw>=1){cat.sw=0;cat.done=false;cat.mode='walk';cat.next=cat.nipT>0?.9:cat.mad>0?1.2:rnd(4.5,2.6);ringM.visible=false}}}
  cat.hy+=(hy-cat.hy)*Math.min(1,dt*6);cat.hx+=(hp-cat.hx)*Math.min(1,dt*5);cat.cr=(cat.cr||0)+(cr-(cat.cr||0))*Math.min(1,dt*6);M.root.position.copy(cat.p);M.root.rotation.y=cat.yaw;M.pose(cat.ph,cat.v,cat.hy,cat.hx,cat.sw,cat.mode==='walk'?.25:1,cat.t,cat.cr);M.root.updateMatrixWorld(true);const h=M.head();cat.spheres=[{p:h,r:.068},...M.body().map(p=>({p,r:.092}))];const far=h.distanceTo(P.pos);M.setShells(Q<1?6:far<.9?12:far<2?6:4)}
function catnip(){if(P.nip<1)return;P.nip--;cat.nipT=18;cat.mad=0;cat.next=.2;hudNip();SFX.purr();if(!cat.on)catIn();else banner('Catnip!','Rosie only wants the toys now.',2)}
const hudNip=()=>{$('nip').hidden=P.nip<1;$('nip').textContent='Catnip '+P.nip};

/* ---------- workshop ---------- */
const cost=u=>Math.round(u.c*(u.m>20?1:1+.55*L(u.k))/5)*5;
function openShop(){state='shop';unlock();inp.fire=false;inp.x=inp.y=0;document.exitPointerLock?.();$('shop').hidden=false;$('pads').hidden=true;drawShop()}
function drawShop(){$('coins').textContent=P.coins.toLocaleString();$('next').textContent='Start wave '+(wave+1);const g=$('goods');g.replaceChildren(...SHOP.map(u=>{const l=L(u.k),full=l>=u.m,c=cost(u),b=document.createElement('button'),a=(t,x)=>{const e=document.createElement(t);e.textContent=x;b.append(e)};b.id='buy-'+u.k;a('strong',u.n);a('span',u.d);a('em',full?'Done':c+(u.m<20&&l?'  (level '+l+')':''));b.disabled=full||P.coins<c;b.onclick=()=>buy(u);return b}))}
function buy(u){const c=cost(u);if(P.coins<c||L(u.k)>=u.m)return;P.coins-=c;P.up[u.k]=L(u.k)+1;SFX.get();if(u.k==='hp'){P.max+=25;P.hp=P.max}if(u.k==='bomb')P.bombs=Math.min(5+L('bomb'),P.bombs+2);if(u.k==='nip')P.nip++;if(u.k==='plane'){P.planes++;$('air').hidden=false}if(u.k==='gun'){P.am[3]={m:3,r:15};P.w=0;equip(3)}hudGun();hudNip();drawShop()}
function closeShop(){if(state!=='shop')return;$('shop').hidden=true;$('pads').hidden=!TOUCH;state='play';breakT=0;audio();nextWave();cv.focus({preventScroll:true})}

/* ---------- screen ---------- */
const hudGun=()=>{const w=WEP[P.w],a=P.am[P.w];$('gn').textContent=w.n;$('am').textContent=P.rel?'Loading':a.m+' / '+a.r;$('nade').textContent='Bomb '+P.bombs},hud=()=>{$('wv').textContent='Wave '+wave;$('sc').textContent=score.toLocaleString()+' points'};
let banT,popT;function banner(a,b='',s=2){const e=$('ban');e.textContent=a;if(b){const m=document.createElement('small');m.textContent=b;e.append(m)}e.style.opacity=1;clearTimeout(banT);banT=setTimeout(()=>e.style.opacity=0,s*1000)}
function pop(t){$('pop').textContent=t;clearTimeout(popT);popT=setTimeout(()=>$('pop').textContent='',900)}
let hmT=0;function hm(k,dead){hmT=.16;$('x').lastElementChild.style.setProperty('--hm',dead?'#ff4b3e':k>1?'#ffc24b':'#ffffff')}
const rc=$('radar').getContext('2d');let mapC;
function drawMap(){mapC=document.createElement('canvas');mapC.width=A.w;mapC.height=A.h;const x=mapC.getContext('2d'),d=x.createImageData(A.w,A.h);for(let i=0;i<H.length;i++){const v=H[i]>.02;const t=clamp(H[i]/1.1,0,1);d.data.set(v?(H[i]>8?[20,26,44,255]:[150+105*t,130+110*t,110+100*t,H[i]>.1?235:120]):[60,80,120,70],i*4)}x.putImageData(d,0,0)}
function radar(){const S=224,k=S/2/1.35;rc.clearRect(0,0,S,S);rc.save();rc.translate(S/2,S/2);rc.rotate(P.yaw);rc.scale(k,k);rc.translate(-P.pos.x,-P.pos.z);rc.imageSmoothingEnabled=false;rc.drawImage(mapC,A.x0,A.z0,A.w*A.cell,A.h*A.cell);rc.restore();const put=(p,c,r)=>{let x=p.x-P.pos.x,z=p.z-P.pos.z,cs=Math.cos(P.yaw),s=Math.sin(P.yaw),a=(x*cs-z*s)*k,b=(x*s+z*cs)*k,l=Math.hypot(a,b);if(l>S/2-14){a*=(S/2-14)/l;b*=(S/2-14)/l}rc.fillStyle=c;rc.beginPath();rc.arc(S/2+a,S/2+b,r,0,7);rc.fill()};for(const q of drops)put(q.m.position,'#7fe0c4',6);rc.lineWidth=5;for(const b of RIB)put({x:b.bx,z:b.bz},'#ff9ab0',5);if(cat.on)put(cat.p,'#e08a3c',17);for(const e of enemies)put(e.pos,'#ff4b3e',e.k==='boss'?13:8);rc.fillStyle='#ffc24b';rc.beginPath();rc.moveTo(S/2,S/2-13);rc.lineTo(S/2+9,S/2+9);rc.lineTo(S/2-9,S/2+9);rc.fill()}
function screen(dt){$('hp').firstChild.style.width=Math.max(0,P.hp/P.max*100)+'%';$('hp').firstChild.style.background=P.hp<35?'#ff4b3e':'';const h=$('hurt');h.style.opacity=Math.max(P.hp<35?.45:0,h.style.opacity-dt*1.4);hmT-=dt;$('x').lastElementChild.style.opacity=hmT>0?1:0;P.hitT=(P.hitT||0)-dt;const D=$('dir');D.style.opacity=clamp(P.hitT,0,1);if(P.hitT>0)D.style.transform=`rotate(${P.yaw-P.hitA}rad)`;
  const w=WEP[P.w],sc=w.scope&&P.ads>.8,g=8+(P.ads>.7?2:w.spread*330*(1+Math.hypot(P.vel.x,P.vel.z)))+P.kick*7,i=$('x').children;$('scope').hidden=!sc;i[0].style.left=-g-9+'px';i[1].style.left=g+'px';i[2].style.top=-g-9+'px';i[3].style.top=g+'px';radar()}
function drawView(dt){const w=WEP[P.w],a=P.ads;view.g.forEach((m,i)=>m.visible=i===P.w&&!(w.scope&&a>.8));const r=view.root,b=P.gnd?Math.min(1,Math.hypot(P.vel.x,P.vel.z)*3)*(1-a*.85):0,por=vcam.aspect<1;const X=por?.15:.3,rl=P.rel?Math.sin(clamp(1-P.rel/(P.relT||w.rel),0,1)*Math.PI):0;
  r.position.set(X*(1-a)+Math.cos(P.bob)*.012*b,-.235*(1-a)-(w.scope?.1:.098)*a+Math.abs(Math.sin(P.bob))*.012*b-rl*.16-(P.eq||0)*.7,-.58+P.kick*.07+a*.1);r.rotation.set(P.kick*.09+rl*.55-(P.run?.25:0),(1-a)*.06+(P.run?.35:0),rl*.5);
  if(view.flT>0){view.flT-=dt;view.fl.position.set(0,.01,[-.56,-.47,-.82,-.4][P.w]);view.fl.rotation.z=rnd(6);view.fl.scale.setScalar(rnd(1.3,.7));if(view.flT<=0)view.fl.visible=false}}

/* ---------- controls ---------- */
let sens=1;const look=(dx,dy,k)=>{const z=1+P.ads*(WEP[P.w].zoom-1)*.8;P.yaw-=dx*k*sens/z;P.pitch=clamp(P.pitch-dy*k*sens/z,-1.4,1.4)};
const unlock=()=>{inp.lock=false;P.wall=0;$('stick').classList.remove('lock')};
// thumbs: small moves are fine aim, quick flicks turn further
function lookT(dx,dy){if(!dx&&!dy)return;lookIdle=0;const q=Math.hypot(dx,dy),g=.0054*(1+1.1*clamp((q-5)/16,0,1))*(P.slow||1);look(dx,dy*.85,g)}
function controls(){
  let sid=null,sx=0,sy=0,full=0;const lookP=new Map(),st=$('stick'),kn=st.firstChild;
  cv.addEventListener('pointerdown',e=>{if(state!=='play')return;audio();if(e.pointerType==='mouse'){try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{})}catch{}if(e.button===2)P.adsOn=true;else inp.fire=true;lookP.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture?.(e.pointerId);return}
    e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}if(e.clientX<innerWidth*.48&&sid===null){unlock();full=0;sid=e.pointerId;sx=e.clientX;sy=e.clientY;st.classList.add('held');st.style.left=sx+'px';st.style.top=sy+'px';st.style.bottom='auto'}else lookP.set(e.pointerId,[e.clientX,e.clientY])});
  addEventListener('pointermove',e=>{if(state!=='play')return;if(e.pointerType==='mouse'){if(document.pointerLockElement===cv)look(e.movementX,e.movementY,.0024);else{const l=lookP.get('m')||[e.clientX,e.clientY];look(e.clientX-l[0],e.clientY-l[1],.0042);lookP.set('m',[e.clientX,e.clientY])}return}
    if(e.pointerId===sid){const R=58;let dx=e.clientX-sx,dy=e.clientY-sy,l=Math.hypot(dx,dy);
      // the stick follows a thumb that wanders off, except straight up, which is the run lock
      if(l>R*1.35&&!(dy<-R&&Math.abs(dx)<-dy*.6)){const q=(l-R*1.35)/l;sx+=dx*q;sy+=dy*q;st.style.left=sx+'px';st.style.top=sy+'px';dx=e.clientX-sx;dy=e.clientY-sy;l=Math.hypot(dx,dy)}
      const m=clamp((l/R-.16)/.72,0,1);let a=Math.atan2(dx,-dy);if(Math.abs(a)<.2)a=0;else if(Math.abs(a)<.4)a=Math.sign(a)*(Math.abs(a)-.2)*2;
      inp.x=Math.sin(a)*m;inp.y=Math.cos(a)*m;inp.run=m>.97&&Math.abs(a)<.75;full=dy<-R*1.55&&Math.abs(dx)<-dy*.6;st.classList.toggle('lock',!!full);const v=Math.min(l,46)/(l||1);kn.style.transform=`translate(${dx*v}px,${dy*v}px)`;return}const l=lookP.get(e.pointerId);if(l){lookT(e.clientX-l[0],e.clientY-l[1]);l[0]=e.clientX;l[1]=e.clientY}});
  const up=e=>{if(e.pointerType==='mouse'){if(e.button===2)P.adsOn=false;else inp.fire=false;return}if(e.pointerId===sid){sid=null;inp.x=inp.y=0;inp.run=false;kn.style.transform='';st.classList.remove('held');if(full&&state==='play'&&e.type==='pointerup'){inp.lock=true;pop('Running. Touch the left side to stop.')}else unlock();full=0;st.style.left=st.style.top=st.style.bottom=''}lookP.delete(e.pointerId);if(fid===e.pointerId){fid=null;inp.fire=false;$('fire').classList.remove('on')}};
  let fid=null;addEventListener('pointerup',up);addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  // the fire button also steers, so one thumb can shoot and aim
  $('fire').addEventListener('pointerdown',e=>{e.preventDefault();audio();fid=e.pointerId;inp.fire=true;$('fire').classList.add('on');lookP.set(e.pointerId,[e.clientX,e.clientY])});
  const tap=(i,f)=>$(i).addEventListener('pointerdown',e=>{e.preventDefault();audio();if(state==='play')f();lookP.set(e.pointerId,[e.clientX,e.clientY])});
  tap('jump',()=>inp.jump=true);$('gun').addEventListener('pointerdown',e=>{e.preventDefault();if(state==='play')reload()});tap('nade',throwBomb);tap('swap',()=>equip((P.w+1)%gunsN()));tap('nip',catnip);tap('ads',()=>{P.adsOn=!P.adsOn;$('ads').classList.toggle('on',P.adsOn)});tap('air',callPlanes);
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(state==='play'){if([' ','arrowup','arrowdown'].includes(k))e.preventDefault();if(!keys[k]){if(k==='r')reload();if(k==='g')throwBomb();if(k==='f')callPlanes();if(k==='q')equip((P.w+1)%gunsN());if(k==='c')catnip();if('1234'.includes(k)&&+k<=gunsN())equip(+k-1);if(k==='p'||k==='escape')pause()}}keys[k]=true});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  cv.addEventListener('wheel',e=>{e.preventDefault();if(state==='play'&&!P.eq)equip((P.w+(e.deltaY>0?1:gunsN()-1))%gunsN())},{passive:false});
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv&&P.locked)pause();P.locked=document.pointerLockElement===cv});
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause()});document.addEventListener('visibilitychange',()=>document.hidden&&pause());
  $('pause').onclick=pause;$('next').onclick=closeShop;$('res').onclick=()=>{audio();menu(false);state='play'};$('quit').onclick=()=>toMenu();
  $('sens').value=sens=store.get('tib-sens',1);$('sens').oninput=e=>{sens=+e.target.value;store.set('tib-sens',sens)};$('snd').checked=store.get('tib-snd',true);$('snd').onchange=e=>{const on=e.target.checked;store.set('tib-snd',on);audio();if(master)master.gain.value=on?VOL:0;if(on)SFX.wave();else keep?.pause()};for(const t of['touchend','click'])addEventListener(t,()=>{if(ac||t==='click')audio()},{capture:true,passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){keep?.pause();ac?.suspend?.()?.catch?.(()=>{})}else ac?.resume?.()?.catch?.(()=>{})});
  for(const[k,d]of[['auto',TOUCH],['turn',false]]){$(k).checked=opt[k]=store.get('tib-'+k,d);$(k).onchange=e=>{opt[k]=e.target.checked;store.set('tib-'+k,opt[k])}}
  for(const e of document.querySelectorAll('.tonly'))e.hidden=!TOUCH;
  for(const b of $('go').children)b.onclick=()=>start(+b.dataset.d)}
/* ---------- game controllers ---------- */
let was=[];
function pads(dt){let g=null;try{for(const q of navigator.getGamepads?.()||[])if(q&&q.connected&&q.axes.length>=2){g=q;break}}catch{}
  if(!g){if(padOn){padOn=false;document.body.classList.remove('padon');inp.x=inp.y=0;inp.fire=false;P.adsOn=false;if(state==='play')pause()}return}
  const dz=(x,y)=>{const l=Math.hypot(x,y);if(l<.16)return[0,0];const k=Math.min(1,(l-.16)/.78)/l;return[x*k,y*k]},[mx,my]=dz(g.axes[0],g.axes[1]),[lx,ly]=dz(g.axes[2]||0,g.axes[3]||0),B=i=>{const b=g.buttons[i];return!!b&&(b.pressed||b.value>.35)},hit=i=>B(i)&&!was[i];
  const any=g.buttons.some((_,i)=>B(i))||mx||my||lx||ly;if(any&&!padOn){padOn=true;document.body.classList.add('padon');for(const e of document.querySelectorAll('.tonly'))e.hidden=false}
  if(padOn){if(state==='play'){inp.x=mx;inp.y=-my;if(hit(10))inp.pr=!inp.pr;if(-my<.5)inp.pr=false;inp.run=inp.pr;const q=v=>v*Math.abs(v)*.65+v*.35;if(lx||ly){lookIdle=0;look(q(lx)*3.3*dt*(P.slow||1),q(ly)*2.3*dt*(P.slow||1),1)}
      inp.fire=B(7);if(P.adsOn!==B(6)&&(B(6)||was[6]))P.adsOn=B(6);if(hit(0))inp.jump=true;if(hit(1))catnip();if(hit(2))reload();if(hit(3))equip((P.w+1)%gunsN());if(hit(5))throwBomb();if(hit(4)||hit(12))callPlanes();if(hit(9))pause()}
    else{const l=[...document.querySelectorAll(state==='shop'?'#shop button':'#menu button')].filter(b=>b.offsetParent&&!b.disabled);let i=l.indexOf(document.activeElement);const dir=(hit(15)||hit(13)?1:0)-(hit(14)||hit(12)?1:0);if(l.length&&(dir||i<0)){i=i<0?(state==='menu'?Math.min(1,l.length-1):0):(i+dir+l.length)%l.length;l[i].focus()}if(hit(0)&&l[i]){audio();l[i].click()}else if(hit(9)&&state==='pause')$('res').click();else if(hit(9)&&state==='shop')closeShop()}}
  was=g.buttons.map((_,i)=>B(i))}
const HOW=TOUCH?'Left thumb moves, right thumb looks. The gun fires by itself when you line up a toy. Push the left stick far up and let go to keep running. Game controllers work too.':'W A S D to move, Shift to run, Space to jump. Mouse aims, right button zooms. R loads, G throws a bomb, C uses catnip, 1 to 4 change weapons, P pauses. Game controllers work too.';
function menu(on){$('menu').hidden=!on;$('play').hidden=on&&state!=='pause';$('pads').hidden=!TOUCH}
function toMenu(t='Two inch battle',p="Everyone's asleep. The wind-up toys are not. Hold the dining room floor."){state='menu';$('mt').textContent=t;const b=store.get('tib-best',0);$('mp').textContent=p+(b?' Best score: '+b.toLocaleString()+'.':'');$('go').hidden=false;$('go2').hidden=true;$('how').hidden=false;$('how').textContent=HOW;$('opt').hidden=false;menu(true);$('ban').style.opacity=0}
function pause(){if(state!=='play')return;state='pause';inp.fire=false;inp.x=inp.y=0;unlock();document.exitPointerLock?.();$('mt').textContent='Paused';$('mp').textContent='Wave '+wave+', '+score.toLocaleString()+' points.';$('go').hidden=true;$('go2').hidden=false;menu(true)}
function over(){unlock();const b=store.get('tib-best',0),n=score>b;if(n)store.set('tib-best',score);document.exitPointerLock?.();inp.fire=false;SFX.clank(P.pos);toMenu(n&&b?'New best!':'Toy box closed',`You reached wave ${wave}, broke ${kills} toys and scored ${score.toLocaleString()}.`)}
function clear(){for(const e of[...enemies]){scene.remove(e.g,e.shd)}enemies.length=0;for(const b of bombs)scene.remove(b.m);bombs.length=0;for(const d of drops)scene.remove(d.m);drops.length=0;for(const s of shots){s.on=false;s.m.visible=false}for(const p of planesT)scene.remove(p.m);planesT.length=0;$('boss').hidden=true;$('shop').hidden=true;catOut();cat.due=0;cat.nipT=cat.mad=0}
function start(d){audio();diff=d;clear();Object.assign(P,{yaw:.25,pitch:0,hp:100,since:9,gnd:true,w:0,cool:0,rel:0,ads:0,adsOn:false,bombs:3,kick:0,streak:0,planes:0,inv:1.5,eq:.3,up:{},max:100,nip:1,coins:0,plat:null,climb:null,zip:null});P.pos.set(-.95,FLOOR,2.25);P.vel.set(0,0,0);P.am=WEP.map(w=>({m:w.mag,r:w.res}));hudNip();score=kills=wave=0;$('air').hidden=true;$('ads').classList.remove('on');$('hurt').style.opacity=0;state='play';menu(false);breakT=0;hudGun();nextWave();cv.focus({preventScroll:true})}

/* ---------- frame ---------- */
function sim(dt){time+=dt;U.time.value=time;player(dt);if(state!=='play')return;flowT-=dt;if(flowT<=0){flowT=.35;runFlow()}
  updCat(dt);if(state!=='play')return;for(const e of[...enemies]){e.update(dt);if(state!=='play')return}updShots(dt);if(state!=='play')return;updBombs(dt);updPlanes(dt);fx(dt);
  lowT-=dt;if(lowT<=0){lowT=3;if(P.am[0].m+P.am[0].r<45&&!drops.some(q=>q.k==='ammo')){drop(nearBy(.4),'ammo');pop('Ammo dropped nearby')}}
  spawnT-=dt;const cap=5+Math.min(5,wave>>1);if(toSpawn.length&&spawnT<=0&&enemies.length<cap){spawn(toSpawn.shift());spawnT=rnd(1.3,.5)}
  if(!toSpawn.length&&!enemies.length){if(breakT<=0){breakT=wave?4.2:.01;if(wave){score+=wave*100;hud();banner('Wave cleared','+'+wave*100+' points. Supplies nearby.',2.6);drop(nearBy(.3),'ammo');drop(nearBy(.3),'hp')}}breakT-=dt;if(breakT<=0){if(wave)openShop();else nextWave()}}
  shake*=Math.exp(-dt*6);music();screen(dt);drawView(dt)}
function aim(dt){if(state==='menu'){time+=dt;U.time.value=time;const a=time*.07;cam.position.set(-1.0+Math.cos(a)*.62,.12+Math.sin(a*.7)*.03,1.55+Math.sin(a)*.62);cam.lookAt(-.8,.06,1.3);cam.fov=62;cam.updateProjectionMatrix();return}
  const w=WEP[P.w],e=P.eye(),b=P.gnd?Math.min(1,Math.hypot(P.vel.x,P.vel.z)*3):0;cam.position.set(e.x,e.y+Math.abs(Math.sin(P.bob))*.0022*b,e.z);cam.rotation.set(P.pitch+rnd(shake,-shake)*.03,P.yaw+rnd(shake,-shake)*.03,rnd(shake,-shake)*.03);const base=cam.aspect<1?84:68,f=2*Math.atan(Math.tan(base*Math.PI/360)/(1+P.ads*(w.zoom-1)))*180/Math.PI+(P.run?4:0);if(Math.abs(cam.fov-f)>.05){cam.fov=f;cam.updateProjectionMatrix()}}
function draw(){if(key){const f=state==='menu'?V(-.9,0,1.3):P.pos,g=.004,x=Math.round(f.x/g)*g,z=Math.round(f.z/g)*g;key.position.set(x+.42,f.y+1.1,z-.5);key.target.position.set(x,f.y,z);floorS.position.set(x,FLOOR+.0008,z)}ren.clear();ren.render(scene,cam);if(state!=='menu'){ren.clearDepth();ren.render(vscene,vcam)}}
let last=0,slow=0,dpr=1,Q=2,key,floorS;
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000||0;last=t;if(window.__hold)return;const dt=Math.min(.045,raw);pads(dt);if(state==='play')sim(dt);aim(dt);draw();
  if(raw>.03&&raw<.3)slow++;else slow=Math.max(0,slow-.6);if(slow>60){slow=0;if(Q===2&&dpr>1.3){dpr=1.25;Q=1.5;size()}else if(Q>=1){Q=.5;ren.shadowMap.enabled=false;key.castShadow=false;floorS.visible=false;for(const k in MT)MT[k].needsUpdate=true}else if(dpr>.85){dpr=Math.max(.85,dpr*.8);size()}}}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=vcam.aspect=w/h;cam.updateProjectionMatrix();vcam.updateProjectionMatrix()}

/* ---------- the room, relit for the night ---------- */
const LIGHTS=`uniform vec4 flash;uniform float time;varying vec3 wp;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 night(vec3 p){vec3 c=vec3(.50,.50,.60);
 vec3 a=p-vec3(-1.2,.75,-.35);c+=vec3(1.05,.46,.13)*(.92+.08*sin(time*7.)*sin(time*3.1))/(1.+dot(a,a)*2.1);
 a=p-vec3(-.8,.75,3.1);c+=(vec3(.95,.62,.34)+.16*vec3(sin(time),sin(time+2.),sin(time+4.)))/(1.+dot(a,a)*2.);
 a=p-vec3(-2.25,.9,2.4);c+=vec3(.12,.34,.55)/(1.+dot(a,a)*2.);a=p-vec3(1.3,1.2,-.3);c+=vec3(.26,.22,.42)/(1.+dot(a,a)*1.4);
 a=p-flash.xyz;c+=vec3(1.,.75,.4)*flash.w/(1.+dot(a,a)*90.);return c;}`;
function nightify(m){m.onBeforeCompile=s=>{s.uniforms.flash=U.flash;s.uniforms.time=U.time;s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=LIGHTS+'\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 n=abs(normalize(cross(dFdx(wp),dFdy(wp))));float D=distance(wp,cameraPosition),k=exp(-D*2.2);vec2 q=n.y>.7?vec2(wp.x,wp.z*.09):n.x>.7?wp.zy:wp.xy;
  float g=vn(q*900.)*.6+vn(q*2600.)*.4;diffuseColor.rgb*=1.+(g-.5)*.55*k;diffuseColor.rgb*=night(wp);}`)};return m}
async function get(url,type,on){const r=await fetch(url);if(!r.ok)throw Error(url);const rd=r.body.getReader(),c=[];for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);on(value.length)}const b=new Blob(c);return type==='json'?JSON.parse(await b.text()):b}
async function boot(){let got=0;const on=n=>{got+=n;$('bar').firstChild.style.width=Math.min(100,got/9007839*100)+'%'};
  const[info,mj,ar,rj,rf,...tex]=await Promise.all([get('room.json','json',on),get('mesh.json','json',on),get('arena.json','json',on),get('rosie.json','json',on),get('rosie-face.png','blob',on),...[0,1,2].map(i=>get(`tex${i}.jpg`,'blob',on))]);$('lt').textContent='Waking up the toys';
  A=ar;H=new Float32Array(A.w*A.h);A.rows.forEach((r,j)=>r.split(' ').forEach((v,i)=>H[j*A.w+i]=v?parseInt(v,36)*A.q:0));
  ren=new T.WebGLRenderer({canvas:cv,antialias:(devicePixelRatio||1)<2,powerPreference:'high-performance'});ren.autoClear=false;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;dpr=Math.min(devicePixelRatio||1,1.75);
  scene=new T.Scene();scene.background=new T.Color('#141a2b');cam=new T.PerspectiveCamera(68,1,.006,14);cam.rotation.order='YXZ';makeShadowTex();
  const s=atob(mj.b64),u8=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u8[i]=s.charCodeAt(i);const bin=u8.buffer,lo=info.lo,sp=info.span;
  for(let k=0;k<info.parts.length;k++){const p=info.parts[k],g=new T.BufferGeometry(),q=new Uint16Array(bin,p.off+p.nf*12,p.nv*3),v=new Float32Array(p.nv*3);for(let i=0;i<v.length;i++)v[i]=q[i]/65535*sp[i%3]+lo[i%3];g.setIndex(new T.BufferAttribute(new Uint32Array(bin,p.off,p.nf*3),1));g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bin,p.off+p.nf*12+p.nv*6,p.nv*2),2,true));
    const im=new Image();im.src=URL.createObjectURL(tex[k]);await im.decode();let src=im;const mx=ren.capabilities.maxTextureSize;if(im.width>mx){src=document.createElement('canvas');src.width=src.height=mx;src.getContext('2d').drawImage(im,0,0,mx,mx)}const t=new T.Texture(src);t.flipY=false;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());t.needsUpdate=true;
    const m=new T.Mesh(g,nightify(new T.MeshBasicMaterial({map:t})));m.frustumCulled=false;scene.add(m)}
  // stand-ins for what the scanner could not see: floor under furniture and patio glass
  const fl=new T.Mesh(new T.PlaneGeometry(3.8,4.6),nightify(new T.MeshBasicMaterial({color:'#5f4d3d'})));const wt=new T.DataTexture(new Uint8Array([255,255,255]),1,1,T.RGBFormat);wt.needsUpdate=true;fl.material.map=wt;fl.rotation.x=-Math.PI/2;fl.position.set(-.97,.0035,1.4);scene.add(fl);
  const gl=new T.Mesh(new T.PlaneGeometry(1.62,2.05),new T.MeshBasicMaterial({color:'#0d1526'}));gl.rotation.y=-Math.PI/2;gl.position.set(1.075,1.03,2.13);scene.add(gl);
  scene.add(new T.HemisphereLight('#aebcf0','#6b5140',.42));for(const[c,i,x,y,z]of[['#ff9a45',.7,-1.2,.75,-.35],['#ffc88a',.65,-.8,.75,3.1],['#6fb0e8',.35,-2.25,.9,2.4]]){const l=new T.PointLight(c,i,5,1.2);l.position.set(x,y,z);scene.add(l)}flashL=new T.PointLight('#ffc36b',0,.6,1.5);scene.add(flashL);
  // reflections: photograph the room itself from the middle of the floor
  const rt=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.02,12,rt);cc.position.set(-.9,.35,1.3);scene.add(cc);cc.update(ren,scene);const pm=new T.PMREMGenerator(ren),env=pm.fromCubemap(rt.texture).texture;scene.environment=env;scene.remove(cc);
  key=new T.DirectionalLight('#ffe2bd',.62);key.castShadow=true;key.shadow.mapSize.set(1024,1024);const sc=key.shadow.camera;sc.left=sc.bottom=-.85;sc.right=sc.top=.85;sc.near=.2;sc.far=2.6;key.shadow.bias=-.0006;key.shadow.normalBias=.0012;key.shadow.radius=3;scene.add(key,key.target);
  floorS=new T.Mesh(new T.PlaneGeometry(1.8,1.8),new T.ShadowMaterial({opacity:.42}));floorS.rotation.x=-Math.PI/2;floorS.receiveShadow=true;scene.add(floorS);
  MT=MD.materials();for(const k in MT)if(MT[k].isMeshStandardMaterial)MT[k].envMap=env;
  const fi=new Image();fi.src=URL.createObjectURL(rf);await fi.decode();const ft=new T.Texture(fi);ft.anisotropy=4;ft.needsUpdate=true;cat.m=Rosie.make(rj,ft);cat.m.root.visible=false;scene.add(cat.m.root);
  ringM=new T.Mesh(new T.RingGeometry(.075,.1,40),new T.MeshBasicMaterial({color:'#ff8a3c',transparent:true,depthWrite:false}));ringM.rotation.x=-Math.PI/2;ringM.visible=false;scene.add(ringM);
  buildArena();buildNav();kits();initFx();buildGuns(env);drawMap();
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,.09,-.07,.006,-.07,0,0,-.05, 0,0,.09,.07,.006,-.07,0,0,-.05, 0,0,.09,0,-.022,-.06,0,0,-.05]),3));planeG=pg;planeM=new T.MeshBasicMaterial({color:'#f4f0e2',side:T.DoubleSide});
  P.am=WEP.map(w=>({m:w.mag,r:w.res}));document.body.classList.toggle('touch',TOUCH);controls();
  // a few toys on parade behind the title
  for(const[k,x,z,y]of[['tin',-.86,1.27,.4],['vet',-.8,1.22,.2],['tin',-.72,1.27,-.2]]){const e=new Toy(k,x,z);e.g.position.copy(e.pos);e.g.rotation.y=y;e.shd.position.set(x,FLOOR+.0015,z);enemies.push(e)}
  size();new ResizeObserver(size).observe(cv);$('ld').hidden=true;toMenu();requestAnimationFrame(loop)}
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
window.__g={opt,pads,assist,snd:()=>({ac,master,keep}),cat,catIn,catnip,openShop,closeShop,buy,SHOP,RIB,LINES,SLABS,floorAt,enemies,scene:()=>scene,cam:()=>cam,rosie:()=>cat.m,bombs,drops,P,inp,shots,sim,aim,draw,start,spawn,nav:()=>nav,at,blocked,WEP,runFlow,callPlanes,equip,throwBomb,get s(){return{state,wave,score,kills,time,left:toSpawn.length}},setWave(n){wave=n}};
boot().catch(e=>{console.error(e);$('lt').textContent='The game could not load on this device. Reload to try again.'});
}
