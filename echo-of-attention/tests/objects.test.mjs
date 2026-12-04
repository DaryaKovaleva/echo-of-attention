import assert from 'node:assert/strict';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {WorldObjectManager} from '../src/systems/WorldObjectManager.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {systemsTest} from '../src/levels/systemsTest.js';
import {Player} from '../src/entities/Player.js';
import {PuzzleController} from '../src/systems/PuzzleController.js';
import {GEOMETRIC_SYMBOLS} from '../src/entities/PuzzleElement.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {CampaignRegistry,newProgress} from '../src/campaign/Registry.js';
import {CONFIG as C} from '../src/config.js';
import {GameEngine} from '../src/core/GameEngine.js';

const frame=(pressed=[])=>({held:new Set(),pressed:new Set(pressed)});
const testCases=[];
const test=(name,fn)=>testCases.push([name,fn]);
function focus(level,attention,player,target,head=target.type??'MATTER',input=frame()){
  player.x=target.x-76;player.y=588;
  attention.activeHead=head;
  attention.update(C.STEP,player,{x:target.x+target.width/2,y:target.y+target.height/2},level.attentionTargets);
  assert.ok(target.effectiveWeight>0.5,`${target.id} should be focusable from its safe floor`);
  level.objects.update(C.STEP,player,input);
}
function createLevel(){const levels=new LevelManager();levels.register(systemsTest);return levels.load(systemsTest.id);}
function createPlayer(){return new Player(systemsTest.spawn);}

test('Three grouped nodes activate in order, restore links and open the blocking gate',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=createPlayer(),m=level.objects;
  a.reset(level.availableHeads);const gate=m.gates[0];
  assert.ok(level.solids.includes(gate.blocker));
  focus(level,a,p,m.nodes[0]);assert.equal(m.nodes[0].activated,true);assert.equal(m.nodes[1].activated,false);
  focus(level,a,p,m.nodes[1]);assert.equal(m.links[0].restored,true);assert.equal(m.nodes[2].activated,false);
  focus(level,a,p,m.nodes[2]);assert.equal(m.links[1].restored,true);assert.equal(gate.open,true);assert.ok(!level.solids.includes(gate.blocker));
  assert.equal(m.events.filter(e=>e.type==='node:activated').length,3);
  assert.ok(m.links[0].pulse>0,'node activation sends a visible pulse along its link');
});

test('Closed gate blocks player movement and loses collision as soon as it opens',()=>{
  const level=createLevel(),p=new Player({x:830,y:588}),gate=level.objects.gates[0];
  for(let i=0;i<300;i++)gate.update(C.STEP,false);
  assert.equal(gate.openAmount,0);assert.equal(gate.height,170);
  for(let i=0;i<20;i++)p.updatePhysics(C.STEP,{held:new Set(['KeyD']),pressed:new Set()},level.solids);
  assert.equal(p.x,gate.x-p.width);assert.ok(level.solids.includes(gate.blocker));
  level.objects.restore({'sys-gate-1':{open:true}});
  p.updatePhysics(C.STEP,{held:new Set(['KeyD']),pressed:new Set()},level.solids);
  assert.equal(p.x,gate.x-p.width+4);assert.ok(!level.solids.includes(gate.blocker));
});

test('Zone 04 gate is 40 px tall, floor aligned, and jumpable with Space+D while closed',()=>{
  const level=createLevel(),gate=level.objects.gates[1],player=new Player({x:gate.x-36,y:588});
  assert.equal(gate.y+gate.height,620);
  assert.deepEqual({x:gate.blocker.x,y:gate.blocker.y,width:gate.blocker.width,height:gate.blocker.height},
    {x:gate.x,y:580,width:24,height:40});
  assert.equal(level.solids.filter(s=>s.id==='sys-gate-2:blocker').length,1,'no stale full-height blocker remains');
  for(let i=0;i<45;i++)player.updatePhysics(C.STEP,{held:new Set(['KeyD']),pressed:i===0?new Set(['Space']):new Set()},level.solids);
  for(let i=0;i<8;i++)player.updatePhysics(C.STEP,{held:new Set(),pressed:new Set()},level.solids);
  assert.ok(player.x>gate.x+gate.width,'ordinary Space+D jump clears the closed gate');
  assert.equal(player.y,588);assert.equal(player.grounded,true);
});

