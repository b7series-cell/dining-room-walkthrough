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
let ac,master,noiseBuf;
function audio(){if(ac){ac.resume?.();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=$('snd').checked?.5:0;master.connect(ac.destination);
  noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{}}
function tone(f,t,v=.3,type='square',f2=f,del=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+del;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(master);o.start(n);o.stop(n+t)}
function hiss(t,v=.4,f=1800,q=.7,f2=f,del=0){if(!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime+del;s.buffer=noiseBuf;b.type='bandpass';b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(Math.max(40,f2),n+t);b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(b).connect(g).connect(master);s.start(n,Math.random()*.5);s.stop(n+t)}
const vol=p=>clamp(1-p.distanceTo(P.pos)/2.6,.06,1);
const SFX={rifle(){hiss(.11,.7,2300,.6,500);tone(210,.09,.35,'triangle',70)},pop(){hiss(.25,1,1100,.4,200);tone(130,.2,.6,'triangle',40)},long(){hiss(.35,.9,3200,.4,250);tone(320,.28,.5,'sawtooth',50)},hit(){tone(1500,.05,.18,'square',1200)},kill(){tone(900,.07,.2,'square',900);tone(1350,.12,.2,'square',1350,.07)},
  empty(){tone(700,.04,.15)},load(){tone(420,.04,.2,'square',300);hiss(.06,.3,3000,1,3000,.25);tone(620,.05,.22,'square',400,.5)},boom(p){const v=vol(p);hiss(.7,1.1*v,700,.3,60);tone(95,.6,.9*v,'sine',28)},tin(p){const v=vol(p)*.35;tone(980,.06,v,'triangle',400);hiss(.06,v,2600,.8)},clank(p){const v=vol(p)*.5;for(const f of[1900,2600,1400,3100])tone(f*rnd(1.1,.9),.18,v*.35,'triangle',f*.5,Math.random()*.2)},hurt(){tone(170,.18,.5,'sawtooth',80)},get(){tone(660,.08,.25,'triangle',660);tone(990,.14,.25,'triangle',990,.08)},jump(){hiss(.08,.15,900,.6,1500)},step(){hiss(.035,.07,650,.8)},
  wave(){[392,523,659,784].forEach((f,i)=>tone(f,.22,.22,'triangle',f,i*.13))},tick(){tone(1300,.03,.12)}};
// a quiet original music-box and drum loop
const TUNE=[69,0,72,76,0,74,72,0,71,0,74,77,0,76,71,0,69,0,72,76,0,81,79,0,77,76,74,71,0,68,69,0];let beat=0,nextBeat=0;
function music(){if(!ac||ac.state!=='running')return;while(nextBeat<ac.currentTime+.15){if(nextBeat<ac.currentTime)nextBeat=ac.currentTime+.05;const d=nextBeat-ac.currentTime,n=TUNE[beat%32],hot=enemies.length>0;if(n)tone(440*2**((n-69)/12+1),.45,.05,'sine',440*2**((n-69)/12+1),d);
  if(hot){if(beat%4===0)tone(70,.16,.3,'sine',38,d);if(beat%8===4)hiss(.09,.13,1500,.7,900,d);if(beat%2)hiss(.025,.04,6500,1,6500,d);if(beat%8===0)tone(beat%32<16?55:49,.8,.1,'triangle',beat%32<16?55:49,d)}beat++;nextBeat+=.165}}

/* ---------- little modelling kit: merge coloured primitives ---------- */
const box=(x,y,z)=>new T.BoxGeometry(x,y,z),cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n),sph=(r,a=14,b=10)=>new T.SphereGeometry(r,a,b),tor=(r,t,a=Math.PI*2)=>new T.TorusGeometry(r,t,6,18,a);
function merge(list){const ps=[],ns=[],cs=[],c=new T.Color(),m=new T.Matrix4();for(const[g0,col,p=[0,0,0],r=[0,0,0],s=[1,1,1]]of list){const g=g0.index?g0.toNonIndexed():g0;m.compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),V(...s));g.applyMatrix4(m);c.set(col);const n=g.attributes.position.count;ps.push(g.attributes.position.array);ns.push(g.attributes.normal.array);const a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);cs.push(a)}
  const cat=l=>{const o=new Float32Array(l.reduce((a,b)=>a+b.length,0));let k=0;for(const a of l){o.set(a,k);k+=a.length}return new T.BufferAttribute(o,3)},g=new T.BufferGeometry();g.setAttribute('position',cat(ps));g.setAttribute('normal',cat(ns));g.setAttribute('color',cat(cs));return g}
const tinMat=new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:'#777777'}),softMat=new T.MeshLambertMaterial({vertexColors:true});
let shadowTex;const shadow=r=>{const m=new T.Mesh(new T.PlaneGeometry(r*2,r*2),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;return m};
function makeShadowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.6,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);shadowTex=new T.CanvasTexture(c)}

