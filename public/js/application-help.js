import {guides} from './manual-conteudo.js?v=20261207-manual';
import {illustration} from './manual-ilustracoes.js?v=20261207-manual';

const question = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M8 7a4 4 0 1 1 8 0c0 2-1.4 2.9-2.55 3.85C12.4 11.72 12 12.6 12 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="20.5" r="1.7" fill="currentColor"/></svg>';
const book = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5c-2.5-2-5.5-2.5-9-1.5v15c3.5-1 6.5-.5 9 1.5 2.5-2 5.5-2.5 9-1.5v-15c-3.5-1-6.5-.5-9 1.5zm0 0v15"/></svg>';

function stepMarkup(step, index, total) {
  const [title,intro,example,caption,cards,tip] = step;
  return `<section class="help-step">
    <span class="help-step-eyebrow">Etapa ${index+1} de ${total}</span>
    <h3>${title}</h3>
    <p class="help-step-intro">${intro}</p>
    <div class="help-step-layout">
      <figure class="help-figure">
        <div class="help-illustration">${illustration(example,caption)}</div>
        <figcaption>${caption}</figcaption>
        <button type="button" class="help-replay">↻ Repetir animação</button>
      </figure>
      <div class="help-info">
        ${cards.map(([heading,body],i)=>`<div class="help-info-card"><strong><span>${i+1}</span> ${heading}</strong><p>${body}</p></div>`).join('')}
        <div class="help-callout ok">${tip}</div>
      </div>
    </div>
  </section>`;
}

export function installApplicationHelp() {
  const key = location.pathname.split('/').filter(Boolean).at(-1)?.replace(/\.html$/,'');
  if (!Object.hasOwn(guides,key) || document.querySelector('.help-fab')) return;
  const guide = guides[key];
  const total = guide.steps.length;
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'help-fab';
  fab.innerHTML = question;
  fab.title = 'Ajuda e manual funcional';
  fab.setAttribute('aria-label','Abrir manual de uso de '+guide.name);
  fab.setAttribute('aria-haspopup','dialog');
  const dialog = document.createElement('dialog');
  dialog.className = 'help-dialog';
  dialog.setAttribute('aria-labelledby','manual-titulo');
  dialog.setAttribute('aria-describedby','manual-subtitulo');
  dialog.innerHTML = `<div class="help-shell">
    <header class="help-head">
      <div class="help-head-main">
        <span class="help-head-icon">${book}</span>
        <div><h2 id="manual-titulo">Manual Funcional · ${guide.name}</h2><p id="manual-subtitulo">${guide.description}</p></div>
      </div>
      <button type="button" class="help-close" aria-label="Fechar manual">×</button>
    </header>
    <div class="help-body"></div>
    <footer class="help-footer">
      <div class="help-progress-track" aria-hidden="true"><div class="help-progress-bar"></div></div>
      <div class="help-controls">
        <button type="button" class="btn btn-secondary help-nav-btn help-prev">Anterior</button>
        <div class="help-range-wrap">
          <label for="manual-etapa">Etapa</label>
          <input class="help-range" type="range" id="manual-etapa" min="1" max="${total}" value="1">
          <span class="help-range-count" aria-live="polite"></span>
        </div>
        <button type="button" class="btn btn-primary help-nav-btn help-next">Próxima</button>
      </div>
      <p class="help-keyboard">Navegue com <kbd>←</kbd> <kbd>→</kbd> e feche com <kbd>Esc</kbd>.</p>
    </footer>
  </div>`;
  document.body.append(fab,dialog);

  const find = selector => dialog.querySelector(selector);
  const body = find('.help-body');
  const range = find('.help-range');
  const previous = find('.help-prev');
  const next = find('.help-next');
  let position = 0;
  let oldOverflow = '';

  function show(index) {
    position = Math.max(0,Math.min(total-1,index));
    const step = guide.steps[position];
    body.innerHTML = stepMarkup(step,position,total);
    body.scrollTop = 0;
    find('.help-replay').addEventListener('click',()=>{
      find('.help-illustration').innerHTML = illustration(step[2],step[3]);
    });
    range.value = String(position+1);
    range.setAttribute('aria-valuetext',`Etapa ${position+1} de ${total}. ${step[0]}`);
    find('.help-range-count').textContent = `${position+1} / ${total}`;
    find('.help-progress-bar').style.width = `${(position+1)/total*100}%`;
    if (position===0 && document.activeElement===previous) range.focus();
    previous.disabled = position===0;
    next.textContent = position===total-1 ? 'Concluir' : 'Próxima';
  }

  fab.addEventListener('click',()=>{
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    show(0);
    dialog.showModal();
    find('.help-close').focus();
  });
  dialog.addEventListener('close',()=>{
    document.body.style.overflow = oldOverflow;
    fab.focus();
  });
  find('.help-close').addEventListener('click',()=>dialog.close());
  previous.addEventListener('click',()=>show(position-1));
  next.addEventListener('click',()=>position===total-1 ? dialog.close() : show(position+1));
  range.addEventListener('input',()=>show(Number(range.value)-1));
  dialog.addEventListener('keydown',event=>{
    if (event.target===range || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    show(position+(event.key==='ArrowRight' ? 1 : -1));
  });
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const {left,right,top,bottom} = dialog.getBoundingClientRect();
    if (event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) dialog.close();
  });
  const footer = document.querySelector('.rodape');
  if (footer && window.ResizeObserver) new ResizeObserver(()=>{
    fab.style.setProperty('--help-bottom',Math.max(62,footer.getBoundingClientRect().height+18)+'px');
  }).observe(footer);
}
