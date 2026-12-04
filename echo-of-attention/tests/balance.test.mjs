import assert from 'node:assert/strict';
import {attentionTest as config} from '../src/levels/attentionTest.js';
import {engineTest} from '../src/levels/engineTest.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {CheckpointSystem} from '../src/systems/CheckpointSystem.js';
import {GameEngine} from '../src/core/GameEngine.js';
import {Player} from '../src/entities/Player.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {Camera} from '../src/core/Camera.js';
import {CONFIG as C} from '../src/config.js';
const empty=()=>({held:new Set(),pressed:new Set()});
const lm=new LevelManager();lm.register(config);lm.register(engineTest);
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
function harness(){const e=Object.create(GameEngine.prototype);Object.assign(e,{levels:lm,input:{clear(){},consume:empty,pointer:{active:false}},attention:new AttentionSystem(),camera:new Camera(),particles:{reset(){},update(){}}});e.loadLevel(config.id);return e;}
function land(e,id){const s=e.levels.current.platforms.find(p=>p.id===id);e.player.respawn({x:s.x+40,y:s.y-32});e.update(C.STEP);}
test('Checkpoint activation requires a real landing, not proximity or flying over',()=>{const e=harness();const s=lm.current.platforms.find(p=>p.id==='a-end');e.player.respawn({x:s.x+40,y:s.y-100});e.update(C.STEP);assert.equal(lm.current.checkpointState.activeId,null);land(e,'a-end');assert.equal(lm.current.checkpointState.activeId,'before-b');});
test('Falls use checkpoint B, then C; returning does not downgrade progress',()=>{const e=harness();for(const [id,cp] of [['a-end','before-b'],['b-rest','b-rest'],['b-end','before-c'],['c-floor','c-lab'],['finish','finish']]){land(e,id);const spawn={...lm.current.checkpointState.spawn};e.player.y=1000;e.player.grounded=false;e.update(C.STEP);assert.equal(lm.current.checkpointState.activeId,cp);assert.equal(e.player.x,spawn.x);assert.equal(e.player.y,spawn.y);assert.equal(e.player.vy,0);assert.equal(e.attention.active,false);}land(e,'a-end');assert.equal(lm.current.checkpointState.activeId,'finish');});
test('R restart clears both checkpoints and restores original spawn',()=>{const e=harness();land(e,'b-end');e.restart();assert.equal(lm.current.checkpointState.activeId,null);assert.deepEqual(lm.current.checkpointState.spawn,config.spawn);assert.equal(e.player.x,config.spawn.x);assert.equal(e.player.y,config.spawn.y);});
test('Levels without checkpoints retain original respawn; ghosts rejected as checkpoints',()=>{const l=lm.load(engineTest.id);assert.deepEqual(l.checkpointState.spawn,engineTest.spawn);assert.equal(l.checkpointState.points.length,0);const a=lm.load(config.id);assert.throws(()=>new CheckpointSystem({...config,checkpoints:[{id:'invalid',platformId:'a-1'}]},a.platforms));});
test('Zone A retains exactly 400 px gap with three Matter ghosts and no permanent bridge',()=>{const l=lm.load(config.id),start=l.platforms.find(p=>p.id==='a-start'),end=l.platforms.find(p=>p.id==='a-end');assert.equal(end.x-start.x-start.width,400);const inside=l.platforms.filter(p=>p.x>=480&&p.x<880);assert.equal(inside.length,3);assert.ok(inside.every(p=>p.type==='MATTER'&&p.attentionDependent));});
test('B has safe rests after every ghost, with both heads still required',()=>{const l=lm.load(config.id);const b=l.platforms.filter(p=>p.id.startsWith('b-'));let run=0;for(const p of b){if(p.attentionDependent)run++;else{assert.ok(run<=1);run=0;assert.ok(p.width>=160);}}assert.ok(b.some(p=>p.type==='MATTER'));assert.ok(b.some(p=>p.type==='MEMORY'));});
// Conservative ballistic reach includes 5 extra coyote ticks and full Token width.
function maxGap(dy){let y=0,v=-12,t=0;do{v+=.6;y+=v;t++;}while((v<0||y<dy)&&t<180);return (t+5)*4+32;}
test('Permanent banks cannot bypass attention; Memory section cannot be skipped with Matter',()=>{const l=lm.load(config.id);for(const [fromId,toId] of [['a-start','a-end'],['a-end','b-rest'],['b-rest','b-end']]){const f=l.platforms.find(p=>p.id===fromId),t=l.platforms.find(p=>p.id===toId);assert.ok(t.x-f.x-f.width>maxGap(t.y-f.y));}const memory=l.platforms.filter(p=>['b-2'].includes(p.id));assert.ok(memory.every(p=>p.type==='MEMORY'));});
for(let i=0;i<config.route.length-1;i++){
  const fromId=config.route[i],toId=config.route[i+1];
  test(`Landing margin and launch window ${fromId} → ${toId}`,()=>{
    const l=lm.load(config.id),f=l.platforms.find(p=>p.id===fromId),t=l.platforms.find(p=>p.id===toId);
    const target=Math.max(t.x+16,Math.min(t.x+t.width-48,f.x+f.width+50));
    for(const [aimX,aimY] of [[0,0],[20,0],[-20,0],[0,20],[0,-20]]){
    let streak=0,best=0;
    for(let x=Math.max(f.x+8,target-220);x<=Math.min(f.x+f.width-40,target+100);x+=4){
      const p=new Player({x,y:f.y-32});p.grounded=true;
      const a=new AttentionSystem();a.reset(config.availableHeads);a.activeHead=t.type??'MATTER';let landed=false;
      for(let step=0;step<100;step++){
        a.update(C.STEP,p,{x:t.x+t.width/2+aimX,y:t.y+t.height/2+aimY},l.platforms);
        const frame=empty();if(step===0)frame.pressed.add('Space');if(p.x<target-2)frame.held.add('KeyD');else if(p.x>target+2)frame.held.add('KeyA');
        p.updatePhysics(C.STEP,frame,l.solids);
        if(p.grounded){landed=Math.abs(p.y+32-t.y)<1e-6&&p.x>=t.x+8&&p.x+32<=t.x+t.width-8;break;}
        if(p.y>config.killY)break;
      }
      streak=landed?streak+1:0;best=Math.max(best,streak);
    }
    assert.ok(best>=7,`Need 24 px continuous launch window with 8 px full-body landing margin; got ${(best-1)*4}, aim ${aimX},${aimY}`);
    }
  });
}
test('Next mandatory ghost can be activated before jumping across a 24 px standing window',()=>{
  for(let i=0;i<config.route.indexOf('c-floor');i++){
    const l=lm.load(config.id),from=l.platforms.find(p=>p.id===config.route[i]),to=l.platforms.find(p=>p.id===config.route[i+1]);
    if(!to?.attentionDependent)continue;
    for(let inset=40;inset<=64;inset+=4){
      const p=new Player({x:from.x+from.width-inset,y:from.y-32});const a=new AttentionSystem();a.reset([to.type]);
      for(const [dx,dy] of [[0,0],[20,0],[-20,0],[0,20],[0,-20]]){
        a.update(C.STEP,p,{x:to.x+to.width/2+dx,y:to.y+to.height/2+dy},l.platforms);
        assert.ok(to.isSolid,`${from.id} -> ${to.id}, inset ${inset}, cursor ${dx},${dy}`);
      }
    }
  }
});
test('Every safe bank remains solid through arbitrary head changes and 10 seconds without attention',()=>{
  const l=lm.load(config.id);for(const platform of l.permanent){const p=new Player({x:platform.x+(platform.width-32)/2,y:platform.y-32}),a=new AttentionSystem();a.reset(config.availableHeads);
    for(let i=0;i<600;i++){if(i%30===0)a.switchHead();a.update(C.STEP,p,null,l.platforms);p.updatePhysics(C.STEP,empty(),l.solids);assert.equal(p.y,platform.y-32);assert.ok(p.grounded);assert.ok(platform.isSolid);}
  }
});
console.log(`${count} balance checks passed`);
