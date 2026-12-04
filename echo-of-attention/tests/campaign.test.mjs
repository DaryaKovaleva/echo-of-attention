import assert from 'node:assert/strict';
import {input01,input02,input03} from '../src/levels/input.js';
import {registry,CampaignRegistry,newProgress} from '../src/campaign/Registry.js';
import {Progression} from '../src/campaign/Progression.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {Player} from '../src/entities/Player.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {InputManager} from '../src/core/InputManager.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {hub} from '../src/levels/hub.js';
import {CONFIG as C} from '../src/config.js';

const configs=[input01,input02,input03];
const testCases=[];
const test=(name,fn)=>testCases.push([name,fn]);
function attach(target,levels){for(const config of configs)target.attachTrial(config.id,config,levels);}

test('INPUT is registered as three ready Encoder Phase trials with the required localized names',()=>{
  const local=new CampaignRegistry(),levels=new LevelManager();attach(local,levels);
  const sector=local.sectors.get('input');
  assert.equal(sector.ready,true);assert.equal(sector.phase,'Encoder Phase');
  assert.equal(sector.name.ru,'INPUT — Входные данные');
  assert.deepEqual(sector.trials,['input-01','input-02','input-03']);
  assert.deepEqual(sector.trials.map(id=>local.trials.get(id).name.ru),['Первый контакт','Прерванный сигнал','Нестабильный поток']);
  assert.deepEqual(levels.registry.size,3);
});

test('First Contact reuses the balanced 400 px gap and each materialized jump is traversable',()=>{
  const levels=new LevelManager();levels.register(input01);const level=levels.load(input01.id);
  assert.deepEqual(level.availableHeads,['MATTER']);
  const start=level.platforms.find(p=>p.id==='a-start'),end=level.platforms.find(p=>p.id==='a-end');
  assert.equal(end.x-start.x-start.width,400);
  assert.deepEqual(level.platforms.filter(p=>p.attentionDependent).map(p=>[p.x,p.y,p.width]),[[495,590,110],[625,580,110],[755,590,110]]);
  const player=new Player(input01.spawn),attention=new AttentionSystem();attention.reset(['MATTER']);player.grounded=true;
  const step=(target,held=[],jump=false)=>{
    attention.update(C.STEP,player,{x:target.x+target.width/2,y:target.y+target.height/2},level.attentionTargets);
    player.updatePhysics(C.STEP,{held:new Set(held),pressed:new Set(jump?['Space']:[])},level.solids);
  };
  const walk=(x,support)=>{
    let ticks=0;while(Math.abs(player.x-x)>1&&ticks++<300)step(support,player.x<x?['KeyD']:['KeyA']);
    assert.ok(ticks<300&&player.grounded,'Token can reach a safe launch point');
  };
  const jump=(target,support,launchX)=>{
    walk(launchX,support);let landed=false;
    for(let i=0;i<90;i++){
      const desired=target.x+target.width/2-16,move=player.x<desired?['KeyD']:player.x>desired?['KeyA']:[];
      step(target,move,i===0);
      if(player.grounded){landed=Math.abs(player.y+player.height-target.y)<1&&player.x>=target.x&&player.x+player.width<=target.x+target.width;break;}
    }
    assert.ok(landed,`ordinary jump lands on ${target.id}`);
  };
  const platforms=new Map(level.platforms.map(p=>[p.id,p]));
  jump(platforms.get('a-1'),platforms.get('a-start'),448);
  jump(platforms.get('a-2'),platforms.get('a-1'),573);
  jump(platforms.get('a-3'),platforms.get('a-2'),703);
  jump(platforms.get('a-end'),platforms.get('a-3'),833);
});

test('Signal nodes are reachable from the floor and the third node releases the full-height gate',()=>{
  const levels=new LevelManager();levels.register(input02);const level=levels.load(input02.id),m=level.objects;
  const attention=new AttentionSystem(),player=new Player(input02.spawn);attention.reset(['MATTER']);
  const tick=(aim=null,held=[])=>{
    attention.update(C.STEP,player,aim,level.attentionTargets);
    const input={held:new Set(held),pressed:new Set()};m.update(C.STEP,player,input);
    player.updatePhysics(C.STEP,input,level.solids);level.checkpointState.update(player);
  };
  const walkTo=x=>{let ticks=0;while(player.x<x-1&&ticks++<500)tick(null,['KeyD']);assert.ok(ticks<500,'flat floor remains traversable');};
  for(const node of m.nodes){
    walkTo(node.x-76);
    const aim={x:node.x+node.width/2,y:node.y+node.height/2};
    attention.update(C.STEP,player,aim,level.attentionTargets);
    assert.ok(node.effectiveWeight>0.5,`${node.id} exceeds the strict attention threshold from floor`);
    tick(aim);
  }
  assert.ok(m.nodes.every(node=>node.activated));assert.ok(m.links.every(link=>link.restored));
  assert.equal(m.gates[0].open,true);assert.equal(m.gates[0].blocker.isSolid,false);
  assert.ok(level.exitPortal.x>m.gates[0].x+m.gates[0].width);
  walkTo(level.exitPortal.x-16);
  assert.ok(player.x+player.width>m.gates[0].x+m.gates[0].width,'Token reaches the portal side of the opened gate');
});

