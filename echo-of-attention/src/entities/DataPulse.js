export class DataPulse {
  constructor(config){
    Object.assign(this,config);
    this.path=(config.path??[{x:config.x,y:config.y}]).map(p=>({...p}));
    this.width=config.width??22;this.height=config.height??12;
    this.period=config.period??5;this.warningDuration=config.warningDuration??1.2;
    if(!this.path.length||this.path.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw new Error(`Invalid DataPulse path: ${config.id}`);
    if(!(this.period>0)||this.warningDuration<0||this.warningDuration>=this.period)throw new Error(`Invalid DataPulse timing: ${config.id}`);
    this.elapsed=0;this.blockedCycle=-1;this.cycle=-1;this.active=false;
    this.x=this.path[0].x;this.y=this.path[0].y;
  }
  update(dt){
    if(this.disabled){this.active=false;return;}
    this.elapsed+=dt;
    this.cycle=Math.floor(this.elapsed/this.period);
    const phase=this.elapsed%this.period;
    this.active=phase>=this.warningDuration&&this.blockedCycle!==this.cycle;
    if(this.cycle!==this._lastCycle){this._lastCycle=this.cycle;this.x=this.path[0].x;this.y=this.path[0].y;}
    if(!this.active)return;
    const movingDuration=Math.max(.01,this.period-this.warningDuration);
    const progress=Math.max(0,Math.min(1,(phase-this.warningDuration)/movingDuration));
    const route=[...this.path,...this.path.slice(1,-1).reverse()];
    if(route.length===1){this.x=route[0].x;this.y=route[0].y;return;}
    const scaled=progress*route.length,segment=Math.min(route.length-1,Math.floor(scaled));
    const from=route[segment],to=route[(segment+1)%route.length],t=scaled-segment;
    this.x=from.x+(to.x-from.x)*t;this.y=from.y+(to.y-from.y)*t;
  }
  block(){this.blockedCycle=this.cycle;this.active=false;}
  get warning(){return !this.disabled&&!this.active&&this.blockedCycle!==this.cycle;}
}
