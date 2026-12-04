export class InputManager {
  constructor(canvas) {
    this.canvas=canvas; this.held=new Set(); this.pending=new Set(); this.pointer={x:0,y:0,active:false};
    this.bindings=new Set(['KeyA','KeyD','Space','KeyR','KeyP','KeyE','KeyF','Tab']);this.suppressed=new Set();
    this.abort=new AbortController(); const opts={signal:this.abort.signal};
    window.addEventListener('keydown',e=>{if(this.suppressed.has(e.code)){if(e.repeat){e.preventDefault();return;}this.suppressed.delete(e.code);}if(!this.bindings.has(e.code)||this.accept&&!this.accept(e.code))return; if(e.code==='Space'||e.code==='Tab'&&this.captureTab?.())e.preventDefault(); if(!e.repeat && !this.held.has(e.code))this.pending.add(e.code);this.held.add(e.code);},opts);
    window.addEventListener('keyup',e=>{this.held.delete(e.code);if(this.suppressed.delete(e.code))e.preventDefault();},opts);
    canvas.addEventListener('pointermove',e=>{this.pointer={x:e.clientX,y:e.clientY,active:true};},opts);
    canvas.addEventListener('pointerleave',()=>this.pointer.active=false,opts);
  }
  consume() {const frame={held:new Set(this.held),pressed:new Set(this.pending)};this.pending.clear();return frame;}
  take(code) {const value=this.pending.delete(code);return value;}
  suppressUntilRelease(code){if(this.held.has(code))this.suppressed.add(code);this.held.delete(code);this.pending.delete(code);}
  clear() {this.held.clear();this.pending.clear();}
  destroy(){this.abort.abort();this.clear();}
}