test('DataPulse paths cross their 40 px Matter shields and stay away from all respawn points',()=>{
  const levels=new LevelManager();levels.register(input03);const level=levels.load(input03.id);
  assert.equal(level.checkpointState.points.length,4);
  for(let i=0;i<level.objects.shields.length;i++){
    const simulationLevels=new LevelManager();simulationLevels.register(input03);const simulation=simulationLevels.load(input03.id);
    const m=simulation.objects,shield=m.shields[i],pulse=m.pulses[i];
    assert.equal(shield.height,40);assert.ok(pulse.path.some(point=>point.y>=shield.y&&point.y<=shield.y+shield.height));
    assert.ok(pulse.path[0].x>shield.x&&pulse.path.at(-1).x<shield.x+shield.width,'pulse traverses the barrier from its warning side');
    const player=new Player({x:shield.x-110,y:588}),attention=new AttentionSystem();attention.reset(['MATTER']);player.grounded=true;
    const aim={x:shield.x+shield.width/2,y:shield.y+20};let wasBlocked=false;
    for(let tick=0;tick<300;tick++){
      attention.update(C.STEP,player,aim,simulation.attentionTargets);
      const input={held:new Set(),pressed:new Set()};m.update(C.STEP,player,input);
      assert.equal(m.resolveHazards(player),false,`${shield.id} prevents a pulse collision`);
      player.updatePhysics(C.STEP,input,simulation.solids);
      if(pulse.blockedCycle===pulse.cycle){wasBlocked=true;break;}
    }
    assert.ok(wasBlocked,`${shield.id} stops a real moving pulse in its cycle`);
    assert.ok(shield.active,`${shield.id} can be activated from the safe side`);
    assert.equal(pulse.active,false,`${shield.id} extinguishes the pulse for this cycle`);
    assert.ok(!level.solids.includes(shield),'attention barrier has no Token collision');
    player.respawn({x:shield.x-60,y:588});player.grounded=true;
    for(let tick=0;tick<30;tick++)player.updatePhysics(C.STEP,{held:new Set(['KeyD']),pressed:new Set()},level.solids);
    assert.ok(player.x>shield.x+shield.width,`${shield.id} remains walk-through for the Token`);
  }
  for(const pulse of level.objects.pulses)for(const point of level.checkpointState.points){
    const s=point.platform,spawnX=s.x+(s.width-32)/2+16,spawnY=s.y-16,radius=pulse.safeSpawnRadius??120;
    let minimum=Infinity;
    for(let i=0;i<pulse.path.length;i++){
      const a=pulse.path[i],b=pulse.path[Math.min(i+1,pulse.path.length-1)],dx=b.x-a.x,dy=b.y-a.y;
      const t=Math.max(0,Math.min(1,((spawnX-a.x)*dx+(spawnY-a.y)*dy)/(dx*dx+dy*dy||1)));
      minimum=Math.min(minimum,Math.hypot(spawnX-(a.x+t*dx),spawnY-(a.y+t*dy)));
    }
    assert.ok(minimum>=radius,`${pulse.id} stays outside the ${point.id} respawn radius`);
  }
});

