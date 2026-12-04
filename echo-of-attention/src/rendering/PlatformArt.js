export class PlatformArt {
  constructor(){this.cache=new Map();}
  reset(){this.cache.clear();}
  get(s){if(this.cache.has(s.id))return this.cache.get(s.id);const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const x=c.getContext('2d');
    x.fillStyle='#161B35';x.fillRect(0,0,c.width,c.height);x.fillStyle='#0C1225';x.fillRect(4,10,c.width-8,c.height-10);
    x.fillStyle='#202F46';x.fillRect(0,0,c.width,8);x.fillStyle='#9ADCE2';x.fillRect(0,0,c.width,1);x.fillStyle='#00E5FF';x.fillRect(0,2,c.width,1);
    x.strokeStyle='#304259';x.strokeRect(.5,8.5,c.width-1,c.height-9);
    for(let a=12;a<c.width-8;a+=48){x.fillStyle='#1C2840';x.fillRect(a,18,32,Math.max(2,c.height-36));x.fillStyle='#3F5A70';x.fillRect(a,10,4,2);x.fillStyle='#00E5FF44';x.fillRect(a+6,25,20,1);x.fillRect(a+25,25,1,12);}
    x.fillStyle='#00E5FF25';x.fillRect(10,Math.min(44,c.height-5),c.width-20,1);this.cache.set(s.id,c);return c;
  }
  draw(ctx,s,time,q){ctx.drawImage(this.get(s),s.x,s.y);ctx.save();ctx.strokeStyle='#00E5FF66';ctx.shadowColor='#00E5FF';ctx.shadowBlur=q.glow;ctx.beginPath();ctx.moveTo(s.x,s.y+2);ctx.lineTo(s.x+s.width,s.y+2);ctx.stroke();ctx.restore();}
}
export function drawBeacon(ctx,point,index,active,time,q,revisitable=false){const s=point.platform,x=s.x+s.width/2,y=s.y-34,on=revisitable?index===active:index<=active;ctx.save();ctx.translate(x,y);ctx.strokeStyle=on?'#FFC857':'#826B45';ctx.fillStyle=on?'#FFC857':'#826B45';ctx.shadowColor='#FFC857';ctx.shadowBlur=on?q.glow:0;ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-9,29);ctx.lineTo(9,29);ctx.moveTo(0,16);ctx.lineTo(0,27);ctx.stroke();
  ctx.save();ctx.rotate(time*.35);ctx.strokeRect(-11,-11,22,22);ctx.restore();
  if(on){ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-1,4);ctx.lineTo(6,-5);ctx.stroke();}else ctx.fillRect(-2,-2,4,4);ctx.restore();}
