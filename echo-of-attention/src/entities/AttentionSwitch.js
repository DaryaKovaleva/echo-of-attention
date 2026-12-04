import {AttentionTarget} from './AttentionTarget.js';

export class AttentionSwitch extends AttentionTarget {
  constructor(config){super({...config,confirm:config.confirm!==false});this.active=Boolean(config.active);}
  toggle(){this.active=!this.active;return this.active;}
  serialize(){return {active:this.active};}
  restore(state={}){this.active=state.active===true;}
}