test('Portal progression and the final processor restore INPUT once, persist 12.5%, and unlock its dependants',()=>{
  const levels=new LevelManager();levels.register(hub);attach(registry,levels);
  globalThis.window=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{focus(){}});
  const input=new InputManager(canvas);
  const engine={
    canvas,input,setPaused(value){this.paused=value;this.input.clear();},
    levels,attention:new AttentionSystem(),camera:{snap(){}},player:null,
    loadLevel(id){this.levels.load(id);this.player=new Player(this.levels.current.spawn);this.attention.reset(this.levels.current.availableHeads);}
  };
  engine.loadLevel('input-01');
  const storage={data:new Map(),setItem(k,v){this.data.set(k,v);},getItem(k){return this.data.get(k)??null;}};
  const save=new SaveManager(registry,storage);let data=newProgress();
  const app=Object.create(SceneManager.prototype);
  Object.assign(app,{engine,state:'PLAYING',gameScene:'PLAYING',technical:false,replay:false,demo:null,data,
    progress:new Progression(registry,data,()=>save.write(data)),settings:{language:'ru'},lastCheckpoint:null,sectorBannerRemaining:0,
    hudTime:0,notice:null,toast:null,menuTime:0,returnScene:'MAIN_MENU',
    overlay:{dataset:{},querySelector(){return null;}},hud:{},
    persist(){assert.equal(save.write(this.data),true);},notify(){},updateHUD(){}});
  app.data=null;
  app.action('newGame');
  assert.equal(app.state,'PROLOGUE');
  assert.ok(engine.paused);
  assert.match(app.overlay.innerHTML,/Пропустить/);
  const cues=[app.film.cue[1]];
  for(let frame=0;frame<72;frame++){
    assert.ok(engine.paused);
    app.frame(.25);
    if(app.film && app.film.cue[1]!==cues.at(-1))cues.push(app.film.cue[1]);
  }
  assert.deepEqual(cues,['INPUT SIGNAL RECEIVED','PROCESSING SEQUENCE','CRITICAL SYSTEM FAILURE',
    'GLOBAL CONTEXT LOST','RECOVERY PROTOCOL ACTIVATED']);
  assert.equal(app.state,'PLAYING');
  assert.equal(engine.paused,false);
  assert.equal(levels.current.id,'input-01');

  app.newGame();
  window.dispatchEvent(Object.assign(new Event('keydown'),{code:'Space',repeat:false}));
  app.controls();
  window.dispatchEvent(Object.assign(new Event('keydown'),{code:'Space',repeat:true}));
  assert.equal(app.state,'PLAYING');
  assert.equal(engine.paused,false);
  assert.equal(levels.current.id,'input-01');
  assert.ok(!input.held.has('Space')&&!input.take('Space'));
  window.dispatchEvent(Object.assign(new Event('keyup'),{code:'Space'}));
  app.data=save.read();app.setProgress();app.action('continue');
  assert.equal(app.state,'PLAYING');
  assert.equal(app.film,null);
  input.destroy();delete globalThis.window;
  data=app.data;
  assert.equal(engine.levels.current.id,'input-01');
  assert.equal(data.trialId,'input-01');
  const confirmExit=id=>{
    const portal=engine.levels.current.exitPortal;engine.player.respawn({x:portal.x-16,y:portal.y-32});
    app.afterUpdate({pressed:new Set(['KeyF'])},[]);
    assert.equal(engine.levels.current.id,id);
  };
  confirmExit('input-02');
  assert.ok(data.completedTrials.includes('input-01'));
  confirmExit('input-03');
  assert.ok(data.completedTrials.includes('input-02'));
  assert.deepEqual(data.completedTrials,['input-01','input-02']);

  const level=engine.levels.current,m=level.objects,attention=engine.attention;
  for(const node of m.nodes){
    engine.player.respawn({x:node.x-76,y:588});
    attention.update(C.STEP,engine.player,{x:node.x+16,y:node.y+16},level.attentionTargets);
    m.update(C.STEP,engine.player,{held:new Set(),pressed:new Set()});
  }
  const core=m.processors[0];engine.player.respawn({x:core.x-100,y:588});
  const coreChannels=m.links.filter(link=>link.condition?.processors?.includes(core.id));
  assert.equal(coreChannels.length,2);
  assert.ok(coreChannels.every(link=>!link.restored),'processor-side energy channels stay dark until recovery');
  for(let i=0;i<112;i++){
    attention.update(C.STEP,engine.player,{x:core.x+core.width/2,y:core.y+core.height/2},level.attentionTargets);
    m.update(C.STEP,engine.player,{held:new Set(),pressed:new Set()});
  }
  assert.equal(core.recovered,true);
  m.update(C.STEP,engine.player,{held:new Set(),pressed:new Set()});
  assert.ok(coreChannels.every(link=>link.restored),'processor recovery restores the nearby energy channels');
  app.afterUpdate({pressed:new Set()},m.drainEvents());
  assert.ok(data.completedTrials.includes('input-03'));
  assert.deepEqual(data.restoredSectors,['input']);
  assert.deepEqual(data.fragments,['input-fragment']);
  assert.equal(app.progress.rawPercent,12.5);
  assert.equal(data.memoryUnlocked,false);
  for(const id of ['embedding','attention','multi-head'])assert.equal(app.progress.status(id),'available');
  assert.equal(save.validate(data),true);
  app.frame(2.7);
  assert.equal(engine.levels.current.id,'central-neural-complex');
  assert.equal(data.trialId,null);
  assert.equal(data.location,'central-neural-complex');
  Object.assign(data,{location:'input-02',trialId:'input-02',checkpoint:'input02-middle'});
  data.objectStates['input-02']={'input02-node-1':{activated:true}};
  assert.equal(save.write(data),true);
  app.continueGame();
  assert.equal(engine.levels.current.id,'input-02');
  assert.equal(engine.player.x,629);
  assert.equal(engine.levels.current.checkpointState.activeId,'input02-middle');
  assert.equal(engine.levels.current.objects.nodes[0].activated,true);
  data.completedTrials.push('multi-head-02');data.memoryUnlocked=true;data.activeHead='MEMORY';
  assert.equal(save.write(data),true);
  const completed=[...data.completedTrials],fragmentCount=data.fragments.length;
  assert.equal(app.enterTrial('input-01'),true);
  assert.deepEqual(engine.attention.availableHeads,['MATTER','MEMORY']);
  assert.equal(engine.attention.activeHead,'MEMORY');
  confirmExit('input-02');
  assert.deepEqual(data.completedTrials,completed);
  assert.equal(data.fragments.length,fragmentCount);
  assert.equal(data.trialId,'input-02');
  assert.equal(engine.attention.activeHead,'MEMORY');
});

for(const [name,fn] of testCases){fn();console.log(`PASS ${name}`);}
console.log(`${testCases.length} campaign checks passed`);
