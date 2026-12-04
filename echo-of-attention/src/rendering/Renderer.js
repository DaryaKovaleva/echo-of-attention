import {drawContextRoom} from './ContextArt.js';
import {drawOutputRoom} from './OutputArt.js';
import {drawDecoderRoom} from './DecoderArt.js';
import {drawEncoderRoom} from './EncoderArt.js';
import {drawMultiHeadRoom} from './MultiHeadArt.js';
import {drawBridge,drawFault,drawCascadeCore,drawTrunks} from './AttentionArt.js';
import {drawRestoredField} from './EmbeddingArt.js';
import {drawHub} from './HubArt.js';
import {NeuralEnvironment} from './NeuralEnvironment.js';
import {VisualEffects} from './VisualEffects.js';
import {PlatformArt,drawBeacon} from './PlatformArt.js';
import {QUALITY,SECTOR_STYLES} from './VisualConfig.js';
import {drawGhost,drawScienceWorld,drawSciencePanel} from './AttentionOverlay.js';
import {WorldObjectRenderer} from './WorldObjectRenderer.js';
import {ATTENTION as A} from '../config.js';
import {CONFIG as C} from '../config.js';
import {levelTitle,exitTitle,markerTitle} from '../ui/Presentation.js';
import {translate} from '../ui/i18n.js';
import {CinematicArt} from './CinematicArt.js';
import {drawInfiniteSpace,drawInfiniteStations,drawInfiniteTransition,drawGenerationPanel} from './InfiniteArt.js';
export class Renderer {
  constructor(canvas){this.ctx=canvas.getContext('2d');this.cinema=new CinematicArt();this.science=false;this.quality='MEDIUM';this.environment=new NeuralEnvironment(SECTOR_STYLES.ATTENTION);this.platformArt=new PlatformArt();this.objectArt=new WorldObjectRenderer();this.effects=new VisualEffects();this.frameTimes=new Float32Array(180);this.renderTimes=new Float32Array(180);this.samples=0;this.lastFrame=0;}
  setQuality(name){if(!QUALITY[name])throw new Error('Unknown graphics profile');this.quality=name;}
  setTheme(theme){this.environment.setTheme(typeof theme==='string'?SECTOR_STYLES[theme]:theme);}
  reset(level){this.effects.reset();this.platformArt.reset();if(level.visual)this.setTheme(level.visual);}
  updateVisuals(dt,engine){this.effects.update(dt,engine,QUALITY[this.quality]);}
  render(engine,alpha){
    const app=engine.app,film=app?.film;
    if(film){
      this.ctx.save();
      if(film.prologue)this.cinema.prologue(this,engine,film,QUALITY[this.quality]);
      else this.cinema.ending(this,engine,film,QUALITY[this.quality]);
      this.ctx.restore();return;
    }
    if(app?.backgroundOnly||app?.state==='CAMPAIGN_COMPLETE'){
      this.cinema.plateShot(this.ctx,app.menuTime);return;
    }
    this.renderWorld(engine,alpha);
  }
  renderWorld(engine,alpha,cinematic=false){
    const start=performance.now();const q=QUALITY[this.quality],time=this.effects.time;
    const ctx=this.ctx,level=engine.levels.current,p=engine.player,cameraX=engine.renderCameraX;
    const lang=engine.app?.settings?.language??'ru';
    if(level.generation)drawInfiniteSpace(ctx,level,cameraX,time,q);
    else this.environment.draw(ctx,cameraX,time,q);
    ctx.save();ctx.translate(-cameraX,0);
    if(level.generation)drawInfiniteStations(ctx,level,engine);
    if(level.sectorId==='output')drawOutputRoom(ctx,level,engine,time,q);
    if(level.sectorId==='decoder')drawDecoderRoom(ctx,level,engine,time,q);
    if(level.sectorId==='context')drawContextRoom(ctx,level,engine,time);
    if(level.sectorId==='encoder')drawEncoderRoom(ctx,level,engine,time,q);
    if(level.portals)drawHub(ctx,engine,time,q);
    if(level.sectorId==='multi-head')drawMultiHeadRoom(ctx,level,engine,time,q);
    if(level.sectorId==='attention'){
      if(level.id==='attention-01')drawTrunks(ctx,level.objects,cameraX,q,time);
      for(const pulse of level.objects.pulses){
        const node=level.objects.nodeById.get(pulse.disabledBy);
        if(node.x>cameraX-230&&node.x<cameraX+1510)drawFault(ctx,node,time,q);
      }
      for(const b of level.objects.bridges)if(b.x+b.width>=cameraX&&b.x<=cameraX+C.WIDTH)
        drawBridge(ctx,b,level.objects.linkById.get(b.link),time,q);
      if(level.restoration)drawCascadeCore(ctx,level.objects.processors[0],time,q,engine.app?.sectorBannerRemaining,level.restoration.duration);
    }
    for(const s of level.platforms){if(s.x+s.width<cameraX || s.x>cameraX+C.WIDTH)continue;
      if((s.requiresPuzzle||s.requiresLink)&&!s.enabled){ctx.fillStyle='#365666';ctx.fillRect(s.x,s.y,6,1);ctx.fillRect(s.x+s.width-6,s.y,6,1);continue;}
      if(s.attentionDependent){drawGhost(ctx,s,q,time,['multi-head','context','decoder','output'].includes(level.sectorId)?A.COLORS[s.type]:null);continue;}
      this.platformArt.draw(ctx,s,time,q);
    }
    for(const [i,point] of (level.checkpointState?.points??[]).entries()){const x=point.platform.x+point.platform.width/2;if(x>cameraX-40&&x<cameraX+1320)drawBeacon(ctx,point,i,level.checkpointState.activeIndex,time,q,level.checkpointState.revisitable);}
    if(level.restoration&&level.visual==='EMBEDDING'&&engine.app?.sectorBannerRemaining>0)drawRestoredField(ctx,level.objects.processors[0],engine.app.sectorBannerRemaining,level.restoration.duration);
    this.objectArt.draw(ctx,level.objects,q,time,this.reducedFlashes);
    this.effects.draw(ctx,cameraX,q,this.reducedFlashes?.3:1);
    if(level.exitPortal&&level.objects.conditionMet(level.exitPortal.condition)){const portal=level.exitPortal;if(portal.x>cameraX-90&&portal.x<cameraX+1370){
      ctx.save();ctx.translate(portal.x,portal.y-48);ctx.strokeStyle='#00E5FF';ctx.shadowColor='#00E5FF';ctx.shadowBlur=q.glow;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(0,0,24,38,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.18;ctx.fillStyle='#00E5FF';ctx.fill();ctx.globalAlpha=1;
      ctx.shadowBlur=0;ctx.fillStyle='#9BDCEB';ctx.font='9px monospace';ctx.textAlign='center';ctx.fillText(exitTitle(level,lang),0,53,210);ctx.restore();
    }}
    for(const m of level.markers??[])this.marker(m.x,m.y,markerTitle(m,lang)+(m.checkpointId&&m.checkpointId===level.checkpointState?.activeId?' [OK]':''));
    if(this.science&&!cinematic)drawScienceWorld(ctx,engine.attention);
    const x=p.previousX+(p.x-p.previousX)*alpha,y=p.previousY+(p.y-p.previousY)*alpha;
    const headColor=A.COLORS[engine.attention.activeHead];
    // Visual particles aim from the interpolated center to the current screen cursor.
    // They never write back to attention or collisions.
    const pointer=engine.input.pointer;
    const world=pointer.active?engine.camera.screenToWorld(pointer.x,pointer.y,engine.canvas,cameraX):null;
    const dx=world?world.x-x-16:0,dy=world?world.y-y-16:0,length=Math.hypot(dx,dy);
    engine.particles.draw(ctx,x+16,y+16,{x:length?dx/length:0,y:length?dy/length:0},headColor,engine.attention.active&&length>0,q);
    if(engine.attention.switchWave>0){const t=1-engine.attention.switchWave/A.SWITCH_DURATION;ctx.save();ctx.globalAlpha=(1-t)*(this.reducedFlashes?.3:1);ctx.strokeStyle=headColor;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+16,y+16,20+t*38,0,Math.PI*2);ctx.stroke();ctx.restore();}
    ctx.shadowColor='#ffffff88';ctx.shadowBlur=q.glow*1.5;ctx.fillStyle=C.COLORS.player;ctx.fillRect(x,y,C.PLAYER_SIZE,C.PLAYER_SIZE);ctx.shadowBlur=0;
    ctx.strokeStyle='#75889B';ctx.lineWidth=1;ctx.strokeRect(x+4.5,y+4.5,23,23);
    ctx.fillStyle=headColor;ctx.globalAlpha=.75+.25*Math.sin(time*2)**2;ctx.beginPath();ctx.moveTo(x+16,y+10);ctx.lineTo(x+22,y+16);ctx.lineTo(x+16,y+22);ctx.lineTo(x+10,y+16);ctx.closePath();ctx.fill();ctx.globalAlpha=1;ctx.restore();
    this.environment.foreground(ctx,cameraX,q);
    if(level.generation){
      drawInfiniteTransition(ctx,engine,q);
      if(this.science)drawGenerationPanel(ctx,engine);
    }
    if(level.campaignTrial&&time<.22&&!this.reducedFlashes&&!cinematic){
      ctx.save();ctx.globalAlpha=.38*(1-time/.22)**2;ctx.fillStyle=C.COLORS.background;ctx.fillRect(0,0,C.WIDTH,C.HEIGHT);ctx.restore();
    }
    if(this.science&&!cinematic){ctx.save();if(engine.app)ctx.translate(0,70);
    ctx.fillStyle='#0a0a1aee';ctx.fillRect(28,28,326,198);ctx.strokeStyle='#26324a';ctx.strokeRect(28.5,28.5,326,198);
    ctx.fillStyle=C.COLORS.accent;ctx.fillRect(28,28,3,22);ctx.font='12px monospace';ctx.fillText(levelTitle(level,lang),46,52,288);
    ctx.font='10px monospace';ctx.fillStyle='#667a96';ctx.fillText(translate(lang,'science').toLocaleUpperCase(lang),46,73);
    const rows=[['FPS',engine.fps.toFixed(0)+' / 60 Hz'],[translate(lang,'position'),p.x.toFixed(1)+' , '+p.y.toFixed(1)],[translate(lang,'velocity'),p.vx.toFixed(1)+' , '+p.vy.toFixed(1)],[translate(lang,'grounded'),translate(lang,p.grounded?'yesState':'noState')]];
    rows.forEach(([label,value],i)=>{ctx.fillStyle='#6f819d';ctx.fillText(label,46,98+i*22);ctx.fillStyle=label===translate(lang,'grounded')&&p.grounded?C.COLORS.accent:'#d3deee';ctx.fillText(value,167,98+i*22);});
    ctx.fillStyle=headColor;ctx.fillText(`${engine.attention.activeHead==='MATTER'?'□':'◇'} ${engine.attention.activeHead}   [E]`,46,186);
    drawSciencePanel(ctx,engine);ctx.restore();}
    if(engine.app?.sectorBannerRemaining>0){ctx.save();ctx.textAlign='center';ctx.fillStyle='#06101BEA';ctx.fillRect(410,75,460,74);ctx.strokeStyle='#00E5FF';ctx.shadowColor='#00E5FF';ctx.shadowBlur=q.glow;ctx.strokeRect(410.5,75.5,459,73);ctx.shadowBlur=0;ctx.fillStyle='#D8FBFF';ctx.font='bold 26px monospace';ctx.fillText((level.restoration?.sector.toUpperCase()??'INPUT')+' '+translate(lang,'sectorRestored').toLocaleUpperCase(lang),640,121,440);
      if(level.restoration){ctx.fillStyle='#081924F2';ctx.fillRect(300,151,680,44);ctx.fillStyle='#93DFDC';ctx.font='14px monospace';ctx.fillText(level.restoration.fragment[engine.app.settings.language],640,178,650);}
      ctx.restore();}
    ctx.textAlign='right';ctx.fillStyle='#52647c';if(!this.science&&!engine.app)ctx.fillText('ATTENTION ARRAY / 003',1250,43);ctx.textAlign='left';
    const slot=this.samples++%180;this.frameTimes[slot]=this.lastFrame?start-this.lastFrame:0;this.lastFrame=start;this.renderTimes[slot]=performance.now()-start;
  }
  marker(x,y,label){const ctx=this.ctx;ctx.fillStyle='#567086';ctx.font='10px monospace';ctx.fillText(label,x,y-21);ctx.fillStyle='#00e5ff55';ctx.fillRect(x,y-12,1,12);}
}
