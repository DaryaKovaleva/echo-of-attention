import {drawLayerAtlas,drawLayerRings} from './MultiHeadArt.js';
import {drawSynapseAtlas} from './AttentionArt.js';
import {drawArchiveAtlas} from './ContextArt.js';
import {drawOutputAtlas} from './OutputArt.js';
import {encoderAtlas} from './EncoderArt.js';
import {matrixAtlas} from './EmbeddingArt.js';
const TAU=Math.PI*2;
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function polygon(ctx,x,y,r,n=8){ctx.beginPath();for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();}
export class NeuralEnvironment {
  constructor(theme){this.setTheme(theme);this.dust=Array.from({length:64},(_,i)=>({x:(i*337.17)%1800,y:60+(i*137.41)%570,size:1+i%2,speed:2+i%5}));}
  setTheme(theme){this.theme={...theme};this.far=canvas(2048,720);this.mid=canvas(2048,720);this.build();}
  build(){
    const c=this.far.getContext('2d'),m=this.mid.getContext('2d'),t=this.theme;
    c.fillStyle='#0A0A1A';c.fillRect(0,0,2048,720);
    for(const [x,y,r,color] of [[850,250,590,'#123042'],[1550,420,520,'#211633']]){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#0A0A1A00');c.fillStyle=g;c.fillRect(0,0,2048,720);}
    // Monolithic processor stacks, etched once into the distant atlas.
    for(let i=0;i<14;i++){const x=i*168-30,y=80+(i%4)*46,w=74+(i%3)*18;c.fillStyle='#101526';c.fillRect(x,y,w,640);c.strokeStyle='#26304466';c.strokeRect(x+.5,y+.5,w,640);
      for(let j=0;j<11;j++){c.fillStyle=j%4===0?'#244251':'#181E32';c.fillRect(x+12,y+18+j*42,w-24,2);c.fillStyle='#121A2A';c.fillRect(x+12,y+24+j*42,w-24,24);}
      c.fillStyle='#080E1B';c.fillRect(x+w-8,y,8,640);
    }
    c.strokeStyle='#33445630';for(let i=0;i<13;i++){c.beginPath();c.moveTo(1024,385);c.lineTo(i*205-200,720);c.stroke();}
    for(let y=490;y<720;y+=38){c.beginPath();c.moveTo(0,y);c.lineTo(2048,y);c.stroke();}
    if(t.motif==='streams'){drawOutputAtlas(c);return;}
    if(t.motif==='fractures')return;
    if(t.motif==='archives'){drawArchiveAtlas(m);return;}
    if(t.motif==='processors'){encoderAtlas(m);return;}
    if(t.motif==='layers'){drawLayerAtlas(m);return;}
    if(t.motif==='synapses'){drawSynapseAtlas(m);return;}
    if(t.motif==='matrix'){matrixAtlas(m);return;}
    // Neural engine: concentric interrupted rings, an octagonal processor, branched traces.
    const x=850,y=277;m.strokeStyle='#49708030';m.lineWidth=1;
    for(const r of [125,145,183,202,244]){m.beginPath();m.arc(x,y,r,.08,TAU-.15);m.stroke();}
    for(let i=0;i<64;i++){const a=i*TAU/64,r=202;m.strokeStyle=i%8===0?t.accent+'55':'#64738422';m.beginPath();m.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);m.lineTo(x+Math.cos(a)*(r+(i%8===0?16:6)),y+Math.sin(a)*(r+(i%8===0?16:6)));m.stroke();}
    polygon(m,x,y,110);m.fillStyle='#0B1223';m.fill();m.strokeStyle='#467B8A66';m.stroke();polygon(m,x,y,91);m.strokeStyle=t.accent+'22';m.stroke();
    for(let i=0;i<9;i++){m.fillStyle=i%3===0?t.accent+'25':'#223044';m.fillRect(x-53+(i%3)*38,y-53+Math.floor(i/3)*38,30,30);}
    m.font='10px monospace';m.fillStyle='#6C8B9B77';m.textAlign='center';m.fillText('NEURAL ARRAY / 07',x,y+150);m.font='9px monospace';m.fillText(t.restored?'SIGNAL INTEGRITY  ·  STABLE':'SIGNAL INTEGRITY  ·  DEGRADED',x,y+167);
    for(let i=0;i<18;i++){const left=i%2===0,sy=100+(i%9)*46,sx=left?40:1320,ex=left?620:1080;
      m.strokeStyle=t.restored?'#77DDD75C':i%5===0?'#FF405D25':t.accent+'18';m.beginPath();m.moveTo(sx,sy);m.lineTo(ex+(left?-90:90),sy);m.lineTo(ex,sy+24);m.lineTo(ex+(left?20:-20),sy+24);m.stroke();
      m.strokeRect(sx,sy-5,10,10);if(i%5===0){m.fillStyle=t.restored?'#92F0E6AA':'#FF405D66';m.fillRect(ex,sy+22,4,4);}
    }
    // Additional matrix forms stay soft and off the collision plane.
    for(let i=0;i<5;i++){const xx=1450+i*105,yy=140+(i%2)*85;polygon(m,xx,yy,45,4);m.strokeStyle=t.secondary+'26';m.stroke();}
    if(t.motif==='matrix'||t.motif==='archives'){m.strokeStyle=t.secondary+'33';for(let i=0;i<12;i++)m.strokeRect(40+i*36,100,25,280);}
  }
  draw(ctx,camera,time,q){
    const tile=(image,factor)=>{const offset=((camera*factor)%2048+2048)%2048;ctx.drawImage(image,-offset,0);if(offset>768)ctx.drawImage(image,2048-offset,0);};
    tile(this.far,.12);
    ctx.save();ctx.globalAlpha=q.mid?1:.45;tile(this.mid,q.mid?.38:0);ctx.restore();
    if(this.theme.motif==='layers')drawLayerRings(ctx,camera,time,q);
    if(q.mid&&!['synapses','matrix','layers','processors','archives','fractures','streams'].includes(this.theme.motif)){const x=850-camera*.38,y=277;ctx.save();ctx.translate(x,y);ctx.rotate(time*.035);ctx.strokeStyle=this.theme.accent+'44';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,183,0,.4);ctx.moveTo(-183,0);ctx.arc(0,0,183,Math.PI,Math.PI+.4);ctx.stroke();ctx.rotate(-time*.085);ctx.strokeStyle=this.theme.secondary+'44';ctx.beginPath();ctx.arc(0,0,145,.2,1);ctx.stroke();ctx.restore();
      for(let i=0;i<8;i++){const x=((time*(9+i)+i*193)%1750)-camera*.38;const y=124+(i%7)*46;ctx.fillStyle=i%3?this.theme.accent+'66':this.theme.secondary+'66';ctx.fillRect(x,y,8,1);}
    }
    if(this.theme.motif==='matrix'){
      for(let i=0;i<(q.mid?18:6);i++){
        const x=((i*193+time*(18+i%3*9)-camera*.23)%1320+1320)%1320-20,y=115+(i*37)%384;
        ctx.fillStyle=i%3?'#47BAC268':'#65B5D266';ctx.fillRect(x,y,11+i%5,1);ctx.fillRect(x+13+i%5,y,2,1);
      }
    }
    ctx.fillStyle='#90B8CC';for(let i=0;i<q.ambient;i++){const d=this.dust[i],x=((d.x+time*d.speed-camera*.12)%1500+1500)%1500;ctx.globalAlpha=.1+.15*Math.sin(i+time*.3)**2;ctx.fillRect(x,d.y+Math.sin(time*.1+i)*9,d.size,d.size);}ctx.globalAlpha=1;
  }
  foreground(ctx,camera,q){if(!q.foreground)return;ctx.save();ctx.strokeStyle='#29414E45';ctx.lineWidth=8;for(let i=0;i<5;i++){const x=i*800-camera*1.08; if(x<-60||x>1340)continue;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+60,72);ctx.lineTo(x+60,110);ctx.stroke();}ctx.restore();}
}
