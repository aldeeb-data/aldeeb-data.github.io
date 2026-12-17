// DEEB GAMES — حزمة الجرافيكس المشتركة (deeb-fx) — ALDEEB Data Analysis
// Post-processing shared by all DEEB GAMES: bloom, ambient occlusion, cinematic grade,
// optional tilt-shift, SMAA, and automatic quality scaling for phones.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';

const GradeShader={
 uniforms:{tDiffuse:{value:null},res:{value:new THREE.Vector2(1,1)},time:{value:0},
  contrast:{value:1.08},saturation:{value:1.12},vignette:{value:.32},grain:{value:.035},
  warm:{value:new THREE.Vector3(1.02,1.0,.97)},tilt:{value:0},tiltY:{value:.5},tiltW:{value:.18},
  ca:{value:.0012},flash:{value:0},flashCol:{value:new THREE.Vector3(1,1,1)},hurt:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 res;uniform float time,contrast,saturation,vignette,grain,tilt,tiltY,tiltW,ca,flash,hurt;uniform vec3 warm,flashCol;varying vec2 vUv;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 tap(vec2 uv){return texture2D(tDiffuse,uv).rgb;}
 void main(){vec2 uv=vUv;vec2 d=uv-.5;
  vec3 c;
  float off=ca*(1.+hurt*6.)*length(d)*2.;
  c.r=tap(uv+d*off).r;c.g=tap(uv).g;c.b=tap(uv-d*off).b;
  if(tilt>0.){float dy=uv.y-tiltY;float b=smoothstep(tiltW*.5,tiltW*2.2,dy>0.?dy:-dy*.6)*tilt;
   if(b>.01){vec3 s=vec3(0.);float tot=0.;
    for(int i=-4;i<=4;i++)for(int j=-2;j<=2;j++){vec2 o=vec2(float(i),float(j)*1.6)*b*2.4/res;float w=1./(1.+float(i*i+j*j));s+=tap(uv+o)*w;tot+=w;}
    c=mix(c,s/tot,clamp(b*1.4,0.,1.));}}
  c*=warm;
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,saturation);
  c=(c-.5)*contrast+.5;
  c*=1.-vignette*smoothstep(.25,.85,length(d*vec2(1.15,1.)));
  c=mix(c,vec3(.55,0.,0.),hurt*smoothstep(.2,.8,length(d))*.7);
  c+=flashCol*flash;
  c+=(h(uv*res+time*61.7)-.5)*grain;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
};

export const isMobile=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<600;

export function setupFX(renderer,scene,camera,opts={}){
 const key='deebfx.q.'+(opts.id||'game');
 let q=(()=>{try{return localStorage.getItem(key)}catch(e){return null}})()||(isMobile?'mid':'high');
 const uq=new URLSearchParams(location.search).get('q');if(uq&&['low','mid','high'].includes(uq))q=uq;
 const fx={quality:q,grade:null,bloom:null,ao:null,composer:null,auto:opts.auto!==false&&!uq};
 let w=innerWidth,h=innerHeight;
 function build(){
  if(fx.composer){fx.composer.passes.forEach(p=>p.dispose&&p.dispose());fx.composer.renderTarget1.dispose();fx.composer.renderTarget2.dispose();}
  fx.composer=null;
  const pr=q==='high'?Math.min(devicePixelRatio,1.75):q==='mid'?Math.min(devicePixelRatio,1.25):Math.min(devicePixelRatio,1);
  renderer.setPixelRatio(pr);renderer.setSize(w,h);
  renderer.shadowMap.enabled=q!=='low'||opts.lowShadows!==false;
  if(q==='low')return;
  const rt=new THREE.WebGLRenderTarget(w*pr,h*pr,{type:THREE.HalfFloatType,samples:q==='high'?4:0});
  const c=new EffectComposer(renderer,rt);c.setPixelRatio(pr);c.setSize(w,h);
  if(opts.renderPasses)opts.renderPasses(c,RenderPass);else c.addPass(new RenderPass(scene,camera));
  if(q==='high'&&opts.ao!==false){try{const ao=new GTAOPass(scene,camera,w,h);ao.updateGtaoMaterial({radius:opts.aoRadius||.6,distanceExponent:1.5,thickness:1,scale:1});ao.blendIntensity=opts.aoIntensity??.9;c.addPass(ao);fx.ao=ao;}catch(e){fx.ao=null;}}
  const bl=new UnrealBloomPass(new THREE.Vector2(w/2,h/2),opts.bloom??.45,opts.bloomRadius??.55,opts.bloomThreshold??.82);c.addPass(bl);fx.bloom=bl;
  c.addPass(new OutputPass());
  const g=new ShaderPass(GradeShader);g.uniforms.res.value.set(w*pr,h*pr);
  for(const k of ['contrast','saturation','vignette','grain','tilt','tiltY','tiltW','ca'])if(opts[k]!==undefined)g.uniforms[k].value=opts[k];
  if(opts.warm)g.uniforms.warm.value.set(...opts.warm);
  c.addPass(g);fx.grade=g;
  if(q!=='high')c.addPass(new SMAAPass(w*pr,h*pr));
  fx.composer=c;
 }
 build();
 fx.setQuality=n=>{if(n===q)return;q=fx.quality=n;try{localStorage.setItem(key,n)}catch(e){}build();opts.onQuality&&opts.onQuality(n);};
 fx.setSize=(nw,nh)=>{w=nw;h=nh;camera.aspect=w/h;camera.updateProjectionMatrix();build();};
 let acc=0,frames=0,slow=0,t=0;
 fx.render=dt=>{t+=dt||0;
  if(fx.grade){fx.grade.uniforms.time.value=t;const f=fx.grade.uniforms.flash;if(f.value>0)f.value=Math.max(0,f.value-(dt||.016)*3);
   const hu=fx.grade.uniforms.hurt;if(hu.value>0)hu.value=Math.max(0,hu.value-(dt||.016)*1.5);}
  fx.composer?fx.composer.render(dt):renderer.render(scene,camera);
  if(fx.auto&&dt){acc+=dt;frames++;if(acc>2){const fps=frames/acc;acc=0;frames=0;
   if(fps<40){slow++;if(slow>=2){slow=0;if(q==='high')fx.setQuality('mid');else if(q==='mid'&&fps<28)fx.setQuality('low');}}else slow=0;}}
 };
 fx.flash=(v=.5,col=[1,1,1])=>{if(fx.grade){fx.grade.uniforms.flash.value=v;fx.grade.uniforms.flashCol.value.set(...col);}};
 fx.hurt=(v=1)=>{if(fx.grade)fx.grade.uniforms.hurt.value=Math.min(1,v);};
 addEventListener('resize',()=>fx.setSize(innerWidth,innerHeight));
 return fx;
}

// زر اختيار الجودة — small quality chip (منخفضة / متوسطة / عالية)
export function qualityButton(fx,parent=document.body,style=''){
 const names={low:'جودة: منخفضة',mid:'جودة: متوسطة',high:'جودة: عالية'},order=['low','mid','high'];
 const b=document.createElement('button');b.className='deebfx-q';b.textContent=names[fx.quality];
 b.style.cssText='position:fixed;bottom:10px;left:10px;z-index:60;font:700 13px Cairo,Tahoma,sans-serif;padding:6px 12px;border-radius:20px;border:1px solid #ffffff55;background:#000a;color:#fff;cursor:pointer;'+style;
 b.onclick=e=>{e.stopPropagation();fx.auto=false;fx.setQuality(order[(order.indexOf(fx.quality)+1)%3]);b.textContent=names[fx.quality];};
 const prev=fx.setQuality;fx.setQuality=n=>{prev(n);b.textContent=names[n];};
 parent.appendChild(b);return b;
}

// سماء ببيئة إضاءة حقيقية: env map generated from a sky scene so reflections match each level
export function skyEnvironment(renderer,topColor,horizonColor,groundColor,sunDir,sunColor=0xfff1d6,sunPower=18,intensity=.55){
 const s=new THREE.Scene();
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{top:{value:new THREE.Color(topColor).multiplyScalar(intensity)},hor:{value:new THREE.Color(horizonColor).multiplyScalar(intensity)},gro:{value:new THREE.Color(groundColor).multiplyScalar(intensity)},sd:{value:sunDir.clone().normalize()},sc:{value:new THREE.Color(sunColor).multiplyScalar(sunPower)}},
  vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,hor,gro,sd,sc;varying vec3 p;void main(){float y=p.y;vec3 c=y>0.?mix(hor,top,pow(y,.6)):mix(hor,gro,pow(-y,.4));c+=sc*pow(max(dot(p,sd),0.),220.)+sc*.04*pow(max(dot(p,sd),0.),8.);gl_FragColor=vec4(c,1.);}'});
 s.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),m));
 const pm=new THREE.PMREMGenerator(renderer);const tx=pm.fromScene(s,0.02).texture;pm.dispose();return tx;
}
