export function menuViewportBox(anchor, viewport, height) {
  const width = Math.min(352, Math.max(160, viewport.width - 16));
  const left = Math.max(8, Math.min(anchor.left, viewport.width - width - 8));
  const top = Math.max(8, Math.min(anchor.bottom + 4, viewport.height - Math.min(height, viewport.height * .65) - 48));
  return {left, top, width, maxHeight: Math.max(100, viewport.height - top - 48)};
}
export function installShortStudioMenus(document, window) {
  const query = window.matchMedia('(max-height: 700px)');
  const place = menu => {
    const popup = menu.querySelector('.app-menu-popover');
    if (!popup) return;
    for (const key of ['position','left','right','top','width','maxHeight','overflowY']) popup.style[key] = '';
    if (!query.matches || !menu.open) return;
    const box = menuViewportBox(menu.querySelector('summary').getBoundingClientRect(), {width:window.innerWidth,height:window.innerHeight}, popup.scrollHeight);
    Object.assign(popup.style, {position:'fixed',left:`${box.left}px`,right:'auto',top:`${box.top}px`,width:`${box.width}px`,maxHeight:`${box.maxHeight}px`,overflowY:'auto'});
  };
  const update = () => document.querySelectorAll('#studio-shell .app-menu').forEach(place);
  document.addEventListener('toggle', event => { if (event.target.matches?.('#studio-shell .app-menu')) place(event.target); }, true);
  query.addEventListener('change', update);
  window.addEventListener('resize', update);
}
export function installShortOutputPanel(document, window, translate) {
  const panel = document.querySelector('.output-panel');
  if (!panel) return;
  const query = window.matchMedia('(max-height: 700px)');
  const close = document.createElement('button');
  close.type = 'button';close.className = 'toolbar-button short-output-close';
  close.textContent = translate('close');close.dataset.i18n = 'close';
  panel.prepend(close);
  let trigger = null;
  const expand = value => { panel.dataset.shortExpanded = String(query.matches && value); };
  close.addEventListener('click', () => { expand(false); trigger?.focus(); });
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-output],[data-action="run-simulation"],[data-action="step-simulation"]');
    if (query.matches && button) { trigger = button;expand(true); }
  });
  window.addEventListener('keydown', event => { if (event.key === 'Escape' && panel.dataset.shortExpanded === 'true') {expand(false);trigger?.focus();} });
  query.addEventListener('change', () => expand(false));
}
