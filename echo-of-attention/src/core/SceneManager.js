import {registry,newProgress} from '../campaign/Registry.js';
import {Progression} from '../campaign/Progression.js';
import {SaveManager} from '../persistence/SaveManager.js';
import {aboutScreen,sectorMap,exitTitle} from '../ui/Presentation.js';
import {translate} from '../ui/i18n.js';
import {CinematicSystem} from '../systems/CinematicSystem.js';
import {InfiniteModeManager} from '../infinite/InfiniteModeManager.js';
import {mainMenu,cinematicScreen,completionScreen} from '../ui/CinematicScreens.js';
export const SCENES=Object.freeze(['MAIN_MENU','SETTINGS','ABOUT','HUB','PLAYING','PAUSED','MAP','PROLOGUE','ENDING','CAMPAIGN_COMPLETE']);
export class SceneManager {
  constructor(engine){
    this.engine=engine;this.state='MAIN_MENU';this.returnScene='MAIN_MENU';this.gameScene='HUB';this.technical=false;this.replay=false;this.demo=null;this.confirming=false;this.menuTime=0;this.hudTime=0;this.lastCheckpoint=null;this.sectorBannerRemaining=0;
    this.dev=new URLSearchParams(location.search).get('dev')==='1';
    document.querySelectorAll('[data-dev-only]').forEach(el=>el.hidden=!this.dev);
    this.save=new SaveManager(registry,undefined,reason=>this.notify(reason==='corrupt'?'corrupt':'savedError'));
    this.settings=this.save.settings();this.data=this.save.read();this.setProgress();
    this.overlay=document.getElementById('screens');this.hud=document.getElementById('hud');this.toast=document.getElementById('toast');
    this.overlay.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled)this.action(b.dataset.action,b.dataset.id);});
    this.overlay.addEventListener('change',e=>this.changeSetting(e.target));
    document.getElementById('pause-button').addEventListener('click',()=>this.pause());
    engine.input.accept=code=>this.playing||this.film&&code==='Space'||this.state==='MAP'&&['Tab','KeyP'].includes(code)||this.state==='PAUSED'&&code==='KeyP';
    engine.input.captureTab=()=>['HUB','PLAYING','MAP'].includes(this.state);
    this.applySettings();this.setScene('MAIN_MENU');
  }
  t(key){return translate(this.settings?.language??'ru',key);}
  get playing(){return this.state==='HUB'||this.state==='PLAYING';}
  get backgroundOnly(){return ['MAIN_MENU','SETTINGS','ABOUT'].includes(this.state)&&this.returnScene!=='PAUSED';}
  get viewProgress(){return this.demo??this.progress;}
  setProgress(){this.progress=new Progression(registry,this.data??newProgress(),(kind,id)=>{if(kind==='sector'){
      const phaseComplete=['encoder','context'].includes(id)&&this.progress.status('decoder')==='available';
      this.notify(phaseComplete?'phaseComplete':'fragment');
    }else if(kind==='trial')this.notify('opened');this.persist();});}
  persist(){if(this.infiniteMode?.active){this.infiniteMode.store();return;}if(this.data&&!this.demo&&!this.technical)this.save.write(this.data);}
  notify(key){if(!['savedError','corrupt'].includes(key)&&this.notice&&['savedError','corrupt'].includes(this.notice.key)&&performance.now()<this.notice.until)return;this.notice={key,until:performance.now()+5000};}
  applySettings(){const r=this.engine.renderer;r.setQuality(this.settings.quality);r.science=this.settings.science;r.reducedFlashes=this.settings.reducedFlashes;r.noShake=this.settings.noShake;document.documentElement.lang=this.settings.language;document.getElementById('pause-button').setAttribute('aria-label',this.t('pause'));}
  setScene(state){if(!SCENES.includes(state))throw Error('Unknown scene: '+state);this.state=state;
    this.film=['PROLOGUE','ENDING'].includes(state)?new CinematicSystem(state):null;
    this.engine.setPaused(!this.playing);this.engine.input.clear();this.renderScreen();if(this.playing||this.film)this.engine.canvas.focus();}
  finishFilm(){if(!this.film)return;this.engine.input?.suppressUntilRelease('Space');this.setScene(this.film.prologue?'PLAYING':'CAMPAIGN_COMPLETE');}
  autoPause(){if(this.playing)this.pause();}
  pause(){if(!this.playing)return;if(this.infiniteMode?.active)this.infiniteMode.store();this.gameScene=this.state;this.setScene('PAUSED');}
  controls(){const i=this.engine.input;if(this.film){if(i.take('Space'))this.finishFilm();return;}if(i.take('KeyP')){if(this.playing)this.pause();else if(this.state==='PAUSED')this.setScene(this.gameScene);else if(this.state==='MAP')this.setScene('PAUSED');}
    if(i.take('Tab')){if(this.playing){this.gameScene=this.state;this.setScene('MAP');}else if(this.state==='MAP')this.setScene(this.gameScene);}
    if(i.take('KeyR')&&this.state==='PLAYING'){if(this.infiniteMode?.active){this.infiniteMode.restart();return;}this.engine.restart();this.applyHeads();this.lastCheckpoint=null;this.sectorBannerRemaining=0;if(!this.technical&&!this.demo&&this.data){this.data.checkpoint=null;if(this.data.trialId)delete this.data.objectStates?.[this.data.trialId];this.persist();}}
  }
  applyHeads(){if(this.technical){this.engine.attention.reset(['MATTER','MEMORY']);return;}const d=this.viewProgress.data;this.engine.attention.reset(d.memoryUnlocked?['MATTER','MEMORY']:['MATTER']);this.engine.levels.current.availableHeads=[...this.engine.attention.availableHeads];if(d.activeHead==='MEMORY'&&d.memoryUnlocked)this.engine.attention.activeHead='MEMORY';}
  newGame(){this.data=newProgress();this.demo=null;this.technical=false;this.replay=false;this.sectorBannerRemaining=0;this.setProgress();this.enterTrial('input-01',false,'PROLOGUE');}
  enterHub(skipSave=false){if(this.infiniteMode?.active){this.infiniteMode.leave();skipSave=true;}this.technical=false;this.replay=false;this.sectorBannerRemaining=0;this.engine.loadLevel('central-neural-complex');if(this.viewProgress.infinite)this.engine.renderer?.setTheme({...this.engine.renderer.environment.theme,restored:true});this.applyHeads();this.lastCheckpoint=null;this.gameScene='HUB';this.returnScene='MAIN_MENU';this.setScene('HUB');if(this.data&&!this.demo&&!skipSave){Object.assign(this.data,{location:'central-neural-complex',trialId:null,checkpoint:null});this.persist();}}
  continueGame(){if(!this.data)return;if(this.data.finalSync){this.enterHub(this.data.trialId===null);return;}if(this.data.trialId){if(!this.enterTrial(this.data.trialId,true)){this.enterHub(true);this.notify('unavailable');}}else this.enterHub(true);}
  completeCurrentTrial(){if(this.technical||this.demo||this.state!=='PLAYING')return false;const id=[...registry.trials.values()].find(t=>t.levelId===this.engine.levels.current.id)?.id;return id?this.progress.completeTrial(id):false;}
  finishCurrentSector(){if(this.technical||this.demo||this.state!=='PLAYING')return false;const trial=[...registry.trials.values()].find(t=>t.levelId===this.engine.levels.current.id);return trial?this.progress.finishSector(trial.sectorId):false;}
  enterTrial(id,resume=false,scene='PLAYING'){const t=registry.trials.get(id);if(!t?.ready||this.progress.status(t.sectorId)==='locked'||!this.engine.levels.registry.has(t.levelId)){this.notify('unavailable');return false;}
    if(['multi-head','encoder','context','decoder','output'].includes(t.sectorId)){
      const trials=registry.sectors.get(t.sectorId).trials;
      if(!trials.slice(0,trials.indexOf(id)).every(previous=>this.data.completedTrials.includes(previous)))return false;
    }
    this.technical=false;this.sectorBannerRemaining=0;this.replay=!resume&&this.data.completedTrials.includes(id);this.engine.loadLevel(t.levelId);this.applyHeads();
    const level=this.engine.levels.current;
    if(resume||!this.replay)level.objects.restore(this.data.objectStates?.[id]??{});
    else if(['embedding','attention','multi-head','encoder','context','decoder','output'].includes(t.sectorId)){
      this.data.objectStates??={};
      this.data.objectStates[id]=level.objects.serialize();
    }
    const checkpoint=resume?this.data.checkpoint:null;if(checkpoint){const cs=this.engine.levels.current.checkpointState,index=cs.points.findIndex(p=>p.id===checkpoint);if(index>=0){const p=cs.points[index].platform;cs.activeId=checkpoint;cs.activeIndex=index;cs.spawn={x:p.x+(p.width-32)/2,y:p.y-32};this.engine.player.respawn(cs.spawn);this.engine.camera.snap(this.engine.player,this.engine.levels.current);}}
    Object.assign(this.data,{location:t.levelId,trialId:id,checkpoint});
    this.lastCheckpoint=checkpoint;this.gameScene='PLAYING';this.persist();this.setScene(scene);
    if(resume&&id==='input-03'&&this.data.restoredSectors.includes('input')&&this.engine.levels.current.objects.processors.some(core=>core.recovered))this.sectorBannerRemaining=1.5;
    if(resume&&level.finalCore)this.finishOutput(level);
    if(resume&&level.restoration&&level.objects.processors.some(core=>core.recovered)){
      this.completeCurrentTrial();this.finishCurrentSector();this.sectorBannerRemaining=level.restoration.duration;
    }
    return true;
  }
  enterTechnical(id){if(!['engine-test-area','attention-test-area','systems-test-area'].includes(id)||!this.dev)return;this.infiniteMode?.leave();this.demo=null;this.technical=true;this.replay=false;this.engine.loadLevel(id);this.applyHeads();this.lastCheckpoint=null;this.gameScene='PLAYING';this.returnScene='MAIN_MENU';this.setScene('PLAYING');}
  preview(kind){if(!this.dev)return;this.demo=null;if(kind!=='real'){const d=newProgress();const ids=kind==='partial'?['input']:[...registry.sectors.keys()];d.restoredSectors=ids;d.completedTrials=ids.flatMap(id=>registry.sectors.get(id).trials);d.memoryUnlocked=d.restoredSectors.includes('multi-head');d.finalSync=kind==='full';this.demo=new Progression(registry,d);}this.enterHub(true);}
  nearExitPortal(){const level=this.engine.levels.current,portal=level.exitPortal;if(!portal||!level.objects.conditionMet(portal.condition))return false;const p=this.engine.player;return Math.abs(p.x+p.width/2-portal.x)<64&&Math.abs(p.y+p.height/2-portal.y)<88;}
  afterUpdate(input,events=[],death=null){
    if(this.infiniteMode?.active){this.infiniteMode.update(input,events,death);return;}
    const e=this.engine,l=e.levels.current,cp=l.checkpointState?.activeId;
    if(cp!==this.lastCheckpoint){this.lastCheckpoint=cp;if(cp)this.notify('checkpoint');if(this.data&&!this.technical&&!this.demo&&this.gameScene==='PLAYING'){this.data.checkpoint=cp;this.persist();}}
    if(input.pressed.has('KeyE')&&!this.technical&&!this.demo&&this.data&&this.data.activeHead!==e.attention.activeHead){this.data.activeHead=e.attention.activeHead;this.persist();}
    const processorEvent=events.find(event=>event.type==='processor:complete');
    if(processorEvent&&processorEvent.id===l.memoryProcessor&&!this.technical&&!this.demo){
      l.memoryWaveStart=l.objects.elapsed;
      if(!this.data.memoryUnlocked){
        this.data.memoryUnlocked=true;
        this.applyHeads();
        this.updateHUD();
      }
    }
    if(processorEvent&&l.finalCore===processorEvent.id&&this.finishOutput(l))return;
    if(l.objects?.consumeDirty()&&this.data&&!this.technical&&!this.demo&&(!this.replay||l.visual==='EMBEDDING'||['attention','multi-head','encoder','context','decoder','output'].includes(l.sectorId))&&this.data.trialId){this.data.objectStates??={};this.data.objectStates[this.data.trialId]=l.objects.serialize();this.persist();}
    if(processorEvent&&processorEvent.id!==l.memoryProcessor&&!this.technical&&!this.demo){
      if(processorEvent.campaignTrial&&!this.replay)this.completeCurrentTrial();
      if((l.id==='input-03'||l.restoration)&&this.state==='PLAYING'){
        this.finishCurrentSector();
        this.sectorBannerRemaining=l.restoration?.duration??1.5;
      }
    }
    if(this.state==='PLAYING'&&!this.technical&&!this.demo&&!this.sectorBannerRemaining&&l.exitPortal&&input.pressed.has('KeyF')&&this.nearExitPortal()){
      const current=registry.trials.get(this.data?.trialId),trials=registry.sectors.get(current?.sectorId)?.trials;
      const next=trials?.[trials.indexOf(current.id)+1];
      if(next){this.completeCurrentTrial();this.enterTrial(next);}
    }
    if(this.state==='HUB'&&input.pressed.has('KeyF')){const p=this.nearPortal();if(p&&this.viewProgress.status(p.id)!=='locked'){if(p.id==='infinite-context'){
        this.infiniteMode??=new InfiniteModeManager(this);this.infiniteMode.enter();
      }else {const s=registry.sectors.get(p.id);if(this.demo)this.notify('previewOnly');else if(!s.ready)this.notify('unavailable');else this.enterTrial(s.trials.find(id=>!this.data.completedTrials.includes(id))??s.trials[0]);}}}
  }
  finishOutput(level){
    if(this.technical||this.demo||this.state!=='PLAYING'||!this.progress.finishOutput(level))return false;
    this.setScene('ENDING');
    window.dispatchEvent(new CustomEvent('echo:final-scene-start',{detail:{sectorId:'output',replay:this.replay}}));
    return true;
  }
  nearPortal(){const p=this.engine.player;return this.engine.levels.current.portals?.find(s=>Math.abs(p.x+16-s.x)<65&&Math.abs(p.y+32-s.y)<90);}
  frame(dt){
    if(this.infiniteMode?.active)this.infiniteMode.frame(dt);
    if(this.notice&&this.toast){
      const {key,until}=this.notice,expired=performance.now()>until;
      const show=!expired&&(!this.film||['savedError','corrupt','unavailable','fullscreenError'].includes(key));
      if(show){
        const message=this.t(key);
        if(this.toast.textContent!==message)this.toast.textContent=message;
        this.toast.dataset.notice=key;
      }
      this.toast.hidden=!show;
      if(expired)this.notice=null;
    }
    if(this.film){if(!globalThis.document?.hidden){if(this.film.advance(Math.min(dt,.25)))this.finishFilm();else this.updateFilmCaption();}return;}
    if(this.backgroundOnly)this.menuTime+=Math.min(dt,.05);if(this.sectorBannerRemaining>0&&this.playing){this.sectorBannerRemaining=Math.max(0,this.sectorBannerRemaining-dt);if(!this.sectorBannerRemaining)this.enterHub();}this.hudTime+=dt;if(this.hudTime>.08){if(this.playing)this.updateHUD();this.hudTime=0;}}
  updateFilmCaption(){
    const f=this.film,ui=this.filmUI;if(!ui?.title)return;
    const caption=f.caption(this.settings.language);
    if(ui.title.textContent!==f.cue[1])ui.title.textContent=f.cue[1];
    if(ui.detail.textContent!==caption)ui.detail.textContent=caption;
    ui.box.classList.toggle('fault',f.prologue&&(f.index===2||f.index===3));
    ui.bar.style.transform='scaleX('+f.time/f.duration+')';
  }
  updateHUD(){const visible=['HUB','PLAYING'].includes(this.state);this.hud.hidden=!visible;document.getElementById('controls').hidden=!visible;
    const prompt=document.getElementById('portal-prompt');
    if(!visible){prompt.hidden=true;return;}
    const l=this.engine.levels.current,p=this.viewProgress;
    document.getElementById('location-name').textContent=this.gameScene==='HUB'?this.t('hubName'):this.technical?l.name:registry.sectors.get(registry.trials.get(this.data?.trialId)?.sectorId)?.name[this.settings.language]??l.name;
    document.getElementById('trial-name').textContent=this.infiniteMode?.active?'':this.demo?this.t('demo'):this.technical?this.t('technical'):this.gameScene==='HUB'?this.t('safe'):registry.trials.get(this.data?.trialId)?.name[this.settings.language]??'';
    document.getElementById('context-value').textContent=p.displayPercent===null?this.t('sync'):`${p.displayPercent.toLocaleString(this.settings.language)}%`;
    document.querySelectorAll('#context-segments i').forEach((el,i)=>el.classList.toggle('lit',p.data.restoredSectors.includes([...registry.sectors.keys()][i])));
    const a=this.engine.attention;document.getElementById('lens-name').textContent=`${a.activeHead==='MATTER'?'□':'◇'} ${a.activeHead}${a.availableHeads.length>1?'  [E]':''}`;document.getElementById('lens-name').style.color=a.activeHead==='MATTER'?'#00E5FF':'#A855F7';
    const hubPortal=this.state==='HUB'?this.nearPortal():null,exitPortal=this.state==='PLAYING'&&!this.technical?this.engine.levels.current.exitPortal&&this.nearExitPortal()?this.engine.levels.current.exitPortal:null:null;
    const target=this.state==='PLAYING'&&l.objects.confirmTarget();
    prompt.hidden=!target&&!hubPortal&&!exitPortal;
    if(target){prompt.textContent=this.t('interact');return;}
    if(hubPortal)prompt.textContent=`${hubPortal.id.toUpperCase()} · ${p.status(hubPortal.id)==='locked'?this.t('locked'):this.t('enter')}`;
    else if(exitPortal)prompt.textContent=`${exitTitle(l,this.settings.language)} · ${this.t('enter')}`;
  }
  button(key,action=key,extra=''){return `<button data-action="${action}" ${extra}>${this.t(key)}</button>`;}
  action(action,id){switch(action){
    case 'skip':this.finishFilm();break;
    case 'continue':this.continueGame();break;case 'newGame':if(this.data){this.confirming=true;this.renderScreen();}else this.newGame();break;
    case 'confirmNew':this.confirming=false;this.newGame();break;case 'cancel':this.confirming=false;this.renderScreen();break;
    case 'settings':this.returnScene=this.state;this.setScene('SETTINGS');break;case 'about':this.returnScene='MAIN_MENU';this.setScene('ABOUT');break;
    case 'back':this.setScene(this.returnScene);break;case 'resume':this.setScene(this.gameScene);break;
    case 'restart':if(this.infiniteMode?.active){this.infiniteMode.restart();this.setScene('PLAYING');break;}this.engine.restart();this.applyHeads();this.lastCheckpoint=null;this.sectorBannerRemaining=0;if(this.data&&!this.technical&&!this.demo){this.data.checkpoint=null;if(this.data.trialId)delete this.data.objectStates?.[this.data.trialId];this.persist();}this.setScene('PLAYING');break;
    case 'hub':{const skipSave=this.technical||Boolean(this.demo);this.demo=null;this.enterHub(skipSave);break;}case 'menu':if(this.infiniteMode?.active)this.enterHub(true);else this.persist();this.returnScene='MAIN_MENU';this.demo=null;this.setScene('MAIN_MENU');break;
    case 'mapClose':this.setScene(this.gameScene);break;case 'technical':this.enterTechnical(id);break;case 'fullscreen':this.fullscreen();break;
  }}
  changeSetting(el){if(el.id==='preview'){this.preview(el.value);return;}const key=el.dataset.setting;if(!key)return;this.settings[key]=el.type==='checkbox'?el.checked:el.value;this.applySettings();this.save.writeSettings(this.settings);if(key==='language'){this.renderScreen();this.overlay.querySelector('[data-setting="language"]')?.focus({preventScroll:true});}}
  async fullscreen(){try{if(!document.fullscreenEnabled)throw Error();if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{this.notify('fullscreenError');}}
  devTools(){return !this.dev?'':`<details class="dev-tools"><summary>${this.t('development')}</summary><p>${this.t('technicalEntry')}</p><button data-action="technical" data-id="engine-test-area">ENGINE TEST AREA</button><button data-action="technical" data-id="attention-test-area">ATTENTION TEST AREA</button><button data-action="technical" data-id="systems-test-area">SYSTEMS TEST AREA</button><label>${this.t('preview')}<select id="preview"><option value="real">${this.t('real')}</option><option value="partial">${this.t('partial')}</option><option value="full">${this.t('full')}</option></select></label></details>`;}
  renderScreen(){const t=k=>this.t(k);this.hud.hidden=!this.playing;this.overlay.hidden=this.playing;this.overlay.dataset.scene=this.state;let html='';
    if(this.state==='MAIN_MENU')html=this.confirming?`<section class="sheet confirmation"><h2>${t('newGame')}</h2><p>${t('confirm')}</p>${this.button('yes','confirmNew')}${this.button('cancel')}</section>`:mainMenu(this);
    if(this.film)html=cinematicScreen(this);
    if(this.state==='CAMPAIGN_COMPLETE')html=completionScreen(this);
    if(this.state==='PAUSED'){const current=registry.trials.get(this.data?.trialId),hubAllowed=!this.technical&&(!current||current.sectorId!=='input'||this.data?.restoredSectors.includes('input'));html=`<section class="sheet"><h2>${t('pause')}</h2><nav>${this.button('continue','resume')}${this.gameScene==='PLAYING'?this.button('restart')+(hubAllowed?this.button('hub'):''):''}${this.button('settings')}${this.button('menu')}</nav>${this.devTools()}</section>`;}
    if(this.state==='SETTINGS'){const s=this.settings;html=`<section class="sheet settings"><h2>${t('settings')}</h2><label>${t('quality')}<select data-setting="quality" aria-label="${t('quality')}">${['LOW','MEDIUM','HIGH'].map(q=>`<option value="${q}" ${s.quality===q?'selected':''}>${t(q)}</option>`).join('')}</select></label><label>${t('language')}<select data-setting="language" aria-label="${t('language')}"><option value="ru" ${s.language==='ru'?'selected':''}>Русский</option><option value="en" ${s.language==='en'?'selected':''}>English</option></select></label>${[['science','science'],['reducedFlashes','flashes'],['noShake','shake']].map(([key,label])=>`<label>${t(label)}<input type="checkbox" data-setting="${key}" aria-label="${t(label)}" ${s[key]?'checked':''}></label>`).join('')}${this.button('fullscreen')}${this.button('back')}</section>`;}
    if(this.state==='ABOUT')html=aboutScreen(this);
    if(this.state==='MAP')html=sectorMap(this);
    this.overlay.innerHTML=html;this.overlay.scrollTop=0;this.updateHUD();
    this.filmUI=null;
    if(this.film){
      const find=s=>this.overlay.querySelector(s);
      this.filmUI={box:find('.film-caption'),title:find('.film-caption h2'),detail:find('.film-caption p'),bar:find('.film-track i')};
      this.updateFilmCaption();
      if(this.toast&&!['savedError','corrupt'].includes(this.notice?.key))this.toast.hidden=true;
    }else {const first=this.overlay.querySelector('button:not([disabled]),select');if(!this.playing)first?.focus({preventScroll:true});}
  }
}
