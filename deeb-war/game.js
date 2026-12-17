// DEEB GAMES — «الديب: مهمة ب-001» — لعبة أكشن مصرية ثلاثية الأبعاد
// Developed and provided by : Mohammad Aldeeb — aldeebdata.com
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Water} from 'three/addons/objects/Water.js';
import {setupFX,qualityButton,isMobile,skyEnvironment} from '../js/deeb-fx.js?v=1';

const $=id=>document.getElementById(id);
const PI=Math.PI,V=THREE.Vector3,clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,R=Math.random;
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
const pick=a=>a[(rnd()*a.length)|0];
const TOUCH=matchMedia('(pointer:coarse)').matches;

/* ---------------- save ---------------- */
const SK='deebwar_save';const save={open:1,stars:[],sens:1,voice:true,invy:false};
try{Object.assign(save,JSON.parse(localStorage.getItem(SK)||'{}'));}catch(e){}
const persist=()=>{try{localStorage.setItem(SK,JSON.stringify(save));}catch(e){}};

/* ---------------- renderer ---------------- */
const renderer=new THREE.WebGLRenderer({antialias:!isMobile,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.03,900);camera.rotation.order='YXZ';scene.add(camera);
const fx=setupFX(renderer,scene,camera,{id:'deebwar',ao:false,bloom:.55,bloomThreshold:1.15,bloomRadius:.6,aoRadius:.9,aoIntensity:1,contrast:1.14,saturation:1.04,vignette:.4,grain:.04,warm:[1.05,1,.93],ca:.0016});
qualityButton(fx,document.body,'bottom:auto;top:calc(env(safe-area-inset-top) + 140px);left:14px;font-size:11px;padding:4px 10px;opacity:.7');
const ANI=Math.min(8,renderer.capabilities.getMaxAnisotropy());

const hemi=new THREE.HemisphereLight(0xffd9b0,0x3a3028,.55);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffb070,3);sun.castShadow=true;
const SM=isMobile?1024:2048;sun.shadow.mapSize.set(SM,SM);
Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:160});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;
scene.add(sun,sun.target);
const SUNDIR=new V(-.55,.42,-.72).normalize();
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sd:{value:SUNDIR.clone()},sc:{value:new THREE.Color()},haze:{value:1}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(800,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 top,hor,sd,sc;uniform float haze;varying vec3 p;
 float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
 float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float y=max(p.y,0.);vec3 c=mix(hor,top,pow(y,.55));float d=max(dot(p,sd),0.);
  c+=sc*(pow(d,900.)*30.+pow(d,40.)*.6+pow(d,6.)*.25);
  vec2 q=p.xz/(p.y+.25)*2.;float cl=n(q)*.5+n(q*2.3)*.3+n(q*5.1)*.2;c=mix(c,c*.55+hor*.25,smoothstep(.45,.85,cl)*.6*haze*smoothstep(0.,.25,p.y));
  c=mix(c,hor*.6,smoothstep(.02,-.2,p.y));gl_FragColor=vec4(c,1.);}`}));
sky.frustumCulled=false;scene.add(sky);
scene.fog=new THREE.FogExp2(0x9a6a4a,.011);

/* ---------------- procedural textures ---------------- */
function tex(draw,w=512,h=512,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANI;return t;}
function noise(g,w,h,n,cols,a,b,al){for(let i=0;i<n;i++){g.globalAlpha=R()*al;g.fillStyle=cols[i%cols.length];const s=a+R()*(b-a);g.fillRect(R()*w,R()*h,s,s);}g.globalAlpha=1;}
function blot(g,x,y,r,col,al){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col.replace('A',al));gr.addColorStop(1,col.replace('A',0));g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
const TX={};
function makeTextures(){
 TX.asphalt=tex((g,w,h)=>{g.fillStyle='#3c3b3a';g.fillRect(0,0,w,h);noise(g,w,h,9000,['#2a2928','#55524e','#1d1c1b','#6a6560'],1,3,.5);
  for(let i=0;i<10;i++)blot(g,R()*w,R()*h,30+R()*70,'rgba(20,18,16,A)',.35);
  for(let i=0;i<6;i++){g.fillStyle=`rgba(${R()>.5?'70,68,64':'30,29,28'},.5)`;g.fillRect(R()*w,R()*h,40+R()*120,30+R()*80);}
  g.strokeStyle='rgba(15,14,13,.7)';g.lineWidth=1.5;for(let i=0;i<14;i++){g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=R()*30-15;y+=R()*30-15;g.lineTo(x,y);}g.stroke();}});
 TX.road=tex((g,w,h)=>{g.drawImage(TX.asphalt.image,0,0);g.fillStyle='rgba(235,230,215,.85)';g.fillRect(14,0,8,h);g.fillRect(w-22,0,8,h);
  for(let y=0;y<h;y+=128){g.fillRect(w/2-5,y+20,10,64);}noise(g,w,h,1500,['#3c3b3a'],2,5,.8);});
 TX.concrete=tex((g,w,h)=>{g.fillStyle='#8f8b84';g.fillRect(0,0,w,h);noise(g,w,h,7000,['#7a766f','#a29e96','#6a665f'],1,3,.45);
  for(let i=0;i<14;i++)blot(g,R()*w,R()*h,20+R()*80,'rgba(60,55,48,A)',.25);g.fillStyle='rgba(50,48,44,.6)';g.fillRect(0,0,w,3);g.fillRect(0,0,3,h);});
 TX.tile=tex((g,w,h)=>{const s=64;for(let y=0;y<h;y+=s)for(let x=0;x<w;x+=s){const v=150+R()*25;g.fillStyle=((x+y)/s)%2?`rgb(${v},${v-8},${v-20})`:`rgb(${v-30},${v-45},${v-55})`;g.fillRect(x+1,y+1,s-2,s-2);}noise(g,w,h,3000,['#555','#ddd'],1,2,.25);for(let i=0;i<8;i++)blot(g,R()*w,R()*h,40,'rgba(40,35,30,A)',.3);},256,256);
 TX.curb=tex((g,w,h)=>{for(let i=0;i<4;i++){g.fillStyle=i%2?'#e8e2d6':'#1b1b1b';g.fillRect(i*w/4,0,w/4,h);}noise(g,w,h,1500,['#666','#999','#333'],1,3,.4);for(let i=0;i<5;i++)blot(g,R()*w,R()*h,25,'rgba(60,50,40,A)',.4);},256,64);
 TX.metal=tex((g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);noise(g,w,h,4000,['#5a5a5a','#8a8a8a'],1,2,.4);for(let i=0;i<12;i++)blot(g,R()*w,R()*h,30+R()*40,'rgba(110,55,25,A)',.5);},256,256);
 TX.char=tex((g,w,h)=>{g.fillStyle='#1c1917';g.fillRect(0,0,w,h);for(let i=0;i<40;i++)blot(g,R()*w,R()*h,15+R()*60,`rgba(${R()>.5?'120,60,25':'70,60,55'},A)`,.5);noise(g,w,h,4000,['#000','#3a3330','#5a3020'],1,3,.5);},256,256);
 TX.corr=tex((g,w,h)=>{for(let x=0;x<w;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'#bbb');gr.addColorStop(.5,'#fff');gr.addColorStop(1,'#999');g.fillStyle=gr;g.fillRect(x,0,16,h);}
  for(let i=0;i<30;i++)blot(g,R()*w,R()*h,10+R()*40,'rgba(120,60,30,A)',.45);noise(g,w,h,3000,['#666','#fff'],1,2,.2);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,w,6);g.fillRect(0,h-6,w,6);});
 TX.wood=tex((g,w,h)=>{g.fillStyle='#8a6a42';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){g.fillStyle=`hsl(32,${30+R()*15}%,${32+R()*12}%)`;g.fillRect(0,y,w,30);for(let k=0;k<6;k++){g.strokeStyle='rgba(40,25,10,.3)';g.beginPath();const yy=y+R()*30;g.moveTo(0,yy);g.lineTo(w,yy+R()*4-2);g.stroke();}}g.strokeStyle='#3e2a14';g.lineWidth=12;g.strokeRect(6,6,w-12,h-12);},256,256);
 TX.sand=tex((g,w,h)=>{g.fillStyle='#8c7a58';g.fillRect(0,0,w,h);noise(g,w,h,5000,['#6f5f42','#a8946c','#5a4c34'],1,3,.5);for(let y=0;y<h;y+=32){g.fillStyle='rgba(40,30,15,.35)';g.fillRect(0,y,w,2);}},256,256);
 TX.flame=tex((g,w,h)=>{const r=g.createRadialGradient(w/2,h*.62,2,w/2,h*.6,w*.48);r.addColorStop(0,'rgba(255,250,220,1)');r.addColorStop(.2,'rgba(255,200,90,.95)');r.addColorStop(.5,'rgba(255,110,20,.6)');r.addColorStop(1,'rgba(160,30,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(w/2,0);g.bezierCurveTo(w*.95,h*.45,w*.95,h,w/2,h);g.bezierCurveTo(w*.05,h,w*.05,h*.45,w/2,0);g.fill();},128,128);
 TX.flash=tex((g,w,h)=>{g.translate(w/2,h/2);for(let i=0;i<7;i++){g.rotate(PI*2/7);const gr=g.createLinearGradient(0,0,w/2,0);gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(1,'rgba(255,150,40,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-6);g.lineTo(w/2*(.6+R()*.4),0);g.lineTo(0,6);g.fill();}
  const r=g.createRadialGradient(0,0,0,0,0,w/4);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=r;g.fillRect(-w/2,-h/2,w,h);},128,128);
 TX.glow=tex((g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h);},64,64);
 TX.hole=tex((g,w,h)=>{blot(g,w/2,h/2,w/2,'rgba(20,16,12,A)',.7);g.fillStyle='#050403';g.beginPath();g.arc(w/2,h/2,w*.12,0,7);g.fill();},64,64);
 TX.dot=tex((g,w,h)=>{blot(g,w/2,h/2,w/2,'rgba(255,40,30,A)',1);g.fillStyle='#fff';g.beginPath();g.arc(w/2,h/2,w*.1,0,7);g.fill();},32,32);
 for(const k of ['metal','char','corr','concrete','tile','sand'])TX[k].colorSpace=THREE.SRGBColorSpace;
}
/* facade module: 3 columns × 3 floors (9m × 9m) */
const PAL=['#d6c29a','#d3ae6c','#c99274','#a7a29a','#ddd6c6','#a9b298','#c7b28d','#b8a48c'];
function facade(base,war){return tex((g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);noise(g,w,h,6000,['rgba(0,0,0,.6)','rgba(255,255,255,.6)'],1,3,.18);
 for(let i=0;i<12;i++){const x=R()*w;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(60,50,40,0)');gr.addColorStop(R(),'rgba(60,50,40,.25)');gr.addColorStop(1,'rgba(60,50,40,0)');g.fillStyle=gr;g.fillRect(x,0,8+R()*30,h);}
 const cw=w/3,fh=h/3;
 for(let f=0;f<3;f++){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,f*fh+fh-10,w,5);g.fillStyle='rgba(255,255,255,.15)';g.fillRect(0,f*fh+fh-14,w,4);
  for(let c=0;c<3;c++){const x=c*cw+cw*.24,y=f*fh+fh*.18,ww=cw*.52,hh=fh*.6;
   g.fillStyle='rgba(30,25,20,.5)';g.fillRect(x-5,y-5,ww+10,hh+10);g.fillStyle='#e9e2d2';g.fillRect(x-3,y-3,ww+6,hh+6);
   const t=R();
   if(t<.4){const sc=pick(['#3f5a3a','#5b4128','#2f4a5c','#6d5a3a','#556b4a']);g.fillStyle=sc;g.fillRect(x,y,ww,hh);g.fillStyle='rgba(0,0,0,.35)';for(let k=0;k<hh;k+=7)g.fillRect(x,y+k,ww,2);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x+ww/2-1,y,2,hh);
    if(R()<.4){g.fillStyle='#14110e';g.fillRect(x+ww/2,y,ww/2,hh);}}
   else{const gr=g.createLinearGradient(x,y,x+ww,y+hh);gr.addColorStop(0,'#1b2026');gr.addColorStop(.5,'#3a4350');gr.addColorStop(1,'#151a1f');g.fillStyle=gr;g.fillRect(x,y,ww,hh);
    g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.moveTo(x,y);g.lineTo(x+ww*.5,y);g.lineTo(x,y+hh*.6);g.fill();
    if(R()<.5){g.fillStyle=pick(['#8a2c2c','#c8b07a','#5a7a9a','#e0d8c0']);g.globalAlpha=.75;g.fillRect(x+2,y+2,ww*.3,hh-4);g.globalAlpha=1;}
    g.fillStyle='#d8d0c0';g.fillRect(x+ww/2-2,y,4,hh);g.fillRect(x,y+hh*.45,ww,3);
    if(war&&R()<.35){g.fillStyle='#070605';g.beginPath();const cx=x+ww/2,cy=y+hh/2;for(let k=0;k<12;k++){const an=k/12*PI*2,r=(.3+R()*.2);g.lineTo(cx+Math.cos(an)*ww*r,cy+Math.sin(an)*hh*r);}g.fill();}}
   if(R()<.3){g.fillStyle='#d9d6cf';g.fillRect(x+ww+8,y+hh*.55,cw*.18,fh*.17);g.fillStyle='#9a978f';for(let k=0;k<5;k++)g.fillRect(x+ww+10,y+hh*.57+k*4,cw*.16,1.5);}
   if(war&&R()<.25){for(let k=0;k<3;k++)blot(g,x+ww/2,y-k*18,50-k*8,'rgba(8,6,5,A)',.55);}
   if(war)for(let k=0;k<10;k++){g.fillStyle='rgba(25,20,15,.8)';g.beginPath();g.arc(x+R()*ww*1.6-ww*.3,y+R()*hh*1.4,1+R()*2.5,0,7);g.fill();}
  }}
 if(war)for(let i=0;i<3;i++)blot(g,R()*w,R()*h,40+R()*60,'rgba(15,12,10,A)',.4);
},512,512);}
function shopFront(base,war){return tex((g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);noise(g,w,h,4000,['rgba(0,0,0,.6)','rgba(255,255,255,.5)'],1,3,.2);
 const n=3,cw=w/n;for(let i=0;i<n;i++){const x=i*cw+cw*.08,ww=cw*.84,y=h*.32,hh=h*.68;
  if(R()<.6){g.fillStyle='#6e6e6a';g.fillRect(x,y,ww,hh);for(let k=0;k<hh;k+=6){g.fillStyle=k%12?'#8a8a86':'#5a5a56';g.fillRect(x,y+k,ww,3);}
   for(let k=0;k<6;k++)blot(g,x+R()*ww,y+R()*hh,20,'rgba(110,55,25,A)',.5);
   if(R()<.5){g.fillStyle='rgba(20,20,20,.7)';g.font='bold 26px Cairo, Tahoma';g.direction='rtl';g.textAlign='center';g.fillText(pick(['للإيجار','مغلق','تحيا مصر','٠١٠٠٠']),x+ww/2,y+hh*.55);}}
  else{g.fillStyle='#120f0c';g.fillRect(x,y,ww,hh);for(let k=0;k<5;k++){g.fillStyle=pick(['#7a5a2a','#3a5a7a','#8a3a2a','#c8b070','#4a6a3a']);g.fillRect(x+R()*ww*.8,y+hh*.3+R()*hh*.5,ww*.15,hh*.1);}
   if(war){g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x,y,ww,hh);}}
  if(war)for(let k=0;k<3;k++)blot(g,x+ww/2,y-10-k*14,40,'rgba(10,8,6,A)',.4);}
 g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,h*.3,w,6);},512,256);}
function signTex(text,bg,fg){return tex((g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,bg);gr.addColorStop(1,shade(bg,-.25));g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle=shade(bg,.3);g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle=fg;g.font='700 64px Cairo, Tahoma';g.direction='rtl';g.textAlign='center';g.textBaseline='middle';
 let s=64;while(g.measureText(text).width>w-40&&s>24){s-=4;g.font=`700 ${s}px Cairo, Tahoma`;}g.fillText(text,w/2,h/2+4);noise(g,w,h,800,['#000','#fff'],1,3,.15);
 for(let k=0;k<4;k++)blot(g,R()*w,R()*h,30,'rgba(20,15,10,A)',.4);},512,128);}
function shade(hex,a){const c=new THREE.Color(hex);if(a>0)c.lerp(new THREE.Color(1,1,1),a);else c.multiplyScalar(1+a);return '#'+c.getHexString();}

function smokeTex(img){return tex((g,w,h)=>{if(img)g.drawImage(img,0,0,w,h);else{g.fillStyle='#888';g.fillRect(0,0,w,h);}
 const d=g.getImageData(0,0,w,h),a=d.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;const r=Math.hypot(x-w/2,y-h/2)/(w/2);const fall=Math.max(0,1-r);const n=a[i]/255;
  const al=Math.pow(fall,1.6)*(.45+n*.75);a[i]=a[i+1]=a[i+2]=200+n*55;a[i+3]=Math.min(255,al*255);}g.putImageData(d,0,0);},128,128);}
/* ---------------- materials ---------------- */
const MAT={};
function mats(){
 const S=(o)=>new THREE.MeshStandardMaterial(o);
 MAT.road=S({map:TX.road,roughness:.92});MAT.asphalt=S({map:TX.asphalt,roughness:.95});MAT.concrete=S({map:TX.concrete,roughness:.9});
 MAT.tile=S({map:TX.tile,roughness:.85});MAT.curb=S({map:TX.curb,roughness:.8});MAT.metal=S({map:TX.metal,color:0x9a9a9a,metalness:.6,roughness:.55});
 MAT.dark=S({color:0x1d1e20,metalness:.5,roughness:.5});MAT.char=S({map:TX.char,roughness:.95,metalness:.2});MAT.wood=S({map:TX.wood,roughness:.85});
 MAT.sand=S({map:TX.sand,roughness:1});MAT.slab=S({map:TX.concrete,color:0xcfc6b4,roughness:.9});MAT.rail=S({color:0x2a2622,metalness:.7,roughness:.45});
 MAT.tank=S({color:0x141414,roughness:.6});MAT.glassD=S({color:0x0b0d10,roughness:.15,metalness:.8});MAT.rubber=S({color:0x111111,roughness:.9});
 MAT.lampOn=new THREE.MeshStandardMaterial({color:0xffe2b0,emissive:0xffc080,emissiveIntensity:0,roughness:.4});
 MAT.brick=S({map:BRICK,bumpMap:BRICKB,bumpScale:2,roughness:.9});
 MAT.barrelR=S({map:TX.metal,color:0xa8342a,metalness:.5,roughness:.5});MAT.barrelB=S({map:TX.metal,color:0x2a5aa0,metalness:.5,roughness:.5});
 MAT.jersey=S({map:TX.concrete,color:0xd8d2c6,roughness:.9});MAT.taxiY=S({color:0xe0b020,roughness:.4,metalness:.3});MAT.taxiK=S({color:0x111111,roughness:.4,metalness:.3});
 MAT.cont=[0x9a3a2a,0x2f5a8a,0x3a6a4a,0xb88a2a,0x6a6a6a,0x8a4a6a,0x2a7a8a].map(c=>S({map:TX.corr,color:c,metalness:.35,roughness:.6}));
 MAT.crane=S({map:TX.metal,color:0xd09a20,metalness:.5,roughness:.5});MAT.hull=S({map:TX.metal,color:0x3a2a28,metalness:.4,roughness:.6});MAT.hullW=S({map:TX.metal,color:0xd8d4cc,metalness:.3,roughness:.6});
 MAT.fac=PAL.map(c=>facade(c,true));MAT.shop=PAL.map(c=>shopFront(shade(c,-.1),true));
}
let BRICK,BRICKB,SMOKE,WATERN;
const facCache=new Map();
function facMat(v,rx,ry,shop){const k=(shop?'s':'f')+v+'_'+rx.toFixed(1)+'_'+ry.toFixed(1);if(facCache.has(k))return facCache.get(k);
 const t=(shop?MAT.shop:MAT.fac)[v].clone();t.repeat.set(rx,ry);t.needsUpdate=true;const m=new THREE.MeshStandardMaterial({map:t,roughness:.92});facCache.set(k,m);return m;}

/* ---------------- world containers ---------------- */
let world=new THREE.Group();scene.add(world);
let colliders=[];const buckets=new Map();
function put(geo,mat,x,y,z,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1){const m=new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(sx,sy,sz));
 const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(m);for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);g.clearGroups();
 if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(g);}
function flush(){for(const [mat,list] of buckets){for(let i=0;i<list.length;i+=600){const m=new THREE.Mesh(mergeGeometries(list.slice(i,i+600)),mat);m.castShadow=m.receiveShadow=true;world.add(m);}}buckets.clear();}
function col(x0,y0,z0,x1,y1,z1){colliders.push(new THREE.Box3(new V(Math.min(x0,x1),y0,Math.min(z0,z1)),new V(Math.max(x0,x1),y1,Math.max(z0,z1))));}
function colC(x,z,w,d,h,y=0,ry=0){if(Math.abs(Math.sin(ry))>.5)[w,d]=[d,w];col(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2);}
const G={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,14),cyl8:new THREE.CylinderGeometry(.5,.5,1,8),sph:new THREE.SphereGeometry(.5,10,7)};
G.sandbag=new THREE.SphereGeometry(.5,8,5);G.rbox=new RoundedBoxGeometry(1,1,1,2,.12);

/* ---------------- props ---------------- */
function building(x,z,w,d,floors,face,v,war=true){// face: direction (+1 => street at -x side etc) ; build box with shop ground floor
 const gh=4.2,uh=floors*3,h=gh+uh;
 const mk=(geo,mats,y)=>{const m=new THREE.Mesh(geo,mats);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;world.add(m);};
 const sm=facMat(v,w/9,1,true),sd=facMat(v,d/9,1,true),um=facMat(v,w/9,uh/9),ud=facMat(v,d/9,uh/9);
 const roof=MAT.slab;
 mk(new THREE.BoxGeometry(w,gh,d),[sd,sd,roof,roof,sm,sm],gh/2);
 mk(new THREE.BoxGeometry(w,uh,d),[ud,ud,roof,roof,um,um],gh+uh/2);
 put(G.box,MAT.slab,x,gh,z,0,0,0,w+.3,.25,d+.3);
 col(x-w/2,0,z-d/2,x+w/2,h,z+d/2);
 // balconies on street face(s)
 const faces=[];if(face.x)faces.push([face.x,0]);if(face.z)faces.push([0,face.z]);
 for(const [fx_,fz_] of faces){const len=fx_?d:w,n=Math.floor(len/3);
  for(let f=0;f<floors;f++){const y=gh+f*3+.05;for(let c=0;c<n;c++){if(rnd()<.45)continue;const t=-len/2+1.5+c*3;
   const bx=fx_?x+fx_*(w/2+.45):x+t,bz=fx_?z+t:z+fz_*(d/2+.45),ry=fx_?PI/2:0;
   put(G.box,MAT.slab,bx,y,bz,ry,0,0,2.2,.16,.9);
   if(rnd()<.5){put(G.box,MAT.rail,fx_?bx+fx_*.42:bx,y+.5,fx_?bz:bz+fz_*.42,ry,0,0,2.2,.9,.05);}
   else{put(G.box,MAT.slab,fx_?bx+fx_*.42:bx,y+.45,fx_?bz:bz+fz_*.42,ry,0,0,2.2,.8,.1);}
   if(rnd()<.18){const cc=pick([0xb03030,0x3050a0,0xe0d0a0,0x308050]);put(G.box,clothMat(cc),fx_?bx+fx_*.47:bx,y+1.2,fx_?bz:bz+fz_*.47,ry,0,0,.5+rnd()*.6,.6,.02);}
  }}
  // ground floor sign
  if(rnd()<.85){const sg=pick(SIGNS);const sw=Math.min(len*.7,5.5);const sx=fx_?x+fx_*(w/2+.08):x+(rnd()-.5)*(len-sw)*.6,sz=fx_?z+(rnd()-.5)*(len-sw)*.6:z+fz_*(d/2+.08);
   const s=new THREE.Mesh(new THREE.PlaneGeometry(sw,sw/4),sg.m);s.position.set(sx,3.3,sz);s.rotation.y=fx_?(fx_>0?PI/2:-PI/2):(fz_>0?0:PI);world.add(s);}
 }
 // roof clutter
 put(G.box,MAT.slab,x,h+.5,z-d/2+.1,0,0,0,w,1,.2);put(G.box,MAT.slab,x,h+.5,z+d/2-.1,0,0,0,w,1,.2);put(G.box,MAT.slab,x-w/2+.1,h+.5,z,0,0,0,.2,1,d);put(G.box,MAT.slab,x+w/2-.1,h+.5,z,0,0,0,.2,1,d);
 for(let i=0;i<2+rnd()*3;i++)put(G.cyl,MAT.tank,x+(rnd()-.5)*(w-2),h+.6,z+(rnd()-.5)*(d-2),0,0,0,1,1.2,1);
 if(rnd()<.7){const dx=x+(rnd()-.5)*(w-2),dz=z+(rnd()-.5)*(d-2);put(new THREE.SphereGeometry(.6,12,6,0,PI*2,0,PI/2.5),MAT.hullW,dx,h+.9,dz,0,-1.1,0);put(G.cyl8,MAT.rail,dx,h+.4,dz,0,0,0,.06,.8,.06);}
 return h;}
const clothM={};function clothMat(c){return clothM[c]||(clothM[c]=new THREE.MeshStandardMaterial({color:c,roughness:1,side:THREE.DoubleSide}));}
let SIGNS=[];
function makeSigns(){const L=[['صيدلية الشفاء','#1f7a4a','#fff'],['مخبز الأمل','#a0521f','#fff8e0'],['كشري التحرير','#b01e1e','#ffe9a8'],['الباهي ستور للأجهزة المنزلية','#123a7a','#ffd34a'],['مطعم مروان السوري','#7a1414','#ffe2a0'],
 ['حلاق الأناقة','#1c1c1c','#e8c070'],['بقالة الحاج سيد','#2a5a2a','#fff'],['موبايلات النور','#1d4fa0','#fff'],['ورشة الأسطى حمدي','#4a4a4a','#ffcc33'],['قهوة الصيادين','#5a3a1a','#f4e0b0'],['DEEB GAMES','#1a1030','#ffc83d'],['أسماك البحر','#0d5a7a','#fff'],['مكتبة النهضة','#6a2a6a','#fff'],['فول وفلافل','#8a6a1a','#fff']];
 SIGNS=L.map(([t,b,f])=>({t,m:new THREE.MeshStandardMaterial({map:signTex(t,b,f),roughness:.6,emissive:0xffffff,emissiveIntensity:0,emissiveMap:null})}));
 SIGNS.forEach(s=>s.m.emissiveMap=s.m.map);}

function lamp(x,z,dir){put(G.cyl8,MAT.rail,x,3.5,z,0,0,0,.14,7,.14);put(G.box,MAT.rail,x+dir*.9,6.9,z,0,0,0,1.9,.1,.1);put(G.box,MAT.lampOn,x+dir*1.7,6.8,z,0,0,0,.6,.15,.3);col(x-.15,0,z-.15,x+.15,7,z+.15);LAMPS.push(new V(x+dir*1.7,6.6,z));}
const LAMPS=[];
function car(x,z,ry,burnt=true,taxi=false){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;
 const body=burnt?MAT.char:taxi?MAT.taxiY:MAT.char;
 const b=new THREE.Mesh(new RoundedBoxGeometry(4.3,.75,1.85,3,.2),body);b.position.y=.72;g.add(b);
 const c=new THREE.Mesh(new RoundedBoxGeometry(2.3,.65,1.65,3,.22),taxi&&!burnt?MAT.taxiK:body);c.position.set(-.2,1.38,0);g.add(c);
 const w=new THREE.Mesh(new THREE.BoxGeometry(2.1,.45,1.67),MAT.glassD);w.position.set(-.2,1.4,0);g.add(w);
 [[1.35,.9],[-1.35,.9],[1.35,-.9],[-1.35,-.9]].forEach(([a,bb],i)=>{if(burnt&&rnd()<.25)return;const t=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.25,14),MAT.rubber);t.rotation.x=PI/2;t.position.set(a,.36,bb);g.add(t);});
 if(burnt){g.rotation.z=(rnd()-.5)*.08;g.position.y=-.06;}
 g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});world.add(g);
 const s=Math.abs(Math.sin(ry))>.5;colC(x,z,s?1.9:4.3,s?4.3:1.9,1.7);return g;}
function bus(x,z,ry){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;const b=new THREE.Mesh(new RoundedBoxGeometry(11,2.8,2.5,2,.2),MAT.char);b.position.y=1.8;g.add(b);
 for(let i=0;i<6;i++){const w=new THREE.Mesh(new THREE.BoxGeometry(1.4,.9,2.52),MAT.glassD);w.position.set(-4+i*1.65,2.4,0);g.add(w);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});world.add(g);const s=Math.abs(Math.sin(ry))>.5;colC(x,z,s?2.5:11,s?11:2.5,3.2);}
function sandbags(x,z,len,ry){const n=Math.round(len/.62);for(let l=0;l<3;l++)for(let i=0;i<n;i++){const t=-len/2+.31+i*.62+(l%2)*.3;if(t>len/2-.2)continue;
 put(G.sandbag,MAT.sand,x+Math.cos(ry)*t,.16+l*.27,z-Math.sin(ry)*t,ry+(rnd()-.5)*.2,0,0,.66,.3,.42);}
 colC(x,z,len,.6,1.0,0,ry);}
function jersey(x,z,ry){put(G.box,MAT.jersey,x,.45,z,ry,0,0,2,.9,.5);put(G.box,MAT.jersey,x,.12,z,ry,0,0,2,.24,.7);colC(x,z,2,.7,.95,0,ry);}
function crate(x,z,s=1.1,y=0){put(G.box,MAT.wood,x,y+s/2,z,rnd()*.4,0,0,s,s,s);colC(x,z,s,s,s,y);}
function barrel(x,z){put(G.cyl,rnd()<.5?MAT.barrelR:MAT.barrelB,x,.45,z,0,0,0,.6,.9,.6);col(x-.3,0,z-.3,x+.3,.9,z+.3);}
function rubble(x,z,r){for(let i=0;i<14;i++){const a=rnd()*PI*2,d=rnd()*r;put(G.box,rnd()<.5?MAT.slab:MAT.concrete,x+Math.cos(a)*d,.1+rnd()*.25,z+Math.sin(a)*d,rnd()*3,rnd(),rnd(),.3+rnd()*.7,.2+rnd()*.5,.3+rnd()*.6);}col(x-r*.6,0,z-r*.6,x+r*.6,.55,z+r*.6);}
function container(x,y,z,ry,m){put(G.box,m,x,y+1.295,z,ry,0,0,6.06,2.59,2.44);put(G.box,MAT.dark,x,y+.06,z,ry,0,0,6.1,.12,2.48);colC(x,z,6.06,2.44,y+2.59,0,ry);}
function wire(a,b,sag=1.2){const pts=[];for(let i=0;i<=12;i++){const t=i/12;const p=a.clone().lerp(b,t);p.y-=Math.sin(t*PI)*sag;pts.push(p);}const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),WIREM);world.add(l);}
const WIREM=new THREE.LineBasicMaterial({color:0x111111});
function pole(x,z){put(G.cyl8,MAT.wood,x,4,z,0,0,0,.22,8,.22);put(G.box,MAT.wood,x,7.6,z,0,0,0,1.4,.12,.12);col(x-.15,0,z-.15,x+.15,8,z+.15);return [new V(x-.65,7.65,z),new V(x+.65,7.65,z)];}

/* ---------------- fire & smoke ---------------- */
const FIRES=[];let fireLights=[];
function fire(x,y,z,s=1){FIRES.push({p:new V(x,y,z),s,t:R()*10,sm:0});}
const smokeMat=()=>new THREE.SpriteMaterial({map:SMOKE,color:0x2a2622,transparent:true,depthWrite:false,opacity:0,fog:true});
const SMK=[],FLM=[];
function initPools(){
 for(let i=0;i<(isMobile?70:130);i++){const s=new THREE.Sprite(smokeMat());s.visible=false;s.userData={life:0};scene.add(s);SMK.push(s);}
 for(let i=0;i<48;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:0xffffff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));s.visible=false;scene.add(s);FLM.push(s);}
 for(let i=0;i<4;i++){const l=new THREE.PointLight(0xff8a30,0,16,1.6);scene.add(l);fireLights.push(l);}
}
let smi=0;function puffSmoke(p,s=1,dark=.16,vy=1.2,life=6){const sp=SMK[smi++%SMK.length];sp.visible=true;sp.position.copy(p);sp.userData={life,max:life,vy,s,rot:R()*6,vr:(R()-.5)*.3,dx:(R()-.5)*.4+.35,dz:(R()-.5)*.4};sp.material.color.setScalar(dark);sp.material.rotation=sp.userData.rot;sp.scale.setScalar(s);}
function updSmoke(dt){for(const s of SMK){const u=s.userData;if(!s.visible)continue;u.life-=dt;if(u.life<=0){s.visible=false;continue;}const k=1-u.life/u.max;
 s.position.y+=u.vy*dt;s.position.x+=u.dx*dt;s.position.z+=u.dz*dt;u.rot+=u.vr*dt;s.material.rotation=u.rot;s.scale.setScalar(u.s*(1+k*3.5));s.material.opacity=Math.min(1,k*6)*(1-k)*.55;}}
function updFires(dt,t){let fi=0;const near=FIRES.map(f=>[f,f.p.distanceToSquared(P.pos)]).sort((a,b)=>a[1]-b[1]);
 for(const [f,d2] of near){f.t+=dt;if(d2>120*120)continue;
  for(let k=0;k<3&&fi<FLM.length;k++){const s=FLM[fi++];s.visible=true;const ph=f.t*(6+k*2)+k*2;s.position.set(f.p.x+Math.sin(ph*.7+k)*.25*f.s,f.p.y+.45*f.s+k*.3*f.s+Math.sin(ph)*.1,f.p.z+Math.cos(ph*.6+k)*.25*f.s);
   const sc=f.s*(1.3-k*.25)*(.85+Math.sin(ph*1.7)*.15);s.scale.set(sc,sc*1.5,1);s.material.opacity=.9-k*.2;}
  f.sm-=dt;if(f.sm<=0){f.sm=.35/(f.s)+R()*.2;puffSmoke(new V(f.p.x,f.p.y+f.s*1.2,f.p.z),f.s*1.4,.13+R()*.06,1.6+f.s*.5,7+R()*3);}}
 for(;fi<FLM.length;fi++)FLM[fi].visible=false;
 fireLights.forEach((l,i)=>{const n=near[i];if(n&&n[1]<60*60){l.position.copy(n[0].p).y+=1.2;l.intensity=(5+Math.sin(t*17+i)*1.5+Math.sin(t*31+i*3))*n[0].s*NIGHTK;}else l.intensity=0;});}
let NIGHTK=1;
const LL=[];function initLampLights(){for(let i=0;i<6;i++){const l=new THREE.PointLight(0xffbf70,0,26,1.5);scene.add(l);LL.push(l);}}
let llT=0;function updLampLights(dt){llT-=dt;if(llT>0)return;llT=.4;const on=MISSIONS[mi]&&MISSIONS[mi].night;const near=LAMPS.map(p=>[p,p.distanceToSquared(camera.position)]).sort((a,b)=>a[1]-b[1]);LL.forEach((l,i)=>{const n=near[i];if(on&&n){l.position.copy(n[0]);l.intensity=26;}else l.intensity=0;});}

/* ---------------- missions ---------------- */
const MISSIONS=[
 {name:'زئير في الميناء',sub:'ميناء إسكندرية — قبل المغرب',build:buildPort,night:false,
  radio:{start:'ب-001، الشحنة جوّه الحاويات اللي قدامك. الشبكة مأمّنة الرصيف… خلّي بالك.',half:'شغل نضيف يا باسل. كمّل، لسه فيه عناصر.',clear:'الرصيف أمان. اللانش مستنيك عند آخر الرصيف.',done:'اركب يا بطل. رجعناك.'},
  objKill:'نضّف الرصيف من عناصر الشبكة',objGo:'اوصل للّانش عند آخر الرصيف'},
 {name:'شوارع إسكندرية',sub:'شارع بورسعيد — الشبكة هربت على المدينة',build:()=>buildStreet(false),night:false,
  radio:{start:'باسل، العناصر اللي هربت من الميناء استخبّت في الشارع ده. الأهالي اتأمّنوا… اتعامل.',half:'نص الخلية خلصت. العربية المدرّعة في آخر الشارع.',clear:'الشارع أمان. العربية مستنياك في الآخر.',done:'عاش يا ديب.'},
  objKill:'اتعامل مع عناصر الشبكة في الشارع',objGo:'اوصل للعربية المدرّعة في آخر الشارع'},
 {name:'الضربة الأخيرة',sub:'بالليل — قائد الشبكة في المنطقة',build:()=>buildStreet(true),night:true,
  radio:{start:'دي آخر نقطة يا ب-001. القائد نفسه هنا، ومعاه حراسة كتير. مستنيين خبرك.',half:'القائد لسه عايش… مكانه متعلّم عندك.',clear:'القائد وقع. خلّصت الشبكة يا باسل. العربية في آخر الشارع.',done:'مصر بتشكرك يا ب-001.'},
  objKill:'اتخلّص من القائد وحراسته',objGo:'اوصل للعربية في آخر الشارع'}
];
let LV=null;// {spawns:[{x,z,yaw,boss}],start:{x,z,yaw},ext:{x,z}}

function buildPort(){seed=101;const sp=[];
 // quay + sea
 const quayX=42;put(G.box,MAT.concrete,quayX+1,-.5,-70,0,0,0,2,1.2,190);
 for(let z=5;z>-160;z-=10){put(G.cyl,MAT.dark,quayX+.8,.3,z,0,0,0,.5,.6,.5);}
 col(quayX+1.6,0,-165,quayX+3,3,25);col(-60,0,-165,-58,8,25);col(-60,0,22,quayX+3,8,24);col(-60,0,-167,quayX+3,8,-165);
 // warehouse wall at west
 for(let z=10;z>-160;z-=24){building(-62,z-12,10,23.5,2+(rnd()*2|0),{x:1},(rnd()*PAL.length)|0,true);}
 // container yard
 const rows=[-26,-12,4,20];
 for(const rx of rows)for(let z=-14;z>-140;z-=7.2){if(rnd()<.22)continue;const st=1+(rnd()*rnd()*3|0);const m=pick(MAT.cont);
  for(let s=0;s<st;s++)container(rx,s*2.59,z,PI/2,s?pick(MAT.cont):m);}
 for(let i=0;i<14;i++){const x=-40+rnd()*78,z=-10-rnd()*130;if(rows.some(r=>Math.abs(x-r)<3))continue;crate(x,z,1.1);if(rnd()<.5)crate(x+.2,z+.1,1,1.1);}
 for(let i=0;i<16;i++){const x=-40+rnd()*78,z=-10-rnd()*130;if(rows.some(r=>Math.abs(x-r)<2.5))continue;barrel(x,z);}
 for(let i=0;i<8;i++){const x=-38+rnd()*70,z=-15-rnd()*120;if(rows.some(r=>Math.abs(x-r)<4))continue;sandbags(x,z,3.5,rnd()*PI);}
 // cranes
 for(const cz of [-40,-100]){const cx=36;for(const dz of [-7,7])for(const dx of [-6,6]){put(G.box,MAT.crane,cx+dx,18,cz+dz,0,0,0,1.2,36,1.2);col(cx+dx-.6,0,cz+dz-.6,cx+dx+.6,36,cz+dz+.6);}
  put(G.box,MAT.crane,cx+14,36.5,cz-7,0,0,0,70,2.2,1.4);put(G.box,MAT.crane,cx+14,36.5,cz+7,0,0,0,70,2.2,1.4);
  for(let k=0;k<12;k++)put(G.box,MAT.crane,cx-15+k*5.5,36.5,cz,0,0,0,.4,.4,14);put(G.box,MAT.crane,cx,40,cz,0,0,0,10,6,14.5);
  for(const dz of [-7,7]){put(G.box,MAT.crane,cx,12,cz+dz,0,0,.6,.5,.5,17);put(G.box,MAT.crane,cx,12,cz+dz,0,0,-.6,.5,.5,17);}}
 // ship
 const sh=new THREE.Shape();sh.moveTo(-70,0);sh.lineTo(70,0);sh.lineTo(80,14);sh.lineTo(-74,14);sh.closePath();
 const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:22,bevelEnabled:false}),MAT.hull);hull.rotation.y=PI/2;hull.position.set(quayX+6,-4,-60);world.add(hull);
 put(G.box,MAT.hullW,quayX+17,16,-10,0,0,0,18,10,16);put(G.box,MAT.hullW,quayX+17,23,-10,0,0,0,14,6,12);
 for(let k=0;k<6;k++)for(let s=0;s<2;s++)container(quayX+12+(k%2)*6.2,10+s*2.59,-40-k*12,0,pick(MAT.cont));
 // light towers
 for(const [x,z] of [[-10,-30],[30,-80],[-20,-120],[10,0]]){put(G.cyl8,MAT.rail,x,10,z,0,0,0,.4,20,.4);put(G.box,MAT.lampOn,x,20,z,0,0,0,2.4,1,.6);LAMPS.push(new V(x,19.5,z));col(x-.3,0,z-.3,x+.3,20,z+.3);}
 // fires & smoke
 fire(-12,.9,-52,1.3);fire(4,2.6,-88,1.0);fire(-26,5.2,-110,1.6);fire(28,.2,-30,1.1);fire(-40,0,-70,1.4);
 // boat extract
 const boat=new THREE.Group();const bh=new THREE.Mesh(new RoundedBoxGeometry(7,1.4,2.6,3,.5),new THREE.MeshStandardMaterial({color:0x2a2e34,roughness:.6}));bh.position.y=.2;boat.add(bh);
 const bc=new THREE.Mesh(new THREE.BoxGeometry(2,1.2,1.8),MAT.hullW);bc.position.set(-.6,1.4,0);boat.add(bc);boat.position.set(quayX+4.5,-1,-146);boat.rotation.y=PI/2;world.add(boat);
 // spawns
 const S=[[-19,-22],[-5,-28],[12,-25],[28,-40],[-33,-48],[-4,-55],[14,-62],[30,-66],[-19,-78],[2,-84],[26,-95],[-35,-100],[-8,-108],[12,-118],[30,-126],[-20,-132]];
 S.forEach(([x,z])=>sp.push({x,z,yaw:0}));
 return {spawns:sp,start:{x:-34,z:8,yaw:-.35},ext:{x:quayX-1,z:-146},water:quayX+2,ground:[140,190,0,-70]};}

function buildStreet(night){seed=night?303:202;const sp=[];const L=210;
 // road and sidewalks
 roadStrip(0,-L/2+5,14,L+10);
 for(const s of [-1,1]){put(G.box,MAT.tile,s*9.5,.09,-L/2+5,0,0,0,5,.18,L+10);put(G.box,MAT.curb,s*7.05,.11,-L/2+5,0,0,0,.2,.22,L+10);}
 // cross street
 roadStrip(0,-100,90,12,true);
 // buildings both sides with alleys
 for(const s of [-1,1]){let z=8;while(z>-L){const d=12+rnd()*10;const cz=z-d/2;if(!(cz<-92&&cz>-108)){const w=12+rnd()*6;const fl=3+(rnd()*5|0);
   building(s*(12+w/2),cz,w,d-.4,fl,{x:-s},(rnd()*PAL.length)|0,true);}
  z-=d;if(rnd()<.25){z-=6;rubble(s*14,z+3,2.5);col(s*12,0,z,s*30,6,z+6);}}
  // cross street end buildings
  building(s*52,-100,10,30,4,{x:-s},(rnd()*PAL.length)|0,true);
  for(const zz of [-91,-109]){let x=14;while(x<46){const w=8+rnd()*6;building(s*(x+w/2),zz+Math.sign(zz+100)*7,w,13,3+(rnd()*4|0),{z:-Math.sign(zz+100)},(rnd()*PAL.length)|0,true);x+=w;}}
 }
 col(-40,0,10,40,30,14);// back wall
 put(G.box,MAT.jersey,0,1.5,12,0,0,0,30,3,1);
 // lamps & wires & poles
 for(let z=-6;z>-L;z-=22){lamp(-7.6,z,1);lamp(7.6,z-11,-1);}
 let prev=null;for(let z=-2;z>-L;z-=30){const p=pole(-11.5+ (z%60?0:0),z);if(prev){wire(prev[0],p[0]);wire(prev[1],p[1],1.5);}const q=pole(11.5,z-15);wire(p[1],q[0],2);prev=p;}
 // street war props
 const cars=[[-4,-18,.2],[3.6,-34,PI+.3],[-3.8,-52,PI/2-.2],[4.4,-70,.1],[-4.2,-84,PI-.15],[2,-118,1.3],[-4,-136,.05],[4.2,-150,PI+.2],[-3,-168,.9],[3.5,-182,0]];
 cars.forEach(([x,z,r],i)=>{const c=car(x,z,r,true,i%4==1);if(i%3===0)fire(x,1.2,z,1.1);});
 bus(-2,-124,.35);fire(-1,2.6,-124,1.6);
 for(let i=0;i<9;i++){const z=-24-i*19-rnd()*6,x=(rnd()-.5)*9;sandbags(x,z,3+rnd()*2,(rnd()-.5)*.6);}
 for(let i=0;i<10;i++){const z=-14-i*18-rnd()*8,x=(rnd()<.5?-1:1)*(3+rnd()*3);jersey(x,z,(rnd()-.5)*.8);}
 for(let i=0;i<14;i++){const z=-10-rnd()*190,x=(rnd()<.5?-1:1)*(5+rnd()*2.5);rnd()<.5?barrel(x,z):crate(x,z,.9);}
 for(let i=0;i<6;i++)rubble((rnd()-.5)*10,-30-rnd()*160,1.6);
 // cross-street props
 car(-30,-98,PI/2+.2);car(28,-102,PI/2-.1,true,true);jersey(-22,-96,PI/2);sandbags(20,-97,3,PI/2);fire(-30,1.2,-98,1.2);
 // building fires (windows)
 for(let i=0;i<7;i++){const s=rnd()<.5?-1:1;fire(s*12.4,4.6+((rnd()*3)|0)*3,-15-rnd()*185,.9+rnd()*.6);}
 // extraction truck
 const tr=new THREE.Group();const tm=new THREE.MeshStandardMaterial({color:0x4a5238,roughness:.7,metalness:.3});
 const tb=new THREE.Mesh(new RoundedBoxGeometry(6.5,2.2,2.6,2,.2),tm);tb.position.y=1.6;tr.add(tb);const tc=new THREE.Mesh(new RoundedBoxGeometry(2.2,1.4,2.5,2,.2),tm);tc.position.set(2.4,3.2,0);tr.add(tc);
 for(const [a,b] of [[2.2,1.2],[-2.2,1.2],[2.2,-1.2],[-2.2,-1.2]]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,.45,16),MAT.rubber);t.rotation.x=PI/2;t.position.set(a,.6,b);tr.add(t);}
 tr.position.set(0,0,-L+8);tr.rotation.y=PI/2;tr.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});world.add(tr);colC(0,-L+8,2.6,6.5,3);
 col(-14,0,-L-2,14,20,-L+1);
 // spawns
 for(let i=0;i<(night?18:15);i++){const z=-26-i*(night?10:12)-rnd()*5;let x=(rnd()-.5)*10;sp.push({x,z,yaw:0});}
 sp.push({x:-24,z:-96,yaw:0},{x:24,z:-104,yaw:0});
 if(night){sp.push({x:0,z:-188,yaw:0,boss:true},{x:-4,z:-184,yaw:0},{x:4,z:-184,yaw:0});}
 return {spawns:sp,start:{x:0,z:4,yaw:0},ext:{x:0,z:-L+12},ground:null};}
function roadStrip(x,z,w,l,cross){const m=new THREE.MeshStandardMaterial({map:TX.road.clone(),roughness:.92});m.map.repeat.set(1,cross?w/14:l/14);m.map.needsUpdate=true;
 const me=new THREE.Mesh(new THREE.PlaneGeometry(cross?l:w,cross?w:l),m);
 if(cross){me.geometry=new THREE.PlaneGeometry(l,w);m.map.repeat.set(1,l/14);me.rotation.set(-PI/2,0,PI/2);me.geometry=new THREE.PlaneGeometry(w,l);}else me.rotation.x=-PI/2;
 me.position.set(x,cross?.014:.01,z);me.receiveShadow=true;world.add(me);}

/* ---------------- enemies ---------------- */
let SOLDIER=null,SOLDIER_H=1,ANIMS={};
const ENEMIES=[];const FACE=PI;
const gunGeo=(()=>{const parts=[];const add=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);parts.push(g);};
 add(.06,.09,.5,0,0,0);add(.035,.035,.32,0,.01,-.4);add(.04,.14,.07,0,-.1,-.06);add(.04,.1,.05,0,-.08,.12);add(.05,.08,.22,0,-.01,.32);add(.04,.04,.12,0,.07,-.02);
 return mergeGeometries(parts);})();
const gunMat=new THREE.MeshStandardMaterial({color:0x1e1f22,metalness:.6,roughness:.45});
function spawnEnemy(d){const m=SkeletonUtils.clone(SOLDIER);const root=new THREE.Group();root.add(m);m.scale.setScalar(1.82/SOLDIER_H);m.rotation.y=FACE;
 m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;o.material=o.material.clone();o.material.color.setHex(d.boss?0x9a5a50:pick([0x6a6a5e,0x5c6050,0x707068,0x5a5650]));}});
 const mixer=new THREE.AnimationMixer(m);const acts={};for(const k of ['Idle','Walk','Run'])acts[k]=mixer.clipAction(ANIMS[k]);acts.Idle.play();
 const gun=new THREE.Mesh(gunGeo,gunMat);gun.castShadow=true;root.add(gun);
 const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flash,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));fl.scale.setScalar(.6);fl.visible=false;root.add(fl);
 const bones={};m.traverse(o=>{if(o.isBone)bones[o.name.replace('mixamorig','')]=o;});
 root.position.set(d.x,0,d.z);scene.add(root);
 const e={root,m,mixer,acts,cur:'Idle',gun,fl,bones,hp:d.boss?420:100,max:d.boss?420:100,boss:!!d.boss,state:'idle',alert:0,yaw:R()*PI*2,fireT:1+R()*2,burst:0,
  pos:root.position,see:false,seeT:0,lastSeen:new V(),goal:null,goalT:0,dead:false,dt:0,shotT:9,flT:0,stepT:0,strafe:R()<.5?1:-1,name:d.boss?'القائد':'عنصر'};
 if(e.boss){const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,32),new THREE.MeshBasicMaterial({color:0xff3030,transparent:true,opacity:.7,depthWrite:false}));ring.rotation.x=-PI/2;ring.position.y=.05;root.add(ring);e.ring=ring;}
 ENEMIES.push(e);return e;}
function play(e,name,f=.25){if(e.cur===name)return;e.acts[e.cur].fadeOut(f);e.acts[name].reset().fadeIn(f).play();e.cur=name;}
const _a=new V(),_b=new V(),_c=new V(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_m=new THREE.Matrix4();
function pointBone(bone,child,dir){bone.updateWorldMatrix(true,false);child.updateWorldMatrix(false,false);
 _a.setFromMatrixPosition(bone.matrixWorld);_b.setFromMatrixPosition(child.matrixWorld).sub(_a).normalize();
 _q.setFromUnitVectors(_b,dir);bone.getWorldQuaternion(_q2);_q2.premultiply(_q);
 bone.parent.getWorldQuaternion(_q).invert();bone.quaternion.copy(_q.multiply(_q2));bone.updateMatrixWorld(true);}
function aimPose(e,aimDir){const B=e.bones;if(!B.RightArm)return;
 const f=aimDir,up=new V(0,1,0),rt=new V().crossVectors(f,up).normalize();
 pointBone(B.Spine2,B.Neck,new V().copy(up).multiplyScalar(.97).addScaledVector(f,.12+Math.max(0,f.y)*.5).normalize());
 pointBone(B.RightArm,B.RightForeArm,new V().copy(f).multiplyScalar(.35).addScaledVector(up,-.85).addScaledVector(rt,.15).normalize());
 pointBone(B.RightForeArm,B.RightHand,new V().copy(f).multiplyScalar(.95).addScaledVector(rt,-.3).addScaledVector(up,.05).normalize());
 pointBone(B.LeftArm,B.LeftForeArm,new V().copy(f).multiplyScalar(.55).addScaledVector(up,-.7).addScaledVector(rt,.25).normalize());
 pointBone(B.LeftForeArm,B.LeftHand,new V().copy(f).multiplyScalar(.9).addScaledVector(rt,.42).addScaledVector(up,.12).normalize());
 // gun follows right hand
 B.RightHand.getWorldPosition(_a);e.root.worldToLocal(_a);e.gun.position.copy(_a).add(new V(0,.02,0));
 const lf=f.clone().applyQuaternion(e.root.getWorldQuaternion(_q).invert());e.gun.quaternion.setFromUnitVectors(new V(0,0,-1),lf);e.gun.translateZ(-.18);
 e.fl.position.copy(e.gun.position).addScaledVector(lf,.5);}

/* ---------------- player ---------------- */
const P={pos:new V(),vy:0,yaw:0,pitch:0,hp:100,armor:50,ground:true,crouch:0,sprint:false,ads:0,w:0,lastHit:0,kills:0,heads:0,shots:0,hits:0,time:0,bob:0,sway:new THREE.Vector2(),recoil:0,kick:0};
const WEAP=[{id:'rifle',name:'بندقية آلية',mag:30,max:30,res:150,rate:.088,dmg:34,head:2.6,spr:.014,adsSpr:.002,rec:.016,auto:true,rel:2.1},
 {id:'pistol',name:'مسدس',mag:12,max:12,res:60,rate:.17,dmg:46,head:2.4,spr:.012,adsSpr:.003,rec:.035,auto:false,rel:1.4}];
const W=WEAP.map(w=>({...w}));
let reloadT=0,fireCD=0,switchT=0,trigger=false,triggerPrev=false;

/* viewmodel */
const VM=new THREE.Group();camera.add(VM);const VMs=[];
const vmMat=(c,m=.5,r=.45)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});
function buildVM(){
 const poly=vmMat(0x26272a,.35,.55),steel=vmMat(0x3a3b3e,.85,.32),tan=vmMat(0x6b5d45,.2,.7),glove=vmMat(0x1a1a1a,0,.8),sleeve=new THREE.MeshStandardMaterial({color:0x4a4a3a,roughness:.95});
 const A=new THREE.Group();const add=(g,m,x,y,z,rx=0,ry=0,rz=0,p=A)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=false;p.add(o);return o;};
 add(new RoundedBoxGeometry(.062,.085,.34,2,.012),poly,0,0,0);
 add(new THREE.BoxGeometry(.04,.012,.36),steel,0,.048,-.02);for(let i=0;i<14;i++)add(new THREE.BoxGeometry(.044,.004,.006),steel,0,.0555,-.18+i*.025);
 add(new RoundedBoxGeometry(.066,.072,.3,2,.014),poly,0,.004,-.31);
 for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.068,.012,.03),steel,0,-.01,-.22-i*.05);
 add(new THREE.CylinderGeometry(.011,.011,.24,12),steel,0,.006,-.55,PI/2);add(new THREE.CylinderGeometry(.018,.018,.06,12),steel,0,.006,-.68,PI/2);
 const mag=add(new RoundedBoxGeometry(.036,.17,.075,2,.01),tan,0,-.11,-.07,.22);A.userData.mag=mag;
 add(new RoundedBoxGeometry(.034,.1,.045,2,.01),poly,0,-.085,.09,-.35);add(new RoundedBoxGeometry(.048,.085,.2,2,.016),poly,0,-.012,.27);add(new RoundedBoxGeometry(.05,.11,.04,2,.01),glove,0,-.03,.37);
 const sight=new THREE.Group();sight.position.set(0,.082,-.04);A.add(sight);
 add(new THREE.CylinderGeometry(.024,.024,.075,20,1,true),steel,0,0,0,PI/2,0,0,sight);add(new THREE.BoxGeometry(.03,.02,.05),steel,0,-.025,0,0,0,0,sight);
 const lens=add(new THREE.CircleGeometry(.022,20),new THREE.MeshStandardMaterial({color:0x5a8a7a,transparent:true,opacity:.18,metalness:1,roughness:0}),0,0,-.03,0,0,0,sight);
 const dot=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.dot,depthTest:false,transparent:true,blending:THREE.AdditiveBlending}));dot.scale.setScalar(.008);dot.position.set(0,0,-.2);sight.add(dot);A.userData.dot=dot;
 // hands & sleeves
 add(new RoundedBoxGeometry(.075,.085,.1,2,.03),glove,-.015,-.05,-.34,.2,0,.25);add(new RoundedBoxGeometry(.07,.08,.1,2,.03),glove,.012,-.07,.08,-.3,0,-.15);
 add(new THREE.CylinderGeometry(.042,.05,.16,12),sleeve,-.03,-.09,-.27,1.3,0,.4);add(new THREE.CylinderGeometry(.042,.05,.16,12),sleeve,.03,-.12,.15,1.1,0,-.2);
 A.userData.muz=new V(0,.006,-.72);A.userData.sightY=.082;VMs.push(A);
 // pistol
 const B=new THREE.Group();const addB=(g,m,x,y,z,rx=0)=>add(g,m,x,y,z,rx,0,0,B);
 addB(new RoundedBoxGeometry(.034,.04,.19,2,.008),steel,0,.03,-.05);addB(new RoundedBoxGeometry(.03,.03,.16,2,.008),poly,0,0,-.04);addB(new RoundedBoxGeometry(.03,.11,.045,2,.01),poly,0,-.06,.02,-.25);
 addB(new THREE.BoxGeometry(.004,.008,.006),steel,0,.054,-.135);addB(new THREE.BoxGeometry(.014,.008,.006),steel,0,.054,.035);
 addB(new RoundedBoxGeometry(.07,.08,.1,2,.03),glove,0,-.06,.03,-.2);addB(new RoundedBoxGeometry(.07,.07,.09,2,.03),glove,-.03,-.07,-.01,-.2);
 add(new THREE.CylinderGeometry(.042,.05,.16,12),sleeve,.01,-.11,.1,1.1,0,-.1,B);
 B.userData.muz=new V(0,.03,-.16);B.userData.sightY=.054;B.visible=false;VMs.push(B);
 VM.add(A,B);VM.scale.setScalar(.82);
 MZ=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flash,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));MZ.visible=false;VM.add(MZ);
 MZL=new THREE.PointLight(0xffa860,0,9,2);camera.add(MZL);MZL.position.set(.1,-.05,-.6);
}
let MZ,MZL;

/* ---------------- audio ---------------- */
let AC=null,MASTER,NOISE;
function audio(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();MASTER=AC.createGain();MASTER.gain.value=.8;
 const comp=AC.createDynamicsCompressor();MASTER.connect(comp);comp.connect(AC.destination);
 NOISE=AC.createBuffer(1,AC.sampleRate*1.5,AC.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;
 const wind=AC.createBufferSource();wind.buffer=NOISE;wind.loop=true;const wf=AC.createBiquadFilter();wf.type='lowpass';wf.frequency.value=380;const wg=AC.createGain();wg.gain.value=.07;wind.connect(wf);wf.connect(wg);wg.connect(MASTER);wind.start();
}catch(e){AC=null;}}
function snd(pos,{vol=1,low=1800,dur=.35,thump=70,pistol=false}={}){if(!AC)return;const t=AC.currentTime;let v=vol,pan=0,lp=low;
 if(pos){const d=pos.distanceTo(P.pos);v=vol*Math.min(1,9/(d+3));lp=low*Math.max(.12,1-d/90);_a.copy(pos).sub(P.pos);const ang=Math.atan2(_a.x,-_a.z)-(-P.yaw);pan=Math.sin(Math.atan2(_a.x,_a.z)+P.yaw+PI)*.8;}
 const s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(lp,t);f.frequency.exponentialRampToValueAtTime(Math.max(120,lp*.15),t+dur);
 const g=AC.createGain();g.gain.setValueAtTime(v*.9,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);const p=AC.createStereoPanner?AC.createStereoPanner():null;
 s.connect(f);f.connect(g);if(p){p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(MASTER);}else g.connect(MASTER);s.start(t,R()*.8,dur+.05);
 const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(thump*(pistol?1.6:1),t);o.frequency.exponentialRampToValueAtTime(30,t+.15);og.gain.setValueAtTime(v*.8,t);og.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(og);og.connect(p||MASTER);o.start(t);o.stop(t+.2);
 if(pos&&pos.distanceTo(P.pos)>25){const e=AC.createBufferSource();e.buffer=NOISE;const ef=AC.createBiquadFilter();ef.type='lowpass';ef.frequency.value=300;const eg=AC.createGain();eg.gain.setValueAtTime(0,t+.15);eg.gain.linearRampToValueAtTime(v*.25,t+.2);eg.gain.exponentialRampToValueAtTime(.001,t+1.1);e.connect(ef);ef.connect(eg);eg.connect(MASTER);e.start(t+.15,R(),1);}}
function click(f=2400,d=.03,v=.2){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(MASTER);o.start(t);o.stop(t+d);}
function ping(){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.frequency.value=1600;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.07);o.connect(g);g.connect(MASTER);o.start(t);o.stop(t+.08);}
function step(){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500+R()*300;const g=AC.createGain();g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);s.connect(f);f.connect(g);g.connect(MASTER);s.start(t,R(),.1);}
function whiz(){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type='bandpass';f.Q.value=6;f.frequency.setValueAtTime(4000,t);f.frequency.exponentialRampToValueAtTime(900,t+.15);const g=AC.createGain();g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);s.connect(f);f.connect(g);g.connect(MASTER);s.start(t,R(),.17);}

/* ---------------- radio ---------------- */
let subT=0;let arVoice=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices();arVoice=vs.find(v=>/ar[-_]EG/i.test(v.lang))||vs.find(v=>/^ar/i.test(v.lang))||null;}catch(e){}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}catch(e){}
function radio(text,who='غرفة العمليات'){const s=$('sub');s.innerHTML=`<b>${who}:</b>${text}`;s.classList.add('on');subT=Math.max(4,text.length*.09);
 if(save.voice&&arVoice){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=arVoice;u.lang=arVoice.lang;u.rate=1.02;u.pitch=.9;speechSynthesis.speak(u);}catch(e){}}
 if(AC){click(1200,.05,.05);setTimeout(()=>click(900,.05,.04),80);}}
function big(t,s,d=2.5){$('big').innerHTML=t+(s?`<small>${s}</small>`:'');$('big').classList.add('on');clearTimeout(big.t);big.t=setTimeout(()=>$('big').classList.remove('on'),d*1000);}
function feed(html){const d=document.createElement('div');d.innerHTML=html;$('feed').prepend(d);setTimeout(()=>d.remove(),3600);while($('feed').children.length>5)$('feed').lastChild.remove();}

/* ---------------- effects: tracers, sparks, decals, pickups ---------------- */
const TRC=[];const trGeo=new THREE.CylinderGeometry(.012,.012,1,4,1,true);trGeo.rotateX(PI/2);trGeo.translate(0,0,.5);
const trMat=new THREE.MeshBasicMaterial({color:0xffd28a,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
for(let i=0;i<24;i++){const m=new THREE.Mesh(trGeo,trMat);m.visible=false;m.userData={t:0};scene.add(m);TRC.push(m);}let tri=0;
function tracer(a,b){const m=TRC[tri++%TRC.length];const len=a.distanceTo(b);m.position.copy(a);m.lookAt(b);m.scale.set(1,1,Math.min(len,6));m.userData={t:.06,a:a.clone(),b:b.clone(),len,k:0};m.visible=true;}
function updTracers(dt){for(const m of TRC){if(!m.visible)continue;const u=m.userData;u.k+=dt*320;if(u.k>u.len){m.visible=false;continue;}m.position.copy(u.a).lerp(u.b,u.k/u.len);}}
const SPN=240,spP=new Float32Array(SPN*3),spV=new Float32Array(SPN*3),spL=new Float32Array(SPN),spC=new Float32Array(SPN*3);let spi=0;
const spG=new THREE.BufferGeometry();spG.setAttribute('position',new THREE.BufferAttribute(spP,3));spG.setAttribute('color',new THREE.BufferAttribute(spC,3));
const sparks=new THREE.Points(spG,new THREE.PointsMaterial({size:.06,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,map:TX.glow?undefined:undefined,fog:false}));sparks.frustumCulled=false;scene.add(sparks);
for(let i=0;i<SPN;i++)spP[i*3+1]=-999;
function burst(p,n,col,sp=4,up=2){for(let k=0;k<n;k++){const i=spi++%SPN;spP[i*3]=p.x;spP[i*3+1]=p.y;spP[i*3+2]=p.z;spV[i*3]=(R()-.5)*sp;spV[i*3+1]=R()*up;spV[i*3+2]=(R()-.5)*sp;spL[i]=.25+R()*.35;spC[i*3]=col[0];spC[i*3+1]=col[1];spC[i*3+2]=col[2];}}
function updSparks(dt){for(let i=0;i<SPN;i++){if(spL[i]<=0)continue;spL[i]-=dt;spV[i*3+1]-=12*dt;spP[i*3]+=spV[i*3]*dt;spP[i*3+1]+=spV[i*3+1]*dt;spP[i*3+2]+=spV[i*3+2]*dt;if(spL[i]<=0)spP[i*3+1]=-999;}spG.attributes.position.needsUpdate=true;spG.attributes.color.needsUpdate=true;}
const DEC=[];let deci=0;const decMat=new THREE.MeshBasicMaterial({map:null,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});const decGeo=new THREE.PlaneGeometry(.16,.16);
function decal(p,n){if(!decMat.map)decMat.map=TX.hole;let m=DEC[deci%60];if(!m){m=new THREE.Mesh(decGeo,decMat);scene.add(m);DEC.push(m);}deci++;m.position.copy(p).addScaledVector(n,.01);m.lookAt(_a.copy(p).add(n));m.rotation.z=R()*6;m.visible=true;}
const PICK=[];
function pickup(p,type){const g=new THREE.Group();const b=new THREE.Mesh(new RoundedBoxGeometry(.5,.3,.34,2,.04),new THREE.MeshStandardMaterial({color:type==='ammo'?0x4a5a32:0xeeeeee,roughness:.6}));g.add(b);
 if(type==='hp'){const c=new THREE.Mesh(new THREE.BoxGeometry(.24,.06,.36),new THREE.MeshStandardMaterial({color:0xd01818,emissive:0x600000}));c.position.y=.14;g.add(c);const c2=c.clone();c2.scale.set(.25,1,.66);c2.rotation.y=PI/2;c2.scale.set(.25,1,1.5);g.add(c2);}
 else{const l=new THREE.Mesh(new THREE.BoxGeometry(.3,.02,.1),new THREE.MeshStandardMaterial({color:0xf2c14e,emissive:0x664400}));l.position.y=.16;g.add(l);}
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.glow,color:type==='ammo'?0xf2c14e:0x60ff80,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));gl.scale.setScalar(1.3);g.add(gl);
 g.position.copy(p).setY(.3);scene.add(g);PICK.push({g,type});}

/* ---------------- collision & raycast ---------------- */
const RAD=.38;
function groundAt(x,z,feet){let h=0;for(const b of colliders){if(x>b.min.x-.05&&x<b.max.x+.05&&z>b.min.z-.05&&z<b.max.z+.05&&b.max.y<=feet+.5&&b.max.y>h)h=b.max.y;}return h;}
function collide(p,feet,head,r=RAD){for(let it=0;it<2;it++)for(const b of colliders){if(b.max.y<=feet+.5||b.min.y>=head)continue;
 const cx=clamp(p.x,b.min.x,b.max.x),cz=clamp(p.z,b.min.z,b.max.z);let dx=p.x-cx,dz=p.z-cz;const d2=dx*dx+dz*dz;
 if(d2<r*r){if(d2<1e-6){const l=p.x-b.min.x,rr=b.max.x-p.x,u=p.z-b.min.z,dd=b.max.z-p.z;const mn=Math.min(l,rr,u,dd);if(mn===l)p.x=b.min.x-r;else if(mn===rr)p.x=b.max.x+r;else if(mn===u)p.z=b.min.z-r;else p.z=b.max.z+r;}
  else{const d=Math.sqrt(d2);p.x=cx+dx/d*r;p.z=cz+dz/d*r;}}}}
const _inv=new V();
function rayBox(o,dir,b,tmax){_inv.set(1/dir.x,1/dir.y,1/dir.z);let t1=(b.min.x-o.x)*_inv.x,t2=(b.max.x-o.x)*_inv.x;let tmin=Math.min(t1,t2),tm=Math.max(t1,t2),ax=0;
 t1=(b.min.y-o.y)*_inv.y;t2=(b.max.y-o.y)*_inv.y;let a=Math.min(t1,t2);if(a>tmin){tmin=a;ax=1;}tm=Math.min(tm,Math.max(t1,t2));
 t1=(b.min.z-o.z)*_inv.z;t2=(b.max.z-o.z)*_inv.z;a=Math.min(t1,t2);if(a>tmin){tmin=a;ax=2;}tm=Math.min(tm,Math.max(t1,t2));
 if(tm<Math.max(tmin,0)||tmin>tmax)return null;return tmin<0?null:{t:tmin,ax};}
function rayWorld(o,dir,tmax){let best=tmax,ax=-1;for(const b of colliders){const r=rayBox(o,dir,b,best);if(r&&r.t<best){best=r.t;ax=r.ax;}}
 if(dir.y<0){const tg=-o.y/dir.y;if(tg<best){best=tg;ax=1;}}return {t:best,ax,hit:ax>=0};}
function raySphere(o,dir,c,r){_c.copy(c).sub(o);const t=_c.dot(dir);if(t<0)return null;const d2=_c.lengthSq()-t*t;if(d2>r*r)return null;return t-Math.sqrt(r*r-d2);}
function enemyHit(o,dir,tmax){let best=tmax,he=null,head=false;for(const e of ENEMIES){if(e.dead)continue;const p=e.pos;if(Math.abs(p.x-o.x)>tmax+2&&Math.abs(p.z-o.z)>tmax+2)continue;
 const hs=[[1.66,.15,true],[1.32,.27,false],[1.0,.25,false],[.55,.22,false],[.2,.2,false]];
 for(const [y,r,h] of hs){_b.set(p.x,y,p.z);const t=raySphere(o,dir,_b,r);if(t!==null&&t<best){best=t;he=e;head=h;}}}
 return he?{t:best,e:he,head}:null;}

/* ---------------- level setup ---------------- */
let mi=0,state='menu',ext=null,extFx=null,kills=0,total=0,phase=0,said={},stars=0;
let waterObj=null;
function clearLevel(){scene.remove(world);world.traverse(o=>{if(o.geometry)o.geometry.dispose();});world=new THREE.Group();scene.add(world);colliders=[];FIRES.length=0;LAMPS.length=0;
 for(const e of ENEMIES){scene.remove(e.root);e.mixer.stopAllAction();}ENEMIES.length=0;for(const p of PICK)scene.remove(p.g);PICK.length=0;
 SMK.forEach(s=>s.visible=false);DEC.forEach(d=>d.visible=false);if(waterObj){scene.remove(waterObj);waterObj=null;}facCache.clear();}
function buildLevel(i){clearLevel();mi=i;const M=MISSIONS[i];LV=M.build();
 if(LV.ground){const [w,l,x,z]=LV.ground;const t=TX.concrete.clone();t.repeat.set(w/8,l/8);t.needsUpdate=true;const g=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshStandardMaterial({map:t,roughness:.9}));g.rotation.x=-PI/2;g.position.set(x,0,z);g.receiveShadow=true;world.add(g);}
 else{const t=TX.asphalt.clone();t.repeat.set(30,30);t.needsUpdate=true;const g=new THREE.Mesh(new THREE.PlaneGeometry(240,240),new THREE.MeshStandardMaterial({map:t,roughness:.95}));g.rotation.x=-PI/2;g.position.set(0,-.01,-100);g.receiveShadow=true;world.add(g);}
 // remove the ground box put by port (avoid z-fight): handled by flush order
 flush();
 if(LV.water!==undefined){waterObj=new Water(new THREE.PlaneGeometry(400,400),{textureWidth:isMobile?256:512,textureHeight:isMobile?256:512,waterNormals:WATERN,sunDirection:SUNDIR.clone(),sunColor:0xffb070,waterColor:0x0c2a33,distortionScale:2.4,fog:true});
  waterObj.rotation.x=-PI/2;waterObj.position.set(LV.water+200,-1.2,-70);scene.add(waterObj);}
 // lighting by mission
 NIGHTK=M.night?1.6:1;
 if(M.night){skyU.top.value.set(0x05070d);skyU.hor.value.set(0x2a1a16);skyU.sc.value.set(0x405070);skyU.sd.value.set(.3,.5,-.8).normalize();skyU.haze.value=.6;
  scene.fog.color.set(0x1e1816);scene.fog.density=.016;hemi.color.set(0x6a7aa0);hemi.groundColor.set(0x201510);hemi.intensity=.7;sun.color.set(0x9ab0e0);sun.intensity=.9;renderer.toneMappingExposure=1.55;
  scene.environment=ENV_N;MAT.lampOn.emissiveIntensity=4;SIGNS.forEach(s=>s.m.emissiveIntensity=.55);}
 else{skyU.top.value.set(0x3a4a66);skyU.hor.value.set(0xe08a4a);skyU.sc.value.set(0xffa860);skyU.sd.value.copy(SUNDIR);skyU.haze.value=1;
  scene.fog.color.set(0xa06a48);scene.fog.density=i===0?.0085:.011;hemi.color.set(0xffd9b0);hemi.groundColor.set(0x3a3028);hemi.intensity=.5;sun.color.set(0xffa868);sun.intensity=3.2;renderer.toneMappingExposure=1;
  scene.environment=ENV_D;MAT.lampOn.emissiveIntensity=0;SIGNS.forEach(s=>s.m.emissiveIntensity=0);}
 // enemies
 for(const s of LV.spawns){const e=spawnEnemy(s);collide(e.pos,0,1.8,.45);collide(e.pos,0,1.8,.45);_a.set(LV.start.x-s.x,0,LV.start.z-s.z);e.yaw=Math.atan2(_a.x,_a.z)+(R()-.5)*1.5;}
 total=ENEMIES.length;kills=0;phase=0;said={};
 // extraction marker: green smoke + ring
 ext=new V(LV.ext.x,0,LV.ext.z);
 if(!extFx){extFx=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,30,24,1,true),new THREE.MeshBasicMaterial({color:0x5aff7a,transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));scene.add(extFx);}
 extFx.position.set(ext.x,15,ext.z);extFx.material.opacity=0;
 // ambient haze sprites far
 for(let k=0;k<8;k++)puffSmoke(new V((R()-.5)*120,10+R()*15,-30-R()*150),20,.22,.2,30);
 // player
 P.pos.set(LV.start.x,0,LV.start.z);P.yaw=LV.start.yaw;P.pitch=0;P.hp=100;P.armor=50;P.vy=0;P.kills=0;P.heads=0;P.shots=0;P.hits=0;P.time=0;P.ads=0;P.crouch=0;
 W.forEach((w,k)=>Object.assign(w,{mag:WEAP[k].max,res:WEAP[k].res}));P.w=0;VMs[0].visible=true;VMs[1].visible=false;reloadT=0;
 updHUD();}

/* ---------------- HUD ---------------- */
const rc=$('radar').getContext('2d');
function updHUD(){const w=W[P.w];$('mag').textContent=w.mag;$('rsv').textContent=w.res;$('wname').textContent=w.name;$('ammo').classList.toggle('low',w.mag<=Math.ceil(w.max*.25));
 $('hp').style.width=P.hp+'%';$('hp').style.background=P.hp<35?'linear-gradient(90deg,#ff6a50,#d0302a)':'';$('arm').style.width=P.armor*2+'%';
 const M=MISSIONS[mi];const left=total-kills;
 $('obj').innerHTML=phase===0?`${M.objKill} <span style="color:var(--gold)">${kills} / ${total}</span><small>${M.name}</small>`:`${M.objGo}<small>${Math.round(P.pos.distanceTo(ext))} متر</small>`;}
function drawRadar(){const s=236,c=s/2,sc=c/45;rc.clearRect(0,0,s,s);rc.save();rc.beginPath();rc.arc(c,c,c-2,0,7);rc.clip();
 rc.fillStyle='rgba(20,30,24,.35)';rc.fillRect(0,0,s,s);rc.strokeStyle='rgba(150,255,170,.15)';rc.lineWidth=1;for(let r=c/3;r<c;r+=c/3){rc.beginPath();rc.arc(c,c,r,0,7);rc.stroke();}
 rc.translate(c,c);rc.rotate(P.yaw);
 for(const b of colliders){if(b.max.y<2)continue;const x0=(b.min.x-P.pos.x)*sc,z0=(b.min.z-P.pos.z)*sc,w=(b.max.x-b.min.x)*sc,h=(b.max.z-b.min.z)*sc;if(Math.abs(x0)>c*1.5&&Math.abs(x0+w)>c*1.5)continue;rc.fillStyle='rgba(200,210,200,.16)';rc.fillRect(x0,z0,w,h);}
 for(const e of ENEMIES){if(e.dead)continue;const show=e.shotT<2.5||e.pos.distanceTo(P.pos)<12||(e.boss&&phase===0&&mi===2);if(!show)continue;const x=(e.pos.x-P.pos.x)*sc,z=(e.pos.z-P.pos.z)*sc;rc.fillStyle=e.boss?'#ff2a2a':'#ff5a4a';rc.beginPath();rc.arc(x,z,e.boss?7:5,0,7);rc.fill();}
 {let x=(ext.x-P.pos.x)*sc,z=(ext.z-P.pos.z)*sc;const d=Math.hypot(x,z);if(d>c-10){x*=(c-10)/d;z*=(c-10)/d;}rc.fillStyle=phase?'#6aff8a':'rgba(242,193,78,.8)';rc.beginPath();rc.arc(x,z,6,0,7);rc.fill();}
 rc.restore();rc.fillStyle='#fff';rc.beginPath();rc.moveTo(c,c-9);rc.lineTo(c-6,c+6);rc.lineTo(c,c+3);rc.lineTo(c+6,c+6);rc.fill();
 rc.fillStyle='rgba(255,255,255,.6)';rc.font='700 18px Cairo';rc.textAlign='center';rc.save();rc.translate(c,c);rc.rotate(P.yaw);rc.fillText('N',0,-c+20);rc.restore();}
function dmgDir(from){const el=document.createElement('i');_a.copy(from).sub(P.pos);const ang=Math.atan2(_a.x,-_a.z)+P.yaw;el.style.transform=`rotate(${ang}rad)`;$('dmg').appendChild(el);setTimeout(()=>el.style.opacity=0,400);setTimeout(()=>el.remove(),1000);}
function hitMark(kill){const h=$('hit');h.classList.toggle('k',!!kill);h.style.opacity=1;clearTimeout(hitMark.t);hitMark.t=setTimeout(()=>h.style.opacity=0,kill?260:120);}
function crosshair(spread){const px=10+spread*900;const X=$('xh').children;X[0].style.top=(-px-9)+'px';X[1].style.top=px+'px';X[2].style.left=(-px-9)+'px';X[3].style.left=px+'px';$('xh').style.opacity=P.ads>.6?0:1;}

/* ---------------- shooting ---------------- */
function shoot(){const w=W[P.w];if(reloadT>0||switchT>0)return;if(w.mag<=0){click(600,.04,.15);if(w.res>0)reload();fireCD=.25;return;}
 w.mag--;P.shots++;fireCD=w.rate;
 const spr=lerp(w.spr,w.adsSpr,P.ads)*(1+P.recoil*14)*(moving()?1.6:1)*(P.ground?1:2.5)*(P.crouch>.5?.7:1);
 camera.updateMatrixWorld();const o=new V().setFromMatrixPosition(camera.matrixWorld);const dir=new V(0,0,-1).applyQuaternion(camera.quaternion);
 dir.x+=(R()-.5)*spr*2;dir.y+=(R()-.5)*spr*2;dir.z+=(R()-.5)*spr*2;dir.normalize();
 const wr=rayWorld(o,dir,300),eh=enemyHit(o,dir,wr.t);
 const hitP=o.clone().addScaledVector(dir,eh?eh.t:wr.t);
 const muz=VMs[P.w].userData.muz.clone();VMs[P.w].localToWorld(muz);tracer(muz,hitP);
 if(eh){P.hits++;const e=eh.e;const dmg=w.dmg*(eh.head?w.head:1)*(1-Math.min(.4,eh.t/250));damageEnemy(e,dmg,eh.head,dir);burst(hitP,8,[.5,.05,.03],2,1.5);puffSmoke(hitP,.35,.12,.3,.6);}
 else if(wr.hit&&wr.t<300){const n=new V();if(wr.ax===0)n.x=-Math.sign(dir.x);else if(wr.ax===1)n.y=-Math.sign(dir.y);else n.z=-Math.sign(dir.z);decal(hitP,n);burst(hitP,7,[1,.75,.4],3,2.5);puffSmoke(hitP.clone().addScaledVector(n,.1),.4,.45,.4,.9);
  for(const e of ENEMIES)if(!e.dead&&e.pos.distanceTo(hitP)<4){e.alert=Math.max(e.alert,1);e.lastSeen.copy(P.pos);}}
 // muzzle
 MZ.position.copy(VMs[P.w].userData.muz).applyMatrix4(VMs[P.w].matrix);MZ.material.rotation=R()*6;MZ.scale.setScalar((P.w?.16:.24)*(.8+R()*.4));MZ.visible=true;P.flT=.045;MZL.intensity=8;fx.flash(.03,[1,.7,.4]);
 P.recoil=Math.min(P.recoil+w.rec,.12);P.kick=1;P.pitch+=w.rec*(P.ads>.5?.5:.8);P.yaw+=(R()-.5)*w.rec*.5;
 snd(null,{vol:1,low:P.w?3200:2600,dur:P.w?.25:.32,thump:P.w?90:65,pistol:!!P.w});
 for(const e of ENEMIES)if(!e.dead&&e.pos.distanceTo(P.pos)<55){e.alert=Math.max(e.alert,.6);if(e.alert>=.6)e.lastSeen.copy(P.pos);}
 updHUD();if(w.mag===0&&w.res>0)setTimeout(reload,180);}
function reload(){const w=W[P.w];if(reloadT>0||w.mag===w.max||w.res<=0)return;reloadT=w.rel;click(900,.05,.12);setTimeout(()=>click(1400,.04,.12),w.rel*600);$('reloadbar').style.opacity=1;}
function finishReload(){const w=W[P.w];const n=Math.min(w.max-w.mag,w.res);w.mag+=n;w.res-=n;click(2000,.04,.15);$('reloadbar').style.opacity=0;updHUD();}
function swapWeapon(k){if(k===P.w||switchT>0)return;reloadT=0;$('reloadbar').style.opacity=0;switchT=.45;P.nextW=k;click(700,.05,.1);}
function damageEnemy(e,dmg,head,dir){e.hp-=dmg;e.alert=1;e.lastSeen.copy(P.pos);e.flinch=.15;
 if(e.hp<=0&&!e.dead){e.dead=true;e.deathT=0;kills++;P.kills++;if(head)P.heads++;hitMark(true);ping();
  e.fallAx=new V(dir.z,0,-dir.x).normalize();e.mixer.stopAllAction();e.gun.visible=false;if(e.ring)e.ring.visible=false;
  feed(`<b>باسل</b> ${head?'🎯 ':''}➜ ${e.boss?'<b style="color:#ff6a5a">القائد</b>':'عنصر من الشبكة'}`);
  if(R()<(e.boss?1:.4))pickup(e.pos,R()<.6?'ammo':'hp');
  const M=MISSIONS[mi];if(!said.half&&kills>=Math.ceil(total/2)){said.half=1;radio(M.radio.half);}
  if(kills>=total){phase=1;radio(M.radio.clear);big('المنطقة أمان',M.objGo);extFx.material.opacity=.0;}
  updHUD();}
 else hitMark(false);}

/* ---------------- enemy AI ---------------- */
function los(a,b){_c.copy(b).sub(a);const d=_c.length();_c.divideScalar(d);const r=rayWorld(a,_c,d);return !r.hit||r.t>=d-.3;}
const eye=new V(),tgt=new V();
function updEnemies(dt,t){let anyAlert=false;
 for(const e of ENEMIES){
  if(e.dead){if(e.deathT<1.2){e.deathT+=dt;const k=Math.min(1,e.deathT/.55);const q=new THREE.Quaternion().setFromAxisAngle(e.fallAx,-k*k*PI/2*.97);e.root.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),e.yaw));e.root.position.y=-k*.15;}continue;}
  const dist=e.pos.distanceTo(P.pos);e.shotT+=dt;
  if(dist>95){e.m.visible=dist<140;continue;}e.m.visible=true;
  e.dt+=dt;
  // perception
  if(e.dt>.25){e.dt=0;eye.set(e.pos.x,1.6,e.pos.z);tgt.set(P.pos.x,P.pos.y+eyeH()-.1,P.pos.z);
   const fwd=new V(Math.sin(e.yaw),0,Math.cos(e.yaw));_a.copy(tgt).sub(eye).setY(0).normalize();const inFov=fwd.dot(_a)>-.1||e.alert>.5;
   e.see=dist<(e.alert>.5?75:48)&&inFov&&los(eye,tgt);if(e.see){e.alert=Math.min(1,e.alert+(dist<20?1:.4));e.lastSeen.copy(P.pos);}}
  if(e.alert>.5)anyAlert=true;
  // decide movement
  let moveDir=null,speed=0;
  if(e.alert>=1||(e.alert>.5&&e.see)){
   const want=e.boss?14:18+((e.root.id%7));
   if(!e.see){moveDir=_b.copy(e.lastSeen).sub(e.pos).setY(0);if(moveDir.length()<2)moveDir=null;else{moveDir.normalize();speed=3.2;}}
   else if(dist>want+6){moveDir=_b.copy(P.pos).sub(e.pos).setY(0).normalize();speed=2.8;}
   else if(dist<7){moveDir=_b.copy(e.pos).sub(P.pos).setY(0).normalize();speed=2.2;}
   else{e.goalT-=dt;if(e.goalT<=0){e.goalT=1.5+R()*2.5;e.strafe=R()<.5?1:-1;e.pause=R()<.45;}if(!e.pause){_b.copy(P.pos).sub(e.pos).setY(0).normalize();moveDir=new V(-_b.z*e.strafe,0,_b.x*e.strafe);speed=1.6;}}
   const look=_c.copy(P.pos).sub(e.pos);const ty=Math.atan2(look.x,look.z);e.yaw=angLerp(e.yaw,ty,dt*6);
  }else if(e.alert>0){e.alert-=dt*.05;const look=_c.copy(e.lastSeen).sub(e.pos);if(look.lengthSq()>1)e.yaw=angLerp(e.yaw,Math.atan2(look.x,look.z),dt*3);}
  if(moveDir&&speed){const ox=e.pos.x,oz=e.pos.z;e.pos.x+=moveDir.x*speed*dt;e.pos.z+=moveDir.z*speed*dt;collide(e.pos,0,1.8,.35);
   for(const o of ENEMIES){if(o===e||o.dead)continue;const dx=e.pos.x-o.pos.x,dz=e.pos.z-o.pos.z,d2=dx*dx+dz*dz;if(d2<.64&&d2>1e-4){const d=Math.sqrt(d2);e.pos.x+=dx/d*(.8-d)*.5;e.pos.z+=dz/d*(.8-d)*.5;}}
   const moved=Math.hypot(e.pos.x-ox,e.pos.z-oz)/dt;if(moved<.3){e.goalT=0;}
   play(e,speed>2.5?'Run':'Walk');e.acts.Walk.timeScale=e.acts.Run.timeScale=1;
   if(e.alert<1){}}
  else play(e,'Idle');
  e.root.rotation.y=e.yaw;e.mixer.update(dt);
  // aim + shoot
  const aim=_a.set(P.pos.x-e.pos.x,P.pos.y+eyeH()-.4-1.35,P.pos.z-e.pos.z).normalize();
  const fwd=new V(Math.sin(e.yaw),0,Math.cos(e.yaw));const aimDir=e.alert>.5?fwd.clone().setY(aim.y).normalize():fwd.clone().setY(-.35).normalize();
  e.root.updateMatrixWorld(true);aimPose(e,aimDir);
  if(e.flinch>0){e.flinch-=dt;}
  if(e.see&&e.alert>=1&&dist<70&&state==='play'){e.fireT-=dt;if(e.fireT<=0){if(e.burst<=0){e.burst=e.boss?6:2+(R()*4|0);}
    e.burst--;e.fireT=e.burst>0?(e.boss?.11:.14):(e.boss?.9:1.1+R()*1.4);enemyShoot(e,dist);}}
  if(e.flT>0){e.flT-=dt;if(e.flT<=0)e.fl.visible=false;}
  if(e.ring)e.ring.material.opacity=.45+Math.sin(t*5)*.25;
 }
 return anyAlert;}
function angLerp(a,b,k){let d=b-a;while(d>PI)d-=PI*2;while(d<-PI)d+=PI*2;return a+d*Math.min(1,k);}
function enemyShoot(e,dist){e.shotT=0;e.fl.visible=true;e.fl.material.rotation=R()*6;e.flT=.05;
 const m=_a.copy(e.fl.position);e.root.localToWorld(m);const from=m.clone();
 let acc=(e.boss?.5:.36)*clamp(1-dist/75,.12,1)*(moving()?.7:1)*(P.crouch>.5?.7:1)*(P.ads>.5?1.1:1)*(phase===0?1:.8);if(P.t0&&P.time-P.t0<3)acc*=.5;
 const hit=R()<acc;const to=new V(P.pos.x,P.pos.y+eyeH()-.25,P.pos.z);if(!hit){to.x+=(R()-.5)*2.5;to.y+=(R()-.5)*1.5;to.z+=(R()-.5)*2.5;}
 tracer(from,to);snd(from,{vol:.9,low:2200,dur:.3,thump:60});
 if(hit){let dmg=(e.boss?11:7)+R()*5;if(P.armor>0){const a=Math.min(P.armor,dmg*.5);P.armor-=a;dmg-=a;}P.hp-=dmg;P.lastHit=P.time;fx.hurt(.35+dmg/30);dmgDir(from);P.kick=.6;
  if(navigator.vibrate&&TOUCH)navigator.vibrate(40);
  if(P.hp<35&&!said.low){said.low=1;radio('باسل! انت متصاب جامد… استخبّى ورا حاجة لحد ما تفوق.');}
  if(P.hp<=0)die();updHUD();}
 else if(from.distanceTo(P.pos)>4&&R()<.5)whiz();
 if(!hit&&R()<.5){const d=to.clone().sub(from).normalize();const r=rayWorld(from,d,90);if(r.hit){const hp=from.clone().addScaledVector(d,r.t);burst(hp,4,[1,.7,.4],2,2);}}}

/* ---------------- player update ---------------- */
const keys={};let mdx=0,mdy=0;const joy={x:0,y:0};let tAim=false,tFire=false,tRun=false;
function eyeH(){return lerp(1.66,1.12,P.crouch);}
function moving(){return Math.hypot(inX(),inZ())>.2;}
function inX(){return (keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;}
function inZ(){return (keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joy.y;}
let stepAcc=0;
function updPlayer(dt){
 const sens=.0022*save.sens*(1-P.ads*.45);P.yaw-=mdx*sens;P.pitch-=mdy*sens*(save.invy?-1:1);mdx=mdy=0;P.pitch=clamp(P.pitch,-1.45,1.45);
 P.recoil=Math.max(0,P.recoil-dt*.35);
 const crouchKey=keys.KeyC||keys.ControlLeft||P.tCrouch;P.crouch=lerp(P.crouch,crouchKey?1:0,Math.min(1,dt*10));
 let ix=clamp(inX(),-1,1),iz=clamp(inZ(),-1,1);const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
 P.sprint=(keys.ShiftLeft||keys.ShiftRight||tRun)&&iz>.3&&P.ads<.3&&P.crouch<.3&&reloadT<=0;
 const sp=(P.sprint?7:4.3)*(P.crouch>.5?.5:1)*(P.ads>.5?.6:1);
 const s=Math.sin(P.yaw),c=Math.cos(P.yaw);const vx=(ix*c-iz*s)*sp,vz=(-ix*s-iz*c)*sp;
 P.pos.x+=vx*dt;P.pos.z+=vz*dt;
 collide(P.pos,P.pos.y,P.pos.y+eyeH()+.1);
 const gh=groundAt(P.pos.x,P.pos.z,P.pos.y);
 if(P.ground&&(keys.Space||P.tJump)){P.vy=5.2;P.ground=false;P.tJump=false;}
 P.vy-=16*dt;P.pos.y+=P.vy*dt;if(P.pos.y<=gh){if(!P.ground&&P.vy<-4){P.kick=.4;step();}P.pos.y=gh;P.vy=0;P.ground=true;}else if(P.pos.y>gh+.05)P.ground=false;
 const spd=Math.hypot(vx,vz);if(P.ground&&spd>.5){P.bob+=dt*spd*1.55;stepAcc+=dt*spd;if(stepAcc>(P.sprint?2.2:1.9)){stepAcc=0;step();}}
 // camera
 camera.position.set(P.pos.x,P.pos.y+eyeH()+Math.sin(P.bob*2)*.035*(1-P.ads*.8),P.pos.z);
 camera.rotation.set(P.pitch+P.kick*.01,P.yaw,Math.sin(P.bob)*.006);P.kick=Math.max(0,P.kick-dt*8);
 const fov=lerp(P.sprint?78:72,P.w?60:48,P.ads);if(Math.abs(camera.fov-fov)>.05){camera.fov=lerp(camera.fov,fov,Math.min(1,dt*14));camera.updateProjectionMatrix();}
 // weapon
 const aimWant=(keys.Mouse2||tAim)&&reloadT<=0&&switchT<=0&&!P.sprint;P.ads=lerp(P.ads,aimWant?1:0,Math.min(1,dt*13));
 fireCD-=dt;const w=W[P.w];const trig=keys.Mouse0||tFire;
 if(trig&&fireCD<=0&&!P.sprint&&(w.auto||!triggerPrev))shoot();triggerPrev=trig;
 if(reloadT>0){reloadT-=dt;$('reloadbar').firstChild.style.width=(100-reloadT/w.rel*100)+'%';if(reloadT<=0)finishReload();}
 if(switchT>0){switchT-=dt;if(switchT<.22&&P.nextW!==undefined&&P.nextW!==P.w){P.w=P.nextW;VMs.forEach((v,i)=>v.visible=i===P.w);updHUD();}}
 // viewmodel pose
 const A=VMs[P.w];const sy=A.userData.sightY;
 const hip=P.w?new V(.14,-.15,-.42):new V(.15,-.155,-.55),ads=new V(0,-sy,P.w?-.36:-.4);
 const pos=hip.clone().lerp(ads,P.ads);
 const bobk=(1-P.ads*.85);pos.x+=Math.sin(P.bob)*.012*bobk;pos.y+=Math.abs(Math.cos(P.bob))*.012*bobk;
 pos.z+=P.recoil*(P.ads>.5?.5:1)*.9+(P.kick*.02);
 let rx=P.recoil*1.2,rz=0,ry=0;
 if(P.sprint){pos.x-=.04;pos.y-=.04;ry=.55;rz=.25;rx=-.25;}
 if(reloadT>0){const k=Math.sin(Math.min(1,1-reloadT/w.rel)*PI);pos.y-=k*.08;rz=k*.6;rx=-k*.35;A.userData.mag&&(A.userData.mag.position.y=-.11-Math.max(0,Math.sin((1-reloadT/w.rel)*PI*2))*.12);}
 if(switchT>0){const k=Math.sin(Math.min(1,switchT/.45)*PI);pos.y-=k*.25;rx=-k*.5;}
 P.sway.x=lerp(P.sway.x,0,dt*8);P.sway.y=lerp(P.sway.y,0,dt*8);
 VM.position.lerp(pos,Math.min(1,dt*20));VM.rotation.set(lerp(VM.rotation.x,rx+P.sway.y,dt*14),lerp(VM.rotation.y,ry+P.sway.x,dt*14),lerp(VM.rotation.z,rz,dt*14));
 if(A.userData.dot)A.userData.dot.visible=P.ads>.7;
 if(P.flT>0){P.flT-=dt;if(P.flT<=0){MZ.visible=false;}}MZL.intensity=Math.max(0,MZL.intensity-dt*160);
 crosshair(lerp(w.spr,w.adsSpr,P.ads)*(1+P.recoil*14)*(spd>.5?1.6:1));
 // regen
 if(P.time-P.lastHit>5&&P.hp<100){P.hp=Math.min(100,P.hp+dt*9);updHUD();}
 // pickups
 for(let i=PICK.length-1;i>=0;i--){const p=PICK[i];p.g.rotation.y+=dt*2;p.g.position.y=.3+Math.sin(P.time*3+i)*.06;if(p.g.position.distanceTo(_a.set(P.pos.x,.3,P.pos.z))<1.4){
  if(p.type==='ammo'){W.forEach(w=>w.res+=w.max*2);feed('<b>+ ذخيرة</b>');}else{P.hp=100;P.armor=Math.min(50,P.armor+25);feed('<b>+ إسعافات</b>');}click(1800,.06,.1);scene.remove(p.g);PICK.splice(i,1);updHUD();}}
 // objective
 if(phase===1){const d=Math.hypot(P.pos.x-ext.x,P.pos.z-ext.z);extFx.material.opacity=.08+Math.sin(P.time*3)*.03;if(d<5)win();}
 if(P.time-(updHUD.t||0)>.25){updHUD.t=P.time;if(phase===1)updHUD();}
}
function die(){if(state!=='play')return;state='dead';P.hp=0;fx.hurt(1);big('باسل وقع!','');snd(null,{vol:.4,low:400,dur:1});setTimeout(()=>results(false),1800);document.exitPointerLock&&document.exitPointerLock();}
function win(){if(state!=='play')return;state='won';radio(MISSIONS[mi].radio.done);setTimeout(()=>results(true),1600);}
function results(ok){state='res';showHUD(false);document.exitPointerLock&&document.exitPointerLock();
 const acc=P.shots?Math.round(P.hits/P.shots*100):0;stars=0;if(ok){stars=1;if(P.hp>40||acc>35)stars=2;if(acc>=40&&P.heads>=Math.ceil(total*.3))stars=3;save.stars[mi]=Math.max(save.stars[mi]||0,stars);save.open=Math.max(save.open,Math.min(MISSIONS.length,mi+2));persist();}
 $('rmis').textContent='المهمة '+(mi+1)+' • '+MISSIONS[mi].name;$('rt').textContent=ok?(mi===2?'الشبكة خلصت!':'المهمة نجحت'):'المهمة فشلت';
 $('rstars').innerHTML=[1,2,3].map(i=>`<span class="${i<=stars?'':'off'}">★</span>`).join('');
 const tm=Math.round(P.time),mm=String(tm/60|0),ss=String(tm%60).padStart(2,'0');
 $('rstats').innerHTML=`<div>${P.kills}<small>عناصر</small></div><div>${P.heads}<small>ضربات راس</small></div><div>${acc}%<small>دقة التصويب</small></div><div>${mm}:${ss}<small>الوقت</small></div>`;
 $('rnext').style.display=ok&&mi<MISSIONS.length-1?'':'none';$('ragain').textContent=ok?'العبها تاني':'حاول تاني';
 ['menu','mis','paused','opt'].forEach(i=>$(i).classList.add('hide'));$('res').classList.remove('hide');$('credit').classList.remove('hide');}

/* ---------------- input ---------------- */
const cv=renderer.domElement;
addEventListener('keydown',e=>{keys[e.code]=true;if(state!=='play')return;
 if(e.code==='KeyR')reload();if(e.code==='Digit1')swapWeapon(0);if(e.code==='Digit2')swapWeapon(1);if(e.code==='KeyQ')swapWeapon(1-P.w);if(e.code==='Escape'||e.code==='KeyP')pause();if(e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});
cv.addEventListener('mousedown',e=>{if(state!=='play'||TOUCH)return;if(document.pointerLockElement!==cv){cv.requestPointerLock&&cv.requestPointerLock();return;}keys['Mouse'+e.button]=true;});
addEventListener('mouseup',e=>{keys['Mouse'+e.button]=false;});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(document.pointerLockElement===cv&&state==='play'){mdx+=e.movementX;mdy+=e.movementY;P.sway.x=clamp(P.sway.x-e.movementX*.0004,-.06,.06);P.sway.y=clamp(P.sway.y-e.movementY*.0004,-.06,.06);}});
addEventListener('wheel',e=>{if(state==='play')swapWeapon(1-P.w);});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==cv&&state==='play'&&!TOUCH&&P.time>.5)pause();});
// touch
const touches={};const stick=$('stick'),knob=$('knob');
function stickMove(t){const r=stick.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=t.clientX-cx,dy=t.clientY-cy;const m=r.width/2;const d=Math.hypot(dx,dy);if(d>m){dx*=m/d;dy*=m/d;}
 knob.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/m;joy.y=-dy/m;tRun=d>m*.98&&joy.y>.7;}
function bindBtn(id,down,up){const el=$(id);el.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touches[t.identifier]={type:'btn',id,x:t.clientX,y:t.clientY};el.classList.add('on');down&&down();},{passive:false});
 el.addEventListener('touchend',e=>{e.preventDefault();el.classList.remove('on');up&&up();},{passive:false});el.addEventListener('touchcancel',()=>{el.classList.remove('on');up&&up();});}
bindBtn('tFire',()=>{tFire=true;audio();},()=>{tFire=false;});
bindBtn('tAim',()=>{tAim=!tAim;$('tAim').classList.toggle('on',tAim);setTimeout(()=>$('tAim').classList.toggle('on',tAim),10);});
bindBtn('tJump',()=>{P.tJump=true;});bindBtn('tRel',()=>reload());bindBtn('tSw',()=>swapWeapon(1-P.w));
bindBtn('tCr',()=>{P.tCrouch=!P.tCrouch;setTimeout(()=>$('tCr').classList.toggle('on',P.tCrouch),10);});
bindBtn('tRun',()=>{tRun=!tRun;setTimeout(()=>$('tRun').classList.toggle('on',tRun),10);});
stick.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches){touches[t.identifier]={type:'stick'};stickMove(t);}},{passive:false});
addEventListener('touchstart',e=>{if(state!=='play')return;for(const t of e.changedTouches){if(touches[t.identifier])continue;if(t.clientX>innerWidth*.35)touches[t.identifier]={type:'look',x:t.clientX,y:t.clientY};}},{passive:false});
addEventListener('touchmove',e=>{if(state!=='play')return;e.preventDefault();for(const t of e.changedTouches){const o=touches[t.identifier];if(!o)continue;
 if(o.type==='stick')stickMove(t);else if(o.type==='look'||(o.type==='btn'&&o.id==='tFire')){const k=1.6;mdx+=(t.clientX-o.x)*k;mdy+=(t.clientY-o.y)*k;o.x=t.clientX;o.y=t.clientY;}}},{passive:false});
function tEnd(e){for(const t of e.changedTouches){const o=touches[t.identifier];if(o&&o.type==='stick'){joy.x=joy.y=0;knob.style.transform='';if(!$('tRun').classList.contains('on'))tRun=false;}delete touches[t.identifier];}}
addEventListener('touchend',tEnd);addEventListener('touchcancel',tEnd);

/* ---------------- screens ---------------- */
function showHUD(on){$('hud').classList.toggle('on',on);$('touch').classList.toggle('on',on&&TOUCH);$('credit').classList.toggle('hide',on);}
function showScreen(id){['menu','mis','paused','res','opt'].forEach(i=>$(i).classList.toggle('hide',i!==id));}
function start(i){audio();try{AC&&AC.resume();}catch(e){}showScreen(null);$('load').textContent='';
 buildLevel(i);state='play';showHUD(true);P.t0=0;
 if(!TOUCH&&cv.requestPointerLock){try{cv.requestPointerLock();}catch(e){}}
 if(TOUCH){try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});}catch(e){}}
 const M=MISSIONS[i];big(M.name,M.sub,3.2);setTimeout(()=>radio(M.radio.start),1500);clock.getDelta();}
function pause(){if(state!=='play')return;state='pause';showHUD(false);showScreen('paused');speechSynthesis&&speechSynthesis.pause&&speechSynthesis.pause();}
function resume(){showScreen(null);state='play';showHUD(true);clock.getDelta();if(!TOUCH)try{cv.requestPointerLock();}catch(e){}try{speechSynthesis.resume();}catch(e){}}
function missionsScreen(){const g=$('missions');g.innerHTML=MISSIONS.map((m,i)=>{const lock=i+1>save.open,st=save.stars[i]||0;return `<button class="ms ${lock?'lock':''}" data-i="${i}"><b>${i+1}. ${m.name}</b><span>${m.sub}</span><i>${'★'.repeat(st)}${'☆'.repeat(3-st)}${lock?' • مقفولة':''}</i></button>`;}).join('');showScreen('mis');}
$('missions').addEventListener('click',e=>{const b=e.target.closest('.ms');if(b)start(+b.dataset.i);});
$('play').onclick=()=>start(Math.min(save.open-1,MISSIONS.length-1));
$('tomis').onclick=missionsScreen;$('mback').onclick=()=>showScreen('menu');
$('opts').onclick=()=>{$('sens').value=save.sens;$('sensv').textContent=(+save.sens).toFixed(2);$('voice').checked=save.voice;$('invy').checked=save.invy;showScreen('opt');};
$('sens').oninput=e=>{save.sens=+e.target.value;$('sensv').textContent=save.sens.toFixed(2);persist();};
$('voice').onchange=e=>{save.voice=e.target.checked;persist();};$('invy').onchange=e=>{save.invy=e.target.checked;persist();};
$('oback').onclick=()=>showScreen('menu');
$('pausebtn').onclick=pause;$('resume').onclick=resume;$('restart').onclick=()=>start(mi);$('quit').onclick=toMenu;
$('rnext').onclick=()=>start(mi+1);$('ragain').onclick=()=>start(mi);$('rmenu').onclick=toMenu;
function toMenu(){state='menu';showHUD(false);showScreen('menu');buildLevel(0);menuCam=0;}
const rot=$('rot');function chkRot(){rot.classList.toggle('need',TOUCH&&innerHeight>innerWidth);}addEventListener('resize',chkRot);chkRot();

/* ---------------- loop ---------------- */
const clock=new THREE.Clock();let menuCam=0,radarT=0;
function tick(){requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);const t=clock.elapsedTime;
 if(state==='play'||state==='dead'||state==='won'){P.time+=dt;if(state==='play')updPlayer(dt);updEnemies(dt,t);radarT-=dt;if(radarT<=0){radarT=.1;drawRadar();}
  if(subT>0){subT-=dt;if(subT<=0)$('sub').classList.remove('on');}}
 else if(state==='menu'||state==='res'){menuCam+=dt*.05;const cx=LV?LV.start.x:0,cz=LV?LV.start.z:0;camera.position.set(cx+Math.sin(menuCam)*6,3.2,cz-14+Math.cos(menuCam)*6);camera.lookAt(cx,2,cz-40);VM.visible=false;
  updEnemies(dt*.0,t);}
 if(state==='play')VM.visible=true;
 updFires(dt,t);updLampLights(dt);updSmoke(dt);updSparks(dt);updTracers(dt);
 if(waterObj)waterObj.material.uniforms.time.value+=dt*.6;
 sky.position.copy(camera.position);
 _a.copy(camera.position);sun.position.copy(_a).addScaledVector(state==='play'&&MISSIONS[mi].night?new V(.3,.6,-.7):SUNDIR,80);sun.target.position.copy(_a);
 fx.render(dt);}

/* ---------------- boot ---------------- */
let ENV_D,ENV_N;
async function boot(){
 try{await Promise.race([document.fonts.load('700 40px Cairo'),new Promise(r=>setTimeout(r,2500))]);}catch(e){}
 makeTextures();makeSigns();
 const tl=new THREE.TextureLoader();const ld=u=>new Promise(r=>tl.load(u,r,undefined,()=>r(null)));
 [BRICK,BRICKB,SMOKE,WATERN]=await Promise.all([ld('a/brick.jpg'),ld('a/brick_b.jpg'),ld('a/smoke.png'),ld('a/water_n.jpg')]);
 SMOKE=smokeTex(SMOKE&&SMOKE.image);
 if(BRICK){BRICK.colorSpace=THREE.SRGBColorSpace;BRICK.wrapS=BRICK.wrapT=THREE.RepeatWrapping;}if(WATERN)WATERN.wrapS=WATERN.wrapT=THREE.RepeatWrapping;
 $('load').textContent='بنجهّز السما والإضاءة…';
 const pm=new THREE.PMREMGenerator(renderer);
 try{const hdr=await new RGBELoader().loadAsync('a/sunset.hdr');ENV_D=pm.fromEquirectangular(hdr).texture;hdr.dispose();}catch(e){ENV_D=skyEnvironment(renderer,0x3a4a66,0xe08a4a,0x3a3028,SUNDIR,0xffa860,14,.7);}
 ENV_N=skyEnvironment(renderer,0x101828,0x3a2a22,0x141010,new V(.3,.5,-.8),0x8090b0,4,.9);
 mats();initPools();initLampLights();buildVM();
 $('load').textContent='بنجهّز الفريق…';
 const gl=await new GLTFLoader().loadAsync('a/soldier.glb');SOLDIER=gl.scene;gl.animations.forEach(a=>ANIMS[a.name]=a);
 const bb=new THREE.Box3().setFromObject(SOLDIER);SOLDIER_H=bb.max.y-bb.min.y;
 buildLevel(0);
 $('load').textContent=save.open>1?`وصلت للمهمة ${save.open}`:'جاهز يا ب-001';$('play').disabled=false;
 window.__deeb={renderer,P,ENEMIES,start,shoot:()=>shoot(),kills:()=>kills,camera,state:()=>state,setState:s=>state=s,W,fx,colliders};
}
tick();boot().catch(e=>{$('load').textContent='حصلت مشكلة في التحميل — جرّب تعمل ريفرش';console.error(e);});
