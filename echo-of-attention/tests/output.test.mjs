import assert from 'node:assert/strict';
import test from 'node:test';
import {registry,newProgress} from '../src/campaign/Registry.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {archive,outputTrials} from '../src/levels/output.js';
import {hub} from '../src/levels/hub.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {Camera} from '../src/core/Camera.js';
import {InputManager} from '../src/core/InputManager.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {drawOutputRoom,drawOutputAtlas} from '../src/rendering/OutputArt.js';
import {drawHub} from '../src/rendering/HubArt.js';
import {QUALITY} from '../src/rendering/VisualConfig.js';
import {CONFIG as C} from '../src/config.js';

const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
const levels=new LevelManager();levels.register(hub);
for(const l of outputTrials)registry.attachTrial(l.id,l,levels);
const seven=archive.filter(a=>a.sector!=='output');
const seed={...newProgress(),restoredSectors:seven.map(a=>a.sector),fragments:seven.map(a=>a.fragment),
  completedTrials:seven.flatMap(a=>registry.sectors.get(a.sector).trials),memoryUnlocked:true};
const gradient=()=>({addColorStop(){}});
const c=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(o,k)=>o[k]??(()=>{})});

test('OUTPUT scenery on three profiles and eight distinct archived fragment sockets',()=>{
  drawOutputAtlas(c);
  for(const cfg of outputTrials){
    const l=levels.load(cfg.id);
    for(const q of Object.values(QUALITY))for(const reducedFlashes of [false,true]){
      const e={renderer:{reducedFlashes},app:{viewProgress:{data:seed}}};
      for(let x=0;x<l.width;x+=720)drawOutputRoom(c,l,{...e,renderCameraX:x},1,q);
    }
    if(l.finalCore)assert.equal(l.objects.pulses.length+l.objects.gates.length+l.ghosts.length,0);
  }
  const m=levels.load('output-02').objects;
  assert.deepEqual(new Set(m.elements.map(e=>e.id)),registry.fragments);
  const order=m.puzzles[0].solution;
  assert.equal(new Set(order).size,8);
  assert.ok(order.every(v=>m.elements.some(e=>e.value===v)));
});

