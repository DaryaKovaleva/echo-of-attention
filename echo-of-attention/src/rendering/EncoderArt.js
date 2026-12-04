const ice='#A4FAF1',teal='#36E5CE',blue='#67DFFF',memory='#C2A4FF',amber='#FFD283',red='#FF6979';
const tau=2*Math.PI;
function line(c,points,color,width=1){
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function caption(c,value,x,y,size,color,align='center'){
  c.font=`${size}px monospace`;c.textAlign=align;c.fillStyle=color;c.fillText(value,x,y);
}
function panel(c,x,y,w,h,cut,fill,stroke){
  c.beginPath();c.moveTo(x+cut,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h-cut);
  c.lineTo(x+w-cut,y+h);c.lineTo(x,y+h);c.lineTo(x,y+cut);c.closePath();
  c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1;c.stroke();
}
function packet(c,x,y,color,size=4){
  c.fillStyle=color;c.fillRect(x-size/2,y-1.5,size,3);
}
function glyph(c,value,x,y,r,color){
  c.beginPath();
  if(value==='circle')c.arc(x,y,r,0,tau);
  else if(value==='square')c.rect(x-r,y-r,r*2,r*2);
  else {
    const corners=value==='triangle'?[[0,-r],[r,r],[-r,r]]:[[0,-r],[r,0],[0,r],[-r,0]];
    corners.forEach(([dx,dy],i)=>i?c.lineTo(x+dx,y+dy):c.moveTo(x+dx,y+dy));c.closePath();
  }
  c.lineWidth=2;c.strokeStyle=color;c.stroke();
}

// Static silicon stacks on the existing parallax atlas. The fins and bond wires
// have no sockets or glyphs, so only foreground equipment reads as interactive.
export function encoderAtlas(c){
  for(let i=0;i<5;i++){
    const x=i*430-130,y=152+(i%3)*37;
    for(let k=0;k<8;k++){
      const dy=k*12;
      c.beginPath();c.moveTo(x,y+dy);c.lineTo(x+220,y-39+dy);c.lineTo(x+334,y+5+dy);
      c.lineTo(x+113,y+49+dy);c.closePath();c.fillStyle=k?'#102932':'#19404A';c.fill();
      line(c,[[x,y+dy],[x+113,y+49+dy],[x+334,y+5+dy]],k%3?'#21404C':'#2A5360',2);
    }
    for(let n=0;n<20;n++){
      const xx=x+11*n;line(c,[[xx,y+106-n*1.9],[xx,y+157-n*1.9],[xx+54,y+195-n*1.9],[xx+54,615]],'#19404B',2);
    }
  }
}
function address(p,v){return v===p.start?'IN':v===p.end?'OUT':v;}
function diagram(c,p,x,manager,time,index){
  const {columns}=p.board,w=810,h=232,y=160,left=x-w/2;
  const slot=(col,row)=>[left+63+col*(w-126)/(columns.length-1),y+71+row*57];
  const positions=new Map();
  columns.forEach((col,i)=>col.forEach((v,j)=>{if(v!==null)positions.set(v,slot(i,j));}));
  panel(c,left,y,w,h,16,'#071A22F5','#3B6972');
  line(c,[[left+17,y+38],[left+w-18,y+38]],'#264852');
  caption(c,`ENCODER   /   ${index===0?'A':'B'}   ·   SIGNAL MATRIX`,left+26,y+25,12,ice,'left');
  caption(c,p.solved?'IN → OUT':address(p,p.route.at(-1)??p.start)+'   /   OUT',left+w-23,y+25,12,p.solved?teal:'#8BB1BC','right');
  for(const edge of p.edges){
    if(!p.visible(edge,manager.fragmentById))continue;
    const [ax,ay]=positions.get(edge.from),[bx,by]=positions.get(edge.to);
    const active=p.route.includes(edge.from)&&p.route[p.route.indexOf(edge.from)+1]===edge.to;
    const color=active?teal:edge.trace?'#A08AC8':'#547B88';
    line(c,[[ax,ay],[bx,by]],color,active?3:1.4);
    const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
    const tx=ax+dx*.61,ty=ay+dy*.61;
    line(c,[[tx-ux*6-uy*3,ty-uy*6+ux*3],[tx,ty],[tx-ux*6+uy*3,ty-uy*6-ux*3]],color,1.5);
    if(active){const k=(time*.66)%1;packet(c,ax+dx*k,ay+dy*k,ice);}
  }
  for(const [v,[cx,cy]] of positions){
    const active=p.route.includes(v),color=active?teal:'#7C98A1';
    panel(c,cx-21,cy-13,42,26,5,active?'#123F43':'#0C202A',color);
    caption(c,address(p,v),cx,cy+4,13,active?ice:'#CEE1E4');
    if(p.edges.some(e=>e.from===v&&e.trace))packet(c,cx,cy-14,memory,8);
  }
}
function terminal(c,e,label,color,options={}){
  const x=e.x+e.width/2,y=e.y+e.height/2,w=e.width+25,h=e.height+14;
  line(c,[[x,y+h/2],[x,617]],'#2F5866',6);
  panel(c,x-w/2,y-h/2,w,h,9,'#10232D',color);
  line(c,[[x-w/2+8,y-h/2+7],[x-4,y-h/2+7]],color,2);
  if(options.symbol)glyph(c,label,x,y+1,15,color);
  else caption(c,label,x,y+7,22,color);
  if(options.memory)glyph(c,'diamond',x+w/2-3,y-h/2+1,5,memory);
  if(options.prompt)caption(c,'[ F ]',x,y+h/2+17,11,ice);
}
function routeRoom(c,p,manager,camera,time,index){
  const {x,bays}=p.board;
  for(let i=0;i<bays;i++){
    const cx=x+512+1024*i;if(cx<camera-425||cx>camera+1705)continue;
    diagram(c,p,cx,manager,time,index);
  }
  const enabled=manager.conditionMet(p.condition);
  for(const e of manager.elements.filter(e=>e.puzzleId===p.id)){
    const cx=e.x+e.width/2;if(cx<camera-100||cx>camera+1380)continue;
    const links=p.edges.filter(edge=>edge.from===e.value);
    const memoryPort=links.some(edge=>edge.trace);
    const outgoing=links.filter(edge=>p.visible(edge,manager.fragmentById)).map(edge=>address(p,edge.to));
    const hidden=links.some(edge=>!p.visible(edge,manager.fragmentById));
    const selected=p.route.includes(e.value);
    const color=e.errorUntil>manager.elapsed?red:selected?teal:e.focused&&enabled?ice:'#80AAB7';
    terminal(c,e,address(p,e.value),color,{memory:memoryPort,prompt:enabled&&e.focused&&!p.solved});
    const labels=[...outgoing,...(hidden?['◇']:[])];
    caption(c,labels.length?'→  '+labels.join('  /  '):'─',cx,e.y-26,13,hidden?memory:'#9FC2C7');
    if(selected)packet(c,cx,604,teal,20);
  }
}
function cpuRoom(c,p,manager,camera,time,q){
  const units=manager.elements,centers=units.map(e=>e.x+e.width/2);
  const trs=p.transfer,age=trs?manager.elapsed-trs.time:Infinity;
  for(let i=0;i<4;i++){
    const y=429+i*5;line(c,[[centers[0],y],[centers[2],y]],p.solved?'#308D88':'#254B5B');
    if(age<1.4){
      const k=Math.max(0,Math.min(1,age/1.2-i*.04));
      packet(c,centers[trs.from]+(centers[trs.to]-centers[trs.from])*k,y,ice,26);
    }
  }
  units.forEach((e,i)=>{
    const x=centers[i];if(x<camera-160||x>camera+1440)return;
    const load=p.loads[i],color=load>40?red:load>=30?blue:'#6895B2',selected=p.source===i;
    const border=e.errorUntil>manager.elapsed?red:selected?amber:color;
    panel(c,x-122,217,244,355,24,'#0B1D28F8','#42606F');
    for(const side of [-1,1]){
      for(let n=0;n<21;n++){
        const yy=243+14*n;line(c,[[x+side*125,yy],[x+side*143,yy-4]],'#315462',4);
      }
    }
    panel(c,x-106,233,212,186,12,'#08151D',border);
    caption(c,'CPU   /   0'+(i+1),x,264,16,'#BAD0D6');
    c.save();c.shadowColor=color;c.shadowBlur=q.glow;caption(c,load+'%',x,329,51,color);c.restore();
    for(let k=0;k<10;k++){
      c.fillStyle=k<load/10?color:'#253942';c.fillRect(x-80+16*k,351,13,13);
    }
    line(c,[[x-32,369],[x-32,373],[x-16,373],[x-16,369]],blue);
    caption(c,'30–40%',x,398,15,blue);
    for(let k=0;k<5;k++)line(c,[[x-72+k*36,420],[x-72+k*36,454],[x+(k-2)*8,486],[x+(k-2)*8,499]],'#38616F');
    const symbol=p.solved?'✓':selected?'−10':p.source!==null?'+10':'⇄';
    terminal(c,e,symbol,border,{prompt:e.focused&&!p.solved});
    if(selected)line(c,[[x-59,504],[x-68,504],[x-68,572],[x-59,572]],amber,3);
    if(age<1.4&&(i===trs.from||i===trs.to))caption(c,i===trs.from?'−10':'+10',x+71,293-age*15,15,color);
    if(p.solved&&age<2){
      c.save();c.globalAlpha=Math.max(0,1-age/2);c.strokeStyle=teal;c.lineWidth=3;
      c.strokeRect(x-115,237+Math.min(1,age/1.7)*316,230,3);c.restore();
    }
  });
}
function patternRoom(c,p,manager,camera){
  const {x,unit,cells,gap,hint}=p.clue;if(x<camera-700||x>camera+1980)return;
  const discovered=manager.fragmentById.get(hint).discovered;
  const w=cells.length*60+48,y=257;
  panel(c,x-w/2,y,w,118,15,'#081B24F7',p.solved?teal:'#4F7781');
  for(const [i,value] of cells.entries()){
    const cx=x+(i-(cells.length-1)/2)*60;
    if(i===gap&&!p.solved){
      c.save();c.setLineDash([4,5]);c.strokeStyle='#B0BFC5';c.strokeRect(cx-19,y+40,38,38);c.restore();
    }else glyph(c,value??p.solution[0],cx,y+59,14,i===gap?teal:ice);
    if(i<cells.length-1)packet(c,cx+30,y+59,'#3A5963',3);
  }
  if(discovered){
    for(let i=0;i<unit.length;i++)glyph(c,unit[i],x+(i-(unit.length-1)/2)*37,413,9,memory);
  }
  const fragment=manager.fragmentById.get(hint);
  terminal(c,fragment,'diamond',discovered?memory:'#9F8ABF',{symbol:true});
  for(const e of manager.elements.filter(e=>e.puzzleId===p.id)){
    const matched=p.solved&&e.value===p.solution[0];
    const color=e.errorUntil>manager.elapsed?red:matched?teal:e.focused?ice:'#86A8B6';
    terminal(c,e,e.symbol,color,{symbol:true,prompt:e.focused&&!p.solved});
    if(matched)line(c,[[e.x+30,490],[e.x+30,448],[x,448],[x,424]],'#36B7B0',2);
  }
}
function reactor(c,level,time){
  const core=level.objects.processors[0],x=core.x+core.width/2,y=352;
  const remaining=core.recovered?1:core.progress;
  // The die rebuilds one diagonal at a time as the real ProcessorCore charges.
  panel(c,x-125,y-135,250,119,16,'#0B2029','#3C6871');
  for(let row=0;row<6;row++)for(let col=0;col<12;col++){
    const on=(row+col+1)/17<=remaining;
    c.fillStyle=on?(col%3===0?'#83EEDD':'#39ACAB'):'#1D3843';
    c.fillRect(x-108+col*18,y-117+row*13,14,8);
  }
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const offset=21*i;
    const points=[[x+side*124,y-97+offset],[x+side*(172+offset),y-97+offset],
      [x+side*(213+offset),y-56+offset],[x+side*485,y-56+offset]];
    line(c,points,i/4<remaining?'#4BAEAB':'#264650',2);
    if(core.activated){
      const k=(time*.54+i*.24)%1;
      packet(c,x+side*(214+offset+(271-offset)*k),y-56+offset,ice,9);
    }
  }
  for(let i=0;i<7;i++){
    const width=125-i*9,yy=y+i*10;
    line(c,[[x-width,yy],[x-78,yy+25],[x+76,yy+25],[x+width,yy]],i/7<remaining?teal:'#315666',3);
  }
  for(let lane=0;lane<7;lane++){
    const xx=x+(lane-3)*14;
    line(c,[[xx-59,y-88],[xx-59,y-35],[xx,y+10],[xx,y+143]],lane/7<remaining?'#55D9CD':'#32525D',2);
    if(core.activated)packet(c,xx,y+15+(time*85+lane*14)%121,ice,4);
  }
  if(core.recovered){
    c.save();c.translate(x,core.y+46);c.scale(1,.58);
    for(let i=0;i<3;i++){const k=(time*.38+i/3)%1;c.globalAlpha=(1-k)*.6;c.strokeStyle=teal;c.lineWidth=2;c.beginPath();c.arc(0,0,56+k*320,0,tau);c.stroke();}
    c.restore();
  }else if(core.focused&&level.objects.conditionMet(core.condition))caption(c,'[ F ]',x,607,12,ice);
}
export function drawEncoderRoom(c,level,engine,time,q){
  const camera=engine.renderCameraX,m=level.objects;
  c.save();
  m.puzzles.forEach((p,index)=>{
    if(p.kind==='route')routeRoom(c,p,m,camera,time,index);
    else if(p.kind==='load')cpuRoom(c,p,m,camera,time,q);
    else if(p.kind==='pattern')patternRoom(c,p,m,camera);
  });
  if(level.restoration)reactor(c,level,time);
  c.restore();
}
