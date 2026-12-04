import {SeededRandom} from './SeededRandom.js';
import {profiles} from './DifficultyManager.js';
import {LevelValidator} from './LevelValidator.js';

export const VERSION=1, LEVEL_ID='infinite-context';
const heads=['MATTER','MEMORY'], symbols=['circle','square','triangle','diamond'];
export const names={
  A:['Смена линз','Lens relay'], B:['Нейронная цепь','Neural circuit'],
  C:['Парные сигнатуры','Paired signatures'], D:['Геометрический цикл','Geometric cycle'],
  E:['Импульсный коридор','Pulse corridor'], F:['Связанные контуры','Coupled circuits']
};
const floor=(id,x,width,y=572)=>({id,x,y,width,height:720-y});
function base(seed,profile,template){
  return {id:LEVEL_ID,name:'INFINITE CONTEXT',visual:'INFINITE',height:720,killY:860,
    availableHeads:[...heads],spawn:{x:64,y:540},platforms:[],checkpoints:[],markers:[],
    objects:{nodes:[],links:[],gates:[],puzzles:[],fragments:[],shields:[],pulses:[]},
    generation:{seed,version:VERSION,profile,template,stations:[]}};
}
function checkpoint(level,bank){
  level.checkpoints.push({id:'cp-'+bank.id,platformId:bank.id});
}
function closeRoute(level,bank){
  level.width=bank.x+bank.width;
  level.exitPortal={x:level.width-90,y:bank.y-16,label:'∞',
    condition:{allNodes:level.objects.nodes.map(o=>o.id),puzzles:level.objects.puzzles.map(o=>o.id)}};
  return level;
}

