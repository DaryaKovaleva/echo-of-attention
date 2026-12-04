import {archive} from '../levels/output.js';
import {ATTENTION} from '../config.js';
import {drawBridge} from './AttentionArt.js';

const tau=Math.PI*2,ice='#DDFBFF',aqua='#79E3D4',blue='#88CDE7',steel='#4C7485';
const cx=o=>o.x+o.width/2;
function line(c,points,ink,width=1){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
function face(c,points,ink){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=ink;c.fill();
}
function arc(c,x,y,rx,ry,ink,w=1,start=0,end=tau){
  c.beginPath();c.ellipse(x,y,rx,ry,0,start,end);c.lineWidth=w;c.strokeStyle=ink;c.stroke();
}
function label(c,s,x,y,ink=ice,size=12){
  c.fillStyle=ink;c.textAlign='center';c.font=size+'px monospace';c.fillText(s,x,y);
}
function sectorArc(c,x,y,r,index,ink,width){
  const a=-Math.PI/2+index*tau/8;
  arc(c,x,y,r,r,ink,width,a+.045,a+tau/8-.045);
}
// Baked silhouettes retain their scale across all three rooms.
export function drawOutputAtlas(c){
  const sky=c.createLinearGradient(0,0,0,620);
  sky.addColorStop(0,'#0A1927');sky.addColorStop(.65,'#234856');sky.addColorStop(1,'#102535');
  c.fillStyle=sky;c.fillRect(0,0,2048,720);
  for(let i=-1;i<10;i++){
    const x=i*224,top=115+(i%3)*51,w=52;
    face(c,[[x,top+19],[x+w,top],[x+w+19,top+9],[x+w+19,580],[x,580]],'#172F40');
    face(c,[[x+w,top],[x+w+19,top+9],[x+w+19,580],[x+w,580]],'#102635');
    for(let j=0;j<9;j++)line(c,[[x+5,top+30+j*29],[x+w-7,top+16+j*29]],'#446270',2);
    line(c,[[x+4,top+19],[x+4,555]],'#638793');
  }
  for(const x of [440,1464]){
    for(let i=0;i<4;i++){
      const r=248+i*12;
      arc(c,x,194,r,r*.72,i%2?'#375967':'#1A3444',i===2?10:2);
    }
    for(let i=0;i<48;i++){
      const a=i*tau/48;
      line(c,[[x+Math.cos(a)*269,194+Math.sin(a)*194],[x+Math.cos(a)*284,194+Math.sin(a)*205]],'#4A737D',i%4?1:4);
    }
  }
  for(let i=0;i<8;i++){
    const x=i*256+12;
    face(c,[[x,-10],[x+88,-10],[x+52,150],[x+22,179]],'#102635');
    line(c,[[x+81,0],[x+48,143],[x+28,164]],'#7195A0',2);
    for(let j=0;j<3;j++)line(c,[[x+17+j*9,0],[x+10+j*5,73]],'#365664',3);
  }
}

function reader(c,f){
  const x=cx(f),y=f.y+f.height/2,col=ATTENTION.COLORS.MEMORY;
  line(c,[[x-13,619],[x-13,593],[x,580],[x,y+23]],'#8299AD',2);
  face(c,[[x,y-25],[x+25,y],[x,y+25],[x-25,y]],'#152536');
  line(c,[[x,y-24],[x+24,y],[x,y+24],[x-24,y],[x,y-24]],col,2);
  line(c,[[x-9,y],[x,y-9],[x+9,y],[x,y+9],[x-9,y]],f.discovered?ice:col,2);
  if(f.discovered)line(c,[[x-9,y+33],[x+9,y+33]],aqua,3);
}
function plate(c,x,y,w,h){
  face(c,[[x-w/2,y+8],[x-w/2+8,y],[x+w/2,y],[x+w/2,y+h-8],[x+w/2-8,y+h],[x-w/2,y+h]],'#102532F5');
  line(c,[[x-w/2,y+12],[x-w/2+12,y],[x+w/2,y]],'#5F8997');
  line(c,[[x-w/2,y+h],[x+w/2-10,y+h],[x+w/2,y+h-10]],'#426470');
}
function wave(c,x,y,u,q,reduced){
  if(u<=0||u>=1)return;
  c.save();
  for(let i=0;i<(q.mid?4:2);i++){
    const t=Math.max(0,u-i*.045),r=25+t*1200;
    c.globalAlpha=(1-u)*(reduced?.15:.58);
    arc(c,x,y,r,r*.53,i%2?aqua:ice,1.4);
  }
  c.restore();
}
function conduit(c,x1,x2,y,live,t,q){
  line(c,[[x1,y],[x2,y]],'#0F2635',12);
  line(c,[[x1,y-6],[x2,y-6]],'#62828C');
  line(c,[[x1,y+5],[x2,y+5]],live?'#67BAAF':'#3B6271');
  if(!live)return;
  line(c,[[x1,y-1],[x2,y-1]],aqua,2);
  if(q.mid)for(let x=x1+(t*80)%188;x<x2;x+=188){
    c.fillStyle=ice;c.fillRect(x,y-2,Math.min(x2-x,19),2);
  }
}
function route(c,l,view,t,q){
  const m=l.objects;
  for(const [i,w] of l.wings.entries()){
    if(!view((w.origin+w.end)/2,(w.end-w.origin)/2+120))continue;
    const readers=w.readers.map(id=>m.fragmentById.get(id)),link=m.linkById.get(w.channel);
    const ports=w.ports.map(id=>m.nodeById.get(id));
    const known=w.order.map((k,step)=>readers[step%readers.length].discovered);
    const path=w.order.map((k,step)=>known[step]?String.fromCharCode(65+k):'·').join(' → ');
    for(const [j,n] of ports.entries()){
      const x=cx(n),y=548,rail=183+j*18,on=n.activated;
      conduit(c,w.origin+40,w.end-70,rail,on,t+j,q);
      if(!view(x,245))continue;
      const shift=on?0:12+j*3;
      // Split load-bearing columns slide into register as each channel recovers.
      const slip=on?n.pulse*16:shift;
      face(c,[[x-78,0],[x-30,0],[x-30,rail-32],[x-51,rail-11],[x-78,rail-11]],'#193541');
      face(c,[[x-78+slip,rail+12],[x-51+slip,rail+12],[x-30+slip,rail+32],[x-30+slip,424],[x-78+slip,458]],'#1B384B');
      line(c,[[x-53,0],[x-53,rail-15]],on?aqua:steel,3);
      line(c,[[x-53+slip,rail+18],[x-53+slip,411],[x-71+slip,429]],on?aqua:steel,3);
      if(known[w.order.indexOf(j)])line(c,[[x,rail+8],[x,468],[x-10,478],[x-10,510]],on?aqua:'#B386D9',2);
      const col=ATTENTION.COLORS[n.type];
      plate(c,x,y-26,56,52);
      if(n.type==='MATTER'){c.strokeStyle=col;c.lineWidth=2;c.strokeRect(x-13,y-13,26,26);}
      else line(c,[[x,y-16],[x+16,y],[x,y+16],[x-16,y],[x,y-16]],col,2);
      label(c,String.fromCharCode(65+j),x,y+5,on?ice:col,14);
      line(c,[[x-16,576],[x-16,610],[x-22,619]],on?aqua:steel,2);
      if(on)line(c,[[x-16,582],[x+16,582]],aqua,3);
      if(known.some(Boolean))label(c,path,x,462,ice);
    }
    for(const f of readers){
      const xx=cx(f);if(!view(xx,200))continue;
      reader(c,f);plate(c,xx,343,240,74);
      label(c,archive[i].sector.toUpperCase()+'  /  OUTPUT',xx,366,blue,11);
      label(c,path,xx,397,f.discovered?ice:'#BE9DDB',16);
      if(readers.length>1&&!readers.every(r=>r.discovered))
        label(c,f===readers[0]?'◇  →':'←  ◇',xx,441,'#D8BAF2',16);
    }
    drawBridge(c,m.bridges[i],link,t,q);
  }
}

function directory(c,l,p,x){
  const m=l.objects;
  plate(c,x,282,654,105);
  // A persistent, spatial directory. Each Memory reader exposes its source and successor.
  // The filled squares locate the physical bays from left to right.
  for(const [j,e] of m.elements.entries()){
    const a=archive[Number(e.value)],sx=x-280+j*80;
    const known=m.fragmentById.get('trace-'+a.fragment).discovered;
    const next=p.solution[p.solution.indexOf(e.value)+1];
    label(c,a.sector.toUpperCase(),sx,316,p.hasSelected(e.value)?aqua:ice,11);
    label(c,known?(next===undefined?'◆':'↓'):'·',sx,340,known?aqua:steel,13);
    if(known&&next!==undefined)label(c,archive[Number(next)].sector.toUpperCase(),sx,362,blue,10);
    if(p.hasSelected(e.value)){c.fillStyle=aqua;c.fillRect(sx-11,376,22,2);}
  }
}
function assembly(c,l,engine,view,t,q,reduced){
  const m=l.objects,p=m.puzzles[0],link=m.links[0];
  for(let j=1;j<p.solution.length;j++){
    const from=m.elements.find(e=>e.value===p.solution[j-1]),to=m.elements.find(e=>e.value===p.solution[j]);
    const x=cx(from),end=cx(to),rail=73+j*9;
    if(!view((x+end)/2,Math.abs(end-x)/2+40))continue;
    const joined=p.progress>j,known=m.fragmentById.get('trace-'+from.id).discovered;
    if(!known&&!joined)continue;
    c.setLineDash(joined?[]:[4,8]);
    line(c,[[x-40,508],[x-40,rail+18],[x-22,rail],[end+22,rail],[end+40,rail+18],[end+40,508]],
      joined?aqua:'#B386CB77',joined?2:1);
    c.setLineDash([]);
  }
  for(const [i,e] of m.elements.entries()){
    const x=cx(e),f=m.fragments[i],middle=(cx(f)+x)/2;
    if(!view(middle,580))continue;
    const a=archive[Number(e.value)],lit=p.hasSelected(e.value);
    const owned=engine.app?.viewProgress?.data.fragments.includes(a.fragment);
    const y=174;
    for(const part of archive)sectorArc(c,middle,y,78,part.arc,
      p.hasSelected(String(part.arc))?aqua:part.arc===a.arc?ice:'#486674',part.arc===a.arc?12:7);
    arc(c,middle,y,62,62,'#7393A1');label(c,a.sector.toUpperCase(),middle,y+5,ice,17);
    directory(c,l,p,middle);
    if(f.discovered)line(c,[[cx(f),516],[cx(f),443],[middle-115,402],[middle+115,402],[x,443],[x,501]],lit?aqua:'#BB94CE',2);
    if(f.discovered&&owned){
      const source=engine.levels?.registry.get(a.trial),lang=engine.app?.settings?.language;
      const record=(source?.restoration?.fragment??source?.fragmentText)?.[lang];
      if(record){plate(c,middle,414,650,28);label(c,record,middle,432,'#B8D4DF',11);}
    }
    reader(c,f);plate(c,x,522,98,52);
    for(const part of archive)sectorArc(c,x,548,18,part.arc,part.arc===a.arc?ice:'#426577',part.arc===a.arc?5:2);
    const trim=e.errorUntil>m.elapsed?'#FF405D':lit?aqua:ATTENTION.COLORS.MATTER;
    line(c,[[x-49,571],[x-49,526],[x-43,520],[x-14,520]],trim,2);
    line(c,[[x+15,576],[x+41,576],[x+49,568]],trim,2);
    label(c,a.fragment,x,491,owned||lit?ice:blue,14);
    // The unawarded OUTPUT fragment has an open socket until it is linked.
    if(owned||lit){c.fillStyle=trim;c.fillRect(x-15,588,30,3);}
    else {c.strokeStyle=blue;c.lineWidth=1;c.strokeRect(x-15,587,30,4);}
    if(lit)conduit(c,x-560,x+560,256,true,t,q);
  }
  if(link.pulse)wave(c,cx(m.elements.find(e=>e.value===p.solution.at(-1))),425,1-link.pulse,q,reduced);
}

function nucleus(c,l,view,t,q,reduced){
  const core=l.objects.processors[0],x=cx(core),y=260,p=core.progress;
  for(let i=0;i<8;i++){
    const live=p*8>=i+1,rail=98+i*14;
    conduit(c,48,x-300,rail,live,t+i,q);
    line(c,[[x-300,rail],[x-250,rail],[x-180-i*4,y-15+i*7]],live?ice:'#577383',live?2:1);
  }
  if(!view(x,920))return;
  const halo=c.createRadialGradient(x,y,12,x,y,376+150*p);
  halo.addColorStop(0,'#DDF8FFB8');halo.addColorStop(.18,'#6ACCCB6B');halo.addColorStop(.55,'#52CDF02A');halo.addColorStop(1,'#48DFE000');
  c.fillStyle=halo;c.fillRect(x-540,y-540,1080,1080);
  for(const a of archive){
    const live=p*8>=a.arc+1,angle=-Math.PI/2+(a.arc+.5)*tau/8;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    sectorArc(c,x,y,164,a.arc,live?ice:'#79A4B2',13);
    sectorArc(c,x,y,183,a.arc,live?aqua:'#466D7B',3);
    line(c,[[x+dx*157,y+dy*157],[x+dx*120,y+dy*120],[x+dx*68,y+dy*68]],live?ice:'#506F80',live?4:2);
    sectorArc(c,x,y,82,a.arc,live?aqua:'#6896A6',4);
  }
  arc(c,x,y,204,204,'#7AADB8',1);
  for(let i=0;i<(q.mid?64:32);i++){
    const a=i*tau/(q.mid?64:32)+t*.018,dx=Math.cos(a),dy=Math.sin(a),r=i%4?210:215;
    line(c,[[x+dx*205,y+dy*205],[x+dx*r,y+dy*r]],i%4?steel:ice);
  }
  arc(c,x,y+12,250,53,'#3E7381',3);arc(c,x,y+12,255,55,aqua);
  c.save();c.translate(x,y);c.rotate(Math.PI/4+t*.08);c.fillStyle='#DDFBFF';c.shadowColor=aqua;c.shadowBlur=q.glow*2;
  c.fillRect(-20,-20,40,40);c.strokeStyle=ice;c.strokeRect(-26,-26,52,52);c.restore();
  line(c,[[x,467],[x,510]],p?ice:aqua,3);
  if(p){wave(c,x,y,p,q,reduced);c.fillStyle='rgba(174,235,245,'+p*(reduced?.045:.12)+')';c.fillRect(x-1280,0,2560,620);}
}
export function drawOutputRoom(c,l,engine,time,q){
  const cam=engine.renderCameraX,view=(x,r)=>x+r>=cam&&x-r<=cam+1280;
  const reduced=engine.renderer.reducedFlashes,t=reduced?0:time;
  c.save();
  if(l.wings)route(c,l,view,t,q);
  else if(l.finalCore)nucleus(c,l,view,t,q,reduced);
  else assembly(c,l,engine,view,t,q,reduced);
  const target=l.objects.confirmTarget();
  if(target){
    const x=cx(target),y=target.y-17;
    c.fillStyle='#102732';c.fillRect(x-21,y-13,42,19);
    label(c,'[ F ]',x,y+1,ice,13);
  }
  c.restore();
}
