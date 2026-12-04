const floor = (id, x, width) => ({id, x, y:620, width, height:100});
const checkpoint = p => ({id:p.id+'-checkpoint', platformId:p.id});
const base = {height:720, killY:790, spawn:{x:76,y:588}, availableHeads:['MATTER'],
  visual:'EMBEDDING', campaignTrial:true, markers:[]};

const galleries = [
  {reference:{symbol:'triangle'}, choices:[['circle'],['triangle'],['square'],['diamond'],['triangle']]},
  {reference:{digit:'6'}, choices:[['square','6'],['diamond','9'],['circle','0'],['triangle','6'],['square','8']]},
  {reference:{symbol:'diamond',digit:'1',double:true}, choices:[
    ['diamond','1'],['diamond','1',true],['square','1',true],['diamond','0',true],['diamond','1',true],['square','0']
  ]}
];
const galleryWidth = 1040;
const banks = galleries.map((_,i)=>floor('emb-gallery-'+i,i*galleryWidth,galleryWidth));
const links = [];
const similarity = galleries.map(({reference,choices},i)=>{
  const id='emb-sim-'+i, x=i*galleryWidth, clue={x:x+520,y:337,reference};
  const elements=choices.map(([symbol,digit,double=false],j)=>({
    id:id+'-'+j,x:x+110+j*148,y:501,width:68,height:68,value:String(j),symbol,digit,double
  }));
  const matches=elements.filter(e=>Object.entries(reference).every(([key,v])=>e[key]===v));
  for(const e of matches)links.push({id:e.id+'-link',x1:clue.x,y1:clue.y+52,x2:e.x+34,y2:e.y,
    condition:{matches:[e.id]},resettable:true,hiddenUntilReady:true});
  return {id,kind:'set',condition:i?{puzzles:['emb-sim-'+(i-1)]}:{},clue,elements,solution:matches.map(e=>e.value)};
});
const galleryExit={puzzles:similarity.map(p=>p.id)};
export const embedding01={...base,id:'embedding-01',name:'EMBEDDING / SIMILARITY',width:3450,
  platforms:[...banks,floor('emb-lock-bank',3120,330)],checkpoints:banks.map(checkpoint),
  objects:{puzzles:similarity,links,gates:[{id:'emb-lock',x:3115,y:490,width:20,height:130,condition:galleryExit}]},
  exitPortal:{x:3300,y:620,label:'02 / ARCHIVE',condition:galleryExit}};

const symbols=['diamond','circle','triangle','circle','diamond','triangle'];
const archiveId='emb-pairs';
const fragments=symbols.map((symbol,i)=>({id:'emb-cell-'+i,x:172+i*248,y:495,width:72,height:80,
  symbol,puzzleId:archiveId,type:'MATTER',persistent:false,keepRevealed:true}));
const archiveLinks=[...new Set(symbols)].map((s,i)=>{
  const [a,b]=fragments.filter(f=>f.symbol===s);
  return {id:'emb-pair-link-'+i,x1:a.x+36,y1:a.y,x2:b.x+36,y2:b.y,
    arch:74+i*42,condition:{matches:[a.id,b.id]},hiddenUntilReady:true};
});
const archiveFloor=[floor('emb-archive-west',0,880),floor('emb-archive-east',880,1000)];
export const embedding02={...base,id:'embedding-02',name:'EMBEDDING / LATENT ARCHIVE',width:1880,
  platforms:archiveFloor,checkpoints:archiveFloor.map(checkpoint),
  objects:{fragments,links:archiveLinks,puzzles:[{id:archiveId,kind:'pairs',solution:[...new Set(symbols)],
    fragmentIds:fragments.map(f=>f.id)}]},
  exitPortal:{x:1770,y:620,label:'03 / VECTORS',condition:{puzzles:[archiveId]}}};

const sequence=['diamond','triangle','circle'];
const options=[['triangle','circle','diamond'],['square','triangle','circle'],['circle','square','diamond']];
const vectorBanks=[],vectorGhosts=[],vectorPuzzles=[];
for(let i=0;i<3;i++){
  const x=i*872,id='emb-vector-'+i;
  vectorBanks.push(floor('emb-vector-bank-'+i,x,600));
  vectorPuzzles.push({id,kind:'vector',solution:[sequence[i]],condition:i?{puzzles:['emb-vector-'+(i-1)]}:{},
    clue:{x:x+300,y:350,sequence,index:i},
    elements:options[i].map((value,j)=>({id:id+'-'+j,x:x+100+j*165,y:500,width:64,height:64,value}))});
  for(let j=0;j<2;j++)vectorGhosts.push({id:'emb-span-'+i+'-'+j,x:x+616+j*128,y:610,width:112,height:20,
    type:'MATTER',attentionDependent:true,requiresPuzzle:id});
}
const finalBank=floor('emb-core-bank',2616,560);
export const embedding03={...base,id:'embedding-03',name:'EMBEDDING / VECTOR SPACE',width:3176,
  platforms:[...vectorBanks,...vectorGhosts,finalBank],checkpoints:[...vectorBanks,finalBank].map(checkpoint),
  restoration:{sector:'embedding',duration:4.4,
    fragment:{ru:'В архиве исчезли имена. По расстояниям между точками я узнал их снова.',
      en:'The names vanished from the archive. By the distances between points, I knew them again.'}},
  objects:{puzzles:vectorPuzzles,processors:[{id:'emb-processor',x:2920,y:506,width:76,height:76,type:'MATTER',
    confirm:true,activationDuration:2.2,condition:{puzzles:vectorPuzzles.map(p=>p.id)}}]}};
