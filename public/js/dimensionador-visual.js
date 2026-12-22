/* Cortes esquemáticos: a disposição gráfica é independente da recomendação. */
window.DimensionadorVisual = (() => {
  const types = {
    galv: {name: 'Eletroduto galvanizado', finish: ['#e8eff4', '#8193a4', '#b7c6d2'], edge: '#54687b'},
    seal: {name: 'Sealtubo flexível', finish: ['#8796a5', '#293b4c', '#64798d'], edge: '#28394a'},
    pead: {name: 'Corrugado PEAD', finish: ['#738595', '#1c2b39', '#485c6f'], edge: '#1c2b39'},
    elc: {name: 'Eletrocalha / canaleta', finish: ['#ecf2f6', '#8199ad', '#bacbd8'], edge: '#577184'},
    prensacabo: {name: 'Prensa-cabo', finish: ['#e8eff4', '#8396a7', '#bdcad4'], edge: '#53687a'}
  };
  const cableColors = ['#11749f', '#10847f', '#455a84', '#456f9b', '#536c53'];
  const visualLimit = 24;
  let sequence = 0;

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);

  function arrangeCables(data, shape, shown) {
    if (!shown) return [];
    const samples = [];
    for (const cable of data.cables) {
      const copies = Math.min(shown - samples.length, cable.quantity);
      for (let i = 0; i < copies; i++) samples.push({diameter: cable.diameter, color: cableColors[samples.length % cableColors.length]});
      if (samples.length === shown) break;
    }
    if (shape === 'gland') return [{...samples[0], x: 0, y: 0, radius: 12}];

    // Use os diâmetros relativos. Acomode os maiores primeiro e procure apoio no fundo.
    samples.sort((a, b) => b.diameter - a.diameter);
    const largest = samples[0].diameter;
    const inside = (x, y, clearance) => shape === 'tray'
      ? Math.abs(x) + clearance <= 60 && y - clearance >= -39 && y + clearance <= 50
      : Math.hypot(x, y) + clearance <= 50;
    const offsets = Array.from({length: 121}, (_, index) =>
      index === 0 ? 0 : Math.ceil(index / 2) * (index % 2 === 0 ? 1 : -1));

    for (let maxRadius = 22; maxRadius >= 4; maxRadius *= .84) {
      const placed = [];
      for (const sample of samples) {
        const radius = Math.max(3, maxRadius * sample.diameter / largest);
        let center;
        for (let y = 50; y >= -50 && !center; y--) {
          const x = offsets.find(offset => inside(offset, y, radius + 1) &&
            placed.every(p => Math.hypot(p.x - offset, p.y - y) >= p.radius + radius + 1.25));
          if (x !== undefined) center = {x, y};
        }
        if (!center) break;
        placed.push({...sample, ...center, radius});
      }
      if (placed.length === shown) return placed;
    }
    return [];
  }

  function wallGradient(id, type, material) {
    const [light, shadow, mid] = material === 'Plástico'
      ? ['#8794a0', '#3d4a55', '#5c6b78'] : types[type].finish;
    return `<linearGradient id="${id}" x2="0%" y2="100%">
      <stop stop-color="${light}"/><stop offset=".54" stop-color="${mid}"/><stop offset="1" stop-color="${shadow}"/>
    </linearGradient>`;
  }

  function sideHousing(type, id) {
    const fill = `url(#${id}-metal)`;
    if (type === 'elc') {
      const slots = Array.from({length: 15}, (_, i) =>
        `<rect x="${43 + i * 29}" y="139" width="18" height="6" rx="3" fill="#657d91" stroke="#e1eaf1"/>`).join('');
      return `<path d="M30 136H486V142Q486 150 477 150H39Q30 150 30 142Z" fill="${fill}" stroke="#607b91" stroke-width="1.5"/>
        <path d="M33 138H483M34 147H482" stroke="#f0f6fa"/>${slots}
        <path d="M30 108H43M473 108H486M30 108V141M486 108V141" stroke="#607b91" stroke-width="2"/>`;
    }
    if (type === 'prensacabo') {
      const threads = Array.from({length: 10}, (_, i) =>
        `<path d="M${374 + i * 10} 44l-4 8m0 78 4 8" stroke="#51677a" stroke-width="1.7"/>`).join('');
      return `<g fill="${fill}" stroke="#53687a" stroke-width="1.4">
        <path d="M30 61L48 48H129L151 32H187L202 26H307L320 35H360V44H480L486 52V68H30Z"/>
        <path d="M30 108L48 119H129L151 136H187L202 144H307L320 135H360V138H480L486 130V104H30Z"/>
        <path d="M151 32V65M187 32V65M202 26V61M307 26V65M320 35V67M360 35V68
          M151 106V136M187 106V136M202 105V144M307 107V144M320 107V135M360 104V138" fill="none"/>
      </g>${threads}
      <path d="M111 68h75l-14 6h-50Zm0 36h75l-14-6h-50Z" fill="#354455"/>
      <path d="M90 55v11m14-11v11m-14 42v10m14-10v10" stroke="#51677a" stroke-width="3"/>`;
    }
    const flexible = type !== 'galv';
    const outerEdge = types[type].edge;
    let detail;
    if (flexible) {
      const pitch = type === 'pead' ? 21 : 13;
      const count = Math.floor(448 / pitch);
      detail = Array.from({length: count}, (_, i) => {
        const x = 36 + i * pitch;
        if (type === 'pead') {
          return `<path d="M${x} 31q3-11 7-11h6q4 0 6 11M${x} 141q3 11 7 11h6q4 0 6-11" fill="${fill}" stroke="${outerEdge}" stroke-width="1.4"/>
            <path d="M${x + 5} 25h8m-8 122h8" stroke="#a6b6c4" opacity=".7"/>`;
        }
        return `<path d="M${x} 25l5 12m-5 98 5 12" stroke="#253545" stroke-width="2.8"/>
          <path d="M${x + 3} 25l5 12m-5 98 5 12" stroke="#bac7d1" opacity=".8"/>`;
      }).join('');
    } else {
      detail = `<path d="M31 26H485M31 146H485" stroke="#f7fbff" opacity=".8"/>` +
        Array.from({length: 5}, (_, i) => {
          const left = 35 + i * 6, right = 451 + i * 6;
          return `<path d="M${left} 23l3 11M${left} 138l3 11M${right} 23l3 11M${right} 138l3 11" stroke="#718697"/>`;
        }).join('');
    }
    const top = type === 'pead' ? 31 : 23;
    const bottom = type === 'pead' ? 141 : 149;
    return `<path d="M30 ${top}H486V36H30ZM30 136H486V${bottom}H30Z" fill="${fill}" stroke="${outerEdge}" stroke-width="1.4"/>
      ${detail}<path d="M30 36H486M30 136H486" stroke="${outerEdge}" stroke-width="1.6"/>`;
  }

  function sectionHousing(shape, type, id) {
    const fill = `url(#${id}-metal)`;
    if (shape === 'tray') {
      return `<path d="M20 46h18v8H28v82h120V54h-10v-8h18v94q0 4-4 4H24q-4 0-4-4Z" fill="${fill}" stroke="#607b91" stroke-width="1.3"/>
        <path d="M24 53v84h128V53" fill="none" stroke="#e5edf4"/>`;
    }
    if (shape === 'gland') {
      return `<path d="M55 31h66l32 55-32 55H55L23 86Z" fill="${fill}" stroke="#53687a" stroke-width="1.6"/>
        <circle cx="88" cy="86" r="46" fill="none" stroke="#7f94a6" stroke-width="3"/>
        <circle cx="88" cy="86" r="25" fill="#344657" stroke="#a5b5c2" stroke-width="2"/>
        <circle cx="88" cy="86" r="17" fill="#dbe5ec" stroke="#1d2d3a" stroke-width="2"/>`;
    }
    const edge = types[type].edge;
    return `<circle cx="88" cy="86" r="61" fill="${fill}" stroke="${edge}" stroke-width="1.7"/>
      <circle cx="88" cy="86" r="57" fill="none" stroke="${type === 'galv' ? '#f6fbff' : '#a8bbc9'}" stroke-width="${type === 'seal' ? 2 : 1}"/>
      <circle cx="88" cy="86" r="50" fill="#e9f0f6" stroke="${edge}" stroke-width="1.6"/>`;
  }

  function drawing(type, data, cables, shape) {
    const id = 'dv-' + (++sequence);
    const lengthOpening = shape === 'tray' ? '<rect x="30" y="46" width="456" height="90"/>'
      : shape === 'gland' ? '<rect x="30" y="68" width="456" height="36"/>'
      : '<rect x="30" y="36" width="456" height="100"/>';
    const sectionOpening = shape === 'tray' ? '<rect x="28" y="46" width="120" height="90"/>'
      : `<circle cx="88" cy="86" r="${shape === 'gland' ? 16 : 50}"/>`;

    const longitudinal = [...cables].sort((a, b) => a.x - b.x).map(cable => {
      const {color, radius} = cable;
      const y = 86 + cable.y;
      return `<path class="dv-cable" d="M30 ${y}H486" stroke="${color}" stroke-width="${2 * radius}"/>
        <path d="M30 ${y - radius * .48}H486" stroke="white" opacity=".25" stroke-width="${radius * .28}"/>
        <path d="M30 ${y + radius * .75}H486" stroke="#172b39" opacity=".35" stroke-width="${radius * .24}"/>`;
    }).join('');
    const cross = cables.map(({x, y, radius, color}) =>
      `<g class="dv-section-cable"><circle cx="${88 + x}" cy="${86 + y}" r="${radius}" fill="${color}" stroke="#314b5d" stroke-width=".8"/>
        <circle cx="${88 + x}" cy="${86 + y}" r="${radius * .61}" fill="#e8edf1" stroke="#314b5d" stroke-width=".6"/>
        <circle cx="${88 + x}" cy="${86 + y}" r="${radius * .34}" fill="#b5753e"/>
        <circle cx="${88 + x - radius * .09}" cy="${86 + y - radius * .09}" r="${radius * .12}" fill="#efd0a7"/></g>`).join('');

    return `<figure class="dv-length">
    <dimensionador-modelo>
      <div class="dv-stage">
        <canvas tabindex="0" aria-label="Modelo 3D de ${types[type].name}. Arraste para girar ou use as setas do teclado."></canvas>
      </div>
      <div class="dv-model-controls">
        <span class="dv-model-caption">Vista 3D em corte <small>Arraste para girar</small></span>
        <button type="button" class="dv-reset-view" title="Restaurar ângulo inicial">Restaurar vista</button>
      </div>
    </dimensionador-modelo>
    <div class="dv-flat"><svg viewBox="0 0 516 172" role="img" aria-label="Corte longitudinal de ${types[type].name}">
      <defs>${wallGradient(id + '-metal', type, data.material)}
        <clipPath id="${id}-opening">${lengthOpening}</clipPath>
        <clipPath id="${id}-feed"><rect class="dv-feed" x="30" width="456" height="172"/></clipPath>
      </defs>
      <g clip-path="url(#${id}-opening)">
        <rect x="30" width="456" height="172" fill="${shape === 'tray' ? '#eff4f8' : '#dfe8ef'}"/>
        <path d="M30 86H486" stroke="#91a8ba" stroke-dasharray="4 6" opacity=".65"/>
        <g clip-path="url(#${id}-feed)">${longitudinal}</g>
      </g>
      ${sideHousing(type, id)}
    </svg><figcaption>Corte longitudinal</figcaption></div></figure>
    <figure class="dv-cross"><svg viewBox="0 0 176 172" role="img" aria-label="Seção transversal, ${cables.length} cabos ilustrados">
      <defs>${wallGradient(id + '-face', type, data.material)}<clipPath id="${id}-cross">${sectionOpening}</clipPath></defs>
      ${sectionHousing(shape, type, id + '-face')}
      <g clip-path="url(#${id}-cross)">${cross}</g>
    </svg><figcaption>Seção transversal</figcaption></figure>`;
  }

  function render(target, data) {
    if (!target) return;
    const count = data.count || 0;
    const type = data.type;
    const shape = type === 'elc' ? 'tray' : type === 'prensacabo' ? 'gland' : 'round';
    const cables = arrangeCables(data, shape, Math.min(visualLimit, count));
    target.className = 'dv-panel';
    target.dataset.type = type;
    target.dataset.count = count;
    target.innerHTML = `<div class="dv-head">
      <div class="dv-heading">Visualização da instalação<small>${count ? 'Passagem dos cabos' : 'Escolha o tipo, informe os cabos e clique em Calcular'}</small></div>
      <button type="button" class="dv-replay" ${count ? '' : 'disabled'} aria-label="Repetir animação dos cabos">↻ Repetir</button>
    </div>
    <div class="dv-content">
      <div class="dv-drawing">${drawing(type, data, cables, shape)}</div>
      <div class="dv-details">
        <div class="dv-type">${types[type].name}</div>
        <div class="dv-count">${count || '—'} <small>${count === 1 ? 'cabo' : 'cabos'}</small></div>
        <p class="dv-model ${data.warning ? 'dv-alert' : ''}">${count ? (type === 'prensacabo' ? 'Modelo selecionado' : 'Dimensão recomendada') : 'Aguardando cálculo'}
          ${count ? `<strong>${escape(data.model || 'Sem opção compatível')}</strong>` : ''}</p>
        ${data.occupancy != null ? `<p class="dv-model">Ocupação: ${escape(data.occupancy)}%</p>` : ''}
      </div>
    </div>
    <p class="dv-note">Vistas ilustrativas, sem escala. Para dimensionar, use as medidas e a taxa de ocupação do resultado.${count > visualLimit ? ' Exibindo ' + visualLimit + ' de ' + count + ' cabos.' : ''}</p>`;
    const scene = target.querySelector('dimensionador-modelo');
    scene.setModel?.(type, data.material, cables);
    target.querySelector('.dv-replay').addEventListener('click', () => {
      if (scene.dataset.ready) scene.play();
      for (const animation of target.querySelector('.dv-drawing').getAnimations({subtree:true})) {
        animation.currentTime = 0;
        animation.play();
      }
    });
  }
  return {render};
})();