/* ---------- arena ---------- */
const at=(x,z)=>{const c=(x-A.x0)/A.cell|0,r=(z-A.z0)/A.cell|0;return c<0||r<0||c>=A.w||r>=A.h?.55:H[r*A.w+c]};
const ground=(x,z)=>Math.max(at(x,z),at(x+RAD*.6,z),at(x-RAD*.6,z),at(x,z+RAD*.6),at(x,z-RAD*.6));
function blocked(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dz)/.011);for(let i=1;i<n;i++){const t=i/n;if(a.y+dy*t<at(a.x+dx*t,a.z+dz*t))return true}return false}
// where does a shot stop
function ray(o,d,max=6){const s=.008;for(let t=.02;t<max;t+=s){const y=o.y+d.y*t;if(y<FLOOR||y>2.37||y<at(o.x+d.x*t,o.z+d.z*t)||(y<.6&&(o.x+d.x*t>.89||o.x+d.x*t<-2.85||o.z+d.z*t<-.83||o.z+d.z*t>3.65)))return t}return max}
function solid(x,z,w,d,h,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw),R=Math.hypot(w,d)/2;for(let r=(z-R-A.z0)/A.cell|0;r<=(z+R-A.z0)/A.cell;r++)for(let q=(x-R-A.x0)/A.cell|0;q<=(x+R-A.x0)/A.cell;q++){if(r<0||q<0||r>=A.h||q>=A.w)continue;const X=A.x0+(q+.5)*A.cell-x,Z=A.z0+(r+.5)*A.cell-z;if(Math.abs(X*c-Z*s)<w/2+.003&&Math.abs(X*s+Z*c)<d/2+.003)H[r*A.w+q]=Math.max(H[r*A.w+q],h+FLOOR)}}
const props=[];
const PAL=['#c9302c','#1f7a5c','#e0a32e','#2f66a8','#efe6d2','#8a3b7d'];
function gift(x,z,w,h,d,yaw,i){const a=PAL[i%6],b=PAL[(i+(i%2?2:4))%6];props.push([box(w,h,d),a,[x,FLOOR+h/2,z],[0,yaw,0]],[box(w*1.04,h*.16,d*1.04),a,[x,FLOOR+h*.93,z],[0,yaw,0]],[box(w*.16,h*1.025,d*1.05),b,[x,FLOOR+h*.512,z],[0,yaw,0]],[box(w*1.05,h*1.026,d*.16),b,[x,FLOOR+h*.512,z],[0,yaw,0]],[tor(w*.13,w*.03),b,[x-w*.1,FLOOR+h*1.1,z],[0,yaw,.5]],[tor(w*.13,w*.03),b,[x+w*.1,FLOOR+h*1.1,z],[0,yaw,-.5]]);solid(x,z,w,d,h,yaw)}
function block(x,z,y,yaw,i,s=.036){props.push([box(s,s,s),'#e3bf83',[x,FLOOR+y+s/2,z],[0,yaw,0]],[box(s*.78,s*.78,s*1.03),PAL[i%6],[x,FLOOR+y+s/2,z],[0,yaw,0]],[box(s*1.03,s*.78,s*.78),PAL[(i+1)%6],[x,FLOOR+y+s/2,z],[0,yaw,0]],[box(s*.4,s*.1,s*1.06),'#fff6e0',[x,FLOOR+y+s*.5,z],[0,yaw,0]],...[-1,1].map(k=>[box(s*.11,s*.5,s*1.06),'#fff6e0',[x+k*s*.17*Math.cos(yaw),FLOOR+y+s*.5,z-k*s*.17*Math.sin(yaw)],[0,yaw,0]]));solid(x,z,s,s,y+s,yaw)}
function book(x,z,w,d,h,y,yaw,c){props.push([box(w,h,d),c,[x,FLOOR+y+h/2,z],[0,yaw,0]],[box(w*.985,h*.74,d*1.012),'#f4ead2',[x+.004*Math.cos(yaw),FLOOR+y+h/2,z-.004*Math.sin(yaw)],[0,yaw,0]]);solid(x,z,w,d,y+h,yaw)}
function cane(x,z,yaw){for(let i=0;i<9;i++)props.push([cyl(.0065,.0065,.0125,10),i%2?'#d8322f':'#fff6ea',[x,FLOOR+.006+i*.0125,z],[0,0,0]]);const n=8;for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI;props.push([cyl(.0065,.0065,.0128,10),i%2?'#fff6ea':'#d8322f',[x+(.03-.03*Math.cos(a))*Math.cos(yaw),FLOOR+.1125+.03*Math.sin(a),z-(.03-.03*Math.cos(a))*Math.sin(yaw)],[0,yaw,-a]])}solid(x,z,.016,.016,.11)}
function ball(x,z,r,c){props.push([sph(r,20,14),c,[x,FLOOR+r,z]],[cyl(r*.24,r*.24,r*.3),'#d9b34a',[x+r*.9,FLOOR+r*1.45,z],[0,0,-1.1]]);solid(x,z,r*1.5,r*1.5,r*1.8)}
function car(x,z,yaw,c){const p=(a,b,d)=>[x+a*Math.cos(yaw)+d*Math.sin(yaw),FLOOR+b,z-a*Math.sin(yaw)+d*Math.cos(yaw)];props.push([box(.13,.026,.06),c,p(0,.026,0),[0,yaw,0]],[box(.065,.026,.052),c,p(-.008,.05,0),[0,yaw,0]],[box(.067,.016,.045),'#bfe3ee',p(-.008,.051,0),[0,yaw,0]],[box(.05,.016,.054),'#bfe3ee',p(-.008,.051,0),[0,yaw,0]]);for(const a of[-.04,.04])for(const d of[-.03,.03])props.push([cyl(.014,.014,.01,14),'#22242a',p(a,.014,d),[Math.PI/2,0,-yaw],[1,1,1]]);solid(x,z,.13,.06,.045,yaw)}
function buildArena(){let i=0;
  for(let z=-.74;z<1.08;){const w=.13+((i*37)%7)*.012;gift(.86,z+w/2,.11,.13+((i*53)%9)*.012,w-.006,0,i++);z+=w}
  for(let x=-.06;x<.8;){const w=.12+((i*41)%7)*.012;gift(x+w/2,-.79,w-.006,.12+((i*29)%9)*.013,.1,0,i++);x+=w}
  for(let x=-2.82;x<-1.98;){const w=.13+((i*31)%6)*.012;gift(x+w/2,3.61,w-.006,.13+((i*47)%8)*.013,.1,0,i++);x+=w}
  gift(-1.05,.95,.12,.085,.1,.4,1);gift(-.93,1.05,.07,.05,.07,-.2,4);gift(.3,1.45,.13,.11,.1,-.5,3);gift(-1.9,2.75,.12,.1,.12,.7,0);gift(-2.1,.45,.14,.075,.1,.15,2);gift(-.35,.1,.1,.09,.1,.9,5);gift(.45,-.25,.12,.06,.09,.3,1);
  book(-1.45,1.75,.22,.15,.022,0,.35,'#7b2d3b');book(-1.44,1.75,.18,.13,.02,.022,.2,'#2b5d6e');book(-1.42,1.76,.13,.1,.02,.042,.5,'#c98d2b');
  book(.35,.55,.2,.14,.024,0,-.6,'#334f7a');book(.35,.55,.15,.11,.022,.024,-.3,'#9a3a2c');
  car(-.4,1.55,.9,'#d8322f');car(-1.75,-.15,-.5,'#2f8fc0');car(-1.05,2.75,2.2,'#e6b32e');
  for(const[x,z]of[[-.75,1.45],[-1.7,1.05],[.05,.85],[-2.2,1.05],[-1.25,.3],[-1.6,2.3],[.55,1.9],[-.05,1.85]]){block(x,z,0,x*3,i++);block(x+.043,z+.005,0,x*3+.2,i++);block(x+.02,z+.002,.036,x*5,i++)}
  for(let k=0;k<11;k++){const a=k*.11,x=-.72+k*.034,z=.52+Math.sin(a*2)*.05;props.push([box(.008,.044,.022),k%2?'#f4ead2':'#2a2c33',[x,FLOOR+.022,z],[0,-a,0]]);solid(x,z,.01,.022,.044)}
  cane(-1.62,1.42,.3);cane(-.2,.72,2);cane(-2.25,3.05,1);ball(-.62,1.98,.034,'#c2272d');ball(-1.98,1.6,.03,'#c99b2f');ball(.15,.25,.036,'#24745a');ball(-1.35,2.95,.032,'#2f66a8');
  scene.add(new T.Mesh(merge(props),softMat));
  for(let k=0;k<props.length;k++);const sh=[[-1.05,.95,.12],[-.93,1.05,.07],[.3,1.45,.12],[-1.9,2.75,.12],[-2.1,.45,.13],[-.35,.1,.1],[.45,-.25,.11],[-1.45,1.75,.17],[.35,.55,.16],[-.4,1.55,.1],[-1.75,-.15,.1],[-1.05,2.75,.1]];for(const[x,z,r]of sh){const m=shadow(r);m.position.set(x,FLOOR+.0012,z);scene.add(m)}}

/* ---------- navigation for the toys ---------- */
let nav,NW,NH,NC,flow;
function buildNav(){NC=A.cell*2;NW=A.w>>1;NH=A.h>>1;nav=new Uint8Array(NW*NH);for(let r=0;r<NH;r++)for(let c=0;c<NW;c++){let ok=1;for(let a=-1;a<3&&ok;a++)for(let b=-1;b<3;b++){const y=r*2+a,x=c*2+b;if(y<0||x<0||y>=A.h||x>=A.w||H[y*A.w+x]>.02){ok=0;break}}nav[r*NW+c]=ok}flow=new Int32Array(NW*NH)}
const ncell=(x,z)=>clamp((z-A.z0)/NC|0,0,NH-1)*NW+clamp((x-A.x0)/NC|0,0,NW-1),npos=i=>[A.x0+(i%NW+.5)*NC,A.z0+((i/NW|0)+.5)*NC];
function nearNav(x,z){let b=0,bd=1e9;for(let i=0;i<nav.length;i++)if(nav[i]){const[p,q]=npos(i),d=(p-x)**2+(q-z)**2;if(d<bd){bd=d;b=i}}return b}
const queue=new Int32Array(60000);
function runFlow(){flow.fill(-1);const s=nearNav(P.pos.x,P.pos.z);let a=0,b=0;queue[b++]=s;flow[s]=0;while(a<b){const i=queue[a++],d=flow[i]+1;for(const j of[i-1,i+1,i-NW,i+NW])if(j>=0&&j<nav.length&&nav[j]&&flow[j]<0){flow[j]=d;queue[b++]=j}}}
function flowDir(x,z,out){let i=ncell(x,z);if(flow[i]<0)i=nearNav(x,z);let best=i,b=flow[i]<0?1e9:flow[i];for(let r=-2;r<=2;r++)for(let c=-2;c<=2;c++){const j=i+r*NW+c;if(j>=0&&j<nav.length&&nav[j]&&flow[j]>=0&&flow[j]<b){b=flow[j];best=j}}const[p,q]=npos(best);out.set(p-x,0,q-z);if(out.lengthSq()>1e-9)out.normalize();return out}

/* ---------- effects ---------- */
const NP=420,pp=[];let pts,pgeo,pi=0;const tracers=[],rings=[];
function initFx(){pgeo=new T.BufferGeometry();pgeo.setAttribute('position',new T.BufferAttribute(new Float32Array(NP*3).fill(-9),3));pgeo.setAttribute('color',new T.BufferAttribute(new Float32Array(NP*3),3));pts=new T.Points(pgeo,new T.PointsMaterial({size:.0055,vertexColors:true}));pts.frustumCulled=false;scene.add(pts);for(let i=0;i<NP;i++)pp.push({v:V(0,0,0),l:0});
  for(let i=0;i<14;i++){const m=new T.Mesh(cyl(.0011,.0011,1,5),new T.MeshBasicMaterial({color:'#ffdf8f',transparent:true}));m.visible=false;scene.add(m);tracers.push({m,l:0})}
  for(let i=0;i<6;i++){const m=new T.Mesh(sph(1,18,12),new T.MeshBasicMaterial({color:'#ffb347',transparent:true,depthWrite:false}));m.visible=false;scene.add(m);rings.push({m,l:0})}}
const pc=new T.Color();
function spark(p,n,cols,sp=.35,life=.6){for(let k=0;k<n;k++){const q=pp[pi],i=pi;pi=(pi+1)%NP;pgeo.attributes.position.setXYZ(i,p.x,p.y,p.z);pc.set(cols[k%cols.length]);pgeo.attributes.color.setXYZ(i,pc.r,pc.g,pc.b);q.v.set(rnd(1,-1),rnd(1.3,-.2),rnd(1,-1)).multiplyScalar(sp*rnd(1,.3));q.l=life*rnd(1.2,.5)}pgeo.attributes.color.needsUpdate=true}
function tracer(a,b,c='#ffdf8f'){const t=tracers.reduce((x,y)=>y.l<x.l?y:x),d=a.distanceTo(b);t.m.position.copy(a).lerp(b,.5);t.m.scale.set(1,d,1);t.m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());t.m.material.color.set(c);t.l=.07;t.m.visible=true}
function flash(p,i){U.flash.value.set(p.x,p.y,p.z,i);flashL.position.copy(p);flashL.intensity=i}
let flashL;
function fx(dt){const a=pgeo.attributes.position;for(let i=0;i<NP;i++){const q=pp[i];if(q.l<=0)continue;q.l-=dt;if(q.l<=0){a.setXYZ(i,0,-9,0);continue}q.v.y-=GRAV*dt;let y=a.getY(i)+q.v.y*dt;if(y<FLOOR+.002){y=FLOOR+.002;q.v.y*=-.45;q.v.x*=.7;q.v.z*=.7}a.setXYZ(i,a.getX(i)+q.v.x*dt,y,a.getZ(i)+q.v.z*dt)}a.needsUpdate=true;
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
 {n:'Long shot',mag:5,res:25,rate:1.05,dmg:170,spread:.05,ads:0,rec:.07,auto:0,rel:2.3,zoom:4.2,sfx:'long',n1:1,scope:1}];
