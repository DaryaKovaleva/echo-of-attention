export const profiles=['easy','medium','advanced'];
export const freshMetrics=()=>({restarts:0,falls:0,hits:0,errors:0,seconds:0});
export class DifficultyManager {
  constructor(state={}){
    this.profile=state.profile??'medium';
    this.history=[...(state.history??[])];this.cooldown=state.cooldown??0;
    this.reason=state.reason??'initial';
  }
  complete(metrics,expectedSeconds){
    const failures=metrics.restarts+metrics.falls+metrics.hits;
    let cause=null;
    if(failures>=3)cause='retries';
    else if(metrics.errors>=4)cause='puzzleErrors';
    else if(metrics.seconds>expectedSeconds*2 && failures+metrics.errors>=1)cause='slowRecovery';
    const strained=cause!==null;
    const clean=failures===0 && metrics.errors<=1 && metrics.seconds<=expectedSeconds*1.65;
    this.history.push(strained?'strained':clean?'fluent':'steady');
    this.history=this.history.slice(-5);
    if(this.cooldown>0){this.cooldown--;return;}
    const rank=profiles.indexOf(this.profile);
    const fluent=this.history.slice(-3).join(',')==='fluent,fluent,fluent';
    const next=strained?Math.max(0,rank-1):fluent?Math.min(2,rank+1):rank;
    if(next===rank)return;
    this.profile=profiles[next];this.reason=cause??'fluency';
    this.cooldown=2;this.history=[];
  }
}
