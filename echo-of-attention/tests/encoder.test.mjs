import assert from 'node:assert/strict';
import test from 'node:test';
import {encoderTrials} from '../src/levels/encoder.js';
import {hub} from '../src/levels/hub.js';
import {registry,newProgress} from '../src/campaign/Registry.js';
import {Progression} from '../src/campaign/Progression.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {InputManager} from '../src/core/InputManager.js';
import {Camera} from '../src/core/Camera.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {LoadPuzzle} from '../src/systems/EncoderPuzzles.js';
import {CONFIG as C} from '../src/config.js';

const levels=new LevelManager();
levels.register(hub);
for(const config of encoderTrials)registry.attachTrial(config.id,config,levels);
const prior=['input','embedding','attention','multi-head'];
function progress(ids=prior){
  return {...newProgress(),restoredSectors:[...ids],completedTrials:ids.flatMap(id=>registry.sectors.get(id).trials),
    memoryUnlocked:true,fragments:ids.map(id=>id+'-fragment')};
}
const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
function paths(p,v=p.start){
  if(v===p.end)return [[v]];
  return p.edges.filter(e=>e.from===v).flatMap(e=>paths(p,e.to).map(path=>[v,...path]));
}

test('Every socket is within comfortable grounded range. Routes and geometric completions are unique.',()=>{
  const attention=new AttentionSystem();
  for(const config of encoderTrials){
    const l=levels.load(config.id);
    assert.ok(l.permanent.every((p,i)=>p.y===620&&p.x===(i?l.permanent[i-1].x+l.permanent[i-1].width:0)));
    assert.equal(l.permanent.at(-1).x+l.permanent.at(-1).width,l.width);
    for(const o of l.objects.targets){
      const c=center(o);
      for(const offset of [-48,0,48]){
        attention.activeHead=o.type;
        attention.update(C.STEP,{x:c.x+offset-16,y:588,width:32,height:32},c,[o]);
        assert.ok(o.effectiveWeight>.68,o.id);
      }
    }
    for(const p of l.objects.puzzles){
      if(p.kind==='route')assert.equal(paths(p).length,1);
      if(p.kind==='pattern'){
        const {cells,unit,gap}=p.clue;
        const choices=l.objects.elements.filter(e=>e.puzzleId===p.id);
        assert.equal(new Set(choices.map(e=>e.value)).size,4);
        const matches=choices.filter(e=>cells.every((v,i)=>(i===gap?e.value:v)===unit[i%unit.length]));
        assert.deepEqual(matches.map(e=>e.value),p.solution);
      }
    }
  }
});

test('All integer 10-point load distributions preserve mass, bounds and solved state for every source/recipient pair',()=>{
  for(let a=0;a<=100;a+=10)for(let b=0;b<=100-a;b+=10){
    const loads=[a,b,100-a-b];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const p=new LoadPuzzle({id:'cpu',kind:'load'});p.restore({...loads});
      const stable=p.solved,first=p.select(i);
      if(stable||loads[i]===0){assert.ok(!first.accepted);assert.deepEqual(p.loads,loads);continue;}
      p.select(j);
      const expected=[...loads];
      if(i!==j){expected[i]-=10;expected[j]+=10;assert.equal(p.source,null);}
      assert.deepEqual(p.loads,expected);
      assert.equal(p.loads.reduce((sum,n)=>sum+n),100);
      assert.ok(p.loads.every(n=>n>=0&&n<=100));
    }
  }
});

