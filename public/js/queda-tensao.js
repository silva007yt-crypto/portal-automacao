/* Estimativa em regime permanente para condutores isolados de instalações fixas. */
(() => {
  // Resistências máximas CC a 20 °C (Ω/km), IEC 60228: cobre classe 5 sem estanhamento e alumínio classe 2.
  const conductors = {
    cobre: {
      label: 'Cobre classe 5, sem estanhamento',
      alpha: .00393,
      r20: {0.5:39, 0.75:26, 1:19.5, 1.5:13.3, 2.5:7.98, 4:4.95, 6:3.3, 10:1.91, 16:1.21, 25:.780, 35:.554, 50:.386, 70:.272, 95:.206, 120:.161, 150:.129, 185:.106, 240:.0801}
    },
    aluminio: {
      label: 'Alumínio classe 2',
      alpha: .00403,
      r20: {16:1.91, 25:1.20, 35:.868, 50:.641, 70:.443, 95:.320, 120:.253, 150:.206, 185:.164, 240:.125}
    }
  };
  const systems = {
    mono: {factor:2, wires:['F','N']},
    bi: {factor:2, wires:['F1','F2']},
    tri: {factor:Math.sqrt(3), wires:['F1','F2','F3']}
  };
  const totalLimit = {rede:5, trafoProprio:7, trafoDistribuidora:7, gerador:7};
  const copperMinimum = {forca:2.5, luz:1.5, controle:.5};
  const fmt = (number, digits = 2) => number.toLocaleString('pt-BR', {maximumFractionDigits:digits});
  const within = (value, limit) => value <= limit + 1e-10;
  const sections = material => Object.keys(conductors[material].r20).map(Number).sort((a,b)=>a-b);

  function installationMinimum({material, use, alProfile, origin}) {
    if (material === 'cobre') return {minimum:copperMinimum[use]};
    if (use === 'controle') return {restriction:'A Tabela 47 não indica seção de alumínio para sinalização e controle.'};
    if (alProfile === 'industrial' && ['trafoProprio','gerador'].includes(origin)) return {minimum:16};
    if (alProfile === 'comercial') return {minimum:50};
    if (alProfile === 'industrial') {
      return {restriction:'Para alumínio em indústria, informe alimentação por transformação própria a partir da rede de alta tensão ou fonte própria, conforme 6.2.3.8.1.'};
    }
    return {restriction:'Confirme o enquadramento do alumínio antes de obter uma seção nominal, conforme 6.2.3.8.'};
  }

  function calculate(input) {
    const {material, system, length, voltage, fp, temperature, reactance, section, role, origin, reserved, target, use} = input;
    const conductor = conductors[material];
    const network = systems[system];
    const {activePower} = input;
    const powerFactor = system === 'tri' ? Math.sqrt(3) : 1;
    const current = activePower == null ? input.current : activePower*1000/(voltage*fp*powerFactor);
    const numbers = [length,current,voltage,fp,temperature,reactance,section,reserved];
    if (!conductor || !network || !Object.hasOwn(conductor.r20,section) || !Object.hasOwn(totalLimit,origin) ||
        !Object.hasOwn(copperMinimum,use) || !['terminal','alimentador'].includes(role) ||
        numbers.some(n=>!Number.isFinite(n)) || length<=0 || current<=0 || voltage<=0 || voltage>1000 ||
        fp<=0 || fp>1 || temperature<20 || temperature>90 || reactance<0 ||
        reserved<0 || reserved>100 || (target!=null && (!Number.isFinite(target) || target<=0 || target>100))) {
      return {error:'Confira os parâmetros do trecho e os limites informados.'};
    }
    const overallLimit = totalLimit[origin];
    const available = Math.max(0,overallLimit-reserved);
    const limit = Math.min(available,role === 'terminal' ? 4 : overallLimit,target ?? overallLimit);
    const temperatureFactor = 1 + conductor.alpha*(temperature-20);
    const resistance = size => conductor.r20[size]*temperatureFactor;
    const sine = Math.sqrt(Math.max(0,1-fp*fp));
    const voltsPerKm = size => network.factor*current*(resistance(size)*fp+reactance*sine);
    const dropFor = size => voltsPerKm(size)*length/1000;
    const drop = dropFor(section);
    const percent = drop/voltage*100;
    if (!Number.isFinite(percent)) return {error:'Os valores excedem a faixa de cálculo.'};

    const {minimum,restriction} = installationMinimum(input);
    const meetsDrop = limit>0 && within(percent,limit);
    const meetsMinimum = minimum!=null && section>=minimum;
    const byDrop = limit>0 ? sections(material).find(size=>within(dropFor(size)/voltage*100,limit)) : undefined;
    const nominal = minimum!=null && byDrop!=null ? Math.max(minimum,byDrop) : undefined;
    return {
      current, drop, percent, overallLimit, limit, total:reserved+percent, nominal, byDrop, minimum, restriction,
      meetsDrop, meetsMinimum, maxLength:limit>0 ? voltage*limit*10/voltsPerKm(section) : 0,
      resistance:resistance(section), reference:conductor.label, wires:network.wires,
      loadVoltage:drop<voltage ? voltage-drop : null
    };
  }

  function dropMeter(result) {
    const status = result.meetsDrop ? 'Dentro do limite de queda' : result.limit>0 ? 'Queda acima do limite' : 'Sem margem de queda';
    const scale = Math.max(result.percent,result.limit,1e-9);
    const width = 100*(result.percent/scale);
    const marker = 100*(result.limit/scale);
    return `<div class="qt-meter ${result.meetsDrop?'':'qt-over'}" aria-hidden="true">
        <span style="--qt-fill:${width}%"></span><i style="left:${marker}%"></i>
      </div>
      <div class="qt-meter-labels"><strong>${status}</strong><span>Limite do trecho ${fmt(result.limit,3)}%</span></div>`;
  }

  function sectionDiagram(input, result) {
    const sizes = result.nominal==null ? [input.section] : [input.section,result.nominal];
    const biggest = Math.max(...sizes);
    const core = input.material === 'aluminio' ? '#a9b4bf' : '#ce8b50';
    const sectionsSvg = sizes.map((size,i)=>{
      const r = 31*Math.sqrt(size/biggest);
      const x = sizes.length===1 ? 90 : 45+i*90;
      return `<g class="qt-section-core"><circle cx="${x}" cy="43" r="${r+3.5}" fill="${i?'#077ba9':'#49657e'}"/>
        <circle cx="${x}" cy="43" r="${r}" fill="${core}" stroke="#fff" stroke-width="1"/></g>
        <text x="${x}" y="91" text-anchor="middle">${fmt(size)} mm²</text>`;
    }).join('');
    return `<figure class="qt-sections">
      <figcaption>Seção do condutor</figcaption>
      <svg viewBox="0 0 180 99" role="img" aria-label="Comparação ilustrativa das áreas nominais">${sectionsSvg}</svg>
      <div class="qt-section-labels"><span>Informada</span>${result.nominal==null?'':'<span>Mínima pelos critérios avaliados</span>'}</div>
    </figure>`;
  }

  function render(target, summary, input, result) {
    const methodOpen = target.querySelector('.qt-method')?.open;
    const row = (label,value) => `<div class="queda-row"><span class="queda-key">${label}</span><span class="queda-val">${value}</span></div>`;
    const sectionText = result.nominal!=null ? fmt(result.nominal)+' mm²'
      : result.limit<=0 ? 'Sem margem de queda'
      : result.restriction ? 'Enquadramento necessário' : 'Nenhuma até 240 mm²';
    const sectionStatus = result.restriction ? result.restriction
      : result.meetsMinimum ? 'A seção informada atende ao mínimo aplicável.'
      : 'A seção informada está abaixo do mínimo aplicável.';
    summary.innerHTML = `<div class="qt-summary">
      <div><span>Queda no trecho</span><strong class="${result.meetsDrop?'':'qt-bad'}">${fmt(result.percent,3)}%</strong><small>${fmt(result.drop,3)} V</small></div>
      <div><span>Queda total com os demais trechos</span><strong>${fmt(result.total,3)}%</strong><small>Limite da instalação ${result.overallLimit}%</small></div>
      <div><span>Menor seção nominal pelos critérios avaliados</span><strong>${sectionText}</strong><small>${result.nominal!=null?'Queda de tensão e seção mínima':''}</small></div>
    </div>${dropMeter(result)}`;
    target.innerHTML = `<div class="qt-visual">${sectionDiagram(input,result)}
    <div class="queda-result qt-details">
      ${row('Seção mínima por utilização',result.minimum==null?'—':fmt(result.minimum)+' mm²')}
      ${row('Menor seção da tabela pela queda',result.byDrop==null?'—':fmt(result.byDrop)+' mm²')}
      ${row('Comprimento máximo com '+fmt(input.section)+' mm²',result.maxLength>0?fmt(result.maxLength,3)+' m':'—')}
      ${row('Resistência estimada do condutor',fmt(result.resistance,4)+' Ω/km a '+fmt(input.temperature)+' °C')}
    </div></div>
    <p class="qt-scope ${result.meetsMinimum?'':'qt-bad'}">${sectionStatus}</p>
    ${result.loadVoltage==null?'<p class="qt-scope qt-bad">A queda estimada é da ordem da tensão de entrada. Revise o circuito e use um cálculo detalhado.</p>':''}
    <p class="qt-scope">Estimativa para corrente alternada em regime permanente, com carga resistiva ou indutiva. Para definir a seção final, verifique também a capacidade de corrente, o método de instalação, o agrupamento, o curto-circuito e as proteções.</p>
    <details class="qt-method" ${methodOpen?'open':''}><summary>Como o resultado é calculado</summary>
      <p>ΔV = k × I × L × (R × cos φ + X × sen φ), com L em km. O fator k vale 2 em fase–neutro ou fase–fase e √3 no trifásico equilibrado. A resistência de referência é corrigida para a temperatura do condutor.</p>
      <p>Ao informar potência elétrica, a corrente de projeto é estimada com I = 1.000 × P ÷ (U × cos φ), incluindo √3 no denominador em sistemas trifásicos equilibrados. P está em kW.</p>
      <p>Referência de resistência a 20 °C: ${result.reference} (IEC 60228). Use os dados do fabricante para o cabo e o arranjo reais. A tensão na carga supõe a tensão nominal no início do trecho; a visualização não representa a instalação em escala.</p>
      <p>A NBR 5410 limita os circuitos terminais a 4% e a queda total a 5% ou 7% conforme a alimentação. Esta aba usa os limites gerais, sem aplicar o acréscimo previsto para casos específicos de linhas principais acima de 100 m. A partida de motores exige uma análise própria.</p>
    </details>`;
  }

  function install() {
    const form = document.getElementById('queda-form');
    if (!form) return;
    const field = name => document.getElementById('q-'+name);
    const value = name => field(name).value;
    const number = name => field(name).valueAsNumber;
    const resultCard = document.getElementById('res-queda');
    const target = document.getElementById('queda-detalhes');
    const error = document.getElementById('queda-erro');
    const refreshSections = () => {
      const selected = Number(value('secao'));
      const sizes = sections(value('material'));
      field('secao').replaceChildren(...sizes.map(size=>new Option(fmt(size)+' mm²',String(size))));
      field('secao').value = String(sizes.includes(selected) ? selected : sizes.find(size=>size>=selected) ?? sizes[0]);
      const aluminum = value('material') === 'aluminio';
      document.getElementById('queda-aluminio').hidden = !aluminum;
      field('al-perfil').disabled = !aluminum;
    };
    const showCircuit = window.QuedaCenario.create(document.getElementById('queda-simulacao'));
    const summary = document.getElementById('queda-resumo');
    let frame = 0;
    let lastLoad = value('carga');
    let fpWasEdited = false;
    const exampleFp = {generica:1,motor:.85,iluminacao:.95,aquecimento:1,painel:.90};

    function refreshLoad() {
      const usePower = value('modo-carga') === 'potencia';
      document.getElementById('queda-entrada-corrente').hidden = usePower;
      document.getElementById('queda-entrada-potencia').hidden = !usePower;
      field('corrente').disabled = usePower;
      field('potencia').disabled = !usePower;
      const load = value('carga');
      if (load !== lastLoad) {
        lastLoad = load;
        if (!fpWasEdited) field('fp').value = String(exampleFp[load]);
      }
      const hint = load === 'generica' || fpWasEdited
        ? 'Use o fator de potência do equipamento.'
        : 'Valor de exemplo para simulação. Ajuste com o fator de potência do equipamento.';
      document.getElementById('queda-fp-info').textContent = hint;
    }

    function recalculate() {
      frame = 0;
      const input = {
        material:value('material'), system:value('sistema'), section:Number(value('secao')),
        length:number('comp'), current:number('corrente'), voltage:number('tensao'), fp:number('fp'),
        activePower:field('potencia').disabled ? null : number('potencia'),
        temperature:number('temp'), reactance:number('reatancia'), reserved:number('outros'),
        target:value('maxqueda')==='' ? null : number('maxqueda'), use:value('uso'),
        role:value('tipo-trecho'), origin:value('origem'), alProfile:value('al-perfil')
      };
      const calculation = calculate(input);
      const result = form.matches(':valid') && !calculation.error ? calculation : null;
      showCircuit({...input,load:value('carga'),wires:systems[input.system].wires,current:result?.current,result});
      if (result) {
        error.textContent = '';
        render(target,summary,input,result);
      } else {
        summary.replaceChildren();
        error.textContent = 'Confira os campos do circuito para atualizar o resultado.';
      }
      resultCard.hidden = !result;
    }

    function onEdit(event) {
      if (event.target === field('fp')) fpWasEdited = true;
      if (event.target === field('material')) refreshSections();
      refreshLoad();
      if (!frame) frame = requestAnimationFrame(recalculate);
    }
    form.addEventListener('input',onEdit);
    form.addEventListener('change',onEdit);
    form.addEventListener('submit',event=>event.preventDefault());
    refreshLoad();
    refreshSections();
    recalculate();
  }

  if (typeof document !== 'undefined') install();
  if (typeof module !== 'undefined') module.exports = {calculate};
})();
