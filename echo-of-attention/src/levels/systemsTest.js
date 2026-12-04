const floor=(id,x,width)=>({id,x,y:620,width,height:100});

export const systemsTest={
  id:'systems-test-area',name:'SYSTEMS TEST AREA',width:3900,height:720,killY:880,spawn:{x:90,y:588},
  availableHeads:['MATTER','MEMORY'],visual:'ATTENTION',campaignTrial:false,
  platforms:[
    floor('systems-start',0,900),
    floor('zone-nodes-rest',900,700),
    floor('zone-fragments-rest',1600,750),
    floor('zone-puzzle-checkpoint',2350,220),
    floor('zone-hazard-rest',2570,480),
    floor('zone-core-checkpoint',3050,850)
  ],
  checkpoints:[
    {id:'nodes-complete',platformId:'zone-nodes-rest'},
    {id:'fragments-complete',platformId:'zone-fragments-rest'},
    {id:'puzzle-complete',platformId:'zone-puzzle-checkpoint'},
    {id:'hazard-cleared',platformId:'zone-core-checkpoint'}
  ],
  markers:[
    {x:120,y:620,label:'01 / NODES → GATE'},
    {x:1000,y:620,label:'02 / MEMORY FRAGMENTS',checkpointId:'nodes-complete'},
    {x:1710,y:620,label:'03 / GEOMETRY SEQUENCE',checkpointId:'fragments-complete'},
    {x:2420,y:620,label:'04 / DATA PULSE + SHIELD',checkpointId:'puzzle-complete'},
    {x:3270,y:620,label:'05 / PROCESSOR',checkpointId:'hazard-cleared'}
  ],
  objects:{
    nodes:[
      {id:'sys-node-1',x:300,y:548,type:'MATTER',group:'gate-sequence',sequenceIndex:0,connectedTo:['sys-link-1']},
      {id:'sys-node-2',x:480,y:548,type:'MATTER',group:'gate-sequence',sequenceIndex:1,connectedTo:['sys-link-1','sys-link-2']},
      {id:'sys-node-3',x:660,y:548,type:'MATTER',group:'gate-sequence',sequenceIndex:2,connectedTo:['sys-link-2']}
    ],
    links:[
      {id:'sys-link-1',from:'sys-node-1',to:'sys-node-2',requires:['sys-node-1','sys-node-2']},
      {id:'sys-link-2',from:'sys-node-2',to:'sys-node-3',requires:['sys-node-2','sys-node-3']}
    ],
    gates:[
      {id:'sys-gate-1',x:870,y:450,width:24,height:170,condition:{allNodes:['sys-node-1','sys-node-2','sys-node-3'],allLinks:['sys-link-1','sys-link-2']}},
      {id:'sys-gate-2',x:2310,y:580,width:24,height:40,condition:{puzzles:['shape-sequence']}}
    ],
    fragments:[
      {id:'sys-fragment-1',fragmentId:'fragment-alpha',x:1190,y:550,type:'MEMORY',symbol:'diamond',structure:'01 ◇ 10',persistent:true},
      {id:'sys-fragment-2',fragmentId:'fragment-beta',x:1390,y:550,type:'MEMORY',symbol:'triangle',structure:'101 · 011',persistent:true}
    ],
    puzzles:[{
      id:'shape-sequence',kind:'sequence',solution:['circle','square','triangle'],clue:{x:1800,y:492,spacing:46},
      elements:[
        {id:'shape-circle',x:1770,y:548,type:'MATTER',value:'circle',symbol:'circle'},
        {id:'shape-square',x:1900,y:548,type:'MATTER',value:'square',symbol:'square'},
        {id:'shape-triangle',x:2030,y:548,type:'MATTER',value:'triangle',symbol:'triangle'},
        {id:'shape-diamond',x:2160,y:548,type:'MATTER',value:'diamond',symbol:'diamond'}
      ]
    }],
    shields:[{id:'sys-shield',x:2786,y:560,width:28,height:60,type:'MATTER'}],
    pulses:[
      {id:'sys-pulse',path:[{x:3090,y:560},{x:2735,y:560}],width:24,height:120,period:6,warningDuration:1.6,safeSpawnRadius:120}
    ],
    processors:[
      {id:'sys-processor',x:3500,y:540,width:64,height:64,type:'MATTER',confirm:true,activationDuration:2.4,
        condition:{allNodes:['sys-node-1','sys-node-2','sys-node-3'],allLinks:['sys-link-1','sys-link-2'],puzzles:['shape-sequence'],fragments:['sys-fragment-1','sys-fragment-2']}}
    ]
  }
};
