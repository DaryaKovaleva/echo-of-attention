import assert from 'node:assert/strict';
import test from 'node:test';
import {decoderTrials} from '../src/levels/decoder.js';
import {outputTrials} from '../src/levels/output.js';
import {hub} from '../src/levels/hub.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {registry,newProgress} from '../src/campaign/Registry.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {Camera} from '../src/core/Camera.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {InputManager} from '../src/core/InputManager.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {Player} from '../src/entities/Player.js';
import {CONFIG as C} from '../src/config.js';
import {drawDecoderRoom} from '../src/rendering/DecoderArt.js';
import {QUALITY} from '../src/rendering/VisualConfig.js';

const levels=new LevelManager();levels.register(hub);
for(const trial of [...decoderTrials,...outputTrials])registry.attachTrial(trial.id,trial,levels);
const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
function permutations(items){
  return items.length?items.flatMap(x=>permutations(items.filter(i=>i!==x)).map(p=>[x,...p])):[[]];
}
test('One completion per Latin square; one linear extension of all circuit samples',()=>{
  for(const p of levels.load('decoder-01').objects.puzzles){
    const {cells,missingIndex}=p.matrix,values=[...new Set(cells.filter(Boolean))];
    assert.equal(values.length,3);assert.equal(cells.filter(x=>x===null).length,1);
    const answers=permutations(values).flatMap(a=>permutations(values).flatMap(b=>
      permutations(values).map(c=>[...a,...b,...c]))).filter(arr=>
      [0,1,2].every(i=>new Set([arr[i],arr[i+3],arr[i+6]]).size===3));
    const hidden=p.clue.scans.flatMap(s=>s.indices);
    assert.ok(!hidden.includes(missingIndex));
    const fits=(a,masked)=>a.every((v,i)=>i===missingIndex||masked.includes(i)||v===cells[i]);
    assert.ok(new Set(answers.filter(a=>fits(a,hidden)).map(a=>a[missingIndex])).size>1);
    assert.deepEqual(answers.filter(a=>fits(a,[])).map(a=>a[missingIndex]),p.solution);
  }
  const p=levels.load('decoder-03').objects.puzzles[0];
  assert.equal(new Set(p.clue.symbols).size,6);
  const matches=permutations(p.solution).filter(order=>p.clue.samples.every(({order:[a,b,c]})=>
    order.indexOf(a)<order.indexOf(b)&&order.indexOf(b)<order.indexOf(c)));
  assert.deepEqual(matches,[p.solution]);
});

test('Grounded sockets, checkpoint clearance and rendering for all profiles',()=>{
  const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  for(const cfg of decoderTrials){
    const l=levels.load(cfg.id),a=new AttentionSystem();
    for(const o of l.objects.targets){
      const {x,y}=center(o),bank=l.permanent.find(p=>p.x<=x-48&&p.x+p.width>=x+48);
      assert.ok(bank,o.id);
      for(const dx of [-32,0,32]){
        const token=new Player({x:x+dx-16,y:bank.y-32});a.reset([o.type]);
        a.update(C.STEP,token,{x,y},l.attentionTargets);
        assert.ok(o.distance<=80&&o.focused,o.id);
      }
    }
    for(const {platform:p} of l.checkpointState.points){
      const x=center(p);
      assert.ok(!l.solids.some(s=>s.x<x+16&&s.x+s.width>x-16&&s.y<p.y&&s.y+s.height>p.y-32));
    }
    for(const q of Object.values(QUALITY))for(const reducedFlashes of [false,true])
      for(let x=0;x<l.width;x+=800)drawDecoderRoom(ctx,l,{renderCameraX:x,renderer:{reducedFlashes}},1,q);
  }
});

test('Rift spans allow early takeoff and pointer error in both directions',()=>{
  const l=levels.load('decoder-02');
  for(const g of l.ghosts)for(const dir of [-1,1])for(const inset of [24,44])for(const offset of [-7,7]){
    const x=dir>0?g.x-48-inset:g.x+g.width+48+inset-32;
    const token=new Player({x,y:588}),attention=new AttentionSystem(),camera=new Camera();
    token.grounded=true;camera.snap(token,l);attention.reset([g.type]);
    const cursor={x:center(g).x-camera.x+offset,y:center(g).y+offset};
    const target=dir>0?g.x+16:g.x+g.width-48;
    for(let i=0;i<65;i++){
      attention.update(C.STEP,token,{x:cursor.x+camera.x,y:cursor.y},l.attentionTargets);
      if(!i)assert.ok(g.isSolid);
      token.updatePhysics(C.STEP,{held:new Set((target-token.x)*dir>0?[dir>0?'KeyD':'KeyA']:[]),pressed:new Set(i?[]:['Space'])},l.solids);
      camera.update(C.STEP,token,l);
      if(token.grounded)break;
    }
    assert.ok(token.grounded&&token.y===g.y-32&&token.x>=g.x+8&&token.x+32<=g.x+g.width-8,g.id);
  }
});

