import {ATTENTION} from '../config.js';

const violet=ATTENTION.COLORS.MEMORY,cyan=ATTENTION.COLORS.MATTER;
const amber='#FFC77E',cream='#FFE7BB',lilac='#D6C5F5',muted='#766B94',ink='#14152C',tau=2*Math.PI;
const cx=o=>o.x+o.width/2,cy=o=>o.y+o.height/2;
function line(c,points,color,width=1){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function label(c,value,x,y,size,color){
  c.font=size+'px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(value,x,y);
}
function polygon(c,points,fill,stroke){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}
}
function ellipse(c,x,y,rx,ry,color,width=1){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.stroke();
}
function glyph(c,name,x,y,r,color){
  if(name==='circle'){ellipse(c,x,y,r,r,color,2);return;}
  if(name==='end'){line(c,[[x-4,y-r],[x-4,y+r]],color,2);line(c,[[x+1,y-r],[x+1,y+r]],color,2);return;}
  let points;
  if(name==='triangle')points=[[0,-1],[1,.85],[-1,.85]];
  else if(name==='diamond')points=[[0,-1],[1,0],[0,1],[-1,0]];
  else if(name==='star')points=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,s=i%2?.44:1;return [Math.cos(a)*s,Math.sin(a)*s];});
  else points=[[-.88,-.88],[.88,-.88],[.88,.88],[-.88,.88]];
  const vertices=points.map(([dx,dy])=>[x+dx*r,y+dy*r]);
  line(c,[...vertices,vertices[0]],color,2);
}
function groups(c,symbols,x,y,r,color){
  symbols.forEach((s,i)=>glyph(c,s,x+(i-(symbols.length-1)/2)*r*2.9,y,r,color));
}
function arrow(c,x,y,color){
  line(c,[[x-12,y],[x+11,y],[x+5,y-5]],color,1.6);
  line(c,[[x+11,y],[x+5,y+5]],color,1.6);
}
function projection(c,x,y,w,h){
  polygon(c,[[x-w/2,y+9],[x-w/2+9,y],[x+w/2,y],[x+w/2,y+h-9],[x+w/2-9,y+h],[x-w/2,y+h]],'#141529ED','#655379');
  line(c,[[x-w/2+15,y+h-5],[x+w/2-16,y+h-5]],'#6F5B824A');
}
function stand(c,x,y,w,type,lit){
  polygon(c,[[x-w/2,y],[x+w/2,y],[x+w/2-6,y+9],[x-w/2+6,y+9]],ink,lit?type:muted);
  line(c,[[x-w/2+9,y+4],[x+w/2-9,y+4]],type,2);
}
function prompt(c,o,available=true){
  if(o.focused&&available)label(c,'[ F ]',cx(o),cy(o)+54,11,cream);
}