const P={pos:V(-.9,FLOOR,2.35),vel:V(0,0,0),yaw:0,pitch:0,hp:100,since:9,gnd:true,w:0,am:[],cool:0,rel:0,ads:0,adsOn:false,bombs:3,kick:0,bob:0,streak:0,planes:0,eye(){return V(this.pos.x,this.pos.y+EYE,this.pos.z)}};
const inp={x:0,y:0,fire:false,jump:false,run:false},keys={};
let lowT=3,score=0,kills=0,wave=0,toSpawn=[],spawnT=0,breakT=0,flowT=0,view={g:[]},stepT=0,planesT=[];
function forward(){return V(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch))}
function buildGuns(){vscene=new T.Scene();vcam=new T.PerspectiveCamera(52,1,.01,10);vscene.add(new T.HemisphereLight('#cfd8ff','#6a4a35',.85));const l=new T.DirectionalLight('#ffd9a0',.9);l.position.set(1,2,1);vscene.add(l);
  const O='#e8702a',D='#2a2f3a',TE='#2fa39b',Y='#f5c451',W='#f2ead8';
  const hand=[[sph(.055),'#3f7d4c',[.015,-.1,.12],[0,0,0],[1,1,1.3]],[cyl(.05,.065,.34),'#3f7d4c',[.06,-.2,.3],[-1,0,-.25]]];
  const defs=[
   [[box(.085,.11,.42),O,[0,0,0]],[box(.09,.045,.3),D,[0,.05,-.02]],[cyl(.026,.026,.34),D,[0,.01,-.36],[Math.PI/2,0,0]],[cyl(.036,.036,.05),O,[0,.01,-.53],[Math.PI/2,0,0]],[box(.055,.17,.08),Y,[0,-.12,-.09],[.2,0,0]],[box(.055,.13,.065),D,[0,-.1,.13],[-.3,0,0]],[box(.06,.09,.18),D,[0,-.02,.29]],[box(.092,.03,.16),TE,[0,-.02,-.08]],[box(.012,.04,.012),D,[0,.085,-.16]],[box(.045,.012,.03),D,[0,.078,.1]],...hand],
   [[cyl(.062,.05,.42,16),'#d8322f',[0,0,-.18],[Math.PI/2,0,0]],[cyl(.085,.062,.09,16),Y,[0,0,-.42],[Math.PI/2,0,0]],[cyl(.064,.064,.03,16),W,[0,0,-.12],[Math.PI/2,0,0]],[cyl(.064,.064,.03,16),W,[0,0,-.26],[Math.PI/2,0,0]],[box(.08,.1,.2),D,[0,-.01,.1]],[box(.055,.14,.07),D,[0,-.1,.13],[-.3,0,0]],[box(.07,.05,.16),TE,[0,-.075,-.17]],...hand],
   [[box(.07,.09,.44),'#40567f',[0,0,.02]],[cyl(.019,.019,.62),W,[0,.015,-.5],[Math.PI/2,0,0]],[cyl(.03,.03,.06),'#d8322f',[0,.015,-.8],[Math.PI/2,0,0]],[cyl(.036,.036,.24,16),D,[0,.1,-.02],[Math.PI/2,0,0]],[cyl(.045,.036,.05,16),D,[0,.1,-.15],[Math.PI/2,0,0]],[box(.05,.13,.065),D,[0,-.1,.13],[-.3,0,0]],[box(.055,.11,.2),'#40567f',[0,-.03,.3]],...hand]];
  view.root=new T.Group();vscene.add(view.root);view.g=defs.map(d=>{const m=new T.Mesh(merge(d),new T.MeshPhongMaterial({vertexColors:true,shininess:60,specular:'#555555'}));m.visible=false;view.root.add(m);return m});
  view.fl=new T.Mesh(new T.IcosahedronGeometry(.07,0),new T.MeshBasicMaterial({color:'#ffe9a8'}));view.fl.visible=false;view.root.add(view.fl)}
function equip(i){if(i===P.w&&P.eq)return;P.w=i;P.rel=0;P.eq=.35;P.cool=Math.max(P.cool,.3);P.adsOn=P.adsOn&&!WEP[i].scope;$('ads').classList.toggle('on',P.adsOn);hudGun()}
function reload(){const w=WEP[P.w],a=P.am[P.w];if(P.rel||a.m>=w.mag||a.r<=0)return;P.rel=w.rel;SFX.load();hudGun()}
function shoot(){const w=WEP[P.w],a=P.am[P.w];if(P.cool>0||P.rel>0||P.eq>.1)return;if(!a.m){SFX.empty();P.cool=.25;reload();return}
  a.m--;P.cool=w.rate;SFX[w.sfx]();const o=P.eye(),f=forward(),R=V(Math.cos(P.yaw),0,-Math.sin(P.yaw)),up=R.clone().cross(f),sp=P.ads>.7?w.ads:w.spread*(1+Math.hypot(P.vel.x,P.vel.z)*.9)*(P.gnd?1:1.7);
  const muz=o.clone().addScaledVector(f,.03).addScaledVector(R,P.ads>.7?0:.011).addScaledVector(up,-.008);let hitAny=0,killed=false;
  for(let k=0;k<w.n1;k++){const an=rnd(6.283),rr=Math.sqrt(Math.random())*sp,d=f.clone().addScaledVector(R,Math.cos(an)*rr).addScaledVector(up,Math.sin(an)*rr).normalize();const wall=ray(o,d);let best=wall,tgt=null,head=false;
    for(const e of enemies){for(const s of e.parts()){const c=s.p.clone().sub(o),t=c.dot(d);if(t<0||t>best+s.r)continue;const q=c.lengthSq()-t*t,rad=s.r+(TOUCH?.004:.0015);if(q<rad*rad){const tt=t-Math.sqrt(rad*rad-q);if(tt<best||(tgt===e&&s.h&&tt<best+.02)){best=Math.min(best,tt);tgt=e;head=!!s.h}}}}
    const e1=o.clone().addScaledVector(d,best);if(k%3===0)tracer(muz,e1,w.scope?'#9fe8ff':'#ffdf8f');
    if(tgt){hitAny=Math.max(hitAny,head?2:1);const fall=w.fall?clamp(1.15-best/w.fall,.15,1):1;if(damage(tgt,w.dmg*fall*(head?tgt.crit:1),head,e1))killed=true}
    else if(best<5.9){const n=w.n1>1?3:7;spark(e1,n,at(e1.x+d.x*.01,e1.z+d.z*.01)>.02?['#fff3dc','#e0a32e']:['#c9a27a','#8a6b52'],.16,.4)}
    if(w.n1>1&&k<5)spark(muz,2,PAL,.5,.7)}
  if(hitAny){hm(hitAny,killed);if(!killed)SFX.hit()}
  flash(muz,.9);P.kick=1;P.pitch=clamp(P.pitch+w.rec*(P.ads>.7?.75:1),-1.4,1.4);P.yaw+=rnd(w.rec*.35,-w.rec*.35);view.fl.visible=true;view.flT=.045;if(!a.m)setTimeout(()=>state==='play'&&reload(),250);hudGun()}
const bombs=[];const bombG=()=>new T.Mesh(merge([[sph(.013),'#d8322f'],[cyl(.0135,.0135,.004,14),'#fff3dc'],[cyl(.004,.004,.006),'#d9b34a',[0,.014,0]]]),tinMat);
function throwBomb(){if(P.bombs<1||P.nc>0)return;P.bombs--;P.nc=.6;const f=forward(),m=bombG();m.position.copy(P.eye()).addScaledVector(f,.03);scene.add(m);bombs.push({m,v:f.multiplyScalar(.95).add(V(P.vel.x,.24,P.vel.z)),t:1.5,mine:true});SFX.jump();hudGun()}
function updBombs(dt){for(let i=bombs.length-1;i>=0;i--){const b=bombs[i],p=b.m.position;b.t-=dt;b.v.y-=GRAV*dt;const nx=p.x+b.v.x*dt,nz=p.z+b.v.z*dt,r=.013;if(at(nx,p.z)>p.y)b.v.x*=-.5;else p.x=nx;if(at(p.x,nz)>p.y)b.v.z*=-.5;else p.z=nz;p.y+=b.v.y*dt;const g=Math.max(FLOOR,at(p.x,p.z))+r;if(p.y<g){p.y=g;if(b.v.y<-.1)SFX.tick();b.v.y*=-.4;b.v.x*=.75;b.v.z*=.75}b.m.rotation.x+=b.v.z*dt*40;b.m.rotation.z-=b.v.x*dt*40;
  let go=b.t<=0;if(b.mine&&!go)for(const e of enemies)if(e.mid().distanceTo(p)<e.r+.018)go=true;if(!b.mine&&p.distanceTo(P.pos)<.05)go=true;if(go){scene.remove(b.m);bombs.splice(i,1);boom(p.clone(),b.mine?.3:.17,b.mine?190:32,b.mine)}}}
