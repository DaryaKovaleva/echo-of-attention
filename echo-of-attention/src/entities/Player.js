import {resolveMaterialization} from '../systems/DynamicCollision.js';
import {Entity} from './Entity.js';
import {CONFIG as C} from '../config.js';
export class Player extends Entity {
  constructor(spawn) { super({id:'token',...spawn,width:C.PLAYER_SIZE,height:C.PLAYER_SIZE}); this.respawn(spawn); }
  respawn({x,y}) { this.x=this.previousX=x; this.y=this.previousY=y; this.vx=this.vy=0; this.grounded=false; this.coyote=0; this.jumpBuffer=0; }
  updatePhysics(dt,input,solids) {
    this.collisionBlocked=!resolveMaterialization(this,solids);
    if(this.collisionBlocked){this.vx=this.vy=0;this.savePrevious();return;}
    this.savePrevious();
    this.coyote=this.grounded?C.COYOTE:Math.max(0,this.coyote-dt);
    this.jumpBuffer=input.pressed.has('Space')?C.JUMP_BUFFER:Math.max(0,this.jumpBuffer-dt);
    this.vx=((input.held.has('KeyD')?1:0)-(input.held.has('KeyA')?1:0))*C.MOVE_SPEED;
    if(this.jumpBuffer>0 && this.coyote>0) this.jump();
    this.vy+=C.GRAVITY;
    // Swept, separated axes: clamp to the nearest crossed surface even at high fall speeds.
    let nextX=this.x+this.vx;
    for(const s of solids) {
      if(this.y>=s.y+s.height || this.y+this.height<=s.y) continue;
      if(this.vx>0 && this.x+this.width<=s.x && nextX+this.width>=s.x) nextX=Math.min(nextX,s.x-this.width);
      if(this.vx<0 && this.x>=s.x+s.width && nextX<=s.x+s.width) nextX=Math.max(nextX,s.x+s.width);
    }
    if(nextX!==this.x+this.vx) this.vx=0;
    this.x=nextX;
    let nextY=this.y+this.vy;
    this.grounded=false;
    for(const s of solids) {
      if(this.x>=s.x+s.width || this.x+this.width<=s.x) continue;
      if(this.vy>0 && this.y+this.height<=s.y && nextY+this.height>=s.y) {nextY=Math.min(nextY,s.y-this.height);this.grounded=true;}
      if(this.vy<0 && this.y>=s.y+s.height && nextY<=s.y+s.height) nextY=Math.max(nextY,s.y+s.height);
    }
    if(nextY!==this.y+this.vy || this.grounded) this.vy=0;
    this.y=nextY;
    if(this.grounded && this.jumpBuffer>0) this.jump();
  }
  jump() {this.vy=C.JUMP_SPEED;this.grounded=false;this.coyote=0;this.jumpBuffer=0;}
}
