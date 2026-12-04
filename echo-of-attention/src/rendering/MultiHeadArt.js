import {ATTENTION} from '../config.js';

const {MATTER:blue,MEMORY:violet}=ATTENTION.COLORS;
const tau=2*Math.PI;
function trace(c,points,color,width=1){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function lens(c,x,y,type,size,fill=false){
  c.save();c.translate(x,y);if(type==='MEMORY')c.rotate(Math.PI/4);
  if(fill)c.fillRect(-size,-size,size*2,size*2);
  else c.strokeRect(-size,-size,size*2,size*2);
  c.restore();
}

// Two etched routing planes. The environment tiles this atlas using its normal parallax profile.
export function drawLayerAtlas(c){
  c.save();
  for(let bay=0;bay<2;bay++){
    const cx=480+bay*1024;
    for(const [layer,tint] of [blue,violet].entries()){
      const cy=260+layer*48,side=layer?-1:1;
      for(let lane=-5;lane<=5;lane++){
        const y=cy+lane*9;
        trace(c,[[cx-512,y-side*84],[cx-320+lane*4,y-side*84],[cx-180+lane*4,y],[cx+160,y],[cx+310,y+side*84],[cx+512,y+side*84]],tint+(lane===0?'62':'29'),lane===0?2:1);
      }
      c.save();c.translate(cx+side*80,cy);c.scale(1,.43);c.rotate(Math.PI/4);
      c.fillStyle=layer?'#21172FEA':'#102A36ED';c.strokeStyle=tint+'75';
      c.fillRect(-92,-92,184,184);c.strokeRect(-92,-92,184,184);
      for(let k=-72;k<=72;k+=18){
        trace(c,[[k,-76],[k,76]],tint+'25');trace(c,[[-76,k],[76,k]],tint+'25');
        for(const end of [-1,1]){c.fillStyle=tint+'68';c.fillRect(k,end*91,5,4);}
      }
      c.restore();
    }
    for(let n=0;n<6;n++){
      const x=cx-135+n*49,y=265+Math.abs(n-2.5)*7;
      trace(c,[[x,y],[x,y+62]],'#BAA9FC35');c.fillStyle='#ADA7DA77';c.fillRect(x-2,y+61,4,2);
    }
  }
  c.restore();
}

function ring(c,x,y,r,time,color){
  c.save();c.translate(x,y);c.scale(1,.46);c.strokeStyle=color;c.lineWidth=2;
  for(let i=0;i<3;i++){const a=time+i*tau/3;c.beginPath();c.arc(0,0,r,a,a+1.62);c.stroke();}
  c.restore();
}
export function drawLayerRings(c,camera,time,q){
  const offset=(camera*(q.mid?.38:0))%1024;
  for(let x=480-offset;x<1450;x+=1024){
    ring(c,x+80,260,107,time*.21,blue+'56');
    ring(c,x-80,308,104,-time*.17,violet+'68');
  }
}
export function drawCircuit(c,link,m,q,time){
  if(link.revealedBy&&!m.fragmentById.get(link.revealedBy).revealed)return;
  const from=m.nodeById.get(link.from),to=m.nodeById.get(link.to);
  const x=from?from.x+16:link.x1,y=from?from.y+16:link.y1;
  const ex=to?to.x+16:link.x2,ey=to?to.y+16:link.y2;
  const color=ATTENTION.COLORS[link.type],rail=link.rail??(link.type==='MEMORY'?410:366);
  const dir=Math.sign(ex-x),points=[[x,y],[x,rail+14],[x+dir*14,rail],[ex-dir*14,rail],[ex,rail+14],[ex,ey]];
  c.save();c.shadowColor=color;c.shadowBlur=link.restored?q.glow*.45:0;
  trace(c,points,color+(link.restored?'A0':'40'),link.restored?2:1);
  if(link.restored){
    const phase=(time*.4)%1;
    c.fillStyle=color;c.fillRect(x+dir*14+(ex-x-dir*28)*phase-4,rail-1.5,8,3);
  }
  c.restore();
}
export function drawHeadNode(c,n,m,q){
  const x=n.x+16,y=n.y+16,col=ATTENTION.COLORS[n.type];
  const ready=n.requires.every(id=>m.nodeById.get(id).activated);
  c.save();c.translate(x,y);
  c.fillStyle='#0D1829';c.strokeStyle=col+(ready?'BB':'4D');c.lineWidth=1.5;
  c.beginPath();c.arc(0,0,22,0,tau);c.fill();c.stroke();
  c.shadowColor=col;c.shadowBlur=n.activated?q.glow:0;c.strokeStyle=col;c.fillStyle=col;
  c.globalAlpha=n.activated||ready?1:.4;lens(c,0,0,n.type,7,n.activated);
  if(n.focused||n.activated){
    c.lineWidth=2;c.beginPath();c.arc(0,0,26,-Math.PI/2,-Math.PI/2+tau*(n.activated?1:n.effectiveWeight));c.stroke();
  }
  if(n.group===n.type){
    const circuit=m.nodes.filter(o=>o.group===n.group);
    circuit.forEach((o,i)=>{
      c.fillStyle=o.activated?col:'#35435C';c.fillRect((i-1)*10-3,31,6,3);
      if(o===n){c.fillStyle=col;c.fillRect((i-1)*10-2,37,4,1);}
    });
  }
  c.restore();
}
export function drawHeadCell(c,f,m,q){
  const x=f.x+f.width/2,y=f.y+f.height/2,color=ATTENTION.COLORS[f.type];
  c.save();c.fillStyle='#0D182A';c.strokeStyle=f.errorUntil>m.elapsed?'#FF647F':color;
  c.lineWidth=f.focused||f.selected?2:1;c.fillRect(f.x,f.y,f.width,f.height);c.strokeRect(f.x+.5,f.y+.5,f.width-1,f.height-1);
  c.fillStyle=color;lens(c,x,f.y-10,f.type,3,true);
  c.shadowColor=color;c.shadowBlur=f.focused?q.glow:0;
  if(f.revealed){
    c.beginPath();
    if(f.symbol==='circle')c.arc(x,y,13,0,tau);
    else if(f.symbol==='triangle'){c.moveTo(x,y-14);c.lineTo(x+14,y+11);c.lineTo(x-14,y+11);c.closePath();}
    else {lens(c,x,y,f.symbol==='diamond'?'MEMORY':'MATTER',11);}
    c.stroke();
  }else for(let i=-2;i<=2;i++)trace(c,[[x-15,y+i*5],[x+15,y+i*5]],color+'45');
  if(f.matched||f.selected){c.fillStyle=f.matched?'#9AF4D4':'#FFC857';c.fillRect(x-16,f.y+f.height-5,32,3);}
  if(f.focused&&!f.matched){c.fillStyle='#D7EEFA';c.font='12px monospace';c.textAlign='center';c.fillText('[F]',x,f.y-26);}
  c.restore();
}

export function drawMultiHeadRoom(c,level,engine,time,q){
  const m=level.objects;
  c.save();c.textAlign='center';c.font='12px monospace';
  for(const station of level.stations??[]){
    const p=m.puzzleById.get(station.puzzleId);
    c.fillStyle='#C7CBED';c.fillText('□ ↔ ◇',station.x,467);
    for(let i=0;i<p.solution.length;i++){
      c.fillStyle=i<p.progress?'#A3E8DD':'#394861';c.fillRect(station.x+(i-(p.solution.length-1)/2)*15-5,479,10,3);
    }
  }
  const core=m.processors[0];
  if(core){
    const x=core.x+core.width/2,y=core.y+core.height/2;
    const ready=m.conditionMet(core.condition),boot=Boolean(level.memoryProcessor);
    const circuits=boot?m.nodes.filter(n=>core.condition.allNodes.includes(n.id)):m.nodes;
    for(const [i,n] of circuits.entries()){
      c.fillStyle=n.activated?ATTENTION.COLORS[n.type]:'#38475A';
      lens(c,x+(i-(circuits.length-1)/2)*14,y+62,n.type,3.5,true);
    }
    if(boot){
      const contacts=m.nodes.filter(n=>n.simultaneous);
      const [first,last]=contacts;
      const contactY=first.y-18,middle=(first.x+last.x)/2+16;
      trace(c,[[first.x+16,contactY+5],[first.x+16,contactY],[last.x+16,contactY],[last.x+16,contactY+5]],blue+'85');
      c.fillStyle='#9BC8D8';c.fillText('□ + □',middle,contactY-8);
      if(!core.activated){
        trace(c,[[x-25,y-24],[x-10,y-9],[x-15,y+1],[x+2,y+18]],'#917A9F',2);
      }
      ring(c,x,y,50+core.progress*5,time*.45,core.recovered?violet:'#7C668D');
      const wave=m.elapsed-(level.memoryWaveStart??-10);
      if(wave>=0&&wave<1){
        c.globalAlpha=(1-wave)*(engine.renderer.reducedFlashes?.25:.85);c.strokeStyle=violet;c.lineWidth=2;
        c.beginPath();c.arc(x,y,48+wave*220,0,tau);c.stroke();c.globalAlpha=1;
      }
      if(core.recovered&&Math.abs(engine.player.x+16-x)<205){
        c.fillStyle='#DEBCFF';c.fillText('◇ MEMORY  [E]',x,y-68);
      }
    }else{
      const merging=ready?1:0,remaining=engine.app?.sectorBannerRemaining??0;
      const sync=remaining?1-remaining/level.restoration.duration:0;
      for(const [i,col] of [blue,violet].entries()){
        const side=i?1:-1,ox=x+side*(1-core.progress)*38,oy=y-113;
        ring(c,ox,oy,52+sync*28,side*time*.62,col+(ready?'D8':'58'));
        if(merging){
          c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(x+side*164,oy-52);
          c.bezierCurveTo(x+side*130,oy+10,ox,oy-44,ox,oy);c.lineTo(x,y-39);c.stroke();
          c.fillStyle=col;const t=(time*.65)%1;c.fillRect(ox+(x-ox)*t-2,oy+(y-39-oy)*t-2,4,4);
        }
      }
      if(ready&&!core.activated){
        c.fillStyle=blue;c.fillText(core.focused?'□ MATTER  [F]':'□ MATTER',x,y+83);
      }
    }
  }
  c.restore();
}
