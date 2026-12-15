import * as THREE from 'three';
import './style.css';

const app=document.querySelector('#app');
app.innerHTML=`<div class="loading screen"><div class="logo">RAIL<span>RUSH</span></div><div class="load-bottom"><p id="loadText">Загружаем город... 0%</p><div class="progress"><i id="bar"></i></div></div></div><div id="world"></div><div class="hud screen"><div class="brand-small">RAIL RUSH<br>ГОРОД ЖДЁТ ТЕБЯ</div><div class="top-right"><div class="stats"><div class="pill"><small>СЧЁТ</small><span id="score">000000</span></div><div class="pill"><small>МОНЕТЫ</small><span class="coin-icon">●</span><span id="coins">0</span></div></div><button class="round" id="pause" aria-label="Пауза">Ⅱ</button></div></div><div class="board-indicator hidden" id="boardStatus">ДОСКА <span id="boardTime">30</span> с</div><div class="side-label">БЕГИ БЕЗ ОСТАНОВКИ<b>ГОРОДСКИЕ УЛИЦЫ ✦</b></div><div class="menu screen"><div class="logo">RAIL<span>RUSH</span></div><div class="menu-content"><div class="eyebrow">БЕСКОНЕЧНОЕ ПРИКЛЮЧЕНИЕ</div><button class="play" id="start">ИГРАТЬ! &nbsp;▶</button><div class="hint"><kbd>←</kbd><kbd>→</kbd> двигаться &nbsp; <kbd>↑</kbd> прыгать &nbsp; <kbd>↓</kbd> кувырок &nbsp; <kbd>B</kbd> доска</div><div class="touch-tip">Свайпай для движения · два касания — доска</div></div></div><div class="gameover screen"><div class="card"><h2 id="endTitle">ОТЛИЧНЫЙ ЗАБЕГ!</h2><p id="endMessage">Попробуешь ещё раз?</p><div class="results"><div><span>СЧЁТ</span><b id="finalScore">0</b></div><div><span>МОНЕТЫ</span><b id="finalCoins">0</b></div></div><button class="play" id="restart">ЕЩЁ РАЗ ▶</button></div></div>`;
const $=s=>document.querySelector(s), loading=$('.loading'), menu=$('.menu'), gameover=$('.gameover');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x83d9ed); scene.fog=new THREE.Fog(0x83d9ed,24,90);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,150); camera.position.set(0,6.1,11.5); camera.lookAt(0,1,-12);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; $('#world').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x9b896a,2)); const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-8,18,8); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.5,far:70}); scene.add(sun);
const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8}); const materials={ground:mat(0xc7b18d),rail:mat(0x596d70),wood:mat(0x8d6d58),red:mat(0xe35e47),blue:mat(0x429fbd),white:mat(0xfff2d3),dark:mat(0x364f60),yellow:mat(0xffcc39),skin:mat(0xd99a71),pants:mat(0x305985),shoe:mat(0xf5efe2)};
function box(w,h,d,m,x,y,z,parent=scene){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cylinder(r1,r2,h,m,x,y,z,parent=scene,segments=16){let o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
box(70,.2,180,materials.ground,0,-.15,-45);
// Repeating track sections and city scenery.
const segments=[];
for(let i=0;i<12;i++){let g=new THREE.Group();g.position.z=-i*10;scene.add(g);segments.push(g);for(let lane=-1;lane<=1;lane++){let x=lane*3; box(.13,.14,10,materials.rail,x-.85,.04,-5,g);box(.13,.14,10,materials.rail,x+.85,.04,-5,g);for(let z=-.5;z>-10;z-=1.25)box(2,.12,.25,materials.wood,x,0,z,g)}
for(let side of [-1,1]){let x=side*(8+Math.random()*3),h=4+Math.random()*8; let colors=[0xeebd90,0xe99879,0xe5d4b4,0xa7ced0];let building=mat(colors[Math.floor(Math.random()*colors.length)]);box(4,h,7,building,x,h/2,-5,g);for(let y=2;y<h-1;y+=2)for(let z=-7;z<=-3;z+=2)box(.05,.85,.8,materials.blue,x-side*2.03,y,z,g);box(.22,3,.22,materials.dark,side*6,1.5,-3,g);box(1,.18,.4,materials.dark,side*6,3,-3,g)}}
// Player assembled from simple colorful shapes.
const player=new THREE.Group();scene.add(player);player.position.set(0,0,5);
const torso=box(1.05,1.3,.55,materials.white,0,1.85,0,player);box(.68,.9,.59,materials.red,0,1.84,.02,player);box(.55,.35,.42,materials.skin,0,2.65,0,player);const head=box(.75,.75,.65,materials.skin,0,3.05,0,player);box(.82,.23,.75,materials.red,0,3.42,0,player);box(.8,.1,.35,materials.red,0,3.38,-.43,player);box(.72,.65,.25,materials.blue,0,1.85,.41,player);
let limbs=[];for(let side of [-1,1]){let arm=box(.28,1,.3,materials.white,side*.7,1.9,0,player);let leg=box(.4,1,.42,materials.pants,side*.28,.75,0,player);let shoe=box(.43,.24,.7,materials.shoe,side*.28,.18,-.12,player);limbs.push({arm,leg,shoe,side})}
// All movement is measured in world units and seconds, independent of frame rate.
// The board is attached to the runner, so it follows lane changes and jumps.
const board=new THREE.Group(); player.add(board); board.visible=false;
const deck=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.05,4,12),materials.red);
deck.rotation.x=Math.PI/2;deck.scale.set(1,.95,.2);deck.position.y=.14;board.add(deck);
box(.55,.08,1.2,materials.yellow,0,.23,0,board);
for(const x of [-.35,.35])for(const z of [-.55,.55]){
  const wheel=cylinder(.13,.13,.12,materials.dark,x,.1,z,board,12);wheel.rotation.z=Math.PI/2;
}
let boardRemaining=0, invulnerable=0;
let state='menu', lane=0, jump=0, vy=0, roll=0, score=0, coins=0, distance=0, spawn=0, objects=[], speed=17, last=0, time=0;
const PLAYER_Z=5, GRAVITY=25, JUMP_SPEED=10, ROLL_TIME=.85;
function disposeObject(o){
  scene.remove(o.group);
  o.group.traverse(child=>{if(child.isMesh) child.geometry.dispose()});
}
function clearObjects(){objects.forEach(disposeObject);objects=[]}
function reset(){clearObjects();lane=0;jump=0;vy=0;roll=0;score=0;coins=0;distance=0;spawn=18;speed=17;boardRemaining=0;invulnerable=0;board.visible=false;$('#boardStatus').classList.add('hidden');player.position.set(0,0,PLAYER_Z);player.scale.set(1,1,1);player.rotation.set(0,0,0);player.visible=true;camera.position.x=0;updateHUD()}
function updateHUD(){$('#score').textContent=Math.floor(score).toString().padStart(6,'0');$('#coins').textContent=coins}
function makeObject(kind, laneIndex, z){
  const group=new THREE.Group(); group.position.set(laneIndex*3,0,z); scene.add(group);
  let depth=.55;
  if(kind==='coin'){
    const c=cylinder(.42,.42,.12,materials.yellow,0,1.4,0,group,20);c.rotation.x=Math.PI/2;
    depth=.3;
  }else if(kind==='barrier'){
    box(2.4,1.05,.55,materials.red,0,.55,0,group);box(2.4,.22,.6,materials.white,0,.7,.01,group);
    for(const x of [-.9,.9])box(.2,.5,.7,materials.dark,x,.25,0,group);
  }else if(kind==='overhead'){
    for(const x of [-1.05,1.05])box(.22,2.6,.45,materials.dark,x,1.3,0,group);
    box(2.5,.8,.55,materials.red,0,2.25,0,group);box(2.5,.2,.6,materials.white,0,2.25,.02,group);
  }else{
    depth=10; box(2.55,3.8,10,materials.blue,0,1.9,-4,group);
    box(2.2,1.1,.1,materials.dark,0,2.6,1.05,group);box(2.55,.35,.12,materials.white,0,.8,1.08,group);
    for(const x of [-.8,.8])cylinder(.2,.2,.12,materials.yellow,x,1.2,1.1,group).rotation.x=Math.PI/2;
    for(const zWindow of [-2,-5,-8])for(const x of [-1.28,1.28])box(.08,.85,1.4,materials.dark,x,2.5,zWindow,group);
  }
  objects.push({group,kind,depth,removed:false});
}
function spawnObject(){
  const chosen=Math.floor(Math.random()*3)-1, r=Math.random();
  if(r<.28){
    for(let i=0;i<6;i++)makeObject('coin',chosen,-75-i*2);
  }else{
    makeObject(r<.52?'barrier':r<.72?'overhead':'train',chosen,-75);
    // An adjacent clear lane always remains available; rewards lead the player away from danger.
    const safe=chosen===0?(Math.random()<.5?-1:1):0;
    if(Math.random()<.7)for(let i=0;i<5;i++)makeObject('coin',safe,-75-i*2);
  }
}
function end(){state='over';$('#endTitle').textContent='ОТЛИЧНЫЙ ЗАБЕГ!';$('#endMessage').textContent='Попробуешь ещё раз?';$('#finalScore').textContent=Math.floor(score);$('#finalCoins').textContent=coins;gameover.style.display='flex';$('#restart').textContent='ЕЩЁ РАЗ ▶'}
function start(){reset();state='playing';menu.classList.add('hidden');gameover.style.display='none';$('#pause').textContent='Ⅱ'}
$('#start').onclick=start;$('#restart').onclick=()=>{if(state==='paused'){state='playing';gameover.style.display='none';$('#pause').textContent='Ⅱ'}else start()};$('#pause').onclick=()=>{if(state==='playing'){state='paused';$('#endTitle').textContent='ПАУЗА';$('#endMessage').textContent='Немного передохнём?';$('#finalScore').textContent=Math.floor(score);$('#finalCoins').textContent=coins;$('#restart').textContent='ПРОДОЛЖИТЬ ▶';gameover.style.display='flex';$('#pause').textContent='▶'}else if(state==='paused'){$('#restart').click()}};
function activateBoard(){
  if(state!=='playing'||boardRemaining>0)return;
  boardRemaining=30;board.visible=true;$('#boardStatus').classList.remove('hidden');
}
function action(a){
  if(state!=='playing')return;
  if(a==='board'){activateBoard();return}
  if(a==='left')lane=Math.max(-1,lane-1);
  if(a==='right')lane=Math.min(1,lane+1);
  if(a==='up' && jump===0){roll=0;vy=JUMP_SPEED;jump=.001}
  if(a==='down'){
    if(jump>0)vy=Math.min(vy,-12); // Swipe down in the air to land sooner.
    else roll=ROLL_TIME;
  }
}
window.addEventListener('keydown',e=>{let a={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',' ':'up',ArrowDown:'down',s:'down',b:'board',B:'board'}[e.key];if(a){e.preventDefault();action(a)}if(e.key==='Escape')$('#pause').click()});let touch=null, lastTap=0;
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
  const targetY=(portrait?7:6.1)+jump*.18;
  camera.position.y+=(targetY-camera.position.y)*(1-Math.exp(-4*dt));
  camera.lookAt(camera.position.x,1.15+jump*.1,-10);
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
    segments.forEach(g=>{g.position.z+=s*dt;if(g.position.z>10)g.position.z-=120});
    if(state==='playing'){
      distance+=s*dt;score+=dt*10;speed=Math.min(27,17+distance/500);
      spawn-=s*dt;if(spawn<=0){spawnObject();spawn=21+Math.random()*7}
      player.position.x+=(lane*3-player.position.x)*(1-Math.exp(-12*dt));
      if(jump>0){jump+=vy*dt;vy-=GRAVITY*dt;if(jump<=0){jump=0;vy=0}}
      roll=Math.max(0,roll-dt);
      invulnerable=Math.max(0,invulnerable-dt);
      if(boardRemaining>0){
        boardRemaining=Math.max(0,boardRemaining-dt);
        $('#boardTime').textContent=Math.ceil(boardRemaining);
        if(!boardRemaining){board.visible=false;$('#boardStatus').classList.add('hidden')}
      }
      player.visible=invulnerable<=0||Math.floor(invulnerable*12)%2===0;
      player.position.y=jump;
      const targetScale=roll>0?.46:1;
      player.scale.y+=(targetScale-player.scale.y)*(1-Math.exp(-24*dt));
      for(const o of objects){
        const previousZ=o.group.position.z;o.group.position.z+=s*dt;
        if(o.kind==='coin')o.group.rotation.y+=dt*4;
        // Sweep along the track, so a slow frame cannot skip a collision.
        const front=o.kind==='train'?1:o.depth/2;
        const back=o.kind==='train'?-9:-o.depth/2;
        const overlapsZ=previousZ+back<=PLAYER_Z+.38 && o.group.position.z+front>=PLAYER_Z-.38;
        const overlapsX=Math.abs(o.group.position.x-player.position.x)<(o.kind==='coin'?.75:1.35);
        if(!o.removed && !o.hit && overlapsZ && overlapsX){
          if(o.kind==='coin'){
            if(jump<2.3){coins++;score+=10;o.removed=true}
          }else if(o.kind==='train'||(o.kind==='barrier'&&jump<1.15)||(o.kind==='overhead'&&(jump>0||roll<=0))){
            if(boardRemaining>0){
              boardRemaining=0;board.visible=false;$('#boardStatus').classList.add('hidden');
              invulnerable=1.2;o.hit=true;
            }else if(invulnerable<=0){end();break}
          }
        }
      }
      objects=objects.filter(o=>{if(o.removed||o.group.position.z>25){disposeObject(o);return false}return true});
      updateHUD();
    }
    const swing=Math.sin(time*12)*.6;
    limbs.forEach(({arm,leg,shoe,side})=>{arm.rotation.x=swing*side;leg.rotation.x=-swing*side;shoe.position.z=-.12+Math.sin(time*12)*side*.25});
    torso.rotation.z=Math.sin(time*12)*.035;player.rotation.z=(lane*3-player.position.x)*-.06;
    updateCamera(dt);
  }
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
// Do not continue a run while the phone is locked or the app is backgrounded.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')$('#pause').click()});
// Keep the loading screen visible briefly while the scene and artwork are prepared.
let started=performance.now();function loadTick(now){let p=Math.min(100,Math.round((now-started)/22));$('#bar').style.width=p+'%';$('#loadText').textContent=(p<40?'Загружаем город... ':p<80?'Готовим пути... ':'Почти готово... ')+p+'%';if(p<100)requestAnimationFrame(loadTick);else setTimeout(()=>loading.classList.add('hidden'),250)}requestAnimationFrame(loadTick);
