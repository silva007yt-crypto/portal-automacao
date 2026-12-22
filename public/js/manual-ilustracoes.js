const symbols = {
  file:'M5 2h9l5 5v15H5z M14 2v6h5 M8 12h8m-8 4h8',
  check:'m4 12 5 5L20 6',
  cable:'M2 16h4l3-8 4 12 3-8h6',
  panel:'M3 4h18v16H3z M6 8h12v6H6z M8 17h.1m4 0h.1m4 0h.1',
  scale:'M4 17h16l2 4H2z M7 17V9m10 8V9M4 9h16M12 9V4',
  load:'M12 2a6 6 0 0 0-4 10.5V16h8v-3.5A6 6 0 0 0 12 2Zm-3 18h6m-5-4h4',
  branch:'M5 4v16m0-8h10m-4-4 4 4-4 4m6-9h4m-4 10h4',
  settings:'M4 6h16M4 12h16M4 18h16 M8 4v4m8 2v4m-6 2v4',
  warning:'M12 3 2 21h20L12 3z m0 6v5m0 3h.1',
  compare:'M4 5h13m-4-4 4 4-4 4M20 19H7m4-4-4 4 4 4',
  excel:'M3 3h18v18H3z M3 9h18M3 15h18M9 3v18m6-18v18',
  search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0z',
  barrier:'M4 4h16v16H4z M8 4v16m8-16v16m-8-8h8'
};
const icon = (key,x,y) =>
  `<path class="manual-icon" transform="translate(${x} ${y})" d="${symbols[key]}"/>`;
const appear = (order,body) => `<g class="manual-appear" style="--manual-order:${order}">${body}</g>`;
const text = (x,y,label,cls='manual-text',anchor='start') =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${label}</text>`;
const arrow = (x,y,length) => `<path class="manual-arrow" d="M${x} ${y}h${length}m-6-6 6 6-6 6"/>`;
const highlight = (x,y,w,h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="manual-highlight"/>`;

function flow(cards, hint) {
  const nodes = cards.map(([glyph,label,detail],i)=>{
    const x = 22+165*i, center=x+73;
    return appear(i,`<rect x="${x}" y="66" width="146" height="130" rx="12" class="manual-card"/>
      <circle cx="${center}" cy="108" r="23" class="manual-tint"/>${icon(glyph,center-12,96)}
      ${text(center,151,label,'manual-title','middle')}${text(center,175,detail,'manual-small','middle')}`);
  }).join('');
  return nodes+appear(3,arrow(170,130,14)+arrow(335,130,14)+
    `<rect x="22" y="222" width="476" height="39" rx="9" class="manual-tint"/>
      ${text(260,247,hint,'manual-link','middle')}`);
}

function form(heading, rows, button) {
  const fields = rows.map(([label,value],i)=>{
    const y=68+i*45;
    return appear(i,`${text(42,y+18,label,'manual-small')}${highlight(241,y,231,30)}
      ${text(255,y+20,value,'manual-title')}`);
  }).join('');
  return `<rect x="22" y="18" width="476" height="246" rx="13" class="manual-card"/>
    <rect x="22" y="18" width="6" height="246" rx="3" fill="#0091D6"/>
    ${text(42,51,heading,'manual-heading')}${fields}
    ${appear(rows.length,`<rect x="42" y="211" width="210" height="34" rx="8" class="manual-action"/>
      ${text(147,233,button,'manual-white','middle')}`)}`;
}

function branch() {
  return appear(0,`<rect x="80" y="28" width="360" height="66" rx="12" class="manual-card"/>
    ${text(260,54,'Fabricação temporária','manual-title','middle')}
    ${text(260,77,'O produto pode seguir sem a modificação?','manual-small','middle')}`) +
    appear(1,`<path d="M260 94v23H144v22m116-22h116v22" class="manual-arrow"/>
      ${highlight(54,142,180,55)}${text(144,175,'Sim','manual-title','middle')}
      ${highlight(286,142,180,55)}${text(376,175,'Não','manual-title','middle')}`) +
    appear(2,`${text(144,227,'Perguntas do caso','manual-small','middle')}
      ${text(376,227,'Outro caminho','manual-small','middle')}
      ${text(260,260,'A resposta define a próxima etapa.','manual-link','middle')}`);
}

function circuit(voltage) {
  const cards = voltage
    ? [['panel','Alimentação','380 V'],['cable','Trecho','180 m'],['load','Motor','5,5 kW']]
    : [['panel','Indicador','Início do cabo'],['barrier','Barreira','Quando exigida'],['scale','Balança','Células de carga']];
  return flow(cards,voltage?'O cenário acompanha os valores enquanto você edita.':'Confira as distâncias e os cabos de cada trecho.');
}

function section() {
  const positions = [[201,135,22],[246,141,20],[284,125,16],[225,175,20],[268,177,18],[302,157,14]];
  return `<rect x="22" y="22" width="476" height="244" rx="13" class="manual-card"/>
    ${text(40,56,'Seção transversal','manual-heading')}
    <circle cx="250" cy="151" r="83" fill="#D3E9F7" stroke="#7697B0" stroke-width="2"/>
    <circle cx="250" cy="151" r="72" fill="#F6F9FC" stroke="#7697B0"/>
    ${positions.map(([cx,cy,r],i)=>appear(i,`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${['#0064A8','#52768F','#168675'][i%3]}"/>
      <circle cx="${cx}" cy="${cy}" r="${r*.42}" fill="#C78D54"/>`)).join('')}
    ${text(250,252,'Ocupação conferida no resultado do circuito','manual-small','middle')}`;
}

function differences() {
  const row = (y,name,oldQty,newQty,diff,remove,i)=>appear(i,
    `<rect x="28" y="${y-21}" width="464" height="34" rx="6" class="manual-tint"/>
    ${text(41,y,name)}${text(252,y,oldQty,'manual-text','middle')}${text(326,y,newQty,'manual-text','middle')}
    ${text(433,y,diff,remove?'manual-remove':'manual-add','middle')}`);
  return `<rect x="22" y="20" width="476" height="246" rx="13" class="manual-card"/>
    ${text(41,52,'Mudanças por código SAP','manual-heading')}
    ${text(41,86,'Material','manual-small')}${text(252,86,'Antes','manual-small','middle')}
    ${text(326,86,'Depois','manual-small','middle')}${text(433,86,'Diferença','manual-small','middle')}
    ${row(126,'Disjuntor','2','4','+2 un.',false,0)}
    ${row(170,'Cabo flexível','12,5','10','−2,5 m',true,1)}
    ${row(214,'Borne','10','10','Sem mudança',false,2)}
    ${text(41,248,'No resultado, aparecem os acréscimos e as reduções.','manual-small')}`;
}

const scenes = {flow,form,branch,circuit,section,differences};
export function illustration([scene,...args], label) {
  return `<svg class="manual-example" viewBox="0 0 520 282" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="518" height="280" rx="13" class="manual-background"/>
    ${scenes[scene](...args)}
  </svg>`;
}
