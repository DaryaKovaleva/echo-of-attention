export class WorldPuzzle {
  constructor(config){
    this.id=config.id;this.kind=config.kind??'sequence';this.condition=config.condition??{};
    this.solved=false;this.confirm=config.confirm!==false;
  }
}

export class PuzzleController extends WorldPuzzle {
  constructor(config){
    super(config);
    this.solution=[...(config.solution??[])].map(String);
    this.matrix=config.matrix??null;this.clue=config.clue??null;this.progress=0;
    if(!this.solution.length)throw new Error(`Puzzle requires a solution: ${this.id}`);
    if(this.solution.some(value=>!['circle','square','triangle','diamond'].includes(value)&&!/^[0-9A-F]$/i.test(value)))throw new Error(`Puzzle solution must be geometric or digital: ${this.id}`);
    if(this.matrix){
      const {rows,cols,cells,missingIndex}=this.matrix;
      if(!Number.isInteger(rows)||rows<1||!Number.isInteger(cols)||cols<1||!Array.isArray(cells)||cells.length!==rows*cols||!Number.isInteger(missingIndex)||missingIndex<0||missingIndex>=cells.length)throw new Error(`Invalid matrix puzzle: ${this.id}`);
      if(cells.some(value=>value!==null&&value!==undefined&&!['circle','square','triangle','diamond'].includes(String(value))&&!/^[0-9A-F]$/i.test(String(value))))throw new Error(`Matrix cells must be geometric or digital: ${this.id}`);
    }
  }
  select(value){
    if(this.solved)return {accepted:false,solved:false};
    const correct=String(value)===this.solution[this.progress];
    if(!correct){this.progress=0;return {accepted:false,solved:false,reset:true};}
    this.progress++;
    if(this.progress===this.solution.length){this.solved=true;return {accepted:true,solved:true};}
    return {accepted:true,solved:false};
  }
  serialize(){return {solved:this.solved};}
  restore(state={}){this.solved=state.solved===true;this.progress=this.solved?this.solution.length:0;}
}

// These puzzles track physical choices by ID. Two identical symbols can belong to different containers.
export class CollectionPuzzle extends PuzzleController {
  constructor(config){
    super(config);
    this.ids=config.fragmentIds??config.elements.map(e=>e.id);
    this.matched=new Set();
    this.pending=null;
  }
  choose(choice,choices){
    if(this.solved||this.matched.has(choice.id)||this.pending===choice.id)return {};
    if(this.kind==='pairs'&&!this.pending){
      this.pending=choice.id;
      return {accepted:true};
    }
    const first=choices.get(this.pending);
    this.pending=null;
    const correct=this.kind==='pairs'?first?.symbol===choice.symbol:this.solution.includes(choice.value);
    if(!correct){
      if(this.kind==='set'){this.matched.clear();this.progress=0;}
      return {reset:true};
    }
    if(first)this.matched.add(first.id);
    this.matched.add(choice.id);
    this.progress=this.kind==='pairs'?this.matched.size/2:this.matched.size;
    this.solved=this.progress===this.solution.length;
    return {accepted:true,solved:this.solved};
  }
  serialize(){
    const state={solved:this.solved,pending:this.ids.indexOf(this.pending)+1};
    this.ids.forEach(id=>{if(this.matched.has(id))state[id]=true;});
    return state;
  }
  restore(state={}){
    this.matched=new Set(this.ids.filter(id=>state[id]===true));
    this.pending=this.ids[(state.pending??0)-1]??null;
    this.progress=this.kind==='pairs'?this.matched.size/2:this.matched.size;
    this.solved=state.solved===true;
  }
}