test('Flat route from spawn through both gates reaches zone 04 without jumping',()=>{
  const level=createLevel(),attention=new AttentionSystem(),player=createPlayer(),gate=level.objects.gates[1];
  attention.reset(level.availableHeads);
  const step=(held=[],pressed=[],target=null)=>{
    const input=frame(pressed);input.held=new Set(held);
    attention.update(C.STEP,player,target?{x:target.x+target.width/2,y:target.y+target.height/2}:null,level.attentionTargets);
    level.objects.update(C.STEP,player,input);player.updatePhysics(C.STEP,input,level.solids);level.checkpointState.update(player);
  };
  const walkTo=x=>{
    let ticks=0;
    while(Math.abs(player.x-x)>2&&ticks++<1200)step(player.x<x?['KeyD']:['KeyA']);
    assert.ok(ticks<1200,`could not walk from ${player.x} to ${x}`);
  };
  const focusAt=target=>{
    walkTo(target.x-76);step([],[],target);
    assert.ok(target.effectiveWeight>0.5,`${target.id} is focusable on the floor`);
  };
  for(const node of level.objects.nodes)focusAt(node);
  assert.equal(level.objects.gates[0].open,true);
  walkTo(1000);assert.equal(level.checkpointState.activeId,'nodes-complete');
  walkTo(1694);assert.equal(gate.open,false);
  for(const id of ['shape-circle','shape-square','shape-triangle']){
    const element=level.objects.elementById.get(id);focusAt(element);step([],['KeyF'],element);
  }
  assert.equal(gate.open,true);assert.ok(!level.solids.includes(gate.blocker));
  walkTo(gate.x+gate.width+20);
  assert.ok(player.x>gate.x+gate.width);assert.equal(player.y,588);
});

test('Matter nodes do not activate under Memory; activation remains latched after attention moves',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=createPlayer(),node=level.objects.nodes[0];
  a.reset(level.availableHeads);p.x=node.x-76;p.y=588;a.activeHead='MEMORY';
  a.update(C.STEP,p,{x:node.x+16,y:node.y+16},level.attentionTargets);level.objects.update(C.STEP,p,frame());
  assert.equal(node.effectiveWeight,0);assert.equal(node.activated,false);
  focus(level,a,p,node,'MATTER');assert.equal(node.activated,true);
  a.update(C.STEP,p,null,level.attentionTargets);level.objects.update(C.STEP,p,frame());assert.equal(node.activated,true);
});

test('Memory fragments reveal their symbols and persist when focus is removed',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=createPlayer(),fragment=level.objects.fragments[0];
  a.reset(level.availableHeads);focus(level,a,p,fragment,'MEMORY');
  assert.equal(fragment.revealed,true);assert.equal(fragment.collected,true);
  a.update(C.STEP,p,null,level.attentionTargets);level.objects.update(C.STEP,p,frame());
  assert.equal(fragment.revealed,true);assert.equal(fragment.collected,true);
  assert.equal(fragment.fragmentId,'fragment-alpha');
});

test('Puzzle F confirmation is edge consumed; wrong selection resets only its sequence',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=createPlayer(),m=level.objects;
  a.reset(level.availableHeads);const puzzle=m.puzzleById.get('shape-sequence');
  focus(level,a,p,m.elementById.get('shape-diamond'),'MATTER',frame(['KeyF']));
  assert.equal(puzzle.progress,0);assert.equal(puzzle.solved,false);
  const heldLike=frame(['KeyF']);focus(level,a,p,m.elementById.get('shape-circle'),'MATTER',heldLike);
  assert.equal(puzzle.progress,1);
  m.update(C.STEP,p,heldLike);
  assert.equal(heldLike.pressed.has('KeyF'),false);assert.equal(puzzle.progress,1);
  focus(level,a,p,m.elementById.get('shape-diamond'),'MATTER',frame(['KeyF']));
  assert.equal(puzzle.progress,0);assert.equal(puzzle.solved,false);
  for(const id of ['shape-circle','shape-square','shape-triangle'])focus(level,a,p,m.elementById.get(id),'MATTER',frame(['KeyF']));
  assert.equal(puzzle.solved,true);assert.equal(m.gates[1].open,true);
});

