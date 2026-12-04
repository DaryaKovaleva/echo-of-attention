import {CONFIG as C} from '../config.js';
export class Camera {
  constructor(){this.x=0;this.previousX=0;this.y=0;}
  target(player,level){return Math.max(0,Math.min(level.width-C.WIDTH,player.x+player.width/2-C.WIDTH/2));}
  snap(player,level){this.x=this.previousX=this.target(player,level);}
  update(dt,player,level){this.previousX=this.x;this.x+=(this.target(player,level)-this.x)*(1-Math.exp(-C.CAMERA_SMOOTHING*dt));}
  interpolated(alpha){return this.previousX+(this.x-this.previousX)*alpha;}
  screenToWorld(clientX,clientY,canvas,renderX=this.x){const r=canvas.getBoundingClientRect();return {x:(clientX-r.left)*C.WIDTH/r.width+renderX,y:(clientY-r.top)*C.HEIGHT/r.height+this.y};}
}
