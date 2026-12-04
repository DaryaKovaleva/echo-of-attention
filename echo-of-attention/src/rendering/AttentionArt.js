// Signal paths share the palette of the active Matter beam. Broken fibers sit behind the play plane.
const blue='#66DDEA', pink='#F469AC', tau=Math.PI*2;
function path(c,points,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();
}
function ring(c,x,y,r,color,width=1,start=0,end=tau){
  c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(x,y,r,start,end);c.stroke();
}
function fiber(c,x,y,ex,ey,bend,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(x+(ex-x)*.38,y+bend,x+(ex-x)*.62,ey-bend,ex,ey);c.stroke();
}
export function drawSynapseAtlas(c){
  // Bundled axons and thin dendrites are baked once into the parallax layer.
  const somas=[[0,246],[384,186],[768,342],[1200,210],[1632,326],[2048,246]];
  c.save();
  for(let i=0;i<somas.length-1;i++){
    const [x,y]=somas[i],[ex,ey]=somas[i+1],color=i%2?pink:blue;
    for(let n=-4;n<=4;n++)fiber(c,x,y+n*3,ex,ey+n*3,-88+n*9,color+(n===0?'68':'30'),n===0?2:1);
    for(let j=0;j<4;j++){
      const bx=x+45+j*58,by=y+45+Math.sin(j+i)*34;
      fiber(c,x,y,bx,by,18,color+'40',1);
      path(c,[[bx,by],[bx+20,by+20],[bx+50,by+20]],color+'33');
      c.fillStyle=color+'66';c.fillRect(bx+49,by+19,3,3);
    }
  }
  for(const [x,y] of somas){
    const halo=c.createRadialGradient(x,y,3,x,y,110);
    halo.addColorStop(0,'#34768C42');halo.addColorStop(1,'#15253600');
    c.fillStyle=halo;c.fillRect(x-110,y-110,220,220);
    for(let i=0;i<3;i++)ring(c,x,y,22+i*8,'#68A6B842',1,i*.7,5+i*.7);
    const shell=Array.from({length:7},(_,i)=>[x+Math.cos(i*tau/6)*19,y+Math.sin(i*tau/6)*19]);
    path(c,shell,'#7BBAC878',2);ring(c,x,y,7,'#A6D7E380',3);
    for(let i=0;i<5;i++)path(c,[[x-25+i*9,y+49],[x-24+i*9,y+52]],'#59919A77',2);
  }
  c.restore();
}

// Each three-relay trunk has its own suspended cable and three physical contacts.
export function drawTrunks(c,manager,camera,q,time){
  const nodes=manager.nodes;
  c.save();
  for(let i=0;i<nodes.length;i++){
    const n=nodes[i],next=nodes[i+1],x=n.x+16,rail=n.group==='chain-a'?358:315;
    const end=next?.group===n.group?next.x+16:x+92;
    if(end<camera-80||x>camera+1360)continue;
    const tint=n.group==='chain-a'?blue:pink,live=n.activated,front=live?1-n.pulse:0;
    path(c,[[x,rail],[end,rail]],'#354854',3);
    path(c,[[x,rail+5],[end,rail+5]],'#223847');
    path(c,[[x,rail+10],[x,rail+25],[x-18,rail+43],[x-18,n.y-33],[x,n.y-15]],live?'#458C9B':'#344554');
    if(live){
      c.shadowColor=tint;c.shadowBlur=q.glow*.5;path(c,[[x,rail],[x+(end-x)*front,rail]],tint,1.7);
      c.shadowBlur=0;
      const u=n.pulse?front:(time*.24+i*.31)%1;c.fillStyle='#EAFBFF';c.fillRect(x+(end-x)*u-2,rail-1,4,2);
    }
    c.fillStyle='#101D2D';c.fillRect(x-23,rail-13,46,25);
    for(let j=0;j<3;j++){
      c.fillStyle=nodes[i-n.sequenceIndex+j].activated?tint:'#3E5361';
      c.fillRect(x-14+11*j,rail-3,6,6);
    }
  }
  c.restore();
}

