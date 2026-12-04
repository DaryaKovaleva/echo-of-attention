import assert from 'node:assert/strict';
import test from 'node:test';
import {GameEngine} from '../src/core/GameEngine.js';
import {SceneManager} from '../src/core/SceneManager.js';
import {Camera} from '../src/core/Camera.js';
import {LevelManager} from '../src/levels/LevelManager.js';
import {AttentionSystem} from '../src/systems/AttentionSystem.js';
import {Player} from '../src/entities/Player.js';
import {CONFIG as C} from '../src/config.js';
import {attentionTrials} from '../src/levels/attention.js';
import {hub} from '../src/levels/hub.js';
import {SaveManager} from '../src/persistence/SaveManager.js';
import {registry,newProgress} from '../src/campaign/Registry.js';

const frame=(held=[],pressed=[])=>({held:new Set(held),pressed:new Set(pressed)});
const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
const levels=new LevelManager();
levels.register(hub);attentionTrials.forEach(t=>registry.attachTrial(t.id,t,levels));
function prior(sectors){
  const p=newProgress();p.restoredSectors=[...sectors];p.fragments=sectors.map(s=>s+'-fragment');
  p.completedTrials=sectors.flatMap(s=>registry.sectors.get(s).trials);
  return p;
}
const poses=[[290,604,0,-1],[1033,604,.83,-.67],[1896,604,0,-1],[2749,552,-.84,-.55]];
function harness(data,storage=new Map()){
  const input={pointer:{},clear(){this.next=frame();},consume(){return this.next;},take(key){return this.next.pressed.delete(key);}};
  const engine=Object.assign(Object.create(GameEngine.prototype),{levels,input,attention:new AttentionSystem(),
    camera:new Camera(),canvas:{getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720})},particles:{reset(){},update(){}}});
  const save=new SaveManager(registry,{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)});
  const app=Object.assign(Object.create(SceneManager.prototype),{data,save,engine,technical:false,demo:null,
    settings:{language:'ru'},hudTime:0,notify(){},updateHUD(){},setScene(v){this.state=v;},
    persist(){assert.equal(save.write(this.data),true);}});
  app.setProgress();engine.app=app;
  function tick(aim=null,held=[],pressed=[]){
    engine.renderCameraX=engine.camera.x;
    input.pointer=aim?{active:true,x:aim.x-engine.renderCameraX,y:aim.y}:{active:false};
    input.next=frame(held,pressed);engine.update(C.STEP);
  }
  function walk(x,aim=null){
    for(let n=0;n<1400&&Math.abs(engine.player.x-x)>2;n++)tick(aim,engine.player.x<x?['KeyD']:['KeyA']);
    assert.ok(Math.abs(engine.player.x-x)<=2,'walking to '+x+' from '+engine.player.x);
    tick(aim);assert.ok(engine.player.grounded);
  }
  function jump(x,y,aim=null){
    for(let i=0;i<75;i++){
      tick(aim,engine.player.x<x-2?['KeyD']:[],i===0?['Space']:[]);
      if(engine.player.grounded)break;
    }
    assert.ok(engine.player.grounded&&Math.abs(engine.player.x-x)<=2,'landing at '+x+' from '+engine.player.x);
    assert.equal(engine.player.y,y-32);
  }
  function enterPortal(x){walk(x-16);tick(null,[],['KeyF']);}
  return {data,save,storage,engine,app,tick,walk,jump,enterPortal};
}

test('Four sync groups have simultaneous physical Matter plates across a 24 px stance and 20 degree aim window',t=>{
  const l=levels.load('attention-02'),a=new AttentionSystem(),player=new Player(l.spawn);
  assert.deepEqual([...l.objects.syncGroups.values()].map(g=>g.length),[2,2,3,3]);
  let minimum=1;
  for(const [i,g] of [...l.objects.syncGroups.values()].entries()){
    const [x,y,qx,qy]=poses[i];
    for(let off=-12;off<=12;off++)for(let deg=-10;deg<=10;deg++){
      player.respawn({x:x+off-16,y:y-16});
      const angle=Math.atan2(qy,qx)+deg*Math.PI/180,ux=Math.cos(angle),uy=Math.sin(angle);
      a.update(C.STEP,player,{x:x+off+ux*250,y:y+uy*250},l.attentionTargets);
      for(const node of g){
        const target=center(node),dx=target.x-x-off,dy=target.y-y,d=Math.hypot(dx,dy);
        const computed=Math.max(0,1-d/300)*Math.max(0,(dx*ux+dy*uy)/d);
        assert.ok(Math.abs(node.effectiveWeight-computed)<1e-12&&computed>.5);
        minimum=Math.min(minimum,computed);
        const plate=l.ghosts.find(p=>center(p).x===target.x&&center(p).y===target.y);
        assert.ok(plate&&l.solids.includes(plate));
      }
    }
    // Left-only and right-only exposures never combine over time.
    const covered=new Set();
    for(let pos=x-125;pos<=x+125;pos+=5){
      player.respawn({x:pos-16,y:y-16});
      for(let angle=-Math.PI;angle<0;angle+=.15){
        a.update(C.STEP,player,{x:pos+200*Math.cos(angle),y:y+200*Math.sin(angle)},l.attentionTargets);
        const partial=g.filter(n=>n.focused);
        if(partial.length===g.length)continue;
        partial.forEach(n=>covered.add(n.id));l.objects.update(C.STEP,player,frame());
      }
    }
    assert.equal(covered.size,g.length);assert.ok(g.every(n=>!n.activated));
    player.respawn({x:x-16,y:y-16});a.reset(['MATTER','MEMORY']);a.switchHead();
    a.update(C.STEP,player,{x:x+qx*200,y:y+qy*200},l.attentionTargets);l.objects.update(C.STEP,player,frame());
    assert.ok(g.every(n=>!n.activated));a.switchHead();
    a.update(C.STEP,player,{x:x+qx*200,y:y+qy*200},l.attentionTargets);l.objects.update(C.STEP,player,frame());
    assert.ok(g.every(n=>n.activated));a.update(C.STEP,player,null,l.attentionTargets);l.objects.update(C.STEP,player,frame());
    assert.ok(l.ghosts.every(p=>!p.isSolid));assert.ok(l.objects.bridges[i].isSolid);
  }
  t.diagnostic('Minimum effective weight over 2,100 group poses: '+minimum.toFixed(5));
});

