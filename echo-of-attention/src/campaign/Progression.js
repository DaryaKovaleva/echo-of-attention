export class Progression {
  constructor(registry,data,onChange=()=>{}){this.registry=registry;this.data=data;this.onChange=onChange;}
  status(id){if(id==='infinite-context')return this.infinite?'available':'locked';const s=this.registry.sectors.get(id);if(!s)return 'locked';if(this.data.restoredSectors.includes(id))return 'restored';return s.requires.every(x=>this.data.restoredSectors.includes(x))?'available':'locked';}
  get rawPercent(){return new Set(this.data.restoredSectors).size/this.registry.sectors.size*100;}
  get displayPercent(){return this.rawPercent===100&&!this.data.finalSync?null:this.rawPercent;}
  get infinite(){return this.data.restoredSectors.length===8&&this.data.finalSync;}
  completeTrial(id){if(id==='output-03')return false;const trial=this.registry.trials.get(id);if(!trial?.ready||this.status(trial.sectorId)==='locked')return false;if(this.data.completedTrials.includes(id))return false;this.data.completedTrials.push(id);this.onChange('trial',id);return true;}
  finishSector(id){if(id==='output')return false;const s=this.registry.sectors.get(id);if(!s?.ready||this.status(id)==='locked'||!s.trials.every(t=>this.data.completedTrials.includes(t))||this.data.restoredSectors.includes(id))return false;this.data.restoredSectors.push(id);const fragment=s.fragmentId;if(!this.data.fragments.includes(fragment))this.data.fragments.push(fragment);this.onChange('sector',id);return true;}
  finishOutput(level){
    const d=this.data,sector=this.registry.sectors.get('output');
    if(!sector.ready||level.id!=='output-03'||d.trialId!==level.id||!level.objects.processorById.get(level.finalCore)?.recovered)return false;
    if(!sector.trials.slice(0,-1).every(id=>d.completedTrials.includes(id)))return false;
    const prior=[...this.registry.sectors.keys()].filter(id=>id!=='output');
    if(!prior.every(id=>d.restoredSectors.includes(id)))return false;
    // Keep the core, rewards and Continue destination together in the existing save.
    d.objectStates??={};
    d.objectStates[level.id]=level.objects.serialize();
    if(!d.completedTrials.includes(level.id))d.completedTrials.push(level.id);
    if(!d.restoredSectors.includes('output'))d.restoredSectors.push('output');
    for(const fragment of this.registry.fragments)if(!d.fragments.includes(fragment))d.fragments.push(fragment);
    Object.assign(d,{finalSync:true,location:'central-neural-complex',trialId:null,checkpoint:null});
    this.onChange('campaign','output');return true;
  }
  synchronize(){if(this.data.restoredSectors.length!==8||this.data.finalSync)return false;this.data.finalSync=true;this.onChange('sync');return true;}
}
