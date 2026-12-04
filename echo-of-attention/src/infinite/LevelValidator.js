import {LevelManager} from '../levels/LevelManager.js';
import {AttentionSystem} from '../systems/AttentionSystem.js';
import {Player} from '../entities/Player.js';
import {CONFIG as C} from '../config.js';
import {intersects} from '../systems/DynamicCollision.js';

const center=o=>({x:o.x+o.width/2,y:o.y+o.height/2});
const requireRoute=(ok,message)=>{if(!ok)throw Error(message);};
const on=(p,s)=>p.grounded&&p.y+p.height===s.y&&p.x>=s.x&&p.x+p.width<=s.x+s.width;

// Recover the shortest period demonstrated at least twice on the sign.
function readCycle(prefix,count){
  for(let n=1;n<=prefix.length/2;n++)
    if(prefix.every((v,i)=>v===prefix[i%n]))
      return Array.from({length:count},(_,i)=>prefix[(prefix.length+i)%n]);
  throw Error('Incomplete cycle clue');
}

// A constructive witness for this generator's corridor grammar. The verifier
// drives a separate world using the same fixed-step systems as GameEngine.
// It never teleports across gaps or sets a solved flag.
function traverse(config,onInput){
  const levels=new LevelManager();levels.register(config);
  const l=levels.load(config.id),m=l.objects,p=new Player(l.spawn);
  const attention=new AttentionSystem();attention.reset(l.availableHeads);
  let frames=0,jumps=0,interactions=0;
  const ids=new Set(l.platforms.map(s=>s.id));
  requireRoute(ids.size===l.platforms.length,'Duplicate support');
  requireRoute(Number.isFinite(l.width)&&l.width>=C.WIDTH&&l.platforms.every(s=>
    s.x>=0&&s.x+s.width<=l.width&&s.width>=p.width&&s.height>0&&s.y>0&&s.y<l.killY),'Invalid world bounds');
  function safeSpawn(x,y,bank){
    const box={x,y,width:p.width,height:p.height};
    requireRoute(bank&&!bank.attentionDependent&&y+p.height===bank.y&&x>=bank.x+8&&x+p.width<=bank.x+bank.width-8,'Unsafe spawn');
    requireRoute(!m.gates.some(g=>intersects(box,g.blocker)),'Gate at spawn');
    for(const pulse of m.pulses)for(let i=1;i<pulse.path.length;i++){
      const a=pulse.path[i-1],b=pulse.path[i],dx=b.x-a.x,dy=b.y-a.y;
      const pos=center(box),u=Math.max(0,Math.min(1,((pos.x-a.x)*dx+(pos.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      requireRoute(Math.hypot(pos.x-a.x-dx*u,pos.y-a.y-dy*u)>120,'Pulse at spawn');
    }
  }
  safeSpawn(p.x,p.y,l.platforms[0]);
  for(const {platform:b} of l.checkpointState.points)safeSpawn(b.x+(b.width-p.width)/2,b.y-p.height,b);
  const stationary=new Set(),left=new Set(['KeyA']),right=new Set(['KeyD']),jumpKey=new Set(['Space']);
  function tick(direction=0,target=null,pressed=stationary){
    const held=direction>0?right:direction<0?left:stationary;
    const input={held,pressed};
    const aim=target?center(target):null;
    onInput?.({direction,aim,head:attention.activeHead,jump:pressed.has('Space'),confirm:pressed.has('KeyF')});
    attention.update(C.STEP,p,aim,l.attentionTargets);
    m.update(C.STEP,p,input);p.updatePhysics(C.STEP,input,l.solids);
    p.x=Math.max(0,Math.min(l.width-p.width,p.x));
    l.checkpointState.update(p);
    requireRoute(!m.resolveHazards(p)&&p.y<l.killY&&!p.collisionBlocked,'Unsafe trajectory');
    m.drainEvents();frames++;
    requireRoute(frames<=12000,'Traversal budget');
  }
  function selectLens(type){
    if(attention.activeHead===type)return;
    requireRoute(l.permanent.some(b=>on(p,b)),'Lens switch off bank');
    attention.switchHead();requireRoute(attention.activeHead===type,'Lens unavailable');
  }
  function walk(x,target=null){
    for(let i=0;Math.abs(center(p).x-x)>2;i++){
      requireRoute(i<1500&&p.grounded,'Walk left support');
      const last=p.x;tick(Math.sign(x-center(p).x),target);
      requireRoute(p.x!==last,'Blocked walk');
    }
  }
  function jump(to,aim,destination){
    requireRoute(p.grounded,'No jump support');
    for(let t=0;t<55;t++){
      const delta=destination-center(p).x;
      tick(Math.abs(delta)>2?Math.sign(delta):0,aim,t===0?jumpKey:stationary);
      if(t>2&&p.grounded){
        requireRoute(on(p,to)&&p.x>=to.x+5&&p.x+p.width<=to.x+to.width-5,'Insufficient landing margin');
        if(to.attentionDependent)requireRoute(to.effectiveWeight>.55,'Weak landing focus');
        jumps++;return;
      }
    }
    throw Error('No landing');
  }
  function focus(o,confirm){
    walk(center(o).x);selectLens(o.type);tick(0,o);
    requireRoute(l.permanent.some(b=>on(p,b))&&o.distance<=80&&o.effectiveWeight>.55,'Inaccessible target');
    if(confirm){
      requireRoute(m.confirmTarget()===o,'Unsatisfied interaction dependency');
      tick(0,o,new Set(['KeyF']));interactions++;
    }
  }
  function solve(site){
    if(site.shield){
      const shield=m.byId.get(site.shield),lane=center(shield).x;
      walk(lane-86);selectLens(shield.type);
      // Cross during a fresh warning. This works from any arrival phase.
      const pulse=m.pulses.find(s=>s.disabledBy===site.targets[0]);
      requireRoute(pulse&&pulse.period<=6,'Pulse timing');
      for(let i=0;pulse.elapsed%pulse.period>.1;i++){
        requireRoute(i<370,'No warning window');tick(0,shield);
      }
      walk(lane+68,shield);
      requireRoute(shield.active,'Unreachable shield');
    }
    const targets=site.targets.map(id=>m.byId.get(id));
    if(site.kind==='C'){
      for(const f of targets){focus(f,false);requireRoute(f.revealed,'Unreadable symbol');}
      const symbols=new Set(targets.map(f=>f.symbol));
      for(const symbol of symbols){
        const pair=targets.filter(f=>f.symbol===symbol);
        requireRoute(pair.length===2,'Unmatched clue');
        for(const f of pair)focus(f,true);
      }
    }else if(site.kind==='D'){
      const bank=l.permanent.find(b=>b.id===site.bank),signWidth=(site.prefix.length+site.missing)*21+34;
      requireRoute(site.x>=bank.x+16&&site.x+signWidth<=bank.x+bank.width&&
        signWidth<C.WIDTH/2&&site.y===bank.y&&site.y>=210,'Unreachable cycle sign');
      walk(site.x);
      for(const o of targets)focus(o,false);
      for(const value of readCycle(site.prefix,site.missing)){
        const o=targets.find(t=>t.value===value);requireRoute(o,'Missing choice');focus(o,true);
      }
    }else{
      for(const o of targets)focus(o,true);
    }
    if(site.puzzle)requireRoute(m.puzzleById.get(site.puzzle)?.solved,'Clue does not solve puzzle');
  }
  tick();
  for(let i=0;i<l.platforms.length;i++){
    const bank=l.platforms[i];
    requireRoute(!bank.attentionDependent,'No permanent switching bank');
    for(const site of l.generation.stations.filter(s=>s.bank===bank.id))solve(site);
    const next=l.platforms[i+1];
    if(!next)break;
    if(next.attentionDependent){
      walk(bank.x+bank.width-22);selectLens(next.type);tick(0,next);
      requireRoute(next.effectiveWeight>.53,'Weak takeoff focus');
      jump(next,next,center(next).x);
      const landing=l.platforms[i+2];
      requireRoute(landing&&!landing.attentionDependent,'Unprotected lens change');
      jump(landing,next,landing.x+36);i++;
    }else walk(next.x+32);
  }
  const portal=l.exitPortal;
  requireRoute(portal&&Object.keys(portal.condition).every(k=>['puzzles','allNodes'].includes(k)),'Invalid exit condition');
  walk(portal.x);tick();
  requireRoute(Math.abs(center(p).y-portal.y)<72&&l.permanent.some(b=>on(p,b))&&
    m.conditionMet(portal.condition)&&m.gates.every(g=>g.open)&&m.nodes.every(n=>n.activated)&&
    m.puzzles.every(s=>s.solved)&&m.links.every(s=>s.restored),'Unreachable exit or incomplete objectives');
  return {ok:true,frames,jumps,interactions};
}
export class LevelValidator {
  check(config,onInput){
    try{return traverse(config,onInput);}
    catch(error){return {ok:false,reason:error.message};}
  }
}
