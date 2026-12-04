import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCandidate,LevelGenerator,safeTemplate} from '../src/infinite/LevelGenerator.js';
import {LevelValidator} from '../src/infinite/LevelValidator.js';
import {DifficultyManager,freshMetrics,profiles} from '../src/infinite/DifficultyManager.js';
import {InfiniteModeManager,INFINITE_SAVE} from '../src/infinite/InfiniteModeManager.js';
import {CONFIG as C,ATTENTION} from '../src/config.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {Camera} from '../src/core/Camera.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {InputManager} from '../src/core/InputManager.js';
import {Player} from '../src/entities/Player.js';
import {hub} from '../src/levels/hub.js';

for(const profile of profiles)test('100 reproducible traversals: '+profile,t=>{
  const generator=new LevelGenerator(),types=new Set(),shapes=new Set(),puzzles=new Set();
  let ticks=0,jumps=0;
  for(let seed=0;seed<100;seed++){
    const a=generator.generate(seed,profile),b=generator.generate(seed,profile);
    assert.deepEqual(a,b);assert.ok(!a.generation.fallback);
    const v=a.generation.validation;assert.ok(v.ok&&v.interactions>0);
    types.add(a.generation.template);shapes.add(JSON.stringify(a.platforms));
    for(const p of a.objects.puzzles)puzzles.add(JSON.stringify([p.solution,p.fragmentIds,p.elements]));
    ticks+=v.frames;jumps+=v.jumps;
  }
  assert.equal(types.size,6);assert.ok(shapes.size>95&&puzzles.size>10);
  t.diagnostic(JSON.stringify({ticks,jumps,geometries:shapes.size,puzzleVariants:puzzles.size}));
});

test('Reject invalid trajectories, dependencies, hints, targets and spawns; bounded validated fallback',()=>{
  const v=new LevelValidator();
  const reject=(l,edit)=>{edit(l);assert.equal(v.check(l).ok,false);};
  reject(buildCandidate(7,'medium'),l=>l.platforms[1].y-=185);
  reject(buildCandidate(7,'medium'),l=>l.platforms[1].type='UNKNOWN');
  reject(buildCandidate(0,'medium'),l=>l.objects.nodes[0].requires=[l.objects.nodes.at(-1).id]);
  reject(buildCandidate(0,'medium'),l=>l.objects.nodes[0].y-=100);
  reject(buildCandidate(0,'medium'),l=>l.objects.gates[0].x=l.objects.nodes[0].x-80);
  reject(buildCandidate(1,'medium'),l=>l.generation.stations[0].prefix=['circle','diamond']);
  reject(buildCandidate(1,'medium'),l=>l.objects.puzzles[0].solution=['A']);
  reject(buildCandidate(0,'medium'),l=>l.exitPortal.y-=260);
  reject(buildCandidate(0,'medium'),l=>l.spawn.y-=80);
  reject(buildCandidate(7,'medium'),l=>l.checkpoints[0].platformId=l.platforms[1].id);
  const generator=new LevelGenerator();let calls=0;
  generator.validator.check=l=>++calls<=4?{ok:false}:v.check(l);
  const backup=generator.generate(0,'advanced');
  assert.equal(calls,5);assert.ok(backup.generation.fallback&&backup.generation.validation.ok);
  for(const p of profiles)assert.ok(v.check(safeTemplate(17,p)).ok);
});

test('Adaptation changes only future routes with hysteresis and bounded history',()=>{
  const a=new DifficultyManager(),clean=freshMetrics(),strained={...clean,falls:1,hits:1,restarts:1};
  const before=structuredClone([C,ATTENTION]),route=buildCandidate(31,a.profile);
  a.complete(strained,30);assert.equal(a.profile,'easy');assert.equal(a.reason,'retries');
  for(let i=0;i<2;i++)a.complete(clean,30);assert.equal(a.profile,'easy');
  a.complete(clean,30);assert.equal(a.profile,'medium');
  for(let i=0;i<3;i++)a.complete(clean,30);assert.equal(a.profile,'advanced');
  a.complete({...clean,errors:9},30);assert.equal(a.profile,'advanced');
  a.complete(clean,30);a.complete({...clean,seconds:100,errors:1},30);assert.equal(a.profile,'medium');
  for(let i=0;i<20;i++)a.complete({...clean,errors:2},30);
  assert.ok(a.history.length<=5);
  assert.deepEqual(buildCandidate(31,'medium'),route);assert.deepEqual([C,ATTENTION],before);
});

