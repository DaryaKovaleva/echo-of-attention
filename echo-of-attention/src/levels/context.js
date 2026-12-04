const matter='MATTER',memory='MEMORY';
const base={sectorId:'context',campaignTrial:true,visual:'CONTEXT',height:720,killY:790,
  availableHeads:[matter,memory],markers:[]};
const bank=(id,x,width,y=620)=>({id,x,y,width,height:720-y});
const cp=p=>({id:p.id+'-cp',platformId:p.id});
const gate=(id,x,condition)=>({id,x,y:364,width:20,height:256,condition});
const memoryCell=(id,x,y,extra={})=>({id,x:x-24,y:y-24,width:48,height:48,type:memory,
  persistent:true,keepRevealed:true,confirm:true,...extra});
const choice=(id,value,x)=>({id,value,x:x-32,y:508,width:64,height:60,type:matter});
const requiresAll=items=>({fragments:items.map(f=>f.id)});

function memories(){
  const widths=[1024,920,1120,1120,960,1152,880],heights=[620,578,540,582,620,576,620];
  let width=0;
  const platforms=widths.map((w,i)=>{const p=bank('folio-'+i,width,w,heights[i]);width+=w;return p;});
  const archiveX=platforms[3].x+560;
  const sites=[[0,292,54],[1,608,84],[2,352,0],[4,644,58],[5,824,82]];
  const fragments=sites.map(([n,offset,rise],i)=>{
    const floor=platforms[n],x=floor.x+offset;
    if(rise)platforms.push(bank('plinth-'+i,x-124,248,floor.y-rise));
    return memoryCell('memory-'+i,x,floor.y-rise-77,{symbol:['circle','triangle','square','diamond','star'][i]});
  });
  const condition=requiresAll(fragments);
  const links=fragments.map((f,i)=>({id:'return-'+i,x1:f.x+24,y1:f.y+24,x2:archiveX,y2:380,rail:311+i*9,condition:{fragments:[f.id]}}));
  return {...base,id:'context-01',name:'CONTEXT / LOST MEMORIES',archiveX,width,spawn:{x:archiveX-16,y:550},
    platforms,checkpoints:platforms.slice(0,7).map(cp),revisitableCheckpoints:true,
    objects:{fragments,links,gates:[gate('archive-seal',width-306,condition)]},
    exitPortal:{x:width-135,y:620,label:'02 / CONTEXT',condition}};
}

const T='triangle',C='circle',D='diamond',S='square';
const rules=[
  {apply:a=>[a[0],a[0]],examples:[[T],[C]],query:[D],options:[[D],[D,D],[D,S],[S,S]]},
  {apply:a=>[...a].reverse(),examples:[[T,C],[D,T]],query:[S,D],options:[[S,D],[S,S],[D,D],[D,S]]},
  {apply:a=>a.map(v=>({triangle:C,circle:T,square:D,diamond:S})[v]),
    examples:[[T,C,T],[D,S,S]],query:[S,D,S],options:[[D,S,D],[S,D,S],[D,D,S],[S,S,D]]}
];
function relations(){
  const room=2136,fragments=[],puzzles=[],links=[],gates=[],platforms=[];
  rules.forEach(({apply,examples,query,options},i)=>{
    const x=i*room,id='relation-'+i,hint=memoryCell('sample-'+i,x+784,532,{persistent:false,confirm:false});
    fragments.push(hint);
    const answer=apply(query),correct=options.flatMap((o,j)=>o.join()===answer.join()?[j]:[]);
    if(correct.length!==1||new Set(options.map(o=>o.join())).size!==4)throw Error('Ambiguous archive relation');
    const elements=options.map((_,j)=>choice(id+'-port-'+j,String(j),x+1254+j*184));
    const condition={discoveries:[hint.id],...(i?{puzzles:[puzzles[i-1].id]}:{})};
    puzzles.push({id,kind:'relation',solution:[String(correct[0])],elements,condition,
      clue:{x,hint:hint.id,examples:examples.map(input=>[input,apply(input)]),query,options}});
    const solved={puzzles:[id]};
    links.push({id:id+'-fiber',x1:elements[correct[0]].x+32,y1:539,x2:x+room-82,y2:380,rail:462,condition:solved});
    gates.push(gate(id+'-gate',x+room-30,solved));
    platforms.push(bank('entrance-'+i,x,160),bank('relation-deck-'+i,x+160,room-160));
  });
  const width=room*3+392;platforms.push(bank('transfer',room*3,392));
  return {...base,id:'context-02',name:'CONTEXT / RELATIONS',width,spawn:{x:64,y:588},
    platforms,checkpoints:platforms.filter(p=>p.id.startsWith('entrance')).map(cp),objects:{puzzles,links,fragments,gates},
    exitPortal:{x:width-146,y:620,label:'03 / ARCHIVE',condition:{puzzles:puzzles.map(p=>p.id)}}};
}

function message(){
  const symbols=[C,T,'star',D,S],order=['2','0','4','1','3'];
  const platforms=[],decks=[],nodes=[],fragments=[],links=[];
  let width=0;
  [1100,1040,2160,1100,1160,1050].forEach((w,i)=>{
    const p=bank('stack-'+i,width,w);decks.push(p);platforms.push(p);width+=w;
    if(i<5){
      platforms.push({id:'folio-bridge-'+i,x:width+50,y:612,width:120,height:20,
        attentionDependent:true,type:i%2?memory:matter});
      width+=220;
    }
  });
  const archiveX=decks[2].x+decks[2].width/2;
  const blocks=[0,1,3,4,5].map((d,i)=>{
    const x=decks[d].x+decks[d].width*(i%2?.63:.40),code=String(i);
    const node={id:'read-head-'+i,x:x-145,y:518,width:40,height:40,type:matter,confirm:true};
    const f=memoryCell('message-'+i,x+120,531,{symbol:symbols[i],requiresNode:node.id});
    nodes.push(node);fragments.push(f);
    links.push({id:'read-channel-'+i,x1:node.x+20,y1:538,x2:x+120,y2:531,rail:466,condition:{allNodes:[node.id]}});
    const index=order.indexOf(code);
    // Each recovered record gives its outgoing edge. The last carries the end mark.
    return {code,x,node:node.id,fragment:f.id,next:order[index+1]??null};
  });
  const id='lost-message',condition={puzzles:[id]};
  const puzzle={id,kind:'message',solution:order,condition:{discoveries:fragments.map(f=>f.id)},
    elements:symbols.map((_,i)=>choice('symbol-'+i,String(i),archiveX-352+176*i)),
    clue:{symbols,blocks,x:archiveX}};
  const coreX=archiveX+735;
  return {...base,id:'context-03',name:'CONTEXT / MESSAGE ARCHIVE',width,archiveX,
    spawn:{x:archiveX-16,y:588},platforms,checkpoints:decks.map(cp),revisitableCheckpoints:true,
    objects:{nodes,links,fragments,puzzles:[puzzle],
      gates:[{id:'manuscript-vault',x:coreX-64,y:458,width:128,height:103,condition}],
      processors:[{id:'archive-processor',x:coreX-34,y:476,width:68,height:68,type:matter,confirm:true,condition,activationDuration:2.2}]},
    restoration:{sector:'context',duration:4.5,fragment:{
      ru:'В архиве уцелели паузы. По ним я узнал твой голос.',
      en:'The archive kept the pauses. That was how I knew your voice.'
    }}};
}
export const contextTrials=[memories(),relations(),message()];
