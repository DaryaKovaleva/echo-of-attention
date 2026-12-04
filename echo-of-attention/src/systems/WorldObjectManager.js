import {Platform} from '../entities/Platform.js';
import {AttentionNode} from '../entities/AttentionNode.js';
import {HiddenFragment} from '../entities/HiddenFragment.js';
import {EnergyGate} from '../entities/EnergyGate.js';
import {DataPulse} from '../entities/DataPulse.js';
import {AttentionShield} from '../entities/AttentionShield.js';
import {ProcessorCore} from '../entities/ProcessorCore.js';
import {NeuralLink} from '../entities/NeuralLink.js';
import {AttentionSwitch} from '../entities/AttentionSwitch.js';
import {PuzzleElement} from '../entities/PuzzleElement.js';
import {PuzzleController,CollectionPuzzle} from './PuzzleController.js';
import {RoutePuzzle,LoadPuzzle} from './EncoderPuzzles.js';
import {MessagePuzzle} from './MessagePuzzle.js';
import {intersects} from './DynamicCollision.js';

const allUnique=items=>{
  const ids=items.map(item=>item.id);
  if(ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)throw new Error('World object IDs must be unique');
};

export class WorldObjectManager {
  constructor(config={},level={}){
    const nodes=(config.nodes??[]).map(c=>new AttentionNode(c));
    const fragments=(config.fragments??[]).map(c=>new HiddenFragment(c));
    const shields=(config.shields??[]).map(c=>new AttentionShield(c));
    const processors=(config.processors??[]).map(c=>new ProcessorCore(c));
    const switches=(config.switches??[]).map(c=>new AttentionSwitch(c));
    const puzzleTypes={set:CollectionPuzzle,pairs:CollectionPuzzle,route:RoutePuzzle,load:LoadPuzzle,message:MessagePuzzle};
    this.puzzles=(config.puzzles??[]).map(c=>new (puzzleTypes[c.kind]??PuzzleController)(c));
    const puzzleById=new Map(this.puzzles.map(p=>[p.id,p]));
    const elements=(config.puzzles??[]).flatMap(p=>(p.elements??[]).map(c=>new PuzzleElement({...c,puzzleId:p.id})));
    const gates=(config.gates??[]).map(c=>new EnergyGate(c));
    const links=(config.links??[]).map(c=>new NeuralLink(c));
    const pulses=(config.pulses??[]).map(c=>new DataPulse(c));
    // Mechanical bridges are solids supplied by the world, outside the attention target list.
    this.bridges=(config.bridges??[]).map(c=>{
      const platform=new Platform(c);
      platform.link=c.link;platform.isSolid=false;return platform;
    });
    this.syncGroups=new Map();
    for(const node of nodes.filter(n=>n.simultaneous)){
      if(!this.syncGroups.has(node.group))this.syncGroups.set(node.group,[]);
      this.syncGroups.get(node.group).push(node);
    }
    allUnique([...this.bridges,...nodes,...fragments,...shields,...processors,...switches,...elements,...gates,...links,...pulses,...this.puzzles]);
    this.choices=new Map([...elements,...fragments.filter(f=>f.puzzleId)].map(e=>[e.id,e]));
    for(const choice of this.choices.values())if(!puzzleById.has(choice.puzzleId))throw Error(`Unknown puzzle: ${choice.puzzleId}`);
    for(const puzzle of this.puzzles){
      if(puzzle.kind==='pairs'){
        const symbols=puzzle.ids.map(id=>this.choices.get(id)?.symbol);
        if(symbols.length!==puzzle.solution.length*2||puzzle.solution.some(s=>symbols.filter(v=>v===s).length!==2))throw Error('Invalid symbol pairs: '+puzzle.id);
        continue;
      }
      const choices=elements.filter(element=>element.puzzleId===puzzle.id).map(element=>element.value);
      if(puzzle instanceof RoutePuzzle){
        if(!choices.includes(puzzle.start)||!choices.includes(puzzle.end)||puzzle.edges.some(e=>!choices.includes(e.from)||!choices.includes(e.to)||e.trace&&!fragments.some(f=>f.id===e.trace)))throw Error('Invalid route: '+puzzle.id);
        continue;
      }
      if(puzzle instanceof LoadPuzzle){
        if(choices.join(',')!=='0,1,2')throw Error('Invalid CPU bank: '+puzzle.id);
        continue;
      }
      if(!choices.length||puzzle.solution.some(value=>!choices.includes(value)))throw new Error(`Puzzle has no world choice for each solution value: ${puzzle.id}`);
    }
    this.nodes=nodes;this.fragments=fragments;this.shields=shields;this.processors=processors;
    this.switches=switches;this.elements=elements;this.gates=gates;this.links=links;this.pulses=pulses;
    this.targets=[...nodes,...fragments,...shields,...processors,...switches,...elements];
    this.puzzleById=puzzleById;this.elementById=new Map(elements.map(e=>[e.id,e]));
    this.nodeById=new Map(nodes.map(x=>[x.id,x]));this.linkById=new Map(links.map(x=>[x.id,x]));
    this.switchById=new Map(switches.map(x=>[x.id,x]));this.fragmentById=new Map(fragments.map(x=>[x.id,x]));
    this.processorById=new Map(processors.map(x=>[x.id,x]));
    this.byId=new Map([...this.targets,...gates,...links,...pulses].map(o=>[o.id,o]));
    this.events=[];this.dirty=false;this.level=level;this.elapsed=0;
    this.controlledPlatforms=(level.platforms??[]).filter(p=>p.requiresPuzzle);
    for(const p of this.controlledPlatforms)if(!puzzleById.has(p.requiresPuzzle))throw Error('Unknown platform puzzle: '+p.requiresPuzzle);
    this.linkedPlatforms=(level.platforms??[]).filter(p=>p.requiresLink);
    for(const p of this.linkedPlatforms)if(!this.linkById.has(p.requiresLink))throw Error('Unknown platform channel: '+p.requiresLink);
    this.switchedPulses=pulses.filter(p=>p.disabledBy);
    for(const p of this.switchedPulses)if(!this.nodeById.has(p.disabledBy))throw Error('Unknown pulse control: '+p.disabledBy);
    this.linkedPulses=pulses.filter(p=>p.disabledByLink);
    for(const p of this.linkedPulses)if(!this.linkById.has(p.disabledByLink))throw Error('Unknown pulse channel: '+p.disabledByLink);
    for(const b of this.bridges)if(!this.linkById.has(b.link))throw Error('Unknown bridge channel: '+b.link);
    this.validateReferences();
    this.validatePulseSpawns();
  }
  validateReferences(){
    for(const node of this.nodes){
      if(node.requires.some(id=>!this.nodeById.has(id)))throw new Error(`AttentionNode has an unknown prerequisite: ${node.id}`);
      if(node.connectedTo.some(id=>!this.linkById.has(id)))throw new Error(`AttentionNode has an unknown link: ${node.id}`);
    }
    for(const link of this.links){
      const refs=[...link.requires,...(link.from?[link.from]:[]),...(link.to?[link.to]:[])];
      if(refs.some(id=>!this.nodeById.has(id)))throw new Error(`NeuralLink references an unknown node: ${link.id}`);
    }
    for(const f of this.fragments)if(f.requiresNode&&!this.nodeById.has(f.requiresNode))throw Error('Missing archive read head: '+f.id);
    const maps={discoveries:this.fragmentById,matches:this.choices,allNodes:this.nodeById,allLinks:this.linkById,puzzles:this.puzzleById,switches:this.switchById,fragments:this.fragmentById,processors:this.processorById};
    for(const link of this.links)for(const [key,ids] of Object.entries(link.condition??{})){
      const map=maps[key];if(!map||!Array.isArray(ids)||ids.some(id=>!map.has(id)))throw new Error(`Invalid ${key} condition on ${link.id}`);
    }
    for(const object of [...this.gates,...this.processors,...this.puzzles]){
      for(const [key,ids] of Object.entries(object.condition??{})){
        const map=maps[key];if(!map||!Array.isArray(ids)||ids.some(id=>!map.has(id)))throw new Error(`Invalid ${key} condition on ${object.id}`);
      }
    }
  }
  get blockers(){return [...this.gates.map(g=>g.blocker),...this.bridges].filter(p=>p.isSolid);}
  validatePulseSpawns(){
    const checkpoints=this.level.checkpoints??[];
    for(const pulse of this.pulses){
      const first=pulse.path[0],radius=pulse.safeSpawnRadius??120;
      for(const point of checkpoints){
        const platform=(this.level.platforms??[]).find(p=>p.id===point.platformId);
        if(!platform)continue;
        const sx=platform.x+(platform.width-32)/2+16,sy=platform.y-16;
        for(let i=0;i<pulse.path.length;i++){
          const a=pulse.path[i],b=pulse.path[Math.min(i+1,pulse.path.length-1)],dx=b.x-a.x,dy=b.y-a.y;
          const t=Math.max(0,Math.min(1,((sx-a.x)*dx+(sy-a.y)*dy)/(dx*dx+dy*dy||1)));
          if(Math.hypot(sx-(a.x+t*dx),sy-(a.y+t*dy))<radius)throw new Error(`DataPulse path is too close to checkpoint ${point.id}`);
        }
      }
    }
  }
  conditionMet(condition={}){
    const has=(ids,map,property)=>ids===undefined||ids.every(id=>map.get(id)?.[property]);
    return has(condition.discoveries,this.fragmentById,'discovered')&&has(condition.matches,this.choices,'matched')&&has(condition.allNodes,this.nodeById,'activated')&&has(condition.allLinks,this.linkById,'restored')
      &&has(condition.puzzles,this.puzzleById,'solved')&&has(condition.switches,this.switchById,'active')
      &&has(condition.fragments,this.fragmentById,'collected')&&has(condition.processors,this.processorById,'recovered');
  }
  updateMechanisms(){
    for(const bridge of this.bridges)bridge.isSolid=this.linkById.get(bridge.link).restored;
    for(const p of this.linkedPlatforms){
      p.enabled=this.linkById.get(p.requiresLink).restored;
      if(!p.enabled)p.isSolid=false;
    }
    for(const pulse of this.switchedPulses){
      pulse.disabled=this.nodeById.get(pulse.disabledBy).activated;
      if(pulse.disabled)pulse.active=false;
    }
    for(const pulse of this.linkedPulses){
      pulse.disabled=this.linkById.get(pulse.disabledByLink).restored;
      if(pulse.disabled)pulse.active=false;
    }
  }
  nodeReady(node){
    if(node.simultaneous&&!this.syncGroups.get(node.group).every(n=>n.focused))return false;
    if(!node.requires.every(id=>this.nodeById.get(id)?.activated))return false;
    if(node.group&&Number.isInteger(node.sequenceIndex)){
      return this.nodes.filter(n=>n.group===node.group&&n.sequenceIndex<node.sequenceIndex).every(n=>n.activated);
    }
    return true;
  }
  emit(type,id,extra={}){this.events.push({type,id,...extra});}
  changed(){this.dirty=true;}
  activateNode(node){
    if(!node.activate())return;
    this.changed();this.emit('node:activated',node.id);
    for(const link of this.links)if(node.connectedTo.includes(link.id))link.pulse=1;
  }
  confirmTarget(){
    const candidates=[];
    for(const node of this.nodes)if(node.confirm&&!node.activated&&node.focused&&this.nodeReady(node))candidates.push(node);
    for(const fragment of this.fragments)if(this.fragmentPowered(fragment)&&fragment.confirm&&fragment.persistent&&!fragment.collected&&fragment.focused)candidates.push(fragment);
    for(const processor of this.processors)if(processor.confirm&&!processor.activated&&processor.focused&&this.conditionMet(processor.condition))candidates.push(processor);
    for(const sw of this.switches)if(sw.confirm&&sw.focused)candidates.push(sw);
    for(const choice of this.choices.values()){
      const puzzle=this.puzzleById.get(choice.puzzleId);
      if(puzzle instanceof MessagePuzzle&&!puzzle.reselectResets&&puzzle.hasSelected(choice.value))continue;
      if(puzzle.confirm&&!puzzle.solved&&choice.focused&&this.conditionMet(puzzle.condition))candidates.push(choice);
    }
    candidates.sort((a,b)=>b.effectiveWeight-a.effectiveWeight||a.distance-b.distance);
    return candidates[0];
  }
  handleConfirm(input){
    if(!input?.pressed?.has('KeyF'))return;
    const target=this.confirmTarget();if(!target)return;
    input.pressed.delete('KeyF');
    if(target.puzzleId)this.selectElement(target);
    else if(target instanceof AttentionNode)this.activateNode(target);
    else if(target instanceof HiddenFragment)this.collectFragment(target);
    else if(target instanceof ProcessorCore)this.activateProcessor(target);
    else if(target instanceof AttentionSwitch){target.toggle();this.changed();this.emit('switch:toggled',target.id,{active:target.active});}
  }
  fragmentPowered(f){return !f.requiresNode||this.nodeById.get(f.requiresNode).activated;}
  collectFragment(fragment){
    fragment.reveal();
    if(fragment.persistent&&fragment.collect()){this.changed();this.emit('fragment:collected',fragment.id,{fragmentId:fragment.fragmentId});}
  }
  selectElement(element){
    const puzzle=this.puzzleById.get(element.puzzleId);
    if(!puzzle||puzzle.solved)return;
    if(puzzle instanceof CollectionPuzzle){
      const result=puzzle.choose(element,this.choices);
      if(!result.accepted&&!result.reset)return;
      this.syncChoices(puzzle);
      if(result.reset)element.errorUntil=this.elapsed+.5;
      this.changed();
      this.emit(result.solved?'puzzle:solved':result.reset?'puzzle:reset':'puzzle:step',puzzle.id);
      return;
    }
    const result=puzzle.select(element.value,this.fragmentById);
    if(puzzle.saveSteps){
      if(result.error)element.errorUntil=this.elapsed+.5;
      if(result.from!==undefined)puzzle.transfer={from:result.from,to:result.to,time:this.elapsed};
      if(result.accepted||result.reset){
        this.changed();
        this.emit(result.solved?'puzzle:solved':result.reset?'puzzle:reset':'puzzle:step',puzzle.id,{elementId:element.id});
      }
      return;
    }
    this.elements.filter(e=>e.puzzleId===puzzle.id).forEach(e=>e.selected=false);
    element.selected=true;
    if(['pattern','vector','relation'].includes(puzzle.kind)&&result.reset){element.selected=false;element.errorUntil=this.elapsed+.5;}
    if(result.solved){this.changed();this.emit('puzzle:solved',puzzle.id);}
    else if(result.reset)this.emit('puzzle:reset',puzzle.id);
    else this.emit('puzzle:step',puzzle.id,{progress:puzzle.progress});
  }
  syncChoices(puzzle){
    for(const id of puzzle.ids){
      const choice=this.choices.get(id);
      choice.matched=puzzle.matched.has(id);
      choice.selected=puzzle.pending===id;
    }
  }
  updatePlatforms(){
    for(const platform of this.controlledPlatforms){
      platform.enabled=this.puzzleById.get(platform.requiresPuzzle).solved;
      if(!platform.enabled)platform.isSolid=false;
    }
  }
  activateProcessor(core){
    if(core.activate()){this.changed();this.emit('processor:activated',core.id);}
  }
  update(dt,player,input){
    this.elapsed+=dt;
    for(const pulse of this.pulses)pulse.update(dt);
    for(const node of this.nodes)node.update(dt);
    for(const shield of this.shields)shield.update(dt);
    for(const fragment of this.fragments){
      const known=fragment.discovered;
      if(this.fragmentPowered(fragment))fragment.update(dt);
      if(fragment.discovered!==known)this.changed();
    }
    this.handleConfirm(input);
    this.updatePlatforms();
    for(const node of this.nodes)if(!node.confirm&&node.focused&&this.nodeReady(node))this.activateNode(node);
    for(const fragment of this.fragments)if(this.fragmentPowered(fragment)&&!fragment.confirm&&fragment.persistent&&fragment.focused)this.collectFragment(fragment);
    for(const link of this.links){
      const requirements=link.requires.length?link.requires:[...(link.from?[link.from]:[]),...(link.to?[link.to]:[])];
      const ready=link.condition?this.conditionMet(link.condition):requirements.length>0&&requirements.every(id=>this.nodeById.get(id)?.activated);
      const was=link.restored;
      if(link.resettable&&!ready)link.restored=false;
      link.update(dt,ready);
      if(!was&&link.restored){this.changed();this.emit('link:restored',link.id);}
    }
    this.updateMechanisms();
    for(const gate of this.gates)gate.update(dt,this.conditionMet(gate.condition));
    for(const core of this.processors){
      if(!core.activated&&this.conditionMet(core.condition)&&(core.focused||core.id===this.level.memoryProcessor)&&!core.confirm)this.activateProcessor(core);
      const completed=core.update(dt,this.conditionMet(core.condition));
      if(completed&&!core._eventSent){core._eventSent=true;this.changed();this.emit('processor:complete',core.id,{campaignTrial:Boolean(this.level.campaignTrial)});}
    }
  }
  resolveHazards(player){
    for(const pulse of this.pulses){
      if(!pulse.active)continue;
      const box={x:pulse.x-pulse.width/2,y:pulse.y-pulse.height/2,width:pulse.width,height:pulse.height};
      if(this.shields.some(shield=>shield.active&&intersects(box,shield))){pulse.block();this.emit('pulse:blocked',pulse.id);continue;}
      if(intersects(player,box)){this.emit('player:hit',pulse.id);return true;}
    }
    return false;
  }
  serialize(){
    const state={};
    for(const object of [...this.nodes,...this.fragments,...this.gates,...this.links,...this.switches,...this.processors]){
      const value=object.serialize?.()??{};
      if(Object.keys(value).length)state[object.id]=value;
    }
    for(const puzzle of this.puzzles)if(puzzle.solved||puzzle.saveSteps||puzzle instanceof CollectionPuzzle)state[puzzle.id]=puzzle.serialize();
    return state;
  }
  restore(state={}){
    if(!state||typeof state!=='object')return;
    for(const [id,value] of Object.entries(state))this.byId.get(id)?.restore?.(value);
    for(const puzzle of this.puzzles){
      puzzle.restore(state[puzzle.id]??{});
      if(puzzle instanceof CollectionPuzzle)this.syncChoices(puzzle);
    }
    this.updatePlatforms();
    this.updateMechanisms();
    for(const gate of this.gates)gate.blocker.isSolid=!gate.open;
  }
  consumeDirty(){const value=this.dirty;this.dirty=false;return value;}
  drainEvents(){const events=this.events;this.events=[];return events;}
}
