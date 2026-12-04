import {AttentionTarget} from './AttentionTarget.js';

export const GEOMETRIC_SYMBOLS=Object.freeze(['circle','square','triangle','diamond']);

export class PuzzleElement extends AttentionTarget {
  constructor(config){
    super({...config,width:config.width??34,height:config.height??34});
    this.puzzleId=config.puzzleId;
    this.value=String(config.value);
    this.symbol=GEOMETRIC_SYMBOLS.includes(config.symbol)?config.symbol:(GEOMETRIC_SYMBOLS.includes(this.value)?this.value:null);
    this.kind=config.kind??'choice';
    this.digit=config.digit;this.double=config.double===true;
    this.selected=false;
    if(!GEOMETRIC_SYMBOLS.includes(this.value)&&!/^[0-9A-F]$/i.test(this.value))throw new Error(`Puzzle choices must be geometric or digital: ${this.id}`);
  }
}
