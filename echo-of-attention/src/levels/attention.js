const base={
  sectorId:'attention', campaignTrial:true, height:720, killY:790,
  availableHeads:['MATTER'],spawn:{x:96,y:588},markers:[],
  visual:{accent:'#00E5FF',secondary:'#F353A4',motif:'synapses'}
};
const bank=(id,x,width,y=620)=>({id,x,y,width,height:720-y});
const checkpoint=p=>({id:p.id+'-cp',platformId:p.id});
const relay=(id,cx,cy,extra={})=>({id,x:cx-16,y:cy-16,type:'MATTER',...extra});
const bridge=(id,x,y,width,link)=>({id,x,y,width,height:22,link});
const exit=(x,y,label,links)=>({x,y,label,condition:{allLinks:links.map(l=>l.id)}});

function chainReaction(){
  const platforms=[],nodes=[],links=[],bridges=[],checkpoints=[];
  // Two relay trunks. Each receiver sits on the near bank of its own missing span.
  const bays=[
    [410,248,620,76],[330,288,620,94],[360,264,620,68],
    [520,272,620,110],[350,252,600,74],[380,284,610,104]
  ];
  let x=0;
  bays.forEach(([width,gap,y,lift],i)=>{
    const id='att-chain-'+(i+1),link=id+'-channel',group=i<3?'chain-a':'chain-b';
    const p=bank(id+'-bank',x,width,y);
    platforms.push(p);checkpoints.push(checkpoint(p));
    const cx=x+width-(i%2?148:90),cy=y-lift;
    nodes.push(relay(id,cx,cy,{group,sequenceIndex:i%3,requires:i===3?[nodes[2].id]:[],connectedTo:[link]}));
    links.push({id:link,from:id,x2:x+width+gap-8,y2:y+10,requires:[id]});
    bridges.push(bridge(id+'-bridge',x+width,y,gap,link));
    x+=width+gap;
  });
  const end=bank('att-chain-exit',x,330,610);platforms.push(end);checkpoints.push(checkpoint(end));
  return {...base,id:'attention-01',name:'ATTENTION / CHAIN REACTION',width:x+330,
    platforms,checkpoints,objects:{nodes,links,bridges},exitPortal:exit(x+220,610,'02 / FOCUS',links)};
}

function concentration(){
  const platforms=[],nodes=[],links=[],bridges=[],checkpoints=[];
  // Each offset locates both the receiver and the physical Matter plate carrying it.
  const arrangements=[
    {origin:290,offsets:[[-34,-74],[34,-74]]},
    {origin:245,offsets:[[46,-78],[100,-36]]},
    {origin:320,offsets:[[-33,-74],[0,-111],[33,-74]]},
    {origin:385,raised:true,offsets:[[-100,-43],[-66,-83],[-44,-30]]}
  ];
  let x=0;
  arrangements.forEach(({origin,raised,offsets},i)=>{
    const id='att-focus-'+(i+1),platform=bank(id+'-bank',x,540);
    platforms.push(platform);checkpoints.push(checkpoint(platform));
    const surface=raised?568:620;
    if(raised)platforms.push({id:id+'-terrace',x:x+146,y:surface,width:306,height:18});
    const receivers=offsets.map(([dx,dy],j)=>{
      const cx=x+origin+dx,cy=surface-16+dy;
      platforms.push({id:id+'-plate-'+j,x:cx-21,y:cy-6,width:42,height:12,type:'MATTER',attentionDependent:true});
      const node=relay(id+'-'+j,cx,cy,{width:22,height:22,x:cx-11,y:cy-11,group:id,simultaneous:true});
      nodes.push(node);
      return node;
    });
    const channel=id+'-channel',last=receivers.at(-1);
    links.push({id:channel,from:last.id,x2:x+778,y2:630,requires:receivers.map(n=>n.id)});
    for(let j=1;j<receivers.length;j++)links.push({id:id+'-wire-'+j,from:receivers[j-1].id,to:receivers[j].id});
    bridges.push(bridge(id+'-bridge',x+540,620,248,channel));
    x+=788;
  });
  const end=bank('att-focus-exit',x,350);platforms.push(end);checkpoints.push(checkpoint(end));
  return {...base,id:'attention-02',name:'ATTENTION / FOCUS',width:x+350,
    platforms,checkpoints,objects:{nodes,links,bridges},exitPortal:exit(x+235,620,'03 / CASCADE',links)};
}

function cascade(){
  const platforms=[],checkpoints=[],nodes=[],shields=[],pulses=[],links=[];
  let x=0;
  for(let i=0;i<3;i++){
    const id='att-fault-'+(i+1),y=620-i*12;
    const start=bank(id+'-approach',x,280,y),lane=bank(id+'-lane',x+280,334,y);
    const rest=bank(id+'-rest',x+614,280,y);
    platforms.push(start,lane,rest);checkpoints.push(checkpoint(start),checkpoint(rest));
    const node=relay(id+'-relay',x+708,y-80,{requires:i?[nodes[i-1].id]:[]});
    nodes.push(node);
    const first=x+(i===1?584:322),last=x+(i===1?322:584),cy=y-32;
    shields.push({id:id+'-shield',x:x+350,y:cy-20,width:26,height:40,type:'MATTER'});
    pulses.push({id:id+'-pulse',path:[{x:first,y:cy},{x:last,y:cy}],width:22,height:56,
      period:[4.8,5.2,4.6][i],warningDuration:[1.5,1.7,1.4][i],disabledBy:node.id});
    links.push({id:id+'-channel',from:node.id,x2:first,y2:cy,requires:[node.id]});
    // A single materialized landing, then a broad safe checkpoint on the next bank.
    platforms.push({id:id+'-step',x:x+922,y:y-8,width:132,height:20,type:'MATTER',attentionDependent:true,requiresLink:id+'-channel'});
    x+=1120;
  }
  const end=bank('att-core-bank',x,496,584);platforms.push(end);checkpoints.push(checkpoint(end));
  const processors=[{id:'att-core',x:x+264,y:end.y-108,width:72,height:72,type:'MATTER',confirm:true,
    condition:{allLinks:links.map(l=>l.id)},activationDuration:1.9}];
  return {...base,id:'attention-03',name:'ATTENTION / CASCADE FAILURE',width:x+496,
    platforms,checkpoints,objects:{nodes,shields,pulses,links,processors},
    restoration:{sector:'attention',duration:4.2,fragment:{
      ru:'Среди тысячи сигналов я услышал один. В ответ зажглась целая сеть.',
      en:'Among a thousand signals, I heard one. The whole network lit up in reply.'
    }}};
}

export const attentionTrials=[chainReaction(),concentration(),cascade()];
