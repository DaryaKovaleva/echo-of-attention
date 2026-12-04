import {ATTENTION as A} from '../config.js';
import {translate} from '../ui/i18n.js';
export function drawGhost(ctx,s,q={glow:8},time=0,fillColor=null){
  const typeColor=A.COLORS[s.type],color=s.isSolid?A.SOLID_COLOR:typeColor;
  ctx.save();
  ctx.fillStyle=fillColor??color;ctx.globalAlpha=.035+s.effectiveWeight*.4;ctx.fillRect(s.x,s.y,s.width,s.height);
  ctx.globalAlpha=s.isSolid?1:.35+s.effectiveWeight*.6;ctx.strokeStyle=color;ctx.lineWidth=1;
  ctx.setLineDash(s.isSolid?[]:[5,4]);ctx.shadowColor=color;ctx.shadowBlur=s.isSolid?q.glow:q.glow*.3;
  ctx.strokeRect(s.x+.5,s.y+.5,s.width-1,s.height-1);
  if(s.isSolid){ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+s.width,s.y);ctx.stroke();}
  ctx.setLineDash([]);ctx.shadowBlur=0;ctx.globalAlpha=.85;ctx.fillStyle=typeColor;
  for(let x=s.x+12;x<s.x+s.width-6;x+=24){
    if(s.type==='MATTER')ctx.fillRect(x-2,s.y+s.height/2-2,4,4);
    else {ctx.beginPath();ctx.moveTo(x,s.y+6);ctx.lineTo(x+4,s.y+10);ctx.lineTo(x,s.y+14);ctx.lineTo(x-4,s.y+10);ctx.closePath();ctx.fill();}
  }
  if(q.glow){ctx.globalAlpha=.25;for(let i=0;i<4;i++){const xx=s.x+((i*29+time*7)%s.width);ctx.fillRect(xx,s.y-3-Math.sin(time+i)*2,1,1);}}
  ctx.restore();
}
export function drawScienceWorld(ctx,attention){
  const {x,y}=attention.queryOrigin,q=attention.queryDirection;
  ctx.save();ctx.strokeStyle='#00e5ff50';ctx.lineWidth=1;ctx.setLineDash([4,6]);
  for(const radius of [A.RADIUS,A.MATERIALIZATION_RADIUS]){ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#8da4be';ctx.font='10px monospace';ctx.fillText(radius===150?'150 px · d < 150':'300 px',x+radius+5,y);}
  ctx.setLineDash([]);ctx.strokeStyle=A.COLORS[attention.activeHead];
  if(attention.active){const ex=x+q.x*90,ey=y+q.y*90;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.lineTo(ex-q.x*8-q.y*4,ey-q.y*8+q.x*4);ctx.moveTo(ex,ey);ctx.lineTo(ex-q.x*8+q.y*4,ey-q.y*8-q.x*4);ctx.stroke();}
  ctx.restore();
}
export function drawSciencePanel(ctx,engine){
  const a=engine.attention,level=engine.levels.current,lang=engine.app?.settings.language??'ru';
  const nearest=level.attentionTargets.filter(o=>o.attentionDependent&&o.distance<=A.RADIUS)
    .sort((x,y)=>y.effectiveWeight-x.effectiveWeight||x.distance-y.distance).slice(0,4);
  ctx.save();ctx.fillStyle='#0a0a1af5';ctx.fillRect(688,28,564,174);ctx.strokeStyle='#26324a';ctx.strokeRect(688.5,28.5,564,174);ctx.font='11px monospace';ctx.fillStyle='#c6d7e9';
  ctx.fillText(`QUERY (${a.queryDirection.x.toFixed(3)}, ${a.queryDirection.y.toFixed(3)})   ${a.activeHead}   ${engine.fps.toFixed(0)} FPS`,704,49);
  const columns=[704,883,943,1013,1090,1181];
  ctx.fillStyle='#9cacbd';
  ['Key / Type','d (px)','Weight','Effective','Key Match',lang==='ru'?'Коллизия':'Collision'].forEach((s,i)=>ctx.fillText(s,columns[i],74));
  if(!nearest.length)ctx.fillText(translate(lang,'noTargets'),704,99);
  for(const [i,s] of nearest.entries()){
    const collides=level.platforms.includes(s)&&s.isSolid;
    const values=[s.type+' / '+s.constructor.name,s.distance.toFixed(1),s.weight.toFixed(3),
      s.effectiveWeight.toFixed(3),String(s.keyMatch),translate(lang,collides?'yesState':'noState')];
    ctx.fillStyle=A.COLORS[s.type];
    values.forEach((v,j)=>ctx.fillText(v,columns[j],96+i*20,j===0?170:68));
  }
  ctx.fillStyle='#9cacbd';ctx.font='10px monospace';ctx.fillText(`R = ${A.RADIUS} px   ·   effectiveWeight > 0.5`,704,190);ctx.restore();
}
