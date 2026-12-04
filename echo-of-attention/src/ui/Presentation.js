import {registry} from '../campaign/Registry.js';

export function levelTitle(level,lang){
  const trial=registry.trials.get(level.id);
  return trial?trial.sectorId.toUpperCase()+' / '+trial.name[lang]:level.name;
}
export function exitTitle(level,lang){
  const trial=registry.trials.get(level.id),ids=registry.sectors.get(trial?.sectorId)?.trials;
  const next=ids&&registry.trials.get(ids[ids.indexOf(trial.id)+1]);
  return next?next.id.slice(-2)+' / '+next.name[lang]:level.exitPortal.label;
}
const inputSigns={
  '01 / FIRST CONTACT':'01 / ПЕРВЫЙ КОНТАКТ','02 / INTERRUPTED SIGNAL':'02 / ПРЕРВАННЫЙ СИГНАЛ',
  '03 / UNSTABLE STREAM':'03 / НЕСТАБИЛЬНЫЙ ПОТОК','EXIT / F':'ВЫХОД / F',
  'RESTORE 3 NODES → OPEN GATE':'ВОССТАНОВИТЕ 3 УЗЛА → ШЛЮЗ ОТКРОЕТСЯ','INPUT PROCESSOR':'ПРОЦЕССОР INPUT'
};
export function markerTitle(marker,lang){
  if(lang!=='ru')return marker.label;
  return inputSigns[marker.label]??marker.label.replace('WARNING → SHIELD','ИМПУЛЬС → ЩИТ');
}
export function aboutScreen(app){
  const t=k=>app.t(k);
  return `<section class="sheet about"><h2>${t('about')}</h2>
    <h3>ECHO OF ATTENTION <span>/ ЭХО ВНИМАНИЯ</span></h3><p>${t('aboutText')}</p>
    <ul>${['query','key','value'].map(k=>`<li>${t(k)}</li>`).join('')}</ul>
    <p>${t('self')} ${t('multi')}</p><p>${t('generationText')}</p><p>${t('interpretation')}</p>
    <a href="https://arxiv.org/abs/1706.03762" target="_blank" rel="noopener">Attention Is All You Need · 2017 ↗</a>
    ${app.button('back')}</section>`;
}
export function sectorMap(app){
  const t=k=>app.t(k),lang=app.settings.language,level=app.engine.levels.current;
  const groups=[['input'],['embedding','attention','multi-head'],['encoder','context'],['decoder'],['output']];
  const current=registry.trials.get(level.id);
  function node(id){
    const s=registry.sectors.get(id),status=app.viewProgress.status(id);
    const title=id.toUpperCase(),name=s.name[lang].split(' — ').at(-1);
    return `<div class="map-node ${status}"><small>${String(s.order).padStart(2,'0')} / ${t(s.order<7?'encoderPhase':'decoderPhase')}</small>
      <strong>${title}</strong>${name!==title?`<span>${name}</span>`:''}
      <em>${t(status)}</em>${current?.sectorId===id?`<b>${t('here')}</b>`:''}</div>`;
  }
  return `<section class="map-sheet"><h2>${t('map')}</h2><div class="network-map">
    ${groups.map(ids=>`<div class="map-column">${ids.map(node).join('')}</div>`).join('<span class="map-arrow" aria-hidden="true">→</span>')}
    </div><p>${t('here')} · ${app.gameScene==='HUB'?t('hubName'):levelTitle(level,lang)}</p>
    <p>INFINITE CONTEXT · ${t(app.viewProgress.infinite?'available':'locked')}</p>
    <small>${t('mapHint')}</small>${app.button('back','mapClose')}</section>`;
}
