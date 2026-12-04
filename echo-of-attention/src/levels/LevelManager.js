import {CheckpointSystem} from '../systems/CheckpointSystem.js';
import {WorldObjectManager} from '../systems/WorldObjectManager.js';
import {Platform} from '../entities/Platform.js';
export class LevelManager {
  constructor(){this.registry=new Map();this.current=null;}
  register(config){if(!config.id || this.registry.has(config.id))throw new Error('Level ID missing or duplicated');this.registry.set(config.id,structuredClone(config));}
  load(id){
    const config=this.registry.get(id);if(!config)throw new Error('Unknown level: '+id);this.unload();
    const platforms=config.platforms.map(p=>new Platform(p));
    const current={...structuredClone(config),entities:[],checkpointState:new CheckpointSystem(config,platforms),platforms,
      permanent:platforms.filter(p=>!p.attentionDependent),ghosts:platforms.filter(p=>p.attentionDependent)};
    current.objects=new WorldObjectManager(config.objects??{},current);
    current.attentionTargets=[...platforms,...current.objects.targets];
    Object.defineProperty(current,'solids',{enumerable:true,get(){return [...this.platforms,...this.objects.blockers].filter(p=>p.isSolid);}});
    this.current=current;return this.current;
  }
  unload(){this.current=null;}
}
