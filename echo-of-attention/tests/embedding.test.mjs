import assert from 'node:assert/strict';
import test from 'node:test';
import {GameEngine} from '../src/core/GameEngine.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {Camera} from '../src/core/Camera.js';
import {registry,newProgress} from '../src/campaign/Registry.js';
import {Progression} from '../src/campaign/Progression.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {Player} from '../src/entities/Player.js';
import {CONFIG as C} from '../src/config.js';
import {hub} from '../src/levels/hub.js';
import {embedding01,embedding02,embedding03} from '../src/levels/embedding.js';

const configs=[embedding01,embedding02,embedding03];
const frame=(held=[],pressed=[])=>({held:new Set(held),pressed:new Set(pressed)});
const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
const prior=()=>({...newProgress(),restoredSectors:['input'],completedTrials:registry.sectors.get('input').trials.slice(),fragments:['input-fragment']});
function session(data=prior(),storage=new Map()){
  const levels=new LevelManager();
  levels.register(hub);
  configs.forEach(l=>registry.attachTrial(l.id,l,levels));
  const save=new SaveManager(registry,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)});
  const engine=Object.create(GameEngine.prototype);
  const input={pointer:{active:false},consume(){return this.next;},clear(){this.next=frame();}};
  Object.assign(engine,{levels,input,camera:new Camera(),attention:new AttentionSystem(),particles:{reset(){},update(){}},
    canvas:{getBoundingClientRect:()=>({width:1280,height:720,left:0,top:0})}});
  const app=Object.create(SceneManager.prototype);
  Object.assign(app,{engine,data,save,settings:{language:'ru'},technical:false,demo:null,hudTime:0,notice:null,
    persist(){assert.ok(save.write(this.data));},notify(){},setScene(scene){this.state=scene;},updateHUD(){}});
  engine.app=app;app.setProgress();
  const tick=(aim=null,held=[],pressed=[])=>{
    engine.renderCameraX=engine.camera.x;
    input.pointer=aim?{x:aim.x-engine.renderCameraX,y:aim.y,active:true}:{active:false};
    input.next=frame(held,pressed);
    engine.update(C.STEP);
  };
  const walk=(x,aim=null)=>{
    for(let n=0;n<1300&&Math.abs(engine.player.x-x)>2;n++)tick(aim,engine.player.x<x?['KeyD']:['KeyA']);
    assert.ok(Math.abs(engine.player.x-x)<=2,'walking to '+x+' from '+engine.player.x);
    tick(aim);assert.ok(engine.player.grounded);
  };
  const focus=(target,confirm=true)=>{
    const pos=center(target);walk(pos.x-16);tick(pos);
    assert.ok(target.focused,target.id+' reachable from floor');
    if(confirm)tick(pos,[],['KeyF']);
  };
  const exit=()=>{
    const p=levels.current.exitPortal;walk(p.x-16);tick(null,[],['KeyF']);
  };
  return {app,engine,save,storage,levels,tick,walk,focus,exit};
}

