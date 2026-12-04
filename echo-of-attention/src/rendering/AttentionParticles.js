import {ATTENTION as A} from '../config.js';
export class AttentionParticles {
  constructor(){this.time=0;this.pool=Array.from({length:A.PARTICLE_COUNT},(_,i)=>({phase:i/A.PARTICLE_COUNT,speed:.45+(i%7)*.045,spread:Math.sin(i*19.7),size:1+(i%3)*.55}));}
  update(dt){this.time=(this.time+dt)%120;}
  reset(){this.time=0;}
  draw(ctx,x,y,direction,color,active,q={beam:48,glow:8}){
    if(!active)return;
    ctx.save();ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=q.glow;
    for(let i=0;i<q.beam;i++){const p=this.pool[Math.floor(i*this.pool.length/q.beam)];const life=(this.time*p.speed+p.phase)%1,distance=life*A.RADIUS,offset=p.spread*(2+life*7);
      ctx.globalAlpha=(1-life)*.8;const px=x+direction.x*distance-direction.y*offset,py=y+direction.y*distance+direction.x*offset;
      ctx.fillRect(px-p.size/2,py-p.size/2,p.size,p.size);if(i%9===0&&life<.8){ctx.globalAlpha*=(.5+.5*Math.sin(this.time*5+i)**8);ctx.fillRect(px-3,py,6,.7);}
    }ctx.restore();
  }
}
