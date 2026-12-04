import assert from 'node:assert/strict';
import test from 'node:test';
import {CONFIG as C} from '../src/config.js';
import {registry,newProgress} from '../src/campaign/Registry.js';
import {Progression} from '../src/campaign/Progression.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {Camera} from '../src/core/Camera.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {Player} from '../src/entities/Player.js';
import {multiHeadTrials} from '../src/levels/multiHead.js';
import {attentionTrials} from '../src/levels/attention.js';
import {embedding01,embedding02,embedding03} from '../src/levels/embedding.js';
import {input01,input02,input03} from '../src/levels/input.js';
import {hub} from '../src/levels/hub.js';

const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
const frame=(dir=0,keys=[])=>({held:new Set(dir?[dir>0?'KeyD':'KeyA']:[]),pressed:new Set(keys)});
const levels=new LevelManager();
levels.register(hub);
for(const c of [input01,input02,input03,embedding01,embedding02,embedding03,...attentionTrials,...multiHeadTrials]){
  registry.attachTrial(c.id,c,levels);
}
function prior(ids){
  const d=newProgress();d.restoredSectors=[...ids];d.completedTrials=ids.flatMap(id=>registry.sectors.get(id).trials);
  d.fragments=ids.map(id=>id+'-fragment');return d;
}
function session(data,storage=new Map(),clock={ticks:0}){
  const input={pointer:{},clear(){this.next=frame();},consume(){return this.next;}};
  const engine=Object.assign(Object.create(GameEngine.prototype),{levels,input,camera:new Camera(),
    canvas:{getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})},attention:new AttentionSystem()});
  engine.particles={reset(){},update(){}};
  const save=new SaveManager(registry,{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)});
  const app=Object.assign(Object.create(SceneManager.prototype),{engine,data,save,settings:{language:'ru'},
    technical:false,demo:null,hudTime:0,notify(){},updateHUD(){},setScene(v){this.state=v;},
    persist(){assert.equal(this.save.write(this.data),true,'valid save on every change');}});
  app.setProgress();engine.app=app;
  function tick(aim=null,dir=0,keys=[]){
    clock.ticks++;engine.renderCameraX=engine.camera.x;
    input.pointer=aim?{active:true,x:aim.x-engine.renderCameraX,y:aim.y}:{active:false};
    input.next=frame(dir,keys);engine.update(C.STEP);app.frame(C.STEP);
  }
  function walk(x,aim){
    for(let i=0;i<1200&&Math.abs(engine.player.x-x)>2;i++)tick(aim,Math.sign(x-engine.player.x));
    assert.ok(Math.abs(engine.player.x-x)<=2,'walk to '+x+' from '+engine.player.x);
    tick(aim);assert.ok(engine.player.grounded);
  }
  function head(type){
    if(engine.attention.activeHead!==type){
      assert.ok(engine.player.grounded,'switch on a landing');tick(null,0,['KeyE']);
      assert.equal(engine.attention.activeHead,type);
    }
  }
  function jump(to,dir,aim){
    const dest=dir>0?to.x+16:to.x+to.width-48;
    for(let i=0;i<70;i++){
      tick(aim,Math.abs(engine.player.x-dest)>2?dir:0,i?[]:['Space']);
      if(engine.player.grounded)break;
    }
    assert.ok(engine.player.grounded&&engine.player.y===to.y-32&&Math.abs(engine.player.x-dest)<=2,'land on '+to.id);
  }
  function travel(dest){
    const dir=Math.sign(dest-engine.player.x),l=levels.current;
    const crossings=l.ghosts.filter(g=>(g.x-engine.player.x)*dir>0&&(dest-g.x)*dir>0).sort((a,b)=>dir*(a.x-b.x));
    for(const g of crossings){
      const bank=dir>0?l.permanent.find(p=>p.x===g.x+g.width+50):l.permanent.find(p=>p.x+p.width===g.x-50);
      walk(dir>0?g.x-50-40:g.x+g.width+50+8);head(g.type);tick(center(g));assert.ok(g.isSolid);
      jump(g,dir,center(g));walk(dir>0?g.x+g.width-40:g.x+8,center(g));jump(bank,dir,center(g));
    }
    walk(dest);
  }
  function aimAt(o,confirm=false){travel(center(o).x-16);head(o.type);tick(center(o),0,confirm?['KeyF']:[]);}
  function portal(x){travel(x-16);tick(null,0,['KeyF']);}
  return {app,engine,save,storage,clock,walk,head,tick,travel,aimAt,portal};
}
function resume(s){
  const fresh=session(s.save.read(),s.storage,s.clock);
  fresh.app.continueGame();fresh.tick();return fresh;
}

