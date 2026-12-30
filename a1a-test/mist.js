'use strict';
// Volumetric fog: a layer of mist that lies low over the ground, drifts, and catches the sun.
// It replaces three.js's own fog code, so every surface in town gets it. One shared list of numbers feeds all of them.
const MIST=(()=>{const T=THREE,C=T.ShaderChunk,v=new Float32Array(13);// 0 amount, 1 height, 2 time, 3 sun strength, 4-6 sun direction, 7-9 sun colour, 10-12 camera
  C.fog_pars_vertex='#ifdef USE_FOG\nvarying float fogDepth;varying vec3 vFw;\n#endif';
  C.fog_vertex='#ifdef USE_FOG\nfogDepth=-mvPosition.z;vFw=(mvPosition.xyz*mat3(viewMatrix));\n#endif';
  C.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float fogDepth;varying vec3 vFw;uniform float mst[13];
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear;uniform float fogFar;
#endif
float mstH(vec2 p){p=mod(p,289.);p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float mstN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mstH(i),mstH(i+vec2(1,0)),f.x),mix(mstH(i+vec2(0,1)),mstH(i+vec2(1,1)),f.x),f.y);}
#endif`;
  C.fog_fragment=`#ifdef USE_FOG
{
#ifdef FOG_EXP2
float fogFactor=1.-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
#else
float fogFactor=smoothstep(fogNear,fogFar,fogDepth);
#endif
float q_fl=length(vFw);vec3 q_fd=vFw/max(q_fl,.001);float q_sg=pow(max(dot(q_fd,vec3(mst[4],mst[5],mst[6])),0.),6.);
vec3 q_fc=fogColor+vec3(mst[7],mst[8],mst[9])*q_sg*mst[3];
if(mst[0]>.002){float q_h=mst[1],q_y0=max(mst[11],0.),q_dy=vFw.y/q_h,q_k=abs(q_dy)<.01?1.:(1.-exp(-q_dy))/q_dy,q_ml=min(q_fl,170.);
 // two depths of drifting noise, so it hangs in banks instead of a flat sheet
 vec2 q_a=vec2(mst[10],mst[12])+vFw.xz*.45,q_b=vec2(mst[10],mst[12])+vFw.xz*.92,q_w=vec2(mst[2]*.55,mst[2]*.22);
 float q_n=mstN(q_a*.021+q_w*.05)*.5+mstN(q_b*.034-q_w*.04+7.)*.5;q_n=.30+1.55*smoothstep(.25,.78,q_n);
 float q_o=mst[0]*exp(-q_y0/q_h)*q_k*q_ml*q_n*smoothstep(1.,26.,q_fl);float q_mf=1.-exp(-q_o);q_fc=mix(q_fc,vec3(dot(q_fc,vec3(.3,.55,.15)))*vec3(1.16,1.12,1.10),q_mf*.55);fogFactor=1.-(1.-fogFactor)*(1.-min(q_mf,.86));}
gl_FragColor.rgb=mix(gl_FragColor.rgb,q_fc,fogFactor);
}
#endif`;
  for(const k in T.ShaderLib){const u=T.ShaderLib[k].uniforms;if(u&&u.fogColor)u.mst={value:v}}
  const curve=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const[a,p]=K[i],[b,q]=K[i+1],k=Math.max(0,Math.min(1,(t-a)/(b-a)));return p+(q-p)*k};
  const AMT=[[0,.0085],[.06,.0065],[.15,.002],[.24,0],[.62,0],[.72,.0035],[.84,.005],[1,.007]],SHAFT=[[0,.45],[.10,.40],[.2,.28],[.5,.16],[.6,.4],[.69,1],[.77,.9],[.82,0],[1,0]];
  function day(t,time,cam,dir,c){v[0]=curve(AMT,t);v[1]=3.1;v[2]=time;v[3]=M.shaft=curve(SHAFT,t);v[3]*=.20;v[4]=dir.x;v[5]=dir.y;v[6]=dir.z;v[7]=c.r;v[8]=c.g;v[9]=c.b;v[10]=cam.x;v[11]=cam.y;v[12]=cam.z}
  /* ---- beams: soft cones of lit air under street lamps and ahead of headlights ---- */
  let cone,scene;const CAP=46,m4=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),dn=new T.Vector3(0,-1,0),d=new T.Vector3();
  function build(sc){scene=sc;const g=new T.CylinderGeometry(.035,1,1,22,6,true);g.translate(0,-.5,0);const mt=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uK:{value:0},uT:{value:0}},vertexShader:'varying float vE;varying float vL;varying vec3 vN,vP,vW,vC;void main(){vL=-position.y;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vec4 e=viewMatrix*w;vP=e.xyz;vN=normalize(mat3(viewMatrix)*(m*vec4(normal.x,0.,normal.z,0.)).xyz);vC=instanceColor;vE=mix(1.15,2.6,step(.5,abs(normalize(instanceMatrix[1].xyz).y)));gl_Position=projectionMatrix*e;}',
    fragmentShader:'varying float vE;varying float vL;varying vec3 vN,vP,vW,vC;uniform float uK,uT;float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){float f=abs(dot(normalize(vN),normalize(vP)));float a=pow(f,vE)*pow(max(1.-vL,0.),1.55)*smoothstep(0.,.035,vL);a*=.55+.75*n(mod(vW,300.)*.55+vec3(uT*.35,uT*.06,uT*.2));a*=smoothstep(.02,.62,vW.y)*smoothstep(.6,5.,-vP.z)*exp(vP.z*.006);gl_FragColor=vec4(vC*a*uK,1.);}'});
    cone=new T.InstancedMesh(g,mt,CAP);cone.instanceColor=new T.InstancedBufferAttribute(new Float32Array(CAP*3),3);cone.frustumCulled=false;cone.renderOrder=4;cone.count=0;scene.add(cone);return cone}
  let i=0;const col=new T.Color();
  const begin=(k,t)=>{i=0;cone.visible=k>.01;cone.material.uniforms.uK.value=k;cone.material.uniforms.uT.value=t;return cone.visible},put=(x,y,z,dx,dy,dz,len,rad,r,g,b)=>{if(i>=CAP)return;q.setFromUnitVectors(dn,d.set(dx,dy,dz).normalize());m4.compose(p.set(x,y,z),q,s.set(rad,len,rad));cone.setMatrixAt(i,m4);cone.setColorAt(i++,col.setRGB(r,g,b))},end=()=>{cone.count=i;cone.instanceMatrix.needsUpdate=cone.instanceColor.needsUpdate=true};
  const M={v,day,shaft:0,build,begin,put,end,get cone(){return cone}};return M})();
