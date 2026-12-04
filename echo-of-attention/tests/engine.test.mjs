import assert from 'node:assert/strict';
import {InputManager} from '../src/core/InputManager.js';
import {Player} from '../src/entities/Player.js';
import {Camera} from '../src/core/Camera.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {CONFIG as C} from '../src/config.js';
import {engineTest} from '../src/levels/engineTest.js';
const floor={x:0,y:200,width:500,height:100};
const input=(held=[],pressed=[])=>({held:new Set(held),pressed:new Set(pressed)});
const tick=(p,i=input(),solids=[floor])=>p.updatePhysics(C.STEP,i,solids);
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
test('Constants and dimensions',()=>{const p=new Player({x:0,y:0});assert.equal(p.width,32);assert.equal(p.height,32);assert.equal(C.STEP,1/60);tick(p,input(['KeyD']),[]);assert.equal(p.x,4);assert.equal(p.vy,.6);});
test('Landing stays stable for 600 ticks',()=>{const p=new Player({x:50,y:0});for(let i=0;i<600;i++)tick(p);assert.equal(p.y,168);assert.equal(p.vy,0);assert.equal(p.grounded,true);});
test('Space edge jumps once; held Space cannot autojump',()=>{const p=new Player({x:50,y:168});tick(p);tick(p,input(['Space'],['Space']));assert.equal(p.vy,-11.4);for(let i=0;i<120;i++)tick(p,input(['Space']));assert.equal(p.y,168);assert.ok(p.grounded);});
test('Airborne press cannot double jump',()=>{const p=new Player({x:50,y:168});tick(p);tick(p,input([],['Space']));tick(p);const v=p.vy;tick(p,input([],['Space']));assert.equal(p.vy,v+.6);});
test('Horizontal collision from both sides',()=>{const wall={x:100,y:0,width:20,height:200};const p=new Player({x:67,y:30});tick(p,input(['KeyD']),[wall]);assert.equal(p.x,68);assert.equal(p.vx,0);p.respawn({x:121,y:30});tick(p,input(['KeyA']),[wall]);assert.equal(p.x,120);});
test('Head collision',()=>{const p=new Player({x:50,y:100});p.vy=-12;tick(p,input(),[{x:0,y:70,width:200,height:24}]);assert.equal(p.y,94);assert.equal(p.vy,0);assert.ok(!p.grounded);});
test('Fast fall cannot tunnel through thin platforms',()=>{const p=new Player({x:50,y:0});p.vy=500;tick(p,input(),[{x:0,y:200,width:200,height:2}]);assert.equal(p.y,168);assert.ok(p.grounded);});
test('Coyote jump within 80 ms',()=>{const p=new Player({x:50,y:168});tick(p);for(let i=0;i<3;i++)tick(p,input(),[]);tick(p,input([],['Space']),[]);assert.equal(p.vy,-11.4);});
test('Coyote expires',()=>{const p=new Player({x:50,y:168});tick(p);for(let i=0;i<7;i++)tick(p,input(),[]);tick(p,input([],['Space']),[]);assert.ok(p.vy>0);});
test('Buffered jump triggers on landing',()=>{const p=new Player({x:50,y:150});p.vy=8;tick(p,input([],['Space']));tick(p);tick(p);assert.equal(p.vy,-12);assert.ok(!p.grounded);});
test('Expired jump buffer does not trigger on landing',()=>{const p=new Player({x:50,y:0});tick(p,input([],['Space']));for(let i=0;i<90;i++)tick(p);assert.ok(p.grounded);});
test('Camera bounds and scaled mouse transformation',()=>{const c=new Camera();const l={width:3400};c.snap({x:0,width:32},l);assert.equal(c.x,0);c.snap({x:3390,width:32},l);assert.equal(c.x,2120);const point=c.screenToWorld(330,200,{getBoundingClientRect:()=>({left:10,top:20,width:640,height:360})},100);assert.deepEqual(point,{x:740,y:360});});
test('Level reload is independent and IDs are validated',()=>{const lm=new LevelManager();lm.register(engineTest);lm.load(engineTest.id);lm.current.solids[0].x=42;lm.load(engineTest.id);assert.equal(lm.current.solids[0].x,0);assert.throws(()=>lm.register(engineTest));assert.throws(()=>lm.load('missing'));lm.unload();assert.equal(lm.current,null);});
test('Query normalized; zero vector remains finite',()=>{const a=new AttentionSystem(),p=new Player({x:0,y:0});a.update(C.STEP,p,{x:16,y:26});assert.deepEqual(a.queryDirection,{x:0,y:1});a.update(C.STEP,p,{x:16,y:16});assert.ok(Number.isFinite(a.queryDirection.x));});
test('Engine update order and fall respawn',()=>{const order=[];const p=new Player({x:0,y:900});const engine={input:{consume:()=>{order.push('input');return input();},pointer:{active:false}},attention:{update:()=>order.push('attention'),reset:()=>{}},player:p,levels:{current:{...engineTest,solids:[],entities:[{update:()=>order.push('entities')}]}},camera:{snap:()=>{},update:()=>order.push('camera')}};const physics=p.updatePhysics.bind(p);p.updatePhysics=(...args)=>{order.push('physics');physics(...args);};GameEngine.prototype.update.call(engine,C.STEP);assert.deepEqual(order,['input','attention','entities','physics','attention','camera']);assert.equal(p.x,engineTest.spawn.x);assert.equal(p.y,engineTest.spawn.y);});
test('start guard schedules only one RAF; restart schedules none',()=>{let scheduled=0;globalThis.requestAnimationFrame=()=>++scheduled;const e={running:false,frame:()=>{}};GameEngine.prototype.start.call(e);GameEngine.prototype.start.call(e);assert.equal(scheduled,1);let loaded;GameEngine.prototype.restart.call({levels:{current:{id:'test'}},loadLevel:id=>loaded=id});assert.equal(loaded,'test');assert.equal(scheduled,1);});
test('Physical keyboard codes, Space prevention, repeats and clear',()=>{
  globalThis.window=new EventTarget();const canvas=new EventTarget();const manager=new InputManager(canvas);
  const key=(type,code,repeat=false)=>{const event=new Event(type,{cancelable:true});Object.assign(event,{code,repeat,key:'ф'});window.dispatchEvent(event);return event;};
  key('keydown','KeyA');assert.ok(manager.consume().held.has('KeyA'));
  assert.ok(key('keydown','Space').defaultPrevented);assert.ok(manager.consume().pressed.has('Space'));
  key('keydown','Space',true);assert.ok(!manager.consume().pressed.has('Space'));
  key('keyup','Space');key('keydown','Space');assert.ok(manager.consume().pressed.has('Space'));
  manager.clear();assert.equal(manager.held.size,0);assert.equal(manager.pending.size,0);manager.destroy();
});
test('Pause clears input and clock without scheduling RAF',()=>{
  let cleared=false,notified=false;const engine={input:{clear:()=>cleared=true},accumulator:1,lastTime:100,player:new Player({x:0,y:0}),camera:{x:42,previousX:0},onPause:v=>notified=v};
  GameEngine.prototype.setPaused.call(engine,true);assert.ok(cleared&&notified&&engine.paused);assert.equal(engine.accumulator,0);assert.equal(engine.lastTime,null);assert.equal(engine.camera.previousX,42);
});
test('Long frame is capped to at most 15 physical steps',()=>{
  let steps=0,renders=0;const engine={running:true,lastTime:0,fps:60,input:{take:()=>false},paused:false,accumulator:0,update:()=>steps++,camera:{interpolated:()=>0},renderer:{render:()=>renders++},frame:()=>{}};
  GameEngine.prototype.frame.call(engine,10000);assert.ok(steps<=15&&steps>=14);assert.equal(renders,1);
});
console.log(`${count} checks passed`);