function callPlanes(){if(!P.planes)return;P.planes--;$('air').hidden=!P.planes;banner('Paper planes inbound','',1.6);const f=forward().setY(0).normalize(),s=V(-f.z,0,f.x);for(let i=0;i<5;i++){const m=new T.Mesh(planeG,planeM);const c=P.pos.clone().addScaledVector(f,.75).addScaledVector(s,(i-2)*.24);m.position.copy(c).addScaledVector(f,-3-i*.18).setY(.62);m.lookAt(m.position.clone().add(f));scene.add(m);planesT.push({m,f,c,n:0,t:0})}tone(500,1.6,.12,'sawtooth',900)}
let planeG,planeM;
function updPlanes(dt){for(let i=planesT.length-1;i>=0;i--){const q=planesT[i];q.t+=dt;q.m.position.addScaledVector(q.f,1.9*dt);q.m.position.y=.62-.26*Math.sin(clamp(q.t/3,0,1)*Math.PI);const k=q.m.position.clone().sub(q.c).dot(q.f);if(q.n<3&&k>-.3+q.n*.38){q.n++;const m=bombG();m.position.copy(q.m.position);scene.add(m);bombs.push({m,v:q.f.clone().multiplyScalar(.35),t:.9,mine:true})}if(q.t>3.2){scene.remove(q.m);planesT.splice(i,1)}}}
function hurt(d,from){if(state!=='play'||P.inv>0)return;P.hp-=d*[.55,1,1.45][diff];P.since=0;SFX.hurt();shake=Math.max(shake,.3);$('hurt').style.opacity=.75;const a=Math.atan2(-(from.x-P.pos.x),-(from.z-P.pos.z));P.hitA=a;P.hitT=1.1;if(P.hp<=0)over()}
function move(dt){let mx=inp.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),mz=inp.y+(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  const run=(inp.run||keys.shift)&&mz>.5&&!P.adsOn&&!inp.fire,sp=(run?.56:.36)*(P.ads>.5?.55:1),c=Math.cos(P.yaw),s=Math.sin(P.yaw),tx=(c*mx-s*mz)*sp,tz=(-s*mx-c*mz)*sp,k=1-Math.exp(-dt*(P.gnd?13:3.5));P.vel.x+=(tx-P.vel.x)*k;P.vel.z+=(tz-P.vel.z)*k;P.run=run;
  if((inp.jump||keys[' '])&&P.gnd){P.vel.y=.375;P.gnd=false;SFX.jump()}inp.jump=false;
  P.vel.y-=GRAV*dt;const step=P.gnd?.013:.004;
  // walk the edge of things: each axis on its own, checked with the body radius
  const can=(x,z)=>{for(const[a,b]of[[RAD,0],[-RAD,0],[0,RAD],[0,-RAD],[.011,.011],[-.011,.011],[.011,-.011],[-.011,-.011]])if(at(x+a,z+b)>P.pos.y+step+.002)return false;return true};
  const nx=P.pos.x+P.vel.x*dt,nz=P.pos.z+P.vel.z*dt;if(can(nx,P.pos.z))P.pos.x=nx;else P.vel.x=0;if(can(P.pos.x,nz))P.pos.z=nz;else P.vel.z=0;
  P.pos.y+=P.vel.y*dt;const g=Math.max(FLOOR,ground(P.pos.x,P.pos.z));if(P.pos.y<=g){if(P.pos.y<g-.0005&&P.gnd)P.pos.y+=(g-P.pos.y)*Math.min(1,dt*18);else P.pos.y=g;P.vel.y=0;P.gnd=true}else if(P.pos.y>g+.006)P.gnd=false;
  const v=Math.hypot(P.vel.x,P.vel.z);if(P.gnd&&v>.05){P.bob+=v*dt*32;stepT+=v*dt;if(stepT>.095){stepT=0;SFX.step()}}}
function player(dt){const w=WEP[P.w];P.cool-=dt;P.nc=(P.nc||0)-dt;P.eq=Math.max(0,(P.eq||0)-dt);P.inv=(P.inv||0)-dt;P.since+=dt;if(P.since>4&&P.hp<100)P.hp=Math.min(100,P.hp+32*dt);
  if(P.rel>0){P.rel-=dt;if(P.rel<=0){P.rel=0;const a=P.am[P.w],n=Math.min(w.mag-a.m,a.r);a.m+=n;a.r-=n;hudGun()}}
  P.ads+=((P.adsOn&&!P.rel?1:0)-P.ads)*(1-Math.exp(-dt*14));P.kick*=Math.exp(-dt*13);
  if(inp.fire){if(w.auto||!inp.held){inp.held=true;shoot()}}else inp.held=false;
  // light aim help for thumbs
  if(TOUCH&&(inp.fire||P.adsOn)){const o=P.eye(),f=forward();let b=null,bd=.11;for(const e of enemies){const d=e.mid().sub(o),D=d.length();d.normalize();const a=Math.acos(clamp(d.dot(f),-1,1));if(a<bd&&D<3&&!blocked(o,e.mid())){bd=a;b=d}}if(b){const ty=Math.atan2(-b.x,-b.z),tp=Math.asin(b.y),k=1-Math.exp(-dt*3.6);let dy=ty-P.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));P.yaw+=dy*k;P.pitch+=(tp-P.pitch)*k}}
  move(dt);
  for(let i=drops.length-1;i>=0;i--){const q=drops[i];q.t-=dt;q.m.rotation.y+=dt*2;q.m.position.y=FLOOR+.022+Math.sin(time*3+i)*.004;const d=Math.hypot(q.m.position.x-P.pos.x,q.m.position.z-P.pos.z);if(d<.055){SFX.get();if(q.k==='ammo'){P.am.forEach((a,j)=>a.r=Math.min(WEP[j].res,a.r+WEP[j].mag*2));P.bombs=Math.min(5,P.bombs+1);pop('Ammo and a bomb')}else{P.hp=100;pop('Gumdrop: full health')}hudGun();q.t=0}if(q.t<=0){scene.remove(q.m);drops.splice(i,1)}}}
const drops=[];
function drop(p,k){const m=new T.Mesh(k==='ammo'?merge([[box(.026,.02,.02),'#e0a32e'],[box(.006,.0205,.0205),'#d8322f'],[box(.0265,.0205,.005),'#d8322f']]):merge([[cyl(.008,.013,.02,14),'#5fd08c'],[sph(.0083),'#5fd08c',[0,.01,0]]]),tinMat);m.position.set(p.x,FLOOR+.022,p.z);scene.add(m);drops.push({m,k,t:22})}

