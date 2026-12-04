import {ATTENTION as A} from '../config.js';
export class AttentionSystem {
  constructor(){this.reset();}
  reset(heads=['MATTER']) {
    if(!heads.length || heads.some(h=>!A.HEADS.includes(h)))throw new Error('Invalid attention heads');
    this.availableHeads=[...new Set(heads)];this.activeHead=this.availableHeads[0];
    this.queryDirection={x:0,y:0};this.queryOrigin={x:0,y:0};this.pointerWorld=null;this.active=false;this.switchWave=0;
  }
  switchHead(){
    if(this.availableHeads.length<2)return;
    this.activeHead=this.availableHeads[(this.availableHeads.indexOf(this.activeHead)+1)%this.availableHeads.length];
    this.switchWave=A.SWITCH_DURATION;
  }
  update(dt,player,pointerWorld,entities=[]) {
    this.switchWave=Math.max(0,this.switchWave-dt);
    this.pointerWorld=pointerWorld;
    this.queryOrigin.x=player.x+player.width/2;this.queryOrigin.y=player.y+player.height/2;
    const dx=pointerWorld?pointerWorld.x-this.queryOrigin.x:0,dy=pointerWorld?pointerWorld.y-this.queryOrigin.y:0;
    const length=Math.hypot(dx,dy);
    this.active=Number.isFinite(length)&&length>0;
    this.queryDirection.x=this.active?dx/length:0;this.queryDirection.y=this.active?dy/length:0;
    for(const entity of entities) {
      if(!entity.attentionDependent){entity.isSolid=true;continue;}
      const kx=entity.x+entity.width/2-this.queryOrigin.x,ky=entity.y+entity.height/2-this.queryOrigin.y;
      const distance=Math.hypot(kx,ky);
      // A coincident center has no Key direction: its angular contribution is zero.
      const dotProduct=this.active&&distance>0?(this.queryDirection.x*kx+this.queryDirection.y*ky)/distance:0;
      const distanceFactor=Math.max(0,1-distance/300);
      const angleFactor=Math.max(0,Math.min(1,dotProduct));
      const weight=distanceFactor*angleFactor;
      const keyMatch=entity.type===this.activeHead?1:0;
      const effectiveWeight=weight*keyMatch;
      Object.assign(entity,{distance,angleFactor,weight,keyMatch,effectiveWeight,isSolid:effectiveWeight>0.5});
    }
  }
}
