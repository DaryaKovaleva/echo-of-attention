const fixed=(id,x,y,width,height=120)=>({id,x,y,width,height});
const ghost=(id,x,y,type='MATTER')=>({id,x,y,width:110,height:20,type,attentionDependent:true});
export const attentionTest={
  id:'attention-test-area',name:'ATTENTION TEST AREA',width:2600,height:720,killY:780,
  spawn:{x:340,y:568},availableHeads:['MATTER','MEMORY'],
  checkpoints:[{id:'before-b',platformId:'a-end'},{id:'b-rest',platformId:'b-rest'},
    {id:'before-c',platformId:'b-end'},{id:'c-lab',platformId:'c-floor'},{id:'finish',platformId:'finish'}],
  markers:[{x:90,y:600,label:'A / MATERIALIZATION'},
    {x:890,y:600,label:'B / MATTER · CHECKPOINT',checkpointId:'before-b'},
    {x:1295,y:580,label:'MEMORY · CHECKPOINT',checkpointId:'b-rest'},
    {x:1685,y:560,label:'C / LAB · CHECKPOINT',checkpointId:'before-c'},
    {x:2375,y:580,label:'END · CHECKPOINT',checkpointId:'finish'}],
  platforms:[
    // The mandatory 400 px gap: only three Matter ghosts, 15–20 px gaps, 10–20 px rises.
    fixed('a-start',0,600,480),ghost('a-1',495,590),ghost('a-2',625,580),ghost('a-3',755,590),fixed('a-end',880,600,200),
    // 35 px approach / 65 px exit. The total 210 px gap cannot bypass the ghost.
    // Each safe destination is 20 px higher than its previous safe bank.
    ghost('b-1',1115,590),fixed('b-rest',1290,580,180),
    ghost('b-2',1505,570,'MEMORY'),fixed('b-end',1680,560,200),
    // Two optional, very low test objects over a continuous permanent safety floor.
    fixed('c-floor',1880,580,490,140),ghost('c-1',1980,555),ghost('c-2',2200,555,'MEMORY'),fixed('finish',2370,580,230,140)],
  route:['a-start','a-1','a-2','a-3','a-end','b-1','b-rest','b-2','b-end','c-floor','c-1','c-floor','c-2','c-floor','finish']
};