/* ---------- the toys ---------- */
const enemies=[],shots=[];const KIT={};
function kits(){const key=[[cyl(.0022,.0022,.012,6),'#d9b34a',[0,0,.006],[Math.PI/2,0,0]],[tor(.0055,.0018),'#d9b34a',[-.006,0,.014]],[tor(.0055,.0018),'#d9b34a',[.006,0,.014]]];
  const tin=(coat,trim)=>({body:merge([[box(.03,.03,.02),coat,[0,.041,0]],[box(.031,.005,.021),trim,[0,.03,0]],[box(.004,.028,.0215),'#fff3dc',[0,.042,0]],[cyl(.0125,.0125,.017,16),'#f0c9a0',[0,.066,0]],[cyl(.0135,.0135,.004,16),'#20242e',[0,.0755,0]],[cyl(.0115,.0125,.02,16),'#20242e',[0,.087,0]],[box(.004,.009,.003),'#d9b34a',[0,.083,-.0122]],[sph(.0022,8,6),'#ff3b2f',[-.005,.068,-.0117]],[sph(.0022,8,6),'#ff3b2f',[.005,.068,-.0117]],[box(.012,.0025,.003),'#4a2a1c',[0,.061,-.0122]],[box(.008,.024,.009),coat,[-.0195,.043,0]],[sph(.0045,8,6),'#fff3dc',[-.0195,.029,0]],[box(.012,.004,.012),trim,[-.0185,.0565,0]],[box(.012,.004,.012),trim,[.0185,.0565,0]]]),
    arm:merge([[box(.008,.009,.022),coat,[0,0,-.008]],[sph(.0045,8,6),'#fff3dc',[0,0,-.02]],[box(.006,.008,.03),'#5a3a24',[0,.002,-.026]],[cyl(.0022,.0022,.024,8),'#9aa3b0',[0,.004,-.05],[Math.PI/2,0,0]]]),leg:merge([[box(.0095,.024,.011),'#2b3f73',[0,-.011,0]],[box(.0105,.006,.016),'#15171d',[0,-.0235,-.002]]]),key:merge(key.map(a=>[...a]))});
  KIT.tin=tin('#c9302c','#d9b34a');KIT.vet=tin('#24705a','#e8dcc0');
  KIT.ball=merge([[sph(.018,18,12),'#7a3aa0'],[tor(.0181,.0018),'#ffc24b',[0,0,0],[Math.PI/2,0,0]],[tor(.0165,.0016),'#ffc24b',[0,.0075,0],[Math.PI/2,0,0]],[cyl(.005,.005,.007),'#d9b34a',[0,.02,0]],[sph(.004,8,6),'#ff3b2f',[-.007,.004,-.0155]],[sph(.004,8,6),'#ff3b2f',[.007,.004,-.0155]]]);
  KIT.fly=merge([[cyl(.012,.016,.014,16),'#dfeaf2',[0,0,0]],[sph(.0105,14,8),'#58b7d8',[0,.007,0]],[box(.07,.0025,.005),'#9fb4c4',[0,.003,0],[0,.785,0]],[box(.07,.0025,.005),'#9fb4c4',[0,.003,0],[0,-.785,0]],[sph(.004,8,6),'#ff3b2f',[0,-.001,-.0155]]]);
  KIT.rot=merge([0,1,2,3].flatMap(i=>{const a=i*Math.PI/2+Math.PI/4,x=Math.cos(a)*.035,z=Math.sin(a)*.035;return[[cyl(.015,.015,.001,14),'#eaf6ff',[x,.007,z]]]}));
  KIT.boss={body:merge([[box(.1,.095,.07),'#8c1f2b',[0,.135,0]],[box(.012,.092,.072),'#fff3dc',[0,.135,0]],[box(.104,.014,.074),'#d9b34a',[0,.09,0]],...[-1,1].flatMap(s=>[[sph(.017),'#d9b34a',[s*.06,.178,0],[0,0,0],[1,.6,1]]]),[cyl(.036,.036,.058,20),'#efc79c',[0,.215,0]],[box(.05,.02,.014),'#fff3dc',[0,.203,-.032]],[box(.044,.026,.018),'#f7f1e4',[0,.182,-.03]],[sph(.007),'#ff3b2f',[-.014,.229,-.034]],[sph(.007),'#ff3b2f',[.014,.229,-.034]],[cyl(.041,.039,.012,20),'#d9b34a',[0,.25,0]],[cyl(.036,.038,.055,20),'#1c2030',[0,.28,0]],[sph(.01),'#d8322f',[0,.314,0]],[box(.085,.05,.06),'#28324f',[0,.062,0]]]),
    arm:merge([[box(.024,.075,.028),'#8c1f2b',[0,-.03,0]],[cyl(.016,.019,.075,14),'#3a4150',[0,-.066,-.03],[Math.PI/2,0,0]],[cyl(.021,.021,.012,14),'#d9b34a',[0,-.066,-.066],[Math.PI/2,0,0]]]),wheel:merge([[cyl(.034,.034,.02,20),'#20242e',[0,0,0],[0,0,Math.PI/2]],[cyl(.02,.02,.022,14),'#d9b34a',[0,0,0],[0,0,Math.PI/2]],[box(.0225,.05,.006),'#f7f1e4']]),key:merge(key.map(a=>[...a]))}}
class Toy{constructor(k,x,z){this.k=k;this.pos=V(x,FLOOR,z);this.g=new T.Group();this.yaw=0;this.t=rnd(9);this.fire=rnd(1.5,.6);this.los=false;this.losT=rnd(.3);this.str=Math.random()<.5?-1:1;this.crit=2;this.vel=V(0,0,0);this.burst=0;const m=(g,p,mat=tinMat)=>{const o=new T.Mesh(g,mat);if(p)o.position.set(...p);this.g.add(o);return o};const lv=1+wave*.05;
  if(k==='tin'||k==='vet'){const K=KIT[k];m(K.body);this.arm=m(K.arm,[.0195,.05,0]);this.l=[m(K.leg,[-.0075,.0265,0]),m(K.leg,[.0075,.0265,0])];this.key=m(K.key,[0,.043,.01]);this.hp=(k==='vet'?125:70)*lv;this.sp=k==='vet'?.2:.16;this.range=k==='vet'?1.9:1.45;this.r=.025;this.pts=100+(k==='vet')*60;this.sh=.034}
  else if(k==='ball'){this.b=m(KIT.ball,[0,.018,0]);this.hp=38*lv;this.sp=.33+wave*.006;this.r=.02;this.pts=80;this.sh=.026}
  else if(k==='fly'){m(KIT.fly);this.rot=m(KIT.rot);this.hp=48*lv;this.sp=.24;this.range=1.5;this.r=.026;this.pts=130;this.sh=.035;this.alt=rnd(.24,.15)}
  else{const K=KIT.boss;m(K.body);this.arms=[m(K.arm,[-.066,.165,0]),m(K.arm,[.066,.165,0])];this.wh=[[-.05,.034,-.03],[.05,.034,-.03],[-.05,.034,.035],[.05,.034,.035]].map(p=>m(K.wheel,p));this.key=m(K.key,[0,.14,.035]);this.key.scale.setScalar(3);this.max=this.hp=(1500+wave*160)*[.7,1,1.25][diff];this.sp=.085;this.range=2.4;this.r=.075;this.pts=1500;this.sh=.11;this.crit=1.8;this.lob=3}
  this.shd=shadow(this.sh);scene.add(this.g,this.shd)}
 mid(){return this.pos.clone().setY(this.pos.y+(this.k==='boss'?.15:this.k==='ball'?.018:this.k==='fly'?0:.045))}
 parts(){const p=this.pos,o=(y,r,h)=>({p:V(p.x,p.y+y,p.z),r,h});switch(this.k){case'ball':return[o(.018,.02)];case'fly':return[o(0,.024)];case'boss':return[o(.06,.055),o(.135,.06),o(.225,.042,1),o(.28,.038,1)];default:return[o(.018,.015),o(.042,.02),o(.07,.0155,1),o(.086,.013,1)]}}
 update(dt){this.t+=dt;const eye=P.eye(),d=V(P.pos.x-this.pos.x,0,P.pos.z-this.pos.z),D=d.length();d.normalize();const m=this.mid();this.losT-=dt;if(this.losT<=0){this.losT=.22;this.los=D<this.range*1.25&&!blocked(m,eye)}
  const mv=V(0,0,0);let face=d;
  if(this.k==='fly'){const want=.55;if(D>want+.12)mv.copy(d);else if(D<want-.12)mv.copy(d).negate();mv.addScaledVector(V(-d.z,0,d.x),this.str*.7);if(Math.random()<dt*.35)this.str*=-1;this.pos.x+=mv.x*this.sp*dt;this.pos.z+=mv.z*this.sp*dt;this.pos.x=clamp(this.pos.x,-2.75,.75);this.pos.z=clamp(this.pos.z,-.7,3.5);const g=Math.min(.5,Math.max(at(this.pos.x,this.pos.z),FLOOR));this.pos.y+=(g+this.alt+Math.sin(this.t*2.2)*.02-this.pos.y)*Math.min(1,dt*3);this.rot.rotation.y+=dt*30}
  else{const hold=this.los&&D<(this.k==='boss'?.85:this.range*.8);if(this.k==='ball'||!hold)flowDir(this.pos.x,this.pos.z,mv);else if(this.k!=='boss'){mv.set(-d.z*this.str,0,d.x*this.str).multiplyScalar(this.burst?.25:.65);if(D<.35)mv.addScaledVector(d,-.6);if(Math.random()<dt*.5)this.str*=-1}if(this.k==='ball'&&this.los&&D<.6)mv.copy(d);if(!this.los)face=mv.lengthSq()>.01?mv:d;
    for(const o of enemies)if(o!==this&&o.k!=='fly'){const ex=this.pos.x-o.pos.x,ez=this.pos.z-o.pos.z,q=Math.hypot(ex,ez),w=this.r+o.r+.014;if(q<w&&q>1e-5){mv.x+=ex/q*(1-q/w)*2;mv.z+=ez/q*(1-q/w)*2}}
    this.vel.lerp(mv.multiplyScalar(this.sp),Math.min(1,dt*7));const ok=(x,z)=>at(x,z)<.02&&(this.k==='boss'||(at(x+.012,z)<.02&&at(x-.012,z)<.02&&at(x,z+.012)<.02&&at(x,z-.012)<.02)),nx=this.pos.x+this.vel.x*dt,nz=this.pos.z+this.vel.z*dt,stuck=!ok(this.pos.x,this.pos.z);let bl=0;if(stuck||ok(nx,this.pos.z))this.pos.x=nx;else bl=1;if(stuck||ok(this.pos.x,nz))this.pos.z=nz;else bl=1;if(bl&&hold)this.str*=-1;this.pos.x=clamp(this.pos.x,-2.8,.86);this.pos.z=clamp(this.pos.z,-.8,3.61);this.pos.y=FLOOR}
  const ty=Math.atan2(-face.x,-face.z);let dy=ty-this.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));this.yaw+=dy*Math.min(1,dt*(this.k==='boss'?2.5:8));
  const v=this.vel.length();if(this.l){const s=Math.sin(this.t*17)*Math.min(1,v*8)*.75;this.l[0].rotation.x=s;this.l[1].rotation.x=-s;this.g.rotation.z=Math.sin(this.t*8.5)*Math.min(1,v*8)*.07;this.key.rotation.z+=dt*5;this.arm.rotation.x=this.los?Math.atan2(eye.y-.058-FLOOR,D):-.7}
  if(this.b){this.b.rotation.x-=v*dt/.018;if(this.los&&D<.5&&(this.t%.24)<dt)SFX.tick();if(D<.062){this.die(true);boom(this.mid(),.16,38,false);return}}
  if(this.wh){for(const w of this.wh)w.rotation.x-=v*dt/.034;this.key.rotation.z+=dt*4;for(const a of this.arms)a.rotation.x+=((this.los?-.05:.25)-a.rotation.x)*dt*4;$('boss').style.setProperty('--p',this.hp/this.max*100+'%');$('boss').lastChild.style.setProperty('--p',Math.max(0,this.hp/this.max*100)+'%');this.lob-=dt;if(this.lob<0&&D<2.6){this.lob=rnd(4.5,3);for(let i=0;i<3;i++){const b=bombG(),t=.95;b.position.copy(m).setY(.3);scene.add(b);const tx=P.pos.x+P.vel.x*.5+rnd(.16,-.16)*i,tz=P.pos.z+P.vel.z*.5+rnd(.16,-.16)*i;bombs.push({m:b,v:V((tx-m.x)/t,.17,(tz-m.z)/t),t:1.5+i*.15,mine:false})}SFX.jump()}}
  if(this.range&&this.los&&D<this.range){this.fire-=dt;if(this.fire<=0){if(!this.burst)this.burst=this.k==='boss'?7:this.k==='vet'?4:this.k==='fly'?2:3;this.burst--;this.shoot(m,eye,D);this.fire=this.burst?(this.k==='boss'?.11:.17):rnd(2.3,1.2)*[1.4,1,.72][diff]}}
  if(this.hitT>0){this.hitT-=dt;this.g.scale.setScalar(1+this.hitT*.9)}
  this.g.position.copy(this.pos);this.g.rotation.y=this.yaw;const g=Math.max(FLOOR,Math.min(at(this.pos.x,this.pos.z),this.pos.y));this.shd.position.set(this.pos.x,(this.k==='fly'?g:FLOOR)+.0015,this.pos.z)}
 shoot(m,eye,D){const s=V(-Math.sin(this.yaw),0,-Math.cos(this.yaw)),o=m.clone().addScaledVector(s,this.r+.02);if(this.k==='boss'){const q=this.burst%2?-1:1;o.x+=Math.cos(this.yaw)*.066*q;o.z-=Math.sin(this.yaw)*.066*q;o.y=.1+FLOOR}const spd=1.05+diff*.2,t=D/spd,e=.055*[1.5,1,.6][diff]*(D+.25),aim=eye.clone().add(V(P.vel.x*t*.55+rnd(e,-e),rnd(e*.6,-e*.8)-.008,P.vel.z*t*.55+rnd(e,-e)));let b=shots.find(q=>!q.on);if(!b){b={m:new T.Mesh(cyl(.0024,.0024,.022,6),new T.MeshBasicMaterial({color:'#ff7a4d'}))};scene.add(b.m);shots.push(b)}b.on=true;b.v=aim.sub(o).normalize().multiplyScalar(spd);b.m.position.copy(o);b.m.quaternion.setFromUnitVectors(V(0,1,0),b.v.clone().normalize());b.m.visible=true;b.l=3;b.d=this.k==='boss'?9:this.k==='vet'?11:9;SFX.tin(o);spark(o,2,['#ffdf8f'],.1,.15)}
 die(silent){const i=enemies.indexOf(this);if(i<0)return;enemies.splice(i,1);scene.remove(this.g,this.shd);const p=this.mid();spark(p,this.k==='boss'?130:26,this.k==='ball'?['#7a3aa0','#ffc24b','#c79be0']:['#d9b34a','#c9302c','#9aa3b0','#fff3dc','#2b3f73'],this.k==='boss'?.9:.45,1.1);if(!silent)SFX.clank(p);if(this.k==='boss'){boom(p,.05,0,false);$('boss').hidden=true}}}