test('Hub to ENCODER to hub through actual key events, physics, checkpoints and SaveManager',t=>{
  globalThis.window=new EventTarget();
  const backing=new Map();
  const save=new SaveManager(registry,{setItem:(k,v)=>backing.set(k,v),getItem:k=>backing.get(k)});
  const canvas=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})});
  const input=new InputManager(canvas);
  const engine=Object.assign(Object.create(GameEngine.prototype),{levels,canvas,input,camera:new Camera(),
    particles:{reset(){},update(){}},attention:new AttentionSystem()});
  function newSession(data){
    const app=Object.assign(Object.create(SceneManager.prototype),{engine,data,save,settings:{language:'ru'},
      hudTime:0,updateHUD(){},setScene(value){this.state=value;},notify(){},
      persist(){assert.equal(save.write(this.data),true);}});
    app.setProgress();engine.app=app;return app;
  }
  let app=newSession(progress()),ticks=0;
  const current=()=>levels.current.objects;
  const key=(code,down=true,repeat=false)=>window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,repeat}));
  function tick(aim){
    engine.renderCameraX=engine.camera.x;
    input.pointer=aim?{active:true,x:aim.x-engine.renderCameraX,y:aim.y}:{active:false};
    app.controls();engine.update(C.STEP);app.frame(C.STEP);ticks++;
  }
  function press(code,aim){key(code);tick(aim);key(code,false);}
  function walk(x){
    const dir=x>engine.player.x+16?'KeyD':'KeyA';key(dir);
    for(let i=0;i<2400&&Math.abs(x-engine.player.x-16)>2;i++)tick();
    key(dir,false);tick();assert.ok(Math.abs(x-engine.player.x-16)<=2,'reach '+x);
    assert.ok(engine.player.grounded);
  }
  function head(type){if(engine.attention.activeHead!==type)press('KeyE');}
  function aim(o,confirm=true,type=o.type){const c=center(o);walk(c.x);head(type);tick(c);if(confirm)press('KeyF',c);}
  function resume(){app=newSession(save.read());app.continueGame();tick();}
  function portal(x){walk(x);press('KeyF');}
  function die(){engine.player.y=1000;tick();assert.equal(engine.player.y,levels.current.checkpointState.spawn.y);}
  const choice=(id,v)=>current().elements.find(e=>e.puzzleId===id&&e.value===v);
  app.enterHub();
  assert.ok(!app.enterTrial('encoder-02'));
  portal(hub.portals.find(p=>p.id==='encoder').x);
  assert.equal(levels.current.id,'encoder-01');
  let a=current().puzzles[0];
  aim(choice(a.id,a.end));aim(choice(a.id,a.start),false);
  assert.deepEqual(a.route,[]);
  aim(choice(a.id,a.start),true,'MEMORY');assert.deepEqual(a.route,[]);
  for(const v of ['0','4','6','3'])aim(choice(a.id,v));
  assert.deepEqual(a.route,[]);assert.ok(!current().gates[0].open);
  for(let n=0;n<2;n++){
    let p=current().puzzles[n];const [path]=paths(p);
    for(const [j,v] of path.entries()){
      const edge=p.edges.find(e=>e.from===path[j-1]&&e.to===v);
      if(edge?.trace){
        const trace=current().fragmentById.get(edge.trace);
        if(!trace.discovered){aim(choice(p.id,v));assert.deepEqual(p.route,path.slice(0,j));}
        aim(trace,false,'MEMORY');assert.ok(p.visible(edge,current().fragmentById));
        resume();p=current().puzzles[n];assert.ok(p.visible(edge,current().fragmentById));
      }
      aim(choice(p.id,v));assert.deepEqual(p.route,path.slice(0,j+1));
    }
    die();assert.ok(p.solved);
  }
  assert.ok(current().gates[0].open);portal(levels.current.exitPortal.x);
  assert.equal(levels.current.id,'encoder-02');
  let cpu=current().puzzles[0];const unit=i=>current().elements[i];
  aim(unit(0),false);assert.equal(cpu.source,null);
  aim(unit(0));aim(unit(1));press('KeyR');
  cpu=current().puzzles[0];assert.deepEqual(cpu.loads,[80,10,10]);
  assert.deepEqual(app.data.restoredSectors,prior);assert.ok(app.data.completedTrials.includes('encoder-01'));
  for(const [i,j] of [1,2,1,2].entries()){
    aim(unit(0));assert.equal(cpu.source,0);
    if(i===0){
      aim(unit(0));assert.deepEqual(cpu.loads,[80,10,10]);
      resume();cpu=current().puzzles[0];assert.equal(cpu.source,0);
    }
    aim(unit(j),false);const target=center(unit(j));
    key('KeyF');tick(target);
    for(let n=0;n<4;n++){key('KeyF',true,true);tick(target);}
    key('KeyF',false);assert.equal(cpu.source,null);
    resume();cpu=current().puzzles[0];assert.equal(cpu.loads[0],70-i*10);
  }
  assert.deepEqual(cpu.loads,[40,30,30]);assert.ok(cpu.solved);
  aim(unit(0));assert.deepEqual(cpu.loads,[40,30,30]);portal(levels.current.exitPortal.x);
  assert.equal(levels.current.id,'encoder-03');
  for(let i=0;i<3;i++){
    let p=current().puzzles[i];
    const hint=current().fragmentById.get(p.clue.hint);
    aim(hint,false);assert.ok(hint.discovered);
    const wrong=current().elements.find(e=>e.puzzleId===p.id&&e.value!==p.solution[0]);
    aim(wrong);assert.ok(wrong.errorUntil>current().elapsed&&!current().gates[i].open);
    const right=choice(p.id,p.solution[0]);aim(right,true,'MEMORY');assert.ok(!p.solved);
    aim(right);assert.ok(p.solved&&current().gates[i].open);
    die();resume();p=current().puzzles[i];
    assert.ok(current().puzzles.slice(0,i+1).every(p=>p.solved));assert.ok(current().gates[i].open);
  }
  aim(current().processors[0]);resume();
  for(let i=0;i<125;i++)tick();
  assert.ok(app.sectorBannerRemaining>0);resume();
  for(let i=0;i<280;i++)tick();
  const saved=save.read();
  assert.equal(app.state,'HUB');assert.equal(saved.location,hub.id);
  assert.equal(app.progress.rawPercent,62.5);assert.equal(app.progress.status('context'),'available');
  assert.equal(app.progress.status('decoder'),'locked');
  assert.equal(saved.fragments.filter(id=>id==='encoder-fragment').length,1);
  assert.equal(app.progress.finishSector('encoder'),false);
  input.destroy();delete globalThis.window;
  t.diagnostic('Scripted traversal with mistakes, deaths, restart and reloads: '+Math.round(ticks*C.STEP)+' game seconds');
});

test('Decoder dependency in both possible restoration orders',()=>{
  const save=new SaveManager(registry,null);
  for(const order of [['context','encoder'],['encoder','context']]){
    for(const [i,ids] of [[...prior],[...prior,order[0]],[...prior,...order]].entries()){
      const data=progress(ids),p=new Progression(registry,data);assert.ok(save.validate(data));
      assert.equal(p.status('decoder'),i===2?'available':'locked');
      assert.equal(p.rawPercent,50+i*12.5);
    }
  }
});
