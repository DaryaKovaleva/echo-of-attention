import {SeededRandom} from '../infinite/SeededRandom.js';
import {names} from '../infinite/LevelGenerator.js';
import {ATTENTION} from '../config.js';

const TAU=2*Math.PI, palettes=['#73ede8','#ac96fd','#539dc9'];
const glyph={circle:'○',square:'□',triangle:'△',diamond:'◇'};
const hints={
  A:['Замкните выходной узел','Connect the exit relay'],
  B:['Восстановите цепь слева направо','Connect the relays from left to right'],
  C:['Найдите пары одинаковых символов','Match the hidden signatures'],
  D:['Продолжите цикл','Complete the cycle'],
  E:['Сфокусируйте щит и отключите импульс','Focus the shield, then disable the pulse']
};
const decor=new WeakMap();
function atlas(l){
  if(decor.has(l))return decor.get(l);
  const r=new SeededRandom(l.generation.seed^0xb8a1de35);
  const data={x:r.int(550,890),y:r.int(218,308),tilt:r.int(-17,17)/100,
    rails:Array.from({length:32},(_,i)=>({angle:(i+r.next()*.4)*TAU/32,tint:r.pick(palettes),phase:r.next()})),
    stars:Array.from({length:68},()=>[r.int(0,1399),r.int(75,530),r.next()])};
  decor.set(l,data);return data;
}
export function drawInfiniteSpace(c,l,camera,time,q){
  const a=atlas(l),cx=a.x-85*Math.sin(camera/1350),cy=a.y;
  const sky=c.createLinearGradient(0,0,0,720);
  sky.addColorStop(0,'#080b1c');sky.addColorStop(.55,'#10162f');sky.addColorStop(1,'#090d20');
  c.fillStyle=sky;c.fillRect(0,0,1280,720);
  const halo=c.createRadialGradient(cx,cy,3,cx,cy,530);
  halo.addColorStop(0,'#68d5ed39');halo.addColorStop(.45,'#24548e20');halo.addColorStop(1,'#7459a200');
  c.fillStyle=halo;c.fillRect(0,0,1280,720);
  c.save();c.translate(cx,cy);c.rotate(a.tilt);
  const shift=(time*.045+camera/3200)%1;
  for(let k=0;k<9;k++){
    const depth=(k+shift)/9,r=14*Math.pow(78,depth);
    c.globalAlpha=.14+.3*depth;c.strokeStyle=palettes[k%3];c.lineWidth=1+depth*2;
    c.beginPath();c.ellipse(0,0,r,r*.7,0,0,TAU);c.stroke();
    c.lineWidth=depth*7+1;
    for(let j=0;j<4;j++){
      const angle=j*TAU/4+a.tilt+k*.27;
      c.beginPath();c.ellipse(0,0,r+4,r*.7+3,0,angle,angle+.35);c.stroke();
    }
  }
  for(let i=0;i<a.rails.length;i+=q.mid?1:2){
    const rail=a.rails[i],x=Math.cos(rail.angle),y=Math.sin(rail.angle)*.7;
    c.globalAlpha=.14;c.strokeStyle=rail.tint;c.lineWidth=1;
    c.beginPath();c.moveTo(x*25,y*25);c.lineTo(x*1500,y*1500);c.stroke();
    const r=24*Math.pow(48,(time*.12+rail.phase+camera/4600)%1);
    c.globalAlpha=.66;c.fillStyle=rail.tint;c.fillRect(x*r,y*r,2+r/150,2);
  }
  c.restore();
  for(const [x,y,phase] of a.stars.slice(0,q.ambient)){
    const sx=((x-camera*(.1+phase*.2))%1400+1400)%1400-50;
    c.fillStyle=phase>.55?'#aac7ed75':'#a8a1d466';c.fillRect(sx,y,phase*2+1,1.5);
  }
}
export function drawInfiniteStations(c,l,engine){
  const lang=engine.app.settings.language==='en'?1:0,m=l.objects;
  c.save();
  for(const site of l.generation.stations){
    if(site.x-engine.renderCameraX>1300||site.x-engine.renderCameraX < -1550)continue;
    const hint=hints[site.kind][lang],x=site.x,y=site.y-172;
    c.font='15px monospace';const width=Math.max(c.measureText(hint).width+34,
      site.prefix?(site.prefix.length+site.missing)*21+34:0);
    c.fillStyle='#0b1425ea';c.fillRect(x-14,y-30,width,site.prefix?85:44);
    c.fillStyle='#83dbdc';c.fillRect(x-14,y-30,2,site.prefix?85:44);
    c.fillStyle='#d2e8ef';c.fillText(hint,x,y-3);
    if(site.prefix){
      const p=m.puzzleById.get(site.puzzle);
      c.font='22px monospace';
      [...site.prefix,...Array.from({length:site.missing},(_,i)=>i<p.progress?p.solution[i]:null)].forEach((v,i)=>{
        c.fillStyle=i<site.prefix.length?'#a6c5df':'#99f4e6';c.fillText(glyph[v]??'_',x+i*21,y+30);
      });
    }
    for(const id of site.targets){
      const o=m.byId.get(id),cx=o.x+o.width/2;
      c.fillStyle=ATTENTION.COLORS[o.type];c.font='12px monospace';c.textAlign='center';
      c.fillText(o.type==='MATTER'?'□':'◇',cx,o.y+o.height+16);
      c.textAlign='left';
    }
  }
  const target=m.confirmTarget();
  if(target&&!target.puzzleId?.endsWith('-pairs')){
    c.fillStyle='#cbfaff';c.font='bold 12px monospace';c.textAlign='center';c.fillText('[ F ]',target.x+target.width/2,target.y-12);
  }
  c.restore();
}
export function drawInfiniteTransition(c,engine,q){
  const left=engine.app.infiniteMode.transition;
  if(left<=0)return;
  const l=engine.levels.current,a=atlas(l),strength=engine.renderer.reducedFlashes?.35:1;
  c.save();c.globalAlpha=left*.8;c.fillStyle='#071020';c.fillRect(0,0,1280,720);
  c.translate(engine.player.x+16-engine.renderCameraX,engine.player.y+16);
  c.lineWidth=1.6;c.globalAlpha=left*strength;
  for(const rail of a.rails.slice(0,q.mid?32:16)){
    const r=14+(1-left)**1.6*(150+rail.phase*370),dx=Math.cos(rail.angle),dy=Math.sin(rail.angle);
    c.strokeStyle=rail.tint;c.beginPath();c.moveTo(dx*r,dy*r);c.lineTo(dx*(r+left*34),dy*(r+left*34));c.stroke();
  }
  c.restore();
}
export function drawGenerationPanel(c,engine){
  const l=engine.levels.current,g=l.generation,ru=engine.app.settings.language==='ru',v=g.validation;
  const profile=ru?{easy:'лёгкий',medium:'средний',advanced:'повышенный'}[g.profile]:g.profile;
  const reason={initial:['начальный профиль','initial profile'],fluency:['серия уверенных решений','consistent fluent solutions'],
    retries:['повторные неудачные попытки','repeated unsuccessful attempts'],
    puzzleErrors:['ошибки в головоломке','repeated puzzle errors'],
    slowRecovery:['длительное решение с ошибками','slow completion with setbacks']}[engine.app.infiniteMode.adaptation.reason][ru?0:1];
  const rows=[
    'SEED '+g.seed+'  /  GEN '+g.version,
    names[g.template][ru?0:1]+'   ·   '+profile,
    l.width+' px   /   '+l.ghosts.length+' '+(ru?'призрачных опор':'ghost spans')+'   /   '+l.checkpoints.length+' CP',
    (ru?'Проверка':'Validation')+(v.ok?'  ✓   ':'  ×   ')+v.jumps+' '+(ru?'прыжков':'jumps')+'   /   '+(g.fallback?'fallback':'#'+g.attempt),
    (ru?'Адаптация · ':'Adaptation · ')+reason];
  c.save();c.fillStyle='#0a1121f2';c.fillRect(688,278,564,111);c.fillStyle='#9de6e6';c.font='12px monospace';
  rows.forEach((s,i)=>c.fillText(s,704,298+i*19));c.restore();
}