function damage(e,d,head,p){if(!enemies.includes(e))return false;e.hp-=d;e.hitT=.09;spark(p,4,['#fff3dc','#d9b34a'],.2,.3);if(e.hp>0)return false;e.die();kills++;P.streak++;const pts=Math.round((e.pts+(head?50:0))*[.7,1,1.5][diff]);score+=pts;pop((head?'Headshot +':'+')+pts);SFX.kill();if(e.k==='ball')boom(e.mid(),.12,55,true);if(P.streak%10===0){P.planes++;$('air').hidden=false;banner('Paper planes ready',TOUCH?'Tap the gold button':'Press F',2)}
  if(e.k==='boss'){drop(e.pos,'hp');drop(e.pos.clone().add(V(.08,0,0)),'ammo')}else if(Math.random()<.2)drop(e.pos,Math.random()<.62?'ammo':'hp');hud();return true}
function updShots(dt){for(const b of shots)if(b.on){const p=b.m.position;b.l-=dt;p.addScaledVector(b.v,dt);const e=P.eye(),dy=p.y-P.pos.y;if(Math.hypot(p.x-e.x,p.z-e.z)<.017&&dy>0&&dy<.068){b.on=false;hurt(b.d,p.clone().addScaledVector(b.v,-.3))}else if(b.l<0||p.y<FLOOR||p.y<at(p.x,p.z)||p.x>.9||p.x<-2.86||p.z<-.84||p.z>3.66){b.on=false;spark(p,3,['#ff7a4d','#fff3dc'],.12,.25)}if(!b.on)b.m.visible=false}}
const GATES=[[-2.4,3.42],[-2.72,-.3],[-1.95,-.68],[.7,.1],[.35,-.62],[.74,1.65],[-2.3,1.0],[.72,3.45],[-1.1,3.45],[-.3,-.6]];
function spawn(k){const s=GATES.map(([x,z])=>({x,z,d:Math.hypot(x-P.pos.x,z-P.pos.z)})).filter(g=>g.d>1.1);const q=s.length?s[Math.random()*s.length|0]:{x:-2.4,z:3.4},[x,z]=npos(nearNav(q.x+rnd(.12,-.12),q.z+rnd(.12,-.12))),e=new Toy(k,x,z);if(k==='fly')e.pos.y=.3;enemies.push(e);spark(e.mid(),12,['#fff3dc','#c9a27a'],.2,.5);if(k==='boss'){$('boss').hidden=false}return e}
function nextWave(){wave++;const n=3+Math.round(wave*1.9),l=[];for(let i=0;i<n;i++){const r=Math.random();l.push(wave>=2&&r<.2?'ball':wave>=3&&r<.38?'fly':wave>=4&&r<.38+Math.min(.4,wave*.05)?'vet':'tin')}if(wave%5===0)l.unshift('boss');toSpawn=l;spawnT=1.6;SFX.wave();banner('Wave '+wave,wave%5===0?'Captain Cracker is coming. Aim for his face.':wave===2?'New: rolling baubles. Shoot them before they reach you.':wave===3?'New: whirligigs. Look up.':wave===1?'They come from the doors.':'',2.8);hud()}

