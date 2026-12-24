// الديب — مهمة ب-001 · DEEB GAMES · تطوير: محمد الديب
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MISSIONS,ARENAS,DIFFS,LINES} from './levels.js?v=3';
import {Net} from './net.js?v=2';
import {setupFX} from '../js/deeb-fx.js?v=1';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a);
const isTouch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&innerWidth<1100);
if(isTouch)document.body.classList.add('touch');

/* ===================== الإعدادات ===================== */
const ST=Object.assign({sens:1,tsens:1.2,q:isTouch?'low':'high',vol:.8,inv:false,diff:1,unlocked:1,stars:{},name:''},JSON.parse(localStorage.getItem('deebwar2')||'{}'));
const saveST=()=>localStorage.setItem('deebwar2',JSON.stringify(ST));

/* ===================== المحرّك ===================== */
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:ST.q!=='low',powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=ST.q!=='low';renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(72,1,.05,900);
scene.add(camera);
function resize(){const pr=Math.min(devicePixelRatio,ST.q==='high'?1.75:ST.q==='mid'?1.25:1);renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();

const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;
sun.shadow.mapSize.set(ST.q==='high'?2048:1024,ST.q==='high'?2048:1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;
const SC=60;Object.assign(sun.shadow.camera,{left:-SC,right:SC,top:SC,bottom:-SC,near:1,far:260});
scene.add(sun,sun.target);
const fx=setupFX(renderer,scene,camera,{id:'deebwar',ao:ST.q==='high',aoRadius:.9,bloom:.35,bloomThreshold:.9,vignette:.38,grain:.03,contrast:1.1,saturation:1.05});
if(fx.quality!==ST.q)fx.setQuality(ST.q);
const hemi=new THREE.HemisphereLight(0xbfd8ff,0x6b5a40,.6);scene.add(hemi);
const pmrem=new THREE.PMREMGenerator(renderer);
let envTex=null;
new RGBELoader().load('a/sunset.hdr',t=>{envTex=pmrem.fromEquirectangular(t).texture;t.dispose();applySky(curSky)},undefined,()=>{});

/* ===================== قوام إجرائي ===================== */
function canvasTex(w,h,draw,rep=1){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.repeat.set(rep,rep);return t}
function noise(g,w,h,base,var_,n=9000,sz=2){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=(Math.random()-.5)*var_;g.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)})`;g.fillRect(Math.random()*w,Math.random()*h,sz,sz)}}
const TX={
 asphalt:canvasTex(512,512,(g,w,h)=>{noise(g,w,h,'#3a3c3f',.16,26000,2);g.strokeStyle='rgba(0,0,0,.35)';for(let i=0;i<14;i++){g.lineWidth=rnd(.5,2);g.beginPath();let x=rnd(0,w),y=rnd(0,h);g.moveTo(x,y);for(let k=0;k<6;k++){x+=rnd(-40,40);y+=rnd(-40,40);g.lineTo(x,y)}g.stroke()}}),
 sand:canvasTex(512,512,(g,w,h)=>{noise(g,w,h,'#c9a46a',.14,30000,2);for(let i=0;i<40;i++){g.fillStyle=`rgba(120,80,30,${rnd(.03,.1)})`;g.beginPath();g.ellipse(rnd(0,w),rnd(0,h),rnd(20,80),rnd(6,20),rnd(0,3),0,7);g.fill()}}),
 dirt:canvasTex(512,512,(g,w,h)=>{noise(g,w,h,'#7d6547',.18,30000,3)}),
 con:canvasTex(256,256,(g,w,h)=>{noise(g,w,h,'#9a9890',.12,9000,2);g.strokeStyle='rgba(0,0,0,.15)';g.lineWidth=2;for(let y=0;y<h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}}),
 mtl:canvasTex(256,256,(g,w,h)=>{noise(g,w,h,'#7b8288',.08,6000,2);g.fillStyle='rgba(0,0,0,.25)';for(let x=0;x<w;x+=16)g.fillRect(x,0,3,h);g.fillStyle='rgba(120,60,20,.2)';for(let i=0;i<30;i++)g.fillRect(rnd(0,w),rnd(0,h),rnd(4,20),rnd(10,60))}),
 cnt:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=20){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x,0,4,h);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+10,0,3,h)}for(let i=0;i<4000;i++){g.fillStyle=`rgba(80,40,10,${rnd(0,.12)})`;g.fillRect(rnd(0,w),rnd(0,h),2,2)}}),
 snd:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8a7550';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=(y/32%2)*32;x<w;x+=64){g.fillStyle='#a08a60';g.beginPath();g.ellipse(x+30,y+16,30,13,0,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.stroke()}}),
 rock:canvasTex(256,256,(g,w,h)=>{noise(g,w,h,'#7d6a58',.3,16000,3);for(let i=0;i<60;i++){g.strokeStyle=`rgba(40,30,20,${rnd(.1,.3)})`;g.lineWidth=rnd(1,3);g.beginPath();let x=rnd(0,w),y=rnd(0,h);g.moveTo(x,y);g.lineTo(x+rnd(-30,30),y+rnd(5,40));g.stroke()}}),
 wd:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#6e4c2c';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=3){g.fillStyle=`rgba(0,0,0,${rnd(0,.12)})`;g.fillRect(0,y,w,1)}}),
};
let BRICK=null;new THREE.TextureLoader().load('a/brick.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;BRICK=t;MAT.brk.map=t;MAT.brk.color.set(0xffffff);MAT.brk.needsUpdate=true});
const winTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(30,24,68,70)});
const MAT={
 asphalt:new THREE.MeshStandardMaterial({map:TX.asphalt,roughness:.95}),
 sand:new THREE.MeshStandardMaterial({map:TX.sand,roughness:1}),
 dirt:new THREE.MeshStandardMaterial({map:TX.dirt,roughness:1}),
 con:new THREE.MeshStandardMaterial({map:TX.con,roughness:.9}),
 brk:new THREE.MeshStandardMaterial({color:0xa0603e,roughness:.9}),
 mtl:new THREE.MeshStandardMaterial({map:TX.mtl,roughness:.55,metalness:.5}),
 snd:new THREE.MeshStandardMaterial({map:TX.snd,roughness:1}),
 rock:new THREE.MeshStandardMaterial({map:TX.rock,roughness:1,flatShading:true}),
 wd:new THREE.MeshStandardMaterial({map:TX.wd,roughness:.85}),
 glass:new THREE.MeshStandardMaterial({color:0x223344,roughness:.1,metalness:.8,emissive:0x111a22}),
};

/* ===================== قوام PBR حقيقي (صور + نورمال + خشونة) ===================== */
const TXP={};
function loadPBR(){const TL=new THREE.TextureLoader(),ks=['asphalt','sand','dirt','con','cnt','brick','rock','mtl','plas'],ps=[],an=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  for(const k of ks)for(const m of ['d','n','r'])ps.push(new Promise(res=>TL.load('a/tex/'+k+'_'+m+'.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=an;if(m==='d')t.colorSpace=THREE.SRGBColorSpace;(TXP[k]=TXP[k]||{})[m]=t;res()},undefined,()=>res())));
  return Promise.all(ps).then(()=>{const ap=(mat,k,o={})=>{const T=TXP[k];if(!T||!T.d)return;mat.map=T.d;if(T.n){mat.normalMap=T.n;mat.normalScale=new THREE.Vector2(o.ns||1,o.ns||1)}if(T.r)mat.roughnessMap=T.r;mat.roughness=o.rough??1;mat.color.set(o.c??0xffffff);mat.flatShading=false;mat.needsUpdate=true};
    ap(MAT.asphalt,'asphalt',{ns:1.2});ap(MAT.sand,'sand',{ns:1.6,c:0xffe6bc});ap(MAT.dirt,'dirt',{ns:1.4});ap(MAT.con,'con',{ns:1.2});ap(MAT.brk,'brick');ap(MAT.rock,'rock',{ns:1.6});ap(MAT.mtl,'cnt',{rough:1,c:0x8f979d});MAT.mtl.metalness=.5;MAT.rust=new THREE.MeshStandardMaterial({roughness:1,metalness:.4});ap(MAT.rust,'mtl',{rough:1});
    MAT.plas=new THREE.MeshStandardMaterial({roughness:1});ap(MAT.plas,'plas',{ns:1.3})})}
/* ===================== تحميل المجسمات ===================== */
const gltf=new GLTFLoader();
const MODELS={};const MODEL_LIST={soldier:'a/soldier.glb',enemy:'a/m/enemy.glb',hero:'a/m/hero.glb',rifle:'a/m/rifle.glb',pistol:'a/m/pistol.glb',sniper:'a/m/sniper.glb',rpg:'a/m/rpg.glb',jeep:'a/m/jeep.glb',tank:'a/m/tank.glb',heli:'a/m/heli.glb',sandbag:'a/m/sandbag.glb',barrel:'a/m/barrel.glb',crate:'a/m/crate.glb',tower:'a/m/tower.glb',smg:'a/m/smg.glb',shotgun:'a/m/shotgun.glb',lmg:'a/m/lmg.glb',dmr:'a/m/dmr.glb',container:'a/m/container.glb',crane:'a/m/crane.glb',house:'a/m/house.glb',barrier:'a/m/barrier.glb',lamp:'a/m/lamp.glb'};
function loadModels(onp){
  const keys=Object.keys(MODEL_LIST);let done=0;const pbr=loadPBR();
  return Promise.all([pbr,...keys.map(k=>new Promise(res=>{gltf.load(MODEL_LIST[k],g=>{g.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.material&&o.material.map)o.material.map.anisotropy=8}});MODELS[k]=g;onp(++done/keys.length);res()},undefined,()=>{onp(++done/keys.length);res()})}))]);
}
// تحجيم مجسم لارتفاع/طول معيّن ورصّه على الأرض
function fitModel(obj,{h,len,center=true}={}){
  obj.updateMatrixWorld(true);
  const bb=new THREE.Box3().setFromObject(obj),sz=bb.getSize(new THREE.Vector3());
  const s=h?h/sz.y:len?len/Math.max(sz.x,sz.z):1;obj.scale.multiplyScalar(s);obj.updateMatrixWorld(true);
  const bb2=new THREE.Box3().setFromObject(obj),c=bb2.getCenter(new THREE.Vector3());
  if(center){obj.position.x-=c.x;obj.position.z-=c.z}obj.position.y-=bb2.min.y;
  const w=new THREE.Group();w.add(obj);return w;
}

/* ===================== الصوت ===================== */
const AC=new (window.AudioContext||window.webkitAudioContext)();
const master=AC.createGain();master.gain.value=ST.vol;master.connect(AC.destination);
const comp=AC.createDynamicsCompressor();comp.connect(master);
let noiseBuf=null;{const n=AC.sampleRate*2;noiseBuf=AC.createBuffer(1,n,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}
function sfx(kind,pos,vol=1){
  if(AC.state!=='running')return;
  let g=AC.createGain(),dist=pos?camera.position.distanceTo(pos):0,att=pos?clamp(1-dist/120,0,1)**1.6:1;if(att<.01)return;
  const pan=AC.createStereoPanner?AC.createStereoPanner():null;
  if(pan&&pos){const v=pos.clone().sub(camera.position);const r=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);pan.pan.value=clamp(v.normalize().dot(r),-1,1)*.8;g.connect(pan);pan.connect(comp)}else g.connect(comp);
  const t=AC.currentTime,N=()=>{const s=AC.createBufferSource();s.buffer=noiseBuf;s.playbackRate.value=rnd(.9,1.1);return s};
  const env=(gg,a,dec)=>{gg.gain.setValueAtTime(0,t);gg.gain.linearRampToValueAtTime(a,t+.004);gg.gain.exponentialRampToValueAtTime(.001,t+dec)};
  const P={rifle:[.9,.22,1800,90],pistol:[.7,.18,2400,120],sniper:[1.2,.55,1200,60],heavy:[.9,.25,1500,80],rpg:[1,.6,700,50],enemy:[.7,.2,1600,90]}[kind];
  if(P){const [a,dec,f,low]=P;const s=N(),bp=AC.createBiquadFilter();bp.type='lowpass';bp.frequency.value=f;s.connect(bp);bp.connect(g);env(g,a*vol*att,dec);s.start(t,rnd(0,1));s.stop(t+dec+.05);
    const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(low*2,t);o.frequency.exponentialRampToValueAtTime(low*.5,t+.12);o.connect(og);og.connect(g);og.gain.setValueAtTime(1.2,t);og.gain.exponentialRampToValueAtTime(.001,t+.15);o.start(t);o.stop(t+.16);return}
  if(kind==='boom'){const s=N(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(80,t+1.4);s.connect(lp);lp.connect(g);env(g,1.6*vol*att,1.6);s.start(t);s.stop(t+1.7);return}
  if(kind==='click'||kind==='reload'){const o=AC.createOscillator();o.type='square';o.frequency.value=kind==='click'?900:420;o.connect(g);env(g,.15*vol,.06);o.start(t);o.stop(t+.07);if(kind==='reload'){const o2=AC.createOscillator();o2.type='square';o2.frequency.value=650;o2.connect(g);o2.start(t+.35);o2.stop(t+.4)}return}
  if(kind==='hit'){const o=AC.createOscillator();o.frequency.value=1400;o.connect(g);env(g,.18,.05);o.start(t);o.stop(t+.06);return}
  if(kind==='hurt'){const s=N(),lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;s.connect(lp);lp.connect(g);env(g,.6,.25);s.start(t);s.stop(t+.3);return}
  if(kind==='step'){const s=N(),lp=AC.createBiquadFilter();lp.type='bandpass';lp.frequency.value=rnd(250,420);s.connect(lp);lp.connect(g);env(g,.12*vol*att,.09);s.start(t,rnd(0,1));s.stop(t+.1);return}
  if(kind==='whiz'){const s=N(),bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(3000,t);bp.frequency.exponentialRampToValueAtTime(800,t+.15);s.connect(bp);bp.connect(g);env(g,.25,.16);s.start(t);s.stop(t+.17);return}
  if(kind==='rotor'){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=14;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=200;o.connect(lp);lp.connect(g);g.gain.value=.25*att;o.start(t);o.stop(t+.5);return}
}
// الأصوات المسجّلة (حلول AI) مع الترجمة
const voiceCache={};let subT=0,voicePlaying=null;
function say(id){
  const L=LINES[id];if(!L)return;
  const el=$('#sub');el.innerHTML=(L[0]?`<b>${L[0]}:</b> `:'')+L[1];el.style.display='block';subT=Math.max(3.2,L[1].length*.075);
  try{if(voicePlaying){voicePlaying.pause()}const a=voiceCache[id]||(voiceCache[id]=new Audio('v/'+id+'.mp3'));a.volume=ST.vol;a.currentTime=0;a.play().catch(()=>{});voicePlaying=a}catch(e){}
}

/* ===================== العالم والتصادم ===================== */
let world=new THREE.Group();scene.add(world);
const BOXES=[];// {min:Vector3,max:Vector3,kind}
let L=null,curSky='day',waterMesh=null;
const SKIES={
 day:{top:0x6aa6e8,bot:0xe9dcc0,fog:0xd8cdb4,fogD:[60,420],sun:[0xfff2dc,3],sunPos:[80,120,40],hemi:.7,exp:1},
 sunset:{top:0x3a4d7a,bot:0xf0965a,fog:0xc88766,fogD:[50,360],sun:[0xffb070,2.6],sunPos:[-120,45,-30],hemi:.55,exp:1.05},
 night:{top:0x05070d,bot:0x1d2636,fog:0x101624,fogD:[22,170],sun:[0x8fa8ff,.75],sunPos:[-60,110,80],hemi:.32,exp:1.25},
 overcast:{top:0x8a95a0,bot:0xc6c9c8,fog:0xa9adb0,fogD:[40,300],sun:[0xffffff,1.6],sunPos:[40,140,60],hemi:.8,exp:1},
};
let skyMesh=null;
function applySky(k){
  curSky=k;const S=SKIES[k];
  if(!skyMesh){const g=new THREE.SphereGeometry(800,32,16);const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},bot:{value:new THREE.Color()},sd:{value:new THREE.Vector3()},night:{value:0}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,bot,sd;uniform float night;varying vec3 vP;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}void main(){float y=clamp(vP.y,0.,1.);vec3 c=mix(bot,top,pow(y,.55));float s=max(dot(vP,normalize(sd)),0.);c+=vec3(1.,.8,.55)*pow(s,350.)*(1.-night)*4.+vec3(1.,.7,.4)*pow(s,8.)*.25*(1.-night);if(night>.5){vec3 q=floor(vP*400.);float st=step(.9985,h(q));c+=vec3(st)*y;c+=vec3(.9,.92,1.)*pow(s,900.)*3.;}gl_FragColor=vec4(c,1.);}'});
    skyMesh=new THREE.Mesh(g,m);scene.add(skyMesh)}
  const u=skyMesh.material.uniforms;u.top.value.set(S.top);u.bot.value.set(S.bot);u.sd.value.set(...S.sunPos);u.night.value=k==='night'?1:0;
  scene.fog=new THREE.Fog(S.fog,S.fogD[0],S.fogD[1]);scene.background=new THREE.Color(S.fog);
  sun.color.set(S.sun[0]);sun.intensity=S.sun[1];hemi.intensity=S.hemi;renderer.toneMappingExposure=S.exp;
  scene.environment=envTex;scene.environmentIntensity=k==='night'?.25:k==='sunset'?.7:.9;
}
const _grey=new Map();function greyMap(t){if(!t||!t.image)return null;if(_grey.has(t))return _grey.get(t);try{const im=t.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height),a=d.data;
  for(let i=0;i<a.length;i+=4){/* نحافظ على الصدا (البرتقالي) ونخلّي الدهان رمادي عشان يتلوّن */const r=a[i],gg=a[i+1],b=a[i+2],l=.3*r+.59*gg+.11*b;const rust=Math.max(0,Math.min(1,(gg-b)/60-(r-gg)/90));const v=Math.min(255,l*1.25);a[i]=v;a[i+1]=v;a[i+2]=v}
  g.putImageData(d,0,0);const nt=new THREE.CanvasTexture(c);nt.colorSpace=THREE.SRGBColorSpace;nt.flipY=t.flipY;nt.wrapS=t.wrapS;nt.wrapT=t.wrapT;nt.anisotropy=8;_grey.set(t,nt);return nt}catch(e){_grey.set(t,null);return null}}
function addBox(min,max,kind='w'){BOXES.push({min,max,kind});return BOXES[BOXES.length-1]}
function boxGeo(w,h,d,x,y,z,uvS=4){const g=new THREE.BoxGeometry(w,h,d);const uv=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));const fw=nx>.5?d:w,fh=ny>.5?d:h;uv.setXY(i,uv.getX(i)*fw/uvS,uv.getY(i)*fh/uvS)}g.translate(x,y,z);return g}

function buildLevel(def){
  // تنظيف
  scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose()});world=new THREE.Group();scene.add(world);BOXES.length=0;
  L=def;applySky(def.sky);
  const S=def.size;
  // الأرض
  const gm=MAT[def.ground]||MAT.sand;{const rp=TXP[def.ground]?S/5:S/6;for(const t of [gm.map,gm.normalMap,gm.roughnessMap])if(t)t.repeat.set(rp,rp)}if(TXP[def.ground]){if(!gm.userData.c0)gm.userData.c0=gm.color.getHex();gm.color.setHex(gm.userData.c0).multiply(new THREE.Color(def.sky==='night'?0x5d6068:def.sky==='sunset'?0xd8c4b0:def.sky==='overcast'?0xb8bcc2:0xffffff))}gm.roughness=TXP[def.ground]?(def.sky==='night'&&def.ground==='asphalt'?.72:1):gm.roughness;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(S*3,S*3),gm);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;world.add(ground);
  if(def.ground==='asphalt'){ // خطوط شوارع
    const lm=new THREE.MeshStandardMaterial({color:0xd8d2b8,roughness:.8});
    for(let i=-S/2;i<S/2;i+=8){const m=new THREE.Mesh(new THREE.PlaneGeometry(.2,3),lm);m.rotation.x=-Math.PI/2;m.position.set(def.water?-50:12,.01,i);world.add(m)}
  }
  // كثبان بعيدة
  if(def.ground==='sand'||def.ground==='dirt'){const dm=new THREE.MeshStandardMaterial({map:TX.sand,roughness:1,flatShading:true});for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=S*rnd(.62,.9);const m=new THREE.Mesh(new THREE.SphereGeometry(rnd(14,32),10,6,0,Math.PI*2,0,Math.PI/2),dm);m.scale.y=rnd(.25,.5);m.position.set(Math.cos(a)*r,-1,Math.sin(a)*r);world.add(m)}}
  // مية
  waterMesh=null;
  if(def.water){const wm=new THREE.MeshStandardMaterial({color:0x0b2a3a,roughness:.15,metalness:.6,transparent:true,opacity:.92});waterMesh=new THREE.Mesh(new THREE.PlaneGeometry(S*3,S),wm);waterMesh.rotation.x=-Math.PI/2;waterMesh.position.set(0,.05,def.water.z-S/2);world.add(waterMesh);
    // رصيف
    const ed=new THREE.Mesh(boxGeo(S*3,.6,1.2,0,.3,def.water.z+.6),MAT.con);ed.receiveShadow=true;world.add(ed);addBox(new THREE.Vector3(-S*1.5,-9,def.water.z-S),new THREE.Vector3(S*1.5,.0,def.water.z),'water')}
  // الصناديق
  const groups={};const push=(m,g)=>{(groups[m]||(groups[m]=[])).push(g)};
  const winGeo=[];
  for(const b of def.b){
    const y=b.y||0;
    if(b.hollow){const t=.4,door=b.door||'s',dw=3.2;
      const walls=[['n',b.x,b.z-b.d/2,b.w,t],['s',b.x,b.z+b.d/2,b.w,t],['w',b.x-b.w/2,b.z,t,b.d],['e',b.x+b.w/2,b.z,t,b.d]];
      for(const [s,x,z,w,d] of walls){
        if(s===door){const along=w>d,len=along?w:d,half=(len-dw)/2;
          for(const sg of [-1,1]){const cx=along?x+sg*(dw/2+half/2):x,cz=along?z:z+sg*(dw/2+half/2),ww=along?half:w,dd=along?d:half;push(b.m,boxGeo(ww,b.h,dd,cx,y+b.h/2,cz));addBox(new THREE.Vector3(cx-ww/2,y,cz-dd/2),new THREE.Vector3(cx+ww/2,y+b.h,cz+dd/2))}
          const lx=along?w:d;push(b.m,boxGeo(along?dw:w,b.h-2.6,along?d:dw,x,y+2.6+(b.h-2.6)/2,z));
        }else{push(b.m,boxGeo(w,b.h,d,x,y+b.h/2,z));addBox(new THREE.Vector3(x-w/2,y,z-d/2),new THREE.Vector3(x+w/2,y+b.h,z+d/2))}
      }
      push(b.m,boxGeo(b.w,.3,b.d,b.x,y+b.h,b.z));
      continue;
    }
    if(b.inv){}
    else if(b.m==='cnt'&&MODELS.container){const o=MODELS.container.scene.clone(true);const along=b.w>=b.d;const g=new THREE.Group();g.add(o);o.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());o.position.set(-c.x,-bb.min.y,-c.z);const L0=Math.max(sz.x,sz.z),W0=Math.min(sz.x,sz.z),lx=sz.x>=sz.z;
      const inner=new THREE.Group();inner.add(o);inner.scale.set(lx?(along?b.w:b.d)/L0:(along?b.d:b.w)/W0,b.h/sz.y,lx?(along?b.d:b.w)/W0:(along?b.w:b.d)/L0);const outer=new THREE.Group();outer.add(inner);if(along!==lx)outer.rotation.y=Math.PI/2;outer.position.set(b.x,y,b.z);
      const tint=new THREE.Color(b.c||'#a33');o.traverse(m=>{if(m.isMesh){m.material=m.material.clone();const gm=greyMap(m.material.map);if(gm){m.material.map=gm;m.material.color.copy(tint).multiplyScalar(1.35)}else m.material.color.copy(new THREE.Color(1,1,1).lerp(tint,.55));m.castShadow=m.receiveShadow=true}});world.add(outer);b.mesh=outer}
    else if(b.m==='cnt'){const T=TXP.cnt,cm=T&&T.d?new THREE.MeshStandardMaterial({map:T.d,normalMap:T.n||null,roughnessMap:T.r||null,color:b.c,roughness:.9,metalness:.45}):new THREE.MeshStandardMaterial({map:TX.cnt,color:b.c,roughness:.6,metalness:.35});const m=new THREE.Mesh(boxGeo(b.w,b.h,b.d,0,0,0,T&&T.d?2.6:(b.d>b.w?b.d:b.w)),cm);m.position.set(b.x,y+b.h/2,b.z);m.castShadow=m.receiveShadow=true;world.add(m);b.mesh=m}
    else if(b.m==='mtl'&&b.c){const T=TXP.cnt,mm=T&&T.d?new THREE.MeshStandardMaterial({map:T.d,normalMap:T.n||null,roughnessMap:T.r||null,color:b.c,roughness:.9,metalness:.45}):new THREE.MeshStandardMaterial({map:TX.mtl,color:b.c,roughness:.5,metalness:.6});const m=new THREE.Mesh(boxGeo(b.w,b.h,b.d,0,0,0,T&&T.d?2.6:4),mm);m.position.set(b.x,y+b.h/2,b.z);m.castShadow=true;world.add(m)}
    else if(b.m==='snd'&&MODELS.sandbag){ // أكياس رمل حقيقية من Meshy
      const along=b.w>=b.d,len=along?b.w:b.d,n=Math.max(1,Math.round(len/2.6)),seg=len/n;
      for(let i=0;i<n;i++){const o=fitModel(MODELS.sandbag.scene.clone(true),{});const bb=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
        const longX=bb.x>=bb.z;o.scale.set(1,1,1);o.children[0].scale.multiplyScalar(1);
        const sx=seg/(longX?bb.x:bb.z),sy=b.h/bb.y,sz=(along?b.d:b.w)/(longX?bb.z:bb.x);o.scale.set(longX?sx:sz,sy,longX?sz:sx);
        o.rotation.y=along?(longX?0:Math.PI/2):(longX?Math.PI/2:0);if(o.rotation.y)o.scale.set(o.scale.x,o.scale.y,o.scale.z);
        const t=-len/2+seg*(i+.5);o.position.set(b.x+(along?t:0),y,b.z+(along?0:t));world.add(o)}}
    else push(b.m,boxGeo(b.w,b.h,b.d,b.x,y+b.h/2,b.z,b.m==='snd'?1.2:4));
    addBox(new THREE.Vector3(b.x-b.w/2,y,b.z-b.d/2),new THREE.Vector3(b.x+b.w/2,y+b.h,b.z+b.d/2),b.m);
    if(b.win){ // شبابيك
      for(let fy=2;fy<b.h-1;fy+=3.2)for(const side of [0,1,2,3]){const along=side<2?b.w:b.d;for(let k=-along/2+2;k<along/2-1;k+=3){
        const gg=new THREE.PlaneGeometry(1.3,1.7);
        if(side===0){gg.translate(b.x+k,fy+1,b.z+b.d/2+.03)}else if(side===1){gg.rotateY(Math.PI);gg.translate(b.x+k,fy+1,b.z-b.d/2-.03)}else if(side===2){gg.rotateY(Math.PI/2);gg.translate(b.x+b.w/2+.03,fy+1,b.z+k)}else{gg.rotateY(-Math.PI/2);gg.translate(b.x-b.w/2-.03,fy+1,b.z+k)}
        winGeo.push(gg)}}
    }
  }
  for(const m in groups){const g=mergeGeometries(groups[m]);const mesh=new THREE.Mesh(g,MAT[m]||MAT.con);mesh.castShadow=mesh.receiveShadow=true;world.add(mesh)}
  if(winGeo.length){const wmat=MAT.glass.clone();if(def.sky==='night'){wmat.emissive.set(0x5a4520);wmat.emissiveIntensity=.8}world.add(new THREE.Mesh(mergeGeometries(winGeo),wmat))}
  // حدود الخريطة
  const H=S/2;[[0,-H-1,S+4,2],[0,H+1,S+4,2],[-H-1,0,2,S+4],[H+1,0,2,S+4]].forEach(([x,z,w,d])=>addBox(new THREE.Vector3(x-w/2,-5,z-d/2),new THREE.Vector3(x+w/2,40,z+d/2),'edge'));
  // المجسمات
  PROPS.length=0;for(const p of def.p)makeProp(p);
  // الكونتينر الأحمر في مهمة الميناء
  for(const o of def.obj||[])if(o.k==='use')for(const pt of o.pts){const b=def.b.find(b=>b.mesh&&Math.abs(b.x-pt[0])<1.5&&Math.abs(b.z-pt[1])<3.2&&!(b.y>0));if(b){b.mesh.traverse(m=>{if(m.material&&m.material.color)m.material.color.set(m.isMesh&&b.mesh.isGroup?0xd04030:0xa81e14)})}}
  buildNav();
  // الشمس تتبع اللاعب
  sun.position.set(...SKIES[def.sky].sunPos);
}

/* ===================== المجسمات (Props) ===================== */
const PROPS=[];
const propGeoCache={};
function procProp(t){
  const g=new THREE.Group(),M=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),add=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
  if(t==='crate'||t==='ammo'){add(boxGeo(t==='ammo'?.9:1.1,t==='ammo'?.5:1.1,t==='ammo'?.5:1.1,0,t==='ammo'?.25:.55,0,1.1),t==='ammo'?M(0x3d4a2a):MAT.wd);if(t==='ammo'){const s=add(new THREE.BoxGeometry(.6,.02,.3),M(0xe8b33a),0,.51,0)}}
  else if(t==='barrel'){add(new THREE.CylinderGeometry(.42,.42,1.25,18),M(0xa2221a,.5,.4),0,.62,0);add(new THREE.CylinderGeometry(.44,.44,.06,18),M(0x333333,.5,.6),0,.4,0);add(new THREE.CylinderGeometry(.44,.44,.06,18),M(0x333333,.5,.6),0,.9,0)}
  else if(t==='lamp'){add(new THREE.CylinderGeometry(.08,.12,7,8),M(0x444444,.5,.7),0,3.5,0);add(new THREE.BoxGeometry(.5,.18,1.2),M(0x222222),0,7,.4);const l=add(new THREE.BoxGeometry(.4,.05,.9),new THREE.MeshStandardMaterial({color:0xfff1c0,emissive:0xffd890,emissiveIntensity:2}),0,6.9,.4);}
  else if(t==='tower'){const leg=new THREE.CylinderGeometry(.12,.12,6,6);[[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]].forEach(([x,z])=>add(leg,MAT.wd,x,3,z));add(boxGeo(3.4,.25,3.4,0,6,0,1),MAT.wd);[[0,1.6,3.4,.1],[0,-1.6,3.4,.1],[1.6,0,.1,3.4],[-1.6,0,.1,3.4]].forEach(([x,z,w,d])=>add(boxGeo(w,1,d,x,6.6,z,1),MAT.wd));add(new THREE.ConeGeometry(2.8,1.4,4),M(0x5a4a30),0,8.6,0).rotation.y=Math.PI/4}
  else if(t==='jeep'){add(boxGeo(2,1,4.2,0,.9,0,2),M(0xb59a6a,.7,.2));add(boxGeo(1.9,.8,1.9,0,1.8,-.4,2),M(0xa38a5c,.7,.2));[[-1,-1.4],[1,-1.4],[-1,1.4],[1,1.4]].forEach(([x,z])=>{const w=add(new THREE.CylinderGeometry(.45,.45,.35,16),M(0x161616,.9),x,.45,z);w.rotation.z=Math.PI/2})}
  else if(t==='car'){add(boxGeo(1.8,.8,4.2,0,.75,0,2),M([0xdddddd,0x9b1c1c,0x1c3d6b,0x222222][Math.random()*4|0],.35,.6));add(boxGeo(1.6,.6,2,0,1.45,.1,2),MAT.glass);[[-.9,-1.3],[.9,-1.3],[-.9,1.3],[.9,1.3]].forEach(([x,z])=>{const w=add(new THREE.CylinderGeometry(.36,.36,.25,14),M(0x111111),x,.36,z);w.rotation.z=Math.PI/2})}
  else if(t==='tank'){const c=M(0x7d7350,.75,.3);add(boxGeo(3.4,1.2,6.6,0,1,0,2),c);add(boxGeo(2.4,.9,3,0,2,.2,2),c);const gun=add(new THREE.CylinderGeometry(.13,.16,4.4,10),M(0x5d5640,.6,.4),0,2.1,-3);gun.rotation.x=Math.PI/2;add(boxGeo(.8,1,6.8,-1.6,.55,0,2),M(0x2a2a2a,.9));add(boxGeo(.8,1,6.8,1.6,.55,0,2),M(0x2a2a2a,.9))}
  else if(t==='heli'){const c=M(0x2f3b2a,.5,.4);add(new THREE.SphereGeometry(1.4,16,12),c,0,0,0).scale.set(1,.9,2);add(new THREE.CylinderGeometry(.25,.45,5,10),c,0,.2,3.6).rotation.x=Math.PI/2;add(boxGeo(.1,1.4,1,0,.9,6,1),c);const r=add(new THREE.BoxGeometry(11,.06,.35),M(0x111111),0,1.5,0);r.name='rotor';const r2=add(new THREE.BoxGeometry(.35,.06,11),M(0x111111),0,1.5,0);r2.name='rotor';add(boxGeo(.8,.8,.2,0,-.2,-2.6,1),MAT.glass)}
  else if(t==='term'){add(boxGeo(.9,1.6,.6,0,.8,0,1),M(0x2a3038,.5,.6));add(new THREE.PlaneGeometry(.6,.4),new THREE.MeshStandardMaterial({color:0x103018,emissive:0x2bff6a,emissiveIntensity:1.2}),0,1.25,.31)}
  else if(t==='pad'){const m=add(new THREE.CylinderGeometry(6,6,.08,32),M(0x333333,.9),0,.04,0);const h=add(new THREE.PlaneGeometry(4,4),new THREE.MeshStandardMaterial({map:canvasTex(128,128,(g,w,hh)=>{g.fillStyle='#333';g.fillRect(0,0,w,hh);g.fillStyle='#ffd040';g.font='bold 110px Arial';g.textAlign='center';g.fillText('H',64,104)}),transparent:true}),0,.09,0);h.rotation.x=-Math.PI/2}
  else if(t==='palm'){add(new THREE.CylinderGeometry(.18,.28,7,8),M(0x6b4f2c),0,3.5,0);for(let i=0;i<7;i++){const l=add(new THREE.ConeGeometry(.5,3.6,4),M(0x3f7a2c),0,7,0);l.rotation.set(Math.PI/2.4,i/7*Math.PI*2,0);l.position.set(Math.sin(i/7*Math.PI*2)*1.3,6.6,Math.cos(i/7*Math.PI*2)*1.3)}}
  else if(t==='fountain'){add(new THREE.CylinderGeometry(4,4.3,.8,28),MAT.con,0,.4,0);add(new THREE.CylinderGeometry(3.6,3.6,.1,28),new THREE.MeshStandardMaterial({color:0x2a6a8a,roughness:.1,metalness:.5}),0,.75,0);add(new THREE.CylinderGeometry(.5,.7,2.4,12),MAT.con,0,1.2,0)}
  else if(t==='rpg'){add(new THREE.CylinderGeometry(.07,.07,1.1,10),M(0x3d4a2a),0,.3,0).rotation.z=Math.PI/2;add(new THREE.ConeGeometry(.13,.35,10),M(0x4a4a3a),.65,.3,0).rotation.z=-Math.PI/2;add(boxGeo(1.4,.25,.6,0,.12,0,1),MAT.wd)}
  else if(t==='hostage'){}
  return g;
}
const PROP_MODEL={crate:['crate',{h:1.1}],ammo:['crate',{h:.6}],barrel:['barrel',{h:1.25}],jeep:['jeep',{len:4.4}],tank:['tank',{len:7}],heli:['heli',{len:12}],tower:['tower',{h:8.8}],lamp:['lamp',{h:7.4}],crane:['crane',{h:27}],house:['house',{h:7.6}],barrier:['barrier',{len:3.2}]};
const PROP_COL={crate:[.55,1.1],ammo:[.45,.5],barrel:[.42,1.25,'r'],jeep:[[1,2.2],1.9],car:[[.9,2.1],1.6],tank:[[1.8,3.4],2.4],tower:[1.4,6.1,'legs'],term:[.5,1.6],fountain:[4.2,.8,'r'],palm:[.3,7,'r'],lamp:[.15,7,'r'],barrier:[[1.6,.32],.85],house:[[3.3,3.05],7.6]};
function makeProp(p){
  let obj;const pm=PROP_MODEL[p.t];
  if(pm&&MODELS[pm[0]]){obj=fitModel(MODELS[pm[0]].scene.clone(true),pm[1]);if(p.t==='ammo')obj.add(procProp('ammo').children[1]||new THREE.Group())}else obj=procProp(p.t);
  obj.position.set(p.x,p.y||0,p.z);obj.rotation.y=p.r||0;world.add(obj);
  const pr={...p,obj,hp:p.hp||(p.t==='barrel'?30:0),alive:true,box:null};
  const c=PROP_COL[p.t];
  if(c){const hx=Array.isArray(c[0])?c[0][0]:c[0],hz=Array.isArray(c[0])?c[0][1]:c[0];const rot=Math.abs(Math.sin(p.r||0))>.7;const ax=rot?hz:hx,az=rot?hx:hz;
    if(c[2]==='legs'){const ty=MODELS.tower?4.5:6.1;pr.box=addBox(new THREE.Vector3(p.x-1.7,ty-.2,p.z-1.7),new THREE.Vector3(p.x+1.7,ty,p.z+1.7),'tower')}
    else pr.box=addBox(new THREE.Vector3(p.x-ax,0,p.z-az),new THREE.Vector3(p.x+ax,c[1],p.z+az),p.t)}
  if(p.t==='heli'){pr.y=14;pr.ang=0;obj.position.y=14;pr.box=null;
    if(pm&&MODELS.heli){const bb=new THREE.Box3().setFromObject(obj);const top=bb.max.y-obj.position.y;const disc=new THREE.Mesh(new THREE.CircleGeometry(6.2,40),new THREE.MeshBasicMaterial({map:canvasTex(256,256,(g,w,h)=>{const gr=g.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,'rgba(20,20,20,.0)');gr.addColorStop(.2,'rgba(20,20,20,.35)');gr.addColorStop(.95,'rgba(20,20,20,.25)');gr.addColorStop(1,'rgba(20,20,20,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=6;for(let a=0;a<4;a++){g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.cos(a*1.57)*126,128+Math.sin(a*1.57)*126);g.stroke()}}),transparent:true,depthWrite:false,side:THREE.DoubleSide}));disc.rotation.x=-Math.PI/2;disc.position.y=top+.05;disc.name='rotor';obj.add(disc)}}
  if(p.t==='lamp'&&L.sky==='night'&&ST.q!=='low'){const l=new THREE.PointLight(0xffd890,18,20,1.6);l.position.set(p.x,6.6,p.z+.4);world.add(l);
    /* مخروط نور خفيف تحت العمود */const cone=new THREE.Mesh(new THREE.ConeGeometry(2.6,6.6,24,1,true),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.028,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:true}));cone.position.set(p.x,3.3,p.z+.4);world.add(cone)}
  if(p.t==='hostage'){pr.npc=true}
  PROPS.push(pr);return pr;
}

/* ===================== شبكة الحركة (A*) ===================== */
let NAV=null;const NC=1;
function buildNav(){
  const S=L.size,n=Math.ceil(S/NC);const grid=new Uint8Array(n*n);
  for(const b of BOXES){if(b.kind==='edge'||b.kind==='water'&&false)continue;if(b.min.y>1.5)continue;
    const x0=Math.floor((b.min.x-.45+S/2)/NC),x1=Math.floor((b.max.x+.45+S/2)/NC),z0=Math.floor((b.min.z-.45+S/2)/NC),z1=Math.floor((b.max.z+.45+S/2)/NC);
    for(let x=Math.max(0,x0);x<=Math.min(n-1,x1);x++)for(let z=Math.max(0,z0);z<=Math.min(n-1,z1);z++)grid[z*n+x]=1}
  NAV={n,grid,S};
}
function cellOf(x,z){const n=NAV.n;return [clamp(Math.floor((x+NAV.S/2)/NC),0,n-1),clamp(Math.floor((z+NAV.S/2)/NC),0,n-1)]}
function findPath(ax,az,bx,bz){
  const {n,grid}=NAV;let [sx,sz]=cellOf(ax,az),[tx,tz]=cellOf(bx,bz);
  if(grid[tz*n+tx]){let best=null,bd=1e9;for(let r=1;r<6&&!best;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){const x=tx+dx,z=tz+dz;if(x<0||z<0||x>=n||z>=n||grid[z*n+x])continue;const d=dx*dx+dz*dz;if(d<bd){bd=d;best=[x,z]}}if(!best)return null;[tx,tz]=best}
  const start=sz*n+sx,goal=tz*n+tx;if(start===goal)return [];
  const g=new Float32Array(n*n).fill(1e9),came=new Int32Array(n*n).fill(-1),open=[start],inO=new Uint8Array(n*n);g[start]=0;inO[start]=1;let it=0;
  const h=i=>{const x=i%n,z=(i/n)|0;return Math.hypot(x-tx,z-tz)};
  const f=new Float32Array(n*n).fill(1e9);f[start]=h(start);
  while(open.length&&it++<6000){let bi=0;for(let i=1;i<open.length;i++)if(f[open[i]]<f[open[bi]])bi=i;const cur=open[bi];open[bi]=open[open.length-1];open.pop();inO[cur]=0;
    if(cur===goal){const path=[];let c=cur;while(c!==start){path.push([(c%n)*NC-NAV.S/2+NC/2,((c/n)|0)*NC-NAV.S/2+NC/2]);c=came[c]}return path.reverse()}
    const cx=cur%n,cz=(cur/n)|0;
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=n||z>=n)continue;const ni=z*n+x;if(grid[ni])continue;if(dx&&dz&&(grid[cz*n+x]||grid[z*n+cx]))continue;
      const ng=g[cur]+(dx&&dz?1.414:1);if(ng<g[ni]){g[ni]=ng;came[ni]=cur;f[ni]=ng+h(ni);if(!inO[ni]){open.push(ni);inO[ni]=1}}}}
  return null;
}

/* ===================== أشعة وتصادم ===================== */
const _v=new THREE.Vector3();
function rayBox(o,d,b,maxT){let tmin=0,tmax=maxT;for(const a of ['x','y','z']){const inv=1/d[a];let t1=(b.min[a]-o[a])*inv,t2=(b.max[a]-o[a])*inv;if(t1>t2){const t=t1;t1=t2;t2=t}tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);if(tmin>tmax)return -1}return tmin}
function rayWorld(o,d,maxT=300){let best=maxT,hit=null;for(const b of BOXES){if(b.kind==='edge')continue;const t=rayBox(o,d,b,best);if(t>=0&&t<best){best=t;hit=b}}
  if(d.y<0){const tg=-o.y/d.y;if(tg<best){best=tg;hit={ground:1}}}return {t:best,box:hit}}
function losClear(a,b){const d=_v.subVectors(b,a);const len=d.length();d.divideScalar(len);return rayWorld(a,d.clone(),len).t>=len-.05}
// شعاع مع كبسولة (جسم) وكرة (راس)
function raySphere(o,d,c,r){const oc=new THREE.Vector3().subVectors(o,c);const b=oc.dot(d),cc=oc.lengthSq()-r*r,h=b*b-cc;if(h<0)return -1;const t=-b-Math.sqrt(h);return t>0?t:-1}
function rayCyl(o,d,cx,cz,r,y0,y1){const ox=o.x-cx,oz=o.z-cz;const a=d.x*d.x+d.z*d.z;if(a<1e-6)return -1;const b=ox*d.x+oz*d.z,c=ox*ox+oz*oz-r*r,h=b*b-a*c;if(h<0)return -1;const t=(-b-Math.sqrt(h))/a;if(t<0)return -1;const y=o.y+d.y*t;return y>=y0&&y<=y1?t:-1}
// حركة الكبسولة مع الصناديق
function collide(pos,vel,radius,height,dt,stepH=.55){
  let onGround=false;
  // Y
  pos.y+=vel.y*dt;
  let floor=0;
  for(const b of BOXES){if(b.kind==='edge')continue;if(pos.x+radius<=b.min.x||pos.x-radius>=b.max.x||pos.z+radius<=b.min.z||pos.z-radius>=b.max.z)continue;
    if(b.kind==='water'){continue}
    if(pos.y>=b.max.y-stepH-.001&&b.max.y>floor)floor=Math.max(floor,b.max.y);
    else if(vel.y>0&&pos.y+height>b.min.y&&pos.y<b.min.y){pos.y=b.min.y-height;vel.y=0}}
  if(pos.y<=floor){if(floor-pos.y>stepH+.05&&vel.y<=0){}pos.y=floor;if(vel.y<0)vel.y=0;onGround=true}
  // XZ
  for(const ax of ['x','z']){pos[ax]+=vel[ax]*dt;
    for(const b of BOXES){if(pos.y+height<=b.min.y||pos.y>=b.max.y-stepH&&b.kind!=='edge')continue;
      if(pos.x+radius<=b.min.x||pos.x-radius>=b.max.x||pos.z+radius<=b.min.z||pos.z-radius>=b.max.z)continue;
      if(ax==='x')pos.x=vel.x>0?b.min.x-radius:vel.x<0?b.max.x+radius:(pos.x<(b.min.x+b.max.x)/2?b.min.x-radius:b.max.x+radius);
      else pos.z=vel.z>0?b.min.z-radius:vel.z<0?b.max.z+radius:(pos.z<(b.min.z+b.max.z)/2?b.min.z-radius:b.max.z+radius);
    }}
  return onGround;
}

/* ===================== المؤثرات ===================== */
const FX=[];
const tracerMat=new THREE.MeshBasicMaterial({color:0xffe6a0,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false});
const tracerGeo=new THREE.CylinderGeometry(.012,.012,1,4);tracerGeo.rotateX(Math.PI/2);tracerGeo.translate(0,0,.5);
function tracer(a,b,col){const m=new THREE.Mesh(tracerGeo,col?tracerMat.clone():tracerMat);if(col)m.material.color.set(col);m.position.copy(a);m.lookAt(b);m.scale.z=a.distanceTo(b);scene.add(m);FX.push({m,t:.06,k:'tr'})}
const sparkGeo=new THREE.SphereGeometry(.05,4,3);
function sparks(p,col=0xffcc66,n=6){for(let i=0;i<n;i++){const m=new THREE.Mesh(sparkGeo,new THREE.MeshBasicMaterial({color:col}));m.position.copy(p);scene.add(m);FX.push({m,t:rnd(.15,.35),v:new THREE.Vector3(rnd(-3,3),rnd(1,4),rnd(-3,3)),k:'sp'})}}
function puff(p,col=0x8a8070,size=.4,t=.6){const m=new THREE.Mesh(new THREE.SphereGeometry(size,8,6),new THREE.MeshStandardMaterial({color:col,transparent:true,opacity:.6,depthWrite:false}));m.position.copy(p);scene.add(m);FX.push({m,t,t0:t,k:'pf',g:1.8})}
const decalMat=new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
const decals=[];
function bulletHole(p,n){const m=new THREE.Mesh(new THREE.CircleGeometry(.05,8),decalMat);m.position.copy(p).addScaledVector(n,.01);m.lookAt(p.clone().add(n));scene.add(m);decals.push(m);if(decals.length>120)scene.remove(decals.shift())}
const flashLight=new THREE.PointLight(0xffc070,0,8,2);scene.add(flashLight);
function explosion(p,radius,dmg,owner,netOrigin=false){
  sfx('boom',p,1.4);if(camera.position.distanceTo(p)<30)fx.flash&&fx.flash(.35,[1,.8,.5]);shake=Math.max(shake,clamp(1-camera.position.distanceTo(p)/40,0,1)*1.2);
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({color:0xffb040,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.copy(p);scene.add(m);FX.push({m,t:.5,t0:.5,k:'ex',r:radius});
  const l=new THREE.PointLight(0xff9030,80,radius*4,2);l.position.copy(p).y+=1;scene.add(l);FX.push({m:l,t:.4,k:'lt'});
  for(let i=0;i<8;i++)puff(p.clone().add(new THREE.Vector3(rnd(-1.5,1.5),rnd(0,2),rnd(-1.5,1.5))),0x2a2a2a,rnd(.8,1.6),rnd(1.2,2.2));
  sparks(p,0xffaa33,16);
  if(G.mode==='online'){if(!netOrigin&&G.net)G.net.send({t:'boom',p:[p.x,p.y,p.z],r:radius,d:dmg,o:owner});
    // الضرر على اللاعب المحلي بس
    const d=P.pos.distanceTo(p);if(d<radius&&P.alive&&owner!==G.net?.id)hurtPlayer(dmg*(1-d/radius),p,owner);return}
  // اللاعب
  const d=P.pos.clone().setY(P.pos.y+1).distanceTo(p);if(d<radius)hurtPlayer(dmg*(1-d/radius)*(owner==='p'?.5:1),p);
  for(const e of ENEMIES){if(!e.alive)continue;const de=e.pos.clone().setY(e.pos.y+1).distanceTo(p);if(de<radius)damageEnemy(e,dmg*(1-de/radius)*1.2,false,owner==='p',p)}
  for(const pr of PROPS){if(!pr.alive||!pr.hp)continue;const c=pr.obj.position;const dd=c.distanceTo(p);if(dd<radius+2&&dd>.01)damageProp(pr,dmg*(1-dd/(radius+2))*(pr.t==='heli'?.4:2.5),'boom')}
}
function updateFX(dt){
  for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t-=dt;
    if(f.k==='sp'){f.v.y-=12*dt;f.m.position.addScaledVector(f.v,dt)}
    else if(f.k==='pf'){const k=1-f.t/f.t0;f.m.scale.setScalar(1+k*f.g);f.m.material.opacity=.6*(1-k);f.m.position.y+=dt*.8}
    else if(f.k==='ex'){const k=1-f.t/f.t0;f.m.scale.setScalar(.5+k*f.r);f.m.material.opacity=1-k}
    else if(f.k==='lt'){f.m.intensity*=.85}
    else if(f.k==='nade'){updateNade(f,dt)}
    else if(f.k==='rocket'){updateRocket(f,dt)}
    if(f.t<=0){scene.remove(f.m);if(f.m.material&&f.m.material!==tracerMat&&f.m.material.dispose)f.m.material.dispose();FX.splice(i,1)}}
}

/* ===================== الأسلحة ===================== */
const WEAPONS={
 rifle:{name:'رشاش AK',dmg:30,head:2.2,rpm:620,auto:true,mag:30,res:180,spread:.028,ads:.004,recoil:.016,fov:52,reload:2.1,range:220,snd:'rifle'},
 pistol:{name:'مسدس',dmg:36,head:2,rpm:360,auto:false,mag:12,res:72,spread:.03,ads:.008,recoil:.022,fov:60,reload:1.4,range:120,snd:'pistol'},
 sniper:{name:'قناصة',dmg:120,head:3,rpm:48,auto:false,mag:5,res:30,spread:.06,ads:0,recoil:.06,fov:16,reload:2.8,range:600,snd:'sniper',scope:true},
 smg:{name:'رشاش MP5',dmg:22,head:2,rpm:850,auto:true,mag:30,res:180,spread:.032,ads:.008,recoil:.011,fov:58,reload:1.8,range:120,snd:'pistol'},
 shotgun:{name:'خرطوش',dmg:16,head:1.5,rpm:75,auto:false,mag:7,res:35,spread:.075,ads:.06,recoil:.07,fov:62,reload:2.6,range:35,snd:'sniper',pellets:9},
 lmg:{name:'رشاش PKM',dmg:32,head:2,rpm:680,auto:true,mag:100,res:200,spread:.042,ads:.012,recoil:.02,fov:50,reload:4.4,range:240,snd:'rifle'},
 dmr:{name:'قناصة SVD',dmg:75,head:2.6,rpm:160,auto:false,mag:10,res:40,spread:.04,ads:.0015,recoil:.04,fov:28,reload:2.4,range:420,snd:'sniper',scope:true},
 rpg:{name:'آر بي جي',dmg:320,rpm:30,auto:false,mag:1,res:5,spread:.02,ads:.005,recoil:.08,fov:50,reload:3,range:400,snd:'rpg',rocket:true},
};
const VM_FLIP={};
function makeViewModel(k){
  const g=new THREE.Group();const mk=MODELS[k]?k:{rifle:'rifle',pistol:'pistol',sniper:'sniper',rpg:'rpg',smg:'pistol',shotgun:'rifle',lmg:'rifle',dmr:'sniper'}[k];
  if(MODELS[mk]){const o=MODELS[mk].scene.clone(true);const w=fitModel(o,{len:{pistol:.22,rpg:1.0,sniper:1.0,dmr:.95,lmg:.95,shotgun:.82,smg:MODELS.smg?.5:.34}[k]||.8});
    // نخلي السبطانة لقدام (-z)
    const bb=new THREE.Box3().setFromObject(w),sz=bb.getSize(new THREE.Vector3());w.rotation.y=(sz.x>sz.z?-Math.PI/2:0)+(VM_FLIP[k]||0);w.children[0].position.y-=sz.y/2;g.add(w);g.userData.model=true}
  else{const M=(c,r=.5,m=.6)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
    if(k==='pistol'){add(new THREE.BoxGeometry(.035,.05,.2),M(0x1c1c1c),0,0,-.06);add(new THREE.BoxGeometry(.032,.11,.045),M(0x1a1a1a,.8,.2),0,-.07,.01).rotation.x=.2}
    else if(k==='rpg'){add(new THREE.CylinderGeometry(.045,.045,1,12),M(0x3d4a2a,.7,.3),0,0,-.2).rotation.x=Math.PI/2;add(new THREE.ConeGeometry(.08,.25,12),M(0x4a4a3a),0,0,-.8).rotation.x=-Math.PI/2}
    else{const wood=M(0x6b3e1f,.6,.1),met=M(0x2a2a2a,.4,.8);add(new THREE.BoxGeometry(.05,.07,.42),met,0,0,-.12);add(new THREE.CylinderGeometry(.012,.012,.42,8),met,0,.01,-.52).rotation.x=Math.PI/2;add(new THREE.BoxGeometry(.045,.06,.25),wood,0,-.02,.2);add(new THREE.BoxGeometry(.04,.14,.06),met,0,-.09,-.08).rotation.x=-.25;add(new THREE.BoxGeometry(.045,.05,.2),wood,0,-.005,-.36);if(k==='sniper'){add(new THREE.CylinderGeometry(.025,.025,.26,12),met,0,.065,-.1).rotation.x=Math.PI/2;g.scale.set(1,1,1.15)}}}
  // يد بسيطة (جوانتي)
  if(!g.userData.model){const glove=new THREE.MeshStandardMaterial({color:0x2b2b26,roughness:.9});
  const h1=new THREE.Mesh(new THREE.BoxGeometry(.07,.09,.12),glove);h1.position.set(0,-.08,k==='pistol'?.04:.02);g.add(h1);
  if(k!=='pistol'){const h2=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.12),glove);h2.position.set(0,-.05,-.3);g.add(h2)}}
  // فلاش الماسورة
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(.22,.22),new THREE.MeshBasicMaterial({map:canvasTex(64,64,(c,w,h)=>{const gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(.3,'rgba(255,170,60,.9)');gr.addColorStop(1,'rgba(255,120,0,0)');c.fillStyle=gr;c.fillRect(0,0,w,h)}),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  fl.position.set(0,.01,{pistol:-.2,smg:-.42,sniper:-.75,rpg:-.75,dmr:-.72,lmg:-.72,shotgun:-.6}[k]||-.7);fl.visible=false;g.add(fl);g.userData.flash=fl;
  g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.renderOrder=10}});
  return g;
}

/* ===================== اللاعب ===================== */
const P={pos:new THREE.Vector3(),vel:new THREE.Vector3(),yaw:0,pitch:0,hp:100,armor:50,alive:true,crouch:0,onGround:true,
  slot:0,inv:['rifle','pistol'],ammo:{},nades:3,ads:0,fireCD:0,reloadT:0,lastHurt:0,bob:0,kick:0,recoilP:0,stepT:0,sprint:false,kills:0,shots:0,hits:0,heads:0,
  vm:{},vmRoot:new THREE.Group()};
camera.add(P.vmRoot);
const vmLight=new THREE.PointLight(0xffffff,.6,2);vmLight.position.set(.3,.2,0);camera.add(vmLight);
function giveWeapon(k){if(!P.inv.includes(k))P.inv.push(k);P.ammo[k]={mag:WEAPONS[k].mag,res:WEAPONS[k].res};if(!P.vm[k]){P.vm[k]=makeViewModel(k);P.vmRoot.add(P.vm[k])}}
function curW(){return P.inv[P.slot]}
function resetPlayer(inv){
  P.inv=[];P.ammo={};for(const k in P.vm){P.vmRoot.remove(P.vm[k])}P.vm={};
  for(const k of inv)giveWeapon(k);P.slot=0;P.hp=100;P.armor=50;P.alive=true;P.nades=3;P.vel.set(0,0,0);P.reloadT=0;P.ads=0;P.crouch=0;
  showWeapon();
}
function showWeapon(){for(const k in P.vm)P.vm[k].visible=k===curW();updateAmmoHUD()}
function switchWeapon(dir,abs){if(P.reloadT>0)P.reloadT=0;adsLatch=false;const n=P.inv.length;P.slot=abs!=null?clamp(abs,0,n-1):(P.slot+dir+n)%n;P.swapT=.35;showWeapon();sfx('click');{const a=P.ammo[curW()];if(a&&a.mag<=0&&a.res>0)setTimeout(reload,380)}}
function reload(){const k=curW(),a=P.ammo[k],W=WEAPONS[k];if(P.reloadT>0||a.mag>=W.mag||a.res<=0)return;P.reloadT=W.reload;sfx('reload');updateAmmoHUD();if(Math.random()<.25)say('reload')}

/* ===================== الأعداء ===================== */
const ENEMIES=[];
const ETYPES={
 rifle:{hp:100,dmg:9,rate:.13,burst:[3,6],range:60,speed:3.2,acc:1,tint:null},
 sniper:{hp:90,dmg:38,rate:2.6,burst:[1,1],range:160,speed:0,acc:1.4,tint:0x3a4a2a,laser:true},
 heavy:{hp:320,dmg:8,rate:.09,burst:[8,14],range:55,speed:2.2,acc:.85,tint:0x4a2a2a,scale:1.12},
 boss:{hp:1400,dmg:11,rate:.08,burst:[10,18],range:70,speed:2.6,acc:1,tint:0x222222,scale:1.2,boss:true},
};
function makeSoldierMesh(kind,tint){
  const src=(MODELS[kind]&&MODELS[kind].animations.length)?MODELS[kind]:MODELS.soldier;let root,mixer=null,acts={},bones={};
  if(src){root=SkeletonUtils.clone(src.scene);root=fitModel(root,{h:1.8});
    root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;if(tint){o.material=o.material.clone();o.material.color.multiply(new THREE.Color(tint).lerp(new THREE.Color(0xffffff),.35))}}if(o.isBone)bones[o.name.replace('mixamorig:','').replace('mixamorig','')]=o});
    if(src.animations.length){mixer=new THREE.AnimationMixer(root);for(const a of src.animations){const n=a.name.toLowerCase();const key=/death|die|dead|fall/.test(n)?'death':/shoot|fire|aim/.test(n)?'shoot':/idle|look|lower/.test(n)?'idle':n.includes('run')?'run':n.includes('walk')?'walk':n;acts[key]=mixer.clipAction(a)}}
  }else{root=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:tint||0x333333});const b=new THREE.Mesh(new THREE.CapsuleGeometry(.3,1.1,4,8),m);b.position.y=.85;root.add(b);const h=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),m);h.position.y=1.65;root.add(h)}
  // سلاح في الإيد
  const gun=MODELS.rifle?fitModel(MODELS.rifle.scene.clone(true),{len:.85}):(()=>{const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.08,.8),new THREE.MeshStandardMaterial({color:0x1d1d1d,metalness:.6,roughness:.4}));g.add(m);return g})();
  const gb=new THREE.Box3().setFromObject(gun).getSize(new THREE.Vector3());gun.rotation.y=gb.x>gb.z?-Math.PI/2:0;
  const hand=bones.RightHand;const gunHolder=new THREE.Group();gunHolder.add(gun);
  root.add(gunHolder);
  // جهة اليمين للشخصية
  root.updateMatrixWorld(true);let side=-1;if(bones.RightArm){const w=bones.RightArm.getWorldPosition(new THREE.Vector3());side=Math.sign(root.worldToLocal(w).x)||-1}
  gunHolder.position.set(side*.13,1.3,.32);gunHolder.rotation.y=Math.PI;gunHolder.userData.side=side;
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(.35,.35),P.vm.rifle?.userData.flash.material||new THREE.MeshBasicMaterial({color:0xffaa44}));flash.position.set(0,.02,-.55);flash.visible=false;gunHolder.add(flash);
  return {root,mixer,acts,bones,gun:gunHolder,flash};
}
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_Y=new THREE.Vector3(0,1,0);
function aimBone(bone,target){ // يوجّه محور Y بتاع العظمة ناحية نقطة في العالم
  bone.updateMatrixWorld(true);bone.getWorldPosition(_a);bone.getWorldQuaternion(_q);
  _b.copy(_Y).applyQuaternion(_q).normalize();_c.subVectors(target,_a).normalize();
  _q2.setFromUnitVectors(_b,_c).multiply(_q);
  bone.parent.getWorldQuaternion(_q).invert();bone.quaternion.copy(_q.multiply(_q2));bone.updateMatrixWorld(true)}
function poseRifle(m,aimPitch=0){
  const B=m.bones;if(!B.RightArm||!B.LeftArm)return;const root=m.root,side=m.gun.userData.side||-1;
  m.gun.rotation.x=-aimPitch;
  const grip=root.localToWorld(new THREE.Vector3(side*.13,1.26,.22)),fore=root.localToWorld(new THREE.Vector3(side*.11,1.28,.55));
  const rElbow=root.localToWorld(new THREE.Vector3(side*.32,1.05,.05)),lElbow=root.localToWorld(new THREE.Vector3(-side*.05,1.08,.35));
  aimBone(B.RightArm,rElbow);aimBone(B.RightForeArm,grip);aimBone(B.LeftArm,lElbow);aimBone(B.LeftForeArm,fore);
}
function spawnEnemy(def){
  const T=ETYPES[def.type]||ETYPES.rifle,D=DIFFS[ST.diff];
  const s=makeSoldierMesh(def.type==='boss'||def.type==='heavy'?'enemy':'enemy',T.tint);
  if(T.scale)s.root.scale.multiplyScalar(T.scale);
  const e={...def,T,mesh:s,pos:new THREE.Vector3(def.x,def.y||0,def.z),yaw:rnd(0,6.28),hp:T.hp*D.hp,maxhp:T.hp*D.hp,alive:true,state:'idle',alert:0,lastSeen:null,fireT:rnd(.5,1.5),burst:0,path:null,pathT:0,patI:0,react:0,coverT:0,strafe:rnd(-1,1),deadT:0,cur:null,lostT:0,talkT:rnd(4,10)};
  s.root.position.copy(e.pos);world.add(s.root);playAnim(e,'idle');
  if(T.laser){const lm=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,1,4).rotateX(Math.PI/2).translate(0,0,.5),new THREE.MeshBasicMaterial({color:0xff2020,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));lm.visible=false;scene.add(lm);e.laser=lm}
  if(T.boss){e.name='الثعلب'}
  ENEMIES.push(e);return e;
}
function playAnim(e,k,fade=.2){const A=e.mesh.acts;let a=A[k]||(k==='shoot'?A.idle:k==='walk'?A.run:null)||A.idle;if(!a||e.cur===a)return;if(k==='death'){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}a.reset().setEffectiveTimeScale(k==='walk'&&!A.walk?.6:1).fadeIn(fade).play();if(e.cur)e.cur.fadeOut(fade);e.cur=a}
function headPos(e){return new THREE.Vector3(e.pos.x,e.pos.y+1.66*(e.T.scale||1),e.pos.z)}
function damageEnemy(e,dmg,head,byPlayer,from){
  if(!e.alive)return;e.hp-=dmg;e.alert=1;if(e.state!=='cover')e.state='combat';e.lastSeen=P.pos.clone();e.react=0;
  if(e.hp>0&&e.hp<e.maxhp*.65&&e.state!=='cover'&&byPlayer&&Math.random()<.55)tryCover(e);
  if(e.hp<=0){e.alive=false;e.deadT=0;playAnim(e,'death',.1);if(e.laser)e.laser.visible=false;
    if(byPlayer){P.kills++;if(head)P.heads++;killFeed(head?'طلقة في الراس!':'عدو وقع',head);hitMarker(true);if(P.kills===1)say('kill1')}
    // إنذار للي جنبه
    for(const o of ENEMIES)if(o.alive&&o.pos.distanceTo(e.pos)<25){o.alert=1;o.state='combat';o.lastSeen=P.pos.clone()}
    // ساعات يوقع ذخيرة
    {const R0=Math.random(),wk=e.type==='sniper'?(R0<.5?'dmr':'sniper'):e.type==='boss'?'rpg':e.type==='heavy'?'lmg':(R0<.45?'rifle':R0<.75?'smg':'shotgun');const pw=makePickup('wpn',e.pos.x+rnd(-.4,.4),e.pos.z+rnd(-.4,.4),wk);PICKUPS.push(pw);
     if(Math.random()<(P.hp<60?.7:.45))PICKUPS.push(makePickup(P.hp<70&&Math.random()<.7?'med':'ammo',e.pos.x+rnd(-1,1),e.pos.z+rnd(-1,1)))}
    checkObjectives();
  }else if(from)for(const o of ENEMIES)if(o.alive&&o!==e&&o.pos.distanceTo(e.pos)<18){o.alert=Math.max(o.alert,.7)}
}
function enemySees(e){
  const eye=headPos(e),tgt=P.pos.clone().setY(P.pos.y+(P.crouch>.5?1:1.5));const d=eye.distanceTo(tgt);
  const range=e.T.range*(L.sky==='night'?.65:1)*(P.crouch>.5?.75:1);if(d>range*1.4)return false;
  const dir=tgt.clone().sub(eye).normalize();const fwd=new THREE.Vector3(-Math.sin(e.yaw),0,-Math.cos(e.yaw));
  const fov=e.state==='combat'?-1:.25;if(dir.dot(fwd)<fov&&d>4)return false;
  return losClear(eye,tgt);
}
/* ===== ذكاء الأعداء: ساتر حقيقي وقنابل ===== */
let lastEnemyNade=0;
function findCover(e){const pp=P.pos,head=new THREE.Vector3(pp.x,pp.y+1.5,pp.z);let best=null,bd=1e9;
  for(const b of BOXES){if(b.ground||b.kind==='water'||b.max.y-b.min.y<1.0||b.min.y>.5)continue;const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2;const de=Math.hypot(cx-e.pos.x,cz-e.pos.z);if(de>16)continue;
    const away=new THREE.Vector3(cx-pp.x,0,cz-pp.z);if(away.lengthSq()<1)continue;away.normalize();
    const hx=(b.max.x-b.min.x)/2+.7,hz=(b.max.z-b.min.z)/2+.7;const t=Math.min(hx/Math.max(1e-3,Math.abs(away.x)),hz/Math.max(1e-3,Math.abs(away.z)));
    const c=new THREE.Vector3(cx+away.x*t,0,cz+away.z*t);if(BOXES.some(o=>!o.ground&&o.kind!=='water'&&c.x>o.min.x-.35&&c.x<o.max.x+.35&&c.z>o.min.z-.35&&c.z<o.max.z+.35&&o.min.y<1.5))continue;
    if(losClear(new THREE.Vector3(c.x,1.2,c.z),head))continue;const dd=c.distanceTo(e.pos);if(dd<11&&dd<bd){bd=dd;best=c}}
  return best}
function tryCover(e){if(!e.T.speed||(e.coverCD||0)>0)return false;const c=findCover(e);if(!c)return false;e.coverPt=c;e.state='cover';e.coverT2=rnd(2,3.6);e.coverCD=rnd(7,11);if(Math.random()<.35)toast('العدو بيستخبى!');return true}
function enemyNade(e,tgt){const from=headPos(e).clone();const h=new THREE.Vector3(tgt.x-from.x,0,tgt.z-from.z);const d=h.length();h.normalize();const vy=7.5,tt=2*vy/16;const a=clamp(d/(17*tt),.15,1);
  throwNade(from,new THREE.Vector3(h.x*a,(vy-4)/17,h.z*a),'e');e.nadeCD=rnd(14,20);lastEnemyNade=performance.now();toast('⚠ قنبلة! ابعد بسرعة!');sfx('click',null,1)}
function updateEnemy(e,dt){
  const D=DIFFS[ST.diff],T=e.T;
  if(e.mesh.mixer)e.mesh.mixer.update(dt);
  if(e.alive&&e.mesh.bones.RightArm&&(e.pos.distanceTo(P.pos)<70)){e.mesh.root.position.copy(e.pos);e.mesh.root.rotation.y=e.yaw+Math.PI;e.mesh.root.updateMatrixWorld(true);poseRifle(e.mesh)}
  if(!e.alive){e.deadT+=dt;if(!e.mesh.acts.death){e.mesh.root.rotation.x=Math.max(-Math.PI/2,-e.deadT*4)}if(e.deadT>12){world.remove(e.mesh.root)}return}
  const sees=P.alive&&enemySees(e);const toP=P.pos.clone().sub(e.pos);const dist=toP.length();
  if(sees){e.lastSeen=P.pos.clone();e.lostT=0;if(e.state!=='combat'&&e.state!=='cover'){e.alert+=dt*(dist<12?3:1.4)*(P.shotNoise>0?3:1);if(e.alert>=1){e.state='combat';e.react=D.react*rnd(.8,1.3);if(Math.random()<.4)say('spotted');for(const o of ENEMIES)if(o.alive&&o!==e&&o.pos.distanceTo(e.pos)<30&&o.state!=='combat'){o.state='combat';o.lastSeen=P.pos.clone();o.react=D.react*1.5}}}}
  else{e.alert=Math.max(0,e.alert-dt*.2);if(e.state==='combat'){e.lostT+=dt;if(e.lostT>14){e.state='search'}}}
  // سمع ضرب النار
  if(P.shotNoise>0&&e.state!=='combat'&&dist<(P.shotNoise)){e.state='combat';e.lastSeen=P.pos.clone();e.react=D.react*1.3}
  let moveTo=null,speed=0,anim='idle';e.coverCD=Math.max(0,(e.coverCD||0)-dt);e.nadeCD=Math.max(0,(e.nadeCD??rnd(4,9))-dt);
  if(e.state==='cover'){const c=e.coverPt;if(!c){e.state='combat'}else{if(e.pos.distanceTo(c.clone().setY(e.pos.y))>.6){moveTo=c.clone();speed=e.T.speed*1.15;anim='run'}else{anim='idle';e.coverT2-=dt;e.yaw=angLerp(e.yaw,Math.atan2(-toP.x,-toP.z),dt*6)}
    if(e.coverT2<=0||sees&&dist<6){e.state='combat';e.react=Math.min(e.react,.2)}}}
  if(e.state==='idle'){
    if(e.pat&&T.speed){const wp=e.pat[e.patI];moveTo=new THREE.Vector3(wp[0],0,wp[1]);if(e.pos.distanceTo(moveTo.setY(e.pos.y))<1){e.patI=(e.patI+1)%e.pat.length;e.waitT=rnd(1,3)}speed=1.4;anim='walk';if(e.waitT>0){e.waitT-=dt;moveTo=null}}
  }else if(e.state==='combat'||e.state==='search'){
    const tgt=e.lastSeen||P.pos;
    if(sees){e.hideT=0;e.react-=dt;const want=Math.atan2(-(toP.x),-(toP.z));e.yaw=angLerp(e.yaw,want,dt*8);
      if(e.react<=0){e.fireT-=dt;if(e.fireT<=0){enemyShoot(e,dist);if(--e.burst>0)e.fireT=T.rate;else{e.burst=(T.burst[0]+Math.random()*(T.burst[1]-T.burst[0]))|0;e.fireT=rnd(.8,1.6)*(T.rate>1?1:1);if(Math.random()<.22)tryCover(e)}}}
      // حركة جانبية وساتر
      if(T.speed){e.coverT-=dt;if(dist>T.range*.7){moveTo=P.pos.clone();speed=T.speed;anim='run'}else if(dist<5){moveTo=e.pos.clone().sub(toP.clone().normalize().multiplyScalar(3));speed=T.speed*.8;anim='run'}
        else{if(e.coverT<=0){e.strafe=rnd(-1,1)>0?1:-1;e.coverT=rnd(1.2,2.8)}const side=new THREE.Vector3(toP.z,0,-toP.x).normalize().multiplyScalar(e.strafe);moveTo=e.pos.clone().add(side.multiplyScalar(2));speed=T.speed*.45;anim='shoot'}}
      else anim='shoot';
      if(e.laser){e.laser.visible=true;const a=headPos(e);const b=P.pos.clone().setY(P.pos.y+1.3);e.laser.position.copy(a);e.laser.lookAt(b);e.laser.scale.z=a.distanceTo(b)}
    }else{if(e.laser)e.laser.visible=false;e.hideT=(e.hideT||0)+dt;
      if(e.state==='combat'&&e.lastSeen&&e.hideT>2.2&&e.nadeCD<=0&&T.speed&&ST.diff>0&&performance.now()-lastEnemyNade>7000){const dl=e.pos.distanceTo(e.lastSeen);if(dl>7&&dl<26)enemyNade(e,e.lastSeen)}
      if(T.speed&&tgt){moveTo=tgt.clone();speed=e.state==='search'?1.8:T.speed;anim='run';if(e.pos.distanceTo(tgt)<1.5){e.lastSeen=null;e.state=e.state==='search'?'idle':'search';if(e.state==='search')e.lastSeen=e.pos.clone().add(new THREE.Vector3(rnd(-12,12),0,rnd(-12,12)))}}}
  }
  // الحركة بالمسار
  if(moveTo&&speed&&e.y==null||moveTo&&speed&&!(e.y>0)){
    e.pathT-=dt;
    if(!e.path||e.pathT<=0||!e.pathGoal||e.pathGoal.distanceTo(moveTo)>2){const p=findPath(e.pos.x,e.pos.z,moveTo.x,moveTo.z);e.path=p;e.pathGoal=moveTo.clone();e.pathT=rnd(.6,1.2)}
    let wp=e.path&&e.path.length?new THREE.Vector3(e.path[0][0],0,e.path[0][1]):null;
    if(wp&&Math.hypot(wp.x-e.pos.x,wp.z-e.pos.z)<.6){e.path.shift();wp=e.path.length?new THREE.Vector3(e.path[0][0],0,e.path[0][1]):null}
    if(wp){const d=new THREE.Vector3(wp.x-e.pos.x,0,wp.z-e.pos.z).normalize();
      // تفادي الأعداء التانيين
      for(const o of ENEMIES){if(o===e||!o.alive)continue;const dd=e.pos.distanceTo(o.pos);if(dd<1.2&&dd>.01)d.add(e.pos.clone().sub(o.pos).setY(0).normalize().multiplyScalar(.6))}
      d.normalize();const v=new THREE.Vector3(d.x*speed,0,d.z*speed);collide(e.pos,v,.35,1.7,dt,.4);
      if(anim!=='shoot')e.yaw=angLerp(e.yaw,Math.atan2(-d.x,-d.z),dt*6);
      if(Math.random()<dt*2.5)sfx('step',e.pos,.6);
    }else if(anim!=='shoot')anim='idle';
  }else if(anim!=='shoot')anim=e.state==='combat'?'shoot':'idle';
  playAnim(e,anim);
  e.mesh.root.position.copy(e.pos);e.mesh.root.rotation.y=e.yaw+Math.PI;
  if(e.mesh.flashT>0){e.mesh.flashT-=dt;if(e.mesh.flashT<=0)e.mesh.flash.visible=false}
  // ميل الجسم وقت الضرب لو الموديل مالوش أنيميشن ضرب
  const sp=e.mesh.bones.Spine1||e.mesh.bones.Spine;if(sp&&anim==='shoot'&&!e.mesh.acts.shoot){sp.rotation.y=.35}
}
function angLerp(a,b,t){let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*clamp(t,0,1)}
function enemyShoot(e,dist){
  const D=DIFFS[ST.diff],T=e.T;const from=headPos(e).add(new THREE.Vector3(-Math.sin(e.yaw)*.6,-.25,-Math.cos(e.yaw)*.6));
  const moving=P.vel.length()>3,crouch=P.crouch>.5;
  let hitChance=D.acc*T.acc*clamp(1-dist/(T.range*1.3),.15,1)*(moving?.6:1)*(crouch?.75:1)*(P.ads>.5&&T.laser?.85:1);
  const hit=Math.random()<hitChance;
  const tgt=P.pos.clone().setY(P.pos.y+rnd(.8,1.6));if(!hit)tgt.add(new THREE.Vector3(rnd(-1.2,1.2),rnd(-.6,1),rnd(-1.2,1.2)));
  tracer(from,tgt,T.laser?0xff6040:0xffd890);sfx(T.laser?'sniper':e.type==='heavy'||e.type==='boss'?'heavy':'enemy',e.pos,.9);
  e.mesh.flash.visible=true;e.mesh.flashT=.05;
  if(hit)hurtPlayer(T.dmg*D.dmg,from);else if(tgt.distanceTo(camera.position)<3)sfx('whiz');
}

/* ===================== التقاطات ===================== */
let PICKUPS=[];
function makePickup(kind,x,z,wk){const g=new THREE.Group();const col={ammo:0xe8b33a,med:0x3bd16f,armor:0x5aa9ff,nade:0x9a8a5a,wpn:0xffd34a}[kind];
  if(kind==='wpn'){const vm=makeViewModel(wk);vm.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.depthTest=true;o.renderOrder=0;o.layers&&o.layers.set(0)}});if(vm.userData.flash)vm.userData.flash.visible=false;vm.scale.setScalar(wk==='pistol'?2.2:1.6);vm.rotation.set(0,0,Math.PI/2);vm.position.y=.25;g.add(vm)}
  else{const m=new THREE.Mesh(new THREE.BoxGeometry(.45,.3,.3),new THREE.MeshStandardMaterial({color:kind==='med'?0xf2f2f2:col,emissive:col,emissiveIntensity:kind==='med'?.15:.35,roughness:.5}));m.position.y=.3;g.add(m);
   if(kind==='med'){const cm=new THREE.MeshBasicMaterial({color:0xd81e1e});for(const sd of[-1,1]){const a=new THREE.Mesh(new THREE.PlaneGeometry(.2,.06),cm),b=new THREE.Mesh(new THREE.PlaneGeometry(.06,.2),cm);a.position.set(0,.3,sd*.152);b.position.copy(a.position);if(sd<0){a.rotation.y=b.rotation.y=Math.PI}g.add(a,b)}}}
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.2,6,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.35,depthWrite:false}));beam.position.y=1.1;g.add(beam);
  g.position.set(x,0,z);world.add(g);return {kind,g,x,z,wk,alive:true}}

/* ===================== قنابل وصواريخ ===================== */
function throwNade(from,dir,owner='p',net=false){
  const m=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),new THREE.MeshStandardMaterial({color:0x3d4a2a,roughness:.6}));m.position.copy(from);m.castShadow=true;scene.add(m);
  FX.push({m,t:2.4,k:'nade',v:dir.clone().multiplyScalar(17).add(new THREE.Vector3(0,4,0)),owner});
  if(!net&&G.mode==='online'&&G.net)G.net.send({t:'nade',p:[from.x,from.y,from.z],d:[dir.x,dir.y,dir.z]});
}
function updateNade(f,dt){f.v.y-=16*dt;const p=f.m.position;const n=p.clone().addScaledVector(f.v,dt);
  for(const b of BOXES){if(n.x>b.min.x&&n.x<b.max.x&&n.z>b.min.z&&n.z<b.max.z&&n.y>b.min.y&&n.y<b.max.y){if(p.y>=b.max.y-.05){f.v.y=-f.v.y*.35;f.v.x*=.6;f.v.z*=.6;n.y=b.max.y+.08}else{if(p.x<=b.min.x||p.x>=b.max.x)f.v.x*=-.4;else f.v.z*=-.4;n.copy(p)}}}
  if(n.y<.08){n.y=.08;f.v.y=Math.abs(f.v.y)*.3;f.v.x*=.7;f.v.z*=.7}p.copy(n);
  if(f.t<=dt*1.01){explosion(p.clone().setY(p.y+.3),8,170,f.owner,f.net)}}
function fireRocket(from,dir,owner='p',net=false){
  const m=new THREE.Mesh(new THREE.ConeGeometry(.07,.4,8).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x4a4a3a,emissive:0xff7a20,emissiveIntensity:.4}));m.position.copy(from);scene.add(m);
  FX.push({m,t:5,k:'rocket',v:dir.clone().multiplyScalar(55),owner,net});
  if(!net&&G.mode==='online'&&G.net)G.net.send({t:'rkt',p:[from.x,from.y,from.z],d:[dir.x,dir.y,dir.z]});
}
function updateRocket(f,dt){const p=f.m.position;const d=f.v.clone().normalize();const step=f.v.length()*dt;m_lookAt(f.m,d);
  if(Math.random()<.6)puff(p.clone(),0x777777,.18,.7);
  const r=rayWorld(p,d,step);let hitT=r.t<step?r.t:1e9;
  // الهليكوبتر
  for(const pr of PROPS){if(pr.t==='heli'&&pr.alive){const t=raySphere(p,d,pr.obj.position,3.2);if(t>=0&&t<step&&t<hitT)hitT=t}}
  if(G.mode!=='online')for(const e of ENEMIES){if(!e.alive)continue;const t=rayCyl(p,d,e.pos.x,e.pos.z,.45,e.pos.y,e.pos.y+1.9);if(t>=0&&t<step&&t<hitT)hitT=t}
  else for(const rp of Object.values(REMOTE)){if(!rp.alive)continue;const t=rayCyl(p,d,rp.pos.x,rp.pos.z,.45,rp.pos.y,rp.pos.y+1.9);if(t>=0&&t<step&&t<hitT)hitT=t}
  if(hitT<1e9){p.addScaledVector(d,hitT);f.t=0;explosion(p.clone(),7,f.owner==='p'?320:200,f.owner,f.net);return}
  p.addScaledVector(d,step)}
function m_lookAt(m,d){m.lookAt(m.position.clone().add(d))}

/* ===================== حالة اللعبة ===================== */
const G={mode:'menu',mission:0,objI:0,obj:null,paused:true,time:0,defendT:0,useT:0,useI:-1,escort:null,checkpoint:null,net:null,netMode:'ffa',teams:{},scores:{}};
let shake=0;

function startMission(i,fromCheckpoint=false){
  G.mode='campaign';G.mission=i;const M=MISSIONS[i];
  showScreen('s-load');$('#ld-title').textContent=M.name;$('#ld-tip').textContent=TIPS[Math.random()*TIPS.length|0];
  setTimeout(()=>{
    clearEntities();buildLevel(M.build());
    for(const e of L.e)if(!e.spawn)spawnEnemy(e);
    resetPlayer(i>=1?['rifle','pistol','sniper']:['rifle','pistol']);
    P.pos.set(L.start[0],0,L.start[1]);P.yaw=L.start[2];P.pitch=0;
    G.objI=0;G.time=0;P.kills=P.shots=P.hits=P.heads=0;G.useDone={};G.escort=null;G.defendT=0;
    if(fromCheckpoint&&G.checkpoint&&G.checkpoint.m===i){restoreCheckpoint()}
    startObjective();
    PICKUPS=[];for(const p of L.p)if(p.t==='ammo'){PICKUPS.push({kind:'ammo',g:null,x:p.x,z:p.z,alive:true,crate:1});const md=makePickup('med',p.x+1.3,p.z+.4);md.crate=1;PICKUPS.push(md);PICKUPS.push(makePickup('wpn',p.x-1.3,p.z+.4,['shotgun','smg','lmg','dmr'][(PICKUPS.length/3|0)%4]))}
    hud(true);showScreen(null);lockPointer();G.paused=false;
  },60);
}
function clearEntities(){for(const e of ENEMIES){world.remove(e.mesh.root);if(e.laser)scene.remove(e.laser)}ENEMIES.length=0;for(const f of FX)scene.remove(f.m);FX.length=0;for(const d of decals)scene.remove(d);decals.length=0;for(const k in REMOTE){scene.remove(REMOTE[k].mesh.root);REMOTE[k].tag?.remove()}for(const k in REMOTE)delete REMOTE[k];PICKUPS=[]}
function startObjective(){
  const o=L.obj[G.objI];G.obj=o;if(!o)return missionComplete();
  if(o.spawn)for(const e of L.e)if(e.g===o.spawn&&e.spawn&&!e._sp){e._sp=1;const n=spawnEnemy({...e,spawn:0});n.state='combat';n.lastSeen=P.pos.clone()}
  if(o.k==='kill'&&o.spawn==null)for(const e of L.e)if(e.g===o.g&&e.spawn&&!e._sp){e._sp=1;const n=spawnEnemy({...e});n.state='combat';n.lastSeen=P.pos.clone()}
  if(o.k==='defend'){G.defendT=o.sec;G.waveT=0}
  if(o.k==='escort'){const h=PROPS.find(p=>p.t==='hostage');G.escort=spawnHostage(h?h.x:P.pos.x,h?h.z:P.pos.z)}
  say(o.v);renderObj();
  if(G.objI>0){G.checkpoint={m:G.mission,objI:G.objI,pos:P.pos.clone(),yaw:P.yaw,hp:Math.max(P.hp,70),ammo:JSON.parse(JSON.stringify(P.ammo)),inv:[...P.inv],nades:P.nades,dead:ENEMIES.filter(e=>!e.alive).map(e=>ENEMIES.indexOf(e)),props:PROPS.filter(p=>!p.alive).map(p=>PROPS.indexOf(p))};toast('نقطة حفظ')}
}
function restoreCheckpoint(){const c=G.checkpoint;
  // نعيد الأعداء والمجسمات لحالتها
  for(let k=0;k<c.objI;k++){const o=L.obj[k];if(o.spawn)for(const e of L.e)if(e.g===o.spawn&&e.spawn&&!e._sp){e._sp=1;spawnEnemy({...e,spawn:0})}if(o.k==='kill'&&o.spawn==null)for(const e of L.e)if(e.g===o.g&&e.spawn&&!e._sp){e._sp=1;spawnEnemy({...e})}}
  c.dead.forEach(i=>{const e=ENEMIES[i];if(e){e.alive=false;e.hp=0;world.remove(e.mesh.root);if(e.laser)e.laser.visible=false}});
  c.props.forEach(i=>{const p=PROPS[i];if(p){p.alive=false;world.remove(p.obj);if(p.box)BOXES.splice(BOXES.indexOf(p.box),1)}});
  for(const k of c.inv)if(!P.inv.includes(k))giveWeapon(k);P.ammo=JSON.parse(JSON.stringify(c.ammo));P.nades=c.nades;
  P.pos.copy(c.pos);P.yaw=c.yaw;P.hp=c.hp;G.objI=c.objI;showWeapon();
}
function renderObj(){
  const M=MISSIONS[G.mission];$('#obj-title').textContent='المهمة '+(G.mission+1)+' — '+M.name;
  $('#obj-list').innerHTML=L.obj.map((o,i)=>i<G.objI?`<div class="done">✓ ${o.t}</div>`:i===G.objI?`<div>◆ ${o.t}${objExtra(o)}</div>`:'').join('');
}
function objExtra(o){
  if(o.k==='kill'){const left=ENEMIES.filter(e=>e.g===o.g&&e.alive).length;return ` <span style="opacity:.75">(${left} فاضلين)</span>`}
  if(o.k==='use'){const done=Object.keys(G.useDone).length;return o.pts.length>1?` <span style="opacity:.75">(${done}/${o.pts.length})</span>`:''}
  if(o.k==='destroy'){const left=o.ids.filter(id=>PROPS.find(p=>p.id===id&&p.alive)).length;return ` <span style="opacity:.75">(${o.ids.length-left}/${o.ids.length})</span>`}
  if(o.k==='defend')return ` <span style="opacity:.75">(${Math.ceil(G.defendT)} ثانية)</span>`;
  return '';
}
function checkObjectives(){
  if(G.mode!=='campaign'||!G.obj)return;const o=G.obj;let done=false;
  if(o.k==='kill')done=ENEMIES.filter(e=>e.g===o.g).length>0&&!ENEMIES.some(e=>e.g===o.g&&e.alive)&&!L.e.some(e=>e.g===o.g&&e.spawn&&!e._sp);
  if(o.k==='destroy')done=o.ids.every(id=>!PROPS.find(p=>p.id===id&&p.alive));
  if(o.k==='use')done=Object.keys(G.useDone).length>=o.pts.length;
  renderObj();
  if(done)completeObjective();
}
function completeObjective(){sfx('click');G.objI++;setTimeout(()=>{if(G.mode==='campaign')startObjective()},900);G.obj=null}
function missionComplete(){
  G.paused=true;unlockPointer();const i=G.mission;
  const acc=P.shots?Math.round(P.hits/P.shots*100):0;const min=Math.floor(G.time/60),sec=Math.floor(G.time%60);
  const stars=1+(acc>=35?1:0)+(G.deaths?0:1)+(ST.diff>=2?0:0);
  ST.stars[i]=Math.max(ST.stars[i]||0,Math.min(3,stars));ST.unlocked=Math.max(ST.unlocked,i+2);saveST();
  $('#e-title').textContent=i===MISSIONS.length-1?'الحملة خلصت! مصر فخورة بيك يا ب-001':'المهمة نجحت';
  $('#e-stars').textContent='★'.repeat(ST.stars[i])+'☆'.repeat(3-ST.stars[i]);
  $('#e-stats').innerHTML=`<div>الوقت</div><b>${min}:${String(sec).padStart(2,'0')}</b><div>الأعداء</div><b>${P.kills}</b><div>طلقات في الراس</div><b>${P.heads}</b><div>دقة التصويب</div><b>${acc}%</b><div>الصعوبة</div><b>${DIFFS[ST.diff].name}</b>`;
  $('#e-next').style.display=i<MISSIONS.length-1?'':'none';G.checkpoint=null;G.deaths=0;
  showScreen('s-end');hud(false);
}
function spawnHostage(x,z){const s=makeSoldierMesh('hero',0x8a7a5a);s.root.position.set(x,0,z);world.add(s.root);const h={pos:new THREE.Vector3(x,0,z),mesh:s,hp:200,cur:null};playAnim(h,'idle');return h}
function updateEscort(dt){const h=G.escort;if(!h)return;if(h.mesh.mixer)h.mesh.mixer.update(dt);const d=P.pos.distanceTo(h.pos);
  if(d>2.6){const p=findPath(h.pos.x,h.pos.z,P.pos.x,P.pos.z);const wp=p&&p.length?new THREE.Vector3(p[Math.min(1,p.length-1)][0],0,p[Math.min(1,p.length-1)][1]):P.pos;const dir=wp.clone().sub(h.pos).setY(0).normalize();const v=dir.multiplyScalar(d>8?4.5:3);collide(h.pos,v,.35,1.7,dt,.4);h.mesh.root.rotation.y=Math.atan2(dir.x,dir.z);playAnim(h,'run')}else playAnim(h,'idle');
  h.mesh.root.position.copy(h.pos);
  const o=G.obj;if(o&&o.k==='escort'&&Math.hypot(h.pos.x-o.x,h.pos.z-o.z)<o.r&&Math.hypot(P.pos.x-o.x,P.pos.z-o.z)<o.r+4){completeObjective()}}

/* ===================== ضرب النار ===================== */
const rc=new THREE.Vector3();
function hitscan(from,dir,W,main){
  const w=rayWorld(from,dir,W.range);let best=w.t,target=null,head=false;
  if(G.mode==='online'){for(const id in REMOTE){const r=REMOTE[id];if(!r.alive||sameTeam(id))continue;const ht=raySphere(from,dir,new THREE.Vector3(r.pos.x,r.pos.y+1.66,r.pos.z),.16);const bt=rayCyl(from,dir,r.pos.x,r.pos.z,.32,r.pos.y,r.pos.y+(r.crouch?1.2:1.52));
      if(ht>=0&&ht<best){best=ht;target=r;head=true}if(bt>=0&&bt<best){best=bt;target=r;head=false}}}
  else for(const e of ENEMIES){if(!e.alive)continue;const sc=e.T.scale||1;const ht=raySphere(from,dir,headPos(e),.16*sc);const bt=rayCyl(from,dir,e.pos.x,e.pos.z,.32*sc,e.pos.y,e.pos.y+1.52*sc);
      if(ht>=0&&ht<best){best=ht;target=e;head=true}if(bt>=0&&bt<best){best=bt;target=e;head=false}}
  // الهليكوبتر والعربيات والبراميل
  let propHit=null;for(const pr of PROPS){if(!pr.alive||!pr.hp)continue;let t=-1;if(pr.t==='heli')t=raySphere(from,dir,pr.obj.position,3);else if(pr.box)t=rayBox(from,dir,pr.box,best+.01);if(t>=0&&t<=best+.005){best=t;propHit=pr;target=null}}
  const hp=from.clone().addScaledVector(dir,best);
  if(main||Math.random()<.35)tracer(from.clone().add(new THREE.Vector3(0,-.06,0).applyQuaternion(camera.quaternion)).addScaledVector(dir,.8),hp);
  if(target){const fall=clamp(1-best/W.range,.5,1);const dmg=W.dmg*(head?W.head:1)*fall;P.hits++;
    if(G.mode==='online'){G.net.send({t:'hit',to:target.id,d:dmg,h:head});sparks(hp,0xaa1010,5);hitMarker(false)}
    else{damageEnemy(target,dmg,head,true,from);sparks(hp,0x9a0e0e,6);puff(hp,0x6a0a0a,.15,.35);if(target.alive)hitMarker(false)}
    sfx('hit')}
  else if(propHit){damageProp(propHit,W.dmg*(propHit.t==='barrel'?1:propHit.t==='heli'?.25:.3),'gun');sparks(hp,0xffdd88,6);hitMarker(false)}
  else if(w.t<W.range&&best===w.t){sparks(hp);puff(hp,L.ground==='sand'?0xc9a46a:0x8a8070,.12,.4);if(w.box&&!w.box.ground){const n=boxNormal(hp,w.box);bulletHole(hp,n)}else if(w.box?.ground)bulletHole(hp,new THREE.Vector3(0,1,0))}
  return hp;
}
function playerFire(){
  const k=curW(),W=WEAPONS[k],a=P.ammo[k];
  if(P.reloadT>0||P.swapT>0||P.fireCD>0)return;
  if(a.mag<=0){sfx('click');reload();P.fireCD=.25;return}
  a.mag--;P.fireCD=60/W.rpm;P.shots++;P.shotNoise=W.snd==='sniper'?90:60;
  sfx(W.snd,null,1);shake=Math.max(shake,W.recoil*6);
  P.recoilP+=W.recoil*(P.crouch>.5?.7:1);P.kick=1;
  const vm=P.vm[k];if(vm&&vm.userData.flash){vm.userData.flash.visible=true;vm.userData.flash.rotation.z=rnd(0,6);P.flashT=.04}
  flashLight.intensity=6;flashLight.position.copy(camera.position);
  const spread=lerp(W.spread*(P.vel.length()>3?1.6:1)*(P.crouch>.5?.75:1),W.ads,P.ads)*(W.scope&&P.ads<.9?3:1);
  const dir=new THREE.Vector3(rnd(-spread,spread),rnd(-spread,spread),-1).normalize().applyQuaternion(camera.quaternion);
  const from=camera.getWorldPosition(new THREE.Vector3());
  if(W.rocket){fireRocket(from.clone().addScaledVector(dir,1),dir,G.mode==='online'?G.net?.id:'p');updateAmmoHUD();if(a.mag<=0&&a.res>0)setTimeout(reload,300);return}
  let hp;const pel=W.pellets||1;for(let pi=0;pi<pel;pi++){const d2=pi===0?dir:new THREE.Vector3(rnd(-W.spread,W.spread),rnd(-W.spread,W.spread),-1).normalize().applyQuaternion(camera.quaternion);const r=hitscan(from,d2,W,pi===0);if(pi===0)hp=r}
  if(G.mode==='online'&&G.net)G.net.send({t:'shot',a:[from.x,from.y-.1,from.z],b:[hp.x,hp.y,hp.z],w:k});
  updateAmmoHUD();if(a.mag<=0&&a.res>0)setTimeout(reload,250);
}
function boxNormal(p,b){const e=.02;if(Math.abs(p.x-b.min.x)<e)return new THREE.Vector3(-1,0,0);if(Math.abs(p.x-b.max.x)<e)return new THREE.Vector3(1,0,0);if(Math.abs(p.z-b.min.z)<e)return new THREE.Vector3(0,0,-1);if(Math.abs(p.z-b.max.z)<e)return new THREE.Vector3(0,0,1);if(Math.abs(p.y-b.max.y)<e)return new THREE.Vector3(0,1,0);return new THREE.Vector3(0,-1,0)}
function damageProp(pr,dmg,src){
  if(!pr.alive)return;if(pr.t==='heli'&&src!=='boom'&&src!=='gun')return;pr.hp-=dmg;
  if(pr.hp<=0){pr.alive=false;const c=pr.obj.position.clone();
    if(pr.t==='barrel'){world.remove(pr.obj);if(pr.box)BOXES.splice(BOXES.indexOf(pr.box),1);explosion(c.setY(.8),7,190,'p')}
    else if(pr.t==='heli'){explosion(c,10,60,'x');pr.falling=1;toast('الهليكوبتر وقعت!')}
    else{explosion(c.setY(1),8,120,'x');pr.obj.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.multiplyScalar(.15);o.material.map=null;o.material.needsUpdate=true}});pr.burnT=20}
    checkObjectives()}
}
function knife(){if(P.knifeT>0)return;P.knifeT=.6;const from=camera.position,dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
  if(G.mode==='online'){for(const id in REMOTE){const r=REMOTE[id];if(r.alive&&!sameTeam(id)&&r.pos.distanceTo(P.pos)<2.2){G.net.send({t:'hit',to:id,d:110,h:false});hitMarker(true);return}}return}
  for(const e of ENEMIES){if(e.alive&&e.pos.distanceTo(P.pos)<2.2){const to=e.pos.clone().sub(P.pos).normalize();if(to.dot(dir.setY(0).normalize())>.5){damageEnemy(e,e.state==='combat'?110:999,false,true);sfx('hit');return}}}}

/* ===================== ضرر اللاعب ===================== */
function hurtPlayer(dmg,from,killer){
  if(!P.alive||G.mode==='menu')return;
  if(P.armor>0){const a=Math.min(P.armor,dmg*.6);P.armor-=a;dmg-=a}
  P.hp-=dmg;P.lastHurt=0;sfx('hurt');fx.hurt&&fx.hurt(clamp(dmg/25,.3,1));$('#dmg').style.opacity=clamp(dmg/30,.35,.9);setTimeout(()=>$('#dmg').style.opacity=0,220);
  shake=Math.max(shake,.25);
  if(from){const v=from.clone().sub(P.pos);P.hurtDir=Math.atan2(v.x,v.z)}
  if(P.hp<30&&!P.lowSaid){P.lowSaid=1;say('lowhp')}
  if(P.hp<=0)playerDie(killer);
  updateHPHUD();
}
function playerDie(killer){
  P.alive=false;P.hp=0;
  if(G.mode==='online'){G.net.send({t:'die',k:killer});if(G.net.isHost)addScore(killer,G.net.id);killFeed(killer?`${nameOf(killer)} صفّاك`:'مُت',true);toast('اتصفّيت! هترجع بعد ٣ ثواني');setTimeout(()=>onlineRespawn(),3000);return}
  G.deaths=(G.deaths||0)+1;toast('اتصفّيت!');
  setTimeout(()=>{if(G.mode==='campaign')startMission(G.mission,true)},2200);
}

/* ===================== التحكم ===================== */
const keys={};let mouseDown=false,rmb=false,rmbT=0,adsLatch=false;
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys[e.code]=true;
  if(G.paused)return;
  if(e.code==='KeyR')reload();if(e.code==='KeyG')doNade();if(e.code==='KeyV')knife();
  if(/^Digit[1-6]$/.test(e.code))switchWeapon(0,+e.code.slice(5)-1);
  if(e.code==='KeyQ')switchWeapon(1);
  if(e.code==='Tab'){e.preventDefault();showScore(true)}
  if(e.code==='ControlLeft'||e.code==='KeyC')P.crouchToggle=!P.crouchToggle;
});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Tab')showScore(false)});
canvas.addEventListener('mousedown',e=>{ensureAudio();if(G.paused&&G.mode!=='menu'&&!isTouch){lockPointer();return}if(e.button===0)mouseDown=true;if(e.button===2){rmb=true;rmbT=performance.now()}});
addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2){rmb=false;/* ضغطة سريعة = تثبيت التصويب، ضغطة مطوّلة = تصويب طول ما انت ضاغط */if(performance.now()-rmbT<260)adsLatch=!adsLatch;else adsLatch=false}});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(!G.paused)switchWeapon(e.deltaY>0?1:-1)});
addEventListener('mousemove',e=>{if(document.pointerLockElement!==canvas||G.paused)return;const s=.0022*ST.sens*(P.ads>.5?WEAPONS[curW()].fov/72:1);P.yaw-=e.movementX*s;P.pitch-=e.movementY*s*(ST.inv?-1:1);P.pitch=clamp(P.pitch,-1.45,1.45)});
function lockPointer(){if(isTouch)return;try{const r=canvas.requestPointerLock?.();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function unlockPointer(){if(document.pointerLockElement)document.exitPointerLock()}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&(G.mode==='campaign'||G.mode==='online')&&!G.paused&&!isTouch&&!padActive)pause(true)});
function doNade(){if(P.nades<=0||P.nadeCD>0)return;P.nades--;P.nadeCD=1;const dir=new THREE.Vector3(0,.18,-1).normalize().applyQuaternion(camera.quaternion);throwNade(camera.position.clone().addScaledVector(dir,.6),dir,G.mode==='online'?G.net?.id:'p');say('nade');updateAmmoHUD()}
// الدراع
let padActive=false,padPrev={};
function pollPad(dt){const gp=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected);if(!gp)return null;
  const B=i=>gp.buttons[i]?.pressed,dz=v=>Math.abs(v)<.15?0:v;const out={mx:dz(gp.axes[0]),my:dz(gp.axes[1]),lx:dz(gp.axes[2]),ly:dz(gp.axes[3])};
  if(Object.values(out).some(v=>v)||gp.buttons.some(b=>b.pressed))padActive=true;
  const pr=i=>B(i)&&!padPrev[i];
  if(!G.paused){const s=2.6*ST.sens*(P.ads>.5?WEAPONS[curW()].fov/72:1);P.yaw-=out.lx*Math.abs(out.lx)*s*dt*1.4;P.pitch-=out.ly*Math.abs(out.ly)*s*dt*(ST.inv?-1:1);P.pitch=clamp(P.pitch,-1.45,1.45);
    if(pr(2))reload();if(pr(3))switchWeapon(1);if(pr(5))doNade();if(pr(1))P.crouchToggle=!P.crouchToggle;if(pr(4))keys.__use=true;if(pr(11))P.sprintToggle=!P.sprintToggle}
  if(pr(9))G.paused?resume():pause(true);
  out.fire=B(7);out.ads=B(6);out.jump=B(0);out.use=B(4);
  for(let i=0;i<gp.buttons.length;i++)padPrev[i]=B(i);return out}
// اللمس
const T={mx:0,my:0,fire:false,ads:false,joyId:null,lookId:null,lx:0,ly:0,use:false,jump:false};
function setupTouch(){
  $('#touch').classList.remove('hidden');const joy=$('#joy'),k=$('#joyk');
  const jr=()=>joy.getBoundingClientRect();
  joy.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0];T.joyId=t.identifier;ensureAudio()},{passive:false});
  addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===T.joyId){const r=jr();const dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2);const m=Math.min(1,Math.hypot(dx,dy)/60);const a=Math.atan2(dy,dx);T.mx=Math.cos(a)*m;T.my=Math.sin(a)*m;k.style.transform=`translate(${T.mx*45}px,${T.my*45}px)`;P.sprint=m>.95}
    else if(t.identifier===T.lookId){const s=.005*ST.tsens*(P.ads>.5?WEAPONS[curW()].fov/72:1);P.yaw-=(t.clientX-T.lx)*s;P.pitch-=(t.clientY-T.ly)*s;P.pitch=clamp(P.pitch,-1.45,1.45);T.lx=t.clientX;T.ly=t.clientY}}},{passive:false});
  addEventListener('touchend',e=>{for(const t of e.changedTouches){if(t.identifier===T.joyId){T.joyId=null;T.mx=T.my=0;k.style.transform='';P.sprint=false}if(t.identifier===T.lookId)T.lookId=null}});
  canvas.addEventListener('touchstart',e=>{ensureAudio();for(const t of e.changedTouches){if(t.clientX>innerWidth*.35&&T.lookId==null){T.lookId=t.identifier;T.lx=t.clientX;T.ly=t.clientY}}},{passive:true});
  const btn=(id,down,up)=>{const b=$(id);b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');down();const t=e.changedTouches[0];if(id==='#t-fire'&&T.lookId==null){T.lookId=t.identifier;T.lx=t.clientX;T.ly=t.clientY}},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();b.classList.remove('on');up&&up()},{passive:false})};
  btn('#t-fire',()=>T.fire=true,()=>T.fire=false);btn('#t-ads',()=>T.ads=!T.ads);btn('#t-rel',reload);btn('#t-jump',()=>T.jump=true,()=>T.jump=false);
  btn('#t-crouch',()=>P.crouchToggle=!P.crouchToggle);btn('#t-nade',doNade);btn('#t-sw',()=>switchWeapon(1));btn('#t-use',()=>T.use=true,()=>T.use=false);btn('#t-pause',()=>pause(true));
}

/* ===================== تحديث اللاعب ===================== */
function updatePlayer(dt,pad){
  const W=WEAPONS[curW()];
  if(!P.alive){camera.position.set(P.pos.x,P.pos.y+.4,P.pos.z);return}
  let fx=0,fz=0;
  if(keys.KeyW||keys.ArrowUp)fz-=1;if(keys.KeyS||keys.ArrowDown)fz+=1;if(keys.KeyA||keys.ArrowLeft)fx-=1;if(keys.KeyD||keys.ArrowRight)fx+=1;
  if(pad){fx+=pad.mx;fz+=pad.my}if(isTouch){fx+=T.mx;fz+=T.my}
  const mag=Math.min(1,Math.hypot(fx,fz));if(mag>0){const s=mag/Math.hypot(fx,fz);fx*=s;fz*=s}
  const wantCrouch=P.crouchToggle;P.crouch=lerp(P.crouch,wantCrouch?1:0,dt*10);
  const sprint=(keys.ShiftLeft||P.sprint||P.sprintToggle)&&fz<-.3&&P.ads<.3&&P.crouch<.5;if(!(fz<-.3))P.sprintToggle=false;
  if(sprint||P.reloadT>0)adsLatch=false;const ads=(rmb||adsLatch||pad?.ads||T.ads)&&P.reloadT<=0&&!sprint;P.ads=lerp(P.ads,ads?1:0,dt*(W.scope?16:12));
  const speed=(sprint?7.2:4.6)*(P.crouch>.5?.5:1)*(P.ads>.5?.6:1);
  const sin=Math.sin(P.yaw),cos=Math.cos(P.yaw);
  const wx=(fx*cos+fz*sin)*speed,wz=(-fx*sin+fz*cos)*speed;
  const acc=P.onGround?14:3;P.vel.x=lerp(P.vel.x,wx,clamp(dt*acc,0,1));P.vel.z=lerp(P.vel.z,wz,clamp(dt*acc,0,1));
  if((keys.Space||pad?.jump||T.jump)&&P.onGround&&P.crouch<.5){P.vel.y=6.2;P.onGround=false}
  P.vel.y-=18*dt;
  // طلوع سلم برج المراقبة: قف قدام البرج وامشي لقدام (W) أو اضغط مسافة
  {P.climb=false;for(const tw of PROPS){if(tw.t!=='tower'||!tw.box)continue;const dx=tw.x-P.pos.x,dz=tw.z-P.pos.z,dd=Math.hypot(dx,dz),top=tw.box.max.y;
    if(dd>2.7||P.pos.y>top+.4)continue;const fwdX=-Math.sin(P.yaw),fwdZ=-Math.cos(P.yaw),facing=(fwdX*dx+fwdZ*dz)/Math.max(.01,dd);
    if(!P.ladTip&&P.pos.y<1){P.ladTip=1;toast(isTouch?'عشان تطلع البرج: بُص عليه وامشي لقدام':'عشان تطلع البرج: بُص عليه واضغط W')}
    const want=(fz<-.3&&facing>.35)||((keys.Space||pad?.jump||T.jump)&&facing>.2);if(!want)continue;
    const outside=Math.max(Math.abs(dx),Math.abs(dz))>1.78;
    if(P.pos.y<top+.05){P.climb=true;P.vel.y=3.4;if(outside){P.vel.x*=.15;P.vel.z*=.15}else{P.vel.x=-dx/dd*2.5;P.vel.z=-dz/dd*2.5}}
    else{P.climb=true;P.vel.y=Math.max(P.vel.y,0);P.vel.x=dx/dd*3;P.vel.z=dz/dd*3}
    if(P.climb){P.stepT-=dt*3;if(P.stepT<=0){P.stepT=1.2;sfx('step',null,.5)}}break}}
  const h=1.8-P.crouch*.65;
  P.onGround=collide(P.pos,P.vel,.35,h,dt);
  // سور البرج: متقعش من فوق؛ للنزول امشي لورا (S) عند الحافة أو اقفز (مسافة)
  for(const tw of PROPS){if(tw.t!=='tower'||!tw.box)continue;const top=tw.box.max.y,dx=P.pos.x-tw.x,dz=P.pos.z-tw.z;
    if(P.pos.y>top-.25&&P.pos.y<top+1&&Math.max(Math.abs(dx),Math.abs(dz))<1.75&&!P.climb){const jump=keys.Space||pad?.jump||T.jump,L2=1.42;
      if(!jump&&(Math.abs(dx)>L2||Math.abs(dz)>L2)){if(fz>.3){P.pos.x=tw.x+clamp(dx,-1.9,1.9)*1.25;P.pos.z=tw.z+clamp(dz,-1.9,1.9)*1.25;P.vel.set(0,-2.5,0);P.descend=tw}else{P.pos.x=tw.x+clamp(dx,-L2,L2);P.pos.z=tw.z+clamp(dz,-L2,L2)}}}}
  if(P.descend){if(P.onGround||P.pos.y<.1)P.descend=null;else P.vel.y=Math.max(P.vel.y,-3)}
  if(L.water&&P.pos.z<L.water.z-.5&&P.pos.y<.2){P.pos.z=L.water.z+.5} // متنزلش في المية
  // الكاميرا
  const eye=1.65-P.crouch*.6;const moving=Math.hypot(P.vel.x,P.vel.z);
  if(P.onGround&&moving>.5){P.bob+=dt*moving*1.7;P.stepT-=dt*moving;if(P.stepT<=0){P.stepT=sprint?2.1:2.6;sfx('step',null,.7)}}
  const bobY=Math.sin(P.bob*2)*.035*(1-P.ads*.8),bobX=Math.cos(P.bob)*.02*(1-P.ads*.8);
  P.recoilP=lerp(P.recoilP,0,dt*7);
  shake=Math.max(0,shake-dt*2);
  camera.position.set(P.pos.x,P.pos.y+eye+bobY,P.pos.z);
  camera.rotation.order='YXZ';camera.rotation.z=0;camera.rotation.y=P.yaw+(Math.random()-.5)*shake*.03;camera.rotation.x=P.pitch+P.recoilP+(Math.random()-.5)*shake*.03;
  const fov=lerp(72+(sprint?6:0),W.fov,P.ads*(W.scope?1:.9));camera.fov=lerp(camera.fov,fov,dt*14);camera.updateProjectionMatrix();
  // المنظار
  const scoped=W.scope&&P.ads>.4;$('#scope').style.display=scoped?'block':'none';$('#cross').style.opacity=P.ads>.5||sprint?0:1;
  // السلاح في الإيد
  // لو قدامك حيطة/كونتينر قريب: السلاح يترفع ويرجع لورا بدل ما يدخل جوه الحيطة
  {const ox=camera.position.x,oy=camera.position.y-.1,oz=camera.position.z,dx=-Math.sin(P.yaw)*Math.cos(P.pitch),dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*Math.cos(P.pitch);let best=2;
   for(const b of BOXES){let t0=0,t1=best;const o=[ox,oy,oz],d=[dx,dy,dz],mn=[b.min.x,b.min.y,b.min.z],mx=[b.max.x,b.max.y,b.max.z];let ok=true;
     for(let q=0;q<3;q++){if(Math.abs(d[q])<1e-6){if(o[q]<mn[q]||o[q]>mx[q]){ok=false;break}continue}let ta=(mn[q]-o[q])/d[q],tb=(mx[q]-o[q])/d[q];if(ta>tb){const tt=ta;ta=tb;tb=tt}t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1){ok=false;break}}
     if(ok&&t0<best)best=t0}
   P.wallK=lerp(P.wallK||0,clamp((1.15-best)/.8,0,1),dt*12)}
  for(const k in P.vm){const vm=P.vm[k];if(k!==curW())continue;vm.visible=!scoped;
    P.kick=lerp(P.kick,0,dt*14);
    const hip=new THREE.Vector3(k==='pistol'?.16:.2,k==='pistol'?-.17:-.2,k==='pistol'?-.38:-.42),adsP=new THREE.Vector3(0,k==='pistol'?-.115:-.135,k==='pistol'?-.32:-.36);
    const p=hip.lerp(adsP,P.ads);p.x+=bobX;p.y+=bobY*.6-(P.swapT>0?P.swapT*.8:0)-(P.reloadT>0?.12:0)-(sprint?.05:0);p.z+=P.kick*.06;
    p.z+=(P.wallK||0)*.32;p.y-=(P.wallK||0)*.08;p.x+=(P.wallK||0)*.05;vm.position.copy(p);vm.rotation.set((P.wallK||0)*1.0+P.kick*.12+(P.reloadT>0?.5:0)+(sprint?-.25:0),(sprint?.5:0)+(P.knifeT>0?.6:0),P.reloadT>0?.4:0);
    if(P.flashT>0){P.flashT-=dt;if(P.flashT<=0)vm.userData.flash.visible=false}}
  flashLight.intensity*=.5;
  // ضرب
  P.fireCD-=dt;P.swapT=Math.max(0,(P.swapT||0)-dt);P.nadeCD=Math.max(0,(P.nadeCD||0)-dt);P.knifeT=Math.max(0,(P.knifeT||0)-dt);P.shotNoise=Math.max(0,(P.shotNoise||0)-dt*200);
  const firing=mouseDown&&document.pointerLockElement===canvas||pad?.fire||T.fire;
  if(firing&&!sprint){if(W.auto||!P.trig)playerFire();P.trig=true}else P.trig=false;
  if(P.reloadT>0){P.reloadT-=dt;if(P.reloadT<=0){const k=curW(),a=P.ammo[k],n=Math.min(WEAPONS[k].mag-a.mag,a.res);a.mag+=n;a.res-=n;updateAmmoHUD()}}
  // علاج
  P.lastHurt+=dt;if(DIFFS[ST.diff].regen&&P.lastHurt>5&&P.hp<100){P.hp=Math.min(100,P.hp+dt*12);if(P.hp>40)P.lowSaid=0;updateHPHUD()}
  // التقاطات
  for(const pk of PICKUPS){if(!pk.alive)continue;if(pk.g)pk.g.rotation.y+=dt*2;const d=Math.hypot(P.pos.x-pk.x,P.pos.z-pk.z);if(d<2){
    if(pk.kind==='ammo'){for(const k of P.inv){const W2=WEAPONS[k];P.ammo[k].res=Math.min(W2.res*1.5|0,P.ammo[k].res+W2.mag*(pk.crate?3:1))}P.nades=Math.min(5,P.nades+(pk.crate?2:0));toast(pk.crate?'خدت ذخيرة وقنابل':'ذخيرة')}
    if(pk.kind==='med'){if(P.hp>=100&&!pk.crate)continue;P.hp=Math.min(100,P.hp+40);toast('إسعافات +٤٠');P.lowSaid=0}
    if(pk.kind==='wpn'){const k=pk.wk,W2=WEAPONS[k];if(P.inv.includes(k)){P.ammo[k].res=Math.min(W2.res*1.5|0,P.ammo[k].res+W2.mag*2);toast('خدت ذخيرة '+W2.name)}else if(P.inv.length<6){giveWeapon(k);P.ammo[k]={mag:W2.mag,res:W2.mag*2};toast('خدت '+W2.name+' — اضغط '+(P.inv.length)+' عشان تمسكه')}else{P.ammo[k]&&(P.ammo[k].res+=W2.mag);toast('ذخيرة')}sfx('reload')}
    if(pk.crate){pk.alive=false;if(pk.g)pk.g.visible=false;setTimeout(()=>{pk.alive=true;if(pk.g)pk.g.visible=true},pk.kind==='med'?45000:30000)}else{pk.alive=false;world.remove(pk.g)}
    updateAmmoHUD();updateHPHUD()}}
}

/* ===================== المهمة كل فريم ===================== */
function updateMission(dt,pad){
  const o=G.obj;if(!o)return;G.time+=dt;
  let marker=null;
  const use=keys.KeyE||pad?.use||T.use;
  if(o.k==='reach'){marker=[o.x,1.5,o.z];if(Math.hypot(P.pos.x-o.x,P.pos.z-o.z)<o.r)completeObjective()}
  if(o.k==='pick'){marker=[o.x,1,o.z];if(Math.hypot(P.pos.x-o.x,P.pos.z-o.z)<2){giveWeapon('rpg');P.slot=P.inv.indexOf('rpg');showWeapon();const pr=PROPS.find(p=>p.t==='rpg');if(pr)world.remove(pr.obj);toast('معاك آر بي جي — زرار ٤');completeObjective()}}
  if(o.k==='use'){let near=-1;let nd=1e9;o.pts.forEach((p,i)=>{if(G.useDone[i])return;const d=Math.hypot(P.pos.x-p[0],P.pos.z-p[1]);if(d<nd){nd=d;near=i}});
    if(near>=0){const p=o.pts[near];marker=[p[0],1.4,p[1]];
      if(nd<3){$('#prog').style.display='block';$('#prog-t').textContent=(use?'جاري… ':'اضغط E (أو زرار تفاعل) واستنى: ')+p[2];
        if(use){G.useT+=dt;$('#prog-bar').style.width=(G.useT/o.hold*100)+'%';if(G.useT>=o.hold){G.useDone[near]=1;G.useT=0;sfx('click');toast('تم');
          // الإنذار
          for(const e of ENEMIES)if(e.alive&&e.pos.distanceTo(P.pos)<45){e.state='combat';e.lastSeen=P.pos.clone()}
          checkObjectives()}}else{G.useT=Math.max(0,G.useT-dt*2);$('#prog-bar').style.width=(G.useT/o.hold*100)+'%'}}
      else{$('#prog').style.display='none';G.useT=0}}}
  else $('#prog').style.display='none';
  if(o.k==='kill'){const t=ENEMIES.filter(e=>e.g===o.g&&e.alive);if(t.length&&t.length<=3){let best=null,bd=1e9;for(const e of t){const d=e.pos.distanceTo(P.pos);if(d<bd){bd=d;best=e}}if(best&&bd>12)marker=[best.pos.x,best.pos.y+2.2,best.pos.z]}}
  if(o.k==='destroy'){const t=PROPS.find(p=>o.ids.includes(p.id)&&p.alive);if(t)marker=[t.obj.position.x,t.obj.position.y+2.5,t.obj.position.z];else{checkObjectives();return}}
  if(o.k==='escort'){marker=[o.x,1.5,o.z];updateEscort(dt)}
  if(o.k==='defend'){marker=[o.x,1.5,o.z];const inside=Math.hypot(P.pos.x-o.x,P.pos.z-o.z)<o.r+6;if(inside)G.defendT-=dt;G.waveT-=dt;
    if(G.waveT<=0){G.waveT=12;const pool=L.e.filter(e=>e.g===o.g);for(let i=0;i<3;i++){const d=pool[(Math.random()*pool.length)|0];const n=spawnEnemy({...d,spawn:0});n.state='combat';n.lastSeen=new THREE.Vector3(o.x,0,o.z)}}
    if(G.time%1<dt)renderObj();if(G.defendT<=0){for(const e of ENEMIES)if(e.g===o.g&&e.alive)damageEnemy(e,9999,false,false);completeObjective()}}
  setMarker(marker);
}
const _p=new THREE.Vector3();
function setMarker(m){const el=$('#marker');if(!m){el.style.display='none';return}
  _p.set(...m);const d=_p.distanceTo(P.pos);_p.project(camera);let x=(_p.x*.5+.5)*innerWidth,y=(-_p.y*.5+.5)*innerHeight;
  if(_p.z>1){x=innerWidth-x;y=innerHeight-40}x=clamp(x,30,innerWidth-30);y=clamp(y,60,innerHeight-60);
  el.style.display='block';el.style.left=x+'px';el.style.top=y+'px';$('#marker-d').textContent=Math.round(d)+' م'}

/* ===================== الواجهة ===================== */
function hud(on){$('#hud').classList.toggle('hidden',!on);if(on&&isTouch)setupTouchOnce();updateAmmoHUD();updateHPHUD()}
let touchReady=false;function setupTouchOnce(){if(!touchReady){touchReady=true;setupTouch()}}
function updateAmmoHUD(){const k=curW();if(!k)return;const a=P.ammo[k];$('#wname').textContent=WEAPONS[k].name;$('#mag').textContent=a.mag;$('#res').textContent=a.res;{let h=$('#relhint');if(!h){h=document.createElement('div');h.id='relhint';h.style.cssText='font-size:13px;color:#ffd34a;margin-top:2px';$('#ammo').appendChild(h)}const low=a.mag<=Math.ceil(WEAPONS[k].mag*.3);h.textContent=P.reloadT>0?'بيعمّر…':a.mag===0&&a.res===0?'مفيش ذخيرة — دوّر على سلاح أو ذخيرة':low&&a.res>0?(isTouch?'دوس ↻ للتعمير':'اضغط R للتعمير'):''}$('#nades').textContent='قنابل: '+P.nades}
function updateHPHUD(){$('#hp-bar').style.width=clamp(P.hp,0,100)+'%';$('#hp-bar').style.background=P.hp<30?'#e2453c':'';$('#ar-bar').style.width=clamp(P.armor,0,100)*2+'%';$('#hp-n').textContent=Math.ceil(Math.max(0,P.hp))}
let toastT=0;function toast(s){const t=$('#toast');t.textContent=s;t.style.opacity=1;toastT=2}
function hitMarker(kill){const h=$('#hitmark');h.classList.toggle('k',kill);h.style.opacity=1;clearTimeout(h._t);h._t=setTimeout(()=>h.style.opacity=0,kill?300:120)}
function killFeed(s,red){const d=document.createElement('div');d.textContent=s;if(red)d.style.color='#ffb0a0';$('#kills').prepend(d);setTimeout(()=>d.remove(),4000)}
const mini=$('#mini').getContext('2d');
function drawMini(){
  const c=mini,W=180,R=W/2,sc=1.6;c.clearRect(0,0,W,W);c.save();c.beginPath();c.arc(R,R,R,0,7);c.clip();c.translate(R,R);c.rotate(P.yaw);
  c.fillStyle='rgba(255,255,255,.22)';for(const b of BOXES){if(b.kind==='edge'||b.kind==='water')continue;const x=(b.min.x-P.pos.x)*sc,z=(b.min.z-P.pos.z)*sc;if(Math.abs(x)>140||Math.abs(z)>140)continue;c.fillRect(x,z,(b.max.x-b.min.x)*sc,(b.max.z-b.min.z)*sc)}
  if(G.mode==='campaign')for(const e of ENEMIES){if(!e.alive||e.state!=='combat'&&e.pos.distanceTo(P.pos)>25)continue;c.fillStyle=e.state==='combat'?'#ff4a3a':'#ffaa3a';c.beginPath();c.arc((e.pos.x-P.pos.x)*sc,(e.pos.z-P.pos.z)*sc,3.5,0,7);c.fill()}
  else for(const id in REMOTE){const r=REMOTE[id];if(!r.alive)continue;if(!sameTeam(id)&&!r.firedT)continue;c.fillStyle=sameTeam(id)?'#5aa9ff':'#ff4a3a';c.beginPath();c.arc((r.pos.x-P.pos.x)*sc,(r.pos.z-P.pos.z)*sc,3.5,0,7);c.fill()}
  const mk=G.obj&&(G.obj.x!=null?[G.obj.x,G.obj.z]:null);if(mk){c.fillStyle='#e8b33a';c.fillRect((mk[0]-P.pos.x)*sc-4,(mk[1]-P.pos.z)*sc-4,8,8)}
  c.restore();c.fillStyle='#fff';c.beginPath();c.moveTo(R,R-7);c.lineTo(R-5,R+5);c.lineTo(R+5,R+5);c.fill();
}
const TIPS=['اركع (C) عشان الأعداء يشوفوك أصعب وتنشينك يبقى أدق','البراميل الحمرا بتنفجر — استخدمها ضد العربيات','القناص بيبان بليزر أحمر قبل ما يضرب','لو اتصابت، استخبى ورا ساتر والصحة هترجع لوحدها','الضرب في الراس بيخلّص على العدو بسرعة','القنبلة بتتنط من على الحيطان — استغلها'];

/* ===================== الأونلاين ===================== */
const REMOTE={};
function sameTeam(id){if(G.netMode!=='tdm'||!G.net)return false;return G.teams[id]&&G.teams[id]===G.teams[G.net.id]}
function makeRemote(id,name){const team=G.teams[id];const s=makeSoldierMesh('hero',G.netMode==='tdm'?(team==='A'?0x4a78b0:0xb04a3a):[0x6b8f4a,0x8a6a3a,0x4a6a8a,0x8a4a6a,0x6a6a6a,0x9a8a4a][Object.keys(REMOTE).length%6]);world.add(s.root);
  const tag=document.createElement('div');tag.className='nametag';tag.style.cssText='position:fixed;transform:translate(-50%,-100%);font-weight:900;font-size:13px;text-shadow:0 1px 3px #000;pointer-events:none;z-index:9;white-space:nowrap';tag.textContent=name;document.body.append(tag);
  return REMOTE[id]={id,name,mesh:s,pos:new THREE.Vector3(),tpos:new THREE.Vector3(),yaw:0,tyaw:0,alive:true,tag,cur:null,crouch:false,firedT:0}}
function updateRemotes(dt){for(const id in REMOTE){const r=REMOTE[id];if(r.mesh.mixer)r.mesh.mixer.update(dt);
  const mv=r.pos.distanceTo(r.tpos);r.pos.lerp(r.tpos,clamp(dt*12,0,1));r.yaw=angLerp(r.yaw,r.tyaw,dt*12);
  r.mesh.root.visible=r.alive;r.mesh.root.position.copy(r.pos);r.mesh.root.rotation.y=r.yaw+Math.PI;
  playAnim(r,r.anim||'idle');r.firedT=Math.max(0,r.firedT-dt);
  if(r.mesh.flashT>0){r.mesh.flashT-=dt;if(r.mesh.flashT<=0)r.mesh.flash.visible=false}
  const hp=_p.set(r.pos.x,r.pos.y+2.05,r.pos.z).project(camera);const vis=r.alive&&hp.z<1&&(sameTeam(id)||losClear(camera.position,new THREE.Vector3(r.pos.x,r.pos.y+1.6,r.pos.z)));
  r.tag.style.display=vis?'block':'none';r.tag.style.left=(hp.x*.5+.5)*innerWidth+'px';r.tag.style.top=(-hp.y*.5+.5)*innerHeight+'px';r.tag.style.color=G.netMode==='tdm'?(G.teams[id]==='A'?'#8ec2ff':'#ff9a8a'):'#fff'}}
let netSendT=0;
function netTick(dt){if(!G.net)return;netSendT-=dt;if(netSendT<=0){netSendT=1/20;const sp=Math.hypot(P.vel.x,P.vel.z);G.net.send({t:'st',p:[+P.pos.x.toFixed(2),+P.pos.y.toFixed(2),+P.pos.z.toFixed(2)],y:+P.yaw.toFixed(3),a:!P.alive?'death':sp>5.5?'run':sp>.5?'walk':'idle',c:P.crouch>.5?1:0,l:P.alive?1:0})}}
function onNet(m,from){
  if(m.t==='st'){let r=REMOTE[from];if(!r){const pl=G.players?.find(p=>p.id===from);r=makeRemote(from,pl?.name||'لاعب')}r.tpos.set(...m.p);r.tyaw=m.y;r.anim=m.a;r.crouch=!!m.c;if(!r.alive&&m.l){r.pos.copy(r.tpos)}r.alive=!!m.l}
  if(m.t==='shot'){const a=new THREE.Vector3(...m.a),b=new THREE.Vector3(...m.b);tracer(a,b);sfx(WEAPONS[m.w]?.snd||'rifle',a,.9);const r=REMOTE[from];if(r){r.mesh.flash.visible=true;r.mesh.flashT=.05;r.firedT=2}if(b.distanceTo(camera.position)<3)sfx('whiz')}
  if(m.t==='hit'&&m.to===G.net.id&&P.alive){hurtPlayer(m.d,REMOTE[from]?.pos.clone(),from)}
  if(m.t==='nade'){throwNade(new THREE.Vector3(...m.p),new THREE.Vector3(...m.d),from,true)}
  if(m.t==='rkt'){fireRocket(new THREE.Vector3(...m.p),new THREE.Vector3(...m.d),from,true)}
  if(m.t==='boom'){const p=new THREE.Vector3(...m.p);const d=P.pos.distanceTo(p);if(d<m.r&&P.alive)hurtPlayer(m.d*(1-d/m.r),p,m.o)}
  if(m.t==='die'){const kn=nameOf(m.k),vn=nameOf(from);killFeed(m.k===G.net.id?`صفّيت ${vn}`:m.k&&m.k!==from?`${kn} صفّى ${vn}`:`${vn} مات`,m.k===G.net.id);if(m.k===G.net.id){hitMarker(true);P.kills++}if(G.net.isHost){addScore(m.k,from)}}
  if(m.t==='score'){G.scores=m.s;renderNetInfo();if(m.end)onlineEnd(m.win)}
  if(m.t==='start'){beginOnline(m)}
}
function nameOf(id){if(id===G.net?.id)return 'إنت';return G.players?.find(p=>p.id===id)?.name||'لاعب'}
function addScore(killer,victim){const s=G.scores;if(killer&&killer!==victim){s[killer]=(s[killer]||0)+1}else if(victim){s[victim]=(s[victim]||0)-1}
  let end=false,win=null;const goal=G.netMode==='tdm'?30:20;
  if(G.netMode==='tdm'){const t={A:0,B:0};for(const id in s)t[G.teams[id]]+=(s[id]||0);s.__A=t.A;s.__B=t.B;if(t.A>=goal||t.B>=goal){end=true;win=t.A>=goal?'A':'B'}}
  else for(const id in s)if(!id.startsWith('__')&&s[id]>=goal){end=true;win=id}
  G.net.send({t:'score',s,end,win});G.scores=s;renderNetInfo();if(end)onlineEnd(win)}
function renderNetInfo(){const s=G.scores;const el=$('#netinfo');
  if(G.netMode==='tdm')el.innerHTML=`<span style="color:#8ec2ff">الأزرق ${s.__A||0}</span> — <span style="color:#ff9a8a">${s.__B||0} الأحمر</span>`;
  else{const me=s[G.net.id]||0;const top=Math.max(0,...Object.entries(s).filter(([k])=>!k.startsWith('__')).map(([,v])=>v));el.textContent=`نقطك: ${me} · الأعلى: ${top} · الهدف ٢٠`}}
function showScore(on){const el=$('#score');if(G.mode!=='online'){el.classList.add('hidden');return}el.classList.toggle('hidden',!on);if(!on)return;
  const rows=(G.players||[]).map(p=>({n:p.id===G.net.id?p.name+' (إنت)':p.name,s:G.scores[p.id]||0,t:G.teams[p.id]})).sort((a,b)=>b.s-a.s);
  el.innerHTML='<table><tr><th>اللاعب</th>'+(G.netMode==='tdm'?'<th>الفريق</th>':'')+'<th>نقط</th></tr>'+rows.map(r=>`<tr><td>${r.n}</td>${G.netMode==='tdm'?`<td style="color:${r.t==='A'?'#8ec2ff':'#ff9a8a'}">${r.t==='A'?'الأزرق':'الأحمر'}</td>`:''}<td>${r.s}</td></tr>`).join('')+'</table>'}
function beginOnline(m){
  G.mode='online';G.netMode=m.mode;G.teams=m.teams;G.players=m.players;G.scores={};
  clearEntities();const A=ARENAS.find(a=>a.id===m.map)||ARENAS[0];buildLevel(A.build());
  resetPlayer(['rifle','pistol','sniper']);P.kills=0;
  for(const pl of m.players)if(pl.id!==G.net.id)makeRemote(pl.id,pl.name);
  onlineRespawn(true);G.obj=null;$('#obj').style.display='none';
  // ذخيرة في الخريطة
  PICKUPS=[];for(const p of L.p)if(p.t==='ammo'||p.t==='crate')PICKUPS.push({kind:'ammo',g:null,x:p.x,z:p.z,alive:true,crate:1});
  const rp=L.p.find(p=>p.t==='rpg');if(!rp){makeProp({t:'rpg',x:0,z:4})}
  hud(true);showScreen(null);lockPointer();G.paused=false;renderNetInfo();toast(m.mode==='tdm'?'فرق ضد بعض — أول فريق يوصل ٣٠':'كل واحد لنفسه — أول واحد يوصل ٢٠');
}
function onlineRespawn(first){
  const sp=L.spawns;let best=sp[0],bd=-1;for(const s of sp){let md=1e9;for(const id in REMOTE){const r=REMOTE[id];if(r.alive&&!sameTeam(id))md=Math.min(md,Math.hypot(r.pos.x-s[0],r.pos.z-s[1]))}if(first)md=Math.random()*100;if(md>bd){bd=md;best=s}}
  P.pos.set(best[0]+rnd(-1,1),0,best[1]+rnd(-1,1));P.yaw=Math.atan2(best[0],best[1]);P.hp=100;P.armor=50;P.alive=true;P.nades=2;
  for(const k of P.inv){P.ammo[k]={mag:WEAPONS[k].mag,res:WEAPONS[k].res}}if(P.inv.includes('rpg')){P.inv=P.inv.filter(k=>k!=='rpg');P.vmRoot.remove(P.vm.rpg);delete P.vm.rpg;P.slot=0}
  showWeapon();updateHPHUD()}
function onlineEnd(win){G.paused=true;unlockPointer();
  const t=G.netMode==='tdm'?(win===G.teams[G.net.id]?'فريقك كسب! 🏆':'فريقك خسر المرة دي'):(win===G.net.id?'إنت الكسبان! 🏆':`${nameOf(win)} كسب الماتش`);
  $('#e-title').textContent=t;$('#e-stars').textContent='';const rows=(G.players||[]).map(p=>`<div>${p.name}</div><b>${G.scores[p.id]||0}</b>`).join('');$('#e-stats').innerHTML=rows;
  $('#e-next').style.display='none';$('#e-retry').textContent=G.net.isHost?'ماتش جديد':'استنى الهوست';$('#e-retry').disabled=!G.net.isHost;showScreen('s-end');hud(false)}
function pickup_rpg_online(){const pr=PROPS.find(p=>p.t==='rpg'&&p.alive);if(pr&&Math.hypot(P.pos.x-pr.x,P.pos.z-pr.z)<1.8&&!P.inv.includes('rpg')){giveWeapon('rpg');P.ammo.rpg={mag:1,res:2};P.slot=P.inv.indexOf('rpg');showWeapon();toast('معاك آر بي جي');pr.alive=false;pr.obj.visible=false;setTimeout(()=>{pr.alive=true;pr.obj.visible=true},45000)}}

/* ===================== الحلقة الرئيسية ===================== */
const clock=new THREE.Clock();let hpd=0;
function loop(){
  requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);
  if(window.__noTick)return;
  tick(dt);fx.render(dt);
}
function tick(dt){
  const pad=pollPad(dt);
  if(!G.paused&&(G.mode==='campaign'||G.mode==='online')){
    updatePlayer(dt,pad);
    if(G.mode==='campaign'){for(const e of ENEMIES)updateEnemy(e,dt);updateMission(dt,pad)}
    else{updateRemotes(dt);netTick(dt);pickup_rpg_online()}
    updateProps(dt);
    keys.__use=false;
  }else if(G.mode==='menu'){menuCam(dt)}
  updateFX(dt);
  if(subT>0){subT-=dt;if(subT<=0)$('#sub').style.display='none'}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('#toast').style.opacity=0}
  // الشمس والظل يتبعوا الكاميرا
  const S=SKIES[curSky];sun.position.set(camera.position.x+S.sunPos[0]*.5,S.sunPos[1]*.5,camera.position.z+S.sunPos[2]*.5);sun.target.position.set(camera.position.x,0,camera.position.z);
  if(skyMesh)skyMesh.position.copy(camera.position);
  if(!G.paused&&G.mode!=='menu'&&(hpd+=dt)>.1){hpd=0;drawMini()}
}
function updateProps(dt){for(const pr of PROPS){
  if(pr.t==='heli'){if(pr.alive){pr.ang+=dt*.25;const r=26;pr.obj.position.set(pr.x+Math.cos(pr.ang)*r,pr.y+Math.sin(pr.ang*2)*2,pr.z+Math.sin(pr.ang)*r);pr.obj.rotation.y=-pr.ang;pr.obj.rotation.z=.15;
      pr.obj.traverse(o=>{if(o.name==='rotor')o.rotation.y+=dt*30});if(Math.random()<dt*2)sfx('rotor',pr.obj.position,1);
      // الهليكوبتر بتضرب
      if(G.mode==='campaign'&&P.alive){pr.fireT=(pr.fireT||2)-dt;const hp=pr.obj.position.clone().setY(pr.obj.position.y-1.5);if(pr.fireT<=0&&losClear(hp,camera.position)){pr.fireT=pr.burst>0?.1:rnd(2.5,4);pr.burst=pr.burst>0?pr.burst-1:10;if(pr.burst>0){const hit=Math.random()<DIFFS[ST.diff].acc*.45;const tg=camera.position.clone();if(!hit)tg.add(new THREE.Vector3(rnd(-2,2),rnd(-1,.5),rnd(-2,2)));tracer(hp,tg,0xffaa60);sfx('heavy',pr.obj.position,.9);if(hit)hurtPlayer(9*DIFFS[ST.diff].dmg,hp)}}}}
    else if(pr.falling){pr.obj.position.y-=dt*9;pr.obj.rotation.y+=dt*4;if(Math.random()<.5)puff(pr.obj.position.clone(),0x222222,1,1.5);if(pr.obj.position.y<1){pr.falling=0;explosion(pr.obj.position.clone().setY(1),10,80,'x');pr.obj.rotation.z=.6;pr.burnT=30}}}
  if(pr.burnT>0){pr.burnT-=dt;if(Math.random()<dt*6)puff(pr.obj.position.clone().add(new THREE.Vector3(rnd(-1,1),1.5,rnd(-1,1))),0x1a1a1a,rnd(.5,1),rnd(1.5,2.5))}
}}
let menuA=0;function menuCam(dt){menuA+=dt*.05;if(!L)return;camera.position.set(Math.cos(menuA)*40,14,Math.sin(menuA)*40);camera.lookAt(0,2,0);for(const pr of PROPS)if(pr.t==='heli'){}}

/* ===================== الشاشات ===================== */
function showScreen(id){$$('.scr').forEach(s=>s.classList.toggle('on',s.id===id))}
function pause(on){if(G.mode==='menu')return;G.paused=true;unlockPointer();showScreen('s-pause');mouseDown=rmb=false}
function resume(){showScreen(null);G.paused=false;lockPointer();clock.getDelta()}
function ensureAudio(){if(AC.state!=='running')AC.resume()}
$('#p-resume').onclick=resume;$('#s-pause').addEventListener('click',e=>{if(e.target.id==='s-pause')resume()});
$('#p-restart').onclick=()=>{if(G.mode==='campaign')startMission(G.mission,true);else{resume();P.hp=0;playerDie(null)}};
$('#p-quit').onclick=()=>toMenu();
function toMenu(){if(G.net){G.net.close();G.net=null}G.mode='menu';G.paused=true;hud(false);clearEntities();$('#obj').style.display='';$('#netinfo').textContent='';$$('.nametag').forEach(n=>n.remove());buildMenuScene();showScreen('s-main')}
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>{ensureAudio();const g=b.dataset.go;if(g==='main')showScreen('s-main');if(g==='campaign'){renderCampaign();showScreen('s-campaign')}if(g==='online'){renderOnline();showScreen('s-online')}if(g==='settings'){renderSettings();showScreen('s-settings')}}));
function seg(el,items,cur,on){el.innerHTML='';items.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.classList.toggle('on',i===cur);b.onclick=()=>{[...el.children].forEach(c=>c.classList.remove('on'));b.classList.add('on');on(i)};el.append(b)})}
function renderCampaign(){
  $('#missions').innerHTML=MISSIONS.map((m,i)=>{const lock=i+1>ST.unlocked;const s=ST.stars[i]||0;return `<button class="mcard ${lock?'lock':''}" data-i="${i}" ${lock?'disabled':''}><div class="n">المهمة ${i+1}</div><h3>${m.name}</h3><p>${m.place}</p><div class="st">${lock?'🔒':'★'.repeat(s)+'☆'.repeat(3-s)}</div></button>`}).join('');
  $$('.mcard').forEach(c=>c.onclick=()=>{if(!c.disabled)openBrief(+c.dataset.i)});
  seg($('#diffseg'),DIFFS.map(d=>d.name),ST.diff,i=>{ST.diff=i;saveST()});
}
function openBrief(i){const M=MISSIONS[i];G.mission=i;$('#b-num').textContent=(i+1)+' / '+MISSIONS.length;$('#b-title').textContent=M.name;$('#b-place').textContent=M.place;$('#b-text').textContent=M.brief;
  const def=M.build();$('#b-obj').innerHTML=def.obj.map(o=>`<li>${o.t}</li>`).join('');
  $('#b-ctrl').textContent=isTouch?'على الموبايل: الجويستيك شمال للحركة، واسحب على اليمين عشان تبص.':'كيبورد: WASD حركة · ماوس تنشين وضرب · R تعمير · G قنبلة · E تفاعل · C ركوع · Shift جري';
  G.checkpoint=null;G.deaths=0;showScreen('s-brief')}
$('#b-go').onclick=()=>{ensureAudio();startMission(G.mission)};
$('#e-next').onclick=()=>{openBrief(G.mission+1)};
$('#e-retry').onclick=()=>{if(G.mode==='online'){if(G.net?.isHost)hostStart();return}G.checkpoint=null;startMission(G.mission)};
$('#e-menu').onclick=()=>toMenu();
function renderSettings(){
  const s=$('#st-sens'),ts=$('#st-tsens');s.value=ST.sens;ts.value=ST.tsens;$('#st-sens-v').textContent=ST.sens;$('#st-tsens-v').textContent=ST.tsens;
  s.oninput=()=>{ST.sens=+s.value;$('#st-sens-v').textContent=s.value;saveST()};ts.oninput=()=>{ST.tsens=+ts.value;$('#st-tsens-v').textContent=ts.value;saveST()};
  const v=$('#st-vol');v.value=ST.vol;v.oninput=()=>{ST.vol=+v.value;master.gain.value=ST.vol;saveST()};
  $('#st-inv').checked=ST.inv;$('#st-inv').onchange=e=>{ST.inv=e.target.checked;saveST()};
  const Q=['low','mid','high'];seg($('#qseg'),['خفيفة','متوسطة','عالية'],Q.indexOf(ST.q),i=>{ST.q=Q[i];saveST();fx.setQuality(ST.q)});
}
// المشاركة
const URL_='https://aldeebdata.com/deeb-war/',MSG='جرّب «الديب — مهمة ب-001» لعبة حرب مصرية ببلاش، والعب ضدي أونلاين: ';
$('#sharebtn').onclick=()=>{$('#sh-wa').href='https://wa.me/?text='+encodeURIComponent(MSG+URL_);$('#sh-ms').href='fb-messenger://share/?link='+encodeURIComponent(URL_);$('#sh-fb').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(URL_);$('#sh-tg').href='https://t.me/share/url?url='+encodeURIComponent(URL_)+'&text='+encodeURIComponent(MSG);showScreen('s-share')};
$('#sh-copy').onclick=()=>{navigator.clipboard?.writeText(URL_);toast('اتنسخ')};$('#sh-close').onclick=()=>showScreen('s-main');

/* ===================== شاشة الأونلاين ===================== */
let lobby={mode:0,map:0};
function renderOnline(){
  $('#o-name').value=ST.name||'';
  seg($('#modeseg'),['كل واحد لنفسه','فرق'],lobby.mode,i=>{lobby.mode=i;if(G.net?.isHost)pushLobby()});
  seg($('#mapseg'),ARENAS.map(a=>a.name),lobby.map,i=>{lobby.map=i;if(G.net?.isHost)pushLobby()});
  const code=new URLSearchParams(location.search).get('room');if(code)$('#o-code').value=code.toUpperCase();
}
function status(s){$('#o-status').textContent=s}
function myName(){const n=($('#o-name').value||'').trim()||'لاعب '+((Math.random()*90+10)|0);ST.name=n;saveST();return n}
function players(){return G.net.peers()}
function pushLobby(){if(!G.net)return;const pl=G.net.players;G.players=pl;$('#o-players').innerHTML=pl.map(p=>`<li>${p.name}${p.id===G.net.id?' (إنت)':''}${p.host?' — الهوست':''}</li>`).join('');if(G.net.isHost)G.net.send({t:'lobby',pl,mode:lobby.mode,map:lobby.map})}
$('#o-host').onclick=async()=>{ensureAudio();if(G.net)G.net.close();status('بنفتح الغرفة…');
  try{G.net=new Net(onNetRaw,onPeers);const code=await G.net.host(myName());$('#o-roomcode').textContent=code;$('#o-lobby').classList.remove('hidden');$('#o-start').disabled=false;$('#o-start').style.display='';status('الغرفة جاهزة — ابعت الكود لصحابك');pushLobby()}
  catch(e){status('مقدرناش نفتح الغرفة. اتأكد إن النت شغال وجرّب تاني.')}};
$('#o-join').onclick=async()=>{ensureAudio();const code=$('#o-code').value.trim().toUpperCase();if(code.length<4){status('اكتب كود الغرفة الأول');return}if(G.net)G.net.close();status('بندخل الغرفة…');
  try{G.net=new Net(onNetRaw,onPeers);await G.net.join(code,myName());$('#o-roomcode').textContent=code;$('#o-lobby').classList.remove('hidden');$('#o-start').style.display='none';status('دخلت! استنى الهوست يبدأ الماتش')}
  catch(e){status('الكود غلط أو الغرفة اتقفلت. اتأكد من الكود وجرّب تاني.')}};
$('#o-copy').onclick=()=>{navigator.clipboard?.writeText($('#o-roomcode').textContent);status('الكود اتنسخ')};
$('#o-wa').onclick=()=>{const c=$('#o-roomcode').textContent;open('https://wa.me/?text='+encodeURIComponent(`تعالى العب معايا «الديب» أونلاين 🔥\nكود الغرفة: ${c}\n${URL_}?room=${c}`),'_blank')};
$('#o-back').onclick=()=>{if(G.net){G.net.close();G.net=null}$('#o-lobby').classList.add('hidden');status('');showScreen('s-main')};
$('#o-start').onclick=()=>hostStart();
function hostStart(){const pl=G.net.players;if(pl.length<2){status('لازم لاعب تاني على الأقل يدخل الغرفة');return}
  const teams={};pl.forEach((p,i)=>teams[p.id]=i%2?'B':'A');
  const m={t:'start',mode:lobby.mode?'tdm':'ffa',map:ARENAS[lobby.map].id,teams,players:pl};G.net.send(m);beginOnline(m)}
function onNetRaw(m,from){if(m.t==='lobby'){G.players=m.pl;lobby.mode=m.mode;lobby.map=m.map;$('#o-players').innerHTML=m.pl.map(p=>`<li>${p.name}${p.id===G.net.id?' (إنت)':''}${p.host?' — الهوست':''}</li>`).join('');status(`النظام: ${m.mode?'فرق':'كل واحد لنفسه'} · الخريطة: ${ARENAS[m.map].name}`);return}onNet(m,from)}
function onPeers(ev,id){if(ev==='join'||ev==='leave'){pushLobby();if(ev==='leave'&&REMOTE[id]){scene.remove(REMOTE[id].mesh.root);world.remove(REMOTE[id].mesh.root);REMOTE[id].tag.remove();delete REMOTE[id];if(G.mode==='online')killFeed(nameOf(id)+' خرج')}}
  if(ev==='hostlost'){toast('الهوست خرج — الماتش وقف');setTimeout(toMenu,2000)}}

/* ===================== البداية ===================== */
function buildMenuScene(){const A=MISSIONS[0].build();A.e=[];buildLevel(A);camera.fov=60;camera.updateProjectionMatrix()}
(async()=>{
  showScreen('s-load');$('#ld-title').textContent='بنجهّز الميدان…';$('#ld-tip').textContent=TIPS[0];
  await loadModels(p=>$('#ld-bar').style.width=(p*100)+'%');
  buildMenuScene();showScreen('s-main');
  if(new URLSearchParams(location.search).get('room')){renderOnline();showScreen('s-online')}
  loop();
  // للاختبار الآلي
  window.__deeb={giveWeapon,switchWeapon,keys,poseRifle,makeSoldierMesh,world,scene,THREE,firePlayer:()=>{P.fireCD=0;playerFire()},tick,render:()=>fx.render(.016),enemySees,losClear,headPos,G,P,ENEMIES,PROPS,startMission,MISSIONS,camera,BOXES,REMOTE,beginOnline,damageEnemy,getPick:()=>PICKUPS};
})();
