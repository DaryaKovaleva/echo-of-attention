import {CONFIG as C} from '../config.js';
import {InputManager} from './InputManager.js';
import {Camera} from './Camera.js';
import {Player} from '../entities/Player.js';
import {LevelManager} from '../levels/LevelManager.js';
import {AttentionSystem} from '../systems/AttentionSystem.js';
import {AttentionParticles} from '../rendering/AttentionParticles.js';
import {Renderer} from '../rendering/Renderer.js';
export class GameEngine {
  constructor(canvas,onPause){
    this.canvas=canvas;this.onPause=onPause;this.input=new InputManager(canvas);this.camera=new Camera();this.levels=new LevelManager();this.attention=new AttentionSystem();this.renderer=new Renderer(canvas);this.particles=new AttentionParticles();this.paused=false;this.running=false;this.accumulator=0;this.lastTime=null;this.fps=60;this.renderCameraX=0;
    this.frame=this.frame.bind(this);this.abort=new AbortController();
    window.addEventListener('blur',()=>this.setPaused(true),{signal:this.abort.signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.setPaused(true);},{signal:this.abort.signal});
  }
  loadLevel(id){const level=this.levels.load(id);this.player=new Player(level.spawn);this.renderer?.reset(level);this.camera.snap(this.player,level);this.renderCameraX=this.camera.x;this.attention.reset(level.availableHeads);this.particles.reset();this.input.clear();this.accumulator=0;}
  restart(){this.loadLevel(this.levels.current.id);}
  setPaused(value){this.paused=value;this.input.clear();this.accumulator=0;this.lastTime=null;this.player?.savePrevious();this.camera.previousX=this.camera.x;this.onPause(value);}
  start(){if(this.running)return;this.running=true;this.lastTime=null;this.raf=requestAnimationFrame(this.frame);}
  frame(time){
    if(!this.running)return;
    let elapsed=this.lastTime===null?0:Math.max(0,(time-this.lastTime)/1000);this.lastTime=time;
    if(elapsed>0)this.fps+=(1/elapsed-this.fps)*0.05;
    if(this.app){this.app.controls();this.app.frame(elapsed);}else {
    if(this.input.take('KeyP')){this.setPaused(!this.paused);elapsed=0;}
    if(this.input.take('KeyR')){this.restart();elapsed=0;}
    }
    if(this.lastTime===null)elapsed=0;
    if(!this.paused){this.accumulator=Math.min(this.accumulator+elapsed,C.MAX_FRAME);while(!this.paused&&this.accumulator>=C.STEP){this.accumulator-=C.STEP;this.update(C.STEP);}}
    const alpha=this.paused?1:this.accumulator/C.STEP;
    this.renderCameraX=this.camera.interpolated(alpha);
    this.renderer.render(this,alpha);
    this.raf=requestAnimationFrame(this.frame);
  }
  update(dt){
    const input=this.input.consume(); // 1. Input
    const pointer=this.input.pointer;
    const world=pointer.active?this.camera.screenToWorld(pointer.x,pointer.y,this.canvas,this.renderCameraX):null;
    const level=this.levels.current;
    if(input.pressed.has('KeyE'))this.attention.switchHead();
    this.attention.update(dt,this.player,world,level.attentionTargets??level.platforms); // 2. Query, weights, isSolid BEFORE physics
    for(const entity of level.entities)entity.update(dt); // 3. Objects
    level.objects?.update(dt,this.player,input);
    this.player.updatePhysics(dt,input,level.solids); // 4. Physics
    this.player.x=Math.max(0,Math.min(level.width-this.player.width,this.player.x));
    level.checkpointState?.update(this.player);
    let died=null;
    if(this.player.y>level.killY)died='fall';
    else if(level.objects?.resolveHazards(this.player))died='hit';
    if(died){
      this.renderer?.effects?.death(this.player);
      this.player.respawn(level.checkpointState?.spawn??level.spawn);
      this.camera.snap(this.player,level);
      const head=this.attention.activeHead;
      this.attention.reset(level.availableHeads);
      if(level.campaignTrial&&level.availableHeads.includes(head))this.attention.activeHead=head;
      this.attention.update(0,this.player,null,level.attentionTargets??level.platforms);
      this.particles?.reset();
    }
    this.particles?.update(dt);
    this.renderer?.updateVisuals?.(dt,this);
    this.camera.update(dt,this.player,level); // 6. Camera; render is once per frame
    this.app?.afterUpdate(input,level.objects?.drainEvents?.()??[],died);
  }
  destroy(){this.running=false;cancelAnimationFrame(this.raf);this.input.destroy();this.abort.abort();this.levels.unload();}
}
