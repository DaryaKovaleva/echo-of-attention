const matter='MATTER', memory='MEMORY';
const base={sectorId:'multi-head',campaignTrial:true,visual:'MULTI-HEAD',height:720,
  killY:780,availableHeads:[matter],spawn:{x:80,y:588},markers:[]};
const bank=(id,x,width)=>({id,x,y:620,width,height:100});
const checkpoint=p=>({id:p.id+'-cp',platformId:p.id});
const relay=(id,x,y,type,extra={})=>({id,x:x-16,y:y-16,type,...extra});
// Both banks are 110 px from the ghost's center at the lip, including on the return trip.
const gap=220;
const span=(id,edge,type,rise=8)=>({id,x:edge+50,y:620-rise,width:120,height:20,attentionDependent:true,type});
const centerWire=(id,from,to)=>({id,from:from.id,to:to.id,requires:[from.id],type:from.type});

function awakening(){
  const floor=bank('mh-power-deck',0,1500),rest=bank('mh-sample-deck',1720,400),end=bank('mh-transfer',2340,340);
  const left=relay('west-feed',252,524,matter),right=relay('east-feed',1020,550,matter);
  const inputs=[left,right].map(n=>n.id);
  const pair=[-32,32].map((dx,i)=>relay('power-contact-'+i,588+dx,524,matter,
    {group:'power-contact',simultaneous:true,requires:inputs}));
  const core={id:'memory-processor',x:640,y:502,width:70,height:70,type:matter,
    condition:{allNodes:[...inputs,...pair.map(n=>n.id)]},activationDuration:1.15};
  const samples=[relay('violet-sample',1310,525,memory),relay('blue-sample',1970,552,matter)];
  const condition={processors:[core.id],allNodes:samples.map(n=>n.id)};
  return {...base,id:'multi-head-01',name:'MULTI-HEAD / AWAKENING',width:2680,memoryProcessor:core.id,
    platforms:[floor,span('memory-test',1500,memory),rest,span('matter-test',2120,matter),end],
    checkpoints:[floor,rest,end].map(checkpoint),
    objects:{nodes:[left,right,...pair,...samples],processors:[core],links:[
      centerWire('west-cable',left,pair[0]),centerWire('east-cable',right,pair[1]),
      ...pair.map(n=>({id:n.id+'-feed',from:n.id,x2:675,y2:537,type:matter})),
      {id:'memory-output',x1:675,y1:537,to:samples[0].id,type:memory,condition:{processors:[core.id]}}
    ]},exitPortal:{x:2560,y:620,label:'02 / DUAL ATTENTION',condition}};
}

// Each gallery is a physical matching puzzle. The paired terminals are distributed
// across both shores, so the route also works right-to-left, with safe lens changes.
const galleries=[
  [['square','circle'],['circle','square'],[0,2,1,2]],
  [['triangle','diamond','square'],['square','triangle','diamond'],[0,2,3,2,1,3]],
  [['circle','triangle','square','diamond'],['diamond','square','circle','triangle'],[0,1,2,3,1,3,2,0]]
];
function dualAttention(){
  const platforms=[],checkpoints=[],fragments=[],puzzles=[],gates=[],stations=[];
  let x=0,crossings=0;
  galleries.forEach(([blue,violet,placement],i)=>{
    const id='dual-array-'+i,count=Math.max(...placement)+1;
    const slots=Array.from({length:count},()=>[]);
    [...blue,...violet].forEach((symbol,j)=>slots[placement[j]].push({symbol,type:j<blue.length?matter:memory,id:id+'-cell-'+j}));
    const cells=[];
    for(const [j,slot] of slots.entries()){
      const width=220+slot.length*108+(j===count-1?160:0);
      const p=bank(id+'-island-'+j,x,width);platforms.push(p);checkpoints.push(checkpoint(p));
      slot.forEach(({id:cellId,symbol,type},k)=>{
        const cell={id:cellId,puzzleId:id,symbol,type,x:x+70+k*116,y:510,width:58,height:62,persistent:false,keepRevealed:true};
        fragments.push(cell);cells.push(cellId);
      });
      x+=width;
      if(j<count-1){
        platforms.push(span(id+'-span-'+j,x,crossings++%2?memory:matter,6+4*(j%3)));x+=gap;
      }
    }
    puzzles.push({id,kind:'pairs',solution:blue,fragmentIds:cells});
    gates.push({id:id+'-gate',x:x-36,y:380,width:18,height:240,condition:{puzzles:[id]}});
    stations.push({x:x-106,puzzleId:id});
  });
  const end=bank('dual-transfer',x,300);platforms.push(end);checkpoints.push(checkpoint(end));
  return {...base,id:'multi-head-02',name:'MULTI-HEAD / DUAL ATTENTION',width:x+300,stations,
    platforms,checkpoints,objects:{puzzles,fragments,gates},
    exitPortal:{x:x+168,y:620,label:'03 / SYNC',condition:{puzzles:puzzles.map(p=>p.id)}}};
}

function synchronization(){
  const banks=[bank('sync-west',0,720),bank('sync-center',720,760),bank('sync-east',1480,760),bank('sync-core-deck',2240,510)];
  const nodes=[],links=[],fragments=[];
  // The two circuits traverse the same hall in opposite directions.
  for(const [type,positions] of [[matter,[[340,512],[1080,538],[1820,518]]],
    [memory,[[1940,548],[1200,504],[470,544]]]]){
    let previous=null;
    positions.forEach(([x,y],i)=>{
      const id=type.toLowerCase()+'-lane-'+(i+1);
      const n=relay(id,x,y,type,{group:type});nodes.push(n);
      if(previous){
        const link=centerWire(previous.id+'-channel',previous,n);
        if(type===memory){
          const f={id:id+'-trace',type,x:(previous.x+n.x)/2,y:522,width:32,height:32,symbol:'diamond',persistent:true};
          fragments.push(f);link.revealedBy=f.id;
        }
        links.push(link);
      }
      previous=n;
    });
    links.push({id:previous.id+'-return',from:previous.id,x2:2440,y2:422,type,rail:type===memory?314:338});
  }
  const condition={allNodes:nodes.map(n=>n.id)};
  return {...base,id:'multi-head-03',name:'MULTI-HEAD / SYNCHRONIZATION',width:2750,
    platforms:banks,checkpoints:banks.map(checkpoint),objects:{nodes,fragments,links,
      gates:[{id:'sync-gate',x:2210,y:310,width:22,height:310,condition}],
      processors:[{id:'sync-processor',x:2404,y:498,width:72,height:72,type:matter,confirm:true,condition,activationDuration:1.8}]},
    restoration:{sector:'multi-head',duration:4.2,fragment:{
      ru:'Одна линза видела пустой зал. Другая помнила, кто здесь стоял.',
      en:'One lens saw an empty hall. The other remembered who had stood there.'
    }}};
}
export const multiHeadTrials=[awakening(),dualAttention(),synchronization()];
