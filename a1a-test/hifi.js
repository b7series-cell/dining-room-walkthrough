'use strict';
/* Stereo sound pack player: recorded-style loops for the car and the beach, one-shots for everything else.
   Until the files arrive (or if they can't load) the game keeps using its simple built-in sounds. */
const HF=(()=>{
const ON=[850,1500,2300,3300,4600,6200],OFF=[1500,2700,4300],BED=['road','wind','skid','ocean','day','night'],ONE=['pops','cash','ding','bad','tap','ratchet','bump','plop','sad','yum','growl','boost','honk','rocket','door','hit','whoosh','screech','scrib'];
let ac,out,fx,B={},M={},on=[],off=[],bed={},mus,musG,intS=null,intG=null,hush=0,engG,engF,rpm=850,load=0,lastR=0,cutT=0,ready=false,begun=false,flut=0,wantTop=null,mv=0;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),to=(p,v,t)=>p.setTargetAtTime(v,ac.currentTime,t);
let OFF_=null,preP=null;const get=async n=>{if(B[n])return;const r=await fetch('snd/'+n+'.m4a?v='+(n==='intro'?5:n==='music'?5:1));if(!r.ok)throw Error(n);const a=await r.arrayBuffer();B[n]=await new Promise((k,e)=>{const p=(ac||OFF_).decodeAudioData(a,k,e);p?.catch?.(e)})};
const all=()=>[...ON.map(r=>get('e_on_'+r)),...OFF.map(r=>get('e_off_'+r)),...BED.map(get),...ONE.map(get),get('music'),get('intro')];
function pre(){return preP||(preP=(async()=>{try{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!O)return;OFF_=new O(2,48000,48000);M=await(await fetch('snd/loops.json?v=5')).json();await Promise.all(all())}catch(e){console.warn('Sound will load later',e&&e.message)}})())}
function loop(n,dst){const s=ac.createBufferSource(),g=ac.createGain(),m=M[n];s.buffer=B[n];s.loop=true;s.loopStart=m[0];s.loopEnd=m[1];g.gain.value=0;s.connect(g).connect(dst);s.start(0,m[0]+Math.random()*(m[1]-m[0])*.9);return{s,g:g.gain,r:s.playbackRate}}
async function load_(ctx,dst,done){if(begun)return;begun=true;ac=ctx;
  try{out=ac.createGain();out.gain.value=1;out.connect(dst);fx=ac.createGain();fx.gain.value=.8;fx.connect(out);M=await(await fetch('snd/loops.json?v=5')).json();
    if(preP)await preP;await Promise.all(all());
    engG=ac.createGain();engG.gain.value=0;engF=ac.createBiquadFilter();engF.type='highshelf';engF.frequency.value=2400;engF.gain.value=0;engF.connect(engG).connect(out);
    on=ON.map(r=>Object.assign(loop('e_on_'+r,engF),{b:r}));off=OFF.map(r=>Object.assign(loop('e_off_'+r,engF),{b:r}));for(const n of BED)bed[n]=loop(n,out);
    mus=loop('music',out);musG=mus.g;ready=true;if(wantTop!==null)top();done&&done()}
  catch(e){console.warn('Sound pack not loaded, using simple sounds.',e&&e.message)}}