test('Walk OUTPUT at 60 Hz, commit once, reload, replay and use both completion actions',t=>{
  globalThis.window=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{focus(){},getBoundingClientRect:()=>({width:1280,height:720,left:0,top:0})});
  let writes=0,finalWrites=0,latest=null,events=0,ticks=0;
  const save=new SaveManager(registry,{getItem:()=>latest,setItem(key,value){
    const d=JSON.parse(value);
    for(const flag of [d.restoredSectors.includes('output'),d.fragments.includes('output-fragment'),
      d.completedTrials.includes('output-03')])assert.equal(flag,d.finalSync);
    if(d.finalSync&&!JSON.parse(latest??'{}').finalSync)finalWrites++;
    writes++;latest=value;
  }});
  const input=new InputManager(canvas);
  t.after(()=>{input.destroy();delete globalThis.window;});
  const e=Object.assign(Object.create(GameEngine.prototype),{canvas,levels,input,camera:new Camera(),
    attention:new AttentionSystem(),particles:{reset(){},update(){}},renderer:{environment:{theme:{}},reset(){},
      setTheme(theme){this.environment.theme=theme;}},onPause(){}});
  window.addEventListener('echo:final-scene-start',()=>{assert.ok(save.read().finalSync);events++;});
  function session(){
    const app=Object.assign(Object.create(SceneManager.prototype),{engine:e,save,data:save.read(),settings:{language:'ru'},
      overlay:{dataset:{},querySelector(){return null;}},hud:{},hudTime:0,updateHUD(){}});
    app.setProgress();e.app=app;return app;
  }
  assert.ok(save.write(structuredClone(seed)));
  let app=session();
  const level=()=>levels.current,m=()=>level().objects,px=()=>center(e.player).x;
  function key(code,down){window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,repeat:false}));}
  function tick(aim){
    e.renderCameraX=e.camera.x;
    input.pointer=aim?{active:true,x:aim.x-e.renderCameraX,y:aim.y}:{active:false};
    app.controls();app.frame(C.STEP);if(!e.paused)e.update(C.STEP);ticks++;
  }
  function tap(code,aim){key(code,true);tick(aim);key(code,false);}
  function walk(x,aim){
    const dir=x>=px()?'KeyD':'KeyA';key(dir,true);
    for(let i=0;Math.abs(x-px())>2&&i<3000;i++)tick(aim);
    key(dir,false);assert.ok(Math.abs(x-px())<=2&&e.player.grounded,'floor at '+x+' reached from '+px());
  }
  function head(type){if(e.attention.activeHead!==type){assert.ok(e.player.grounded);tap('KeyE');}}
  function focus(o,confirm=true){
    const aim=center(o);walk(aim.x);head(o.type);tick(aim);
    assert.ok(o.distance<=80&&o.effectiveWeight>.5,o.id);
    if(confirm){
      assert.equal(m().confirmTarget(),o);
      let hinted=false;
      c.fillText=(s,x)=>{if(s==='[ F ]'&&Math.abs(x-aim.x)<1)hinted=true;};
      drawOutputRoom(c,level(),e,1,QUALITY.LOW);delete c.fillText;
      assert.ok(hinted,o.id);tap('KeyF',aim);
    }
  }
  function reload(){app=session();app.continueGame();tick();}
  function jump(x,aim){
    key('KeyD',true);tap('Space',aim);
    for(let i=0;i<52&&!e.player.grounded;i++){if(px()>=x)key('KeyD',false);tick(aim);}
    key('KeyD',false);assert.ok(e.player.grounded&&Math.abs(px()-x)<=2,'landing '+x);
  }
  function exit(){assert.ok(m().conditionMet(level().exitPortal.condition));walk(level().exitPortal.x);tap('KeyF');tick();}
  app.continueGame();tick();
  assert.equal(app.progress.displayPercent,87.5);assert.ok(!app.progress.infinite);
  assert.ok(!app.enterTrial('output-02')&&!app.enterTrial('output-03'));
  const approachPortal=id=>{walk(hub.portals.find(p=>p.id===id).x);tap('KeyF');tick();};
  approachPortal('infinite-context');assert.equal(level().id,hub.id);assert.notEqual(app.notice?.key,'infiniteUnavailable');
  approachPortal('output');
  assert.equal(level().id,'output-01');
  const start=ticks;
  for(const [i,w] of level().wings.entries()){
    for(const g of level().ghosts.filter(p=>p.x>w.origin&&p.x<w.end)){
      walk(g.x-64);head(g.type);tick(center(g));assert.ok(g.isSolid);
      jump(g.x+44,center(g));walk(g.x+g.width-32,center(g));jump(g.x+g.width+96,center(g));
    }
    for(const id of w.readers)focus(m().fragmentById.get(id),false);
    for(const j of w.order)focus(m().nodeById.get(w.ports[j]));
    const b=m().bridges[i];assert.ok(b.isSolid);walk(b.x+b.width+100);
    if(i===2){reload();assert.ok(m().bridges.slice(0,3).every(b=>b.isSolid));}
  }
  exit();assert.equal(level().id,'output-02');assert.ok(!app.enterTrial('output-03'));
  for(const f of m().fragments)focus(f,false);
  const puzzle=()=>m().puzzles[0],symbol=v=>m().elements.find(o=>o.value===v);
  const order=puzzle().solution;
  focus(symbol(order[0]));focus(symbol(order[0]));
  assert.equal(puzzle().progress,0);assert.ok(symbol(order[0]).errorUntil>m().elapsed);
  for(const [i,v] of order.entries()){
    focus(symbol(v));assert.equal(puzzle().progress,i+1);
    if(i===2){
      e.player.y=1000;tick();assert.equal(e.player.x,level().checkpointState.spawn.x);
      reload();assert.equal(puzzle().progress,3);assert.ok(m().fragments.every(f=>f.revealed));
      const o=symbol(order[3]);walk(center(o).x);head('MEMORY');tap('KeyF',center(o));
      assert.equal(puzzle().progress,3);assert.equal(m().confirmTarget(),undefined);
    }
  }
  assert.ok(puzzle().solved&&m().links[0].pulse>0);
  assert.equal(save.read().finalSync,false);assert.equal(app.progress.displayPercent,87.5);
  assert.equal(save.read().fragments.length,7);
  exit();assert.equal(level().id,'output-03');
  const core=()=>m().processors[0];
  tap('KeyF',center(core()));assert.ok(!core().activated);
  walk(center(core()).x);head('MEMORY');tap('KeyF',center(core()));assert.ok(!core().activated);
  focus(core());assert.ok(core().activated&&!core().recovered);
  reload();assert.ok(core().activated&&!app.progress.infinite);
  const before=writes;
  for(let i=0;i<250&&app.playing;i++)tick();
  assert.equal(writes,before+1);assert.equal(finalWrites,1);assert.equal(events,1);
  assert.equal(app.state,'ENDING');assert.ok(e.paused);
  const token=center(e.player),message='Сигнал получен. Система восстановлена. Добро пожаловать обратно, Токен';
  const cues=[app.film.cue[1]];
  for(let frame=0;frame<112;frame++){
    assert.ok(e.paused);app.frame(.25);
    if(app.film && app.film.cue[1]!==cues.at(-1))cues.push(app.film.cue[1]);
    if(app.film?.time===17)assert.notEqual(app.film.caption('ru'),message);
    if(app.film?.time===19){
      assert.equal(app.film.caption('ru'),message);
      assert.equal(app.film.caption('en'),'Signal received. System restored. Welcome back, Token');
    }
    if(app.film?.time===23)assert.equal(app.film.caption('ru'),'SYSTEM ONLINE  /  GLOBAL CONTEXT 100%');
  }
  assert.deepEqual(cues,['FINAL SYNCHRONIZATION','RESTORING CONNECTIONS','NEURAL NETWORK RESTORED',
    'SIGNAL DECODED','ATTENTION IS ALL YOU NEED']);
  for(let frame=0;frame<120;frame++)tick();
  assert.equal(app.state,'CAMPAIGN_COMPLETE');assert.ok(e.player.grounded);
  assert.deepEqual(center(e.player),token);
  assert.match(app.overlay.innerHTML,/SYSTEM<br>ONLINE/);assert.match(app.overlay.innerHTML,/GLOBAL CONTEXT 100%/);
  assert.ok(app.overlay.innerHTML.includes(message));
  assert.match(app.overlay.innerHTML,/data-action="menu"[^>]*>ГЛАВНОЕ МЕНЮ/);
  assert.match(app.overlay.innerHTML,/data-action="hub"[^>]*>ВЕРНУТЬСЯ В КОМПЛЕКС/);
  assert.equal(save.read().completedTrials.length,24);assert.equal(save.read().fragments.length,8);
  const rewards=save.read();
  t.diagnostic('First traversal with known answers, one wrong input and reloads: '+Math.round((ticks-start)*C.STEP)+' simulation seconds.');
  app.action('menu');assert.equal(app.state,'MAIN_MENU');reload();
  assert.equal(level().id,hub.id);assert.equal(app.progress.displayPercent,100);assert.ok(e.renderer.environment.theme.restored);
  assert.ok(archive.every(a=>app.progress.status(a.sector)==='restored'));
  drawHub(c,e,1,QUALITY.HIGH);
  const storyBeforeInfinite=latest;
  approachPortal('infinite-context');assert.equal(level().id,'infinite-context');
  assert.deepEqual(e.attention.availableHeads,['MATTER','MEMORY']);
  tap('KeyP');assert.equal(app.state,'PAUSED');app.action('hub');
  assert.equal(level().id,hub.id);assert.equal(latest,storyBeforeInfinite);
  approachPortal('output');assert.equal(level().id,'output-01');assert.ok(!m().nodes.some(n=>n.activated));
  app.enterTrial('output-03');tick();assert.ok(!core().activated);focus(core());
  for(let i=0;i<250&&app.playing;i++)tick();
  assert.equal(events,2);assert.equal(app.state,'ENDING');tap('Space');
  assert.equal(app.state,'CAMPAIGN_COMPLETE');assert.ok(e.paused);
  app.action('hub');assert.equal(app.state,'HUB');assert.equal(level().id,hub.id);
  const replaySave=save.read();
  for(const field of ['completedTrials','restoredSectors','fragments','finalSync'])
    assert.deepEqual(replaySave[field],rewards[field]);
  assert.equal(app.progress.displayPercent,100);assert.equal(finalWrites,1);
});