test('Sector from the hub using fixed-step movement, checkpoints, both heads, portals and the restoration timer',t=>{
  let s=session(prior(['input','embedding','attention']));
  s.app.enterHub();
  assert.equal(s.app.enterTrial('multi-head-02'),false);
  s.portal(hub.portals.find(p=>p.id==='multi-head').x);
  assert.equal(levels.current.id,'multi-head-01');
  const objects=()=>levels.current.objects;
  let m=objects(),core=m.processors[0];
  assert.deepEqual(s.engine.attention.availableHeads,['MATTER']);
  s.aimAt(core,true);assert.ok(!core.activated);
  s.aimAt(m.nodes[0]);s.aimAt(m.nodes[1]);
  s.walk(572);s.tick({x:588,y:524});assert.ok(m.nodes.slice(0,4).every(n=>n.activated));
  for(let i=0;i<75;i++)s.tick();
  assert.ok(core.recovered&&Number.isFinite(levels.current.memoryWaveStart));
  assert.ok(s.save.read().memoryUnlocked&&!s.save.read().completedTrials.includes('multi-head-01'));
  s.head('MEMORY');s=resume(s);m=objects();
  assert.equal(s.engine.attention.activeHead,'MEMORY');
  assert.ok(m.processors[0].recovered);
  for(const n of m.nodes.slice(4))s.aimAt(n);
  s.portal(levels.current.exitPortal.x);
  assert.equal(levels.current.id,'multi-head-02');
  // Walk into the first gap without focusing and respawn with both lenses.
  s.walk(levels.current.permanent[0].width-40);s.head('MEMORY');
  while(s.engine.player.x<levels.current.permanent[0].width+32)s.tick(null,1);
  for(let i=0;i<60;i++)s.tick();
  assert.equal(s.engine.player.x,levels.current.checkpointState.spawn.x);
  assert.equal(s.engine.attention.activeHead,'MEMORY');
  for(let i=0;i<levels.current.objects.puzzles.length;i++){
    let puzzle=objects().puzzles[i];
    const cells=()=>objects().fragments.filter(f=>f.puzzleId===puzzle.id);
    const gate=()=>objects().gates[i];
    assert.ok(gate().blocker.isSolid);
    // Inspect each bank, then return across the same spans to join matching symbols.
    for(const f of cells().sort((a,b)=>a.x-b.x))s.aimAt(f);
    assert.ok(cells().every(f=>f.discovered));
    const [first]=cells(),wrong=cells().find(f=>f.type!==first.type&&f.symbol!==first.symbol);
    s.aimAt(first,true);s.aimAt(wrong,true);
    assert.equal(puzzle.progress,0);assert.equal(puzzle.pending,null);
    for(const symbol of puzzle.solution){
      const pair=cells().filter(f=>f.symbol===symbol);
      s.aimAt(pair[0],true);
      if(i===1&&symbol===puzzle.solution[1]){
        s=resume(s);puzzle=objects().puzzles[i];assert.equal(puzzle.pending,pair[0].id);assert.equal(puzzle.progress,1);
      }
      s.aimAt(pair[1],true);
    }
    assert.ok(puzzle.solved&&gate().open);
  }
  s.portal(levels.current.exitPortal.x);assert.equal(levels.current.id,'multi-head-03');
  m=objects();assert.equal(m.nodes.length,6);assert.ok(m.gates[0].blocker.isSolid);
  const nodeIds=[2,4,0,5,1,3].map(i=>m.nodes[i].id);
  for(const f of m.fragments){
    s.travel(center(f).x-16);s.head('MATTER');s.tick(center(f));assert.ok(!f.revealed);
    s.head('MEMORY');s.tick(center(f));assert.ok(f.revealed);
  }
  for(const [i,id] of nodeIds.entries()){
    m=objects();const n=m.nodeById.get(id);s.travel(center(n).x-16);
    s.head(n.type==='MATTER'?'MEMORY':'MATTER');s.tick(center(n));assert.equal(n.effectiveWeight,0);assert.ok(!n.activated);
    s.head(n.type);s.tick(center(n));assert.ok(n.effectiveWeight>.5&&n.activated);
    s.tick();assert.ok(n.activated);
    assert.equal(m.gates[0].open,i===5);
    if(i===3){s=resume(s);assert.ok(objects().nodeById.get(id).activated);}
  }
  core=objects().processors[0];s.aimAt(core,true);assert.ok(core.activated);
  s=resume(s);for(let i=0;i<120;i++)s.tick();
  assert.ok(s.app.sectorBannerRemaining>0);
  s=resume(s);assert.ok(s.app.sectorBannerRemaining>0);
  for(let i=0;i<260;i++)s.tick();
  t.diagnostic('Scripted traversal including reloads and matching attempts: '+Math.round(s.clock.ticks*C.STEP)+' game seconds');
  assert.equal(s.app.state,'HUB');assert.equal(s.save.read().location,hub.id);
  assert.equal(s.save.read().trialId,null);assert.equal(s.app.progress.rawPercent,50);
  assert.ok(['encoder','context'].every(id=>s.app.progress.status(id)==='available'));
  assert.equal(s.save.read().fragments.filter(f=>f==='multi-head-fragment').length,1);
  s.head('MEMORY');s=resume(s);assert.equal(s.engine.attention.activeHead,'MEMORY');
  s.portal(hub.portals.find(p=>p.id==='multi-head').x);
  assert.equal(levels.current.id,'multi-head-01');
  assert.ok(s.app.replay&&s.app.data.memoryUnlocked);
  s.app.action('restart');assert.deepEqual(s.engine.attention.availableHeads,['MATTER','MEMORY']);
  assert.equal(s.app.data.fragments.length,4);
});