export function drawBridge(c,b,channel,time,q){
  const {x,y,width:w,height:h}=b;
  c.save();
  // Anchor contacts mark the endpoints even before the deck is assembled.
  for(const end of [x,x+w]){
    c.fillStyle=b.isSolid?blue:'#85466B';c.fillRect(end-3,y-2,6,5);
    path(c,[[end-5,y+4],[end,y+12],[end+5,y+4]],'#436275');
  }
  if(!b.isSolid){c.restore();return;}
  c.fillStyle='#122636';c.fillRect(x,y,w,h);c.fillStyle='#243F4C';c.fillRect(x,y+3,w,4);
  c.shadowColor=blue;c.shadowBlur=q.glow*.65;path(c,[[x,y+1],[x+w,y+1]],blue,2);c.shadowBlur=0;
  const front=1-channel.pulse;
  for(let j=0;j<w;j+=16){
    const t=j/w,assembly=Math.min(1,Math.max(0,(front*1.18-t)*6));
    path(c,[[x+j,y+6],[x+j+9,y+h-4],[x+j+15,y+h-4]],assembly>.85?'#4E7584':'#385662');
    if(channel.pulse&&assembly<1){
      for(let k=0;k<3;k++){
        const dx=Math.sin(j+k*13)*(1-assembly)*10,dy=(1-assembly)*(6+(j+k*73)%34);
        c.fillStyle=k===1?'#F18DB7':'#9DE6E8';c.fillRect(x+j+4*k+dx,y+8-dy,2,2);
      }
    }
  }
  const signal=(time*77)%w;c.fillStyle='#D5FEFF';c.fillRect(x+signal,y+2,4,1);
  c.restore();
}

export function drawRelay(c,node,manager,time,q){
  const x=node.x+node.width/2,y=node.y+node.height/2,r=node.width*.46;
  const live=node.activated,ready=node.simultaneous||manager.nodeReady(node);
  const col=live?blue:node.focused?'#EEFFFF':ready?'#82BCCA':'#586574';
  c.save();
  if(!node.simultaneous){
    path(c,[[x-6,y+r],[x-6,y+r+11],[x,y+r+17],[x+6,y+r+11],[x+6,y+r]],'#4E7082');
    ring(c,x,y,r+8,col+'80',1,-2.6,-.5);ring(c,x,y,r+8,col+'80',1,.5,2.6);
  }
  c.fillStyle='#101C2D';c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  c.shadowColor=col;c.shadowBlur=live||node.focused?q.glow:0;ring(c,x,y,r,col,1.6);
  const unit=live?r*.44:r*(.22+.09*Math.sin(time*2+x*.007));
  c.fillStyle=live?blue:node.focused?'#FFFFFF':ready?pink:'#687082';
  c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-unit,-unit,unit*2,unit*2);c.restore();
  if(node.pulse)ring(c,x,y,r+(1-node.pulse)*32,blue+Math.round(node.pulse*150).toString(16).padStart(2,'0'));
  c.restore();
}

// Faults are local to their relay. Once repaired, the halves meet and the signal flows steadily.
export function drawFault(c,node,time,q){
  const cx=node.x+16,cy=node.y-84,active=node.activated,repair=active?1-node.pulse:0;
  c.save();c.globalAlpha=.47;
  for(let i=-2;i<=2;i++){
    const yy=cy+i*12,shift=(1-repair)*(9+i*2+Math.sin(time*2+i)*4),col=active?blue:pink;
    path(c,[[cx-182,yy-18],[cx-100,yy-18],[cx-52,yy+6],[cx-shift,yy+6]],col);
    path(c,[[cx+shift,yy+6+shift],[cx+57,yy+6],[cx+95,yy-18],[cx+174,yy-18]],active?blue:'#819FAA');
    if(q.mid){
      const p=((time*36+i*61)%150+150)%150;c.fillStyle=col;
      c.fillRect(cx-180+p,yy+(p<80?-19:Math.min(5,-19+(p-80)*.5)),5,2);
    }
  }
  c.restore();
}
export function drawCascadeCore(c,core,time,q,remaining=0,duration=1){
  const x=core.x+core.width/2,y=core.y-70;
  const progress=remaining>0?1+(duration-remaining)*1.25:core.progress;
  c.save();
  let tips=[[x,y]];
  for(let depth=0;depth<4;depth++){
    const next=[],stage=Math.max(0,Math.min(1,progress-depth*.79));
    for(const [px,py] of tips)for(const side of [-1,1]){
      const ex=px+side*(134/(depth+1)),ey=py-40;
      path(c,[[px,py],[ex,ey]],'#345267');
      if(stage>0){
        const sx=px+(ex-px)*stage,sy=py+(ey-py)*stage;
        c.shadowColor=side<0?blue:pink;c.shadowBlur=q.glow*.65;
        path(c,[[px,py],[sx,sy]],c.shadowColor,1.7);c.fillStyle='#E4FAFF';c.fillRect(sx-2,sy-2,4,4);c.shadowBlur=0;
      }
      next.push([ex,ey]);
    }
    tips=next;
  }
  ring(c,x,y,9+Math.sin(time*2),blue);
  if(core.focused&&!core.activated){
    c.textAlign='center';c.fillStyle='#CAFAFF';c.font='11px monospace';c.fillText('[F]',x,core.y-16);
  }
  c.restore();
}