export function buildCandidate(seed,profile,attempt=0){
  const r=new SeededRandom(seed+Math.imul(attempt,0x9e3779b1));
  const rank=profiles.indexOf(profile);
  const template=r.pick(Object.keys(names)),level=base(seed,profile,template);
  const {objects:o,generation:g}=level;
  let bank=floor('entry',0,r.int(250,350)),lens=r.int(0,1),crossings=0;
  level.platforms.push(bank);checkpoint(level,bank);
  function crossing(){
    const width=r.int(88,96)+(2-rank)*8;
    const gap=()=>r.int(45,52)+rank*5;
    const ghost={id:'span-'+level.platforms.length,x:bank.x+bank.width+gap(),
      y:bank.y+r.pick([-8,0,8]),width,height:16,attentionDependent:true,type:heads[lens]};
    lens=1-lens;
    bank=floor('landing-'+level.platforms.length,ghost.x+width+gap(),
      r.int(175,240)+(2-rank)*50,572+r.pick([-8,0,8]));
    level.platforms.push(ghost,bank);
    if(rank===0||crossings%2===0)checkpoint(level,bank);
    crossings++;
  }
  function station(kind){
    const id='s'+g.stations.length,x=bank.x+bank.width,y=bank.y;
    const count=r.int(2,3)+rank,step=r.int(116,142);
    const room=floor(id,x,kind==='C'?240+count*2*step:kind==='E'?700:350+count*step,y);
    level.platforms.push(room);
    const site={kind,bank:room.id,x:x+76,y,targets:[]};g.stations.push(site);
    const condition={};
    function node(cx,requires=[]){
      const n={id:id+'-n'+site.targets.length,x:cx-16,y:y-r.int(66,85),type:r.pick(heads),confirm:true,requires};
      o.nodes.push(n);site.targets.push(n.id);return n.id;
    }
    if(kind==='B'||kind==='A'){
      const total=kind==='A'?1:count;
      const fork=total>2&&rank>0&&(rank===2||r.int(0,1)===1);
      for(let i=0;i<total;i++){
        let parents=i?[site.targets[i-1]]:[];
        if(fork&&i===1)parents=[];
        if(fork&&i===2)parents=[...site.targets];
        if(i>2&&r.int(0,1))parents=[r.pick(site.targets)];
        const end=node(x+100+i*step,parents);
        for(const from of parents)o.links.push({id:from+'-'+end,from,to:end,requires:[from,end]});
      }
      condition.allNodes=[...site.targets];
    }else if(kind==='C'){
      const values=r.shuffle(symbols).slice(0,Math.min(4,Math.max(2,count-1)));
      const faces=r.shuffle([...values,...values]),puzzle=id+'-pairs';
      faces.forEach((symbol,i)=>{
        const f={id:id+'-cell'+i,x:x+82+i*step,y:y-78,type:r.pick(heads),symbol,puzzleId:puzzle,
          persistent:false,keepRevealed:true};
        o.fragments.push(f);site.targets.push(f.id);
      });
      o.puzzles.push({id:puzzle,kind:'pairs',fragmentIds:[...site.targets],solution:values});
      condition.puzzles=[puzzle];site.puzzle=puzzle;
    }else if(kind==='D'){
      const cycle=r.shuffle(symbols).slice(0,r.int(2,Math.min(4,2+rank)));
      if(rank===2 && r.int(0,1))cycle.splice(1,0,cycle[0]);
      const offset=r.int(0,cycle.length-1),missing=rank+1;
      site.prefix=Array.from({length:cycle.length*2+offset},(_,i)=>cycle[i%cycle.length]);
      site.missing=missing;
      const solution=Array.from({length:missing},(_,i)=>cycle[(site.prefix.length+i)%cycle.length]);
      const puzzle=id+'-cycle';
      const elements=r.shuffle(symbols).map((value,i)=>({id:id+'-key'+i,value,type:r.pick(heads),
        x:x+82+i*step,y:y-r.int(64,82)}));
      site.targets=elements.map(e=>e.id);site.puzzle=puzzle;
      o.puzzles.push({id:puzzle,kind:'message',reselectResets:true,solution,elements});condition.puzzles=[puzzle];
    }else{
      const lane=x+r.int(218,276),type=r.pick(heads);
      const shield={id:id+'-shield',type,x:lane-31,y:y-91,width:62,height:16};
      const breaker=node(lane+170);o.nodes.at(-1).type=type;
      o.shields.push(shield);
      o.pulses.push({id:id+'-pulse',path:[{x:lane,y:y-188},{x:lane,y:y-10}],
        period:r.int(32,46)/10,warningDuration:1.05,disabledBy:breaker});
      site.shield=shield.id;condition.allNodes=[breaker];
    }
    o.gates.push({id:id+'-gate',x:x+room.width-60,y:y-182,width:16,height:182,condition});
    bank=floor(id+'-safe',x+room.width,150+(2-rank)*36,y);
    level.platforms.push(bank);checkpoint(level,bank);
  }
  if(template==='A'){
    for(let i=0,n=2+rank;i<n;i++)crossing();
    station('A');
  }else{
    const kinds=template==='F'?r.shuffle(['B','C','D','E']).slice(0,rank===2?3:2):[template];
    for(const kind of kinds){
      if(template==='F'||rank>0&&r.int(0,1))crossing();
      station(kind);
    }
  }
  // Leave space around the exit on the final safe bank.
  bank.width+=Math.max(160,1280-bank.x-bank.width);
  return closeRoute(level,bank);
}

export function safeTemplate(seed,profile){
  const l=base(seed,profile,'B'),entry=floor('entry',0,580),bank=floor('safe',580,700);
  l.platforms.push(entry,bank);checkpoint(l,entry);checkpoint(l,bank);
  l.objects.nodes.push({id:'relay',x:330,y:500,type:'MATTER',confirm:true});
  l.generation.stations.push({kind:'B',bank:'entry',x:180,y:572,targets:['relay']});
  return closeRoute(l,bank);
}
export class LevelGenerator {
  constructor(){this.validator=new LevelValidator();}
  generate(seed,profile){
    if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!profiles.includes(profile))throw Error('Invalid generation parameters');
    for(let attempt=0;attempt<=4;attempt++){
      const fallback=attempt===4;
      const config=fallback?safeTemplate(seed,profile):buildCandidate(seed,profile,attempt);
      const report=this.validator.check(config);
      if(report.ok){
        Object.assign(config.generation,{validation:report,attempt:attempt+1,fallback});
        return config;
      }
      if(fallback)throw Error('Invalid safe route: '+report.reason);
    }
  }
}