test('Chain prerequisites, missing deck collisions, restart and unlocked Memory after a fall',()=>{
  const d=prior(['input']);d.completedTrials.push('multi-head-02');d.memoryUnlocked=true;
  const s=harness(d);s.app.enterTrial('attention-01');const l=levels.current,m=l.objects;
  assert.deepEqual(m.nodes.filter(n=>m.nodeReady(n)),[m.nodes[0]]);
  s.walk(366);
  for(let i=0;i<100&&s.engine.player.x>300;i++)s.tick(null,['KeyD']);
  assert.equal(s.engine.player.x,l.checkpointState.spawn.x);
  assert.deepEqual(s.engine.attention.availableHeads,['MATTER','MEMORY']);
  const b=m.bridges[0];assert.ok(!l.solids.includes(b));
  s.walk(center(m.nodes[0]).x-16);s.tick(center(m.nodes[0]));s.walk(b.x+84);
  for(let i=0;i<120;i++)s.tick(null,[],i===0?['KeyE']:[]);
  assert.ok(s.engine.player.grounded&&b.isSolid);assert.equal(s.engine.player.y,b.y-32);
  s.engine.input.next=frame([],['KeyR']);s.app.controls();
  assert.ok(levels.current.objects.bridges.every(p=>!p.isSolid));
  assert.equal(s.save.read().checkpoint,null);assert.equal(s.save.read().objectStates['attention-01'],undefined);
});

function playSector(initial,interrupt=false){
  let s=initial;
  function resume(){
    const cp=levels.current.checkpointState.activeId;
    s=harness(s.save.read(),s.storage);s.app.continueGame();assert.equal(levels.current.checkpointState.activeId,cp);
  }
  s.enterPortal(hub.portals.find(p=>p.id==='attention').x);
  assert.equal(levels.current.id,'attention-01');assert.ok(levels.current.objects.nodes.every(n=>!n.activated));
  for(let i=0;i<6;i++){
    let l=levels.current;const n=l.objects.nodes[i],b=l.objects.bridges[i];
    s.walk(center(n).x-16);s.tick(center(n));assert.ok(n.activated&&b.isSolid);
    s.walk(b.x+b.width-42);
    const next=l.checkpointState.points[i+1].platform;
    if(next.y<b.y)s.jump(next.x+50,next.y);
    else s.walk(next.x+50);
    assert.equal(l.checkpointState.activeIndex,i+1);
    if(interrupt&&i===3){resume();l=levels.current;assert.ok(l.objects.bridges.slice(0,4).every(p=>l.solids.includes(p)));}
  }
  s.enterPortal(levels.current.exitPortal.x);assert.equal(levels.current.id,'attention-02');
  for(let i=0;i<4;i++){
    const [x,y,dx,dy]=poses[i];
    if(i===3){
      const p=levels.current.platforms.find(p=>p.id.endsWith('-terrace'));
      s.walk(p.x-62);s.jump(p.x+60,p.y);
    }
    s.walk(x-16);assert.equal(s.engine.player.y+16,y);
    s.tick({x:x+dx*220,y:y+dy*220});assert.ok(levels.current.objects.bridges[i].isSolid);
    const b=levels.current.objects.bridges[i];s.walk(b.x+b.width+48);
    if(interrupt&&i===1){resume();assert.ok(levels.current.objects.bridges[i].isSolid);}
  }
  s.enterPortal(levels.current.exitPortal.x);assert.equal(levels.current.id,'attention-03');
  for(let i=0;i<3;i++){
    const l=levels.current,m=l.objects,n=m.nodes[i],shield=m.shields[i],g=l.ghosts[i],base=i*1120;
    s.walk(base+260);assert.ok(!m.pulses[i].disabled);
    // Cross during the visible warning or intercept the pulse at the barrier.
    const pulse=m.pulses[i];
    for(let j=0;j<340&&pulse.active;j++)s.tick(center(shield));
    s.walk(base+580,center(shield));s.walk(base+680,center(n));
    assert.ok(n.activated&&pulse.disabled&&!pulse.active&&!pulse.warning);
    s.walk(base+850);s.tick(center(g));assert.ok(l.solids.includes(g));s.tick();
    assert.ok(!l.solids.includes(g));s.jump(g.x+28,g.y,center(g));
    s.walk(g.x+g.width-40,center(g));
    const next=l.checkpointState.points[(i+1)*2].platform;
    s.jump(next.x+40,next.y,center(g));assert.equal(l.checkpointState.activeIndex,(i+1)*2);
    if(interrupt&&i===1){resume();assert.ok(levels.current.objects.pulses[1].disabled);}
  }
  const core=levels.current.objects.processors[0];s.walk(center(core).x-16);s.tick(center(core));
  assert.ok(!core.activated);s.tick(center(core),[],['KeyF']);assert.ok(core.activated);
  if(interrupt)resume();
  for(let i=0;i<130;i++)s.tick();
  assert.ok(s.app.sectorBannerRemaining>0&&levels.current.objects.processors[0].recovered);
  if(interrupt){resume();assert.ok(s.app.sectorBannerRemaining>0);}
  s.app.frame(5);assert.equal(s.save.read().location,hub.id);return s;
}