test('Physical campaign run, isolated errors, saved selections, checkpoints, replay and reward',()=>{
  let s=session();
  s.app.enterHub();
  const portal=hub.portals.find(p=>p.id==='embedding');
  s.walk(portal.x-16);s.tick(null,[],['KeyF']);
  assert.equal(s.levels.current.id,'embedding-01');
  const resume=()=>{
    const saved=s.save.read(),checkpoint=saved.checkpoint;
    s=session(saved,s.storage);s.app.continueGame();
    assert.equal(s.levels.current.checkpointState.activeId,checkpoint);
  };
  const objects=()=>s.levels.current.objects;
  const solved=()=>objects().puzzles.filter(p=>p.solved).length;
  const selected=(id)=>objects().choices.get(id);
  const countLinks=()=>objects().links.filter(l=>l.restored).length;
  assert.deepEqual(s.engine.attention.availableHeads,['MATTER']);
  assert.equal(s.app.progress.rawPercent,12.5);
  // Derive expected answers independently from the rendered glyphs.
  const answers=[[1,4],[0,3],[1,4]];
  for(let i=0;i<3;i++){
    const puzzle=objects().puzzles[i],ref=puzzle.clue.reference;
    const choices=objects().elements.filter(e=>e.puzzleId===puzzle.id);
    assert.deepEqual(choices.flatMap((e,j)=>Object.keys(ref).every(k=>e[k]===ref[k])?[j]:[]),answers[i]);
    for(const e of choices)s.focus(e,false);
    assert.equal(solved(),i);
    const [first,second]=answers[i].map(j=>choices[j].id);
    s.focus(selected(second));assert.equal(countLinks(),i*2+1);
    resume();assert.ok(selected(second).matched);
    s.focus(selected(choices.find((_,j)=>!answers[i].includes(j)).id));
    assert.equal(countLinks(),i*2);assert.equal(solved(),i);
    for(const id of [second,first])s.focus(selected(id));
    assert.equal(solved(),i+1);
  }
  assert.ok(objects().gates[0].open);s.exit();assert.equal(s.levels.current.id,'embedding-02');
  s.exit();assert.equal(s.levels.current.id,'embedding-02','F at locked archive portal');
  for(const f of objects().fragments)s.focus(f,false);
  assert.ok(objects().fragments.every(f=>f.revealed));
  assert.equal(objects().puzzles[0].pending,null);
  const cell=i=>objects().fragments[i];
  s.focus(cell(3));s.focus(cell(1));assert.equal(countLinks(),1);
  s.focus(cell(0));s.focus(cell(2));assert.equal(objects().puzzles[0].pending,null);assert.equal(countLinks(),1);
  s.focus(cell(5));s.focus(cell(5));assert.equal(countLinks(),1);
  resume();
  assert.equal(objects().puzzles[0].pending,cell(5).id);
  assert.ok(objects().fragments.every(f=>f.revealed));s.focus(cell(2));s.focus(cell(4));s.focus(cell(0));
  assert.equal(countLinks(),3);assert.ok(objects().fragments.every(f=>f.matched));s.exit();
  assert.equal(s.levels.current.id,'embedding-03');
  const jump=(from,to)=>{
    const aim=center(to),landingX=Math.min(to.x+to.width-48,to.x+48);
    s.walk(from.x+from.width-44,center(from));
    for(let i=0;i<80;i++){
      s.tick(aim,s.engine.player.x<landingX-2?['KeyD']:[],i===0?['Space']:[]);
      if(s.engine.player.grounded)break;
    }
    assert.equal(s.engine.player.y,to.y-32,to.id);
    assert.ok(s.engine.player.x>=to.x+8&&s.engine.player.x+32<=to.x+to.width-8,to.id);
  };
  for(let i=0;i<3;i++){
    // One physically crossed bank per stage. Unsolved spans cannot materialize.
    const level=s.levels.current,bank=level.permanent[i],[g1,g2]=level.ghosts.slice(i*2,i*2+2);
    s.walk(bank.x+bank.width-44);s.tick(center(g1));assert.ok(g1.effectiveWeight>.5&&!g1.isSolid);
    const puzzle=objects().puzzles[i],choices=objects().elements.filter(e=>e.puzzleId===puzzle.id);
    for(const e of choices)s.focus(e,false);
    assert.equal(solved(),i);
    const answer=puzzle.clue.sequence[i];
    s.focus(choices.find(e=>e.symbol!==answer));assert.equal(solved(),i);
    s.focus(choices.find(e=>e.symbol===answer));assert.equal(solved(),i+1);
    jump(bank,g1);jump(g1,g2);jump(g2,level.permanent[i+1]);
    assert.equal(level.checkpointState.activeIndex,i+1);
    if(i===0)resume();
  }
  let core=objects().processors[0];s.focus(core,false);assert.equal(core.activated,false);
  s.focus(core);assert.equal(core.activated,true);resume();core=objects().processors[0];
  for(let i=0;i<150;i++)s.tick();
  assert.ok(core.recovered);assert.ok(s.app.sectorBannerRemaining>0);
  assert.equal(s.app.progress.rawPercent,25);assert.deepEqual(s.app.data.fragments,['input-fragment','embedding-fragment']);
  resume();assert.ok(s.app.sectorBannerRemaining>0);s.app.frame(5);
  assert.equal(s.save.read().location,hub.id);assert.equal(s.save.read().trialId,null);
  for(const id of ['encoder','context'])assert.equal(s.app.progress.status(id),'locked');
  s.app.data.completedTrials.push('multi-head-02');s.app.data.memoryUnlocked=true;s.app.data.activeHead='MEMORY';
  s.walk(portal.x-16);s.tick(null,[],['KeyF']);assert.equal(s.levels.current.id,'embedding-01');
  assert.equal(solved(),0);assert.equal(s.engine.attention.activeHead,'MEMORY');
  let e=selected('emb-sim-0-1');s.walk(center(e).x-16);s.tick(center(e),[],['KeyF']);
  assert.equal(e.effectiveWeight,0);s.tick(center(e),[],['KeyE','KeyF']);assert.ok(e.matched);resume();
  assert.ok(selected('emb-sim-0-1').matched);assert.equal(solved(),0);
  for(const [i,pair] of answers.entries())for(const j of pair)s.focus(selected('emb-sim-'+i+'-'+j));
  s.exit();assert.equal(countLinks(),0);assert.ok(objects().fragments.every(f=>!f.revealed));
  for(const j of [1,3,5,2,0,4])s.focus(cell(j));
  s.exit();assert.equal(solved(),0);
  for(let i=0;i<3;i++){
    const level=s.levels.current,puzzle=objects().puzzles[i];
    const choice=objects().elements.find(e=>e.puzzleId===puzzle.id&&e.value===puzzle.clue.sequence[i]);
    s.focus(choice);
    const [a,b]=level.ghosts.slice(2*i,2*i+2);
    jump(level.permanent[i],a);jump(a,b);jump(b,level.permanent[i+1]);
  }
  s.focus(objects().processors[0]);for(let i=0;i<150;i++)s.tick();
  s.app.frame(5);
  assert.equal(s.save.read().location,hub.id);
  assert.equal(s.save.read().completedTrials.filter(t=>t.startsWith('embedding')).length,3);
  assert.equal(s.save.read().fragments.length,2);assert.equal(s.app.progress.rawPercent,25);
});

