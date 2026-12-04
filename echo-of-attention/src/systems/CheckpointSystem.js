// Session-only level state. A new level load (including R) creates a fresh instance.
export class CheckpointSystem {
  constructor(config,platforms){
    this.spawn={...config.spawn};this.revisitable=config.revisitableCheckpoints===true;this.activeIndex=-1;this.activeId=null;
    this.points=(config.checkpoints??[]).map(point=>{
      const platform=platforms.find(p=>p.id===point.platformId);
      if(!platform || platform.attentionDependent)throw new Error('Checkpoint requires a permanent platform: '+point.id);
      return {...point,platform};
    });
  }
  update(player){
    if(!player.grounded)return;
    this.points.forEach((point,index)=>{
      if(this.revisitable?index===this.activeIndex:index<=this.activeIndex)return;
      const s=point.platform;
      // Activate only after an actual landing, with the whole Token on the safe bank.
      if(Math.abs(player.y+player.height-s.y)>1e-6 || player.x<s.x || player.x+player.width>s.x+s.width)return;
      this.activeIndex=index;this.activeId=point.id;
      this.spawn={x:s.x+(s.width-player.width)/2,y:s.y-player.height};
    });
  }
}
