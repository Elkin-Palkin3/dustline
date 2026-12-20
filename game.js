(()=>{
const $=id=>document.getElementById(id);
const T=window.THREE;
if(!T){
 $("loadingText").textContent="Ошибка загрузки Three.js";
 return;
}
$("loadingText").textContent="Создание пустыни...";
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(68,1,.08,1500);
const renderer=new T.WebGLRenderer({
 antialias:true,
 powerPreference:"high-performance"
});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
$("game").appendChild(renderer.domElement);

scene.background=new T.Color(0xffb27c);
scene.fog=new T.FogExp2(0xe9ab85,.003);

scene.add(new T.HemisphereLight(0xffebd5,0x995536,2));

const sun=new T.DirectionalLight(0xffdda8,2.4);
sun.position.set(-100,75,-150);
scene.add(sun);

function material(c){
 return new T.MeshStandardMaterial({
  color:c,roughness:.65
 });
}

function object(g,m,x,y,z,p=scene){
 const o=new T.Mesh(g,m);
 o.position.set(x,y,z);
 p.add(o);
 return o;
}

function box(w,h,d,c,x,y,z,p=scene){
 return object(
  new T.BoxGeometry(w,h,d),
  typeof c==="number"?material(c):c,
  x,y,z,p
 );
}

const sky=object(
 new T.SphereGeometry(1000,32,24),
 new T.ShaderMaterial({
  side:T.BackSide,
  depthWrite:false,
  vertexShader:`
   varying vec3 v;
   void main(){
    v=position;
    gl_Position=projectionMatrix*
    modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 v;
   void main(){
    vec3 d=normalize(v);
    vec3 c=mix(
     vec3(1.,.62,.36),
     vec3(.15,.32,.57),
     smoothstep(0.,.7,d.y)
    );
    float s=max(0.,dot(d,
    normalize(vec3(-.35,.14,-1.))));
    c+=vec3(1.,.52,.2)*pow(s,55.)*.6;
    c+=vec3(1.,.9,.6)*smoothstep(.9985,.999,s);
    gl_FragColor=vec4(c,1.);
   }`
 }),0,0,0
);

const road=z=>42*Math.sin(z/145)+22*Math.sin(z/77);

const terrain=object(
 new T.PlaneGeometry(6000,6000),
 new T.ShaderMaterial({
  vertexShader:`
   varying vec3 v;
   void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    v=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`
   varying vec3 v;
   void main(){
    float r=42.*sin(v.z/145.)+22.*sin(v.z/77.);
    float a=abs(v.x-r);
    float b=abs(mod(v.z+350.,700.)-350.);
    float noise=fract(sin(dot(floor(v.xz*4.),
    vec2(12.98,78.23)))*43758.54);
    vec3 c=vec3(.75,.49,.29)+noise*.045;
    if(a<7.5||b<6.){
     c=vec3(.17,.19,.23)+noise*.025;
     float shine=pow(max(0.,1.-abs(
     sin(v.x*.34+v.z*.013))*.9),5.);
     c+=vec3(.15,.105,.075)*shine;
     if(a>7.05&&a<7.22&&b>6.)
      c=vec3(.91,.86,.72);
     if(a<.10&&mod(v.z,10.)<5.&&b>6.)
      c=vec3(1.,.73,.30);
     if(b<.1&&mod(v.x,10.)<5.&&a>7.5)
      c=vec3(1.,.73,.30);
     if(b>5.6&&b<5.75&&a>7.5)
      c=vec3(.91,.86,.72);
    }
    float dist=distance(cameraPosition,v);
    c=mix(c,vec3(.94,.65,.46),
    smoothstep(100.,580.,dist));
    gl_FragColor=vec4(c,1.);
   }`
 }),0,0,0
);
terrain.rotation.x=-Math.PI/2;

let seed=34;
function rand(){
 seed=(seed*1664525+1013904223)>>>0;
 return seed/4294967296;
}

function batch(geo,color,items){
 const m=new T.InstancedMesh(
  geo,material(color),items.length
 );
 const temp=new T.Object3D();
 items.forEach((v,i)=>{
  temp.position.set(v[0],v[1],v[2]);
  temp.scale.set(v[3],v[4],v[5]);
  temp.rotation.y=v[6]||0;
  temp.updateMatrix();
  m.setMatrixAt(i,temp.matrix);
 });
 m.instanceMatrix.needsUpdate=true;
 scene.add(m);
}

const plants=[],rocks=[],mountains=[],posts=[];
const cube=new T.BoxGeometry(1,1,1);

for(let i=0;i<1600;i++){
 const z=rand()*4500-2250;
 const x=road(z)+(rand()<.5?-1:1)*(14+rand()*350);
 if(Math.abs(z-Math.round(z/700)*700)<9)continue;
 const h=1+rand()*3;
 plants.push([x,h/2,z,.25,h,.25]);
 plants.push([x+.32,h*.6,z,.65,.18,.18]);
 plants.push([x+.6,h*.6+.25,z,.17,.6,.17]);
 plants.push([x-.25,h*.4,z,.52,.17,.17]);
 plants.push([x-.5,h*.4+.2,z,.15,.5,.15]);
 const s=.2+rand()*1.5;
 rocks.push([x+3,s*.3,z,s,s*.7,s,rand()*6]);
}

for(let i=0;i<180;i++){
 const x=(rand()<.5?-1:1)*(290+rand()*400);
 const z=rand()*4900-2450;
 const h=30+rand()*120;
 mountains.push([
  x,h*.4,z,60+rand()*100,h,70+rand()*95,rand()*6
 ]);
}

for(let z=-2200;z<2200;z+=28){
 if(Math.abs(z-Math.round(z/700)*700)<12)continue;
 for(let side of [-1,1]){
  posts.push([road(z)+side*8.5,.5,z,.13,1,.13]);
 }
}

batch(cube,0x396041,plants);
batch(cube,0xe7dbc1,posts);
batch(new T.DodecahedronGeometry(1),0x986044,rocks);
batch(new T.CylinderGeometry(.4,1,1,7),
 0xa35a3d,mountains);

const car=new T.Group();
scene.add(car);
const paint=material(0x254875);
const glass=material(0x111c29);
const black=material(0x101014);
const metal=material(0x91979f);

box(1.95,.55,4.5,paint,0,.7,0,car);
box(1.9,.17,4.55,black,0,.39,0,car);
box(1.65,.56,2.4,glass,0,1.1,.15,car);
box(1.65,.12,2.15,paint,0,1.42,.18,car);
box(1.86,.14,1.3,paint,0,.98,-1.48,car);
box(1.84,.15,.86,paint,0,1.01,1.7,car);
box(1.89,.075,.18,black,0,1.13,2.05,car);
box(.52,.14,.04,metal,0,.56,2.29,car);

const red=new T.MeshBasicMaterial({color:0xff2016});
const white=new T.MeshBasicMaterial({color:0xfff1cd});

for(let side of [-1,1]){
 box(.68,.14,.06,red,side*.55,.77,2.27,car);
 box(.68,.14,.06,white,side*.55,.77,-2.27,car);
 box(.23,.13,.2,paint,side*1.03,1.1,-.72,car);
 for(let z of [-1.45,1.45]){
  const wheel=object(
   new T.CylinderGeometry(.37,.37,.28,20),
   black,side*.93,.37,z,car
  );
  wheel.rotation.z=Math.PI/2;
  const rim=object(
   new T.CylinderGeometry(.23,.23,.30,16),
   metal,side*.93,.37,z,car
  );
  rim.rotation.z=Math.PI/2;
 }
}

const shadow=object(
 new T.CircleGeometry(1,24),
 new T.MeshBasicMaterial({
  color:0,transparent:true,opacity:.42
 }),0,.018,0,car
);
shadow.rotation.x=-Math.PI/2;
shadow.scale.set(1.25,2.6,1);

const touches=new Map();
const buttons=["left","right","gas","brake","hand"];
const keys={};

function held(id){
 return !!keys[id]||[...touches.values()].includes(id);
}

function highlight(){
 buttons.forEach(id=>{
  $(id).classList.toggle("active",held(id));
 });
}

buttons.forEach(id=>{
 const el=$(id);
 el.onpointerdown=e=>{
  e.preventDefault();
  el.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,id);
  highlight();
 };
 el.onpointermove=e=>{
  if(!touches.has(e.pointerId))return;
  const target=document.elementFromPoint(
   e.clientX,e.clientY
  )?.closest(".drive");
  touches.set(e.pointerId,target?.id||"");
  highlight();
 };
 const release=e=>{
  touches.delete(e.pointerId);
  highlight();
 };
 el.onpointerup=release;
 el.onpointercancel=release;
 el.onlostpointercapture=release;
});

const mapping={
 KeyW:"gas",KeyS:"brake",KeyA:"left",
 KeyD:"right",Space:"hand",
 ArrowUp:"gas",ArrowDown:"brake",
 ArrowLeft:"left",ArrowRight:"right"
};

window.onkeydown=e=>{
 if(mapping[e.code]){
  e.preventDefault();
  keys[mapping[e.code]]=true;
  highlight();
 }
};
window.onkeyup=e=>{
 if(mapping[e.code])keys[mapping[e.code]]=false;
 highlight();
};

function clear(){
 touches.clear();
 for(const k in keys)keys[k]=false;
 highlight();
}

window.onblur=clear;

let x,z,vx,vz,angle,cam,steer;
let mode=0,paused=false,drift=false;

function reset(){
 x=road(-55)+2;
 z=-55;
 vx=vz=steer=0;
 angle=Math.atan2(road(z-1)-road(z),1);
 cam=angle;
}

reset();

$("resetBtn").onclick=reset;

$("cameraBtn").onclick=()=>{
 mode=(mode+1)%3;
 car.visible=mode===0;
 $("dash").style.display=mode===1?"block":"none";
};

$("pauseBtn").onclick=()=>{
 paused=!paused;
 clear();
 $("pauseScreen").style.display=paused?"grid":"none";
 $("pauseBtn").textContent=paused?"▶":"Ⅱ";
};

$("fullBtn").onclick=async()=>{
 try{
  if(document.fullscreenElement){
   await document.exitFullscreen();
  }else if(document.documentElement.requestFullscreen){
   await document.documentElement.requestFullscreen();
  }else{
   alert("Safari → Поделиться → На экран Домой");
  }
 }catch{
  alert("Полный экран ограничен браузером");
 }
};

function physics(dt){
 const gas=held("gas");
 const brake=held("brake");
 const hand=held("hand");
 const turn=Number(held("right"))-Number(held("left"));
 steer+=(turn-steer)*(1-Math.exp(-9*dt));

 const asphalt=Math.abs(x-road(z))<7.5||
 Math.abs(z-Math.round(z/700)*700)<6;

 const fx=Math.sin(angle);
 const fz=-Math.cos(angle);
 const rx=Math.cos(angle);
 const rz=Math.sin(angle);

 let forward=vx*fx+vz*fz;
 let side=vx*rx+vz*rz;

 if(gas)forward+=(asphalt?11:5.8)*dt;

 if(brake){
  if(forward>0)forward=Math.max(0,forward-18*dt);
  else if(!gas)forward=Math.max(-12,forward-5*dt);
 }

 if(hand)forward*=Math.exp(-.65*dt);

 forward-=forward*Math.abs(forward)*
 (asphalt?.0013:.005)*dt;

 forward*=Math.exp(-(asphalt?.025:.20)*dt);

 if(!gas&&!brake){
  forward=Math.sign(forward)*
  Math.max(0,Math.abs(forward)-.6*dt);
 }

 forward=Math.max(-12,Math.min(80,forward));
 side*=Math.exp(-(hand?.85:asphalt?6:3.5)*dt);

 vx=fx*forward+rx*side;
 vz=fz*forward+rz*side;

 angle+=steer*Math.min(1,Math.abs(forward)/5)*
 Math.sign(forward)*(hand?2:1.18)*
 dt/(1+Math.abs(forward)*.022);

 x+=vx*dt;
 z+=vz*dt;
 drift=Math.abs(side)>3&&Math.abs(forward)>7;

 if(Math.abs(x)>2500||Math.abs(z)>2500)reset();
}

function draw(){
 const speed=Math.hypot(vx,vz);
 const kmh=Math.round(speed*3.6);

 car.position.set(x,0,z);
 car.rotation.y=-angle;
 car.rotation.z=-steer*Math.min(.045,speed*.0015);

 red.color.setHex(held("brake")||held("hand")?
 0xff7766:0xe51c13);

 if(mode===0){
  const d=camera.aspect<1?10:7.5;
  camera.position.set(
   x-Math.sin(cam)*d,
   camera.aspect<1?4.4:3.3,
   z+Math.cos(cam)*d
  );
  camera.lookAt(
   x+Math.sin(cam)*6,.85,
   z-Math.cos(cam)*6
  );
 }else{
  const h=mode===1?1.35:1.08;
  camera.position.set(x,h,z);
  camera.lookAt(
   x+Math.sin(angle)*30,
   h-1.25,
   z-Math.cos(angle)*30
  );
 }

 sky.position.copy(camera.position);
 $("speed").textContent=kmh;
 $("gear").textContent=
 vx*Math.sin(angle)-vz*Math.cos(angle)<-.4?
 "R":Math.min(6,1+Math.floor(kmh/43));

 $("drift").textContent=drift?"DRIFT":"";

 $("speedNeedle").style.transform=
 `rotate(${-125+Math.min(kmh,300)*.83}deg)`;

 $("rpmNeedle").style.transform=
 `rotate(${-110+(kmh%43)*5}deg)`;

 renderer.render(scene,camera);
}

function resize(){
 const w=$("game").clientWidth;
 const h=$("game").clientHeight;
 if(!w||!h)return;
 renderer.setSize(w,h,false);
 camera.aspect=w/h;
 camera.fov=w<h?82:66;
 camera.updateProjectionMatrix();
}

window.addEventListener("resize",resize);
window.visualViewport?.addEventListener("resize",resize);
resize();

let last=performance.now();
let fpsTime=last;
let count=0,acc=0;

function loop(now){
 const dt=Math.min(.08,(now-last)/1000);
 last=now;
 if(!paused){
  acc+=dt;
  while(acc>=1/120){
   physics(1/120);
   acc-=1/120;
  }
  cam+=(angle-cam)*(1-Math.exp(-7*dt));
  draw();
 }
 count++;
 if(now-fpsTime>700){
  $("stats").textContent=
  Math.round(count*1000/(now-fpsTime))+" FPS";
  count=0;
  fpsTime=now;
 }
 requestAnimationFrame(loop);
}

document.addEventListener("visibilitychange",()=>{
 clear();
 last=performance.now();
 acc=0;
});

draw();
$("loading").style.display="none";
requestAnimationFrame(loop);
})();
// DUSTLINE END
