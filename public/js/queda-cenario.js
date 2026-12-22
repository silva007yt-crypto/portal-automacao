/* Desenho esquemático do trecho; os símbolos acompanham as escolhas do formulário. */
window.QuedaCenario = (() => {
  const coil = x => `<path d="M${x} 71q-8-5 0-10q-8-5 0-10q-8-5 0-10q-8-5 0-10"/>`;
  const transformer = `<rect x="-45" y="20" width="90" height="65" rx="7" class="qt-machine"/>
    <path d="M-12 73V29m24 0v44M-40 80h80" class="qt-edge"/>
    <g class="qt-spool">${coil(-24)}${coil(32)}</g>
    <path d="M-28 20V12m56 0v8M-35 12h14m42 0h14" class="qt-edge"/>`;
  const supplies = {
    rede: {name:'Rede em baixa tensão', art:`<path d="M-28 86H27L13 16H-13ZM-18 46h37M-24 67h48M-13 20l37 47M13 20l-37 47" class="qt-edge"/>
      <path d="M-44 27h88M-35 44h70" class="qt-edge"/><path d="M-39 31v7m78-7v7m-68 10v7m58-7v7" class="qt-spool"/>`},
    trafoProprio: {name:'Transformador próprio', art:transformer},
    trafoDistribuidora: {name:'Transformador da distribuidora', art:transformer},
    gerador: {name:'Gerador próprio', art:`<path d="M-43 79h86v9h-86z" class="qt-pedestal"/>
      <rect x="-46" y="23" width="92" height="56" rx="7" class="qt-machine"/>
      <path d="M-34 39h34m-34 8h34m-34 8h34m-34 8h34" class="qt-edge"/>
      <rect x="12" y="34" width="25" height="20" rx="3" class="qt-display"/>
      <path d="M17 44q4-8 8 0t8 0" class="qt-display-wave"/><circle cx="24" cy="65" r="3" class="qt-pilot"/>`}
  };
  const loads = {
    generica: {name:'Equipamento', art:`<rect x="-42" y="21" width="84" height="65" rx="8" class="qt-machine"/>
      <rect x="-28" y="33" width="56" height="26" rx="4" class="qt-display"/>
      <path d="M-18 46q6-10 12 0t12 0t12 0" class="qt-display-wave"/>
      <circle cx="-16" cy="72" r="3" class="qt-pilot"/><path d="M-6 72h23" class="qt-edge"/>`},
    motor: {name:'Motor elétrico', art:`<path d="M-37 74v13h16V76m33-2v13h16V76M43 49h16v11H43" class="qt-pedestal"/>
      <path d="M-41 34q-13 0-13 22t13 22h78V34z" class="qt-machine"/>
      <ellipse cx="36" cy="56" rx="13" ry="22" class="qt-machine"/>
      <ellipse cx="37" cy="56" rx="7" ry="12" class="qt-pedestal"/>
      <rect x="-22" y="19" width="31" height="16" rx="3" class="qt-pedestal"/>
      <path d="M-42 42h60m-65 7h63m-63 8h63m-61 8h61m-58 6h61" class="qt-edge"/>`},
    iluminacao: {name:'Luminária', art:`<path d="M0 14v20" class="qt-edge"/><path d="M-23 35h46l17 25h-80z" class="qt-machine"/>
      <path d="M-24 63h48a24 9 0 0 1-48 0" class="qt-lens"/>
      <path d="M0 78v10m-15-12-5 9m35-9 5 9m-42-15-9 5m53-5 9 5" class="qt-light-rays"/>`},
    aquecimento: {name:'Aquecedor resistivo', art:`<rect x="-43" y="24" width="86" height="60" rx="7" class="qt-machine"/>
      <path d="M-31 61h7l7-20 10 26L4 41l10 26 10-26 7 20" class="qt-spool"/>
      <path d="M-28 75h56" class="qt-edge"/>`},
    painel: {name:'Painel de automação', art:`<rect x="-33" y="14" width="66" height="72" rx="5" class="qt-machine"/>
      <rect x="-21" y="25" width="42" height="23" rx="3" class="qt-display"/>
      <path d="M-15 38h6l5-5 6 8 6-4h7" class="qt-display-wave"/>
      <circle cx="-11" cy="60" r="4" class="qt-pilot"/><circle cx="2" cy="60" r="4" class="qt-lens"/>
      <path d="M-17 74h34" class="qt-edge"/>`}
  };
  const colors = ['#186f9d','#405b75','#177d6d'];

  function create(parent) {
    parent.innerHTML = `<div class="qt-scene-labels">
      <div><span data-source></span><strong data-voltage></strong></div>
      <div><span data-load></span><strong data-load-voltage></strong></div>
    </div>
    <svg viewBox="0 0 600 184" role="img" aria-label="Representação esquemática do circuito">
      <g class="qt-cables"></g>
      <g class="qt-device qt-source"></g>
      <g class="qt-device qt-load"></g>
    </svg>
    <div class="qt-scene-caption"><span data-system></span><strong data-length></strong><span data-current></span></div>
    <p class="qt-scene-note">Distância visual ilustrativa. A tensão na carga é estimada a partir da entrada nominal do trecho.</p>`;
    const svg = parent.querySelector('svg');
    const source = svg.querySelector('.qt-source');
    const loadNode = svg.querySelector('.qt-load');
    const lines = svg.querySelector('.qt-cables');
    const label = name => parent.querySelector(`[data-${name}]`);
    let config;
    const fmt = (n, digits = 2) => n.toLocaleString('pt-BR',{maximumFractionDigits:digits});
    return ({origin,load,system,wires,length,voltage,current,section,material,result}) => {
      const sourceInfo = supplies[origin], loadInfo = loads[load];
      const next = [origin,load,system].join('/');
      if(config !== next) {
        config = next;
        const terminals = wires.map((phase,i) => {
          const y = 110+i*18;
          return `<circle cy="${y}" r="4.3" class="qt-terminal"/><text y="${y+3.5}" x="0" text-anchor="middle" class="qt-phase">${phase}</text>`;
        }).join('');
        const block = sign => `<path d="M0 86v53h${sign*33}" class="qt-stem"/>
          <g transform="translate(${sign*45})">
            <rect x="-12" y="95" width="24" height="66" rx="5" class="qt-terminal-block"/>${terminals}
          </g>`;
        source.innerHTML = sourceInfo.art+block(1);
        loadNode.innerHTML = loadInfo.art+block(-1);
        lines.innerHTML = wires.map((_,i)=>`<g class="qt-wire-shift"><rect class="qt-live-wire" data-wire="${i}" x="0" y="${110+i*18}" width="100" height="5" fill="${colors[i]}"/></g>`).join('');
      }
      const distance = Number.isFinite(length) && length>0 ? length : 0;
      const gap = 225+230*Math.min(1,Math.log1p(distance/5)/Math.log1p(2000/5));
      const from = 300-gap/2, to = 300+gap/2;
      source.style.transform = `translateX(${from}px)`;
      loadNode.style.transform = `translateX(${to}px)`;
      lines.style.transform = `translateX(${from+45}px)`;
      const thickness = Number.isFinite(section) ? Math.min(9,3.3+Math.log2(1+section)*.72) : 5;
      lines.querySelectorAll('rect').forEach((wire,i)=>{
        wire.style.transform = `scaleX(${(gap-90)/100})`;
        wire.setAttribute('height',thickness);
        wire.setAttribute('y',110+i*18-thickness/2);
        wire.setAttribute('opacity',result ? '1' : '.45');
      });
      label('source').textContent = sourceInfo.name;
      label('load').textContent = loadInfo.name;
      label('voltage').textContent = Number.isFinite(voltage)&&voltage>0 ? fmt(voltage)+' V na entrada' : 'Tensão pendente';
      label('load-voltage').textContent = result?.loadVoltage != null ? fmt(result.loadVoltage)+' V estimados' : '—';
      label('length').textContent = distance>0 ? fmt(distance,3)+' m de ida' : 'Comprimento pendente';
      label('system').textContent = wires.join(' + ')+' · '+fmt(section)+' mm² '+(material==='aluminio'?'Al':'Cu');
      label('current').textContent = result && Number.isFinite(current) ? fmt(current)+' A' : '—';
      parent.dataset.origem = origin;
      parent.dataset.carga = load;
    };
  }
  return {create};
})();
