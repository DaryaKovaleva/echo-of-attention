import {LevelGenerator,LEVEL_ID,VERSION} from './LevelGenerator.js';
import {DifficultyManager,freshMetrics,profiles} from './DifficultyManager.js';

export const INFINITE_SAVE='echo-attention-infinite-v1';
const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const integer=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
function validSave(s){
  if(!record(s)||s.version!==VERSION||!integer(s.seed,0xffffffff)||
    !['MATTER','MEMORY'].includes(s.head)||!(s.checkpoint===null||typeof s.checkpoint==='string')||
    !record(s.objects)||!record(s.metrics)||!record(s.adaptation))return false;
  const a=s.adaptation;
  return profiles.includes(a.profile)&&integer(a.cooldown,2)&&Array.isArray(a.history)&&a.history.length<=5&&
    a.history.every(v=>['fluent','steady','strained'].includes(v))&&['initial','fluency','retries','puzzleErrors','slowRecovery'].includes(a.reason)&&
    Object.keys(freshMetrics()).every(k=>k==='seconds'?Number.isFinite(s.metrics[k])&&s.metrics[k]>=0:
      Number.isSafeInteger(s.metrics[k])&&s.metrics[k]>=0);
}
function readSave(storage){
  try{
    const raw=storage?.getItem(INFINITE_SAVE);
    if(!raw||raw.length>65536)return null;
    const s=JSON.parse(raw);return validSave(s)?s:null;
  }catch{return null;}
}
function cleanObjects(manager,snapshot){
  // Require the canonical serialization from this exact regenerated layout.
  if(Object.values(snapshot).some(v=>!record(v)))return false;
  manager.restore(snapshot);
  const state=manager.serialize(),keys=Object.keys(state);
  if(keys.length!==Object.keys(snapshot).length)return false;
  for(const id of keys){
    const value=snapshot[id];
    if(!record(value)||Object.keys(value).length!==Object.keys(state[id]).length||
      Object.entries(state[id]).some(([key,v])=>value[key]!==v))return false;
  }
  if(manager.nodes.some(n=>n.activated&&!manager.nodeReady(n))||
    manager.gates.some(g=>g.open!==manager.conditionMet(g.condition)))return false;
  for(const p of manager.puzzles.filter(p=>p.kind==='pairs')){
    if(p.solved!==(p.matched.size===p.ids.length)||p.matched.has(p.pending))return false;
    for(const symbol of p.solution){
      const matched=p.ids.filter(id=>manager.choices.get(id).symbol===symbol&&p.matched.has(id));
      if(matched.length===1)return false;
    }
  }
  return true;
}
export class InfiniteModeManager {
  constructor(app,storage){
    this.app=app;this.engine=app.engine;this.generator=new LevelGenerator();
    try{this.storage=storage??globalThis.localStorage;}catch{this.storage=null;}
    this.active=false;this.transition=0;this.savedAt=0;
  }
  enter(){
    if(!this.app.progress.infinite||this.app.demo||this.active)return false;
    let s=this.storageError?this.memory:readSave(this.storage);
    this.adaptation=new DifficultyManager(s?.adaptation);
    this.active=true;
    if(s){
      this.load(s.seed);
      const l=this.engine.levels.current;
      if(cleanObjects(l.objects,s.objects)&&(s.checkpoint===null||l.checkpoints.some(c=>c.id===s.checkpoint))){
        this.metrics=s.metrics;this.restoreCheckpoint(s.checkpoint,s.head);
      }else s=null;
    }
    if(!s){this.adaptation=new DifficultyManager();this.load(newSeed());}
    this.app.gameScene='PLAYING';this.app.returnScene='MAIN_MENU';this.app.setScene('PLAYING');
    this.checkpoint=this.engine.levels.current.checkpointState.activeId;
    this.store();return true;
  }
  load(seed){
    const config=this.generator.generate(seed,this.adaptation.profile);
    this.engine.levels.registry.delete(LEVEL_ID);
    this.engine.levels.register(config);this.engine.loadLevel(LEVEL_ID);
    this.metrics=freshMetrics();this.savedAt=0;this.transition=1;this.checkpoint=null;
  }
  restoreCheckpoint(id,head){
    const e=this.engine,l=e.levels.current,cs=l.checkpointState;
    const index=cs.points.findIndex(point=>point.id===id);
    if(index>=0){
      const bank=cs.points[index].platform;
      cs.activeId=id;cs.activeIndex=index;cs.spawn={x:bank.x+(bank.width-e.player.width)/2,y:bank.y-e.player.height};
      e.player.respawn(cs.spawn);e.camera.snap(e.player,l);e.renderCameraX=e.camera.x;
    }
    e.attention.activeHead=head;
  }
  store(){
    if(!this.active)return;
    const e=this.engine,l=e.levels.current;
    const s={version:VERSION,seed:l.generation.seed,adaptation:this.adaptation,metrics:this.metrics,
      head:e.attention.activeHead,checkpoint:l.checkpointState.activeId,objects:l.objects.serialize()};
    this.memory=structuredClone(s);
    try{if(!this.storage)throw Error();this.storage.setItem(INFINITE_SAVE,JSON.stringify(s));this.storageError=false;}
    catch{if(!this.storageError)this.app.notify('savedError');this.storageError=true;}
    this.savedAt=this.metrics.seconds;
  }
  restart(){
    const e=this.engine,l=e.levels.current,id=l.checkpointState.activeId,head=e.attention.activeHead;
    const snapshot=l.objects.serialize();
    e.restart();e.levels.current.objects.restore(snapshot);this.restoreCheckpoint(id,head);
    this.metrics.restarts++;this.transition=.6;this.store();
  }
  frame(dt){
    if(!this.app.playing||this.engine.paused||this.engine.lastTime===null||globalThis.document?.hidden)return;
    this.metrics.seconds+=dt;this.transition=Math.max(0,this.transition-dt);
  }
  update(input,events,death){
    const l=this.engine.levels.current,cp=l.checkpointState.activeId;
    if(death==='fall')this.metrics.falls++;
    if(death==='hit')this.metrics.hits++;
    this.metrics.errors+=events.filter(ev=>ev.type==='puzzle:reset').length;
    if(cp!==this.checkpoint&&cp)this.app.notify('checkpoint');
    const dirty=l.objects.consumeDirty();
    if(dirty||cp!==this.checkpoint||death||input.pressed.has('KeyE')||this.metrics.seconds-this.savedAt>=5)this.store();
    this.checkpoint=cp;
    if(input.pressed.has('KeyF')&&this.app.nearExitPortal()){
      const report=l.generation.validation;
      const expected=report.frames/60+report.interactions*3+10;
      this.adaptation.complete(this.metrics,expected);
      this.load(newSeed());this.store();this.app.updateHUD();
    }
  }
  leave(){
    if(!this.active)return;
    this.store();this.active=false;this.engine.levels.registry.delete(LEVEL_ID);
  }
}
