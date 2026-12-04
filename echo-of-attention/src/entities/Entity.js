export class Entity {
  constructor({id,x,y,width,height}) { Object.assign(this,{id,x,y,width,height}); this.previousX=x; this.previousY=y; }
  update(_dt) {}
  savePrevious() { this.previousX=this.x; this.previousY=this.y; }
}
