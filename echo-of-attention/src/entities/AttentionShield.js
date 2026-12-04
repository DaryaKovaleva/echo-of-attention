import {AttentionTarget} from './AttentionTarget.js';

export class AttentionShield extends AttentionTarget {
  constructor(config){super(config);this.active=false;this.blocksPulses=true;this.phase=0;}
  update(dt){this.active=this.focused;this.phase=(this.phase+dt)%2;}
  serialize(){return {};}
  restore(){}
}