test('Walk DECODER from a six-sector save through both portals, checkpoints, core and automatic return',t=>{
  const prior=['input','embedding','attention','multi-head','encoder','context'];
  const data={...newProgress(),restoredSectors:[...prior],completedTrials:prior.flatMap(id=>registry.sectors.get(id).trials),
    fragments:prior.map(id=>id+'-fragment'),memoryUnlocked:true};
  globalThis.window=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({width:1280,height:720,left:0,top:0})});
  const input=new InputManager(canvas),storage=new Map();
  const save=new SaveManager(registry,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)});
  const e=Object.assign(Object.create(GameEngine.prototype),{levels,canvas,input,attention:new AttentionSystem(),
    camera:new Camera(),particles:{reset(){},update(){}}});
  function session(initial){
    const app=Object.assign(Object.create(SceneManager.prototype),{engine:e,data:initial,save,settings:{language:'ru'},
      hudTime:0,setScene(state){this.state=state;},updateHUD(){},notify(){},persist(){assert.ok(save.write(this.data));}});
    app.setProgress();e.app=app;return app;
  }
  const level=()=>levels.current,m=()=>level().objects,px=()=>center(e.player).x;
  let app=session(data),ticks=0;
  function key(code,down,repeat=false){
    window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,key:code==='KeyF'?'ф':'',repeat}));
  }
  function tick(aim){
    e.renderCameraX=e.camera.x;input.pointer=aim?{active:true,x:aim.x-e.renderCameraX,y:aim.y}:{active:false};
    app.controls();e.update(C.STEP);app.frame(C.STEP);ticks++;
  }
  function tap(code,aim){key(code,true);tick(aim);key(code,false);}
  function head(type){if(e.attention.activeHead!==type){assert.ok(e.player.grounded);tap('KeyE');}}
  function walk(x,aim){
    const dir=x>=px()?'KeyD':'KeyA';key(dir,true);
    for(let i=0;i<2500&&Math.abs(x-px())>2;i++)tick(aim);
    key(dir,false);assert.ok(Math.abs(x-px())<=2,'walk to '+x+' at '+px());
  }
  function jump(x,aim){
    key('KeyD',true);tap('Space',aim);
    for(let i=0;i<55&&!e.player.grounded;i++){
      if(px()>=x)key('KeyD',false);tick(aim);
    }
    key('KeyD',false);assert.ok(e.player.grounded&&Math.abs(px()-x)<=2,'jump to '+x+' at '+px());
  }
  function focus(o,type=o.type,confirm=true){
    walk(center(o).x);head(type);tick(center(o));
    if(confirm)tap('KeyF',center(o));
  }
  function reload(){
    const cp=app.data.checkpoint;app=session(save.read());app.continueGame();
    assert.equal(level().checkpointState.activeId,cp);
    if(cp)assert.equal(e.player.x,level().checkpointState.spawn.x);
    tick();
  }
  function fall(){
    e.player.y=1000;tick();assert.equal(e.player.x,level().checkpointState.spawn.x);tick();
  }
  function exit(){assert.ok(app.nearExitPortal()||m().conditionMet(level().exitPortal.condition));
    walk(level().exitPortal.x);tap('KeyF');tick();}
  app.enterHub();tick();assert.equal(app.progress.rawPercent,75);
  assert.ok(!app.enterTrial('decoder-02')&&!app.enterTrial('decoder-03'));
  walk(hub.portals.find(p=>p.id==='decoder').x);tap('KeyF');tick();
  assert.equal(level().id,'decoder-01');
  focus(m().fragments[0],'MEMORY',false);assert.ok(m().fragments[0].discovered);
  tap('KeyR');assert.ok(!m().fragments[0].discovered);assert.deepEqual(app.data.restoredSectors,prior);
  for(let i=0;i<2;i++){
    let p=m().puzzles[i];
    for(const scan of p.clue.scans)focus(m().fragmentById.get(scan.fragment),'MEMORY',false);
    if(i){fall();reload();p=m().puzzles[i];}
    const choices=m().elements.filter(o=>o.puzzleId===p.id);
    const correct=choices.find(o=>o.value===p.solution[0]);
    assert.equal(choices.length,4);assert.equal(new Set(choices.map(o=>o.value)).size,4);
    focus(correct,'MEMORY');assert.ok(!p.solved);
    const wrong=choices.find(o=>o!==correct);focus(wrong);assert.ok(wrong.errorUntil>m().elapsed);
    assert.ok(m().puzzles.slice(0,i).every(p=>p.solved));focus(correct);
    assert.ok(p.solved&&m().links[i].restored&&m().gates[i].open);
    assert.ok(p.clue.scans.every(s=>m().fragmentById.get(s.fragment).revealed));
  }
  exit();assert.equal(level().id,'decoder-02');assert.ok(!m().conditionMet(level().exitPortal.condition));
  for(const ghost of level().ghosts){
    const aim=center(ghost);walk(ghost.x-68);head(ghost.type);tick(aim);assert.ok(ghost.isSolid);
    jump(ghost.x+44,aim);walk(ghost.x+ghost.width-32,aim);jump(ghost.x+ghost.width+96,aim);
  }
  for(const [i,shield] of m().shields.entries()){
    const pulse=m().pulses[i],aim=center(shield);
    walk(aim.x-100);head(shield.type);
    assert.ok(shield.height<=40&&!level().solids.includes(shield));
    for(let i=0;i<400&&pulse.blockedCycle!==pulse.cycle;i++)tick(aim);
    assert.ok(shield.active&&pulse.blockedCycle===pulse.cycle&&pulse.cycle>=0);
    walk(pulse.path[1].x+64,aim);
  }
  for(let i=0;i<3;i++){
    const f=m().fragments[i],n=m().nodes[i],b=m().bridges[i];
    focus(f,'MEMORY',false);assert.ok(!b.isSolid);focus(n);assert.ok(b.isSolid&&m().links[i].restored);
    walk(b.x+b.width+100);
    if(i===1){fall();reload();assert.ok(m().bridges[0].isSolid&&m().bridges[1].isSolid&&m().pulses.every(h=>h.disabled));}
  }
  exit();assert.equal(level().id,'decoder-03');
  const puzzle=()=>m().puzzles[0],symbol=v=>m().elements.find(o=>o.value===v);
  assert.ok(m().elements.every(o=>o.type==='MATTER'));
  for(const f of m().fragments)focus(f,'MEMORY',false);
  focus(symbol('1'),'MEMORY');assert.equal(puzzle().progress,0);
  focus(symbol('1'),'MATTER',false);assert.equal(m().confirmTarget(),symbol('1'));
  assert.equal(puzzle().progress,0);key('KeyF',true);tick(center(symbol('1')));
  focus(symbol('4'),'MATTER',false);key('KeyF',true,true);tick(center(symbol('4')));key('KeyF',false);
  assert.equal(puzzle().progress,1);
  focus(symbol('1'));assert.equal(puzzle().progress,0);assert.ok(m().fragments.every(f=>f.discovered));
  for(const [i,v] of puzzle().solution.entries()){
    focus(symbol(v));assert.equal(puzzle().progress,i+1);
    if(i===2){reload();assert.equal(puzzle().progress,3);assert.ok(m().fragments.every(f=>f.revealed));}
  }
  assert.ok(puzzle().solved&&m().gates[0].open&&m().links[0].restored);
  focus(m().processors[0]);
  const duringRecovery=save.read();
  for(let i=0;i<420;i++)tick();
  assert.equal(app.state,'HUB');assert.equal(save.read().location,hub.id);
  assert.ok(save.write(duringRecovery));app=session(save.read());app.continueGame();tick();
  for(let i=0;i<140;i++)tick();
  assert.ok(app.sectorBannerRemaining>0);reload();
  for(let i=0;i<276;i++)tick();
  assert.equal(app.state,'HUB');reload();assert.equal(level().id,hub.id);
  assert.equal(app.progress.rawPercent,87.5);assert.equal(app.progress.status('output'),'available');
  assert.ok(registry.sectors.get('output').ready&&!app.progress.infinite);
  assert.deepEqual(save.read().fragments,[...prior,'decoder'].map(id=>id+'-fragment'));
  assert.equal(app.progress.status('decoder'),'restored');
  t.diagnostic('Scripted route, including rollback and reloads: '+Math.round(ticks*C.STEP)+' simulation seconds.');
  input.destroy();delete globalThis.window;
});
