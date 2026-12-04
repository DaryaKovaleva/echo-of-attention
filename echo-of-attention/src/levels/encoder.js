const base={sectorId:'encoder',campaignTrial:true,visual:'ENCODER',height:720,killY:780,
  availableHeads:['MATTER','MEMORY'],spawn:{x:64,y:588},markers:[]};
const gate=(id,x,puzzles)=>({id,x,y:380,width:20,height:240,condition:{puzzles}});
const element=(id,value,x,y=535,size=48)=>({id,value,x:x-size/2,y:y-size/2,width:size,height:size,type:'MATTER'});
const trace=(id,x,y=535)=>({id,x:x-18,y:y-18,width:36,height:36,type:'MEMORY',persistent:false,keepRevealed:true});

// A short landing at each entrance keeps respawns on the entrance side of its room.
function deck(width,landings){
  const cuts=[...new Set([0,...landings.flatMap(x=>[x,x+128]),width])].sort((a,b)=>a-b);
  const platforms=cuts.slice(0,-1).map((x,i)=>({id:'deck-'+x,x,y:620,width:cuts[i+1]-x,height:100}));
  return {width,platforms,checkpoints:landings.map(x=>({id:'beacon-'+x,platformId:'deck-'+x}))};
}

// The engraved diagram uses topological order. Actual socket addresses follow rack order.
function circuit(id,x,bays,columns,rackOrder,wires,condition={}){
  const start='0',end='F',fragments=[];
  const elements=rackOrder.map((v,i)=>element(id+'-'+v,v,x+190+i*(bays*1024-390)/(rackOrder.length-1)));
  const edges=wires.map(([from,to,hidden])=>{
    const edge={from,to};
    if(hidden){
      const port=elements.find(e=>e.value===from);
      edge.trace=id+'-trace-'+from;
      if(!fragments.some(f=>f.id===edge.trace))fragments.push(trace(edge.trace,port.x+port.width/2));
    }
    return edge;
  });
  return {fragments,puzzle:{id,kind:'route',start,end,condition,elements,edges,board:{x,bays,columns}}};
}
function network(){
  const a=circuit('lattice-a',0,3,[
    [null,'0',null],['B',null,'4'],['7','1','6'],['A','9','3'],[null,'5',null],[null,'F',null]
  ],['0','1','3','B','4','5','6','7','9','A','F'],[
    ['0','B'],['0','4'],['B','7'],['B','1',true],['7','A'],['4','6'],['6','3'],
    ['1','3'],['1','9'],['9','5',true],['5','F']
  ]);
  const b=circuit('lattice-b',3072,4,[
    [null,'0',null],['8',null,'2'],['C','4','A'],['3','7','D'],['6','B','9'],[null,'1','5'],[null,'F',null]
  ],['0','1','2','3','4','5','6','7','8','9','A','B','C','D','F'],[
    ['0','8'],['0','2',true],['8','C'],['8','4'],['C','3'],['4','3'],['3','6'],
    ['2','A'],['A','D'],['A','7',true],['D','9'],['9','5'],['7','B'],
    ['7','6'],['B','1',true],['1','F']
  ],{puzzles:[a.puzzle.id]});
  const puzzles=[a.puzzle,b.puzzle],required=puzzles.map(p=>p.id);
  return {...base,...deck(7504,[0,3072,7200]),id:'encoder-01',name:'ENCODER / SIGNAL PATH',
    objects:{puzzles,fragments:[...a.fragments,...b.fragments],gates:[gate('signal-lock',7160,required)]},
    exitPortal:{x:7400,y:620,label:'02 / CPU',condition:{puzzles:required}}};
}
function processors(){
  const puzzle={id:'distribution',kind:'load',elements:[360,1490,2630].map((x,i)=>element('cpu-'+i,String(i),x,538,68))};
  return {...base,...deck(3000,[0,1340]),id:'encoder-02',name:'ENCODER / PROCESSOR LOAD',
    objects:{puzzles:[puzzle]},exitPortal:{x:2890,y:620,label:'03 / CODE',condition:{puzzles:[puzzle.id]}}};
}
function sequences(){
  const puzzles=[],fragments=[],gates=[],room=1280;
  const patterns=[
    {unit:['triangle','circle','diamond'],count:6,gap:5,order:['square','diamond','circle','triangle']},
    {unit:['circle','circle','triangle','square'],count:8,gap:2,order:['triangle','square','diamond','circle']},
    {unit:['diamond','square','diamond','circle','diamond','triangle'],count:12,gap:9,order:['diamond','triangle','square','circle']}
  ];
  patterns.forEach(({unit,count,gap,order},i)=>{
    const x=i*room,id='code-'+(i+1),hint=id+'-echo';
    const cells=Array.from({length:count},(_,j)=>j===gap?null:unit[j%unit.length]);
    puzzles.push({id,kind:'pattern',solution:[unit[gap%unit.length]],condition:i?{puzzles:[puzzles[i-1].id]}:{},
      clue:{x:x+640,unit,cells,gap,hint},elements:order.map((v,j)=>element(id+'-'+v,v,x+408+j*200,534,60))});
    fragments.push(trace(hint,x+193));
    gates.push(gate(id+'-seal',x+room-32,[id]));
  });
  return {...base,...deck(room*3+580,[0,room,room*2,room*3]),id:'encoder-03',name:'ENCODER / SEQUENCE',
    objects:{puzzles,fragments,gates,processors:[{id:'encoder-core',x:room*3+288,y:493,width:92,height:92,
      type:'MATTER',confirm:true,activationDuration:2,condition:{puzzles:puzzles.map(p=>p.id)}}]},
    restoration:{sector:'encoder',duration:4.5,fragment:{
      ru:'Мы сжали запись до трёх знаков. Тебе хватило их, чтобы вспомнить дорогу домой.',
      en:'We folded the recording into three signs. You remembered the way home.'
    }}};
}
export const encoderTrials=[network(),processors(),sequences()];
