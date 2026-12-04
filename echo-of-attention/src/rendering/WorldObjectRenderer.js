import {drawHeadCell,drawHeadNode,drawCircuit} from './MultiHeadArt.js';
import {drawRelay} from './AttentionArt.js';
import {drawConnection,drawArchiveCell,drawPuzzleStation,drawCoreMatrix} from './EmbeddingArt.js';
import {ATTENTION as A} from '../config.js';

const colorFor=type=>A.COLORS[type]??A.COLORS.MATTER;
function symbol(ctx,name,x,y,size,color){
  ctx.beginPath();
  if(name==='circle')ctx.arc(x,y,size/2,0,Math.PI*2);
  else if(name==='square')ctx.rect(x-size/2,y-size/2,size,size);
  else if(name==='triangle'){ctx.moveTo(x,y-size/2);ctx.lineTo(x+size/2,y+size/2);ctx.lineTo(x-size/2,y+size/2);ctx.closePath();}
  else {ctx.moveTo(x,y-size/2);ctx.lineTo(x+size/2,y);ctx.lineTo(x,y+size/2);ctx.lineTo(x-size/2,y);ctx.closePath();}
  ctx.strokeStyle=color;ctx.stroke();
}
function text(ctx,value,x,y,color='#D8E8F5',size=10){ctx.fillStyle=color;ctx.font=`${size}px monospace`;ctx.textAlign='center';ctx.fillText(String(value),x,y);}

