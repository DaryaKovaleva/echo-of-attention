import {AttentionTarget} from './AttentionTarget.js';

export class AttentionNode extends AttentionTarget {
  constructor(config){
    super(config);
    this.requires=[...(config.requires??[])];
    this.group=config.group??null;
    this.simultaneous=config.simultaneous===true;
    this.sequenceIndex=config.sequenceIndex??null;
    this.connectedTo=[...(config.connectedTo??[])];
    this.activated=false;
    this.pulse=0;
  }
  activate(){if(this.activated)return false;this.activated=true;this.pulse=1;return true;}
  update(dt){this.pulse=Math.max(0,this.pulse-dt);}
  serialize(){return {activated:this.activated};}
  restore(state={}){this.activated=state.activated===true;}
}