// Cached parallax layer: deep stacks of translucent microfiche, seen edge-on.
export function drawArchiveAtlas(c){
  for(let depth=1;depth>=0;depth--){
    const step=depth?340:512;
    for(let i=-1;i<2048/step+1;i++){
      const x=i*step+depth*144,y=95+(i+2)%3*28+depth*18,w=depth?176:307,h=depth?350:425;
      polygon(c,[[x,y],[x+22,y-13],[x+w,y-13],[x+w-20,y]],'#2B2540','#423453');
      c.fillStyle=depth?'#141728':'#1C1B31';c.fillRect(x,y,w-20,h);
      polygon(c,[[x+w-20,y],[x+w,y-13],[x+w,y+h-13],[x+w-20,y+h]],'#151629','#30283D');
      for(let shelf=0;shelf<8;shelf++){
        const yy=y+14+shelf*(h-22)/8;
        c.fillStyle='#0F1425';c.fillRect(x+10,yy,w-39,32);
        for(let file=0;file<(depth?10:18);file++){
          const xx=x+17+file*(depth?12:14),fh=17+(file*3+shelf*5)%13;
          c.fillStyle=['#302B44','#37304B','#24283F'][(file+shelf)%3];c.fillRect(xx,yy+30-fh,8,fh);
          c.fillStyle=file%6===shelf%5?'#84634F':'#50445D';c.fillRect(xx+1,yy+25,6,2);
        }
        line(c,[[x+4,yy+35],[x+w-24,yy+35]],'#56465E',2);
      }
    }
  }
}
function wire(c,l,time){
  const pts=[[l.x1,l.y1],[l.x1,l.rail],[l.x2,l.rail],[l.x2,l.y2]];
  c.save();
  if(!l.restored)c.setLineDash([4,12]);
  line(c,pts,l.restored?'#AF9269':'#594563',l.restored?2:1);c.restore();
  if(!l.restored)return;
  const lengths=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  const total=lengths.reduce((a,b)=>a+b,0);
  for(let offset=0;offset<total;offset+=215){
    let d=(time*112+offset)%total;
    for(let i=0;i<3;i++){
      if(d>lengths[i]){d-=lengths[i];continue;}
      const k=d/(lengths[i]||1),[x,y]=pts[i],[ex,ey]=pts[i+1];
      c.fillStyle=cream;c.fillRect(x+(ex-x)*k-2,y+(ey-y)*k-1,4,2);break;
    }
  }
}
// Five distinct imprints: lighthouse, bridge, tree, mountain, window.
function imprint(c,i,x,y,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  const paths=[
    [[[-12,15],[-4,15],[-3,1],[3,1],[5,15],[13,15]],[[-5,0],[-5,-6],[5,-6],[5,0],[-5,0]],[[-6,-7],[0,-12],[6,-7]],[[8,-4],[21,-8]]],
    [[[-22,6],[22,6]],[[-20,15],[-20,-8],[-15,-8],[-15,15]],[[15,15],[15,-8],[20,-8],[20,15]],[[-16,-5],[-7,1],[0,3],[7,1],[16,-5]]],
    [[[0,16],[0,0],[-10,-8]],[[0,4],[8,-3]],[[2,-14],[-8,-13],[-16,-5],[-13,1],[-1,0],[9,2],[15,-4],[10,-11],[2,-14]]],
    [[[-23,13],[-9,-7],[6,13]],[[0,4],[12,-12],[24,12]],[[-14,0],[-9,-7],[-4,0]]],
    [[[ -13,14],[-13,-13],[13,-13],[13,14],[-13,14]],[[0,-13],[0,14]],[[-13,0],[13,0]],[[-18,16],[18,16]]]
  ];
  for(const path of paths[i])line(c,path,cream,1.5);
  c.restore();
}
function readCell(c,f,t,powered,drawContent){
  const x=cx(f),y=cy(f),breathe=.5+.5*Math.sin(t*2+x);
  c.save();
  polygon(c,[[x-36,y-25],[x-29,y-32],[x+36,y-32],[x+36,y+25],[x+29,y+32],[x-36,y+32]],'#19182BE8',f.collected?amber:'#726085');
  if(f.revealed)drawContent(x,y);
  else {
    c.globalAlpha=powered?.46+breathe*.32:.28;
    for(let k=0;k<4;k++){
      const dx=(k%2?1:-1)*17,dy=(k<2?-1:1)*13;
      line(c,[[x+dx*.57,y+dy],[x+dx,y+dy],[x+dx,y+dy*.48]],lilac,1.5);
    }
    c.globalAlpha=1;
  }
  glyph(c,'diamond',x+32,y-27,6,violet);
  stand(c,x,y+35,80,powered?violet:muted,f.focused);
  if(f.confirm)prompt(c,f,powered&&!f.collected);
  c.restore();
}
function memoryArchive(c,l,camera,time){
  const m=l.objects,x=l.archiveX;
  if(x>camera-370&&x<camera+1650){
    for(let k=0;k<5;k++){
      const yy=246+k*19;
      ellipse(c,x,yy,190-k*7,42,'#85699C',1.5);
      ellipse(c,x,yy+5,190-k*7,42,'#54415F');
    }
    m.fragments.forEach((f,i)=>{
      const xx=x+(i-2)*75,yy=268+Math.abs(i-2)*6;
      line(c,[[xx,yy-89],[xx,yy-35]],'#735F80');projection(c,xx,yy-32,65,64);
      if(f.collected)imprint(c,i,xx,yy,.86);else glyph(c,'diamond',xx,yy,7,muted);
    });
    label(c,m.fragments.filter(f=>f.collected).length+' / 5',x,382,16,amber);
    for(const [dir,fs] of [[-1,m.fragments.filter(f=>cx(f)<x)],[1,m.fragments.filter(f=>cx(f)>x)]]){
      label(c,(dir<0?'‹  ':'')+fs.filter(f=>f.collected).length+' / '+fs.length+(dir>0?'  ›':''),x+dir*230,473,13,lilac);
    }
  }
  m.fragments.forEach((f,i)=>{
    if(cx(f)<camera-80||cx(f)>camera+1360)return;
    readCell(c,f,time,true,(x,y)=>imprint(c,i,x,y));
    if(f.collected)ellipse(c,cx(f),cy(f)-1,44,39,'#BC986544');
  });
}
function compare(c,input,output,x,y,known,r=11){
  groups(c,input,x-83,y,r,lilac);arrow(c,x,y,amber);
  if(known)groups(c,output,x+83,y,r,cream);
  else line(c,[[x+60,y+9],[x+106,y+9]],muted,2);
}
function relationRoom(c,m,p,camera,time){
  const {x,hint,examples,options,query}=p.clue;
  if(x>camera+1320||x+2136<camera)return;
  const f=m.fragmentById.get(hint),known=f.discovered;
  for(const [i,[a,b]] of examples.entries()){
    const xx=x+(i?784:283);
    projection(c,xx,248,338,105);compare(c,a,b,xx,300,i===0||known,13);
    line(c,[[xx-90,356],[xx-65,379],[xx+65,379],[xx+90,356]],'#6D587D');
  }
  readCell(c,f,time,true,(xx,yy)=>groups(c,examples[1][1],xx,yy,6.5,cream));
  const desk=x+1530;
  projection(c,desk,186,518,219);
  examples.forEach(([a,b],i)=>compare(c,a,b,desk,222+i*49,i===0||known,9));
  line(c,[[desk-231,307],[desk+231,307]],'#675677');
  compare(c,query,options[Number(p.solution[0])],desk,355,p.solved,14);
  for(const e of m.elements.filter(e=>e.puzzleId===p.id)){
    const xx=cx(e),yy=cy(e),matched=p.solved&&e.value===p.solution[0];
    const color=e.errorUntil>m.elapsed?'#FF617C':matched?amber:e.focused?cyan:lilac;
    projection(c,xx,yy-31,125,62);groups(c,options[Number(e.value)],xx,yy,10,color);
    stand(c,xx,yy+34,101,cyan,matched);glyph(c,'square',xx-51,yy-30,5,cyan);
    prompt(c,e,known&&!p.solved);
  }
}
function blockPair(c,block,symbols,x,y,r){
  glyph(c,symbols[block.code],x-37,y,r,amber);arrow(c,x,y,lilac);
  glyph(c,symbols[block.next]??'end',x+37,y,r,amber);
}
// Rasterize the surviving scan lines once into horizontal runs; only torn lines move.
const scanlines=Array.from({length:43},(_,row)=>{
  const runs=[],yy=row*2.3-50;
  if(row%13===3||row%13===4||row>32&&row<38)return runs;
  let last=null;
  for(let col=-65;col<=65;col++){
    const xx=col*2,terrain=17+8*Math.sin(xx*.036)+4*Math.sin(xx*.1);
    const disc=(xx+32)**2+(yy+21)**2<400;
    const spire=Math.abs(xx-34)<3&&yy>-21||Math.abs(xx-34)<12&&yy>2;
    const color=(col+row*3)%47===0?null:disc?'#FFD8A8':spire?'#D8B9E5':yy>terrain?'#897BA1':null;
    if(!color){last=null;continue;}
    if(last?.color===color){last.width+=2;continue;}
    last={x:xx,y:yy,width:2,color};runs.push(last);
  }
  return runs;
});
function lostSignal(c,x,y,time,recovery){
  polygon(c,[[x-42,y+119],[x-156,y+32],[x-156,y-67],[x+156,y-67],[x+156,y+32],[x+42,y+119]],'#9D73E815',null);
  scanlines.forEach((runs,row)=>{
    const offset=row%7===0?(1-recovery)*Math.sin(time*2)*8:0;
    for(const r of runs){c.fillStyle=r.color;c.fillRect(x+r.x+offset,y+r.y,r.width,1.25);}
  });
}
function messageRoom(c,l,camera,time){
  const m=l.objects,p=m.puzzles[0],{x,symbols,blocks}=p.clue;
  for(const block of blocks){
    if(block.x<camera-320||block.x>camera+1600)continue;
    const n=m.nodeById.get(block.node),f=m.fragmentById.get(block.fragment);
    const xx=cx(n),yy=cy(n);
    projection(c,block.x,256,297,128);
    if(f.discovered)blockPair(c,block,symbols,block.x,319,16);
    else {line(c,[[block.x-81,323],[block.x-50,323]],muted);glyph(c,'diamond',block.x,319,11,violet);line(c,[[block.x+50,323],[block.x+81,323]],muted);}
    for(let i=0;i<7;i++)line(c,[[block.x-108+i*36,385],[block.x-88+i*30,412],[block.x-88+i*30,427]],'#615276');
    projection(c,xx,yy-27,57,54);glyph(c,'square',xx,yy,12,n.activated?amber:cyan);stand(c,xx,yy+30,75,cyan,n.activated);prompt(c,n,!n.activated);
    readCell(c,f,time,n.activated,(fx,fy)=>glyph(c,f.symbol,fx,fy,14,amber));
  }
  if(x>=camera-560&&x<=camera+1840){
    projection(c,x,192,848,210);
    for(const [i,b] of blocks.entries()){
      const xx=x+(i-2)*155,f=m.fragmentById.get(b.fragment);
      if(f.discovered)blockPair(c,b,symbols,xx,254,10);
      else label(c,'· · ·',xx,258,15,muted);
      if(i!==4)line(c,[[xx+77,219],[xx+77,282]],'#41374E');
    }
    line(c,[[x-386,299],[x+386,299]],'#665574');
    for(let i=0;i<5;i++){
      const xx=x+(i-2)*65;
      if(i<p.progress)glyph(c,symbols[p.solution[i]],xx,346,11,amber);
      line(c,[[xx-19,370],[xx+19,370]],i<p.progress?amber:muted,2);
    }
    label(c,'‹  '+blocks.slice(0,2).filter(b=>m.fragmentById.get(b.fragment).discovered).length+' / 2',x-321,354,13,lilac);
    label(c,blocks.slice(2).filter(b=>m.fragmentById.get(b.fragment).discovered).length+' / 3  ›',x+321,354,13,lilac);
    const target=m.confirmTarget();
    for(const e of m.elements){
      const xx=cx(e),yy=cy(e),used=p.hasSelected(e.value);
      const color=e.errorUntil>m.elapsed?'#FF617C':used?amber:e.focused?cyan:lilac;
      projection(c,xx,yy-28,72,56);glyph(c,symbols[e.value],xx,yy,14,color);
      stand(c,xx,yy+32,83,cyan,used);glyph(c,'square',xx-30,yy-28,5,cyan);
      if(e===target)label(c,'F',xx,yy-39,11,cream);
    }
  }
  const core=m.processors[0],xx=cx(core);
  if(p.solved){
    const y=433;
    line(c,[[x,404],[x+36,y],[xx-44,y],[xx,460]],'#AB9075',2);
    const k=(time*.35)%1;
    c.fillStyle=cream;c.fillRect(x+36+(xx-80-x)*k,y-1,12,3);
  }
  if(p.solved&&xx>camera-520&&xx<camera+1800){
    lostSignal(c,xx,323,time,core.progress);
    if(core.focused&&!core.activated)label(c,'[ F ]',xx,593,11,cream);
    for(let i=0;i<5;i++){
      const radius=50+i*19;
      ellipse(c,xx,399+i*6,radius,radius*.2,i/5<core.progress?amber:'#8872A0');
    }
    if(core.recovered){
      for(let i=0;i<3;i++){
        const k=(time*.4+i/3)%1;c.save();c.globalAlpha=.55*(1-k);
        ellipse(c,xx,cy(core),62+k*440,22+k*172,i===1?amber:lilac,2);c.restore();
      }
    }
  }
}
export function drawContextRoom(c,l,engine,time){
  const m=l.objects,camera=engine.renderCameraX;
  c.save();
  for(const link of m.links){
    // A solved relation alone reveals the cable to its answer socket.
    if(!link.restored&&l.id==='context-02')continue;
    if(Math.max(link.x1,link.x2)<camera-10||Math.min(link.x1,link.x2)>camera+1290)continue;
    wire(c,link,time);
  }
  if(l.id==='context-01')memoryArchive(c,l,camera,time);
  else if(l.id==='context-02')m.puzzles.forEach(p=>relationRoom(c,m,p,camera,time));
  else messageRoom(c,l,camera,time);
  c.restore();
}
