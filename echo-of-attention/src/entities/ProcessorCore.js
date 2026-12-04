import {AttentionTarget} from './AttentionTarget.js';

export class ProcessorCore extends AttentionTarget {
  constructor(config){
    super(config);
    this.condition=config.condition??{};
    this.activationDuration=config.activationDuration??2.4;
    this.activated=false;this.recovered=false;this.progress=0;
  }
  activate(){if(this.activated)return false;this.activated=true;return true;}
  update(dt,ready){
    if(this.activated&&ready&&!this.recovered){this.progress=Math.min(1,this.progress+dt/this.activationDuration);if(this.progress>=1)this.recovered=true;}
    return this.recovered;
  }
  serialize(){return {activated:this.activated,recovered:this.recovered};}
  restore(state={}){this.activated=state.activated===true;this.recovered=state.recovered===true;this.progress=this.recovered?1:0;this._eventSent=this.recovered;}
}
