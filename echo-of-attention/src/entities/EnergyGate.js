import {Platform} from './Platform.js';

export class EnergyGate {
  constructor(config){
    Object.assign(this,config);
    this.condition=config.condition??{};
    this.open=false;
    this.openAmount=0;
    this.blocker=new Platform({id:`${config.id}:blocker`,x:config.x,y:config.y,width:config.width,height:config.height});
  }
  update(dt,conditionMet){
    if(!this.open&&conditionMet)this.open=true;
    this.openAmount=Math.max(0,Math.min(1,this.openAmount+dt*1.5*(this.open?1:-1)));
    this.blocker.isSolid=!this.open;
  }
  serialize(){return {open:this.open};}
  restore(state={}){this.open=state.open===true;this.openAmount=this.open?1:0;this.blocker.isSolid=!this.open;}
}
