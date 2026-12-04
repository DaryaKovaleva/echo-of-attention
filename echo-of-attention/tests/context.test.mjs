import assert from 'node:assert/strict';
import test from 'node:test';
import {contextTrials} from '../src/levels/context.js';
import {encoderTrials} from '../src/levels/encoder.js';
import {hub} from '../src/levels/hub.js';
import {registry,newProgress} from '../src/campaign/Registry.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {InputManager} from '../src/core/InputManager.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {Camera} from '../src/core/Camera.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {Player} from '../src/entities/Player.js';
import {CONFIG as C} from '../src/config.js';
import {translate} from '../src/ui/i18n.js';

const levels=new LevelManager();levels.register(hub);
for(const config of [...contextTrials,...encoderTrials])registry.attachTrial(config.id,config,levels);
function prior(extra=[]){
  const ids=['input','embedding','attention','multi-head',...extra];
  return {...newProgress(),restoredSectors:ids,completedTrials:ids.flatMap(id=>registry.sectors.get(id).trials),
    memoryUnlocked:true,fragments:ids.map(id=>id+'-fragment')};
}
const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
test('Archive diagrams, five distinct message symbols and exactly one ordering of the recovered clues',()=>{
  const l=levels.load('context-02');
  const rules=[
    group=>[...group,...group],group=>[...group].reverse(),
    group=>group.map(v=>({square:'diamond',triangle:'circle',diamond:'square',circle:'triangle'})[v])
  ];
  l.objects.puzzles.forEach((p,i)=>{
    const {examples,query,options}=p.clue;
    for(const [a,b] of examples)assert.deepEqual(rules[i](a),b);
    assert.equal(new Set(options.map(o=>o.join())).size,4);
    assert.deepEqual(options.flatMap((o,j)=>o.join()===rules[i](query).join()?[String(j)]:[]),p.solution);
  });
  const p=levels.load('context-03').objects.puzzles[0],blocks=p.clue.blocks;
  function permutations(values){return values.length?values.flatMap(v=>permutations(values.filter(x=>x!==v)).map(t=>[v,...t])):[[]];}
  assert.equal(new Set(p.clue.symbols).size,5);
  const answers=permutations(blocks.map(b=>b.code)).filter(order=>blocks.every(b=>(order[order.indexOf(b.code)+1]??null)===b.next));
  assert.deepEqual(answers,[p.solution]);
});

test('All interactive centers have grounded attention margin and each checkpoint has a clear spawn',()=>{
  for(const config of contextTrials){
    const l=levels.load(config.id),a=new AttentionSystem();
    for(const f of l.objects.targets){
      const c=center(f);
      for(const dx of [-44,0,44]){
        const x=c.x+dx;
        const floor=l.permanent.filter(p=>x-16>=p.x&&x+16<=p.x+p.width).sort((a,b)=>a.y-b.y)[0];
        const player=new Player({x:x-16,y:floor.y-32});
        a.reset([f.type]);a.update(C.STEP,player,{x:c.x+12,y:c.y-8},[f]);
        assert.ok(f.effectiveWeight>.63,f.id+' '+f.effectiveWeight);
      }
    }
    for(const cp of l.checkpointState.points){
      const p=cp.platform,x=p.x+p.width/2;
      assert.ok(!l.solids.some(s=>s.x<x+16&&s.x+s.width>x-16&&s.y<p.y&&s.y+s.height>p.y-32),cp.id);
    }
  }
});

