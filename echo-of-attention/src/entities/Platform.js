import {Entity} from './Entity.js';
export class Platform extends Entity {
  constructor(config) {
    super(config);
    this.attentionDependent=Boolean(config.attentionDependent);
    this.type=this.attentionDependent?config.type:null;
    this.requiresPuzzle=config.requiresPuzzle;this.requiresLink=config.requiresLink;
    this.weight=0;this.effectiveWeight=0;this.keyMatch=0;
    this.distance=0;this.angleFactor=0;
    this.isSolid=!this.attentionDependent;
  }
}
