export class NeuralLink {
  constructor(config){Object.assign(this,config);this.requires=[...(config.requires??[])];this.restored=false;this.pulse=0;}
  update(dt,ready){if(ready&&!this.restored){this.restored=true;this.pulse=1;}else this.pulse=Math.max(0,this.pulse-dt/(this.pulseDuration??.625));}
  serialize(){return {restored:this.restored};}
  restore(state={}){this.restored=state.restored===true;}
}
