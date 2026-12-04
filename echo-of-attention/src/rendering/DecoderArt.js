import {drawBridge,drawRelay} from './AttentionArt.js';

const cyan='#71E2ED',rose='#F26B98',red='#FC5A71',violet='#CB9AFF',pale='#E4EDF5',dim='#555069';
const tau=Math.PI*2;
const center=o=>o.x+o.width/2;
function line(c,points,color,w=1){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function face(c,points,color,edge){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();
  c.fillStyle=color;c.fill();if(edge){c.lineWidth=1;c.strokeStyle=edge;c.stroke();}
}
function ellipse(c,x,y,rx,ry,color,w=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function glyph(c,name,x,y,r,color){
  if(name==='circle'){ellipse(c,x,y,r,r,color,2);return;}
  const shapes={square:[[-1,-1],[1,-1],[1,1],[-1,1]],diamond:[[0,-1.2],[1.12,0],[0,1.2],[-1.12,0]],
    triangle:[[0,-1.12],[1.08,.9],[-1.08,.9]],hexagon:[[-.5,-1],[.5,-1],[1.08,0],[.5,1],[-.5,1],[-1.08,0]],
    cross:[[-.36,-1],[.36,-1],[.36,-.36],[1,-.36],[1,.36],[.36,.36],[.36,1],[-.36,1],[-.36,.36],[-1,.36],[-1,-.36],[-.36,-.36]]};
  const shape=shapes[name];line(c,[...shape,shape[0]].map(([a,b])=>[x+a*r,y+b*r]),color,2);
}
function arrow(c,x,y,col){
  line(c,[[x-10,y],[x+9,y],[x+4,y-4]],col);line(c,[[x+9,y],[x+4,y+4]],col);
}
function lamp(c,x,y,col,w=5){c.fillStyle=col;c.fillRect(x-w/2,y-1,w,2);}
function caption(c,value,x,y,col,size=10){
  c.textAlign='center';c.fillStyle=col;c.font=size+'px monospace';c.fillText(value,x,y);
}

// Each suspended server is assembled from six sheared silicon wafers.
// Their separation is decorative and decreases as data returns.
function waferStack(c,x,y,index,stable,t,detail){
  const drift=1-stable,w=96+index%3*17;
  for(let k=5;k>=0;k--){
    const shift=drift*(Math.sin(k*2.7+index)*24+Math.sin(t*.62+index+k)*4);
    const xx=x+shift,yy=y+k*(12+4*drift),dy=drift*Math.cos(k+index)*5;
    const damaged=k+.5<drift*6,rim=damaged?'#89405B':'#487F91';
    face(c,[[xx-w,yy],[xx-18,yy-31],[xx+w,yy-7],[xx+18,yy+24]],damaged?'#271D30':'#183143',rim);
    face(c,[[xx-w,yy],[xx+18,yy+24],[xx+18,yy+35],[xx-w,yy+11]],damaged?'#1B1929':'#152B3A',damaged?'#473044':'#31556B');
    face(c,[[xx+18,yy+24],[xx+w,yy-7],[xx+w,yy+4],[xx+18,yy+35]],'#101827',rim);
    line(c,[[xx-w+11,yy+5],[xx-56,yy+11]],rim,2);
    if(detail)for(let j=0;j<6;j++)lamp(c,xx+28+j*10,yy+25-j*3.8+dy*.1,rim,4);
    if(k===0){
      for(let j=0;j<3;j++)line(c,[[xx-w+25+j*12,yy],[xx-19+j*12,yy-21],[xx+19+j*12,yy-13]],rim);
      face(c,[[xx-24,yy-2],[xx-2,yy-10],[xx+26,yy-4],[xx+4,yy+5]],stable>.7?'#498693':'#9F4666');
    }
  }
}
function background(c,l,engine,time,q,stable){
  const cam=engine.renderCameraX,t=engine.renderer.reducedFlashes?0:time;
  // Tile in parallax space so stacks span long stretches without large textures.
  c.save();c.translate(cam*.65,0);
  const start=Math.floor((cam*.35-240)/420);
  for(let i=start;i<start+6;i++){
    const x=i*420+122,y=175+Math.sin(i*2)*51;
    const broken=1-stable;
    const color=stable>.75?'#4C9FAC':'#96405F';
    for(let k=0;k<(q.mid?5:2);k++){
      const yy=y+42+k*8,s=broken*(15+k*3);
      line(c,[[x+54,yy],[x+138,yy],[x+160,yy-21],[x+202-s,yy-21]],color+'88');
      line(c,[[x+202+s,yy-21+s*.6],[x+243,yy-21],[x+283,yy-48],[x+375,yy-48]],color+'88');
      if(q.mid){
        const dx=(time*34+k*39)%113;
        lamp(c,x+71+dx,yy-Math.min(21,Math.max(0,dx-67)),color,7);
      }
    }
    waferStack(c,x,y,i,stable,t,q.mid);
    if(broken&&q.mid)for(let j=0;j<9;j++){
      const dx=Math.sin(j*14+i)*42*broken,dy=Math.cos(t*.42+j*3)*8*broken;
      c.fillStyle=j%3?'#96426077':'#D95A8266';c.fillRect(x+86+dx,y+90+j*4+dy,2+j%4,2);
    }
  }
  c.restore();
}

function memoryPort(c,f){
  const x=center(f),y=f.y+f.height/2,col=f.discovered?cyan:violet;
  line(c,[[x-19,619],[x-19,597],[x-7,585],[x-7,y+22]],'#615571',2);
  face(c,[[x,y-25],[x+25,y],[x,y+25],[x-25,y]],'#1E172D',col);
  glyph(c,'diamond',x,y,10,col);
  if(f.discovered)lamp(c,x,y+32,col,21);
}
function terminal(c,e,shape,lit,m,trim){
  const x=center(e),y=e.y+e.height/2;
  const err=e.errorUntil>m.elapsed,col=err?red:lit?cyan:e.focused?pale:'#B4BBCF';
  line(c,[[x-21,619],[x-21,y+45],[x-10,y+34],[x+10,y+34],[x+21,y+45],[x+21,619]],trim,2);
  face(c,[[x-29,y-22],[x-20,y-31],[x+29,y-31],[x+29,y+20],[x+19,y+31],[x-29,y+31]],'#121C2B',col);
  lamp(c,x-9,y-26,trim,24);glyph(c,shape,x,y,13,col);
  if(lit)lamp(c,x,y+24,cyan,17);
}
function matrix(c,m,p,x,y,step){
  const {cells,missingIndex}=p.matrix,s=step*.44;
  cells.forEach((v,i)=>{
    const xx=x+(i%3-1)*step,yy=y+(Math.floor(i/3)-1)*step;
    const shard=p.clue.scans.find(scan=>scan.indices.includes(i));
    const known=!shard||m.fragmentById.get(shard.fragment).discovered;
    const gap=i===missingIndex;
    c.fillStyle=gap&&!p.solved?'#351D2D':'#101D2D';c.fillRect(xx-s,yy-s,2*s,2*s);
    c.strokeStyle=gap&&!p.solved?rose:'#385667';c.lineWidth=1;c.strokeRect(xx-s,yy-s,2*s,2*s);
    if(gap&&!p.solved){line(c,[[xx-s*.46,yy+s*.42],[xx,yy-s*.07],[xx+s*.46,yy+s*.42]],rose);return;}
    if(known||p.solved)glyph(c,v??p.solution[0],xx,yy,step*.19,p.solved?cyan:pale);
    else for(let k=-1;k<=1;k++)lamp(c,xx+k*step*.13,yy,violet,2);
  });
}
function matrixRoom(c,m,view){
  for(const p of m.puzzles){
    const {x,y}=p.matrix;
    for(const scan of p.clue.scans){
      const f=m.fragmentById.get(scan.fragment),fx=center(f);
      if(!view(fx,100))continue;
      matrix(c,m,p,fx,392,34);
      line(c,[[fx,447],[fx,491],[fx+10,501],[fx+10,514]],f.discovered?cyan:'#766080');
      memoryPort(c,f);
    }
    if(view(x,770)){
      matrix(c,m,p,x,y,58);
      for(const e of m.elements.filter(o=>o.puzzleId===p.id)){
        const live=p.solved&&e.value===p.solution[0],xx=center(e);
        line(c,[[x,405],[x,432],[xx,432],[xx,501]],live?cyan:'#484256',live?2:1);
        terminal(c,e,e.value,live,m,cyan);
      }
    }
  }
}
function riftRoom(c,l,time,q,view){
  const m=l.objects;
  for(let i=0;i<m.bridges.length;i++){
    const b=m.bridges[i],n=m.nodes[i],f=m.fragments[i],link=m.links[i],nx=center(n),fx=center(f);
    if(f.discovered){
      line(c,[[fx,518],[fx,454],[fx+20,434],[nx,434],[nx,517]],link.restored?cyan:violet,1.5);
      line(c,[[nx,434],[nx,413],[b.x+37,413],[b.x+70,446],[b.x+70,600]],link.restored?cyan:'#786284');
    }
    if(view(fx,80))memoryPort(c,f);
    if(view(nx,100))drawRelay(c,n,m,time,q);
    if(view(b.x,b.width+60))drawBridge(c,b,link,time,q);
  }
}
function samples(c,m,p,x,y){
  for(const [i,sample] of p.clue.samples.entries()){
    const xx=x+(i%2-.5)*203,yy=y+Math.floor(i/2)*47;
    const known=m.fragmentById.get(sample.fragment).discovered;
    for(let j=0;j<3;j++){
      const sx=xx+(j-1)*52;
      if(known)glyph(c,p.clue.symbols[sample.order[j]],sx,yy,9,pale);
      else lamp(c,sx,yy,'#796281',10);
      if(j<2)arrow(c,sx+26,yy,known?violet:dim);
    }
  }
}
function couplingDiagram(c,m,p,x,time,q){
  const y=314,ports=[[-221,9],[-145,-62],[-85,41],[85,41],[145,-62],[221,9]];
  for(const [i,trim] of [[0,rose],[3,'#85A9EA']]){
    const positions=ports.slice(i,i+3).map(([dx,dy])=>[x+dx,y+dy]);
    line(c,[...positions,positions[0]],p.solved?cyan:trim+'99',2);
  }
  for(const s of p.clue.samples){
    if(!m.fragmentById.get(s.fragment).discovered)continue;
    for(let i=1;i<s.order.length;i++){
      const [ax,ay]=ports[s.order[i-1]],[bx,by]=ports[s.order[i]];
      const active=p.hasSelected(s.order[i]);
      line(c,[[x+ax,y+ay],[x+bx,y+by]],active?cyan:violet+'55',active?1.8:1);
      if(q.mid){
        const k=(time*.35+i*.4)%1;
        lamp(c,x+ax+(bx-ax)*k,y+ay+(by-ay)*k,active?pale:violet,3);
      }
    }
  }
  ports.forEach(([dx,dy],i)=>{
    const live=p.hasSelected(String(i)),xx=x+dx,yy=y+dy;
    c.fillStyle='#121827';c.beginPath();c.arc(xx,yy,21,0,tau);c.fill();
    ellipse(c,xx,yy,21,21,live?cyan:dim);glyph(c,p.clue.symbols[i],xx,yy,10,live?cyan:pale);
  });
}
function circuitRoom(c,l,engine,time,q,view){
  const m=l.objects,p=m.puzzles[0],{symbols}=p.clue;
  const splice=(center(m.elements[2])+center(m.elements[3]))/2;
  if(view(splice,330))couplingDiagram(c,m,p,splice,time,q);
  for(const start of [0,3]){
    const x1=center(m.elements[start]),x2=center(m.elements[start+2]),y=start?481:468;
    const tint=start?'#85A9EA':rose;
    line(c,[[x1,y],[x1-37,y],[x1-49,y+12],[x1-49,576],[x1-31,594],[x2+31,594],[x2+49,576],[x2+49,y+12],[x2+37,y],[x2,y]],
      p.solved?cyan:tint+'70');
  }
  for(const [i,f] of m.fragments.entries()){
    const x=center(f);if(!view(x,160))continue;
    memoryPort(c,f);
    line(c,[[x,513],[x,467],[x+9,458],[x+9,440]],f.discovered?violet:dim);
    const row=p.clue.samples[i].order;
    row.forEach((v,j)=>{
      const xx=x+(j-1)*56;
      if(f.discovered)glyph(c,symbols[v],xx,419,11,pale);
      else lamp(c,xx,419,dim,8);
      if(j<2)arrow(c,xx+28,419,dim);
    });
  }
  for(const [i,e] of m.elements.entries()){
    const x=center(e),trim=i<3?rose:'#85A9EA',live=p.hasSelected(e.value);
    const busY=i<3?468:481;
    if(i%3<2)line(c,[[x,busY],[center(m.elements[i+1]),busY]],trim+'88',2);
    if(!view(x,245))continue;
    line(c,[[x,busY],[x,508]],live?cyan:trim);
    terminal(c,e,symbols[e.value],live,m,trim);
    // The four recovered traces are projected in both banks for on-site comparison.
    if(i%3===1){
      c.fillStyle='#0F1624F2';c.fillRect(x-210,262,420,162);
      caption(c,i<3?'α':'β',x,249,trim,27);
      samples(c,m,p,x,289);
      line(c,[[x-186,359],[x+186,359]],dim);
      for(let j=0;j<6;j++){
        const xx=x+(j-2.5)*49;
        if(j<p.progress)glyph(c,symbols[p.solution[j]],xx,388,9,cyan);
        lamp(c,xx,408,j<p.progress?cyan:dim,21);
      }
    }
  }
  for(let i=1;i<p.progress;i++){
    const a=center(m.elements[Number(p.solution[i-1])]),b=center(m.elements[Number(p.solution[i])]);
    const rail=444-i*7;
    line(c,[[a,510],[a,rail+9],[a+12,rail],[b-12,rail],[b,rail+9],[b,510]],cyan+'90',1.4);
    lamp(c,a+(b-a)*((time*.35+i*.13)%1),rail,pale,10);
  }
  const core=m.processors[0],cx=center(core),last=center(m.elements[Number(p.solution.at(-1))]);
  if(p.solved){
    line(c,[[last,515],[last,464],[cx-72,464],[cx-40,493],[cx,493],[cx,508]],cyan,2);
    const pulse=m.links[0].pulse;
    if(pulse>0){
      const phase=1-pulse;
      const front=last+(center(m.elements[0])-last)*phase;
      if(view(front,500))wave(c,front,478,phase,q,engine.renderer.reducedFlashes);
      if(view(last,900))wave(c,last,500,phase,q,engine.renderer.reducedFlashes);
    }
  }
  if(view(cx,750)){
    for(let k=0;k<4;k++){
      const r=54+15*k;
      ellipse(c,cx,405-k*9,r,r*.29,core.activated?cyan:'#5A586D',1.5);
    }
    if(core.activated)wave(c,cx,432,core.recovered?1-.5*(engine.app?.sectorBannerRemaining??0)/l.restoration.duration:core.progress*.5,q,engine.renderer.reducedFlashes);
  }
}
function wave(c,x,y,phase,q,reduced){
  c.save();
  for(let i=0;i<(q.mid?4:2);i++){
    const k=Math.max(0,phase-i*.065),r=45+860*k;
    c.globalAlpha=(1-k)*(reduced?.18:.6);
    ellipse(c,x,y,r,19+r*.31,i%2?cyan:pale,2);
  }
  c.restore();
}
export function drawDecoderRoom(c,l,engine,time,q){
  const m=l.objects,cam=engine.renderCameraX,view=(x,r)=>x+r>=cam&&x-r<=cam+1280;
  const states=[...m.fragments.map(f=>f.discovered),...m.links.map(k=>k.restored),...m.nodes.map(n=>n.activated)];
  let stable=states.filter(Boolean).length/states.length;
  if(l.restoration)stable=m.puzzles[0].progress/6*.65+m.processors[0].progress*.35;
  if(l.id==='decoder-02'){
    const route=Math.max(0,l.checkpointState.activeIndex)/(l.checkpointState.points.length-1);
    stable=.35*route+.65*stable;
  }
  c.save();background(c,l,engine,time,q,stable);
  if(l.id==='decoder-01'){
    for(const link of m.links)if(link.restored)line(c,[[link.x1,515],[link.x1,link.rail],[link.x2,link.rail]],cyan,2);
    matrixRoom(c,m,view);
  }else if(l.id==='decoder-02')riftRoom(c,l,time,q,view);
  else circuitRoom(c,l,engine,time,q,view);
  const target=m.confirmTarget();
  if(target)caption(c,'[ F ]',center(target),target.y-12,pale,13);
  c.restore();
}
