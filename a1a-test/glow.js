'use strict';
// What lights up when the sun goes down: signs, lamps, porch lights and headlights.
const GLOW=(()=>{const n=TOWN.U.night,mats=[],CAP=1400;let pts,g,pA,cA,sA,stat=0,at=null,far=230;
  // a sign lit from inside: its own artwork is the light
  function sign(m,k=1.5,flick=0){m.emissive=new T.Color(1,1,1);m.emissiveMap=m.map;m.emissiveIntensity=0;mats.push([m,k,flick]);return m}
  const add=(m,k,flick=0)=>{mats.push([m,k,flick,m.isMeshBasicMaterial?1:0]);return m};
  function build(scene){g=new T.BufferGeometry();const A=(k,s)=>{const a=new T.BufferAttribute(new Float32Array(CAP*s),s);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a};pA=A('position',3);cA=A('color',3);sA=A('sz',1);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uN:n,uH:{value:800}},vertexShader:'attribute vec3 color;attribute float sz;varying vec3 vc;varying float vk;uniform float uN,uH;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float d=-p.z;p.z+=min(.35,d*.02);gl_Position=projectionMatrix*p;float s=sz*uH*projectionMatrix[1][1]*.5/max(d,.1);gl_PointSize=clamp(s,2.,420.);vc=color*exp(-d*.0045)*min(1.,s/2.)*smoothstep(.5,3.5,d);vk=smoothstep(.12,.6,uN);}',fragmentShader:'varying vec3 vc;varying float vk;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float f=pow(1.-sqrt(r),2.4)*.55+exp(-r*70.)*1.6;gl_FragColor=vec4(vc*f*vk,1.);}'});
    pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=3;g.setDrawRange(0,0);scene.add(pts);return pts}
  let i=0;const put=(x,y,z,r,gg,b,s)=>{if(i>=CAP)return;pA.setXYZ(i,x,y,z);cA.setXYZ(i,r,gg,b);sA.setX(i++,s)};
  // lamps that never move are gathered now and then; cars are added fresh each frame
  function begin(x,z,cells,lamps,h){pts.visible=n.value>.12;if(!pts.visible)return false;pts.material.uniforms.uH.value=h;if(!at||Math.hypot(x-at[0],z-at[1])>14||at[2]!==cells.size){at=[x,z,cells.size];i=0;for(const[a,b]of lamps)if(Math.hypot(a-x,b-z)<far*1.6)put(a,7.8,b,1.5,.95,.48,3.2);for(const o of cells.values())for(const h of o.halo||[])if(Math.hypot(h[0]-x,h[2]-z)<far)put(...h);stat=i}i=stat;return true}
  function end(){g.setDrawRange(0,i);pA.needsUpdate=cA.needsUpdate=sA.needsUpdate=true}
  function tick(t){const v=n.value;for(const[m,k,f,b]of mats){let q=k*Math.max(0,v-.12)/.88;if(f){const s=Math.sin(t*7.3)+Math.sin(t*23.1)+Math.sin(t*3.1);if(s>1.7)q*=.18}if(b)m.opacity=q;else m.emissiveIntensity=q}}
  return{sign,add,build,begin,put,end,tick,reset:()=>{at=null},get pts(){return pts}}})();
