const names=[['input','INPUT — Input Data','INPUT — Входные данные',[]],['embedding','EMBEDDING','EMBEDDING — Представление данных',['input']],['attention','ATTENTION','ATTENTION — Внимание',['input']],['multi-head','MULTI-HEAD','Многоголовое внимание',['input']],['encoder','ENCODER','ENCODER — Кодирование данных',['embedding','attention','multi-head']],['context','CONTEXT','Контекст',['embedding','attention','multi-head']],['decoder','DECODER','DECODER — Декодирование данных',['encoder','context']],['output','OUTPUT','OUTPUT — Выходные данные',['decoder']]];
export class CampaignRegistry {
  constructor(){
    this.sectors=new Map();this.trials=new Map();this.nodeIds=new Set();this.puzzleIds=new Set();
    names.forEach(([id,en,ru,requires],i)=>{const trials=[1,2,3].map(n=>`${id}-${String(n).padStart(2,'0')}`);
      this.sectors.set(id,{id,fragmentId:id+'-fragment',order:i+1,name:{ru,en},phase:i<6?'Encoder Phase':'Decoder Phase',color:['#00E5FF','#00E5FF','#00E5FF','#A855F7','#00E5FF','#A855F7','#A855F7','#FFFFFF'][i],trials,requires,ready:false});
      trials.forEach((tid,j)=>{
        const inputNames=[['Первый контакт','First Contact'],['Прерванный сигнал','Interrupted Signal'],['Нестабильный поток','Unstable Stream']];
        const embeddingNames=[['Поиск сходства','Finding Similarity'],['Скрытое представление','Hidden Representation'],['Пространство векторов','Vector Space']];
        const attentionNames=[['Цепная реакция','Chain Reaction'],['Концентрация внимания','Concentration'],['Каскадный сбой','Cascade Failure']];
        const multiHeadNames=[['Пробуждение второй линзы','Awakening the Second Lens'],['Две реальности','Two Realities'],['Синхронизация','Synchronization']];
        const encoderNames=[['Нейронная цепь','Neural Circuit'],['Перегрузка процессора','Processor Overload'],['Кодирование последовательности','Sequence Encoding']];
        const contextNames=[['Потерянные воспоминания','Lost Memories'],['Восстановление контекста','Restoring Context'],['Архив потерянного сообщения','Archive of the Lost Message']];
        const decoderNames=[['Реконструкция данных','Data Reconstruction'],['Разлом реальности','Reality Rift'],['Двойной контур','Dual Circuit']];
        const outputNames=[['Последний маршрут','The Last Route'],['Глобальный контекст','Global Context'],['Последний токен','The Last Token']];
        const labels=id==='input'?inputNames:id==='embedding'?embeddingNames:id==='attention'?attentionNames:id==='multi-head'?multiHeadNames:id==='encoder'?encoderNames:id==='context'?contextNames:id==='decoder'?decoderNames:outputNames;
        this.trials.set(tid,{id:tid,sectorId:id,levelId:tid,ready:false,name:{
          ru:labels?labels[j][0]:`Испытание ${j+1}`,
          en:labels?labels[j][1]:`Trial ${j+1}`
        }});
      });
    });
    this.fragments=new Set([...this.sectors.values()].map(s=>s.fragmentId));
    this.locations=new Map([['central-neural-complex',{id:'central-neural-complex',ready:true}],['infinite-context',{id:'infinite-context',ready:true}]]);
  }
  attachTrial(id,config,levels){const trial=this.trials.get(id);if(!trial||config.id!==trial.levelId)throw Error('Unknown or mismatched trial');levels.register(config);trial.ready=true;trial.checkpoints=(config.checkpoints??[]).map(p=>p.id);const s=this.sectors.get(trial.sectorId);s.ready=s.trials.every(t=>this.trials.get(t).ready);}
}
export const registry=new CampaignRegistry();
export function newProgress(){return {version:2,location:'central-neural-complex',trialId:null,completedTrials:[],restoredSectors:[],checkpoint:null,nodes:[],puzzles:[],objectStates:{},memoryUnlocked:false,activeHead:'MATTER',fragments:[],finalSync:false};}
