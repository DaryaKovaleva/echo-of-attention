const TAU = Math.PI * 2;
const backdrop = '#0A0A1A';
const cyan = '#8dffed', violet = '#b792ff', red = '#ff7868';
const clamp = v => Math.max(0, Math.min(1, v));
function ease(t, start, end) {
  const u = clamp((t - start) / (end - start));
  return u * u * (3 - 2 * u);
}
function line(c, x, y, ex, ey, color, width = 1) {
  c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
}
function ring(c,x,y,r,color,width=1,a=0,b=TAU) {
  c.beginPath(); c.arc(x,y,r,a,b); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function bloom(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function token(c,x,y,assembly,lens,t,q) {
  c.save();c.translate(x,y);
  const opacity=c.globalAlpha;
  c.shadowColor=cyan;c.shadowBlur=q.glow*1.2;
  for(let i=0;i<64;i++){
    const a=i*2.39996,u=ease(assembly,i%8*.035,.72+i%7*.04),r=(1-u)*(75+i%9*15);
    c.globalAlpha=opacity*(.28+.72*u);c.fillStyle='#f0fffc';
    c.fillRect((i%8-4)*4+Math.cos(a+t*.2)*r,(Math.floor(i/8)-4)*4+Math.sin(a+t*.2)*r,4,4);
  }
  if(lens>0){
    c.globalAlpha=opacity*lens;c.strokeStyle='#718d98';c.strokeRect(-11.5,-11.5,23,23);
    c.rotate(Math.PI/4);c.fillStyle='#00e5ff';c.shadowBlur=q.glow*2;c.fillRect(-4.5,-4.5,9,9);
  }
  c.restore();
}

// A fixed topology. The eight physical paths contract, break and reconnect
// along the same routes in the two sequences.
const sectors=['INPUT','EMBEDDING','ATTENTION','MULTI-HEAD','ENCODER','CONTEXT','DECODER','OUTPUT'];
const branches=sectors.map((name,i)=>{
  const a=(i+.5)*TAU/8;
  const x=Math.cos(a)*335,y=Math.sin(a)*190;
  const leaves=Array.from({length:12},(_,j)=>{
    const theta=a+(j/11-.5)*.69;
    return {x:Math.cos(theta)*(410+(j%4)*73),y:Math.sin(theta)*(255+(j%3)*58)};
  });
  return {name,x,y,a,leaves};
});
function network(c,t,q,{x,y,zoom,damage,power,sync,wave=0,labels=false}){
  c.save();c.translate(x,y);c.scale(zoom,zoom);
  const opacity=c.globalAlpha;
  for(const [i,b] of branches.entries()){
    const active=power*clamp(sync*8-i),col=i%3===1?violet:cyan;
    c.save();
    const dx=Math.cos(b.a)*damage*(45+i%3*12),dy=Math.sin(b.a)*damage*(38+i%4*11);
    const rx=dx+Math.cos(b.a)*78,ry=dy+Math.sin(b.a)*78;
    const elbowX=b.x*.7,elbowY=b.y*.45;
    const socket=damage>.2?red:col;
    c.globalAlpha=opacity*(.18+.65*active);
    line(c,rx,ry,elbowX*(1-damage*.2),elbowY,socket,1.4);
    line(c,elbowX+damage*24,elbowY,b.x,b.y,socket,1.4);
    ring(c,dx,dy,69,col,9,b.a-.32,b.a+.32);
    ring(c,dx,dy,79,col,1,b.a-.34,b.a+.34);
    for(let k=0;k<4;k++)ring(c,dx,dy,54+k*2.5,col,1,b.a-.29,b.a+.29);
    for(let j=0;j<b.leaves.length;j+=q.mid?1:2){
      const leaf=b.leaves[j],adjacent=b.leaves[(j+1)%12];
      c.globalAlpha=opacity*(.13+.26*active);
      line(c,b.x,b.y,leaf.x,leaf.y,col);line(c,leaf.x,leaf.y,adjacent.x,adjacent.y,col);
      c.fillStyle=col;c.fillRect(leaf.x-2,leaf.y-2,4,4);
      if(active>.01&&j%2===0){
        const u=(t*.23+j*.3+i*.14)%1;
        c.globalAlpha=opacity*active*.9;c.fillRect(b.x+(leaf.x-b.x)*u-2,b.y+(leaf.y-b.y)*u-1,4,2);
      }
    }
    c.globalAlpha=opacity*(.4+active*.6);c.translate(b.x,b.y);
    c.strokeStyle=socket;c.strokeRect(-8,-8,16,16);c.fillStyle=socket;c.fillRect(-3,-3,6,6);
    if(labels){c.font='10px monospace';c.textAlign='center';c.fillText(b.name,0,24);}
    c.restore();
  }
  bloom(c,0,0,154,damage>.2?'#b2514928':'#32dec735');
  c.save();c.rotate(Math.PI*.25+t*.08);c.fillStyle='#b4f6e9';c.globalAlpha=opacity*(.08+power*.88);
  c.fillRect(-15,-15,30,30);c.strokeStyle=cyan;c.strokeRect(-21,-21,42,42);c.restore();
  if(wave>0&&wave<1){c.globalAlpha=opacity*(1-wave)*.7;for(let i=0;i<3;i++)ring(c,0,0,Math.max(1,15+wave*710-i*8),i%2?violet:cyan,i?1:3);}
  c.restore();
}

export class CinematicArt {
  constructor(){
    this.plate=new Image();
    this.plate.src=new URL('../../assets/neural-core.jpg',import.meta.url).href;
  }
  plateShot(c,t,zoom=1){
    c.fillStyle='#070f10';c.fillRect(0,0,1280,720);
    if(!this.plate.complete||!this.plate.naturalWidth){
      network(c,t,{mid:true},{x:900,y:335,zoom:1.1,damage:0,power:1,sync:1});return;
    }
    c.save();c.translate(900,290);c.scale(zoom,zoom);
    c.drawImage(this.plate,-900,-290,1280,720);c.restore();
  }
  prologue(renderer,engine,film,q){
    const c=renderer.ctx,t=film.time,low=renderer.reducedFlashes;
    const failed=ease(t,7,7.7),blackout=ease(t,9.5,11.8);
    this.plateShot(c,t,1+.08*ease(t,0,7));
    if(t<10){
      // Inbound packets accelerate into the exposed lens on the core.
      for(let i=0;i<(q.mid?24:12);i++){
        const a=i*2.39996,u=(t*(t<4?.24:.46)+i*.147)%1;
        const r=(1-u)*(390+i%5*60),x=908+Math.cos(a)*r,y=158+Math.sin(a)*r*.54;
        c.globalAlpha=(.18+.6*u)*(1-blackout);
        line(c,x,y,x-Math.cos(a)*(12+u*26),y-Math.sin(a)*8,failed?red:cyan,1.4);
      }
      c.globalAlpha=1;bloom(c,908,158,105+(low?0:Math.sin(t*1.8)*16),failed?'#ff746552':'#8effef55');
      if(t>=4&&t<7)for(let i=0;i<8;i++){
        const y=210+i*22,lit=ease(t,4+i*.25,4.5+i*.25);
        c.globalAlpha=lit*.65;line(c,1220,y,1160,y,cyan);line(c,1160,y,1100,y+25,cyan);
      }
      c.globalAlpha=1;
    }
    if(failed){
      c.fillStyle='rgba(50,6,12,'+failed*(.30+.57*blackout)+')';c.fillRect(0,0,1280,720);
      if(!low&&t<9.3)for(let i=0;i<5;i++){
        const y=(i*147+Math.floor(t*5)*53)%720;c.fillStyle='#ff66691b';c.fillRect(i*77,y,880-i*34,2+i);
      }
    }
    if(t>8){
      c.save();c.globalAlpha=blackout*.92;c.fillStyle=backdrop;c.fillRect(0,0,1280,720);c.restore();
      const vanish=ease(t,14,15.5),damage=ease(t,10,13.8);
      c.save();c.globalAlpha=ease(t,8,9.8)*(1-vanish);
      network(c,t,q,{x:850,y:320,zoom:1+damage*.16,damage,power:1-damage,sync:1-damage});c.restore();
    }
    if(t>=14){
      c.save();c.translate(850,345);const zoom=1+ease(t,14,17.6)*2.4;c.scale(zoom,zoom);
      bloom(c,0,0,80,'#4dc7c51d');token(c,0,0,ease(t,14,16.1),ease(t,15.8,16.6),t,q);c.restore();
    }
    film.effects.draw(c,0,q,low?.3:1);
    if(t>17.3){
      if(t>=17.65)renderer.renderWorld(engine,1,true);
      c.fillStyle='rgba(4,12,15,'+(t<17.65?ease(t,17.3,17.65):1-ease(t,17.65,18))+')';c.fillRect(0,0,1280,720);
    }
  }
  ending(renderer,engine,film,q){
    const c=renderer.ctx,t=film.time;
    const overview=ease(t,9,11.5);
    c.fillStyle=backdrop;c.fillRect(0,0,1280,720);
    if(overview<1){
      const core=engine.levels.current.objects.processorById.get(engine.levels.current.finalCore);
      const x=core.x+core.width/2-engine.renderCameraX,y=260;
      const px=engine.player.x+16-engine.renderCameraX,py=engine.player.y+16;
      const mx=(x+px)/2,my=(y+py)/2;
      const focus=ease(t,0,4.8),zoom=1+focus*.23;
      c.save();c.translate(mx+(800-mx)*focus,my+(325-my)*focus);c.scale(zoom,zoom);c.translate(-mx,-my);
      renderer.renderWorld(engine,1,true);
      for(let i=0;i<2;i++){
        const spread=(i?1:-1)*30*ease(t,1,4)*(1-ease(t,5,9));
        const col=i?violet:cyan;
        c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(mx+spread,my,x,y);
        c.strokeStyle=col;c.lineWidth=i?1:2.5;c.globalAlpha=.65;c.stroke();c.globalAlpha=1;
        for(let j=0;j<10;j++){
          const u=(t*.52+j/10)%1;
          c.fillStyle=col;c.fillRect(px+(x-px)*u+2*(1-u)*u*spread-2,py+(y-py)*u-2,4,4);
        }
      }
      for(let i=0;i<8;i++){
        const a=i*TAU/8+t*.12,r=125+22*Math.sin(t*.8+i)*(1-focus);
        const fx=x+Math.cos(a)*r,fy=y+Math.sin(a)*r;
        c.save();c.translate(fx,fy);c.rotate(a+Math.PI/4);c.fillStyle=i%2?violet:cyan;c.fillRect(-5,-5,10,10);c.restore();
        if(t>=5+i*.5)ring(c,x,y,146,i%2?violet:cyan,8,i*TAU/8+.045,(i+1)*TAU/8-.045);
      }
      c.restore();
    }
    if(overview>0){
      c.save();c.globalAlpha=overview;
      // Fade an opaque base first; individual network traces keep their contrast.
      c.fillStyle=backdrop;c.fillRect(0,0,1280,720);c.restore();
      c.save();c.globalAlpha=overview;
      const wide=ease(t,10,15.8);
      network(c,t,q,{x:800,y:312,zoom:1.8-.87*wide,damage:0,power:1,sync:ease(t,9.8,14.8),wave:ease(t,10,16),labels:true});
      token(c,800,420-62*wide,1,1,t,q);c.restore();
    }
    film.effects.draw(c,0,q,renderer.reducedFlashes?.3:1);
    if(t>=21){
      c.save();c.globalAlpha=ease(t,21,23);this.plateShot(c,t,1.035-.035*ease(t,22,28));c.restore();
    }
  }
}