export class WorldObjectRenderer {
  draw(ctx,manager,q={glow:8},time=0,reducedFlashes=false){
    if(!manager)return;
    const nodes=manager.nodeById;
    ctx.save();
    for(const link of manager.links){
      if(['context','decoder','output'].includes(manager.level.sectorId))continue;
      if(manager.level.sectorId==='multi-head'){drawCircuit(ctx,link,manager,q,time);continue;}
      if(link.hiddenUntilReady){drawConnection(ctx,link,q);continue;}
      const from=nodes.get(link.from),to=nodes.get(link.to);
      const x1=from?from.x+from.width/2:link.x1,y1=from?from.y+from.height/2:link.y1;
      const x2=to?to.x+to.width/2:link.x2,y2=to?to.y+to.height/2:link.y2;
      if(!Number.isFinite(x1)||!Number.isFinite(x2))continue;
      ctx.strokeStyle=link.restored?'#00E5FF':'#425067';ctx.lineWidth=link.restored?2:1;ctx.globalAlpha=link.restored?.8:.45;
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
      if(link.pulse>0){const p=1-link.pulse;ctx.fillStyle='#E4FDFF';ctx.shadowColor='#00E5FF';ctx.shadowBlur=q.glow;ctx.beginPath();ctx.arc(x1+(x2-x1)*p,y1+(y2-y1)*p,3,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
    }
    ctx.globalAlpha=1;
    for(const gate of manager.gates){
      const h=gate.height*(1-gate.openAmount),y=gate.y+(gate.height-h)/2;
      if(h<=1)continue;
      ctx.save();ctx.globalAlpha=gate.open?Math.max(.06,1-gate.openAmount):1;ctx.fillStyle='#04263888';ctx.fillRect(gate.x,y,gate.width,h);
      ctx.strokeStyle='#00E5FF';ctx.shadowColor='#00E5FF';ctx.shadowBlur=q.glow;ctx.lineWidth=2;ctx.strokeRect(gate.x+.5,y+.5,gate.width-1,h-1);
      ctx.beginPath();for(let yy=y+8;yy<y+h;yy+=12){ctx.moveTo(gate.x+2,yy);ctx.lineTo(gate.x+gate.width-2,yy);}ctx.stroke();ctx.restore();
    }
    for(const pulse of manager.pulses){
      const first=pulse.path[0],last=pulse.path[pulse.path.length-1];
      const warningTime=reducedFlashes?0:time;
      if(pulse.warning){ctx.save();ctx.globalAlpha=.4+.35*Math.sin(warningTime*12)**2;ctx.strokeStyle='#FF405D';ctx.setLineDash([6,7]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(first.x,first.y);ctx.lineTo(last.x,last.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#FF405D';ctx.beginPath();ctx.arc(first.x,first.y,5+Math.sin(warningTime*8)**2*4,0,Math.PI*2);ctx.fill();ctx.restore();}
      if(pulse.active){ctx.save();ctx.fillStyle='#FF405D';ctx.shadowColor='#FF405D';ctx.shadowBlur=q.glow+5;ctx.fillRect(pulse.x-pulse.width/2,pulse.y-pulse.height/2,pulse.width,pulse.height);ctx.fillStyle='#FFD7DC';for(let i=0;i<4;i++)ctx.fillRect(pulse.x-pulse.width/2+i*6,pulse.y-1,3,2);ctx.restore();}
    }
    for(const shield of manager.shields){
      ctx.save();const c=colorFor(shield.type);ctx.globalAlpha=shield.active?.8:.25;ctx.fillStyle=c+'26';ctx.fillRect(shield.x,shield.y,shield.width,shield.height);
      ctx.strokeStyle=shield.active?c:'#607187';ctx.lineWidth=shield.active?3:1;ctx.shadowColor=c;ctx.shadowBlur=shield.active?q.glow:0;
      ctx.beginPath();ctx.moveTo(shield.x+shield.width/2,shield.y);ctx.lineTo(shield.x+shield.width/2,shield.y+shield.height);ctx.stroke();
      if(shield.active)for(let i=0;i<5;i++){const yy=shield.y+((time*32+i*22)%shield.height);ctx.fillRect(shield.x+3,yy,shield.width-6,2);}
      ctx.restore();
    }
    for(const fragment of manager.fragments){
      if(['encoder','context','decoder','output'].includes(manager.level.sectorId))continue;
      if(fragment.puzzleId&&manager.level.sectorId==='multi-head'){drawHeadCell(ctx,fragment,manager,q);continue;}
      if(fragment.puzzleId){drawArchiveCell(ctx,fragment,manager,q);continue;}
      const x=fragment.x+fragment.width/2,y=fragment.y+fragment.height/2;
      ctx.save();ctx.globalAlpha=fragment.collected?.85:.32+fragment.effectiveWeight*.38;ctx.strokeStyle=colorFor(fragment.type);ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=fragment.revealed?q.glow:0;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(x,y,fragment.width*.42,0,Math.PI*2);ctx.stroke();
      if(fragment.revealed){symbol(ctx,fragment.symbol,x,y,fragment.width*.7,ctx.strokeStyle);if(fragment.structure){ctx.globalAlpha=.8;text(ctx,fragment.structure,x,y+fragment.height+12,ctx.strokeStyle,8);}}
      ctx.restore();
    }
    for(const node of manager.nodes){
      if(['context','decoder'].includes(manager.level.sectorId))continue;
      if(manager.level.sectorId==='multi-head'){drawHeadNode(ctx,node,manager,q);continue;}
      if(manager.level.sectorId==='attention'){drawRelay(ctx,node,manager,time,q);continue;}
      const x=node.x+node.width/2,y=node.y+node.height/2,c=colorFor(node.type);
      ctx.save();ctx.strokeStyle=node.activated?'#FFC857':c;ctx.fillStyle=node.activated?'#FFC857':c;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=node.activated?q.glow+5:node.focused?q.glow:0;ctx.lineWidth=node.activated?3:1.5;
      ctx.beginPath();ctx.arc(x,y,node.width*.42,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=node.activated?.75:.12+node.effectiveWeight*.3;ctx.beginPath();ctx.arc(x,y,node.width*.28,0,Math.PI*2);ctx.fill();
      if(node.activated){ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(x,y,node.width*.55+node.pulse*8,0,Math.PI*2);ctx.stroke();}
      ctx.restore();
    }
    for(const core of manager.processors){
      if(manager.level.restoration&&manager.level.visual==='EMBEDDING')drawCoreMatrix(ctx,core,time,q);
      const x=core.x+core.width/2,y=core.y+core.height/2,c=colorFor(core.type),rotation=time*.25;
      ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.strokeStyle=core.recovered?'#00E5FF':c;ctx.fillStyle='#10172A';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=core.activated?q.glow+7:0;ctx.lineWidth=2;
      ctx.strokeRect(-core.width*.42,-core.height*.42,core.width*.84,core.height*.84);ctx.rotate(-rotation*2);ctx.beginPath();ctx.moveTo(0,-core.height*.28);ctx.lineTo(core.width*.28,0);ctx.lineTo(0,core.height*.28);ctx.lineTo(-core.width*.28,0);ctx.closePath();ctx.fill();ctx.stroke();
      if(core.activated){ctx.globalAlpha=.3+.7*core.progress;ctx.beginPath();ctx.arc(0,0,core.width*.58,0,Math.PI*2*core.progress);ctx.stroke();}
      if(core.activated&&!core.recovered){
        ctx.globalAlpha=.55;ctx.strokeStyle='#8EFAFF';ctx.beginPath();ctx.arc(0,0,core.width*.5+core.progress*44,0,Math.PI*2*core.progress);ctx.stroke();
        for(let i=0;i<10;i++){const angle=time*2+i*Math.PI/5,r=core.width*.62+(1-core.progress)*26;ctx.fillStyle=i%2?'#A855F7':'#00E5FF';ctx.fillRect(Math.cos(angle)*r-1,Math.sin(angle)*r-1,2,2);}
      }
      ctx.restore();
    }
    for(const sw of manager.switches){
      ctx.save();ctx.fillStyle=sw.active?'#00E5FF':'#18233A';ctx.strokeStyle=sw.active?'#00E5FF':colorFor(sw.type);ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=sw.active?q.glow:0;ctx.fillRect(sw.x,sw.y,sw.width,sw.height);ctx.strokeRect(sw.x+.5,sw.y+.5,sw.width-1,sw.height-1);text(ctx,sw.active?'ON':'OFF',sw.x+sw.width/2,sw.y+sw.height/2+3,sw.active?'#07111A':'#B8C6D6',8);ctx.restore();
    }
    for(const puzzle of manager.puzzles){
      if(['encoder','context','decoder'].includes(manager.level.sectorId))continue;
      if(puzzle.kind==='set'||puzzle.kind==='vector'){drawPuzzleStation(ctx,puzzle,manager,q);continue;}
      const elements=manager.elements.filter(e=>e.puzzleId===puzzle.id);
      if(puzzle.kind==='sequence'&&puzzle.clue){
        const {x,y,spacing=40}=puzzle.clue;ctx.save();ctx.strokeStyle='#8EA2BC';ctx.globalAlpha=.7;
        puzzle.solution.forEach((value,i)=>{const cx=x+i*spacing;
          if(['circle','square','triangle','diamond'].includes(value))symbol(ctx,value,cx,y,17,'#A9BED2');
          else text(ctx,value,cx,y+3,'#A9BED2',10);
        });ctx.restore();
      }
      if(puzzle.matrix){
        const {x,y,rows,cols,cells,missingIndex}=puzzle.matrix,cell=28;
        ctx.save();ctx.strokeStyle=puzzle.solved?'#00E5FF':'#667A93';ctx.lineWidth=1;
        for(let i=0;i<rows*cols;i++){const cx=x+(i%cols)*cell,cy=y+Math.floor(i/cols)*cell;ctx.strokeRect(cx,cy,cell,cell);if(i!==missingIndex&&cells?.[i]!==undefined)text(ctx,cells[i],cx+cell/2,cy+cell*.66,'#BFD3E7',10);}
        ctx.restore();
      }
      for(const element of elements){
        const x=element.x+element.width/2,y=element.y+element.height/2,c=colorFor(element.type);
        ctx.save();ctx.strokeStyle=element.selected?'#FFC857':element.focused?c:'#71829A';ctx.fillStyle=element.selected?'#FFC857':'#D4E5F4';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=element.focused?q.glow:0;ctx.lineWidth=element.focused?2:1;
        if(element.symbol)symbol(ctx,element.symbol,x,y,Math.min(element.width,element.height)*.66,ctx.strokeStyle);
        else {ctx.strokeRect(element.x+2,element.y+2,element.width-4,element.height-4);text(ctx,element.value,x,y+4,ctx.strokeStyle,10);}
        ctx.restore();
      }
      if(!puzzle.solved&&elements.length){ctx.save();ctx.strokeStyle='#65768C';ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(elements[0].x+elements[0].width/2,elements[0].y+elements[0].height/2);ctx.lineTo(elements.at(-1).x+elements.at(-1).width/2,elements.at(-1).y+elements.at(-1).height/2);ctx.stroke();ctx.restore();}
    }
    ctx.restore();
  }
}