test('Geometry vocabulary, digital sequences and matrix missing-cell configuration are reusable',()=>{
  assert.deepEqual(GEOMETRIC_SYMBOLS,['circle','square','triangle','diamond']);
  const digital=new PuzzleController({id:'binary',kind:'digital',solution:['0','1','1'],matrix:{rows:2,cols:2,cells:['0','1','1',null],missingIndex:3}});
  assert.equal(digital.matrix.missingIndex,3);digital.select('0');digital.select('1');digital.select('1');assert.equal(digital.solved,true);
  const reset=new PuzzleController({id:'reset',solution:['circle','square']});
  reset.select('circle');reset.select('diamond');assert.equal(reset.progress,0);
});

test('AttentionShield blocks an impulse only while focused and compatible',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=createPlayer(),m=level.objects,shield=m.shields[0],pulse=m.pulses[0];
  a.reset(level.availableHeads);focus(level,a,p,shield,'MATTER');assert.equal(shield.active,true);
  pulse.elapsed=pulse.warningDuration+(pulse.period-pulse.warningDuration)*.41;
  pulse.update(.001);assert.equal(pulse.active,true);assert.ok(Math.abs(pulse.x-shield.x-shield.width/2)<20);
  assert.equal(m.resolveHazards(p),false);assert.equal(pulse.active,false);
  a.update(C.STEP,p,null,level.attentionTargets);m.update(C.STEP,p,frame());assert.equal(shield.active,false);
  assert.equal(pulse.warning,false,'a blocked impulse stays dissipated until its next cycle');
});

test('Active AttentionShield is not a solid obstacle for the Token',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=new Player({x:2650,y:588}),shield=level.objects.shields[0];
  a.reset(level.availableHeads);a.activeHead='MATTER';
  a.update(C.STEP,p,{x:shield.x+shield.width/2,y:shield.y+shield.height/2},level.attentionTargets);
  level.objects.update(C.STEP,p,frame());assert.equal(shield.active,true);
  assert.ok(!level.solids.includes(shield));
  for(let i=0;i<60;i++)p.updatePhysics(C.STEP,{held:new Set(['KeyD']),pressed:new Set()},level.solids);
  assert.ok(p.x>shield.x+shield.width,'Token can walk through the active barrier');
});

test('DataPulse warns before movement and causes checkpoint respawn without health state',()=>{
  const manager=new WorldObjectManager({pulses:[{id:'hazard',path:[{x:80,y:100}],period:3,warningDuration:1}]},{});
  const pulse=manager.pulses[0],p=new Player({x:64,y:84});
  assert.equal(pulse.active,false);pulse.update(.5);assert.equal(pulse.warning,true);
  pulse.update(.6);assert.equal(pulse.active,true);
  assert.equal(manager.resolveHazards(p),true);
  assert.equal('health' in p,false);assert.equal('lives' in p,false);
});

test('Processor completion emits an event after configured recovery conditions, without test campaign credit',()=>{
  const level=createLevel(),a=new AttentionSystem(),p=createPlayer(),m=level.objects,core=m.processors[0];
  m.restore({'sys-node-1':{activated:true},'sys-node-2':{activated:true},'sys-node-3':{activated:true},
    'sys-link-1':{restored:true},'sys-link-2':{restored:true},'sys-fragment-1':{collected:true},
    'sys-fragment-2':{collected:true},'shape-sequence':{solved:true}});
  a.reset(level.availableHeads);focus(level,a,p,core,'MATTER',frame(['KeyF']));
  assert.equal(core.activated,true);assert.equal(core.recovered,false);
  for(let i=0;i<150;i++)m.update(C.STEP,p,frame());
  assert.equal(core.recovered,true);
  const events=m.drainEvents();assert.ok(events.some(e=>e.type==='processor:complete'&&e.campaignTrial===false));
  assert.equal(level.campaignTrial,false);
});

test('Switches and selected puzzle pieces use the same focus-confirm path',()=>{
  const manager=new WorldObjectManager({switches:[{id:'switch',x:100,y:100,width:30,height:30,type:'MEMORY'}],
    puzzles:[{id:'p',solution:['diamond'],elements:[{id:'choice',x:200,y:100,value:'diamond',symbol:'diamond',type:'MATTER'}]}]},{});
  const a=new AttentionSystem(),p=new Player({x:24,y:84}),sw=manager.switches[0];
  a.reset(['MATTER','MEMORY']);a.activeHead='MEMORY';
  a.update(C.STEP,p,{x:sw.x+15,y:sw.y+15},manager.targets);manager.update(C.STEP,p,frame(['KeyF']));
  assert.equal(sw.active,true);
  const choice=manager.elements[0];p.x=124;a.activeHead='MATTER';a.update(C.STEP,p,{x:choice.x+16,y:choice.y+16},manager.targets);
  manager.update(C.STEP,p,frame(['KeyF']));assert.equal(manager.puzzles[0].solved,true);
});

