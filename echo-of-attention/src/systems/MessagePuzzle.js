import {PuzzleController} from './PuzzleController.js';

// Only a confirmed prefix can be entered; its length completely describes the saved input.
export class MessagePuzzle extends PuzzleController {
  constructor(config){super(config);this.saveSteps=true;this.reselectResets=config.reselectResets===true;}
  hasSelected(value){return this.solution.slice(0,this.progress).includes(value);}
  select(value){
    if(this.solved||!this.reselectResets&&this.hasSelected(value))return {};
    const result=super.select(value);
    return {...result,error:result.reset===true};
  }
  serialize(){return {progress:this.progress};}
  restore(state={}){
    this.progress=Number.isInteger(state.progress)&&state.progress>=0&&state.progress<=this.solution.length?state.progress:0;
    this.solved=this.progress===this.solution.length;
  }
}
