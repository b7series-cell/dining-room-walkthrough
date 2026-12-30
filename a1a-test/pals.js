'use strict';
// The people John picks up, and Bentley. Each file holds a seated figure for the car and a standing one for the curb.
const PALS=(()=>{const L={},ALL=['nadia','laura','blair','bentley'];let hairT,mats;
  // hair that blows: roots stay put, tips stream back, lift and flutter. uv.y runs from 1 at the root to 0 at the tip.
  const wind={w:{value:0},t:{value:0}};
  const blow=(m,k)=>{const old=m.onBeforeCompile;m.onBeforeCompile=s=>{old&&old(s);s.uniforms.uWd=wind.w;s.uniforms.uTm=wind.t;s.vertexShader='uniform float uWd;uniform float uTm;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {// whole locks move together: neighbours share the same slow wave, only the tips travel, and nothing buzzes
    float tp=smoothstep(.10,1.,1.-uv.y);tp*=tp*.55+.45;float ph=position.x*7.+position.y*5.;float g=.80+.20*sin(uTm*.9);
    float s1=sin(uTm*2.1+ph),s2=sin(uTm*3.1-position.z*8.+ph*.6);
    vec3 d=vec3(s1*.26,.20+s2*.16,-.72+.12*s1)*g+normal*vec3(.16,.20,.10);transformed+=d*tp*uWd*${k.toFixed(3)};}`)};const ck=m.customProgramCacheKey;m.customProgramCacheKey=()=>'blow'+k+(old?old.toString().length+ck.call(m):'');return m};
  const mat=()=>mats||(mats=(()=>{const glow=(m,k)=>{m.onBeforeCompile=s=>{s.uniforms.uT=TOWN.U.sun;s.fragmentShader='uniform vec3 uT;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uT*'+k.toFixed(2)+';')};m.customProgramCacheKey=()=>'pal'+k;return m};
    const hair=glow(Std({map:hairT,vertexColors:true,roughness:.66,side:T.DoubleSide,alphaTest:.22,envMapIntensity:.7}),1.4);hair.alphaToCoverage=true;blow(hair,.034);return{body:glow(Std({vertexColors:true,roughness:.62,envMapIntensity:1}),2.6),hair,fur:hair,glass:Std({vertexColors:true,roughness:.14,metalness:.25,envMapIntensity:1.5})}})());
  const tex=()=>new Promise((k,e)=>new T.TextureLoader().load('pals/hair.webp?v=1',t=>{t.encoding=T.sRGBEncoding;t.anisotropy=4;k(t)},undefined,e));
  function geo(e,B,o){const a=(k,C)=>new C(B,o+e[k][0],e[k][1]),g=new T.BufferGeometry(),f=(k,C,n,m)=>g.setAttribute(k==='p'?'position':k==='n'?'normal':k==='c'?'color':'uv',new T.BufferAttribute(Float32Array.from(a(k,C),m),n));f('p',Int16Array,3,v=>v/10000);f('n',Int8Array,3,v=>v/127);f('c',Uint8Array,3,v=>(v/255)**2);if(e.u)f('u',Uint8Array,2,v=>v/255);g.setIndex(new T.BufferAttribute(a('i',Uint16Array),1));return g}
  async function one(k){const B=await(await fetch('pals/'+k+'.bin?v='+(k==='bentley'?3:2))).arrayBuffer(),n=new Uint32Array(B,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,n))),o=4+n,M=mat(),r={};for(const ps in H){const g=new T.Group();for(const q in H[ps]){if(q==='eye'){g.userData.eye=H[ps].eye;continue}const m=new T.Mesh(geo(H[ps][q],B,o),M[q]);m.castShadow=q!=='glass';m.receiveShadow=true;m.name=q;g.add(m)}r[ps]=g}L[k]=r}
  // plainer figures for the crowd on the beach: skin, swimsuit and hair, each its own shape so the colours can vary
  let crowd=null;async function folk(){const B=await(await fetch('pals/folk.bin?v=1')).arrayBuffer(),n=new Uint32Array(B,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(B,4,n))),r={};for(const k in H){r[k]={};for(const q in H[k])r[k][q]=geo(H[k][q],B,4+n)}crowd=r}
  async function load(){for(let i=0;i<3;i++){try{hairT=hairT||await tex();if(!crowd)await folk();await Promise.all(ALL.filter(k=>!L[k]).map(k=>one(k)));return true}catch(e){console.warn('Friends are late',e&&e.message);await new Promise(r=>setTimeout(r,600+i*900))}}return false}
  return{load,crowd:()=>crowd,wind,blow,get:(k,ps)=>L[k]&&L[k][ps],L,geo,one,tex:async()=>{hairT=await tex()}}})();