test('Object state serializes and restores, while a level reload resets technical state',()=>{
  const levels=new LevelManager();levels.register(systemsTest);let level=levels.load(systemsTest.id);
  const state={'sys-node-1':{activated:true},'sys-gate-1':{open:true},'shape-sequence':{solved:true},'sys-fragment-1':{collected:true}};
  level.objects.restore(state);assert.equal(level.objects.nodes[0].activated,true);assert.equal(level.objects.gates[0].blocker.isSolid,false);
  const saved=level.objects.serialize();level=levels.load(systemsTest.id);
  assert.equal(level.objects.nodes[0].activated,false);
  level.objects.restore(saved);assert.equal(level.objects.nodes[0].activated,true);assert.equal(level.objects.puzzleById.get('shape-sequence').solved,true);
  assert.equal(level.objects.fragments[0].collected,true);
});

test('Ordinary death keeps object state and respawns at the latest checkpoint; R creates fresh objects',()=>{
  const levels=new LevelManager();levels.register(systemsTest);const level=levels.load(systemsTest.id);
  const attention=new AttentionSystem();attention.reset(level.availableHeads);const p=new Player(systemsTest.spawn);
  level.objects.nodes[0].activate();
  const cp=level.checkpointState;cp.activeIndex=0;cp.activeId='nodes-complete';cp.spawn={x:1000,y:588};
  Object.assign(p,{x:1000,y:1000});
  const engine=Object.create(GameEngine.prototype);
  Object.assign(engine,{levels,input:{consume:()=>frame(),clear(){},pointer:{active:false}},attention,player:p,camera:{snap(){},update(){}},
    particles:{reset(){},update(){}},app:{afterUpdate(){}}});
  engine.update(C.STEP);assert.equal(p.x,1000);assert.equal(p.y,588);assert.equal(level.objects.nodes[0].activated,true);
  engine.restart();assert.equal(levels.current.objects.nodes[0].activated,false);assert.equal(levels.current.checkpointState.activeId,null);
});

test('A colliding DataPulse returns the player to the active checkpoint',()=>{
  const levels=new LevelManager();levels.register(systemsTest);const level=levels.load(systemsTest.id);
  const attention=new AttentionSystem();attention.reset(level.availableHeads);const p=new Player({x:2800,y:588});
  const cp=level.checkpointState;cp.activeIndex=2;cp.activeId='puzzle-complete';cp.spawn={x:2444,y:588};
  const pulse=level.objects.pulses[0];pulse.elapsed=pulse.warningDuration+(pulse.period-pulse.warningDuration)*.41;
  const engine=Object.create(GameEngine.prototype);
  Object.assign(engine,{levels,input:{consume:()=>frame(),clear(){},pointer:{active:false}},attention,player:p,camera:{snap(){},update(){}},
    particles:{reset(){},update(){}},app:{afterUpdate(){}}});
  engine.update(C.STEP);assert.equal(p.x,2444);assert.equal(p.y,588);assert.equal(level.objects.nodes[0].activated,false);
});

test('SaveManager accepts bounded per-trial object snapshots and rejects invalid/test IDs',()=>{
  const registry=new CampaignRegistry(),save=new SaveManager(registry,null),progress=newProgress();
  progress.objectStates={'input-01':{'node-a':{activated:true},'puzzle-a':{solved:true}}};
  assert.equal(save.validate(progress),true);
  progress.objectStates={'not-a-trial':{'node-a':{activated:true}}};assert.equal(save.validate(progress),false);
  progress.objectStates={'input-01':{'node-a':{activated:'yes'}}};assert.equal(save.validate(progress),false);
});

test('Hazard paths near checkpoint respawn positions are rejected',()=>{
  const bad={id:'bad',platforms:[{id:'safe',x:0,y:200,width:300,height:100}],checkpoints:[{id:'cp',platformId:'safe'}],
    objects:{pulses:[{id:'pulse',path:[{x:150,y:184}],period:3,warningDuration:1}]}};
  assert.throws(()=>new WorldObjectManager(bad.objects,bad),/checkpoint cp/);
});

for(const [name,fn] of testCases){fn();console.log(`PASS ${name}`);}
console.log(`${testCases.length} systems object checks passed`);