test('All dual-layer spans work in both directions from a 24 px takeoff window with cursor offsets',()=>{
  const aimSystem=new AttentionSystem();
  for(const level of multiHeadTrials.slice(0,2)){
    const l=levels.load(level.id);
    for(const g of l.ghosts){
      const left=l.permanent.find(p=>p.x+p.width===g.x-50),right=l.permanent.find(p=>p.x===g.x+g.width+50);
      assert.ok(left&&right);
      assert.ok(right.x-left.x-left.width>(40+5)*4+32,'gap exceeds coyote jump and Token width');
      for(const [from,to,dir] of [[left,g,1],[g,right,1],[right,g,-1],[g,left,-1]]){
        for(let inset=28;inset<=52;inset+=4)for(const [dx,dy] of [[0,0],[16,0],[-16,0],[0,16],[0,-16]]){
          const x=dir>0?from.x+from.width-inset:from.x+inset-32;
          const p=new Player({x,y:from.y-32});p.grounded=true;
          const aim={x:center(g).x+dx,y:center(g).y+dy};aimSystem.reset([g.type]);
          aimSystem.update(C.STEP,p,aim,l.attentionTargets);assert.ok(g.isSolid,'grounded focus '+g.id);
          const target=dir>0?to.x+20:to.x+to.width-52;
          for(let t=0;t<70;t++){
            aimSystem.update(C.STEP,p,aim,l.attentionTargets);
            p.updatePhysics(C.STEP,frame((target-p.x)*dir>0?dir:0,t?[]:['Space']),l.solids);
            if(p.grounded)break;
          }
          assert.ok(p.grounded&&p.y===to.y-32&&p.x>=to.x+8&&p.x+32<=to.x+to.width-8,to.id);
        }
      }
    }
  }
});

test('Every valid ordering of the three independent sectors unlocks both successors only at 50%',()=>{
  const ids=['embedding','attention','multi-head'];
  for(const a of ids)for(const b of ids.filter(id=>id!==a)){
    const d=prior(['input']),p=new Progression(registry,d);
    for(const [i,id] of [a,b,ids.find(id=>id!==a&&id!==b)].entries()){
      if(id==='multi-head')d.memoryUnlocked=true;
      for(const trial of registry.sectors.get(id).trials)assert.ok(p.completeTrial(trial));
      assert.ok(p.finishSector(id));assert.equal(p.finishSector(id),false);
      assert.equal(p.rawPercent,(i+2)*12.5);
      for(const s of ['encoder','context'])assert.equal(p.status(s),i===2?'available':'locked');
    }
  }
});

test('A stationary screen cursor supports left and right jumps as the camera follows',()=>{
  for(const config of multiHeadTrials.slice(0,2)){
    const l=levels.load(config.id),attention=new AttentionSystem();
    for(const g of l.ghosts)for(const dir of [-1,1]){
      const p=new Player({x:dir===1?g.x-90:g.x+g.width+58,y:588}),camera=new Camera();
      p.grounded=true;camera.snap(p,l);
      const cursor={x:center(g).x-camera.x,y:center(g).y};
      const destination=dir>0?g.x+12:g.x+g.width-44;
      attention.reset([g.type]);
      for(let i=0;i<70;i++){
        attention.update(C.STEP,p,{x:cursor.x+camera.x,y:cursor.y},l.attentionTargets);
        if(!i)assert.ok(g.isSolid);
        p.updatePhysics(C.STEP,frame((destination-p.x)*dir>0?dir:0,i?[]:['Space']),l.solids);
        camera.update(C.STEP,p,l);if(p.grounded)break;
      }
      assert.ok(p.grounded&&p.y===g.y-32&&p.x>=g.x+8&&p.x+32<=g.x+g.width-8);
    }
  }
});
