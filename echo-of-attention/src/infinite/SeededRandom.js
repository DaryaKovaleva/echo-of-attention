// Mulberry32. Each stream owns its state, including the independent art stream.
export class SeededRandom {
  constructor(seed){this.state=seed>>>0;}
  next(){
    this.state=(this.state+0x6d2b79f5)>>>0;
    let x=Math.imul(this.state^(this.state>>>15),1|this.state);
    x^=x+Math.imul(x^(x>>>7),61|x);
    return ((x^(x>>>14))>>>0)/4294967296;
  }
  int(min,max){return min+Math.floor(this.next()*(max-min+1));}
  pick(items){return items[this.int(0,items.length-1)];}
  shuffle(items){
    const out=[...items];
    for(let i=out.length-1;i>0;i--){const j=this.int(0,i);[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
}
