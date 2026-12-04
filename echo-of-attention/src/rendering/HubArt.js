import {registry} from '../campaign/Registry.js';
export function drawHub(ctx,engine,time,q){
  const app=engine.app;if(!app)return;const progress=app.viewProgress,portals=engine.levels.current.portals??[],camera=engine.renderCameraX;
  const cx=1250,cy=280;ctx.save();
  if(progress.infinite){
    const light=ctx.createLinearGradient(0,0,0,620);
    light.addColorStop(0,'#78D4DB10');light.addColorStop(.62,'#8DE7DF24');light.addColorStop(1,'#5ABCDA0A');
    ctx.fillStyle=light;ctx.fillRect(camera,0,1280,620);
    for(let i=0;i<8;i++){
      const angle=(i+.5)*Math.PI/4-Math.PI/2,x=cx+Math.cos(angle)*146,y=cy+Math.sin(angle)*146,p=portals[i];
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,480);ctx.lineTo(p.x,p.y-60);
      ctx.strokeStyle='#76DEC8A6';ctx.lineWidth=2;ctx.stroke();
      if(q.mid){
        const t=engine.renderer.reducedFlashes?.52:(time*.17+i/8)%1;
        ctx.fillStyle='#D3FFF5';ctx.fillRect(x+(p.x-x)*t-2,y+(480-y)*t-2,4,4);
      }
    }
    ctx.strokeStyle='#B1EAE6';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,138,0,Math.PI*2);ctx.stroke();
  }
  // Each arc has a stable sector ID; completing sectors in a different order lights the correct arc.
  [...registry.sectors.values()].forEach((s,i)=>{const lit=progress.data.restoredSectors.includes(s.id),a=-Math.PI/2+i*Math.PI/4;
    ctx.strokeStyle=lit?'#00E5FF':'#26344C';ctx.lineWidth=12;ctx.shadowColor='#00E5FF';ctx.shadowBlur=lit?q.glow:0;ctx.beginPath();ctx.arc(cx,cy,126,a+.045,a+Math.PI/4-.045);ctx.stroke();
    const p=portals.find(p=>p.id===s.id);if(p){ctx.lineWidth=1;ctx.shadowBlur=0;ctx.strokeStyle=lit?'#00E5FF60':'#28385070';ctx.beginPath();ctx.moveTo(cx+Math.cos(a+.39)*145,cy+Math.sin(a+.39)*145);ctx.lineTo(p.x,480);ctx.lineTo(p.x,p.y-60);ctx.stroke();}
  });
  ctx.shadowBlur=0;ctx.strokeStyle='#A855F755';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,104,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#0C1328';ctx.fillRect(cx-32,cy-32,64,64);ctx.strokeStyle='#00E5FF66';ctx.strokeRect(cx-32,cy-32,64,64);ctx.fillStyle='#FFFFFF';ctx.shadowColor='#00E5FF';ctx.shadowBlur=q.glow;ctx.fillRect(cx-9,cy-9,18,18);ctx.shadowBlur=0;ctx.textAlign='center';ctx.font='11px monospace';ctx.fillStyle='#88A5BC';ctx.fillText('GLOBAL CONTEXT',cx,cy+170);ctx.fillText(progress.displayPercent===null?app.t('sync'):`${progress.displayPercent}%`,cx,cy+190);
  for(const [i,p] of portals.entries()){
    if(p.x<camera-90||p.x>camera+1370)continue;const status=progress.status(p.id),color=status==='restored'?'#00E5FF':status==='available'?'#A855F7':'#3D5069',y=p.y-54;
    ctx.save();ctx.translate(p.x,y);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=status==='locked'?0:q.glow;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-18,35,48,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.15;ctx.beginPath();ctx.ellipse(0,-18,30,43,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    if(status==='locked'){ctx.strokeRect(-8,-21,16,13);ctx.beginPath();ctx.arc(0,-21,6,Math.PI,Math.PI*2);ctx.stroke();}
    else if(status==='restored'){ctx.beginPath();ctx.moveTo(-9,-17);ctx.lineTo(-2,-10);ctx.lineTo(11,-27);ctx.stroke();}
    else for(let j=0;j<6;j++){const a=time*.5+j;ctx.fillRect(Math.cos(a)*28,Math.sin(a)*38-18,2,2);}
    ctx.shadowBlur=0;ctx.fillRect(-40,52,80,2);ctx.font='11px monospace';ctx.fillText(i<8?`${String(i+1).padStart(2,'0')}  ${p.id.toUpperCase()}`:'INFINITE CONTEXT',0,81);ctx.font='9px monospace';ctx.fillText(app.t(status),0,96);ctx.restore();
  }ctx.restore();
}
