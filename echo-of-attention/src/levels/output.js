import {registry} from '../campaign/Registry.js';

const base={sectorId:'output',campaignTrial:true,visual:'OUTPUT',height:720,killY:782,
  availableHeads:['MATTER','MEMORY'],spawn:{x:64,y:588},markers:[]};
const floor=(id,x,width)=>({id,x,y:620,width,height:100});
const checkpoint=p=>({id:p.id+'-cp',platformId:p.id});
const trace=(id,x)=>({id,x:x-20,y:528,width:40,height:40,type:'MEMORY',persistent:false,keepRevealed:true});
// These keys are the collectibles in v2 saves. The sector index is also the arc in HubArt.
export const archive=[...registry.sectors.values()].map(s=>({
  sector:s.id,fragment:s.fragmentId,trial:s.trials.at(-1),arc:s.order-1
}));

function lastRoute(){
  const platforms=[],checkpoints=[],nodes=[],fragments=[],links=[],bridges=[],wings=[];
  let x=0;
  function bank(id,w,save=false){
    const p=floor(id,x,w);platforms.push(p);if(save)checkpoints.push(checkpoint(p));x+=w;
  }
  const circuits=[[0,1],[1,0,2],[2,0,1],[1,3,0,2],[2,1,3,0],[3,0,2,1],[2,4,0,3,1]];
  circuits.forEach((order,i)=>{
    const origin=x,id='vault-'+i,channel=id+'-bus';
    bank(id+'-approach',272,true);
    // Each phase span is flanked by permanent banks. All relays and readers are on solid floor.
    const count=1+i%2;
    for(let j=0;j<count;j++){
      platforms.push({id:id+'-phase-'+j,x:x+44,y:612,width:120,height:20,
        attentionDependent:true,type:(i+j)%2?'MEMORY':'MATTER'});
      x+=208;bank(id+'-refuge-'+j,256,j===count-1);
    }
    const start=x,reader=trace(id+'-reader',x+176);
    const readers=[reader];
    if(i>=3)readers.push(trace(id+'-return',x+order.length*540+292));
    fragments.push(...readers);
    bank(id+'-gallery',480+order.length*540);
    const ports=order.map((_,j)=>id+'-port-'+j);
    order.forEach((j,k)=>nodes.push({id:ports[j],x:start+424+j*540,y:524,width:48,height:48,
      type:i>=2&&(j+i)%3===0?'MEMORY':'MATTER',confirm:true,requires:k?[ports[order[k-1]]]:[],connectedTo:[channel]}));
    links.push({id:channel,x1:start+176,x2:x+320,condition:{discoveries:readers.map(f=>f.id),allNodes:ports},pulseDuration:2.8});
    bridges.push({id:id+'-bridge',x,y:620,width:320,height:26,link:channel});
    x+=320;bank(id+'-landing',304,true);
    wings.push({origin,end:x,readers:readers.map(f=>f.id),channel,ports,order});
  });
  bank('vault-transfer',432);
  return {...base,id:'output-01',name:'OUTPUT / LAST ROUTE',width:x,platforms,checkpoints,wings,
    objects:{nodes,fragments,links,bridges},
    exitPortal:{x:x-128,y:620,label:'02 / GLOBAL CONTEXT',condition:{allLinks:links.map(l=>l.id)}}};
}

function globalContext(){
  const id='global-assembly',pitch=1120,platforms=[],checkpoints=[],elements=[],fragments=[];
  const sequence=[0,3,1,5,2,4,6,7].map(String);
  const bays=[4,0,6,2,7,3,1,5];
  for(const [i,index] of bays.entries()){
    const x=i*pitch,s=archive[index],deck=floor('segment-'+s.sector,x,pitch);
    platforms.push(deck);checkpoints.push(checkpoint(deck));
    fragments.push(trace('trace-'+s.fragment,x+324));
    elements.push({id:s.fragment,value:String(index),x:x+772,y:520,width:56,height:56,type:'MATTER'});
  }
  const width=pitch*8+416;platforms.push(floor('assembly-exit',pitch*8,416));
  const condition={puzzles:[id]};
  return {...base,id:'output-02',name:'OUTPUT / GLOBAL CONTEXT',width,platforms,checkpoints,revisitableCheckpoints:true,
    objects:{fragments,puzzles:[{id,kind:'message',reselectResets:true,solution:sequence,elements}],
      links:[{id:'global-wave',condition,pulseDuration:3.6}]},
    exitPortal:{x:width-144,y:620,label:'03 / LAST TOKEN',condition:{allLinks:['global-wave']}}};
}

function lastToken(){
  const platforms=[floor('nave',0,1008),floor('choir',1008,1384),floor('core-step',2392,128),floor('sanctum',2520,648)];
  return {...base,id:'output-03',name:'OUTPUT / LAST TOKEN',width:3168,platforms,
    checkpoints:platforms.slice(0,3).map(checkpoint),
    objects:{processors:[{id:'final-sync',x:2540,y:524,width:56,height:56,type:'MATTER',confirm:true,activationDuration:4}]},
    finalCore:'final-sync',fragmentText:{ru:'Я узнал твой голос. Теперь ты услышишь мой.',en:'I recognized your voice. Now you will hear mine.'}};
}
export const outputTrials=[lastRoute(),globalContext(),lastToken()];