// each layer is pitched to the current revs and blended with its neighbour, louder power layers under throttle
function blend(L,r,g){let i=0;while(i<L.length-2&&r>L[i+1].b)i++;const a=L[i],b=L[i+1],k=cl(Math.log(r/a.b)/Math.log(b.b/a.b),0,1);for(const l of L){const w=l===a?Math.cos(k*Math.PI/2):l===b?Math.sin(k*Math.PI/2):0;to(l.g,w*g,.035);if(w>0)to(l.r,cl(r/l.b,.4,2.2),.03)}}
function rev(r,ld,vol){flut+=(Math.random()-.5)*.5;flut*=.9;const q=r*(1+flut*.006);blend(on,q,Math.sqrt(cl(ld,0,1)));blend(off,q,Math.sqrt(1-cl(ld,0,1))*.8);to(engG.gain,vol,.07);to(engF.gain,-5+ld*6,.08)}
let gear=0,gT=0;function engine(v,thr,skid,live){if(!ready)return false;const gn=ac.currentTime;if(gn>gT){if(gear<3&&v>[9.5,21,33][gear]){gear++;gT=gn+1.1}else if(gear>0&&v<[5,12,24][gear-1]){gear--;gT=gn+.9}}const g=cl(gear===0?v/9.5:gear===1?.40+(v-9.5)/11.5*.55:gear===2?.50+(v-21)/12*.45:.60+(v-33)/26*.45,.12,1.04),want=900+g*4900,n=ac.currentTime;
  if(live&&lastR-want>900&&n>cutT+5){cutT=n;if(thr>.6)play('pops',.35)}lastR=want;rpm+=(want+(v<2&&thr>.3?700:0)-rpm)*.16;const cut=n-cutT<.13?.15:1;load+=((thr>.05?.35+.65*cl(thr,0,1):0)*cut-load)*.22;
  rev(rpm,load,live?.42+.34*load:0);to(bed.skid.g,live?cl(skid,0,1)*.42:0,.05);to(bed.skid.r,.92+cl(v/60,0,.3),.1);to(bed.road.g,live?cl(v/34,0,1)**1.3*.30:0,.12);to(bed.road.r,.75+cl(v/60,0,.6),.12);to(bed.wind.g,live?cl((v-5)/38,0,1)**1.5*.55:0,.2);return true}
function cine(show,k){if(!ready)return false;rev(1500+k*2900,.8,show?.45:0);return true}
// x is metres east; the surf gets louder toward A1A. nt is 0 by day and 1 at night
function world(x,nt,live){if(!ready)return;const s=cl((x+60)/560,0,1);to(bed.ocean.g,(.05+.75*s*s)*(live?1:.6),.5);to(bed.day.g,(1-nt)*.5*(live?1:.5),.8);to(bed.night.g,nt*.55*(live?1:.5),.8)}
const GI=.62,GL=.25;function music(v){mv=v;if(!ready)return false;if(intG)to(intG,v*GI,.25);to(musG,ac.currentTime<hush?0:v*GL,.25);return true}
function play(n,v=1,rate=1){if(!ready||!B[n])return false;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=B[n];s.playbackRate.value=rate*(1+(Math.random()-.5)*.05);g.gain.value=v;s.connect(g).connect(fx);s.start();return true}
// the intro has its own song, cut to the shots. The driving tune starts from the top once it is over
function tune(at){const g=ac.createGain(),s=ac.createBufferSource();s.buffer=B.music;s.loop=true;s.loopStart=M.music[0];s.loopEnd=M.music[1];g.gain.value=0;s.connect(g).connect(out);s.start(at,M.music[2]??M.music[0]);try{mus.s.stop(at)}catch{}mus={s,g:g.gain};musG=g.gain;hush=at;g.gain.setValueAtTime(0,at);g.gain.setTargetAtTime(mv*GL,at,.05)}
function stopTop(t){if(!intS)return;const s=intS,g=intG;intS=intG=null;g.cancelScheduledValues(ac.currentTime);g.setTargetAtTime(0,ac.currentTime,t);s.stop(ac.currentTime+t*7)}
let topT=0;function top(){if(!ready){wantTop=ac?ac.currentTime:0;return}const late=wantTop===null?0:ac.currentTime-wantTop;wantTop=null;stopTop(.02);if(late>B.intro.duration-4){tune(ac.currentTime+.05);return}const g=ac.createGain(),s=ac.createBufferSource();s.buffer=B.intro;g.gain.value=Math.max(mv,.75)*GI;s.connect(g).connect(out);s.start(0,late);topT=ac.currentTime-late;intS=s;intG=g.gain;hush=1e9;to(musG,0,.03)}
// skipped: fade out and start driving music now. Watched to the end: let the last chord ring first
function topEnd(skip){wantTop=null;if(!ready)return;if(skip||!intS){stopTop(.12);tune(ac.currentTime+.35)}else tune(ac.currentTime+2.6)}
return{at:()=>intS&&ac&&ac.state==='running'?Math.max(0,ac.currentTime-topT-(ac.outputLatency||ac.baseLatency||0)):null,pre,load:load_,top,topEnd,engine,cine,world,music,play,get ready(){return ready}}})();