test('Play CONTEXT from hub, visit both wings, solve, reload and return',t=>{
  globalThis.window=new EventTarget();
  const canvas=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({width:1280,height:720,left:0,top:0})});
  const input=new InputManager(canvas),messages=[],storage=new Map();
  const save=new SaveManager(registry,{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)});
  const e=Object.assign(Object.create(GameEngine.prototype),{canvas,input,levels,camera:new Camera(),attention:new AttentionSystem(),
    particles:{update(){},reset(){}}});
  function session(data){
    const app=Object.assign(Object.create(SceneManager.prototype),{engine:e,data,save,settings:{language:'ru'},hudTime:0,
      notify:k=>messages.push(k),setScene(v){this.state=v;},updateHUD(){},persist(){assert.ok(save.write(this.data));}});
    app.setProgress();e.app=app;return app;
  }
  let app=session(prior(['encoder'])),ticks=0;
  const m=()=>levels.current.objects;
  const key=(code,down=true,repeat=false,keyValue)=>window.dispatchEvent(Object.assign(new Event(down?'keydown':'keyup'),{code,key:keyValue,repeat}));
  function tick(aim){
    e.renderCameraX=e.camera.x;input.pointer=aim?{active:true,x:aim.x-e.renderCameraX,y:aim.y}:{active:false};
    app.controls();e.update(C.STEP);app.frame(C.STEP);ticks++;
  }
  const tap=(code,aim)=>{key(code);tick(aim);key(code,false);};
  function head(type){if(e.attention.activeHead!==type){assert.ok(e.player.grounded);tap('KeyE');}}
  function walk(x,aim){
    for(let i=0;i<3500&&Math.abs(x-e.player.x)>2;i++){
      const dir=x>e.player.x?'KeyD':'KeyA',before=e.player.x;key(dir);tick(aim);
      if(before===e.player.x&&e.player.grounded)tap('Space',aim);
      key(dir,false);
    }
    for(let i=0;i<70&&!e.player.grounded;i++)tick(aim);
    assert.ok(Math.abs(x-e.player.x)<=2&&e.player.grounded,'walk '+x+' at '+e.player.x);
  }
  function leap(x,aim){
    const dir=x>e.player.x?'KeyD':'KeyA';key(dir);tap('Space',aim);
    for(let i=0;i<58&&!e.player.grounded;i++){
      if(Math.abs(x-e.player.x)<=2)key(dir,false);
      tick(aim);
    }
    key(dir,false);assert.ok(e.player.grounded&&Math.abs(x-e.player.x)<=2,'land at '+x);
  }
  function travel(x){
    const dir=Math.sign(x-e.player.x);
    const spans=levels.current.ghosts.filter(g=>(cx(g)-e.player.x)*dir>0&&(x-cx(g))*dir>0)
      .sort((a,b)=>dir*(a.x-b.x));
    for(const g of spans){
      walk(dir>0?g.x-90:g.x+g.width+58);head(g.type);const aim=center(g);tick(aim);assert.ok(g.isSolid);
      leap(dir>0?g.x+12:g.x+g.width-44,aim);walk(dir>0?g.x+g.width-40:g.x+8,aim);
      leap(dir>0?g.x+g.width+66:g.x-98,aim);
    }
    walk(x);
  }
  const cx=o=>center(o).x;
  function focus(obj,type=obj.type,press=true){travel(cx(obj)-16);head(type);const aim=center(obj);tick(aim);if(press)tap('KeyF',aim);}
  function reload(){app=session(save.read());app.continueGame();tick();}
  function fall(){e.player.y=1000;tick();assert.equal(e.player.y,levels.current.checkpointState.spawn.y);}
  function exit(){assert.ok(m().conditionMet(levels.current.exitPortal.condition));travel(levels.current.exitPortal.x-16);tap('KeyF');}
  app.enterHub();tick();assert.equal(app.progress.rawPercent,62.5);
  assert.ok(!app.enterTrial('context-03'));
  travel(hub.portals.find(p=>p.id==='context').x-16);tap('KeyF');
  assert.equal(levels.current.id,'context-01');
  for(const i of [2,1,0,4,3]){
    let f=m().fragments[i];
    focus(f,'MATTER');assert.ok(!f.discovered&&!f.collected);
    focus(f,'MEMORY',false);assert.ok(f.discovered&&!f.collected);
    if(i===2){reload();f=m().fragments[i];assert.ok(f.discovered&&!f.collected);}
    focus(f);assert.ok(f.collected&&m().links[i].restored);
    if(i===1){fall();reload();assert.ok(m().fragments[i].collected&&m().links[i].restored);}
  }
  assert.ok(m().gates[0].open);exit();
  assert.equal(levels.current.id,'context-02');
  for(let i=0;i<3;i++){
    let p=m().puzzles[i];const options=()=>m().elements.filter(o=>o.puzzleId===p.id);
    const right=()=>options().find(o=>o.value===p.solution[0]);
    focus(right());assert.ok(!p.solved);
    focus(m().fragmentById.get(p.clue.hint),'MEMORY',false);
    reload();p=m().puzzles[i];assert.ok(m().fragmentById.get(p.clue.hint).discovered);
    const wrong=options().find(o=>o.value!==p.solution[0]);focus(wrong);
    assert.ok(wrong.errorUntil>m().elapsed&&!p.solved&&m().puzzles.slice(0,i).every(q=>q.solved));
    focus(right(),'MEMORY');assert.ok(!p.solved);
    focus(right());assert.ok(p.solved&&m().links[i].restored&&m().gates[i].open);
  }
  exit();assert.equal(levels.current.id,'context-03');
  focus(m().elements[2]);focus(m().processors[0]);assert.ok(!m().processors[0].activated&&m().puzzles[0].progress===0);
  for(const i of [1,0,2,3,4]){
    let f=m().fragments[i],n=m().nodes[i];
    focus(f);assert.ok(!f.discovered&&!f.collected);
    focus(n,'MATTER',false);assert.ok(!n.activated);focus(n);assert.ok(n.activated);
    focus(f,'MEMORY',false);assert.ok(f.discovered&&!f.collected);focus(f);assert.ok(f.collected);
    if(i===0){fall();reload();assert.ok(m().nodes[0].activated&&m().fragments[0].collected);}
  }
  let p=m().puzzles[0];const symbol=v=>m().elements.find(o=>o.value===v);
  const star=symbol('2'),circle=symbol('0');
  focus(star,'MEMORY',false);assert.equal(m().confirmTarget(),undefined);
  focus(star,'MATTER',false);assert.equal(m().confirmTarget(),star);
  assert.equal(levels.current.checkpointState.activeId,'stack-2-cp');
  key('KeyF',true,false,'ф');tick(center(star));
  assert.equal(m().confirmTarget(),undefined);
  focus(circle,'MATTER',false);assert.equal(m().confirmTarget(),circle);
  for(let i=0;i<4;i++){key('KeyF',true,true,'ф');tick(center(circle));}key('KeyF',false,false,'ф');
  assert.equal(p.progress,1);
  focus(symbol(p.solution[3]));assert.equal(p.progress,0);
  assert.ok(m().fragments.every(f=>f.collected));
  for(const [i,v] of ['2','0','4','1','3'].entries()){
    const target=symbol(v),letter=i%2?'f':'ф';
    focus(target,'MATTER',false);assert.ok(target.effectiveWeight>.5&&e.player.grounded);
    assert.equal(m().confirmTarget(),target);
    key('KeyF',true,false,letter);tick(center(target));key('KeyF',false,false,letter);
    assert.equal(p.progress,i+1);
    assert.equal(m().gates[0].blocker.isSolid,i<4);
    if(i===2){fall();reload();p=m().puzzles[0];assert.equal(p.progress,3);}
  }
  assert.ok(p.solved&&m().gates[0].open);reload();
  focus(m().processors[0],'MATTER',false);assert.ok(!m().processors[0].activated);
  focus(m().processors[0]);reload();for(let i=0;i<139;i++)tick();
  assert.ok(app.sectorBannerRemaining>0);reload();for(let i=0;i<275;i++)tick();
  assert.equal(app.state,'HUB');assert.equal(save.read().location,hub.id);
  assert.equal(app.progress.rawPercent,75);assert.equal(app.progress.status('decoder'),'available');
  assert.deepEqual(save.read().fragments,[...prior(['encoder']).fragments,'context-fragment']);
  assert.equal(messages.filter(s=>s==='phaseComplete').length,1);
  assert.equal(translate('ru','phaseComplete'),'Фаза кодирования завершена\nСектор DECODER открыт');
  assert.equal(translate('en','phaseComplete'),'ENCODER PHASE COMPLETE\nDECODER PHASE UNLOCKED');
  t.diagnostic('Scripted walkthrough including reloads, falls and rejected choices: '+Math.round(ticks*C.STEP)+' game seconds.');
  input.destroy();delete globalThis.window;
});

