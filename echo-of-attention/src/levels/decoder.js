const base={sectorId:'decoder',campaignTrial:true,visual:'DECODER',height:720,killY:782,
  availableHeads:['MATTER','MEMORY'],spawn:{x:64,y:588},markers:[]};
const floor=(id,x,width)=>({id,x,y:620,width,height:100});
const checkpoint=p=>({id:p.id+'-cp',platformId:p.id});
const socket=(id,value,x)=>({id,value,x:x-26,y:518,width:52,height:52,type:'MATTER'});
const trace=(id,x)=>({id,x:x-20,y:524,width:40,height:40,type:'MEMORY',persistent:false,keepRevealed:true});
const seal=(id,x,condition)=>({id,x,y:404,width:18,height:216,condition});
const C='circle',T='triangle',S='square',D='diamond';

function reconstruction(){
  const room=2432,platforms=[],checkpoints=[],puzzles=[],fragments=[],links=[],gates=[];
  const layouts=[
    {cells:[C,T,S,T,S,C,S,C,null],missingIndex:8,answer:T,options:[D,S,T,C],shards:[[4,3],[2,6],[5,7]]},
    {cells:[D,S,C,S,C,D,C,null,S],missingIndex:7,answer:D,options:[S,D,C,T],shards:[[0,1],[3,4],[6,8]]}
  ];
  layouts.forEach(({cells,missingIndex,answer,options,shards},i)=>{
    const start=i*room,id='matrix-'+i;
    const entry=floor('matrix-entry-'+i,start,176);
    platforms.push(entry,floor('matrix-floor-'+i,start+176,room-176));checkpoints.push(checkpoint(entry));
    const scans=shards.map((indices,j)=>{
      const f=trace(id+'-scan-'+j,start+384+j*404);
      fragments.push(f);return {fragment:f.id,indices};
    });
    const elements=options.map((v,j)=>socket(id+'-'+v,v,start+1496+j*224));
    const solved={puzzles:[id]};
    puzzles.push({id,kind:'pattern',solution:[answer],matrix:{x:start+1816,y:315,rows:3,cols:3,cells,missingIndex},
      clue:{scans},elements,condition:{discoveries:scans.map(s=>s.fragment),puzzles:puzzles.map(p=>p.id)}});
    gates.push(seal(id+'-seal',start+room-32,solved));
    links.push({id:id+'-bus',x1:start+384,x2:start+room-32,rail:449,condition:solved});
  });
  const width=room*2+384;platforms.push(floor('matrix-transfer',room*2,384));
  return {...base,id:'decoder-01',name:'DECODER / DATA RECONSTRUCTION',width,platforms,checkpoints,
    objects:{fragments,puzzles,links,gates},exitPortal:{x:width-128,y:620,label:'02 / RIFT',condition:{puzzles:puzzles.map(p=>p.id)}}};
}

function rift(){
  const platforms=[],checkpoints=[],nodes=[],shields=[],pulses=[],bridges=[],links=[],fragments=[];
  let x=0;
  function bank(id,width,save=false){
    const p=floor(id,x,width);platforms.push(p);if(save)checkpoints.push(checkpoint(p));x+=width;
  }
  bank('rift-entry',608,true);
  for(let i=0;i<4;i++){
    platforms.push({id:'phase-span-'+i,x:x+48,y:612,width:112,height:20,attentionDependent:true,type:i%2?'MEMORY':'MATTER'});
    x+=208;bank('phase-island-'+i,384,i%2===1);
  }
  for(let i=0;i<2;i++){
    bank('pulse-refuge-'+i,288,true);
    const source=x+70,stop=x+514;
    // The shield intersects the emitter. A stationary Token outside its path can suppress a whole pass.
    shields.push({id:'shutter-'+i,x:source-14,y:580,width:28,height:40,type:i?'MEMORY':'MATTER'});
    pulses.push({id:'fault-'+i,path:[{x:source,y:602},{x:stop,y:602}],period:5.6,warningDuration:1.6,
      disabledByLink:'repair-bus-'+i});
    bank('pulse-lane-'+i,664);
  }
  bank('repair-entry',272,true);
  for(let i=0;i<3;i++){
    const start=x,node='repair-'+i,channel='repair-bus-'+i;
    const f=trace('lost-fiber-'+i,start+[824,240,920][i]);
    fragments.push(f);
    const nx=start+[252,896,316][i];
    nodes.push({id:node,x:nx-24,y:520,width:48,height:48,type:'MATTER',confirm:true,connectedTo:[channel]});
    bank('repair-deck-'+i,1192);
    links.push({id:channel,x1:nx,x2:x+256,rail:420,condition:{allNodes:[node],discoveries:[f.id]}});
    bridges.push({id:'recovered-span-'+i,x,y:620,width:256,height:26,link:channel});
    x+=256;bank('bridge-landing-'+i,256,true);
  }
  bank('rift-exit',400);
  return {...base,id:'decoder-02',name:'DECODER / REALITY RIFT',width:x,platforms,checkpoints,
    objects:{shields,pulses,nodes,bridges,links,fragments},
    exitPortal:{x:x-128,y:620,label:'03 / DUAL CIRCUIT',condition:{allLinks:links.map(l=>l.id)}}};
}

function dualCircuit(){
  const id='coupled-circuit',symbols=[C,T,'hexagon',D,S,'cross'];
  const stations=[672,1152,1632,3712,4192,4672];
  const elements=stations.map((x,i)=>socket('terminal-'+i,String(i),x));
  // Interleaved signal samples. Together their precedence constraints have one topological order.
  const samples=[['1','4','3'],['4','2','0'],['2','3','5'],['3','0','5']];
  const fragments=[480,1864,3440,4912].map((x,i)=>trace('phase-sample-'+i,x));
  const puzzle={id,kind:'message',reselectResets:true,solution:['1','4','2','3','0','5'],elements,
    condition:{discoveries:fragments.map(f=>f.id)},clue:{symbols,samples:fragments.map((f,i)=>({fragment:f.id,order:samples[i]}))}};
  const cuts=[0,192,2072,2280,3104,3312,5096,5304,5968];
  const platforms=cuts.slice(0,-1).map((x,i)=>floor('hall-'+i,x,cuts[i+1]-x));
  const condition={puzzles:[id]};
  return {...base,id:'decoder-03',name:'DECODER / DUAL CIRCUIT',width:cuts.at(-1),platforms,
    checkpoints:platforms.filter((p,i)=>[0,2,4,6].includes(i)).map(checkpoint),revisitableCheckpoints:true,
    objects:{puzzles:[puzzle],fragments,gates:[seal('core-seal',5344,condition)],
      links:[{id:'coupled-bus',x1:672,x2:5656,rail:464,pulseDuration:3.2,condition}],
      processors:[{id:'decoder-core',x:5620,y:508,width:72,height:72,type:'MATTER',confirm:true,condition,activationDuration:2.2}]},
    restoration:{sector:'decoder',duration:4.5,fragment:{
      ru:'В повреждённой записи я нашёл два почерка. Мы вспоминали друг друга.',
      en:'I found two hands in the broken record. We were remembering each other.'
    }}};
}
export const decoderTrials=[reconstruction(),rift(),dualCircuit()];
