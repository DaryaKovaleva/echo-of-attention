import assert from 'node:assert/strict';
import {InputManager} from '../src/core/InputManager.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {drawGhost} from '../src/rendering/AttentionOverlay.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {Player} from '../src/entities/Player.js';
import {Platform} from '../src/entities/Platform.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {attentionTest} from '../src/levels/attentionTest.js';
import {AttentionParticles} from '../src/rendering/AttentionParticles.js';
import {resolveMaterialization,intersects} from '../src/systems/DynamicCollision.js';
import {CONFIG as C,ATTENTION as A} from '../src/config.js';
const input=(held=[],pressed=[])=>({held:new Set(held),pressed:new Set(pressed)});
const center=s=>({x:s.x+s.width/2,y:s.y+s.height/2});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);
let checks=0;const test=(name,fn)=>{fn();checks++;console.log('PASS '+name);};
const ghost=(x,y,type='MATTER',width=80)=>new Platform({id:'test',x,y,width,height:20,type,attentionDependent:true});
for(const [d,angle,type,expected,solid] of [[60,1,'MATTER',.8,true],[150,1,'MATTER',.5,false],[300,1,'MATTER',0,false],[60,.5,'MATTER',.4,false],[60,1,'MEMORY',0,false]]){
  test(`Formula d=${d} angle=${angle} type=${type}`,()=>{const p=new Player({x:-16,y:-16}),s=ghost(d-40,-10,type),a=new AttentionSystem();a.update(C.STEP,p,{x:100*angle,y:100*Math.sqrt(1-angle*angle)},[s]);near(s.effectiveWeight,expected);assert.equal(s.isSolid,solid);});
}
test('Strict threshold on either side of 150, no epsilon',()=>{const a=new AttentionSystem(),p=new Player({x:-16,y:-16});for(const d of [149.999999,150,150.000001]){const s=ghost(d-40,-10);a.update(C.STEP,p,{x:200,y:0},[s]);assert.equal(s.isSolid,d<150);}});
test('Zero Query, missing pointer, zero Key, behind player',()=>{const a=new AttentionSystem(),p=new Player({x:-16,y:-16}),s=ghost(20,-10);for(const pointer of [{x:0,y:0},null,{x:-100,y:0}]){a.update(C.STEP,p,pointer,[s]);assert.equal(s.effectiveWeight,0);assert.ok(!s.isSolid);}const same=ghost(-40,-10);a.update(C.STEP,p,{x:100,y:0},[same]);assert.equal(same.weight,0);assert.ok(Number.isFinite(same.angleFactor));});
test('Single and dual lens configuration; incompatible weight zero',()=>{const a=new AttentionSystem();a.switchHead();assert.equal(a.activeHead,'MATTER');a.reset(['MATTER','MEMORY']);a.switchHead();assert.equal(a.activeHead,'MEMORY');const p=new Player({x:0,y:0}),s=ghost(30,40);a.update(C.STEP,p,center(s),[s]);assert.equal(s.weight>0,true);assert.equal(s.effectiveWeight,0);a.switchHead();assert.equal(a.activeHead,'MATTER');});
test('Permanent platforms stay solid without pointer or matching head',()=>{const a=new AttentionSystem(),s=new Platform({id:'floor',x:0,y:200,width:300,height:100});a.reset(['MEMORY']);a.update(C.STEP,new Player({x:0,y:0}),null,[s]);assert.ok(s.isSolid);});
test('Land on an activated ghost, then remove support immediately',()=>{const a=new AttentionSystem(),s=ghost(0,200),p=new Player({x:20,y:100});for(let i=0;i<30;i++){a.update(C.STEP,p,center(s),[s]);p.updatePhysics(C.STEP,input(),s.isSolid?[s]:[]);}assert.equal(p.y,168);assert.ok(p.grounded);a.update(C.STEP,p,null,[s]);p.updatePhysics(C.STEP,input(),s.isSolid?[s]:[]);assert.ok(p.y>168);assert.ok(!p.grounded);assert.ok(!s.isSolid);assert.ok(p.coyote>0);});
test('Switch head on support; coyote jump does not retain collision',()=>{const a=new AttentionSystem();a.reset(['MATTER','MEMORY']);const s=ghost(0,200),p=new Player({x:20,y:168});a.update(C.STEP,p,center(s),[s]);p.updatePhysics(C.STEP,input(),[s]);a.switchHead();a.update(C.STEP,p,center(s),[s]);p.updatePhysics(C.STEP,input([],['Space']),s.isSolid?[s]:[]);assert.equal(s.isSolid,false);assert.equal(p.vy,-11.4);});
test('Materialization overlap resolves to previous side, up/down/left/right',()=>{const s=ghost(100,100);s.isSolid=true;for(const c of [{x:120,y:80,px:120,py:60},{x:120,y:110,px:120,py:125},{x:80,y:95,px:60,py:95},{x:170,y:95,px:185,py:95}]){const p=new Player(c);p.previousX=c.px;p.previousY=c.py;const before={x:p.x,y:p.y};assert.ok(resolveMaterialization(p,[s]));assert.ok(!intersects(p,s));assert.ok(Math.hypot(p.x-before.x,p.y-before.y)<=A.MAX_CORRECTION);for(let i=0;i<20;i++)assert.ok(resolveMaterialization(p,[s]));}});
test('Deep overlap uses shortest free face, avoiding adjacent solids',()=>{const p=new Player({x:120,y:95}),s=ghost(100,100);const floor=new Platform({id:'f',x:0,y:130,width:300,height:100});assert.ok(resolveMaterialization(p,[s,floor]));assert.ok(!intersects(p,s));assert.ok(!intersects(p,floor));});
test('Appearance beside Token does not displace it',()=>{const p=new Player({x:67,y:100});const s=ghost(100,100);assert.ok(resolveMaterialization(p,[s]));assert.equal(p.x,67);assert.equal(p.y,100);});
test('Particle pool stays at 48 and retains identities',()=>{const ps=new AttentionParticles(),original=[...ps.pool];for(let i=0;i<20000;i++)ps.update(C.STEP);assert.equal(ps.pool.length,48);ps.pool.forEach((p,i)=>assert.equal(p,original[i]));});
test('Held physical KeyE switches once through real engine update',()=>{
  globalThis.window=new EventTarget();const inputManager=new InputManager(new EventTarget());
  const lm=new LevelManager();lm.register(attentionTest);const level=lm.load(attentionTest.id);
  const engine={input:inputManager,levels:lm,attention:new AttentionSystem(),player:new Player(level.spawn),camera:{update:()=>{}}};engine.attention.reset(level.availableHeads);
  const key=(repeat)=>{const event=new Event('keydown');Object.assign(event,{code:'KeyE',key:'у',repeat});window.dispatchEvent(event);};
  key(false);GameEngine.prototype.update.call(engine,C.STEP);assert.equal(engine.attention.activeHead,'MEMORY');
  for(let i=0;i<10;i++){key(true);GameEngine.prototype.update.call(engine,C.STEP);}assert.equal(engine.attention.activeHead,'MEMORY');
  const up=new Event('keyup');Object.assign(up,{code:'KeyE'});window.dispatchEvent(up);key(false);GameEngine.prototype.update.call(engine,C.STEP);assert.equal(engine.attention.activeHead,'MATTER');inputManager.destroy();
});
test('Renderer uses the same isSolid for dashed or solid surface',()=>{
  const s=ghost(0,100);let dashes=[];let surfaceLines=0;
  const ctx={save(){},restore(){},fillRect(){},setLineDash(v){dashes.push(v);},strokeRect(){},beginPath(){},moveTo(){},lineTo(){surfaceLines++;},stroke(){}};
  drawGhost(ctx,s);assert.deepEqual(dashes[0],[5,4]);assert.equal(surfaceLines,0);
  s.isSolid=true;dashes=[];drawGhost(ctx,s);assert.deepEqual(dashes[0],[]);assert.equal(surfaceLines,1);
});
// Exhaustive small launch-position search uses real attention and Player physics.
// This verifies jump segments with ideal mouse tracking, not human playability.
const lm=new LevelManager();lm.register(attentionTest);
for(let index=0;index<attentionTest.route.length-1;index++){
  const fromId=attentionTest.route[index],toId=attentionTest.route[index+1];
  test(`Route ${fromId} → ${toId}`,()=>{
    let passed=false;
    const l=lm.load(attentionTest.id),from=l.platforms.find(s=>s.id===fromId),to=l.platforms.find(s=>s.id===toId);
    const targetX=Math.max(to.x+8,Math.min(to.x+to.width-40,from.x+from.width+60));
    for(let launch=Math.max(from.x+4,Math.min(from.x+from.width-36,targetX-120))-48;launch<=Math.min(from.x+from.width-16,targetX+60);launch+=4){
      if(launch<from.x||launch>from.x+from.width-16)continue;
      const p=new Player({x:launch,y:from.y-32});p.grounded=true;
      const a=new AttentionSystem();a.reset(['MATTER','MEMORY']);a.activeHead=to.type??'MATTER';
      for(let tick=0;tick<95;tick++){
        a.update(C.STEP,p,center(to),l.platforms);
        const direction=p.x<targetX-2?'KeyD':p.x>targetX+2?'KeyA':null;
        p.updatePhysics(C.STEP,input(direction?[direction]:[],tick===0?['Space']:[]),l.solids);
        if(p.grounded&&Math.abs(p.y+32-to.y)<1e-8&&p.x+32>to.x&&p.x<to.x+to.width){passed=true;break;}
        if(p.y>attentionTest.killY||p.collisionBlocked)break;
      }
      if(passed)break;
    }
    assert.ok(passed,`No scripted jump found: ${fromId} -> ${toId}`);
  });
}
console.log(`${checks} attention checks passed`);
