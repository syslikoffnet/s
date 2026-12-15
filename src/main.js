import * as THREE from 'three';
import './style.css';

const app=document.querySelector('#app');
app.innerHTML=`
<div class="loading screen">
  <div class="loading-art"></div><div class="loading-shade"></div>
  <div class="loading-caption"><div class="load-label"><span id="loadText">Загружаем город... 0%</span><b>●</b></div><div class="progress"><i id="bar"></i></div><p>ПРИГОТОВЬСЯ К ЗАБЕГУ!</p></div>
</div>
<div id="world"></div>
<div class="hud screen hidden"><div class="hud-left"><div class="score-mark">★</div><div class="hud-score"><small>СЧЁТ</small><span id="score">000000</span></div></div><div class="hud-right"><div class="coin-pill"><span class="coin-icon">●</span><span id="coins">0</span></div><button class="round" id="pause" aria-label="Пауза">Ⅱ</button></div></div>
<div class="power-status" id="powerStatus"></div><div class="pickup-toast hidden" id="pickupToast"></div><div class="board-indicator hidden" id="boardStatus">ДОСКА <span id="boardTime">30</span> с</div>
<div class="menu screen"><div class="menu-top"><div class="menu-balance" id="wallet"></div></div><div class="menu-logo" role="img" aria-label="Subway Surfers"></div><div class="menu-content"><button class="play" id="start"><span>ИГРАТЬ</span><b>▶</b></button><p class="hint">СТРЕЛКИ — ДВИЖЕНИЕ &nbsp; · &nbsp; B — ДОСКА</p><p class="touch-tip">СВАЙП — ДВИЖЕНИЕ &nbsp; · &nbsp; ДВОЙНОЙ ТАП — ДОСКА</p></div><button class="roster-button" id="openRoster"><span class="roster-icon">★</span><span>ПЕРСОНАЖИ</span></button></div>
<div class="roster screen hidden"><div class="roster-panel"><div class="panel-ribbon">ПЕРСОНАЖИ</div><p>ВЫБЕРИ БЕГУНА</p><div class="roster-options" id="rosterOptions"></div><button class="play" id="closeRoster"><span>ГОТОВО</span><b>✓</b></button></div></div>
<div class="gameover screen"><div class="card"><div class="panel-ribbon" id="endTitle">ЗАБЕГ ОКОНЧЕН</div><p id="endMessage"></p><div class="results"><div><span>СЧЁТ</span><b id="finalScore">0</b></div><div><span>МОНЕТЫ</span><b id="finalCoins">0</b></div></div><button class="revive-button hidden" id="revive">ПРОДОЛЖИТЬ 🔑 1</button><button class="play" id="restart">ЕЩЁ РАЗ ▶</button><button class="menu-return" id="returnMenu">В МЕНЮ</button></div></div>`;
const $=s=>document.querySelector(s), loading=$('.loading'), menu=$('.menu'), gameover=$('.gameover');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x83d9ed); scene.fog=new THREE.Fog(0x83d9ed,24,90);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,150); camera.position.set(0,6.1,11.5); camera.lookAt(0,1,-12);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; $('#world').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x9b896a,2)); const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-8,18,8); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.5,far:70}); scene.add(sun);
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8}); const materials={ground:mat(0xc7b18d),rail:mat(0x596d70),wood:mat(0x8d6d58),red:mat(0xe35e47),blue:mat(0x429fbd),white:mat(0xfff2d3),dark:mat(0x364f60),yellow:mat(0xffcc39),skin:mat(0xd99a71),pants:mat(0x305985),shoe:mat(0xf5efe2)};
// Small locally generated textures keep the Android build self-contained.
function makeTexture(base, draw, repeatX=1, repeatY=1){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
  let seed=137;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  draw(ctx,random);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return texture;
}
// CC0 texture maps are bundled locally; the APK does not fetch images at runtime.
const assetManager=new THREE.LoadingManager();
let textureProgress=0;
assetManager.onProgress=(_url,loaded,total)=>{textureProgress=loaded/total};
assetManager.onError=url=>console.warn('Texture could not be loaded:',url);
const textureLoader=new THREE.TextureLoader(assetManager);
function loadSurface(path,repeatX=1,repeatY=1){
  const texture=textureLoader.load(path);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return texture;
}
// Crop known regions of the supplied texture atlases. Without their original UV
// meshes these are approximations mapped onto our own geometry, not a UV match.
function atlasRegion(path,x,y,w,h){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const context=canvas.getContext('2d');context.fillStyle='#eeeeee';context.fillRect(0,0,canvas.width,canvas.height);
  const result=new THREE.CanvasTexture(canvas);result.colorSpace=THREE.SRGBColorSpace;
  result.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  textureLoader.load(path,source=>{context.drawImage(source.image,x,y,w,h,0,0,canvas.width,canvas.height);result.needsUpdate=true;source.dispose()});
  return result;
}
const suppliedTrain=atlasRegion('/textures/user/train.png',0,42,950,370);
const suppliedBox=atlasRegion('/textures/user/powerups.png',3,64,77,80);
const suppliedStripes=atlasRegion('/textures/user/main.png',926,570,97,165);
const suppliedBadge=atlasRegion('/textures/user/jake.png',75,184,96,68);
const gravel=loadSurface('/textures/gravel.jpg',24,60);
const woodGrain=loadSurface('/textures/wood.jpg');
const brickTexture=loadSurface('/textures/brick.jpg',2,2);
const fabric=makeTexture('#ffffff',(ctx,random)=>{
  for(let i=0;i<3500;i++){const v=Math.floor(180+random()*75);ctx.fillStyle=`rgba(${v},${v},${v},.13)`;ctx.fillRect(random()*256,random()*256,2,2)}
});
// Hand-painted, repeatable transit artwork; generated locally for offline play.
function roundedRect(ctx,x,y,w,h,r,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
const trainSide=suppliedTrain;
const trainFront=makeTexture('#4babbd',(ctx)=>{
  const body=ctx.createLinearGradient(0,0,0,256);body.addColorStop(0,'#8edfe5');body.addColorStop(.5,'#50b0bf');body.addColorStop(1,'#267d93');ctx.fillStyle=body;ctx.fillRect(0,0,256,256);
  roundedRect(ctx,21,21,214,88,15,'#e9eee2');roundedRect(ctx,28,27,200,76,10,'#234c61');
  roundedRect(ctx,34,33,89,63,6,'#81cbd3');roundedRect(ctx,133,33,89,63,6,'#81cbd3');
  ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.moveTo(40,38);ctx.lineTo(79,38);ctx.lineTo(40,82);ctx.fill();
  ctx.fillStyle='#f5efda';ctx.fillRect(0,157,256,21);ctx.fillStyle='#e66e4d';ctx.fillRect(0,178,256,11);
  for(const x of [43,213]){ctx.fillStyle='#e8ecdd';ctx.beginPath();ctx.arc(x,141,13,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffcf51';ctx.beginPath();ctx.arc(x,141,8,0,Math.PI*2);ctx.fill()}
  roundedRect(ctx,85,196,86,26,5,'#36515b');ctx.fillStyle='#8ba2a0';for(let y=202;y<220;y+=5)ctx.fillRect(91,y,74,2);
});
const stripeTexture=suppliedStripes;
const mysteryBoxMat=new THREE.MeshStandardMaterial({map:suppliedBox,roughness:.8});
const trainSideMat=new THREE.MeshStandardMaterial({map:trainSide,roughness:.65});
const trainFrontMat=new THREE.MeshStandardMaterial({map:trainFront,roughness:.7});
const stripeMat=new THREE.MeshStandardMaterial({map:stripeTexture,roughness:.9});
// Shared painted variants avoid allocating materials for every train.
const trainVariants=[0xffffff,0xffa895,0xe3e18c].map(color=>({side:new THREE.MeshStandardMaterial({map:trainSide,color,roughness:.65}),front:new THREE.MeshStandardMaterial({map:trainFront,color,roughness:.7})}));
materials.wood.map=woodGrain;materials.wood.color.setHex(0xeac9a8);materials.wood.needsUpdate=true;
materials.pants.map=fabric;materials.pants.needsUpdate=true;
const groundMaterial=new THREE.MeshStandardMaterial({map:gravel,roughness:1});
function box(w,h,d,m,x,y,z,parent=scene){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cylinder(r1,r2,h,m,x,y,z,parent=scene,segments=16){let o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(70,180),groundMaterial);
ground.rotation.x=-Math.PI/2;ground.position.set(0,-.05,-45);ground.receiveShadow=true;scene.add(ground);
// Repeating track sections and city scenery.
const segments=[];
for(let i=0;i<12;i++){let g=new THREE.Group();g.position.z=20-i*10;scene.add(g);segments.push(g);for(let lane=-1;lane<=1;lane++){let x=lane*3; box(.13,.14,10,materials.rail,x-.85,.04,-5,g);box(.13,.14,10,materials.rail,x+.85,.04,-5,g);for(let z=-.5;z>-10;z-=1.25)box(2,.12,.25,materials.wood,x,0,z,g)}
for(let side of [-1,1]){let x=side*(8+Math.random()*3),h=4+Math.random()*8; let colors=[0xeebd90,0xe99879,0xe5d4b4,0xa7ced0];let building=mat(colors[Math.floor(Math.random()*colors.length)]);building.map=brickTexture;box(4,h,7,building,x,h/2,-5,g);for(let y=2;y<h-1;y+=2)for(let z=-7;z<=-3;z+=2)box(.05,.85,.8,materials.blue,x-side*2.03,y,z,g);box(.22,3,.22,materials.dark,side*6,1.5,-3,g);box(1,.18,.4,materials.dark,side*6,3,-3,g)}}
// A stylized runner, built from rounded shapes with shoulder and hip pivots.
const player=new THREE.Group();scene.add(player);player.position.set(0,0,5);
// Rotate the character around its centre during a roll; the board stays level.
const rollPivot=new THREE.Group();rollPivot.position.y=.86;player.add(rollPivot);
const runner=new THREE.Group();runner.position.y=-.86;rollPivot.add(runner);
const runnerMats={hoodie:new THREE.MeshStandardMaterial({color:0xe9e4d6,map:fabric,roughness:.95}),
  vest:mat(0xe4553d),vestDark:mat(0xb5362b),denim:new THREE.MeshStandardMaterial({color:0x315d83,map:fabric,roughness:.95}),
  denimLight:mat(0x4f86a9),skin:materials.skin,hair:mat(0x563427),sole:mat(0xf8f1dc),shoe:mat(0xb8312d),black:mat(0x263f51),gold:mat(0xf4c943)};
function rounded(w,h,d,material,x,y,z,parent){
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),material);
  mesh.scale.set(w/2,h/2,d/2);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function capsule(radius,length,material,x,y,z,parent){
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,5,12),material);
  mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
const torso=new THREE.Group();torso.position.y=1.3;runner.add(torso);
rounded(1.05,1.38,.64,runnerMats.hoodie,0,.62,0,torso);
rounded(.84,1.1,.72,runnerMats.vest,0,.58,.03,torso);
// Hood and backpack are prominent from the player's rear view.
rounded(.85,.68,.72,runnerMats.hoodie,0,1.26,.17,torso);
rounded(.76,.93,.34,runnerMats.denim,0,.66,.43,torso);
rounded(.56,.42,.14,runnerMats.denimLight,0,.48,.62,torso);
const badge=new THREE.Mesh(new THREE.PlaneGeometry(.48,.34),new THREE.MeshStandardMaterial({map:suppliedBadge,roughness:.9}));
badge.position.set(0,.66,.61);torso.add(badge);
box(.48,.035,.035,runnerMats.gold,0,.55,.7,torso);
for(const side of [-1,1]){const strap=box(.09,.92,.08,runnerMats.vestDark,side*.39,.68,.4,torso);strap.rotation.z=side*.08}
// Head, hair, ears and cap with a separate curved-looking brim.
capsule(.17,.15,runnerMats.skin,0,1.4,0,torso);
rounded(.72,.83,.67,runnerMats.skin,0,1.79,0,torso);
rounded(.75,.48,.69,runnerMats.hair,0,2.02,.06,torso);
for(const side of [-1,1])rounded(.18,.25,.16,runnerMats.skin,side*.37,1.75,0,torso);
rounded(.81,.33,.76,runnerMats.vest,0,2.18,0,torso);
rounded(.82,.1,.4,runnerMats.vestDark,0,2.08,-.38,torso);
box(.28,.13,.025,runnerMats.sole,0,2.15,.38,torso);
// Front details also make the model readable if the camera changes.
for(const side of [-1,1])rounded(.085,.1,.03,runnerMats.black,side*.16,1.82,-.33,torso);
const limbs=[];
for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.58,1.14,0);torso.add(arm);
  capsule(.16,.44,runnerMats.hoodie,0,-.27,0,arm);
  rounded(.27,.27,.28,runnerMats.skin,0,-.66,0,arm);
  const leg=new THREE.Group();leg.position.set(side*.26,1.24,0);runner.add(leg);
  capsule(.21,.55,runnerMats.denim,0,-.43,0,leg);
  rounded(.43,.2,.72,runnerMats.shoe,0,-1.04,-.1,leg);
  rounded(.45,.1,.74,runnerMats.sole,0,-1.12,-.1,leg);
  for(let i=0;i<3;i++)box(.24,.025,.035,runnerMats.sole,0,-.93,-.18+i*.11,leg);
  limbs.push({arm,leg,side});
}
// The flight pack is attached to the runner and only appears during flight.
const flightPack=new THREE.Group();flightPack.visible=false;torso.add(flightPack);
for(const x of [-.23,.23]){
  cylinder(.13,.16,.7,materials.blue,x,.72,.68,flightPack);
  cylinder(.11,.11,.12,materials.dark,x,.3,.68,flightPack);
  const flame=new THREE.Mesh(new THREE.ConeGeometry(.12,.55,10),materials.yellow);flame.rotation.x=Math.PI;flame.position.set(x,.02,.68);flightPack.add(flame);
}
// All movement is measured in world units and seconds, independent of frame rate.
// The board is attached to the runner, so it follows lane changes and jumps.
const board=new THREE.Group(); player.add(board); board.visible=false;
const deck=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.05,4,12),materials.red);
deck.rotation.x=Math.PI/2;deck.scale.set(1,.95,.2);deck.position.y=.14;board.add(deck);
box(.55,.08,1.2,materials.yellow,0,.23,0,board);
for(const x of [-.35,.35])for(const z of [-.55,.55]){
  const wheel=cylinder(.13,.13,.12,materials.dark,x,.1,z,board,12);wheel.rotation.z=Math.PI/2;
}
let boardRemaining=0, invulnerable=0, boardCooldown=0, recovery=0;
const powerInfo={magnet:{name:'МАГНИТ',icon:'U',color:0xf15554,duration:15},sneakers:{name:'СУПЕРБОТИНКИ',icon:'↑',color:0x69d454,duration:15},jetpack:{name:'РАНЕЦ',icon:'✈',color:0x4ac9ec,duration:12},multiplier:{name:'x2',icon:'2×',color:0xffc635,duration:15},pogo:{name:'ПРЫГУН',icon:'↟',color:0xd878e8,duration:0}};
let powers={magnet:0,sneakers:0,jetpack:0,multiplier:0},flightHeight=0,powerSpawn=130;
const powerMats={},powerIcons={};
for(const [key,info] of Object.entries(powerInfo)){
  powerMats[key]=new THREE.MeshStandardMaterial({color:info.color,emissive:info.color,emissiveIntensity:.3,roughness:.5});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 80px sans-serif';ctx.fillText(info.icon,64,69);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  powerIcons[key]=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false});
}
function updatePowerHUD(){
  $('#powerStatus').innerHTML=Object.entries(powers).filter(([,seconds])=>seconds>0).map(([key,seconds])=>`<div class="power-pill"><b>${powerInfo[key].icon}</b> ${powerInfo[key].name} <span>${Math.ceil(seconds)}с</span></div>`).join('');
}
function collectPower(type){
  if(type==='pogo'){if(flightHeight<.5){jump=Math.max(jump,.01);vy=18}return}
  powers[type]=powerInfo[type].duration;
}
const effects=[];
const progressKey='rail-rush-progress-v1';
let progress={coins:0,keys:0,best:0};
try{const data=JSON.parse(localStorage.getItem(progressKey));if(data&&typeof data==='object')for(const key of Object.keys(progress))if(Number.isFinite(data[key])&&data[key]>=0)progress[key]=Math.floor(data[key])}catch{}
function saveProgress(){try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{}}
function updateWallet(){$('#wallet').innerHTML=`<span><i class="wallet-coin">●</i> ${progress.coins}</span><span><i class="wallet-key">◆</i> ${progress.keys}</span><span><i class="wallet-star">★</i> ${progress.best}</span>`}
function addCoins(n){coins+=n;progress.coins+=n;saveProgress();updateWallet()}
function addKeys(n){progress.keys+=n;saveProgress();updateWallet()}
let toastTimer;
function showPickup(message){const node=$('#pickupToast');node.textContent=message;node.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.add('hidden'),1400)}
let revivalCount=0,pickupSpawn=280;
updateWallet();
let rollCooldown=0,onRoof=false;
let state='menu', lane=0, jump=0, vy=0, roll=0, rollOnLand=false, score=0, coins=0, distance=0, spawn=0, objects=[], speed=17, last=0, time=0;
const PLAYER_Z=5, GRAVITY=25, JUMP_SPEED=10, ROLL_TIME=.85;
function disposeObject(o){
  scene.remove(o.group);
  o.group.traverse(child=>{if(child.isMesh) child.geometry.dispose()});
}
function clearEffects(){
  for(const effect of effects){scene.remove(effect.group);effect.geometry.dispose();effect.ringGeometry.dispose();effect.materials.forEach(m=>m.dispose())}
  effects.length=0;
}
function clearObjects(){objects.forEach(disposeObject);objects=[];clearEffects()}
function crashEffect(){
  const group=new THREE.Group();group.position.set(player.position.x,.75+jump,PLAYER_Z);scene.add(group);
  const geometry=new THREE.TetrahedronGeometry(.18,0);
  const colors=[0xffe071,0xff834a,0xffebc7,0x55e2ed];
  const effectMaterials=colors.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}));
  const particles=[];
  for(let i=0;i<26;i++){
    const mesh=new THREE.Mesh(geometry,effectMaterials[i%effectMaterials.length]);
    const angle=i/26*Math.PI*2;
    mesh.scale.setScalar(.55+Math.random()*.9);group.add(mesh);
    particles.push({mesh,vx:Math.cos(angle)*(2+Math.random()*4),vy:1+Math.random()*5,vz:Math.sin(angle)*(2+Math.random()*4),spin:3+Math.random()*7});
  }
  const ringMaterial=new THREE.MeshBasicMaterial({color:0xffe6a2,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false});
  const ringGeometry=new THREE.RingGeometry(.83,1,32);
  const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=-.55;group.add(ring);
  effects.push({group,geometry,materials:[...effectMaterials,ringMaterial],particles,ring,ringGeometry,age:0});
}
function updateEffects(dt){
  for(let i=effects.length-1;i>=0;i--){
    const e=effects[i];e.age+=dt;
    const alpha=Math.max(0,1-e.age/.55);e.materials.forEach(m=>m.opacity=alpha);
    e.ring.scale.setScalar(1+e.age*7);
    for(const p of e.particles){p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt;p.vy-=11*dt;p.mesh.rotation.x+=p.spin*dt;p.mesh.rotation.y+=p.spin*.7*dt}
    if(e.age>=.55){scene.remove(e.group);e.geometry.dispose();e.ringGeometry.dispose();e.materials.forEach(m=>m.dispose());effects.splice(i,1)}
  }
}
function clearCrashArea(){
  // Remove only dangerous objects near the impact, with a short animated burst.
  for(const o of objects){
    const front=o.kind==='train'?o.group.position.z+1:o.group.position.z+o.depth/2;
    const back=o.kind==='train'?o.group.position.z-9:o.group.position.z-o.depth/2;
    if(o.kind!=='coin' && o.kind!=='power' && o.kind!=='key' && o.kind!=='box' && front>=PLAYER_Z-18 && back<=PLAYER_Z+5 && Math.abs(o.group.position.x-player.position.x)<6.5){
      o.clearing=0.001;o.hit=true;o.clearDirection=Math.sign(o.group.position.x-player.position.x)||1;
    }
  }
}
function reset(){clearObjects();lane=0;jump=0;vy=0;roll=0;rollCooldown=0;onRoof=false;rollOnLand=false;rollPivot.rotation.x=0;rollPivot.position.y=.86;runner.position.y=-.86;rollPivot.scale.setScalar(1);score=0;coins=0;revivalCount=0;pickupSpawn=280;distance=0;spawn=18;speed=17;boardRemaining=0;invulnerable=0;boardCooldown=0;recovery=0;powers={magnet:0,sneakers:0,jetpack:0,multiplier:0};flightHeight=0;powerSpawn=130;updatePowerHUD();board.visible=false;$('#boardStatus').classList.add('hidden');player.position.set(0,0,PLAYER_Z);player.scale.set(1,1,1);player.rotation.set(0,0,0);player.visible=true;camera.position.x=0;updateHUD()}
function updateHUD(){$('#score').textContent=Math.floor(score).toString().padStart(6,'0');$('#coins').textContent=coins}
function makeObject(kind, laneIndex, z){
  const group=new THREE.Group(); group.position.set(laneIndex*3,0,z); scene.add(group);
  let depth=.55, moveExtra=0, hasRamp=false;
  if(kind==='key'){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.27,.09,8,24),materials.yellow);ring.position.set(0,1.85,0);group.add(ring);
    box(.13,.7,.13,materials.yellow,0,1.35,0,group);box(.25,.12,.14,materials.yellow,.08,1.09,0,group);depth=.5;
  }else if(kind==='box'){
    box(1,1,1,mysteryBoxMat,0,1.5,0,group);depth=.8;
  }else if(kind==='power'){
    const keys=Object.keys(powerInfo);const type=keys[Math.floor(Math.random()*keys.length)];group.userData.powerType=type;
    const orb=new THREE.Mesh(new THREE.OctahedronGeometry(.7,0),powerMats[type]);orb.position.y=1.55;group.add(orb);
    const icon=new THREE.Sprite(powerIcons[type]);icon.position.set(0,1.55,.55);icon.scale.set(1,1,1);group.add(icon);depth=.5;
  }else if(kind==='coin'){
    if(powers.jetpack>0)group.position.y=6;
    const c=cylinder(.42,.42,.12,materials.yellow,0,1.4,0,group,24);c.rotation.x=Math.PI/2;
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.31,.035,6,24),materials.white);rim.position.set(0,1.4,.07);group.add(rim);
    const mark=box(.1,.38,.035,materials.white,0,1.4,.08,group);mark.rotation.z=-.35;
    depth=.3;
  }else if(kind==='barrier'){
    box(2.4,1.05,.55,stripeMat,0,.75,0,group);
    box(2.45,.12,.62,materials.dark,0,1.24,0,group);
    box(2.45,.12,.62,materials.dark,0,.26,0,group);
    for(const x of [-.9,.9]){box(.2,.5,.7,materials.dark,x,.25,0,group);cylinder(.09,.09,.08,materials.yellow,x,1.35,0,group)}
  }else if(kind==='overhead'){
    for(const x of [-1.05,1.05])box(.22,2.6,.45,materials.dark,x,1.3,0,group);
    box(2.5,.8,.55,stripeMat,0,2.25,0,group);box(2.55,.1,.6,materials.dark,0,2.68,0,group);
  }else{
    depth=10;
    const variant=trainVariants[Math.floor(Math.random()*trainVariants.length)];
    hasRamp=Math.random()<.4;moveExtra=hasRamp?0:(Math.random()<.5?7:0);
    // BoxGeometry materials: right, left, roof, bottom, front, rear.
    box(2.55,3.8,10,[variant.side,variant.side,materials.white,materials.dark,variant.front,variant.front],0,1.9,-4,group);
    if(hasRamp){
      const ramp=box(2.25,.18,Math.hypot(6,3.8),materials.red,0,1.9,4,group);ramp.rotation.x=Math.atan2(3.8,6);
      for(let j=0;j<5;j++){const z=1.6+j*1.1;box(2.1,.06,.12,materials.white,0,(7-z)*3.8/6+.12,z,group)}
    }
    box(2.35,.15,9.7,materials.white,0,3.88,-4,group);
    for(const x of [-1.23,1.23])box(.08,.24,9.7,materials.dark,x,.3,-4,group);

  }
  objects.push({group,kind,depth,moveExtra,hasRamp,removed:false});
}
function spawnObject(){
  const chosen=Math.floor(Math.random()*3)-1, r=Math.random();
  if(pickupSpawn<=0 && powers.jetpack<=0){makeObject(Math.random()<.55?'key':'box',chosen,-75);pickupSpawn=350+Math.random()*220;
  }else if(powerSpawn<=0 && powers.jetpack<=0){makeObject('power',chosen,-75);powerSpawn=200+Math.random()*130;
  }else if(r<.28){
    for(let i=0;i<6;i++)makeObject('coin',chosen,-75-i*2);
  }else{
    makeObject(r<.52?'barrier':r<.72?'overhead':'train',chosen,-75);
    // An adjacent clear lane always remains available; rewards lead the player away from danger.
    const safe=chosen===0?(Math.random()<.5?-1:1):0;
    if(Math.random()<.7)for(let i=0;i<5;i++)makeObject('coin',safe,-75-i*2);
  }
}
function end(){
  state='over';progress.best=Math.max(progress.best,Math.floor(score));saveProgress();updateWallet();
  $('#endTitle').textContent='ЗАБЕГ ОКОНЧЕН';
  const cost=2**Math.min(revivalCount,10);
  $('#endMessage').textContent=`Рекорд: ${progress.best}   ·   Ключи: ${progress.keys}`;
  $('#finalScore').textContent=Math.floor(score);$('#finalCoins').textContent=coins;gameover.style.display='flex';$('#restart').textContent='ЕЩЁ РАЗ ▶';
  const revive=$('#revive');revive.textContent=`ПРОДОЛЖИТЬ 🔑 ${cost}`;revive.classList.toggle('hidden',progress.keys<cost);
}
function start(){reset();state='playing';menu.classList.add('hidden');$('.hud').classList.remove('hidden');gameover.style.display='none';$('#revive').classList.add('hidden');$('#pause').textContent='Ⅱ'}
$('#revive').onclick=()=>{
  const cost=2**Math.min(revivalCount,10);
  if(state!=='over'||progress.keys<cost)return;
  progress.keys-=cost;revivalCount++;saveProgress();updateWallet();
  clearCrashArea();invulnerable=2;recovery=.55;roll=0;jump=0;vy=0;onRoof=false;player.position.y=0;
  gameover.style.display='none';state='playing';
};
$('#returnMenu').onclick=()=>{
  if(state==='playing')return;
  progress.best=Math.max(progress.best,Math.floor(score));saveProgress();updateWallet();
  reset();state='menu';menu.classList.remove('hidden');$('.hud').classList.add('hidden');gameover.style.display='none';
};
$('#start').onclick=start;
$('#restart').onclick=()=>{if(state==='paused'){state='playing';gameover.style.display='none';$('#pause').textContent='Ⅱ'}else start()};
$('#pause').onclick=()=>{if(state==='playing'){state='paused';$('#endTitle').textContent='ПАУЗА';$('#endMessage').textContent='Немного передохнём?';$('#finalScore').textContent=Math.floor(score);$('#finalCoins').textContent=coins;$('#restart').textContent='ПРОДОЛЖИТЬ ▶';$('#revive').classList.add('hidden');gameover.style.display='flex';$('#pause').textContent='▶'}else if(state==='paused'){$('#restart').click()}};
const characters=[
  {name:'МАКС',tag:'СТРИТ-РАЙДЕР',vest:0xe4553d,pants:0x315d83,hoodie:0xe9e4d6,skin:0xd99a71,hair:0x563427},
  {name:'ЛУНА',tag:'ГОРОДСКАЯ ВОЛНА',vest:0x8b59c9,pants:0x27566b,hoodie:0xf6cdd7,skin:0xc58661,hair:0x30283d},
  {name:'КАЙ',tag:'СОЛНЕЧНЫЙ СТИЛЬ',vest:0xe49e32,pants:0x397b74,hoodie:0xd9f4ed,skin:0x986245,hair:0x29252c}
];
let selectedCharacter=0;try{selectedCharacter=Math.max(0,Math.min(characters.length-1,Number(localStorage.getItem('rail-character'))||0))}catch{}
function selectCharacter(index){
  selectedCharacter=index;const c=characters[index];
  runnerMats.vest.color.setHex(c.vest);runnerMats.denim.color.setHex(c.pants);runnerMats.hoodie.color.setHex(c.hoodie);runnerMats.skin.color.setHex(c.skin);runnerMats.hair.color.setHex(c.hair);
  try{localStorage.setItem('rail-character',String(index))}catch{}
  $('#rosterOptions').innerHTML=characters.map((item,i)=>`<button class="character-card ${i===index?'selected':''}" data-index="${i}"><i style="--outfit:#${item.vest.toString(16).padStart(6,'0')};--skin:#${item.skin.toString(16).padStart(6,'0')}"></i><b>${item.name}</b><small>${item.tag}</small></button>`).join('');
  document.querySelectorAll('.character-card').forEach(button=>button.onclick=()=>selectCharacter(Number(button.dataset.index)));
}
selectCharacter(selectedCharacter);
$('#openRoster').onclick=()=>$('.roster').classList.remove('hidden');
$('#closeRoster').onclick=()=>$('.roster').classList.add('hidden');
function activateBoard(){
  if(state!=='playing'||boardRemaining>0||boardCooldown>0)return;
  boardRemaining=30;board.visible=true;$('#boardStatus').classList.remove('hidden');
}
function action(a){
  if(state!=='playing')return;
  if(a==='board'){activateBoard();return}
  if(a==='left')lane=Math.max(-1,lane-1);
  if(a==='right')lane=Math.min(1,lane+1);
  if(a==='up' && (jump===0||onRoof) && flightHeight<.5){roll=0;rollOnLand=false;onRoof=false;vy=powers.sneakers>0?16:JUMP_SPEED;jump=Math.max(jump,.001)}
  if(a==='down'){
    if(roll>0||rollCooldown>0||flightHeight>.5)return;
    if(jump>0&&!onRoof){vy=Math.min(vy,-12);rollOnLand=true} // Land quickly and flow into a roll.
    else {roll=ROLL_TIME;rollCooldown=ROLL_TIME+.3;}
  }
}
window.addEventListener('keydown',e=>{if(e.repeat)return;let a={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',' ':'up',ArrowDown:'down',s:'down',b:'board',B:'board'}[e.key];if(a){e.preventDefault();action(a)}if(e.key==='Escape')$('#pause').click()});let touch=null, lastTap=0;
window.addEventListener('touchstart',e=>{touch=[e.touches[0].clientX,e.touches[0].clientY,performance.now()]},{passive:true});
window.addEventListener('touchend',e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1], now=performance.now();
  if(Math.max(Math.abs(dx),Math.abs(dy))>25){
    lastTap=0;action(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
  }else if(now-touch[2]<300 && !e.target.closest('button')){
    if(now-lastTap<350){action('board');lastTap=0}else lastTap=now;
  }
  touch=null;
},{passive:true});
window.addEventListener('touchcancel',()=>{touch=null;lastTap=0},{passive:true});
function updateCamera(dt){
  const portrait=innerWidth<innerHeight;
  const targetX=player.position.x;
  camera.position.x+=(targetX-camera.position.x)*(1-Math.exp(-10*dt));
  const targetY=(portrait?7:6.1)+jump*.18+flightHeight*.75+(state==='playing'&&boardRemaining<=0?Math.sin(time*12)*.025:0);
  camera.position.y+=(targetY-camera.position.y)*(1-Math.exp(-4*dt));
  camera.lookAt(camera.position.x,1.15+jump*.1+flightHeight*.7,-10);
}
function resize(){
  const aspect=innerWidth/innerHeight;
  camera.aspect=aspect;
  camera.fov=aspect<1?68:48;
  camera.position.z=aspect<1?15:11.5;
  camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
}
resize();window.addEventListener('resize',resize);
function animate(t){
  requestAnimationFrame(animate);
  const dt=Math.min((t-last)/1000,.05);last=t;time+=dt;
  const moving=state==='playing'||state==='menu';
  if(moving){
    const s=state==='playing'?speed:8;
    gravel.offset.y=(gravel.offset.y-s*dt/3)%1;
    segments.forEach(g=>{g.position.z+=s*dt;if(g.position.z>30)g.position.z-=120});
    if(state==='playing'){
      distance+=s*dt;score+=dt*10*(powers.multiplier>0?2:1);powerSpawn-=s*dt;pickupSpawn-=s*dt;
      for(const key of Object.keys(powers))powers[key]=Math.max(0,powers[key]-dt);
      const previousFlight=flightHeight;
      flightHeight+=((powers.jetpack>0?7:0)-flightHeight)*(1-Math.exp(-3*dt));
      if(previousFlight>=.5 && flightHeight<.5){clearCrashArea();invulnerable=Math.max(invulnerable,.8)}
      if(flightHeight<.02)flightHeight=0;
      speed=Math.min(27,17+distance/500);
      spawn-=s*dt;if(spawn<=0){spawnObject();spawn=21+Math.random()*7}
      player.position.x+=(lane*3-player.position.x)*(1-Math.exp(-12*dt));
      // Resolve support against the ramp or roof at the next simulation position.
      let support=0;
      if(flightHeight<.5 && vy<=0){
        for(const o of objects){
          if(o.kind!=='train'||o.hit||o.clearing||Math.abs(o.group.position.x-player.position.x)>1.05)continue;
          const local=PLAYER_Z-(o.group.position.z+(s+o.moveExtra)*dt);
          const height=local>=-9&&local<=1?3.9:(o.hasRamp&&local>1&&local<=7?(7-local)*3.9/6:0);
          if(height>0 && jump>=height-.4 && jump<=height+.5)support=Math.max(support,height);
        }
      }
      if(support>0){jump=support;vy=0;onRoof=true}
      else{
        onRoof=false;
        if(jump>0){jump+=vy*dt;vy-=GRAVITY*dt;if(jump<=0){jump=0;vy=0;if(rollOnLand&&rollCooldown<=0){roll=ROLL_TIME;rollCooldown=ROLL_TIME+.3}rollOnLand=false}}
      }
      roll=Math.max(0,roll-dt);rollCooldown=Math.max(0,rollCooldown-dt);
      invulnerable=Math.max(0,invulnerable-dt);boardCooldown=Math.max(0,boardCooldown-dt);recovery=Math.max(0,recovery-dt);
      updateEffects(dt);
      if(boardRemaining>0){
        if(flightHeight<.5)boardRemaining=Math.max(0,boardRemaining-dt);
        $('#boardTime').textContent=Math.ceil(boardRemaining);
        if(!boardRemaining){board.visible=false;$('#boardStatus').classList.add('hidden')}
      }
      player.visible=invulnerable<=0||Math.floor(invulnerable*12)%2===0;
      player.position.y=jump+flightHeight;
      // Tuck, rotate one full turn, then unfold. Smooth endpoints avoid snapping.
      if(roll>0){
        const phase=1-roll/ROLL_TIME;
        const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
        const tuck=ease(phase/.16)*(1-ease((phase-.82)/.18));
        const turn=ease((phase-.12)/.76);
        // Fold at the waist rather than shrinking the entire model.
        torso.rotation.x=-1.1*tuck;
        rollPivot.position.y=.86+.35*tuck;
        rollPivot.rotation.x=-Math.PI*2*turn;
      }else{
        rollPivot.rotation.x=0;rollPivot.position.y=.86;torso.rotation.x=0;
      }
      for(const o of objects){
        const previousZ=o.group.position.z;o.group.position.z+=(s+o.moveExtra)*dt;
        if(o.clearing){
          o.clearing+=dt;const p=Math.min(1,o.clearing/.38);
          o.group.scale.setScalar(Math.max(.001,1-p));
          o.group.position.x+=o.clearDirection*dt*3;o.group.position.y+=dt*3;
          o.group.rotation.z+=o.clearDirection*dt*4;
          if(p>=1)o.removed=true;
          continue;
        }
        if(o.kind==='coin'||o.kind==='key'||o.kind==='box')o.group.rotation.y+=dt*4;
        if(o.kind==='power'){o.group.children[0].rotation.y+=dt*2;o.group.children[0].position.y=1.55+Math.sin(time*4)*.13}
        if(o.kind==='coin' && powers.magnet>0 && Math.abs(o.group.position.z-PLAYER_Z)<6 && Math.abs(o.group.position.x-player.position.x)<6 && Math.abs(o.group.position.y+1.4-player.position.y)<8){addCoins(1);score+=10*(powers.multiplier>0?2:1);o.removed=true;continue}
        // Sweep along the track, so a slow frame cannot skip a collision.
        const front=o.kind==='train'?1:o.depth/2;
        const back=o.kind==='train'?-9:-o.depth/2;
        const overlapsZ=previousZ+back<=PLAYER_Z+.38 && o.group.position.z+front>=PLAYER_Z-.38;
        const overlapsX=Math.abs(o.group.position.x-player.position.x)<((o.kind==='coin'||o.kind==='power'||o.kind==='key'||o.kind==='box')?.75:1.35);
        if(!o.removed && !o.hit && overlapsZ && overlapsX){
          if(o.kind==='coin'){
            if(Math.abs(o.group.position.y+1.4-player.position.y)<2.3){addCoins(1);score+=10*(powers.multiplier>0?2:1);o.removed=true}
          }else if(o.kind==='key'||o.kind==='box'){
            if(player.position.y<2.3){if(o.kind==='key'){addKeys(1);showPickup('🔑 КЛЮЧ +1')}else if(Math.random()<.35){addKeys(1);showPickup('КОРОБКА: 🔑 КЛЮЧ +1')}else{addCoins(50);showPickup('КОРОБКА: ● МОНЕТЫ +50')}o.removed=true}
          }else if(o.kind==='power'){
            if(player.position.y<2.3){collectPower(o.group.userData.powerType);o.removed=true}
          }else if(flightHeight<.5 && ((o.kind==='train'&&jump<3.75&&!onRoof)||(o.kind==='barrier'&&jump<1.15)||(o.kind==='overhead'&&jump<2.7&&(jump>0||roll<=0)))){
            if(boardRemaining>0){
              boardRemaining=0;board.visible=false;$('#boardStatus').classList.add('hidden');
              invulnerable=1.2;boardCooldown=5;recovery=.55;crashEffect();clearCrashArea();
            }else if(invulnerable<=0){end();break}
          }
        }
      }
      objects=objects.filter(o=>{if(o.removed||o.group.position.z>25){disposeObject(o);return false}return true});
      updateHUD();updatePowerHUD();
    }
    const riding=boardRemaining>0 && flightHeight<.5;
    const flying=flightHeight>.5;
    flightPack.visible=flying;board.visible=boardRemaining>0&&!flying;
    const swing=Math.sin(time*12)*.6;
    // Board riding is a balanced surf stance instead of the running cycle.
    const blend=1-Math.exp(-10*dt);
    limbs.forEach(({arm,leg,side})=>{
      const armX=flying?-.8:(roll>0?-1.15:(riding?-.22+side*.15:swing*side));
      const legX=flying?.25:(roll>0?1.05:(riding?.12+side*.16:-swing*side));
      arm.rotation.x+=(armX-arm.rotation.x)*blend;
      leg.rotation.x+=(legX-leg.rotation.x)*blend;
      arm.rotation.z+=((flying?side*.55:riding?side*.8:side*.12)-arm.rotation.z)*blend;
      leg.rotation.z+=((riding?side*.12:0)-leg.rotation.z)*blend;
    });
    const surfSway=riding?Math.sin(time*4)*.055:Math.sin(time*12)*.035;
    torso.rotation.z=surfSway;
    torso.rotation.y+=( (riding?.48:0)-torso.rotation.y)*blend;
    board.position.y=riding?.15+Math.sin(time*7)*.07:0;
    board.rotation.z=riding?Math.sin(time*4)*.05:0;
    player.rotation.z=(lane*3-player.position.x)*-.06+surfSway*.35;
    const recoil=recovery>0?Math.sin((1-recovery/.55)*Math.PI)*.24:0;
    player.rotation.x+=( (riding?-.08:-recoil)-player.rotation.x)*blend;
    updateCamera(dt);
  }
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
// Do not continue a run while the phone is locked or the app is backgrounded.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')$('#pause').click()});
// Keep the loading screen visible briefly while the scene and artwork are prepared.
let started=performance.now();function loadTick(now){let p=Math.min(100,Math.round((now-started)/22),Math.round(textureProgress*100));$('#bar').style.width=p+'%';$('#loadText').textContent=(p<40?'Загружаем город... ':p<80?'Готовим пути... ':'Почти готово... ')+p+'%';if(p<100)requestAnimationFrame(loadTick);else setTimeout(()=>loading.classList.add('hidden'),250)}requestAnimationFrame(loadTick);