test('Generated shield intercepts a live pulse with the matching lens',()=>{
  const config=buildCandidate(3,'medium'),levels=new LevelManager();levels.register(config);
  const m=levels.load(config.id).objects,shield=m.shields[0],pulse=m.pulses[0];
  const aim={x:shield.x+shield.width/2,y:shield.y+shield.height/2};
  const p=new Player({x:aim.x-16,y:pulse.path.at(-1).y+10-C.PLAYER_SIZE});
  const a=new AttentionSystem();a.reset(config.availableHeads);a.activeHead=shield.type;
  const input={held:new Set(),pressed:new Set()};
  for(let i=0;i<Math.ceil(pulse.period*60);i++){
    a.update(C.STEP,p,aim,m.targets);m.update(C.STEP,p,input);
    assert.equal(m.resolveHazards(p),false);
  }
  assert.ok(m.drainEvents().some(e=>e.type==='pulse:blocked'));a.switchHead();
  let hit=false;
  for(let i=0;i<Math.ceil(pulse.period*120)&&!hit;i++){
    a.update(C.STEP,p,aim,m.targets);m.update(C.STEP,p,input);hit=m.resolveHazards(p);
  }
  assert.ok(hit&&!shield.active);
});

test('Portal, fixed-step sequence, checkpoint/resume, isolation and corrupt saves',t=>{
  globalThis.window=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{focus(){},getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})});
  const levels=new LevelManager();levels.register(hub);
  const input=new InputManager(canvas);
  t.after(()=>{input.destroy();delete globalThis.window;});
  const e=Object.assign(Object.create(GameEngine.prototype),{levels,input,canvas,camera:new Camera(),
    renderer:{reset(){},environment:{theme:{}},setTheme(){}},particles:{reset(){},update(){}},
    attention:new AttentionSystem(),onPause(){}});
  const slots=new Map(),storage={getItem:k=>slots.get(k),setItem:(k,v)=>slots.set(k,v)};
  const app=Object.assign(Object.create(SceneManager.prototype),{engine:e,data:{activeHead:'MATTER',memoryUnlocked:true},
    progress:{infinite:false,status(){return this.infinite?'available':'locked';}},
    save:{write(){throw Error('Unexpected campaign write');}},hudTime:0,demo:null,
    renderScreen(){},updateHUD(){},notify(){}});
  app.progress.data=app.data;e.app=app;
  let mode=app.infiniteMode=new InfiniteModeManager(app,storage);app.enterHub(true);
  const l=()=>levels.current,p=e.player;
  p.x=hub.portals.at(-1).x-16;p.y=588;
  const usePortal=()=>app.afterUpdate({pressed:new Set(['KeyF'])});
  usePortal();assert.equal(l().id,hub.id);
  app.progress.infinite=true;usePortal();assert.ok(mode.active);
  assert.equal(levels.registry.size,2);assert.deepEqual(e.attention.availableHeads,['MATTER','MEMORY']);
  const story=structuredClone(app.data);
  const tap=code=>{input.pending.add(code);app.controls();};
  function drive(cmd){
    input.held.clear();
    if(cmd.direction)input.held.add(cmd.direction>0?'KeyD':'KeyA');
    if(cmd.jump)input.pending.add('Space');if(cmd.confirm)input.pending.add('KeyF');
    if(cmd.head!==e.attention.activeHead)input.pending.add('KeyE');
    e.renderCameraX=e.camera.x;
    input.pointer=cmd.aim?{active:true,x:cmd.aim.x-e.renderCameraX,y:cmd.aim.y}:{active:false};
    e.update(C.STEP);mode.frame(C.STEP);
  }
  for(let i=0;i<4;i++){
    const old=l(),original=structuredClone(old.generation);
    e.lastTime=performance.now();
    if(i===0){
      globalThis.document={hidden:true};
      try{mode.frame(500);assert.equal(mode.metrics.seconds,0);}finally{delete globalThis.document;}
    }
    // The same control trace is now executed by GameEngine.update, including
    // object events, checkpoints, dynamic collision and the real portal handler.
    const commands=[];
    const witness=new LevelValidator().check(levels.registry.get(l().id),s=>commands.push(s));
    assert.ok(witness.ok);assert.equal(commands.length,witness.frames);
    commands.forEach(drive);
    assert.equal(mode.metrics.falls+mode.metrics.hits+mode.metrics.errors,0);assert.ok(mode.metrics.seconds>0);
    assert.ok(app.nearExitPortal());assert.equal(mode.checkpoint,l().checkpoints.at(-1).id);
    if(i===0){
      const cp=mode.checkpoint,snapshot=l().objects.serialize();tap('KeyP');
      const seconds=mode.metrics.seconds;mode.frame(900);assert.equal(mode.metrics.seconds,seconds);
      app.action('hub');assert.equal(levels.registry.size,1);
      mode=app.infiniteMode=new InfiniteModeManager(app,storage);
      mode.enter();
      assert.equal(mode.checkpoint,cp);assert.deepEqual(l().objects.serialize(),snapshot);
      assert.deepEqual(l().generation,original);
      assert.deepEqual({x:e.player.x,y:e.player.y},l().checkpointState.spawn);
      tap('KeyR');assert.equal(mode.metrics.restarts,1);assert.deepEqual(l().generation,original);
      e.player.y=l().killY+40;e.update(C.STEP);assert.equal(mode.metrics.falls,1);
      assert.deepEqual({x:e.player.x,y:e.player.y},l().checkpointState.spawn);
      input.held.add('KeyD');
      for(let j=0;j<120&&!app.nearExitPortal();j++)e.update(C.STEP);
      input.held.clear();assert.ok(app.nearExitPortal());
    }
    input.pending.add('KeyF');e.update(C.STEP);
    assert.notEqual(l(),old);assert.equal(levels.registry.size,2);assert.deepEqual(app.data,story);
  }
  app.action('hub');assert.deepEqual([...slots.keys()],[INFINITE_SAVE]);assert.equal(levels.registry.size,1);
  // A saved prefix must survive leaving in the middle of a geometric cycle.
  const geometric=mode.generator.generate(1,'medium'),fixture=new LevelManager();
  fixture.register(geometric);
  slots.set(INFINITE_SAVE,JSON.stringify({version:geometric.generation.version,seed:1,head:'MATTER',checkpoint:null,
    adaptation:new DifficultyManager(),metrics:freshMetrics(),objects:fixture.load(geometric.id).objects.serialize()}));
  mode.enter();const trace=[];
  assert.ok(new LevelValidator().check(geometric,s=>trace.push(s)).ok);
  for(const cmd of trace){drive(cmd);if(l().objects.puzzles[0].progress===1)break;}
  assert.equal(l().objects.puzzles[0].progress,1);const partial=l().objects.serialize();
  app.action('hub');mode.enter();assert.equal(l().generation.seed,1);assert.deepEqual(l().objects.serialize(),partial);
  app.action('hub');
  const valid=JSON.parse(slots.get(INFINITE_SAVE));
  for(const corrupt of ['{',JSON.stringify({...valid,version:0}),JSON.stringify({...valid,checkpoint:'unknown'}),
    JSON.stringify({...valid,objects:{broken:null}})]){
    slots.set(INFINITE_SAVE,corrupt);mode.enter();
    assert.ok(mode.active&&l().generation.validation.ok);assert.equal(mode.adaptation.profile,'medium');
    app.action('hub');assert.deepEqual(app.data,story);
  }
});