/* ---------- screen ---------- */
const hudGun=()=>{const w=WEP[P.w],a=P.am[P.w];$('gn').textContent=w.n;$('am').textContent=P.rel?'Loading':a.m+' / '+a.r;$('nade').textContent='Bomb '+P.bombs},hud=()=>{$('wv').textContent='Wave '+wave;$('sc').textContent=score.toLocaleString()+' points'};
let banT,popT;function banner(a,b='',s=2){const e=$('ban');e.textContent=a;if(b){const m=document.createElement('small');m.textContent=b;e.append(m)}e.style.opacity=1;clearTimeout(banT);banT=setTimeout(()=>e.style.opacity=0,s*1000)}
function pop(t){$('pop').textContent=t;clearTimeout(popT);popT=setTimeout(()=>$('pop').textContent='',900)}
let hmT=0;function hm(k,dead){hmT=.16;$('x').lastElementChild.style.setProperty('--hm',dead?'#ff4b3e':k>1?'#ffc24b':'#ffffff')}
const rc=$('radar').getContext('2d');let mapC;
function drawMap(){mapC=document.createElement('canvas');mapC.width=A.w;mapC.height=A.h;const x=mapC.getContext('2d'),d=x.createImageData(A.w,A.h);for(let i=0;i<H.length;i++){const v=H[i]>.02;d.data.set(v?[255,243,220,H[i]>.1?210:110]:[60,80,120,70],i*4)}x.putImageData(d,0,0)}
function radar(){const S=224,k=S/2/1.35;rc.clearRect(0,0,S,S);rc.save();rc.translate(S/2,S/2);rc.rotate(P.yaw);rc.scale(k,k);rc.translate(-P.pos.x,-P.pos.z);rc.imageSmoothingEnabled=false;rc.drawImage(mapC,A.x0,A.z0,A.w*A.cell,A.h*A.cell);rc.restore();const put=(p,c,r)=>{let x=p.x-P.pos.x,z=p.z-P.pos.z,cs=Math.cos(P.yaw),s=Math.sin(P.yaw),a=(x*cs-z*s)*k,b=(x*s+z*cs)*k,l=Math.hypot(a,b);if(l>S/2-14){a*=(S/2-14)/l;b*=(S/2-14)/l}rc.fillStyle=c;rc.beginPath();rc.arc(S/2+a,S/2+b,r,0,7);rc.fill()};for(const q of drops)put(q.m.position,'#7fe0c4',6);for(const e of enemies)put(e.pos,'#ff4b3e',e.k==='boss'?13:8);rc.fillStyle='#ffc24b';rc.beginPath();rc.moveTo(S/2,S/2-13);rc.lineTo(S/2+9,S/2+9);rc.lineTo(S/2-9,S/2+9);rc.fill()}
function screen(dt){$('hp').firstChild.style.width=Math.max(0,P.hp)+'%';$('hp').firstChild.style.background=P.hp<35?'#ff4b3e':'';const h=$('hurt');h.style.opacity=Math.max(P.hp<35?.45:0,h.style.opacity-dt*1.4);hmT-=dt;$('x').lastElementChild.style.opacity=hmT>0?1:0;P.hitT=(P.hitT||0)-dt;const D=$('dir');D.style.opacity=clamp(P.hitT,0,1);if(P.hitT>0)D.style.transform=`rotate(${P.yaw-P.hitA}rad)`;
  const w=WEP[P.w],sc=w.scope&&P.ads>.8,g=8+(P.ads>.7?2:w.spread*330*(1+Math.hypot(P.vel.x,P.vel.z)))+P.kick*7,i=$('x').children;$('scope').hidden=!sc;i[0].style.left=-g-9+'px';i[1].style.left=g+'px';i[2].style.top=-g-9+'px';i[3].style.top=g+'px';radar()}
function drawView(dt){const w=WEP[P.w],a=P.ads;view.g.forEach((m,i)=>m.visible=i===P.w&&!(w.scope&&a>.8));const r=view.root,b=P.gnd?Math.min(1,Math.hypot(P.vel.x,P.vel.z)*3)*(1-a*.85):0,por=vcam.aspect<1;const X=por?.15:.3,rl=P.rel?Math.sin(clamp(1-P.rel/w.rel,0,1)*Math.PI):0;
  r.position.set(X*(1-a)+Math.cos(P.bob)*.012*b,-.235*(1-a)-(w.scope?.1:.098)*a+Math.abs(Math.sin(P.bob))*.012*b-rl*.16-(P.eq||0)*.7,-.58+P.kick*.07+a*.1);r.rotation.set(P.kick*.09+rl*.55-(P.run?.25:0),(1-a)*.06+(P.run?.35:0),rl*.5);
  if(view.flT>0){view.flT-=dt;view.fl.position.set(0,.01,[-.6,-.52,-.86][P.w]);view.fl.rotation.z=rnd(6);view.fl.scale.setScalar(rnd(1.3,.7));if(view.flT<=0)view.fl.visible=false}}

/* ---------- controls ---------- */
let sens=1;const look=(dx,dy,k)=>{const z=1+P.ads*(WEP[P.w].zoom-1)*.8;P.yaw-=dx*k*sens/z;P.pitch=clamp(P.pitch-dy*k*sens/z,-1.4,1.4)};
function controls(){
  let sid=null,sx=0,sy=0;const lookP=new Map(),st=$('stick'),kn=st.firstChild;
  cv.addEventListener('pointerdown',e=>{if(state!=='play')return;audio();if(e.pointerType==='mouse'){try{const p=cv.requestPointerLock?.();p?.catch?.(()=>{})}catch{}if(e.button===2)P.adsOn=true;else inp.fire=true;lookP.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture?.(e.pointerId);return}
    e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch{}if(e.clientX<innerWidth*.45&&sid===null){sid=e.pointerId;sx=e.clientX;sy=e.clientY;st.style.left=sx+'px';st.style.top=sy+'px';st.style.bottom='auto'}else lookP.set(e.pointerId,[e.clientX,e.clientY])});
  addEventListener('pointermove',e=>{if(state!=='play')return;if(e.pointerType==='mouse'){if(document.pointerLockElement===cv)look(e.movementX,e.movementY,.0024);else{const l=lookP.get('m')||[e.clientX,e.clientY];look(e.clientX-l[0],e.clientY-l[1],.0042);lookP.set('m',[e.clientX,e.clientY])}return}
    if(e.pointerId===sid){let x=(e.clientX-sx)/50,y=(e.clientY-sy)/50;const l=Math.hypot(x,y);inp.run=l>1.25&&y<-.8;if(l>1){x/=l;y/=l}inp.x=x;inp.y=-y;kn.style.transform=`translate(${x*42}px,${y*42}px)`;return}const l=lookP.get(e.pointerId);if(l){look(e.clientX-l[0],e.clientY-l[1],.0062);l[0]=e.clientX;l[1]=e.clientY}});
  const up=e=>{if(e.pointerType==='mouse'){if(e.button===2)P.adsOn=false;else inp.fire=false;return}if(e.pointerId===sid){sid=null;inp.x=inp.y=0;inp.run=false;kn.style.transform='';st.style.left=st.style.top=st.style.bottom=''}lookP.delete(e.pointerId);if(fid===e.pointerId){fid=null;inp.fire=false;$('fire').classList.remove('on')}};
  let fid=null;addEventListener('pointerup',up);addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  // the fire button also steers, so one thumb can shoot and aim
  $('fire').addEventListener('pointerdown',e=>{e.preventDefault();audio();fid=e.pointerId;inp.fire=true;$('fire').classList.add('on');lookP.set(e.pointerId,[e.clientX,e.clientY])});
  const tap=(i,f)=>$(i).addEventListener('pointerdown',e=>{e.preventDefault();audio();if(state==='play')f();lookP.set(e.pointerId,[e.clientX,e.clientY])});
  tap('jump',()=>inp.jump=true);tap('rel',reload);tap('nade',throwBomb);tap('swap',()=>equip((P.w+1)%3));tap('ads',()=>{P.adsOn=!P.adsOn;$('ads').classList.toggle('on',P.adsOn)});tap('air',callPlanes);
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(state==='play'){if([' ','arrowup','arrowdown'].includes(k))e.preventDefault();if(!keys[k]){if(k==='r')reload();if(k==='g')throwBomb();if(k==='f')callPlanes();if(k==='q')equip((P.w+1)%3);if('123'.includes(k)&&k)equip(+k-1);if(k==='p'||k==='escape')pause()}}keys[k]=true});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
  cv.addEventListener('wheel',e=>{e.preventDefault();if(state==='play'&&!P.eq)equip((P.w+(e.deltaY>0?1:2))%3)},{passive:false});
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv&&P.locked)pause();P.locked=document.pointerLockElement===cv});
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause()});document.addEventListener('visibilitychange',()=>document.hidden&&pause());
  $('pause').onclick=pause;$('res').onclick=()=>{audio();menu(false);state='play'};$('quit').onclick=()=>toMenu();
  $('sens').value=sens=store.get('tib-sens',1);$('sens').oninput=e=>{sens=+e.target.value;store.set('tib-sens',sens)};$('snd').checked=store.get('tib-snd',true);$('snd').onchange=e=>{store.set('tib-snd',e.target.checked);if(master)master.gain.value=e.target.checked?.5:0};
  for(const b of $('go').children)b.onclick=()=>start(+b.dataset.d)}
const HOW=TOUCH?'Left thumb moves, push it far to run. Right thumb looks. The Fire button aims too when you drag it. Turn your phone sideways for a wider view.':'W A S D to move, Shift to run, Space to jump. Mouse aims, right button zooms. R loads, G throws a bomb, 1 2 3 change weapons, P pauses.';
function menu(on){$('menu').hidden=!on;$('play').hidden=on&&state!=='pause';$('pads').hidden=!TOUCH}
function toMenu(t='Two inch battle',p="Everyone's asleep. The wind-up toys are not. Hold the dining room floor."){state='menu';$('mt').textContent=t;const b=store.get('tib-best',0);$('mp').textContent=p+(b?' Best score: '+b.toLocaleString()+'.':'');$('go').hidden=false;$('go2').hidden=true;$('how').hidden=false;$('how').textContent=HOW;$('opt').hidden=false;menu(true);$('ban').style.opacity=0}
function pause(){if(state!=='play')return;state='pause';inp.fire=false;inp.x=inp.y=0;document.exitPointerLock?.();$('mt').textContent='Paused';$('mp').textContent='Wave '+wave+', '+score.toLocaleString()+' points.';$('go').hidden=true;$('go2').hidden=false;menu(true)}
function over(){const b=store.get('tib-best',0),n=score>b;if(n)store.set('tib-best',score);document.exitPointerLock?.();inp.fire=false;SFX.clank(P.pos);toMenu(n&&b?'New best!':'Toy box closed',`You reached wave ${wave}, broke ${kills} toys and scored ${score.toLocaleString()}.`)}
function clear(){for(const e of[...enemies]){scene.remove(e.g,e.shd)}enemies.length=0;for(const b of bombs)scene.remove(b.m);bombs.length=0;for(const d of drops)scene.remove(d.m);drops.length=0;for(const s of shots){s.on=false;s.m.visible=false}for(const p of planesT)scene.remove(p.m);planesT.length=0;$('boss').hidden=true}
function start(d){audio();diff=d;clear();Object.assign(P,{yaw:.25,pitch:0,hp:100,since:9,gnd:true,w:0,cool:0,rel:0,ads:0,adsOn:false,bombs:3,kick:0,streak:0,planes:0,inv:1.5,eq:.3});P.pos.set(-.95,FLOOR,2.25);P.vel.set(0,0,0);P.am=WEP.map(w=>({m:w.mag,r:w.res}));score=kills=wave=0;$('air').hidden=true;$('ads').classList.remove('on');$('hurt').style.opacity=0;state='play';menu(false);breakT=0;hudGun();nextWave();cv.focus({preventScroll:true})}

