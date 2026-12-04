// A distant coordinate volume etched into the existing parallax atlas.
const aqua='#67E4DC', cyan='#40D8F4', ink='#091C2A', pale='#DAFFFF';
const tau=Math.PI*2;
function line(c,x,y,xx,yy,color){
  c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
}
function poly(c,pts,stroke,fill){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}c.strokeStyle=stroke;c.stroke();
}
export function matrixAtlas(c){
  for(let bay=0;bay<2;bay++){
    const ox=410+bay*1024,oy=330;
    const project=(x,y,z)=>[ox+(x-z)*23,oy+(x+z)*9-y*23];
    for(let i=-7;i<=7;i++){
      line(c,...project(-7,0,i),...project(7,0,i),'#34637477');
      line(c,...project(i,0,-7),...project(i,0,7),'#35687966');
      line(c,...project(-7,0,i),...project(-7,7,i),'#32727938');
    }
    for(let y=1;y<=7;y++)line(c,...project(-7,y,-7),...project(-7,y,7),'#33838830');
    for(let x=-5;x<=6;x++)for(let z=-5;z<=5;z++){
      const h=1.2+3.6*Math.exp(-((x-1)**2+(z+1)**2)/16)+Math.sin(x*.8+z*.5)*.9;
      const [px,py]=project(x,h,z),r=2+(x+6)%3;
      c.fillStyle='#69CDC478';c.fillRect(px-r/2,py-r/2,r,r);
      if((x+z)%4===0)line(c,px,py,...project(x,0,z),'#65B5B321');
    }
    for(let i=0;i<8;i++){
      const y=105+i*17;line(c,ox+225,y,ox+265+(i*17)%103,y,'#34757C50');
      c.fillStyle='#48839769';c.fillRect(ox+216,y-1,3,3);
    }
  }
}
function glyph(c,s,x,y,r,color){
  c.strokeStyle=color;c.beginPath();
  if(s==='circle')c.arc(x,y,r,0,tau);
  else if(s==='triangle'){c.moveTo(x,y-r);c.lineTo(x+r,y+r*.8);c.lineTo(x-r,y+r*.8);c.closePath();}
  else if(s==='square')c.rect(x-r*.78,y-r*.78,r*1.56,r*1.56);
  else if(s==='diamond'){c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();}
  c.stroke();
}
function face(c,o,x,y,r,color){
  c.lineWidth=1.8;
  if(o.symbol)glyph(c,o.symbol,x,y,r,color);
  if(o.double)glyph(c,o.symbol,x,y,r*.77,color);
  if(o.digit!=null){
    c.fillStyle=color;c.font='bold '+Math.round(r*(o.symbol ? .60 : 1.35))+'px monospace';
    c.textAlign='center';c.textBaseline='middle';c.fillText(o.digit,x,y+(o.symbol==='triangle'?3:0));c.textBaseline='alphabetic';
  }
}
function lamps(c,x,y,total,on){
  for(let i=0;i<total;i++){c.fillStyle=i<on?aqua:'#2D4956';c.fillRect(x+(i-(total-1)/2)*13-4,y,8,3);}
}
function instrument(c,x,y,w,h,color){
  const l=x-w/2,r=x+w/2,t=y-h/2,b=y+h/2;
  poly(c,[[l+9,t],[r-4,t],[r,t+4],[r,b-10],[r-10,b],[l+4,b],[l,b-4],[l,t+9]],color,ink);
  c.lineWidth=1;line(c,l+12,t+4,r-12,t+4,'#51939680');line(c,l+10,b-4,r-12,b-4,'#2E5F71');
}
export function drawPuzzleStation(c,p,manager,q){
  const ready=manager.conditionMet(p.condition),{x,y,reference,sequence,index}=p.clue;
  const objects=manager.elements.filter(e=>e.puzzleId===p.id);
  c.save();c.textAlign='center';
  const width=sequence?210:122;
  // Suspended reference display and the two signal rails below it.
  for(const dx of [-width/2+12,width/2-12]){
    line(c,x+dx,96,x+dx,y-51,'#74B6C332');c.fillStyle='#47636E';c.fillRect(x+dx-2,y-57,5,7);
  }
  c.globalAlpha=ready?1:.42;
  instrument(c,x,y,width,100,ready?cyan:'#657887');
  if(sequence){
    sequence.forEach((s,i)=>{
      const xx=x+(i-1)*60;
      c.lineWidth=2;glyph(c,s,xx,y-2,16,i<index||i===index&&p.solved?aqua:i===index?pale:'#7394A0');
      if(i===index)line(c,xx-15,y+24,xx+15,y+24,cyan);
      if(i<2){line(c,xx+23,y-2,xx+34,y-2,'#578391');line(c,xx+30,y-5,xx+34,y-2,'#578391');}
    });
  }else{
    face(c,reference,x,y-6,26,ready?pale:'#9DB5C1');
    lamps(c,x,y+33,p.solution.length,p.matched.size);
  }
  const first=objects[0],last=objects.at(-1);
  line(c,first.x-30,605,last.x+last.width+30,605,'#306878');
  for(const e of objects){
    const cx=e.x+e.width/2,cy=e.y+e.height/2,ok=e.matched||p.kind==='vector'&&p.solved&&e.value===p.solution[0];
    const error=e.errorUntil>manager.elapsed;
    const col=error?'#FF627D':ok?aqua:ready&&e.focused?pale:'#5094A5';
    c.fillStyle='#142C39';c.fillRect(cx-4,cy+29,8,620-cy-29);
    c.fillStyle='#4B8392';c.fillRect(cx-21,616,42,4);
    instrument(c,cx,cy,e.width,e.height,col);
    c.shadowColor=col;c.shadowBlur=(e.focused||ok)?q.glow:0;
    face(c,e,cx,cy,21,col);c.shadowBlur=0;
    if(error){line(c,cx-6,cy-47,cx+6,cy-35,col);line(c,cx+6,cy-47,cx-6,cy-35,col);}
    else if(e.focused&&ready&&!ok&&!p.solved)keycap(c,cx,cy-47);
    if(ok){c.fillStyle=aqua;c.fillRect(cx-13,cy+29,26,2);}
  }
  c.restore();
}
function keycap(c,x,y){
  c.fillStyle='#102A38';c.fillRect(x-9,y-8,18,16);c.strokeStyle='#72ABBC';c.lineWidth=1;
  c.strokeRect(x-9,y-8,18,16);c.fillStyle=pale;c.textAlign='center';c.font='11px monospace';c.fillText('F',x,y+4);
}
export function drawArchiveCell(c,f,manager,q){
  const x=f.x+f.width/2,y=f.y+f.height/2;
  const error=f.errorUntil>manager.elapsed;
  const tone=error?'#FF627D':f.selected?'#FFC857':f.matched?aqua:f.focused?pale:'#5B92A2';
  c.save();c.lineWidth=1;
  instrument(c,x,y+57,95,52,'#32616E');
  for(let i=0;i<7;i++){c.fillStyle=i%3?'#194251':'#386878';c.fillRect(x-32+i*10,y+59,5,11);}
  for(let i=2;i>=0;i--)instrument(c,x+i*3,y-i*4,72,80,i?'#335160':tone);
  if(f.revealed){
    c.lineWidth=2;c.shadowColor=tone;c.shadowBlur=q.glow;glyph(c,f.symbol,x,y,20,tone);c.shadowBlur=0;
  }else{
    for(let i=0;i<5;i++)line(c,x-20,y-16+i*8,x+20,y-16+i*8,'#345D6C');
  }
  if(f.selected||f.matched){c.fillStyle=tone;c.fillRect(x-18,y+30,36,3);}
  if(f.focused&&!f.matched)keycap(c,x,y-58);
  c.restore();
}
export function drawConnection(c,link,q){
  if(!link.restored)return;
  const {x1,y1,x2,y2}=link,arch=link.arch??30,t=1-link.pulse;
  // Quadratic arc traced progressively, with a bright lead point.
  const mx=(x1+x2)/2,my=Math.min(y1,y2)-arch;
  const at=v=>[(1-v)**2*x1+2*(1-v)*v*mx+v*v*x2,(1-v)**2*y1+2*(1-v)*v*my+v*v*y2];
  const [x,y]=at(t);
  c.save();c.shadowBlur=q.glow*.7;c.shadowColor=aqua;c.strokeStyle=aqua;c.lineWidth=1.7;c.beginPath();c.moveTo(x1,y1);
  c.quadraticCurveTo(x1+(mx-x1)*t,y1+(my-y1)*t,x,y);c.stroke();c.fillStyle=pale;c.fillRect(x-2,y-2,4,4);c.restore();
}
// The recovered field expands from the assembled lattice into the surrounding volume.
export function drawRestoredField(c,core,remaining,duration){
  const age=duration-remaining, ox=core.x+core.width/2, oy=core.y-110;
  c.save();c.lineWidth=1;
  for(let i=-9;i<=9;i++)for(let j=-5;j<=5;j++){
    const distance=Math.hypot(i,j),local=age*4-distance;
    if(local<=0)continue;
    const growth=Math.min(1,local), tail=Math.max(.15,1-local*.75);
    const x=ox+i*34+j*12, y=oy+j*23-i*7;
    c.globalAlpha=growth*tail*.65;
    if(i<9)line(c,x,y,x+34*growth,y-7*growth,cyan);
    if(j<5)line(c,x,y,x+12*growth,y+23*growth,aqua);
    c.fillStyle=pale;c.fillRect(x-1.5,y-1.5,3,3);
  }
  c.restore();
}
export function drawCoreMatrix(c,core,time,q){
  const x=core.x+core.width/2,y=core.y-110,t=core.progress;
  c.save();
  for(let j=0;j<5;j++)for(let i=0;i<5;i++)for(let k=0;k<3;k++){
    const u=i-2,v=j-2,d=k-1,seed=i*1.62+j*3.8+k*2.1;
    const px=x+(u-d)*17+Math.cos(seed+time*.25)*(1-t)*16;
    const py=y+(u+d)*7+v*16+Math.sin(seed+time*.25)*(1-t)*20;
    c.fillStyle=t>(i+j+k)/12?aqua:'#4D8A9E';c.globalAlpha=.35+.55*t;c.fillRect(px-2,py-2,4,4);
    if(t&&i<4)line(c,px,py,px+17*t,py+7*t,'#73DAE0');
    if(t&&j<4)line(c,px,py,px,py+16*t,'#47ACBE');
  }
  if(core.focused&&!core.activated)keycap(c,x,core.y-18);
  c.restore();
}
