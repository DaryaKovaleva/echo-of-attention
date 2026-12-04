import {Entity} from './Entity.js';
import {ATTENTION as A} from '../config.js';

export class AttentionTarget extends Entity {
  constructor(config){
    super({...config,width:config.width??32,height:config.height??32});
    this.attentionDependent=true;
    this.type=config.type??'MATTER';
    if(!A.HEADS.includes(this.type))throw new Error(`Invalid attention target type: ${this.type}`);
    this.weight=0;this.effectiveWeight=0;this.keyMatch=0;this.distance=Infinity;
    this.angleFactor=0;this.isSolid=false;
    this.confirm=Boolean(config.confirm);
  }
  get focused(){return this.effectiveWeight>0.5;}
  serialize(){return {};}
  restore(_state){}
}
