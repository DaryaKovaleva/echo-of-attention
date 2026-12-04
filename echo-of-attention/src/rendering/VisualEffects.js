import {ATTENTION as A} from '../config.js';
export class VisualEffects {
  constructor(){this.pool=Array.from({length:160},()=>({life:0}));this.cursor=0;this.limit=96;this.reset();}
  reset(){for(const p of this.pool)p.life=0;this.cursor=0;this.time=0;this.previous=null;this.states=new Map();this.cp=-1;this.trailClock=0;}
  emit(x,y,color,count=12,kind='burst'){
    for(let i=0;i<count;i++){const p=this.pool[this.cursor++%this.limit],a=i*2.39996,s=18+(i%7)*8;Object.assign(p,{x,y,originX:x,originY:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color,kind,life:.5,max:.5,size:1+i%3});if(kind==='assemble'){p.x+=p.vx*.5;p.y+=p.vy*.5;p.vx=-p.vx;p.vy=-p.vy;}if(kind==='wave'){p.life=p.max=.45;p.size=4;}}
  }
  death(player){this.emit(player.x+16,Math.min(player.y+16,710),'#FF405D',18);this.previous=null;}
  advanceParticles(dt){
    for(let i=0;i<this.pool.length;i++){const p=this.pool[i];if(i>=this.limit){p.life=0;continue;}if(p.life<=0)continue;p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
  }
  update(dt,engine,q){
    this.limit=q.effects;this.time+=dt;
    this.advanceParticles(dt);
    const p=engine.player,color=A.COLORS[engine.attention.activeHead],last=this.previous;
    if(!last)this.emit(p.x+16,p.y+16,color,18,'assemble');
    else {if(last.grounded&&!p.grounded&&p.vy<0)this.emit(p.x+16,p.y+32,color,10);
      if(!last.grounded&&p.grounded)this.emit(p.x+16,p.y+32,color,1,'wave');
      if(last.head!==engine.attention.activeHead)this.emit(p.x+16,p.y+16,color,8);
    }
    this.trailClock+=dt;if(Math.abs(p.vx)>0&&this.trailClock>.06){this.emit(p.x+16,p.y+16,color,1,'trail');this.trailClock=0;}
    const level=engine.levels.current;
    if(level.sectorId==='context'){
      for(const event of level.objects.events){
        if(!['fragment:collected','processor:complete','puzzle:solved','node:activated'].includes(event.type))continue;
        const o=level.objects.byId.get(event.elementId??event.id);
        if(o)this.emit(o.x+o.width/2,o.y+o.height/2,'#FFC77E',24,'assemble');
      }
    }
    if(level.sectorId==='encoder'){
      for(const event of level.objects.events){
        const target=level.objects.byId.get(event.elementId??event.id);
        if(target&&['puzzle:step','puzzle:solved','processor:complete'].includes(event.type)){
          this.emit(target.x+target.width/2,target.y+target.height/2,'#65F4E0',event.type==='puzzle:step'?5:24,'assemble');
        }
      }
    }
    for(const s of level.ghosts){const old=this.states.get(s.id);if(old!==undefined&&old!==s.isSolid)this.emit(s.x+s.width/2,s.y+10,s.isSolid?'#FF00CC':A.COLORS[s.type],12,s.isSolid?'assemble':'burst');this.states.set(s.id,s.isSolid);}
    const index=level.checkpointState?.activeIndex??-1;if(index>=0&&(level.checkpointState.revisitable?index!==this.cp:index>this.cp)){const s=level.checkpointState.points[index].platform;this.emit(s.x+s.width/2,s.y-35,'#FFC857',1,'wave');this.cp=index;}
    this.previous={grounded:p.grounded,head:engine.attention.activeHead};
  }
  draw(ctx,camera,q,strength=1){ctx.save();for(let i=0;i<q.effects;i++){const p=this.pool[i];if(p.life<=0||p.x<camera-80||p.x>camera+1360)continue;const progress=1-p.life/p.max;ctx.globalAlpha=(1-progress)*.65*strength;ctx.fillStyle=p.color;ctx.strokeStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=q.glow*.5;
      if(p.kind==='wave'){ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.originX,p.originY,8+progress*44,3+progress*13,0,0,Math.PI*2);ctx.stroke();}
      else {const size=p.kind==='trail'?14*(1-progress):p.size;ctx.fillRect(p.x-size/2,p.y-size/2,size,size);}
    }ctx.restore();}
}
