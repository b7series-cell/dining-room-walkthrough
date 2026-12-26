'use strict';
// Rosie: a skinned cat with real fur (thin shells of strands) and her own face.
const Rosie=(()=>{const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
const un=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
function make(d,face,SH=12){const g=new T.BufferGeometry(),q=un(d.p,Int16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++)p[i]=q[i]/50000;
  g.setAttribute('position',new T.BufferAttribute(p,3));const n=un(d.n,Int8Array),N=new Float32Array(n.length);for(let i=0;i<n.length;i++)N[i]=n[i]/127;g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(un(d.c,Uint8Array),3,true));g.setAttribute('len',new T.BufferAttribute(un(d.l,Uint8Array),1,true));
  const bi=un(d.bi,Uint8Array),bw=un(d.bw,Uint8Array),W=new Float32Array(bw.length);for(let i=0;i<bw.length;i+=4){const s=bw[i]+bw[i+1]+bw[i+2]+bw[i+3]||1;for(let k=0;k<4;k++)W[i+k]=bw[i+k]/s}g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(bi),4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4));g.setIndex(new T.BufferAttribute(un(d.i,Uint16Array),1));
  const B=d.bones.map(()=>new T.Bone()),R=d.bones.map(b=>V(...b)),PA=[-1,0,0,0,0,0,2,3,4,5,0,10,11,12];B.forEach((b,i)=>{if(PA[i]>=0){B[PA[i]].add(b);b.position.copy(R[i]).sub(R[PA[i]])}else b.position.copy(R[i])});
  const root=new T.Group();root.add(B[0]);root.updateMatrixWorld(true);const sk=new T.Skeleton(B);
  const mat=h=>{const m=new T.MeshLambertMaterial({vertexColors:true,skinning:true});m.onBeforeCompile=s=>{s.uniforms.fh={value:h};s.uniforms.fc={value:face};
    s.vertexShader='attribute float len;uniform float fh;varying vec3 rp;varying vec3 rn;varying float vl;\n'+s.vertexShader.replace('#include <begin_vertex>','float L=len*.035;rp=position;rn=normal;vl=len;vec3 comb=vec3(0.,-.55,.85);comb-=normal*dot(comb,normal);vec3 transformed=position+(normal*(1.-.35*fh)+comb*fh*.75)*L*fh;');
    s.fragmentShader=`uniform float fh;uniform sampler2D fc;varying vec3 rp;varying vec3 rn;varying float vl;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 an=abs(rn);vec2 uv=an.y>an.x&&an.y>an.z?rp.xz:an.x>an.z?rp.zy:rp.xy;
vec2 cu=(uv+(nz(uv*70.)-.5)*.006)*950.;vec2 ci=floor(cu),cf=fract(cu)-.5;float rr=h1(ci);
if(fh>.001){if(vl<.02)discard;float tip=rr*.75+.25*nz(uv*160.);if(fh>tip+.12||dot(cf,cf)>.30*(1.15-fh))discard;}
diffuseColor.rgb*=.78+.5*h1(ci+7.)*.8;
vec2 fu=vec2((.07157-rp.x)/.1329,(rp.y-.25994)/.11657);
if(rp.z<-.2&&rn.z<.25&&fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.){vec4 f=texture2D(fc,fu);float k=f.a*smoothstep(.25,-.05,rn.z);diffuseColor.rgb=mix(diffuseColor.rgb,f.rgb*(.98/(.78+.5*h1(ci+7.)*.8*.6)),k);if(rr<0.)discard;}
diffuseColor.rgb*=mix(.62,1.42,fh>.001?fh:(vl<.05?.6:.1));`)};m.customProgramCacheKey=()=>'fur';return m};
  const ms=[];for(let i=0;i<=SH;i++){const m=new T.SkinnedMesh(g,mat(i/SH));m.frustumCulled=false;m.castShadow=i===0;m.receiveShadow=false;m.bind(sk,new T.Matrix4());ms.push(m);root.add(m)}
  // whiskers
  const wp=[];for(const s of[-1,1])for(let i=0;i<7;i++){const y=.289+(i%4)*.0028,l=.05+(i%3)*.008,a=(i-3)*.16;let x=s*.014,yy=y,z=-.292;for(let k=0;k<5;k++){const t=(k+1)/5,X=s*(.014+l*t),Y=y+Math.sin(a)*l*t-.012*t*t,Z=-.292+.02*t*t;wp.push(x,yy,z,X,Y,Z);x=X;yy=Y;z=Z}}
  const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wp.map((v,i)=>v-R[1].getComponent(i%3)),3));B[1].add(new T.LineSegments(wg,new T.LineBasicMaterial({color:'#e9e2d4',transparent:true,opacity:.5})));
  // glassy glints over her painted eyes
  for(const x of[.0225,-.0205]){const e=new T.Mesh(new T.SphereGeometry(.00075,8,6),new T.MeshBasicMaterial({color:'#e8e2d0'}));e.position.set(x-.0012,.3195,-.2925).sub(R[1]);B[1].add(e)}
  root.scale.setScalar(d.scale);const rest=B.map(b=>b.position.clone());
  // ph: walk phase, v: 0..1 stride, hy/hp: head turn, sw: 0..1 paw strike, tw: tail energy
  function pose(ph,v,hy,hp,sw,tw,t,crouch=0){const S=Math.sin;B[0].position.set(0,rest[0].y+Math.abs(S(ph))*.004*v-crouch*.035,0);B[0].rotation.set(crouch*.12+(sw>0?-.05:0),0,S(ph)*.03*v);
    B[1].rotation.set(hp+S(ph*2)*.03*v,hy,S(t*.9)*.03);
    for(const[u,l,o,f]of[[2,6,0,1],[3,7,Math.PI,1],[4,8,Math.PI*.95,0],[5,9,-.05*Math.PI,0]]){const a=S(ph+o),li=Math.max(0,Math.cos(ph+o));B[u].rotation.set(a*.5*v+(f?crouch*-.5:crouch*.5),0,0);B[l].rotation.set((f?1:-1)*li*.75*v+(f?crouch*.6:-crouch*.5),0,0)}
    if(sw>0){const u=sw<.45?sw/.45:1-(sw-.45)/.55,k=u*u*(3-2*u);B[3].rotation.set(-1.75*k+(sw>.45?.35*k:0),0,.25*k);B[7].rotation.set(.5*S(sw*Math.PI)-.2,0,0)}
    for(let i=0;i<4;i++)B[10+i].rotation.set(-.08+S(t*1.1+i*.6)*.1+(i>1?.12:0),S(t*(1.6+tw*3.2)-i*.75)*(.1+.22*tw),0)}
  const tmp=V(0,0,0);const at=(i,x,y,z)=>{tmp.set(x,y,z).sub(R[i]);return B[i].localToWorld(tmp).clone()};
  return{root,ms,pose,setShells(n){ms.forEach((m,i)=>m.visible=i===0||i%Math.max(1,Math.round(SH/n))===0)},paws:()=>[at(6,.043,.015,-.14),at(7,-.043,.015,-.14),at(8,.048,.015,.165),at(9,-.048,.015,.165)],head:()=>at(1,0,.3,-.255),body:()=>[at(0,0,.2,-.12),at(0,0,.2,.02),at(0,0,.2,.17)]}}
return{make}})();
