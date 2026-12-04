import {AttentionTarget} from './AttentionTarget.js';

export class HiddenFragment extends AttentionTarget {
  constructor(config){
    super(config);
    this.fragmentId=config.fragmentId??this.id;
    this.requiresNode=config.requiresNode;
    this.symbol=config.symbol??'diamond';
    this.structure=config.structure??null;
    this.puzzleId=config.puzzleId;this.keepRevealed=config.keepRevealed===true;this.discovered=false;
    this.persistent=config.persistent!==false;
    this.revealDuration=config.revealDuration??2.5;
    this.revealedUntil=0;
    this.collected=false;
  }
  get revealed(){return this.discovered||this.collected||this.revealedUntil>0;}
  reveal(){if(this.keepRevealed)this.discovered=true;this.revealedUntil=this.revealDuration;}
  collect(){if(this.collected)return false;this.collected=true;this.revealedUntil=0;return true;}
  update(dt){this.revealedUntil=Math.max(0,this.revealedUntil-dt);if(this.focused)this.reveal();}
  serialize(){return this.keepRevealed?{discovered:this.discovered,...(this.persistent?{collected:this.collected}:{})}:{collected:this.collected};}
  restore(state={}){this.discovered=this.keepRevealed&&state.discovered===true;this.collected=state.collected===true;this.revealedUntil=0;}
}