/* ---------- frame ---------- */
function sim(dt){time+=dt;U.time.value=time;player(dt);if(state!=='play')return;flowT-=dt;if(flowT<=0){flowT=.35;runFlow()}
  for(const e of[...enemies]){e.update(dt);if(state!=='play')return}updShots(dt);if(state!=='play')return;updBombs(dt);updPlanes(dt);fx(dt);
  lowT-=dt;if(lowT<=0){lowT=3;if(P.am[0].m+P.am[0].r<45&&!drops.some(q=>q.k==='ammo')){const a=rnd(6.28),[x,z]=npos(nearNav(P.pos.x+Math.cos(a)*.45,P.pos.z+Math.sin(a)*.45));drop(V(x,0,z),'ammo');pop('Ammo dropped nearby')}}
  spawnT-=dt;const cap=5+Math.min(5,wave>>1);if(toSpawn.length&&spawnT<=0&&enemies.length<cap){spawn(toSpawn.shift());spawnT=rnd(1.3,.5)}
  if(!toSpawn.length&&!enemies.length){if(breakT<=0){breakT=5;if(wave){score+=wave*100;hud();banner('Wave cleared','+'+wave*100+' points. Supplies on the floor.',2.6);const[x,z]=npos(nearNav(-1.2,1.35));drop(V(x,0,z),'ammo');const[a,b]=npos(nearNav(-.5,.8));drop(V(a,0,b),'hp')}}breakT-=dt;if(breakT<=0)nextWave()}
  shake*=Math.exp(-dt*6);music();screen(dt);drawView(dt)}
function aim(dt){if(state==='menu'){time+=dt;U.time.value=time;const a=time*.07;cam.position.set(-1.0+Math.cos(a)*.62,.12+Math.sin(a*.7)*.03,1.55+Math.sin(a)*.62);cam.lookAt(-.8,.06,1.3);cam.fov=62;cam.updateProjectionMatrix();return}
  const w=WEP[P.w],e=P.eye(),b=P.gnd?Math.min(1,Math.hypot(P.vel.x,P.vel.z)*3):0;cam.position.set(e.x,e.y+Math.abs(Math.sin(P.bob))*.0022*b,e.z);cam.rotation.set(P.pitch+rnd(shake,-shake)*.03,P.yaw+rnd(shake,-shake)*.03,rnd(shake,-shake)*.03);const base=cam.aspect<1?84:68,f=2*Math.atan(Math.tan(base*Math.PI/360)/(1+P.ads*(w.zoom-1)))*180/Math.PI+(P.run?4:0);if(Math.abs(cam.fov-f)>.05){cam.fov=f;cam.updateProjectionMatrix()}}
function draw(){ren.clear();ren.render(scene,cam);if(state==='play'||state==='pause'){ren.clearDepth();ren.render(vscene,vcam)}}
let last=0,slow=0,dpr=1;
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000||0;last=t;if(window.__hold)return;const dt=Math.min(.045,raw);if(state==='play')sim(dt);aim(dt);draw();
  if(raw>.03&&raw<.3)slow++;else slow=Math.max(0,slow-.6);if(slow>70&&dpr>.85){dpr=Math.max(.85,dpr*.8);slow=0;size()}}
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
async function boot(){let got=0;const on=n=>{got+=n;$('bar').firstChild.style.width=Math.min(100,got/8344054*100)+'%'};
  const[info,mj,ar,...tex]=await Promise.all([get('room.json','json',on),get('mesh.json','json',on),get('arena.json','json',on),...[0,1,2].map(i=>get(`tex${i}.jpg`,'blob',on))]);$('lt').textContent='Waking up the toys';
  A=ar;const AL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';H=new Float32Array(A.w*A.h);A.rows.forEach((r,j)=>{for(let i=0;i<A.w;i++)H[j*A.w+i]=AL.indexOf(r[i])*A.unit});
  ren=new T.WebGLRenderer({canvas:cv,antialias:(devicePixelRatio||1)<2,powerPreference:'high-performance'});ren.autoClear=false;dpr=Math.min(devicePixelRatio||1,1.75);
  scene=new T.Scene();scene.background=new T.Color('#141a2b');cam=new T.PerspectiveCamera(68,1,.006,14);cam.rotation.order='YXZ';makeShadowTex();
  const s=atob(mj.b64),u8=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u8[i]=s.charCodeAt(i);const bin=u8.buffer,lo=info.lo,sp=info.span;
  for(let k=0;k<info.parts.length;k++){const p=info.parts[k],g=new T.BufferGeometry(),q=new Uint16Array(bin,p.off+p.nf*12,p.nv*3),v=new Float32Array(p.nv*3);for(let i=0;i<v.length;i++)v[i]=q[i]/65535*sp[i%3]+lo[i%3];g.setIndex(new T.BufferAttribute(new Uint32Array(bin,p.off,p.nf*3),1));g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bin,p.off+p.nf*12+p.nv*6,p.nv*2),2,true));
    const im=new Image();im.src=URL.createObjectURL(tex[k]);await im.decode();let src=im;const mx=ren.capabilities.maxTextureSize;if(im.width>mx){src=document.createElement('canvas');src.width=src.height=mx;src.getContext('2d').drawImage(im,0,0,mx,mx)}const t=new T.Texture(src);t.flipY=false;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());t.needsUpdate=true;
    const m=new T.Mesh(g,nightify(new T.MeshBasicMaterial({map:t})));m.frustumCulled=false;scene.add(m)}
  // stand-ins for what the scanner could not see: floor under furniture and patio glass
  const fl=new T.Mesh(new T.PlaneGeometry(3.8,4.6),nightify(new T.MeshBasicMaterial({color:'#5f4d3d'})));const wt=new T.DataTexture(new Uint8Array([255,255,255]),1,1,T.RGBFormat);wt.needsUpdate=true;fl.material.map=wt;fl.rotation.x=-Math.PI/2;fl.position.set(-.97,.0035,1.4);scene.add(fl);
  const gl=new T.Mesh(new T.PlaneGeometry(1.62,2.05),new T.MeshBasicMaterial({color:'#0d1526'}));gl.rotation.y=-Math.PI/2;gl.position.set(1.075,1.03,2.13);scene.add(gl);
  scene.add(new T.HemisphereLight('#aebcf0','#6b5140',.72));for(const[c,i,x,y,z]of[['#ff9a45',1,-1.2,.75,-.35],['#ffc88a',.95,-.8,.75,3.1],['#6fb0e8',.4,-2.25,.9,2.4]]){const l=new T.PointLight(c,i,5,1.2);l.position.set(x,y,z);scene.add(l)}flashL=new T.PointLight('#ffc36b',0,.6,1.5);scene.add(flashL);
  buildArena();buildNav();kits();initFx();buildGuns();drawMap();
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,.09,-.07,.006,-.07,0,0,-.05, 0,0,.09,.07,.006,-.07,0,0,-.05, 0,0,.09,0,-.022,-.06,0,0,-.05]),3));planeG=pg;planeM=new T.MeshBasicMaterial({color:'#f4f0e2',side:T.DoubleSide});
  P.am=WEP.map(w=>({m:w.mag,r:w.res}));document.body.classList.toggle('touch',TOUCH);controls();
  // a few toys on parade behind the title
  for(const[k,x,z,y]of[['tin',-.86,1.27,.4],['vet',-.8,1.22,.2],['tin',-.72,1.27,-.2]]){const e=new Toy(k,x,z);e.g.position.copy(e.pos);e.g.rotation.y=y;e.shd.position.set(x,FLOOR+.0015,z);enemies.push(e)}
  size();new ResizeObserver(size).observe(cv);$('ld').hidden=true;toMenu();requestAnimationFrame(loop)}
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
window.__g={P,inp,enemies,shots,sim,aim,draw,start,spawn,nav:()=>nav,at,blocked,WEP,runFlow,callPlanes,equip,throwBomb,get s(){return{state,wave,score,kills,time,left:toSpawn.length}},setWave(n){wave=n}};
boot().catch(e=>{console.error(e);$('lt').textContent='The game could not load on this device. Reload to try again.'});
}
