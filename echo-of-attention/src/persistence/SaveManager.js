import {newProgress} from '../campaign/Registry.js';
export const SAVE_KEY='echo-attention-v2-save';
export const SETTINGS_KEY='echo-attention-v2-settings';
export const DEFAULT_SETTINGS=Object.freeze({quality:'MEDIUM',language:'ru',science:false,reducedFlashes:false,noShake:true});
export class SaveManager {
  constructor(registry,storage,onError=()=>{}){this.registry=registry;this.onError=onError;try{this.storage=storage===undefined?globalThis.localStorage:storage;}catch{this.storage=null;}this.memory=null;this.lastError=null;}
  fail(reason){this.lastError=reason;this.onError(reason);return null;}
  validate(p){
    const r=this.registry,subset=(a,allowed)=>Array.isArray(a)&&a.length===new Set(a).size&&a.every(x=>typeof x==='string'&&allowed.has(x));
    if(!p||p.version!==2||!subset(p.completedTrials,r.trials)||!subset(p.restoredSectors,r.sectors)||!subset(p.fragments,r.fragments)||!subset(p.nodes,r.nodeIds)||!subset(p.puzzles,r.puzzleIds))return false;
    if(p.objectStates!==undefined){
      if(!p.objectStates||typeof p.objectStates!=='object'||Array.isArray(p.objectStates))return false;
      for(const [trialId,objects] of Object.entries(p.objectStates)){
        if(!r.trials.has(trialId)||!objects||typeof objects!=='object'||Array.isArray(objects))return false;
        for(const [objectId,state] of Object.entries(objects)){
          if(!objectId||objectId.length>100||!state||typeof state!=='object'||Array.isArray(state))return false;
          if(Object.entries(state).some(([,value])=>typeof value!=='boolean'&&!(Number.isInteger(value)&&value>=0&&value<=10000)))return false;
        }
      }
    }
    if(typeof p.memoryUnlocked!=='boolean'||typeof p.finalSync!=='boolean'||!['MATTER','MEMORY'].includes(p.activeHead))return false;
    // Version 2 also covers the original saves that awarded Memory in trial 02.
    if(p.memoryUnlocked&&!p.restoredSectors.includes('input'))return false;
    if(!p.memoryUnlocked&&(p.activeHead==='MEMORY'||p.completedTrials.includes('multi-head-02')))return false;
    for(const id of p.restoredSectors){const s=r.sectors.get(id);if(!s.trials.every(t=>p.completedTrials.includes(t))||!s.requires.every(t=>p.restoredSectors.includes(t)))return false;}
    for(const id of p.completedTrials){if(!r.sectors.get(r.trials.get(id).sectorId).requires.every(t=>p.restoredSectors.includes(t)))return false;}
    if(p.finalSync&&p.restoredSectors.length!==8)return false;
    if(!p.fragments.every(id=>p.restoredSectors.includes(id.replace(/-fragment$/,''))))return false;
    if(p.trialId===null){if(p.location!=='central-neural-complex'||p.checkpoint!==null)return false;}
    else {const t=r.trials.get(p.trialId);if(!t||p.location!==t.levelId||!r.sectors.get(t.sectorId).requires.every(id=>p.restoredSectors.includes(id)))return false;
      if(p.checkpoint!==null&&!(t.checkpoints??[]).includes(p.checkpoint))return false;}
    return true;
  }
  read(){try{if(!this.storage)return this.fail('storage');const text=this.storage.getItem(SAVE_KEY);if(!text)return null;const p=JSON.parse(text);if(!this.validate(p))return this.fail('corrupt');if(p.completedTrials.includes('multi-head-01'))p.memoryUnlocked=true;this.memory=structuredClone(p);return p;}catch{return this.fail('corrupt');}}
  write(p){if(!this.validate(p))return this.fail('invalid');this.memory=structuredClone(p);try{if(!this.storage)throw Error();this.storage.setItem(SAVE_KEY,JSON.stringify(p));this.lastError=null;return true;}catch{return this.fail('storage');}}
  settings(){try{const p=JSON.parse(this.storage?.getItem(SETTINGS_KEY)||'{}');return {...DEFAULT_SETTINGS,...this.cleanSettings(p)};}catch{return {...DEFAULT_SETTINGS};}}
  cleanSettings(p){const q={};if(!p||typeof p!=='object')return q;if(['LOW','MEDIUM','HIGH'].includes(p.quality))q.quality=p.quality;if(['ru','en'].includes(p.language))q.language=p.language;for(const k of ['science','reducedFlashes','noShake'])if(typeof p[k]==='boolean')q[k]=p[k];return q;}
  writeSettings(p){try{if(!this.storage)throw Error();this.storage.setItem(SETTINGS_KEY,JSON.stringify({...DEFAULT_SETTINGS,...this.cleanSettings(p)}));return true;}catch{return this.fail('storage');}}
}
