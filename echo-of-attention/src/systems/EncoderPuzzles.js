import {WorldPuzzle} from './PuzzleController.js';

export class RoutePuzzle extends WorldPuzzle {
  constructor(config){
    super(config);
    this.board=config.board;
    this.edges=config.edges;
    this.start=config.start;
    this.end=config.end;
    this.route=[];
    this.saveSteps=true;
  }
  visible(edge,fragments){return !edge.trace||fragments.get(edge.trace)?.discovered;}
  select(value,fragments){
    if(this.solved)return {};
    const last=this.route.at(-1);
    if(last===value)return {};
    const edge=this.edges.find(e=>e.from===last&&e.to===value);
    if(last===undefined?value!==this.start:!edge||!this.visible(edge,fragments))return {error:true};
    this.route.push(value);
    this.solved=value===this.end;
    if(!this.solved&&!this.edges.some(e=>e.from===value)){
      this.route=[];
      return {reset:true,error:true};
    }
    return {accepted:true,solved:this.solved};
  }
  serialize(){
    return Object.fromEntries(this.route.map((value,index)=>[value,index+1]));
  }
  restore(state={}){
    this.route=[];this.solved=false;
    const ordered=Object.entries(state).sort((a,b)=>a[1]-b[1]);
    for(const [value,step] of ordered){
      const last=this.route.at(-1);
      if(step!==this.route.length+1||(last? !this.edges.some(e=>e.from===last&&e.to===value):value!==this.start))break;
      this.route.push(value);
    }
    this.solved=this.route.at(-1)===this.end;
  }
}

export class LoadPuzzle extends WorldPuzzle {
  constructor(config){
    super(config);
    this.initial=[80,10,10];
    this.saveSteps=true;
    this.restore();
  }
  select(value){
    if(this.solved)return {};
    const index=Number(value);
    if(!Number.isInteger(index)||index<0||index>=this.loads.length)return {};
    if(this.source===null){
      if(this.loads[index]<10)return {error:true};
      this.source=index;
      return {accepted:true};
    }
    if(this.source===index||this.loads[index]>90)return {error:true};
    const from=this.source;
    this.loads[from]-=10;
    this.loads[index]+=10;
    this.source=null;
    this.solved=this.loads.every(load=>load>=30&&load<=40);
    return {accepted:true,solved:this.solved,from,to:index};
  }
  serialize(){return {...this.loads,source:(this.source??-1)+1};}
  restore(state={}){
    const saved=this.initial.map((_,i)=>state[i]);
    this.loads=saved.every(n=>Number.isInteger(n)&&n>=0&&n<=100&&n%10===0)&&saved.reduce((a,b)=>a+b,0)===100?saved:[...this.initial];
    this.solved=this.loads.every(load=>load>=30&&load<=40);
    const source=state.source-1;
    this.source=!this.solved&&this.loads[source]>=10?source:null;
    this.transfer=null;
  }
}