test('Full physical campaign and replay, saves, checkpoints and one reward in different sector orders',()=>{
  for(const sectors of [['input','embedding'],['input']]){
    let s=harness(prior(sectors));s.app.enterHub();s=playSector(s,true);
    const data=s.save.read(),percent=(sectors.length+1)*12.5;
    assert.equal(s.app.progress.rawPercent,percent);
    assert.deepEqual(data.restoredSectors,[...sectors,'attention']);
    assert.equal(data.fragments.at(-1),'attention-fragment');
    assert.equal(data.trialId,null);
    for(const id of ['encoder','context'])assert.equal(s.app.progress.status(id),'locked');
    s=playSector(s);assert.deepEqual(s.save.read().completedTrials,data.completedTrials);
    assert.deepEqual(s.save.read().fragments,data.fragments);assert.equal(s.app.progress.rawPercent,percent);
  }
});

test('Each shield intercepts moving pulses, hits cause checkpoint respawn and repair disables subsequent cycles',()=>{
  const s=harness(prior(['input']));s.app.enterTrial('attention-03');
  const l=levels.current,m=l.objects;
  for(let i=0;i<3;i++){
    const start=l.checkpointState.points[i*2].platform,shield=m.shields[i],pulse=m.pulses[i];
    s.engine.player.respawn({x:center(start).x-16,y:start.y-32});s.tick();
    assert.equal(l.checkpointState.activeIndex,i*2);
    s.engine.player.respawn({x:pulse.path[0].x-16,y:start.y-32});
    pulse.elapsed=pulse.warningDuration-C.STEP/2;s.tick();
    assert.equal(s.engine.player.x,l.checkpointState.spawn.x);
    s.engine.player.respawn({x:shield.x-96,y:start.y-32});
    let blocked=false;
    for(let j=0;j<650;j++){
      s.tick(center(shield));if(pulse.blockedCycle===pulse.cycle){blocked=true;break;}
    }
    assert.ok(blocked&&shield.active);assert.ok(!l.solids.includes(shield));
    const node=m.nodes[i];s.engine.player.respawn({x:node.x,y:start.y-32});s.tick(center(node));
    for(let j=0;j<650;j++){s.tick();assert.ok(pulse.disabled&&!pulse.warning&&!pulse.active);}
  }
});

test('Cascade jumps allow 24 px launch windows and 20 px pointer offsets on every crossing',()=>{
  const l=levels.load('attention-03'),m=l.objects,a=new AttentionSystem();
  for(const n of m.nodes)m.activateNode(n);
  m.update(C.STEP,new Player(l.spawn),frame());
  for(const [i,g] of l.ghosts.entries()){
    const before=l.checkpointState.points[2*i+1].platform,after=l.checkpointState.points[2*i+2].platform;
    for(const [from,to] of [[before,g],[g,after]])for(let inset=40;inset<=64;inset+=4){
      for(const [dx,dy] of [[0,0],[20,0],[-20,0],[0,20],[0,-20]]){
        const aim={x:center(g).x+dx,y:center(g).y+dy};
        const p=new Player({x:from.x+from.width-inset,y:from.y-32});p.grounded=true;
        a.update(C.STEP,p,aim,l.attentionTargets);assert.ok(g.isSolid);
        for(let j=0;j<80;j++){
          const input=frame(p.x<to.x+28?['KeyD']:[],j===0?['Space']:[]);
          a.update(C.STEP,p,aim,l.attentionTargets);m.update(C.STEP,p,input);p.updatePhysics(C.STEP,input,l.solids);
          if(p.grounded)break;
        }
        assert.ok(p.grounded&&p.y===to.y-32&&p.x>=to.x+8&&p.x+32<=to.x+to.width-8,to.id);
      }
    }
  }
});
