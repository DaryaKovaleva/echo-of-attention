import {finalMessage} from '../systems/CinematicSystem.js';
import {registry} from '../campaign/Registry.js';

const paths = {
  play: '<path d="m6 3 10 6-10 6z" fill="currentColor" stroke="none"/>',
  resume: '<path d="M3 8a6 6 0 1 1 1 6M3 3v5h5"/>',
  settings: '<path d="M2 5h6m4 0h5M2 13h10m3 0h2"/><circle cx="10" cy="5" r="2"/><circle cx="13" cy="13" r="2"/>',
  info: '<circle cx="9" cy="9" r="7"/><path d="M9 8v5m0-8v1"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">${paths[name]}</svg>`;
}
export function mainMenu(app) {
  const t = key => app.t(key);
  const hasSave = Boolean(app.data);
  const button = (action, label, glyph, primary, disabled = false) =>
    `<button data-action="${action}" class="${primary ? 'launch' : 'secondary'}" ${disabled ? 'disabled' : ''}>${icon(glyph)}${t(label)}<span aria-hidden="true" class="action-arrow">↗</span></button>`;
  const start = button('newGame','newGame','play',!hasSave);
  const resume = button('continue','continue','resume',hasSave,!hasSave);
  const restored = app.progress.infinite;
  return `<section class="main-menu">
    <div class="system-status ${restored ? 'online' : ''}"><i></i>NEURAL SYSTEM<span>/</span>${restored ? 'ONLINE' : 'OFFLINE'}</div>
    <h1>ECHO OF<br><span>ATTENTION</span></h1>
    <div class="russian-title"><i></i>ЭХО ВНИМАНИЯ</div>
    <p class="tagline">${t('tagline')}</p>
    <nav class="launch-menu">${hasSave ? resume + start : start + resume}
      <div class="menu-tools">${button('settings','settings','settings',false)}${button('about','about','info',false)}</div>
    </nav>${app.devTools()}
  </section><div class="target-marks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
  <div class="menu-progress"><span>GLOBAL CONTEXT</span><div class="segment-meter">${Array.from(registry.sectors.keys(), id=>`<i class="${app.progress.data.restoredSectors.includes(id) ? 'lit' : ''}"></i>`).join('')}</div><b>${app.progress.displayPercent?.toLocaleString(app.settings?.language??'ru') ?? '…'}%</b></div>
  <div class="sector-count"><span>${t('sectors')}</span> ${String(app.progress.data.restoredSectors.length).padStart(2,'0')} <em>/</em> 08</div>`;
}

export function cinematicScreen(app) {
  return `<div class="film-caption"><h2></h2><p></p></div>
    <button class="skip-film" data-action="skip"><kbd>Space</kbd> — ${app.t('skip')}</button>
    <div class="film-track" aria-hidden="true"><i></i></div>`;
}
export function completionScreen(app) {
  return `<section class="completion"><div class="system-status online"><i></i>GLOBAL CONTEXT 100%</div>
    <h2>SYSTEM<br>ONLINE</h2><p>${finalMessage[app.settings.language]}</p>
    <nav>${app.button('hub')}${app.button('menu')}</nav></section>`;
}
