const fixed=(id,x,y,width,height=120)=>({id,x,y,width,height});
const ghost=(id,x,y)=>({id,x,y,width:110,height:20,type:'MATTER',attentionDependent:true});

export const input01={
  id:'input-01',name:'INPUT / FIRST CONTACT',width:1320,height:720,killY:780,
  spawn:{x:340,y:568},availableHeads:['MATTER'],visual:'INPUT',campaignTrial:true,
  checkpoints:[{id:'input01-far-bank',platformId:'a-end'}],
  markers:[{x:120,y:600,label:'01 / FIRST CONTACT'},{x:1030,y:600,label:'EXIT / F'}],
  platforms:[
    // Reuses ATTENTION TEST AREA 02.2's already balanced first crossing verbatim.
    fixed('a-start',0,600,480),ghost('a-1',495,590),ghost('a-2',625,580),ghost('a-3',755,590),
    fixed('a-end',880,600,440)
  ],
  exitPortal:{x:1190,y:600,label:'02 / SIGNAL'}
};

export const input02={
  id:'input-02',name:'INPUT / INTERRUPTED SIGNAL',width:1900,height:720,killY:820,
  spawn:{x:100,y:588},availableHeads:['MATTER'],visual:'INPUT',campaignTrial:true,
  checkpoints:[
    {id:'input02-middle',platformId:'signal-middle'},
    {id:'input02-gate-bank',platformId:'signal-gate-bank'}
  ],
  markers:[
    {x:100,y:620,label:'02 / INTERRUPTED SIGNAL'},
    {x:1310,y:620,label:'RESTORE 3 NODES → OPEN GATE'},
    {x:1660,y:620,label:'EXIT / F'}
  ],
  platforms:[
    fixed('signal-start',0,620,430,100),
    fixed('signal-middle',430,620,430,100),
    fixed('signal-gate-bank',860,620,400,100),
    fixed('signal-exit-bank',1260,620,640,100)
  ],
  objects:{
    nodes:[
      {id:'input02-node-1',x:220,y:548,type:'MATTER',group:'signal-sequence',sequenceIndex:0,connectedTo:['input02-link-1']},
      {id:'input02-node-2',x:590,y:548,type:'MATTER',group:'signal-sequence',sequenceIndex:1,connectedTo:['input02-link-1','input02-link-2']},
      {id:'input02-node-3',x:970,y:548,type:'MATTER',group:'signal-sequence',sequenceIndex:2,connectedTo:['input02-link-2']}
    ],
    links:[
      {id:'input02-link-1',from:'input02-node-1',to:'input02-node-2',requires:['input02-node-1','input02-node-2']},
      {id:'input02-link-2',from:'input02-node-2',to:'input02-node-3',requires:['input02-node-2','input02-node-3']}
    ],
    gates:[
      {id:'input02-gate',x:1260,y:450,width:24,height:170,
        condition:{allNodes:['input02-node-1','input02-node-2','input02-node-3'],allLinks:['input02-link-1','input02-link-2']}}
    ]
  },
  exitPortal:{x:1690,y:620,label:'03 / DATA'}
};

export const input03={
  id:'input-03',name:'INPUT / UNSTABLE STREAM',width:2920,height:720,killY:820,
  spawn:{x:110,y:588},availableHeads:['MATTER'],visual:'INPUT',campaignTrial:true,
  checkpoints:[
    {id:'input03-entry',platformId:'approach-one'},
    {id:'input03-second-stream',platformId:'approach-two'},
    {id:'input03-third-stream',platformId:'approach-three'},
    {id:'input03-processor',platformId:'processor-bank'}
  ],
  markers:[
    {x:120,y:620,label:'03 / UNSTABLE STREAM'},
    {x:530,y:620,label:'01 / WARNING → SHIELD'},
    {x:1000,y:620,label:'02 / WARNING → SHIELD',checkpointId:'input03-second-stream'},
    {x:1830,y:620,label:'03 / WARNING → SHIELD',checkpointId:'input03-third-stream'},
    {x:2610,y:620,label:'INPUT PROCESSOR',checkpointId:'input03-processor'}
  ],
  platforms:[
    fixed('approach-one',0,620,500,100),
    fixed('stream-one',500,620,450,100),
    fixed('approach-two',950,620,280,100),
    fixed('stream-two',1230,620,560,100),
    fixed('approach-three',1790,620,200,100),
    fixed('stream-three',1990,620,520,100),
    fixed('processor-bank',2510,620,410,100)
  ],
  objects:{
    nodes:[
      {id:'input03-node-1',x:260,y:548,type:'MATTER',connectedTo:['input03-link-1']},
      {id:'input03-node-2',x:1050,y:548,type:'MATTER',connectedTo:['input03-link-1','input03-link-2']},
      {id:'input03-node-3',x:1810,y:548,type:'MATTER',connectedTo:['input03-link-2','input03-link-3']},
      {id:'input03-node-4',x:2630,y:548,type:'MATTER',connectedTo:['input03-link-3']}
    ],
    links:[
      {id:'input03-link-1',from:'input03-node-1',to:'input03-node-2',requires:['input03-node-1','input03-node-2']},
      {id:'input03-link-2',from:'input03-node-2',to:'input03-node-3',requires:['input03-node-2','input03-node-3']},
      {id:'input03-link-3',from:'input03-node-3',to:'input03-node-4',requires:['input03-node-3','input03-node-4']},
      {id:'input03-core-channel-left',from:'input03-node-4',x2:2720,y2:572,condition:{processors:['input03-processor']}},
      {id:'input03-core-channel-right',x1:2784,y1:572,x2:2860,y2:572,condition:{processors:['input03-processor']}}
    ],
    shields:[
      {id:'input03-shield-1',x:618,y:540,width:24,height:40,type:'MATTER'},
      {id:'input03-shield-2',x:1498,y:540,width:24,height:40,type:'MATTER'},
      {id:'input03-shield-3',x:2328,y:540,width:24,height:40,type:'MATTER'}
    ],
    pulses:[
      {id:'input03-pulse-1',path:[{x:900,y:560},{x:640,y:560}],width:24,height:80,period:5.2,warningDuration:1.6},
      {id:'input03-pulse-2',path:[{x:1690,y:560},{x:1510,y:560}],width:24,height:80,period:5.2,warningDuration:1.6},
      {id:'input03-pulse-3',path:[{x:2500,y:560},{x:2340,y:560}],width:24,height:80,period:5.2,warningDuration:1.6}
    ],
    processors:[
      {id:'input03-processor',x:2720,y:540,width:64,height:64,type:'MATTER',activationDuration:1.8,
        condition:{allNodes:['input03-node-1','input03-node-2','input03-node-3','input03-node-4']}}
    ]
  }
};