test('Strict F threshold, no hover selection, Memory availability at a fall checkpoint',()=>{
  const data=prior();data.completedTrials.push('multi-head-02');data.memoryUnlocked=true;
  const s=session(data);s.app.enterTrial('embedding-03');
  const level=s.levels.current,choice=level.objects.elements[2],pos=center(choice);
  s.engine.player.respawn({x:pos.x-150-16,y:pos.y-16});s.tick(pos,[],['KeyF']);
  assert.equal(choice.effectiveWeight,.5);assert.equal(level.objects.puzzles[0].solved,false);
  s.engine.player.respawn(level.spawn);s.focus(choice,false);assert.equal(level.objects.puzzles[0].solved,false);
  s.tick(pos,[],['KeyF']);assert.ok(level.objects.puzzles[0].solved);
  s.walk(570);
  for(let i=0;i<90&&s.engine.player.x>560;i++)s.tick(null,['KeyD']);
  assert.equal(s.engine.player.x,level.checkpointState.spawn.x);
  assert.deepEqual(s.engine.attention.availableHeads,['MATTER','MEMORY']);
  assert.ok(level.objects.puzzles[0].solved);
});

test('Context and dependency gates follow unique sector IDs across different orders',()=>{
  for(const order of [['embedding','attention','multi-head'],['attention','multi-head','embedding']]){
    const s=session(),p=new Progression(registry,s.app.data);
    for(const [i,id] of order.entries()){
      assert.equal(p.status('encoder'),'locked');assert.equal(p.status('context'),'locked');
      p.data.completedTrials.push(...registry.sectors.get(id).trials);
      if(id==='embedding')assert.ok(p.finishSector(id));else p.data.restoredSectors.push(id);
      assert.equal(p.rawPercent,(i+2)*12.5);
    }
    assert.equal(p.status('encoder'),'available');assert.equal(p.status('context'),'available');
  }
});

test('02.2 launch and landing margins across all nine vector crossings',()=>{
  const levels=new LevelManager();levels.register(embedding03);const level=levels.load(embedding03.id);
  const attention=new AttentionSystem(),route=[...level.platforms].sort((a,b)=>a.x-b.x);
  for(const p of level.objects.puzzles)p.restore({solved:true});
  for(let j=0;j<route.length-1;j++){
    const from=route[j],to=route[j+1];
    for(const [dx,dy] of [[0,0],[20,0],[-20,0],[0,20],[0,-20]]){
      const target={x:center(to).x+dx,y:center(to).y+dy};
      for(let inset=40;inset<=64;inset+=4){
        const player=new Player({x:from.x+from.width-inset,y:from.y-32});player.grounded=true;
        attention.update(C.STEP,player,target,level.attentionTargets);level.objects.update(C.STEP,player,frame());
        assert.ok(to.isSolid,to.id+' available before takeoff');
        for(let k=0;k<80;k++){
          const input=frame(player.x<to.x+44?['KeyD']:[],k===0?['Space']:[]);
          attention.update(C.STEP,player,target,level.attentionTargets);level.objects.update(C.STEP,player,input);
          player.updatePhysics(C.STEP,input,level.solids);if(player.grounded)break;
        }
        assert.equal(player.y,to.y-32,to.id);assert.ok(player.grounded&&player.x>=to.x+8&&player.x+32<=to.x+to.width-8);
      }
    }
  }
});