test('Both orders notify on the second sector only and leave DECODER without playable trials',()=>{
  for(const order of [['context','encoder'],['encoder','context']]){
    const messages=[],app=Object.assign(Object.create(SceneManager.prototype),{data:prior(),persist(){},notify:k=>messages.push(k)});
    app.setProgress();
    order.forEach((id,i)=>{
      for(const t of registry.sectors.get(id).trials)assert.ok(app.progress.completeTrial(t));
      assert.ok(app.progress.finishSector(id));assert.equal(app.progress.rawPercent,62.5+12.5*i);
      assert.equal(app.progress.status('decoder'),i?'available':'locked');
      assert.equal(messages.includes('phaseComplete'),Boolean(i));
    });
    assert.ok(!app.progress.finishSector(order[1]));assert.equal(messages.filter(s=>s==='phaseComplete').length,1);
  }
  assert.equal(registry.sectors.get('context').phase,'Encoder Phase');assert.ok(!registry.sectors.get('decoder').ready);
});

test('Every ghost supports two-way jumps with a fixed screen cursor and lens switches on solid ground',()=>{
  const l=levels.load('context-03');
  for(const g of l.ghosts)for(const dir of [-1,1])for(const inset of [28,40,48])for(const offset of [-8,8]){
    const x=dir===1?g.x-50-inset:g.x+g.width+50+inset-32;
    const p=new Player({x,y:588}),a=new AttentionSystem(),camera=new Camera();
    p.grounded=true;camera.snap(p,l);
    const cursor={x:center(g).x-camera.x+offset,y:center(g).y+offset};
    a.reset([g.type==='MATTER'?'MEMORY':'MATTER',g.type]);
    a.update(C.STEP,p,center(g),[g]);assert.ok(!g.isSolid);
    a.switchHead();
    const target=dir>0?g.x+16:g.x+g.width-48;
    for(let i=0;i<70;i++){
      a.update(C.STEP,p,{x:cursor.x+camera.x,y:cursor.y},[g]);
      if(i===0)assert.ok(g.isSolid);
      p.updatePhysics(C.STEP,{held:new Set((target-p.x)*dir>0?[dir>0?'KeyD':'KeyA']:[]),pressed:new Set(i?[]:['Space'])},l.solids);
      camera.update(C.STEP,p,l);
      if(p.grounded)break;
    }
    assert.ok(p.grounded&&p.y===g.y-32&&p.x>=g.x+8&&p.x+32<=g.x+g.width-8,g.id);
  }
});
