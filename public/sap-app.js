
// =====================================================================
//  TOAST
// =====================================================================
function toast(tipo,titulo,msg,dur=4000){
  const dialog=document.getElementById("produtoDialog");
  const dialogAberto=dialog&&(dialog.open||(typeof dialog.hasAttribute==="function"&&dialog.hasAttribute("open")));
  const c=(dialogAberto&&document.getElementById("dialogToastContainer"))||document.getElementById("toastContainer");
  const el=document.createElement('div');
  el.className='toast '+tipo;
  el.setAttribute('role',tipo==='err'?'alert':'status');
  el.innerHTML='<div class="toast-body"><div class="toast-title">'+titulo+'</div><div class="toast-msg">'+msg+'</div></div><button class="toast-close" aria-label="Fechar">&times;</button>';
  el.querySelector('.toast-close').onclick=()=>el.remove();
  c.appendChild(el);
  if(dur>0)setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),300);},dur);
}

// =====================================================================
//  AJUDA E MANUAL FUNCIONAL
// =====================================================================
const TOTAL_ETAPAS_AJUDA=8;
let etapaAjudaAtual=1;
function ajudaEstaAberta(){
  const dialog=document.getElementById("ajudaDialog");
  return Boolean(dialog&&(dialog.open||(typeof dialog.hasAttribute==="function"&&dialog.hasAttribute("open"))));
}
function mostrarEtapaAjuda(etapa){
  const numero=Math.min(TOTAL_ETAPAS_AJUDA,Math.max(1,Number(etapa)||1));
  etapaAjudaAtual=numero;
  document.querySelectorAll("[data-help-step]").forEach(secao=>{
    const ativa=Number(secao.dataset.helpStep)===numero;
    secao.hidden=!ativa;
    secao.setAttribute("aria-hidden",ativa?"false":"true");
  });
  const controle=document.getElementById("ajudaControle");
  const contador=document.getElementById("ajudaContador");
  const progresso=document.getElementById("ajudaProgresso");
  const anterior=document.getElementById("ajudaAnterior");
  const proxima=document.getElementById("ajudaProxima");
  if(controle)controle.value=String(numero);
  if(contador)contador.textContent=numero+" / "+TOTAL_ETAPAS_AJUDA;
  if(progresso)progresso.style.width=(numero/TOTAL_ETAPAS_AJUDA*100)+"%";
  if(anterior)anterior.disabled=numero===1;
  if(proxima)proxima.textContent=numero===TOTAL_ETAPAS_AJUDA?"Concluir":"Próxima";
  const conteudo=document.getElementById("ajudaConteudo");
  if(conteudo)conteudo.scrollTop=0;
}
function abrirAjuda(){
  const dialog=document.getElementById("ajudaDialog");
  if(!dialog)return;
  mostrarEtapaAjuda(1);
  if(!ajudaEstaAberta()){
    if(typeof dialog.showModal==="function")dialog.showModal();
    else dialog.setAttribute("open","");
  }
  const fechar=dialog.querySelector(".help-close");
  if(fechar&&typeof fechar.focus==="function")fechar.focus();
}
function fecharAjuda(){
  const dialog=document.getElementById("ajudaDialog");
  if(!dialog)return;
  if(typeof dialog.close==="function"&&dialog.open)dialog.close();
  else dialog.removeAttribute("open");
  const botao=document.getElementById("botaoAjuda");
  if(botao&&typeof botao.focus==="function")botao.focus();
}
function moverAjuda(direcao){
  if(direcao>0&&etapaAjudaAtual===TOTAL_ETAPAS_AJUDA){fecharAjuda();return;}
  mostrarEtapaAjuda(etapaAjudaAtual+Number(direcao||0));
}
function fecharAjudaAoClicarFora(evento){
  if(evento&&evento.target===document.getElementById("ajudaDialog"))fecharAjuda();
}
if(typeof document.addEventListener==="function"){
  document.addEventListener("keydown",evento=>{
    if(!ajudaEstaAberta())return;
    if(evento.key==="ArrowLeft"){evento.preventDefault();moverAjuda(-1);}
    if(evento.key==="ArrowRight"){evento.preventDefault();moverAjuda(1);}
  });
}

// =====================================================================
//  ALINHAMENTO DE ROTULOS EM GRADES
// =====================================================================
let frameAlinhamentoRotulos=0;
function alinharRotulosCampos(raiz=document){
  if(!raiz||typeof raiz.querySelectorAll!=="function")return;
  const grades=[];
  if(typeof raiz.matches==="function"&&raiz.matches(".field-grid"))grades.push(raiz);
  raiz.querySelectorAll(".field-grid").forEach(grade=>grades.push(grade));
  grades.forEach(grade=>{
    const campos=Array.from(grade.children).filter(campo=>campo.classList&&campo.classList.contains("field")&&!campo.hidden);
    const rotulos=campos.map(campo=>Array.from(campo.children).find(filho=>filho.tagName==="LABEL")).filter(Boolean);
    rotulos.forEach(rotulo=>{rotulo.style.minHeight="";});
    const linhas=new Map();
    campos.forEach(campo=>{
      const rotulo=Array.from(campo.children).find(filho=>filho.tagName==="LABEL");if(!rotulo)return;
      const topo=Math.round(campo.getBoundingClientRect().top);
      if(!linhas.has(topo))linhas.set(topo,[]);
      linhas.get(topo).push(rotulo);
    });
    linhas.forEach(linha=>{
      const maior=Math.max(18,...linha.map(rotulo=>Math.ceil(rotulo.getBoundingClientRect().height)));
      linha.forEach(rotulo=>{rotulo.style.minHeight=maior+"px";});
    });
  });
}
function agendarAlinhamentoRotulos(raiz=document){
  const executar=()=>{frameAlinhamentoRotulos=0;alinharRotulosCampos(raiz);};
  if(typeof requestAnimationFrame==="function"){
    if(frameAlinhamentoRotulos&&typeof cancelAnimationFrame==="function")cancelAnimationFrame(frameAlinhamentoRotulos);
    frameAlinhamentoRotulos=requestAnimationFrame(executar);
  }else setTimeout(executar,0);
}

// =====================================================================
//  GRUPOS
// =====================================================================
const GRUPOS={
  disjuntor:{nome:"Disjuntor",matkl:"ELE-DISJ",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"SCHNEIDER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"A9F74325",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ","KIT"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,185",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,ex:"Minidisjuntor",tipo:"select",ops:["Minidisjuntor","Disjuntor Caixa Moldada","Disjuntor Motor","Disjuntor de Caixa Aberta","Disjuntor Residual (DR)"]},
    {id:"polos",label:"Nr de Polos",req:true,ex:"3P",tipo:"select",ops:["1P","2P","3P","3P+N","4P"]},
    {id:"corrente",label:"Corrente Nominal In (A)",req:true,ex:"25",tipo:"text"},
    {id:"curva",label:"Curva de Disparo",req:true,ex:"C",tipo:"select",ops:["B","C","D","K","Z","Ajustavel"]},
    {id:"tensao",label:"Tensão Max. de Operação (V)",req:true,ex:"400",tipo:"select",ops:["127","220","230","380","400","440","500","600","690"]},
    {id:"ruptura",label:"Capacidade de Ruptura (kA)",req:true,ex:"10",tipo:"select",ops:["4,5","6","10","15","25","36","50","70"]},
    {id:"frequencia",label:"Frequência (Hz)",req:false,ex:"60",tipo:"select",ops:["50 Hz","60 Hz","50/60 Hz"]},
    {id:"montagem",label:"Tipo de Montagem",req:false,ex:"Trilho DIN 35",tipo:"select",ops:["Trilho DIN 35","Painel / Fixo","Plug-in"]},
    {id:"conexao",label:"Tipo de Conexão",req:false,ex:"Parafuso",tipo:"select",ops:["Parafuso","Borne","Push-in","EverLink"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,ex:"IP20",tipo:"select",ops:["IP20","IP40","IP55","IP65"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60947-2 / NBR 5361",tipo:"text"},
    {id:"areaClass",label:"Área Classificada?",req:false,tipo:"select",ops:["","Não","Sim"]},
    {id:"altura",label:"Altura (mm)",req:false,ex:"83",tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,ex:"77",tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,ex:"18",tipo:"text"}
  ]},
  rele:{nome:"Relé",matkl:"ELE-RELÉ",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PHOENIX CONTACT",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"2966170",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ","KIT"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,050",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,ex:"Relé Miniatura",tipo:"select",ops:["Relé Miniatura","Relé de Potência","Relé Temporizado","Relé de Interface","Relé Acoplador"]},
    {id:"tensaoBobina",label:"Tensão da Bobina (V)",req:true,ex:"24",tipo:"text"},
    {id:"sinalBobina",label:"Sinal da Bobina",req:true,tipo:"select",ops:["DC","AC","DC/AC"]},
    {id:"contatosNA",label:"Nr Contatos NA (Norm. Aberto)",req:true,ex:"2",tipo:"select",ops:["0","1","2","3","4"]},
    {id:"contatosNF",label:"Nr Contatos NF (Norm. Fechado)",req:true,ex:"2",tipo:"select",ops:["0","1","2","3","4"]},
    {id:"corrContatos",label:"Corrente Max. Contatos (A)",req:true,ex:"6",tipo:"text"},
    {id:"tensContatos",label:"Tensão Max. Contatos (V)",req:false,ex:"250",tipo:"text"},
    {id:"montagem",label:"Montagem",req:false,tipo:"select",ops:["Trilho DIN","Soquete/Base","Painel","Plug-in"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 61810",tipo:"text"},
    {id:"areaClass",label:"Área Classificada?",req:false,tipo:"select",ops:["","Não","Sim"]},
    {id:"altura",label:"Altura (mm)",req:false,ex:"84",tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,ex:"37",tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,ex:"76",tipo:"text"}
  ]},
  borne:{nome:"Borne / Terminal",matkl:"ELE-BORN",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PHOENIX CONTACT",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"3044102",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ","KIT","CX"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,010",tipo:"text"},
    {id:"secao",label:"Seção do Condutor (mm2)",req:true,ex:"2,5",tipo:"text"},
    {id:"corrente",label:"Corrente Nominal (A)",req:true,ex:"17,5",tipo:"text"},
    {id:"tensao",label:"Tensão Nominal (V)",req:true,ex:"500",tipo:"text"},
    {id:"conexao",label:"Tipo de Conexão",req:true,tipo:"select",ops:["Parafuso","Push-in","Mola (Spring)","Crimpagem"]},
    {id:"cor",label:"Cor",req:true,tipo:"select",ops:["Cinza","Azul","Verde","Verde/Amarelo (PE)","Amarelo","Vermelho","Laranja","Preto","Branco"]},
    {id:"largura",label:"Largura (mm)",req:false,ex:"5,2",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,ex:"47",tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,ex:"44",tipo:"text"},
    {id:"tipoEspecial",label:"Tipo Especial",req:false,tipo:"select",ops:["","Borne Simples","Borne Duplo","Borne de Terra (PE)","Borne de Neutro","Borne Seccionavel","Borne com Fusivel","Borne com Diodo","Tampa/Separador"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60947-7-1",tipo:"text"}
  ]},
  transformador:{nome:"Transformador",matkl:"ELE-TRAF",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"SIEMENS",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"4AM5241-5AT10-0FA0",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"4,200",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Autotransformador","Isolador","Toroidal","Trifasico","Monofasico Seco","Monofasico a Oleo"]},
    {id:"potencia",label:"Potência Aparente (VA/kVA)",req:true,ex:"500 VA",tipo:"text"},
    {id:"tensaoPri",label:"Tensão Primaria (V)",req:true,ex:"380/400/440",tipo:"text"},
    {id:"tensaoSec",label:"Tensão Secundaria (V)",req:true,ex:"24",tipo:"text"},
    {id:"fases",label:"Fases",req:true,tipo:"select",ops:["Monofasico","Trifasico"]},
    {id:"frequencia",label:"Frequência (Hz)",req:false,tipo:"select",ops:["50 Hz","60 Hz","50/60 Hz"]},
    {id:"classeIsol",label:"Classe de Isolamento",req:false,tipo:"select",ops:["","A","E","B","F","H"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 61558 / NBR 5356",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  inversor:{nome:"Inversor de Frequência",matkl:"ELE-INV",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"ABB",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"ACS310-03E-07A5-4",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"2,500",tipo:"text"},
    {id:"potKW",label:"Potência Nominal (kW)",req:true,ex:"3",tipo:"text"},
    {id:"potCV",label:"Potência Nominal (CV/HP)",req:false,ex:"4",tipo:"text"},
    {id:"tensaoEnt",label:"Tensão de Entrada (V)",req:true,ex:"380-480",tipo:"text"},
    {id:"fasesEnt",label:"Fases de Entrada",req:true,tipo:"select",ops:["Monofasico (1F)","Trifasico (3F)"]},
    {id:"corrSaida",label:"Corrente Nominal de Sa (A)",req:true,ex:"7,5",tipo:"text"},
    {id:"freqSaida",label:"Frequência de Sa (Hz)",req:false,ex:"0-500",tipo:"text"},
    {id:"protocolo",label:"Protocolo de Comunicação",req:false,tipo:"select",ops:["","Sem comunicacao","Modbus RTU","PROFIBUS","EtherNet/IP","PROFINET","CANopen","DeviceNet"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP20","IP21","IP54","IP55","IP65","IP66"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 61800-3 / IEC 61800-5-1",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  fonte:{nome:"Fonte de Alimentação",matkl:"ELE-FONT",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PHOENIX CONTACT",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"2938617",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,450",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["SMPS (Chaveada)","Linear","Redundante","UPS / No-break"]},
    {id:"tensaoEnt",label:"Tensão de Entrada (V AC)",req:true,ex:"100-240",tipo:"text"},
    {id:"tensaoSai",label:"Tensão de Sa (V DC)",req:true,ex:"24",tipo:"select",ops:["5","12","15","24","48","110","125"]},
    {id:"corrSaida",label:"Corrente de Sa (A)",req:true,ex:"5",tipo:"text"},
    {id:"potencia",label:"Potência Nominal (W)",req:true,ex:"120",tipo:"text"},
    {id:"montagem",label:"Montagem",req:false,tipo:"select",ops:["Trilho DIN","Painel","Rack"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP20","IP40","IP54"]},
    {id:"protecoes",label:"Proteções",req:false,ex:"SCP, OVP, OCP",tipo:"text"},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60950 / UL 508",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  switch:{nome:"Switch Industrial",matkl:"ELE-SWIT",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"MOXA",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"EDS-308-MM-SC-T",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,350",tipo:"text"},
    {id:"portasRJ",label:"Nr Portas RJ-45",req:true,ex:"8",tipo:"text"},
    {id:"portasFibra",label:"Nr Portas Fibra (SFP)",req:false,ex:"2",tipo:"text"},
    {id:"velocidade",label:"Velocidade (Mbps / Gbps)",req:true,tipo:"select",ops:["10 Mbps","100 Mbps","10/100 Mbps","1 Gbps","10/100/1000 Mbps"]},
    {id:"gerenciavel",label:"Gerenciavel?",req:true,tipo:"select",ops:["Nao Gerenciavel","Gerenciavel"]},
    {id:"tensao",label:"Tensão de Alimentação (V)",req:true,ex:"12-48 VDC",tipo:"text"},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP20","IP30","IP40","IP67"]},
    {id:"montagem",label:"Tipo de Montagem",req:false,tipo:"select",ops:["Trilho DIN","Rack 19\"","Painel"]},
    {id:"protocolo",label:"Protocolo Industrial",req:false,tipo:"select",ops:["","EtherNet/IP","PROFINET","Modbus TCP","PROFIBUS","Generico"]},
    {id:"tempOp",label:"Temp. de Operação (C)",req:false,ex:"-40 a +70",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  cabo:{nome:"Cabo",matkl:"ELE-CABO",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PRYSMIAN",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"450/750V 2,5mm2",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,tipo:"select",ops:["M","RL (Rolo)","KG"]},
    {id:"secao",label:"Seção (mm2)",req:true,ex:"2,5",tipo:"text"},
    {id:"condutores",label:"Nr de Condutores",req:true,ex:"4",tipo:"text"},
    {id:"tensao",label:"Tensão Nominal (V)",req:true,ex:"0,6/1kV",tipo:"select",ops:["300/300V","300/500V","450/750V","0,6/1kV","1,8/3kV","3,6/6kV"]},
    {id:"material",label:"Material Condutor",req:true,tipo:"select",ops:["Cobre","Aluminio","Cobre Estanhado"]},
    {id:"isolamento",label:"Isolamento",req:true,tipo:"select",ops:["PVC","XLPE (EPR)","Borracha","Silicone","LSOH"]},
    {id:"cobertura",label:"Cobertura / Blindagem",req:false,tipo:"select",ops:["","Sem blindagem","Blindado (Malha)","Armado (Aco)","Dupla cobertura"]},
    {id:"cor",label:"Cor / Identificação",req:false,tipo:"select",ops:["","Preto","Vermelho","Azul","Verde","Amarelo","Branco","Verde/Amarelo","Multicolor"]},
    {id:"norma",label:"Tipo / Norma",req:false,ex:"NBR 7285 / ABNT",tipo:"text"}
  ]},
  painel:{nome:"Painel / Quadro / Caixa",matkl:"ELE-PAIN",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"RITTAL",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"AX 1011000",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"18",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Quadro Mural","Caixa de Derivacao","Painel de Piso","Gabinete de Piso","Pedestal","Calha/Perfilado"]},
    {id:"altura",label:"Altura (mm)",req:true,ex:"600",tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:true,ex:"600",tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:true,ex:"250",tipo:"text"},
    {id:"material",label:"Material",req:true,tipo:"select",ops:["Aco Carbono","Aco Inox 304","Aco Inox 316","Poliester GRP","Aluminio"]},
    {id:"pintura",label:"Tratamento / Pintura",req:false,ex:"RAL 7035",tipo:"text"},
    {id:"ip",label:"Grau de Proteção (IP)",req:true,tipo:"select",ops:["IP20","IP40","IP54","IP55","IP65","IP66","IP67","IP68"]},
    {id:"montagem",label:"Tipo de Montagem",req:false,tipo:"select",ops:["Parede/Mural","Piso","Pedestal","Rack 19\""]},
    {id:"entradaCabo",label:"Tipo de Entrada de Cabos",req:false,tipo:"select",ops:["","Inferior","Superior","Lateral","Inferior e Superior"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 62208 / NBR 6146",tipo:"text"}
  ]},
  botao:{nome:"Botão / Pulsador",matkl:"ELE-BOTO",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"SCHNEIDER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"XB4BA31",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ","KIT"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,080",tipo:"text"},
    {id:"tipoOp",label:"Tipo de Operação",req:true,tipo:"select",ops:["Pulsador (momentaneo)","Pulsador Cogumelo","Chave de Emergência (Cogumelo c/ trava)","Chave Trava-Giro","Selector de Chave"]},
    {id:"cor",label:"Cor",req:true,tipo:"select",ops:["Verde","Vermelho","Amarelo","Azul","Preto","Branco","Laranja","Transparente"]},
    {id:"diam",label:"Di de Fixação (mm)",req:true,tipo:"select",ops:["16 mm","22 mm","22,5 mm","25 mm","30 mm","40 mm"]},
    {id:"contatosNA",label:"Nr Contatos NA",req:false,tipo:"select",ops:["0","1","2"]},
    {id:"contatosNF",label:"Nr Contatos NF",req:false,tipo:"select",ops:["0","1","2"]},
    {id:"tensao",label:"Tensão Nominal (V)",req:false,ex:"230",tipo:"text"},
    {id:"corrente",label:"Corrente Nominal (A)",req:false,ex:"10",tipo:"text"},
    {id:"iluminado",label:"Iluminado?",req:false,tipo:"select",ops:["","Nao","Sim - LED","Sim - Lampada"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP40","IP50","IP54","IP65","IP67","IP69K"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60947-5-1 / NBR 9588",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  chave:{nome:"Chave Seletora",matkl:"ELE-CHAV",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"SCHNEIDER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"XB4BD21",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,100",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Chave Seletora","Chave de Chave (Key-switch)","Chave de Comutação","Chave Rotativa"]},
    {id:"posicoes",label:"Nr de Posicoes",req:true,tipo:"select",ops:["2 posicoes","3 posicoes","4 posicoes"]},
    {id:"polos",label:"Nr de Polos",req:false,tipo:"select",ops:["1","2","3","4"]},
    {id:"corrente",label:"Corrente Nominal (A)",req:false,ex:"10",tipo:"text"},
    {id:"tensao",label:"Tensão Nominal (V)",req:false,ex:"230",tipo:"text"},
    {id:"diam",label:"Di de Fixação (mm)",req:false,tipo:"select",ops:["16 mm","22 mm","22,5 mm","25 mm","30 mm"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP40","IP50","IP54","IP65","IP67"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60947-5-1",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  sinaleiro:{nome:"Sinaleiro / Piloto",matkl:"ELE-SINA",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"SCHNEIDER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"XB4BVG3",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,050",tipo:"text"},
    {id:"cor",label:"Cor",req:true,tipo:"select",ops:["Verde","Vermelho","Amarelo","Laranja","Azul","Branco","Bicolor Verm/Verd"]},
    {id:"tensao",label:"Tensão Nominal (V)",req:true,ex:"24",tipo:"text"},
    {id:"fonteLum",label:"Tipo de Fonte Luminosa",req:true,tipo:"select",ops:["LED","LED dif.","Lampada incandescente","Lampada neon","Lampada halogena"]},
    {id:"diam",label:"Di de Fixação (mm)",req:false,tipo:"select",ops:["16 mm","22 mm","22,5 mm","25 mm","30 mm"]},
    {id:"tipoLente",label:"Tipo de Lente",req:false,tipo:"select",ops:["Lisa","Saliente","Plana","Difusora"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP40","IP54","IP65","IP67","IP69K"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60947-5-1",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  rele_seg:{nome:"Relé de Segurança",matkl:"ELE-RSEG",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PILZ",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"774058",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,300",tipo:"text"},
    {id:"funcao",label:"Funcao de Seguranca",req:true,tipo:"select",ops:["Parada de Emergência","Porta de Seguranca","Cortina / Scanner","Tapete de Seguranca","Botão de 2 maos","Monitoramento de Velocidade Zero"]},
    {id:"categoria",label:"Categoria de Seguranca",req:true,tipo:"select",ops:["Cat. 1","Cat. 2","Cat. 3","Cat. 4"]},
    {id:"pl",label:"Nível de Desempenho (PL)",req:true,tipo:"select",ops:["PLa","PLb","PLc","PLd","PLe"]},
    {id:"sil",label:"SIL",req:false,tipo:"select",ops:["","SIL 1","SIL 2","SIL 3"]},
    {id:"tensaoBobina",label:"Tensão da Bobina (V)",req:true,ex:"24 VDC",tipo:"text"},
    {id:"contatosSeg",label:"Nr Contatos de Seguranca (NA)",req:true,ex:"3",tipo:"select",ops:["1","2","3","4","5","6"]},
    {id:"contatosAux",label:"Nr Contatos Auxiliares (NF)",req:false,ex:"1",tipo:"select",ops:["0","1","2","3"]},
    {id:"tempoResp",label:"Tempo de Resposta (ms)",req:false,ex:"<10",tipo:"text"},
    {id:"montagem",label:"Montagem",req:false,tipo:"select",ops:["Trilho DIN","Painel","Plug-in"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 62061 / ISO 13849-1",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  disjuntor_dr:{nome:"Disjuntor DR / Diferencial",matkl:"ELE-DR",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"SIEMENS",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"5SU1353-1KK10",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,ex:"0,268",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Disjuntor DR","Interruptor DR","Disjuntor Diferencial Residual","Disjuntor Eletronico DC Ajustavel"]},
    {id:"corrente",label:"Corrente Nominal (A)",req:true,ex:"16",tipo:"text"},
    {id:"sensibilidade",label:"Sensibilidade / Corrente Diferencial (mA)",req:true,ex:"30",tipo:"select",ops:["10","30","100","300","500"]},
    {id:"tipoDisparo",label:"Tipo de Disparo",req:true,tipo:"select",ops:["AC","A","B","F","AC/A"]},
    {id:"curva",label:"Curva de Disparo",req:false,tipo:"select",ops:["","B","C","D"]},
    {id:"polos",label:"Nr de Polos",req:true,tipo:"select",ops:["1P","2P","1P+N","3P","3P+N","4P"]},
    {id:"tensao",label:"Tensão Máxima de Operação (V)",req:true,ex:"230",tipo:"select",ops:["127","230","400","440"]},
    {id:"frequencia",label:"Frequência (Hz)",req:false,ex:"50/60",tipo:"select",ops:["50 Hz","60 Hz","50/60 Hz"]},
    {id:"capInterrupcao",label:"Cap. de Estabelecimento e Interrupção (kA)",req:false,ex:"0,5",tipo:"text"},
    {id:"corrCurtoCircuito",label:"Corrente de Curto-Circuito Condicional (kA)",req:false,ex:"6",tipo:"text"},
    {id:"montagem",label:"Tipo de Montagem",req:false,tipo:"select",ops:["Trilho DIN 35","Trilho DIN"]},
    {id:"conexao",label:"Tipo de Conexão",req:false,tipo:"select",ops:["Parafuso","Push-in CAGE CLAMP"]},
    {id:"secao",label:"Seção Transversal (mm2)",req:false,ex:"0,75-35",tipo:"text"},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP20","IP40"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60898 / IEC 60947-2",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  barreira_prot:{nome:"Barreira de Proteção Intrínseca",matkl:"ELE-BPROT",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PEPPERL+FUCHS",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"Z787",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Barreira Zener","Barreira de Isolamento","Barreira de Isolação Galvanica"]},
    {id:"canais",label:"Nr de Canais",req:true,ex:"1",tipo:"select",ops:["1","2","4"]},
    {id:"funcaoCanal",label:"Funcao do Canal",req:true,tipo:"select",ops:["Entrada Digital (NAMUR)","Sa Digital (Relé)","Entrada Analógica (4-20mA)","Sa Analógica (4-20mA)","Entrada de Temperatura (Pt100)"]},
    {id:"tensaoAlim",label:"Tensão de Alimentação (V)",req:true,ex:"24 VDC",tipo:"text"},
    {id:"tensaoSaida",label:"Tensão Max. de Sa Uo (V)",req:false,ex:"9,6",tipo:"text"},
    {id:"correnteSaida",label:"Corrente Max. de Sa Io (mA)",req:false,ex:"11",tipo:"text"},
    {id:"montagem",label:"Montagem",req:false,tipo:"select",ops:["Trilho DIN","Painel"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60079-11",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  barreira_seg:{nome:"Barreira de Segurança Intrínseca",matkl:"ELE-BSEG",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"PEPPERL+FUCHS",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"KFD2-SOT3-EX2",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Transistor (T)","Relé (R)","Analógico (I)","Temperatura (TI)"]},
    {id:"canais",label:"Nr de Canais",req:true,ex:"1",tipo:"select",ops:["1","2","4"]},
    {id:"funcaoCanal",label:"Funcao do Canal",req:true,tipo:"select",ops:["Entrada Digital (NAMUR)","Sa Digital (Transistor)","Sa Digital (Relé)","Entrada Analógica (4-20mA)","Sa Analógica (4-20mA)"]},
    {id:"tensaoAlim",label:"Tensão de Alimentação (V)",req:true,ex:"24 VDC",tipo:"text"},
    {id:"tensaoSaida",label:"Tensão Max. de Sa Uo (V)",req:false,ex:"10,5",tipo:"text"},
    {id:"correnteSaida",label:"Corrente Max. de Sa Io (mA)",req:false,ex:"17,1",tipo:"text"},
    {id:"montagem",label:"Montagem",req:false,tipo:"select",ops:["Trilho DIN","Painel"]},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60079-11",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  sensor:{nome:"Sensor (Indutivo / Capacitivo / Fotoelétrico)",matkl:"ELE-SENS",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"TURK",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"BI5-G18-Y1X",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,tipo:"text"},
    {id:"tipoSensor",label:"Tipo de Sensor",req:true,tipo:"select",ops:["Sensor Indutivo NAMUR","Sensor Capacitivo NAMUR","Sensor Fotoeletrico NAMUR","Sensor Indutivo PNP","Sensor Indutivo NPN","Sensor Magnetico"]},
    {id:"diametro",label:"Di / Formato",req:true,ex:"M18",tipo:"text"},
    {id:"distOperacional",label:"Distância Operacional Sa (mm)",req:true,ex:"5",tipo:"text"},
    {id:"tensaoAlim",label:"Tensão de Alimentação (V)",req:true,ex:"8,2 VDC",tipo:"text"},
    {id:"conexao",label:"Tipo de Conexão",req:true,tipo:"select",ops:["Cabo 2m","Cabo 5m","Conector M8","Conector M12"]},
    {id:"saida",label:"Tipo de Sa",req:true,tipo:"select",ops:["NAMUR NF","NAMUR NA","PNP NA","PNP NF","NPN NA","NPN NF"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP67","IP68","IP69K"]},
    {id:"ui",label:"Ui (V) - Tensão Max. de Entrada",req:false,ex:"20",tipo:"text"},
    {id:"ii",label:"Ii (mA) - Corrente Max. de Entrada",req:false,ex:"50",tipo:"text"},
    {id:"ci",label:"Ci (nF) - Capacit Interna",req:false,ex:"150",tipo:"text"},
    {id:"li",label:"Li (uH) - Indut Interna",req:false,ex:"150",tipo:"text"},
    {id:"norma",label:"Norma",req:false,ex:"IEC 60947-5-2",tipo:"text"}
  ]},
  canaleta:{nome:"Canaleta",matkl:"ELE-CANAL",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WEIDMULLER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"C906597.0001",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,tipo:"select",ops:["M","PC","CX"]},
    {id:"largura",label:"Largura (mm)",req:true,ex:"30",tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:true,ex:"50",tipo:"text"},
    {id:"tipo",label:"Tipo",req:true,tipo:"select",ops:["Semi-aberta","Fechada","Flex / Corrugada","Metalica"]},
    {id:"fixacao",label:"Fixação",req:false,ex:"Com furacao 8,5 x 5 mm",tipo:"text"},
    {id:"cor",label:"Cor",req:true,tipo:"select",ops:["Cinza","Branco","Preto"]},
    {id:"material",label:"Material",req:true,tipo:"select",ops:["PVC","Aco","Aluminio","Polietileno"]},
    {id:"tempTrabalho",label:"Temperatura de Trabalho (C)",req:false,ex:"-20 a 70",tipo:"text"},
    {id:"comprimento",label:"Comprimento por Barra (m)",req:false,ex:"2",tipo:"text"},
    {id:"norma",label:"Norma",req:false,tipo:"text"}
  ]},
  trilho:{nome:"Trilho DIN",matkl:"ELE-TRIL",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WEIDMULLER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"0514500000",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,tipo:"select",ops:["M","PC","CX"]},
    {id:"tipo",label:"Tipo / Perfil",req:true,tipo:"select",ops:["TS 35x7,5 mm","TS 35x15 mm","TS 15x5,5 mm","G 32x15 mm","C 40x17 mm"]},
    {id:"material",label:"Material",req:true,tipo:"select",ops:["Aco","Aco Inox 304","Aco Inox 316","Aluminio","Cobre"]},
    {id:"cor",label:"Cor / Acabamento",req:false,tipo:"select",ops:["Metalico","Galvanizado","Inox"]},
    {id:"fixacao",label:"Fixação",req:false,tipo:"select",ops:["Perfurado com oblongos","Liso (sem furos)","Perfurado padrao"]},
    {id:"comprimento",label:"Comprimento por Barra (m)",req:false,ex:"2",tipo:"text"},
    {id:"norma",label:"Norma",req:false,ex:"EN 60715",tipo:"text"}
  ]},
  modulo_io:{nome:"Módulo de I/O",matkl:"ELE-MOD",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WAGO",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"750-430",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,tipo:"text"},
    {id:"tipoModulo",label:"Tipo de Modulo",req:true,tipo:"select",ops:["Entrada Digital","Sa Digital","Entrada Analógica","Sa Analógica","Entrada de Temperatura","Conversor de Protocolo","Alimentação / Fonte"]},
    {id:"canais",label:"Nr de Canais",req:true,ex:"8",tipo:"text"},
    {id:"tensaoAlim",label:"Tensão de Alimentação (V)",req:true,ex:"24 VDC",tipo:"text"},
    {id:"sinalEntrada",label:"Sinal de Entrada / Sa",req:false,ex:"0...24 VDC",tipo:"text"},
    {id:"corrCanal",label:"Corrente por Canal (mA/A)",req:false,ex:"0,5 A",tipo:"text"},
    {id:"conexao",label:"Tecnologia de Conexão",req:false,tipo:"select",ops:["CAGE CLAMP","Push-in CAGE CLAMP","Parafuso","EtherNet/IP","PROFIBUS","Modbus RTU"]},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP20","IP40","IP54"]},
    {id:"norma",label:"Norma",req:false,tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  clp:{nome:"CLP / Controlador",matkl:"ELE-CLP",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WAGO",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"750-8212",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN"]},
    {id:"peso",label:"Peso Liquido (kg)",req:false,tipo:"text"},
    {id:"tipoCLP",label:"Tipo de Controlador",req:true,tipo:"select",ops:["CLP Modular","CLP Compacto","CLP Edge","CLP de Seguranca","PAC (Process Automation Controller)"]},
    {id:"cpu",label:"Processador / CPU",req:false,ex:"Cortex A8 1GHz",tipo:"text"},
    {id:"memoriaRAM",label:"Memoria RAM",req:false,ex:"512 MB",tipo:"text"},
    {id:"memoriaFlash",label:"Memoria Flash / Programa",req:false,ex:"4096 MB",tipo:"text"},
    {id:"tensaoAlim",label:"Tensão de Alimentação (V)",req:true,ex:"24 VDC",tipo:"text"},
    {id:"protocolo",label:"Protocolos de Comunicação",req:true,ex:"Modbus TCP, EtherNet/IP",tipo:"text"},
    {id:"portasEth",label:"Nr de Portas Ethernet",req:false,ex:"2",tipo:"text"},
    {id:"entradaSaida",label:"Entradas / Sa Digitais Onboard",req:false,ex:"8 DIO",tipo:"text"},
    {id:"ip",label:"Grau de Proteção (IP)",req:false,tipo:"select",ops:["IP20","IP40","IP54","IP67"]},
    {id:"so",label:"Sistema Operacional",req:false,ex:"Real-Time Linux",tipo:"text"},
    {id:"norma",label:"Norma",req:false,tipo:"text"},
    {id:"altura",label:"Altura (mm)",req:false,tipo:"text"},
    {id:"largura",label:"Largura (mm)",req:false,tipo:"text"},
    {id:"profundidade",label:"Profundidade (mm)",req:false,tipo:"text"}
  ]},
  etiqueta:{nome:"Etiqueta / Identificação",matkl:"ELE-ETIQ",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WAGO",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"210-806/000-002",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,tipo:"select",ops:["PC","RL (Rolo)","CX","M"]},
    {id:"tipoEtiqueta",label:"Tipo de Etiqueta",req:true,tipo:"select",ops:["Etiqueta p/ TAG de Componentes","Faixa de Identificação p/ Bornes","Etiqueta para Cabos","Plaqueta de Identificação","Porta-etiqueta"]},
    {id:"metodo",label:"Método de Marcação",req:true,tipo:"select",ops:["Impressora Térmica","Impressora por Termo Transferencia","Escrita Manual","Laser"]},
    {id:"quantidade",label:"Quantidade por Embalagem",req:false,ex:"3000 etiquetas/bobina",tipo:"text"},
    {id:"dimensoes",label:"Dimensoes da Superficie (mm)",req:false,ex:"9 x 15",tipo:"text"},
    {id:"cor",label:"Cor",req:true,tipo:"select",ops:["Branco","Amarelo","Verde","Vermelho","Azul","Transparente"]},
    {id:"material",label:"Material",req:false,tipo:"select",ops:["Poliester","Poliamida","Vinil","Nylon","PVC"]},
    {id:"compatibilidade",label:"Compativel com",req:false,ex:"TOPJOB S, X-COM S",tipo:"text"}
  ]},
  acessorio:{nome:"Acessório (Terminal Ilhós / etc.)",matkl:"ELE-ACES",campos:[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WEIDMULLER",tipo:"text"},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"9019410000",tipo:"text"},
    {id:"um",label:"Unidade de Medida Base",req:true,tipo:"select",ops:["PC","CX","KIT","M","RL (Rolo)"]},
    {id:"tipoAcessorio",label:"Tipo de Acessorio",req:true,tipo:"select",ops:["Terminal Ilhós","Terminal Ilhós Duplo","Presilha / Fim de Fileira","Ponte / Jumper","Tampa Lateral","Suporte / Fixador","Conector / Plug","Parafuso / Porca","Vedante / Bucim","Outro"]},
    {id:"descricao",label:"Descrição Resumida",req:true,ex:"Terminal Ilhós 0,75MM2 Cinza",tipo:"text"},
    {id:"secao",label:"Seção Transversal (mm2)",req:false,ex:"0,75",tipo:"text"},
    {id:"cor",label:"Cor",req:false,tipo:"select",ops:["","Cinza","Branco","Vermelho","Azul","Verde","Amarelo","Preto","Laranja"]},
    {id:"diametroColar",label:"Di do Colar (mm)",req:false,ex:"2,8",tipo:"text"},
    {id:"comprimento",label:"Comprimento (mm)",req:false,ex:"14",tipo:"text"},
    {id:"awgMax",label:"AWG Max.",req:false,ex:"AWG 18",tipo:"text"},
    {id:"norma",label:"Norma / Referência",req:false,tipo:"text"}
  ]}
};

// Correspondencia auditada com todas as abas da planilha
function campoTexto(id,label,ex,saida=null,req=false){
  return{id,label,req,ex,tipo:"text",saida:saida===null?label.toUpperCase():saida};
}
function campoLista(id,label,ex,ops,saida=null,req=false){
  return{id,label,req,ex,tipo:"select",ops:[...new Set([ex,...(ops||[])].filter(Boolean))],saida:saida===null?label.toUpperCase():saida};
}
function campoArea(id,label,ex,saida=null,req=false){
  return{id,label,req,ex,tipo:"textarea",saida:saida===null?label.toUpperCase():saida};
}
function campoCoresVias(id,label,campoQuantidade,req=false,condicao=null){
  return{
    id,label,req,tipo:"cores-vias",campoQuantidade,
    ex:"PRETO; AZUL; VERDE/AMARELO",
    ops:["PRETO","AZUL","AZUL-CLARO","BRANCO","CINZA","MARROM","VERDE","VERDE/AMARELO","AMARELO","LARANJA","VERMELHO","ROSA","VIOLETA"],
    saida:"CORES DAS VIAS",
    condicao
  };
}
function compactoTitulo(valor){return String(valor||"").replace(/\s+/g,"");}
function quantidadeViasNumerica(valor){
  const achado=String(valor||"").match(/\d+/);
  return achado?Math.min(64,Math.max(0,Number(achado[0])||0)):0;
}
function viasSecaoTitulo(quantidade,secao){
  const vias=quantidadeViasNumerica(quantidade);
  return[vias?vias+"X":"",compactoTitulo(secao)].filter(Boolean).join("");
}
function resumoCaboSensor(v){
  return String(v("possuiCabo")||"").toLocaleUpperCase("pt-BR")==="SIM"?(v("comprimentoCabo")||"COM CABO"):"S/ CABO";
}
function dimensoesCanaleta(v){
  const largura=compactoTitulo(v("largura")).replace(/MM$/i,"");
  const altura=compactoTitulo(v("altura")).replace(/MM$/i,"");
  return largura&&altura?largura+"X"+altura+"MM":[largura,altura].filter(Boolean).join("X");
}
function camposComuns(fabricante,partNumber,peso="120 G",um="PC",unidades=["PC","UN","CJ","KIT"]){
  return[
    campoTexto("fabricante","Fabricante",fabricante,"FABRICANTE",true),
    campoTexto("partNumber","Part Number / Referência",partNumber,"PN",true),
    campoLista("um","Unidade de Medida Base",um,unidades,"",true),
    campoTexto("peso","Peso",peso,"PESO",false)
  ];
}

Object.assign(GRUPOS,{
  barreira_prot:{nome:"Barreira de Proteção Intrínseca",matkl:"ELE-BPROT",montarTitulo:v=>["BARREIRA DE PROTEÇÃO INTRÍNSECA",v("modelo")].filter(Boolean).join(" "),cabecalho:v=>"BARREIRA DE PROTEÇÃO INTRÍNSECA - "+v("fabricante"),avisoCertificado:true,ordem:["modelo","canais","tensaoAlim",{secao:"ENTRADAS"},"qtdEntradas","tensaoEntrada",{secao:"SAÍDAS"},"qtdSaidas","tipoCircuito","tensaoSaida","correnteSaida","montagem","ip","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("PEPPERL + FUCHS","240527 - Z040","120 G"),
    campoTexto("modelo","Modelo","Z040","MODELO",true),
    campoLista("canais","Quantidade de Canais","DUPLO CANAL",["CANAL ÚNICO","DUPLO CANAL","TRIPLO CANAL","4 CANAIS"],"QUANTIDADE DE CANAIS",true),
    campoTexto("tensaoAlim","Máxima Tensão de Alimentação","230 V","MÁXIMA TENSÃO DE ALIMENTAÇÃO",false),
    campoTexto("qtdEntradas","Quantidade de Entradas","2 ENTRADAS","ENTRADAS",true),
    campoTexto("tensaoEntrada","Tensão Nominal de Entrada","5 V","TENSÃO NOMINAL",false),
    campoTexto("qtdSaidas","Quantidade de Saídas","2 SAÍDAS","SAÍDAS",true),
    campoTexto("tipoCircuito","Formato / Tipo de Circuito","2 DIODOS ZENER","FORMATO",true),
    campoTexto("tensaoSaida","Tensão Máxima de Saída","5,88 VDC","TENSÃO MÁXIMA",false),
    campoTexto("correnteSaida","Corrente Máxima de Saída","140 MA","CORRENTE MÁXIMA",false),
    campoLista("montagem","Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"MONTAGEM",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP40","IP54","IP65"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  barreira_seg:{nome:"Barreira de Segurança Intrínseca",matkl:"ELE-BSEG",montarTitulo:v=>["BARREIRA EXI",v("modelo"),v("canais"),v("tipoCircuito"),v("tensaoAlim"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"BARREIRA DE SEGURANÇA INTRÍNSECA - "+v("fabricante"),avisoCertificado:true,ordem:["tipoCircuito","modelo","canais","tensaoAlim","consumo",{secao:"ENTRADAS"},"entradas","formatoEntrada","tensaoEntrada","nivelLogico",{secao:"SAÍDAS"},"saidas","formatoSaida","tensaoSaida","correnteSaida","uo","io","montagem","ip","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("SENSE","52920148","120 G"),
    campoTexto("modelo","Modelo","KMV122","MODELO",true),
    campoLista("canais","Quantidade de Canais","DUPLO",["SIMPLES","DUPLO","TRIPLO","4 CANAIS"],"QUANTIDADE DE CANAIS",true),
    campoLista("tipoCircuito","Tipo de Barreira / Circuito","R",["R","RELÉ","TRANSISTOR","ANALÓGICA"],"TIPO DE CIRCUITO",true),
    campoTexto("tensaoAlim","Tensão de Alimentação","BIVOLT","TENSÃO DE ALIMENTAÇÃO",true),
    campoTexto("consumo","Consumo","< 50 MA","CONSUMO",false),
    campoTexto("entradas","Entradas","2 ENTRADAS DIGITAIS NF","ENTRADAS",false),
    campoTexto("formatoEntrada","Formato de Entrada","SENSOR NAMUR OU CONTATO","FORMATO",false),
    campoTexto("tensaoEntrada","Tensão Máxima de Entrada","8 VCC","TENSÃO MÁXIMA",false),
    campoArea("nivelLogico","Nível Lógico de Comutação","Nível 0 < 1,2 mA; nível 1 > 2,1 mA","NÍVEL LÓGICO DE COMUTAÇÃO",false),
    campoTexto("saidas","Saídas","2 SAÍDAS DIGITAIS NA/NF","SAÍDAS",false),
    campoTexto("formatoSaida","Formato de Saída","2 RELÉS","FORMATO",false),
    campoTexto("tensaoSaida","Tensão Máxima de Saída","250 VCA / 100 VCC","TENSÃO MÁXIMA",false),
    campoTexto("correnteSaida","Corrente Máxima de Saída","8 ACA / 5 ACC","CORRENTE MÁXIMA",false),
    campoTexto("uo","Uo - Tensão Máxima de Saída","11,5 V","Uo",false),
    campoTexto("io","Io - Corrente Máxima de Saída","25,8 mA","Io",false),
    campoLista("montagem","Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"MONTAGEM",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP40","IP54"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  sensor:{nome:"Sensor",matkl:"ELE-SENS",montarTitulo:v=>["SENSOR",v("tipoSensor"),v("exTitulo"),v("diametro"),resumoCaboSensor(v),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["SENSOR",v("tipoSensor"),v("dadosSaida")].filter(Boolean).join(" "),avisoCertificado:true,ordem:["modelo","tensaoAlim","correnteOperacao","diametro","distOperacional","tipoDetecao","conexao","possuiCabo","comprimentoCabo","qtdVias","secaoNominal","coresVias","dadosSaida","frequencia","ui","ii","ci","li","montagem","ip","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("TURK","NI10-M18-Y1X-H1141","120 G"),
    campoLista("tipoSensor","Tipo de Sensor","INDUTIVO",["INDUTIVO","CAPACITIVO","FOTOELÉTRICO","MAGNÉTICO","ULTRASSÔNICO"],"TIPO DE SENSOR",true),
    campoLista("exTitulo","Indica para Área Classificada","EX",["EX","S/ EX","-"],"INDICAÇÃO EX",true),
    campoTexto("diametro","Diâmetro / Formato","M18","DIÂMETRO",true),
    campoLista("possuiCabo","O Sensor Possui Cabo Integrado?","NAO",["SIM","NAO"],"POSSUI CABO INTEGRADO",true),
    Object.assign(campoTexto("comprimentoCabo","Comprimento do Cabo","2 M","COMPRIMENTO DO CABO",true),{condicao:{campo:"possuiCabo",operador:"igual",valor:"SIM"}}),
    Object.assign(campoTexto("qtdVias","Quantidade de Vias","3","QUANTIDADE DE VIAS",true),{condicao:{campo:"possuiCabo",operador:"igual",valor:"SIM"}}),
    Object.assign(campoTexto("secaoNominal","Seção Transversal de Cada Via","0,34 MM²","SEÇÃO TRANSVERSAL DE CADA VIA",true),{condicao:{campo:"possuiCabo",operador:"igual",valor:"SIM"}}),
    campoCoresVias("coresVias","Cor de Cada Via","qtdVias",true,{campo:"possuiCabo",operador:"igual",valor:"SIM"}),
    campoTexto("modelo","Modelo","NI10-M18-Y1X-H1141","MODELO",false),
    campoTexto("tensaoAlim","Tensão de Alimentação","8,2 VDC","TENSÃO DE ALIMENTAÇÃO",false),
    campoArea("correnteOperacao","Corrente de Operação","NÃO ATUADO: ≥ 2,1 mA; ATUADO: ≤ 1,2 mA","CORRENTE DE OPERAÇÃO",false),
    campoTexto("distOperacional","Distância Operacional Sa","10 MM","DISTÂNCIA OPERACIONAL SA",false),
    campoLista("tipoDetecao","Tipo de Detecção","REFLEXIVO",["REFLEXIVO","DIFUSO","BARREIRA","FACEADO","NÃO FACEADO"],"TIPO",false),
    campoTexto("conexao","Conexão","CONECTOR M12","CONEXÃO",false),
    campoTexto("dadosSaida","Dados de Saída Elétrica","CC - NAMUR, CONTATO NF","DADOS DE SAÍDA ELÉTRICA",false),
    campoTexto("frequencia","Frequência de Comutação","20 HZ","FREQUÊNCIA DE COMUTAÇÃO",false),
    campoTexto("ui","Ui - Tensão Máxima de Entrada","20 V","Ui",false),
    campoTexto("ii","Ii - Corrente Máxima de Entrada","50 mA","Ii",false),
    campoTexto("ci","Ci - Capacitância Interna","150 nF","Ci",false),
    campoTexto("li","Li - Indutância Interna","150 µH","Li",false),
    campoLista("montagem","Montagem","ROSQUEADO",["ROSQUEADO","FLANGEADO","EMBUTIDO"],"MONTAGEM",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP67","IP68","IP69K"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  disjuntor:{nome:"Disjuntor",matkl:"ELE-DISJ",avisoCertificado:true,montarTitulo:v=>["DISJUNTOR",v("polos"),v("curva")+compactoTitulo(v("corrente")),v("fabricante"),v("modelo")].filter(Boolean).join(" "),cabecalho:v=>["TIPO:",v("tipo"),v("polos")].filter(Boolean).join(" "),ordem:["fabricante","modelo","partNumber","corrente","curva","polos","tensao","frequencia","capNBR127","capNBR230","icu127","ics127","icu230","ics230","montagem","conexao","vidaEletrica","vidaMecanica","secao","ip","altura","largura","profundidade","peso"],campos:[
    ...camposComuns("WEG","15265745","120 G"),
    campoLista("tipo","Tipo de Disjuntor","MINIDISJUNTOR",["MINIDISJUNTOR","DISJUNTOR CAIXA MOLDADA","DISJUNTOR MOTOR","DISJUNTOR CAIXA ABERTA"],"TIPO",true),
    campoTexto("modelo","Modelo","MDWP-C10-3","MODELO",true),
    campoLista("polos","Quantidade de Polos","MONOPOLAR",["MONOPOLAR","BIPOLAR","TRIPOLAR","TETRAPOLAR","1P","2P","3P","4P"],"NÚMERO DE POLOS",true),
    campoLista("curva","Curva de Disparo","C",["B","C","D","K","Z"],"CURVA DE DISPARO",true),
    campoTexto("corrente","Corrente Nominal","32 A","CORRENTE NOMINAL",true),
    campoTexto("tensao","Tensão Máxima de Operação","400 VCA","TENSÃO MÁXIMA DE OPERAÇÃO",false),
    campoTexto("frequencia","Frequência","50/60 HZ","FREQUÊNCIA",false),
    campoTexto("capNBR127","Capacidade de Interrupção NBR NM 60898 - 127/220 VCA","5 KA","CAPACIDADE DE INTERRUPÇÃO (NBR NM 60898) 127/220 VCA",false),
    campoTexto("capNBR230","Capacidade de Interrupção NBR NM 60898 - 230/400 VCA","5 KA","CAPACIDADE DE INTERRUPÇÃO (NBR NM 60898) 230/400 VCA",false),
    campoTexto("icu127","ICU NBR IEC 60947-2 - 127/220 VCA","5 KA","ICU (NBR IEC 60947-2) 127/220 VCA",false),
    campoTexto("ics127","ICS NBR IEC 60947-2 - 127/220 VCA","3 KA","ICS (NBR IEC 60947-2) 127/220 VCA",false),
    campoTexto("icu230","ICU NBR IEC 60947-2 - 230/400 VCA","5 KA","ICU (NBR IEC 60947-2) 230/400 VCA",false),
    campoTexto("ics230","ICS NBR IEC 60947-2 - 230/400 VCA","3 KA","ICS (NBR IEC 60947-2) 230/400 VCA",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL","PLUG-IN"],"TIPO DE MONTAGEM",false),
    campoLista("conexao","Tipo de Conexão","PARAFUSO",["PARAFUSO","BORNE","PUSH-IN"],"TIPO DE CONEXÃO",false),
    campoTexto("vidaEletrica","Vida Elétrica","10000 CONTATOS","VIDA ELÉTRICA",false),
    campoTexto("vidaMecanica","Vida Mecânica","10000 CONTATOS","VIDA MECÂNICA",false),
    campoTexto("secao","Seção Transversal","1-25 MM² / 18-24 AWG","SEÇÃO TRANSVERSAL",false),
    campoLista("ip","Grau de Proteção","IP37",["IP20","IP37","IP40","IP55","IP65"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","83 MM","ALTURA",false),
    campoTexto("largura","Largura","77 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","17,8 MM POR POLO","PROFUNDIDADE",false)
  ]},
  disjuntor_dr:{nome:"Disjuntor DR / Diferencial",matkl:"ELE-DR",avisoCertificado:true,montarTitulo:v=>[v("tipo"),v("polos"),compactoTitulo(v("sensibilidade")),v("corrente"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"TIPO: "+v("tipo"),ordem:["fabricante","modelo","partNumber","corrente","sensibilidade","tipoDisparo","polos","tensao","frequencia","capInterrupcao","corrCurtoCircuito","montagem","conexao","vidaEletrica","vidaMecanica","secao","ip","altura","largura","profundidade","peso"],campos:[
    ...camposComuns("WEG","14764112","0,194 KG"),
    campoLista("tipo","Tipo","DISJUNTOR DR",["DISJUNTOR DR","INTERRUPTOR DR","MÓDULO DR"],"TIPO",true),
    campoTexto("modelo","Modelo","RDWS-AC-30-25-2-D62","MODELO",true),
    campoLista("polos","Quantidade de Polos","BIPOLAR",["MONOPOLAR","BIPOLAR","TRIPOLAR","TETRAPOLAR","1P","2P","3P","4P"],"NÚMERO DE POLOS",true),
    campoTexto("sensibilidade","Sensibilidade","30 MA","SENSIBILIDADE",true),
    campoTexto("corrente","Corrente Nominal","25 A","CORRENTE NOMINAL",true),
    campoLista("tipoDisparo","Tipo de Disparo","AC",["AC","A","B","F"],"TIPO DE DISPARO",false),
    campoTexto("tensao","Tensão Máxima de Operação","230 VCA","TENSÃO MÁXIMA DE OPERAÇÃO",false),
    campoTexto("frequencia","Frequência","50/60 HZ","FREQUÊNCIA",false),
    campoTexto("capInterrupcao","Capacidade de Estabelecimento e Interrupção","500 A OU 10×In","CAPACIDADE DE ESTABELECIMENTO E INTERRUPÇÃO",false),
    campoTexto("corrCurtoCircuito","Corrente de Curto-Circuito Condicional Nominal","6 KA","CORRENTE DE CURTO-CIRCUITO CONDICIONAL NOMINAL",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"TIPO DE MONTAGEM",false),
    campoLista("conexao","Tipo de Conexão","PARAFUSO",["PARAFUSO","BORNE","PUSH-IN"],"TIPO DE CONEXÃO",false),
    campoTexto("vidaEletrica","Vida Elétrica","10000 CONTATOS","VIDA ELÉTRICA",false),
    campoTexto("vidaMecanica","Vida Mecânica","10000 CONTATOS","VIDA MECÂNICA",false),
    campoTexto("secao","Seção Transversal","1-35 MM²","SEÇÃO TRANSVERSAL",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP40","IP55"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","91 MM","ALTURA",false),
    campoTexto("largura","Largura","36 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","67 MM","PROFUNDIDADE",false)
  ]},
  rele:{nome:"Relé de Potência",matkl:"ELE-RELÉ",avisoCertificado:true,montarTitulo:v=>["RELÉ",v("tipo"),v("tensaoTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["RELÉ",v("tipo"),v("tensaoTitulo"),v("fabricante")].filter(Boolean).join(" "),ordem:["classificacoesBobina","resistenciaBobina","tensaoOperacao","consumoEnergia","polos","cargaContato","qtdContatos","tensaoContato","correnteContato","formaContato","metodoContato","resistenciaContato","potenciaComutacao","tempoOperacao","vidaMecanica","vidaEletrica","indicador","montagem","altura","largura","profundidade","peso","partNumber","fabricanteCompleto"],campos:[
    ...camposComuns("OMRON","MY2N-CR AC220/240","120 G"),
    campoLista("tipo","Tipo de Relé","DE POTÊNCIA",["DE POTÊNCIA","MINIATURA","TEMPORIZADO","INTERFACE"],"TIPO DE RELÉ",true),
    campoTexto("tensaoTitulo","Tensão Nominal da Bobina","220/240 VCA","TENSÃO",true),
    campoArea("classificacoesBobina","Classificacoes da Bobina","220 VCA 50 Hz 4,8 mA; 220 VCA 60 Hz 4,2 mA","CLASSIFICAÇÕES DA BOBINA",false),
    campoTexto("resistenciaBobina","Resistência da Bobina","18790 Ω","RESISTÊNCIA DA BOBINA",false),
    campoTexto("tensaoOperacao","Tensão de Operação da Bobina","220 VAC","TENSÃO DE OPERAÇÃO (BOBINA)",false),
    campoTexto("consumoEnergia","Consumo de Energia","APROXIMADAMENTE 0,9 A 1,3 VA A 60 HZ","CONSUMO DE ENERGIA",false),
    campoTexto("polos","Quantidade de Polos","2 POLOS","QUANTIDADE DE POLOS",false),
    campoArea("cargaContato","Carga Nominal de Contato","220 VCA 5 A (CARGA RESISTIVA)","CARGA NOMINAL DE CONTATO",false),
    campoTexto("qtdContatos","Quantidade de Contatos","2 CONTATOS REVERSÍVEIS","QUANTIDADE DE CONTATOS",false),
    campoTexto("tensaoContato","Tensão Máxima de Contato","250 VCA; 125 VCC","TENSÃO MÁXIMA DE CONTATO",false),
    campoTexto("correnteContato","Corrente Máxima de Contato","CA: 5 A; CC: 5 A","CORRENTE MÁXIMA DE CONTATO",false),
    campoTexto("formaContato","Forma de Contato","DPDT","FORMA DE CONTATO",false),
    campoTexto("metodoContato","Método de Contato","TERMINAL DE ENCAIXE","MÉTODO DE CONTATO",false),
    campoTexto("resistenciaContato","Resistência de Contato","50 mΩ MÁX.","RESISTÊNCIA DE CONTATO",false),
    campoArea("potenciaComutacao","Potência Máxima de Comutação","1100 VA (CARGA RESISTIVA); 120 W (CARGA RESISTIVA)","POTÊNCIA MÁXIMA DE COMUTAÇÃO",false),
    campoTexto("tempoOperacao","Tempo de Operação","20 ms MÁX.","TEMPO DE OPERAÇÃO",false),
    campoTexto("vidaMecanica","Vida Mecânica","18.000 CICLOS/HORA","VIDA MECÂNICA",false),
    campoTexto("vidaEletrica","Vida Elétrica","1.800 CICLOS/HORA","VIDA ELÉTRICA",false),
    campoTexto("indicador","Indicador Visual","LED","INDICADOR VISUAL",false),
    campoLista("montagem","Método de Montagem","SOQUETE",["SOQUETE","TRILHO DIN 35","PAINEL"],"MÉTODO DE MONTAGEM",false),
    campoTexto("fabricanteCompleto","Razao Social do Fabricante","OMRON ELETRONICA DO BRASIL LTDA.","FABRICANTE",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  rele_cj:{nome:"Conjunto de Relé",matkl:"ELE-RELÉ",avisoCertificado:true,montarTitulo:v=>["CJ RELÉ",v("tensaoTitulo"),v("contatoTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["CJ RELÉ",v("tensaoTitulo"),v("fabricante")].filter(Boolean).join(" "),ordem:["modelo","tensaoEntrada","correnteEntrada",{secao:"CIRCUITO DE CARGA"},"qtdContatos","correnteContinua","tensaoComutacao","potenciaComutacao","capacidadeComutacao","cargaMinima","vidaEletrica","vidaMecanica","protecoes","tensaoSurto","tecnologiaConexao","secao","indicador","montagem","ip","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","857-304","120 G"),
    campoTexto("modelo","Modelo","G2RV-ST","MODELO",true),
    campoTexto("tensaoTitulo","Tensão de Acionamento","24 VDC","TENSÃO",true),
    campoTexto("contatoTitulo","Configuração dos Contatos","1NAF","CONTATO",true),
    campoTexto("tensaoEntrada","Tensão Nominal de Entrada","24 VDC","TENSÃO NOMINAL DE ENTRADA",false),
    campoTexto("correnteEntrada","Corrente Nominal de Entrada","10 MA","CORRENTE NOMINAL DE ENTRADA",false),
    campoTexto("qtdContatos","Quantidade de Contatos","1 CONTATO REVERSÍVEL","QUANTIDADE DE CONTATOS",false),
    campoTexto("correnteContinua","Corrente Continua","6 A","CORRENTE CONTÍNUA",false),
    campoTexto("tensaoComutacao","Tensão de Comutação","250 VAC","TENSÃO DE COMUTAÇÃO",false),
    campoTexto("potenciaComutacao","Potência de Comutação","AC 1500 VA","POTÊNCIA DE COMUTAÇÃO",false),
    campoArea("capacidadeComutacao","Capacidade de Comutação","AC-15: 3 A / 250 VAC; DC-13: 2 A / 24 VDC","CAPACIDADE DE COMUTAÇÃO",false),
    campoArea("cargaMinima","Carga Mínima Recomendada","10 V / 10 mA; 24 V / 1 mA","CARGA MÍNIMA RECOMENDADA",false),
    campoTexto("vidaEletrica","Vida Elétrica","50 × 10³ OPERAÇÕES DE CHAVEAMENTO","VIDA ELÉTRICA",false),
    campoTexto("vidaMecanica","Vida Util Mecânica","5 × 10⁶ OPERAÇÕES DE CHAVEAMENTO","VIDA ÚTIL MECÂNICA",false),
    campoArea("protecoes","Proteções","PROTEÇÃO CONTRA SOBRETENSÃO","PROTEÇÕES",false),
    campoTexto("tensaoSurto","Tensão de Surto Classificada","4 KV","TENSÃO DE SURTO CLASSIFICADA",false),
    campoTexto("tecnologiaConexao","Tecnologia de Conexão","PUSH-IN CAGE CLAMP®","TECNOLOGIA DE CONEXÃO",false),
    campoTexto("secao","Seção Transversal","0,34 ... 2,5 MM² / 22 ... 14 AWG","SEÇÃO TRANSVERSAL",false),
    campoTexto("indicador","Indicador Visual","LED","INDICADOR VISUAL",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","SOQUETE","PAINEL"],"TIPO DE MONTAGEM",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP40","IP54"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  rele_seg:{nome:"Relé de Segurança",matkl:"ELE-RSEG",avisoCertificado:true,montarTitulo:v=>["RELÉ DE SEGURANÇA",v("tensaoTitulo"),v("contatoTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["RELÉ DE SEGURANÇA",v("tensaoTitulo"),v("contatoTitulo"),v("fabricante")].filter(Boolean).join(" "),ordem:["modelo","tensaoEntrada","tensaoSaida","potencia","capacidadeComutacao","tipoRearme","contatosAux","saidaDigital","qtdContatos","protecoes","potenciaAdmissao","tensaoSurto","tecnologiaConexao","montagem","secao","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("SCHMERSAL","101182968","30 G"),
    campoTexto("modelo","Modelo","SRB201ZHX3 24VDC","MODELO",true),
    campoTexto("tensaoTitulo","Tensão de Acionamento","24 VDC","TENSÃO",true),
    campoTexto("contatoTitulo","Configuração dos Contatos","NA/NF","CONTATO",true),
    campoTexto("tensaoEntrada","Tensão Nominal de Entrada","24 VDC","TENSÃO NOMINAL DE ENTRADA",false),
    campoTexto("tensaoSaida","Tensão de Saída","230 VAC; 24 VDC","TENSÃO DE SAÍDA",false),
    campoTexto("potencia","Potência","6 A","POTÊNCIA",false),
    campoArea("capacidadeComutacao","Capacidade de Comutação","250 VAC; 10 VDC; 10 MA - 8 A","CAPACIDADE DE COMUTAÇÃO",false),
    campoLista("tipoRearme","Tipo de Rearme","AUTOMÁTICO",["AUTOMÁTICO","MANUAL","MONITORADO"],"TIPO DE REARME",false),
    campoTexto("contatosAux","Contatos Auxiliares","CAPACIDADE DE COMUTAÇÃO: 24 VDC / 2 A","CONTATOS AUXILIARES",false),
    campoTexto("saidaDigital","Saída Digital","24 VDC / 0,1 A","SAÍDA DIGITAL",false),
    campoArea("qtdContatos","Quantidade de Contatos","AUXILIARES: 1; NF: 2; NA: 2; SEGURANÇA: 2","QUANTIDADE DE CONTATOS",false),
    campoArea("protecoes","Proteções","FUSÍVEL ELETRÔNICO; DETECÇÃO DE RUPTURA DE CABO; CIRCUITO DE RETORNO EDM","PROTEÇÕES",false),
    campoTexto("potenciaAdmissao","Potência de Admissão Elétrica","1,5 W","POTÊNCIA DE ADMISSÃO ELÉTRICA",false),
    campoTexto("tensaoSurto","Tensão de Surto Classificada","4 KV","TENSÃO DE SURTO CLASSIFICADA",false),
    campoLista("tecnologiaConexao","Tecnologia de Conexão","PARAFUSO",["PARAFUSO","PUSH-IN CAGE CLAMP"],"TECNOLOGIA DE CONEXÃO",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"TIPO DE MONTAGEM",false),
    campoTexto("secao","Seção Transversal","0,25 ... 2,5 MM²","SEÇÃO TRANSVERSAL",false),
    campoTexto("altura","Altura","83 MM","ALTURA",false),
    campoTexto("largura","Largura","77 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","17,8 MM","PROFUNDIDADE",false)
  ]},
  contatora:{nome:"Contatora",matkl:"ELE-CONT",avisoCertificado:true,montarTitulo:v=>["CONTATORA",v("qtdPolos"),v("contatoAux"),compactoTitulo(v("correnteOperacao")),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["CONTATORA",v("qtdPolos"),v("fabricante")].filter(Boolean).join(" "),ordem:["qtdPolos","tensaoOperacao","correnteOperacao","tensaoControle","alimMotor","tipoContatoPolos","contatoAux","protecoes","capCorte","dissAlim","tensaoImpulso","vidaEletrica","vidaMecanica","supressorRuido","tecnologiaConexao","secao","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("SCHNEIDER","101182968","30 G"),
    campoLista("qtdPolos","Quantidade de Polos","TRIPOLAR",["MONOPOLAR","BIPOLAR","TRIPOLAR","TETRAPOLAR"],"QUANTIDADE DE POLOS",true),
    campoTexto("tensaoOperacao","Tensão de Operação","690 VCA / 300 VCC","TENSÃO DE OPERAÇÃO",false),
    campoTexto("correnteOperacao","Corrente de Operação","32 A","CORRENTE DE OPERAÇÃO",true),
    campoTexto("tensaoControle","Tensão do Circuito de Controle","24 VCC","TENSÃO DO CIRCUITO DE CONTROLE",false),
    campoTexto("alimMotor","Alimentação do Motor","4KW - 220/230 VCA","ALIMENTAÇÃO DO MOTOR",false),
    campoLista("tipoContatoPolos","Tipo de Contato dos Polos","NA",["NA","NF","NA+NF"],"TIPO DE CONTATO DOS POLOS",false),
    campoTexto("contatoAux","Contato Auxiliar","1NA+1NF","CONTATO AUXILIAR",true),
    campoArea("protecoes","Proteções","FUSÍVEL DE 50A - 690V","PROTEÇÕES",false),
    campoTexto("capCorte","Capacidade de Corte Nominal","300A - 440V","CAPACIDADE DE CORTE NOMINAL",false),
    campoTexto("dissAlim","Dissipação de Alimentação por Polo","0,8 W","DISSIPAÇÃO DE ALIMENTAÇÃO POR POLO",false),
    campoTexto("tensaoImpulso","Tensão de Impulso Nominal Suportável","6 KV","TENSÃO DE IMPULSO NOMINAL SUPORTÁVEL",false),
    campoTexto("vidaEletrica","Vida Elétrica","1,65M CICLOS","VIDA ELÉTRICA",false),
    campoTexto("vidaMecanica","Vida Mecânica","30M CICLOS","VIDA MECÂNICA",false),
    campoLista("supressorRuido","Supressor de Ruído Incluso","SIM",["SIM","NÃO"],"SUPRESSOR DE RUÍDO INCLUSO",false),
    campoLista("tecnologiaConexao","Tecnologia de Conexão","PARAFUSO",["PARAFUSO","PUSH-IN CAGE CLAMP","MOLA","EVERLINK"],"TECNOLOGIA DE CONEXÃO",false),
    campoTexto("secao","Seção Transversal","0,25 ... 2,5 MM²","SEÇÃO TRANSVERSAL",false),
    campoTexto("altura","Altura","83 MM","ALTURA",false),
    campoTexto("largura","Largura","77 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","17,8 MM","PROFUNDIDADE",false)
  ]}
});

Object.assign(GRUPOS,{
  canaleta:{nome:"Canaleta",matkl:"ELE-CANAL",avisoCertificado:true,montarTitulo:v=>["CANALETA",v("material"),dimensoesCanaleta(v),v("cor"),v("tipo")?"("+v("tipo")+")":""].filter(Boolean).join(" "),cabecalho:v=>["CANALETA",v("fabricante"),v("tipo")].filter(Boolean).join(" "),ordem:["largura","altura","tipo","fixacao","cor","material","tempTrabalho","quantidadeFornecimento","peso","partNumber","fabricante"],campos:[
    ...camposComuns("WEIDMULLER","C906597.0001","120 G","M",["M","PC","CX"]),
    campoTexto("largura","Largura","30 MM","LARGURA",true),
    campoTexto("altura","Altura","50 MM","ALTURA",true),
    campoLista("tipo","Formato / Tipo","SEMI-ABERTA",["SEMI-ABERTA","FECHADA","FLEX / CORRUGADA","METÁLICA"],"TIPO",true),
    campoTexto("fixacao","Fixação","COM FURAÇÃO 8,5 X 5 MM","FIXAÇÃO",false),
    campoLista("cor","Cor","CINZA",["CINZA","BRANCO","PRETO"],"COR",true),
    campoLista("material","Material","PVC",["PVC","AÇO","ALUMÍNIO","POLIETILENO"],"MATERIAL",true),
    campoTexto("tempTrabalho","Temperatura de Trabalho","-20 °C A 70 °C","TEMPERATURA DE TRABALHO",false),
    campoTexto("quantidadeFornecimento","Quantidade de Fornecimento","16 M (LOTE MÍNIMO E MÚLTIPLO COM BARRAS DE 2 M)","QUANTIDADE DE FORNECIMENTO",false)
  ]},
  trilho:{nome:"Trilho DIN",matkl:"ELE-TRIL",avisoCertificado:true,montarTitulo:v=>["TRILHO DIN",v("tipo"),v("material"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"TRILHO DIN PADRÃO "+v("norma"),ordem:["tipo","material","cor","altura","largura","fixacao","parafuso","quantidadeFornecimento","peso","partNumber","fabricante"],campos:[
    ...camposComuns("WEIDMULLER","0514500000","120 G","M",["M","PC","CX"]),
    campoLista("tipo","Modelo / Perfil","TS35X7,5MM",["TS35X7,5MM","TS35X15MM","TS15X5,5MM","G32X15MM","C40X17MM"],"TIPO",true),
    campoLista("material","Material","AÇO",["AÇO","AÇO INOX 304","AÇO INOX 316","ALUMÍNIO","COBRE"],"MATERIAL",true),
    campoLista("cor","Cor / Acabamento","METÁLICO",["METÁLICO","GALVANIZADO","INOX"],"COR",false),
    campoTexto("altura","Altura","7,5 MM","ALTURA",false),
    campoTexto("largura","Largura","35 MM","LARGURA",false),
    campoLista("fixacao","Fixação","PERFURADO COM OBLONGOS",["PERFURADO COM OBLONGOS","LISO (SEM FUROS)","PERFURADO PADRÃO"],"FIXAÇÃO",false),
    campoTexto("parafuso","Parafuso Recomendado","M4","UTILIZAR PARAFUSO",false),
    campoTexto("quantidadeFornecimento","Quantidade de Fornecimento","2 M (BARRA INTEIRA)","QUANTIDADE DE FORNECIMENTO",false),
    campoTexto("norma","Norma","EN 60715","NORMA",false)
  ]},
  painel:{nome:"Painel / Armário Compacto",matkl:"ELE-PAIN",avisoCertificado:true,montarTitulo:v=>["PAINEL",v("materialTitulo"),v("dimensoesTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["ARMÁRIO COMPACTO EM",v("material"),v("modelo")?"- "+v("modelo"):""].filter(Boolean).join(" "),ordem:["portas","tranca","cor","largura","altura","profundidade",{secao:"PLACA DE MONTAGEM"},"placaLargura","placaAltura","placaMaterial","acompanha","fixacao","ip","peso","partNumber","fabricante"],campos:[
    ...camposComuns("RITTAL","AX 1045000","120 G"),
    campoLista("materialTitulo","Material Abreviado","AC",["AC","AI","AL","ABS","PC"],"MATERIAL",true),
    campoTexto("dimensoesTitulo","Dimensoes Externas Resumidas","500X400X210 MM","DIMENSÕES",true),
    campoLista("material","Material do Painel","AÇO CARBONO",["AÇO CARBONO","AÇO INOXIDÁVEL","ALUMÍNIO","POLICARBONATO","ABS"],"MATERIAL",true),
    campoTexto("modelo","Modelo do Painel","AX","MODELO",true),
    campoTexto("portas","Quantidade de Portas","PORTA ÚNICA","QUANTIDADE DE PORTAS",true),
    campoTexto("tranca","Tipo de Tranca / Fecho","2 FECHOS DE LINGUETA","TIPO DE TRANCA",true),
    campoTexto("cor","Cor","RAL 7035","COR",false),
    campoTexto("largura","Largura","400 MM","LARGURA",false),
    campoTexto("altura","Altura","500 MM","ALTURA",false),
    campoTexto("profundidade","Profundidade","210 MM","PROFUNDIDADE",false),
    campoTexto("placaLargura","Largura da Placa de Montagem","350 MM","LARGURA",false),
    campoTexto("placaAltura","Altura da Placa de Montagem","475 MM","ALTURA",false),
    campoTexto("placaMaterial","Material da Placa de Montagem","AÇO GALVANIZADO","MATERIAL",false),
    campoArea("acompanha","Produto Acompanha","ARMÁRIO COM PORTA; PLACA FLANGEADA; PLACA DE MONTAGEM; RÉGUA PERFURADA","PRODUTO ACOMPANHA",false),
    campoLista("fixacao","Tipo de Fixação","PAREDE",["PAREDE","PISO","POSTE","EMBUTIDO"],"TIPO DE FIXAÇÃO",false),
    campoLista("ip","Grau de Proteção","IP66",["IP54","IP55","IP65","IP66"],"GRAU DE PROTEÇÃO",false)
  ]},
  inversor:{nome:"Inversor de Frequência",matkl:"ELE-INV",avisoCertificado:true,montarTitulo:v=>["INVERSOR FREQ.",v("modelo"),compactoTitulo(v("alimentacaoMotor")),compactoTitulo(v("tensaoTitulo")),v("fasesTitulo")].filter(Boolean).join(" "),cabecalho:v=>"INVERSOR DE FREQUÊNCIA "+v("modelo"),ordem:["tensaoTitulo","fasesTitulo","correnteEntrada","correnteSaida","fasesSaida","frequenciaRede","frequenciaSaida","alimentacaoMotor","potenciaAparente","entradasDigitais","detalheEntradasDigitais","entradasAnalogicas","detalheEntradasAnalogicas","saidasDigitais","detalheSaidasDigitais","saidasAnalogicas","detalheSaidasAnalogicas","saidasRele","sobrecarga","metodosControle","tipoFrenagem","freioEMC","disjuntorCompativel","protocolo","ip","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("SCHNEIDER","ATV12H037M3","120 G"),
    campoTexto("modelo","Modelo do Inversor","ATV12","MODELO",true),
    campoTexto("alimentacaoMotor","Potência Nominal do Motor","0,37 KW","POTÊNCIA NOMINAL DO MOTOR",true),
    campoTexto("tensaoTitulo","Tensão Nominal de Alimentação","220 V","TENSÃO NOMINAL DE ALIMENTAÇÃO",true),
    campoLista("fasesTitulo","Número de Fases de Entrada","3F",["1F","2F","3F"],"NÚMERO DE FASES DE ENTRADA",true),
    campoTexto("correnteEntrada","Corrente Máxima de Entrada","3 A","CORRENTE MÁXIMA DE ENTRADA",false),
    campoTexto("correnteSaida","Corrente de Saída Nominal","2,4 A","CORRENTE DE SAÍDA NOMINAL",false),
    campoLista("fasesSaida","Quantidade de Fases de Saída","TRIFÁSICO",["MONOFÁSICO","BIFÁSICO","TRIFÁSICO"],"QUANTIDADE DE FASES DE SAÍDA",false),
    campoTexto("frequenciaRede","Frequência da Rede","50 ... 60 HZ","FREQUÊNCIA DA REDE",false),
    campoTexto("frequenciaSaida","Frequência Máxima de Saída","4 KHZ","FREQUÊNCIA MÁXIMA DE SAÍDA",false),
    campoTexto("potenciaAparente","Potência Aparente","1,2 KVA A 240 V","POTÊNCIA APARENTE",false),
    campoTexto("entradasDigitais","Quantidade de Entradas Digitais","4","QUANTIDADE DE ENTRADAS DIGITAIS",false),
    campoArea("detalheEntradasDigitais","Detalhes das Entradas Digitais","LI1 ... LI4, 24 VCC (30 V)","ENTRADAS DIGITAIS",false),
    campoTexto("entradasAnalogicas","Quantidade de Entradas Analogicas","1","QUANTIDADE DE ENTRADAS ANALÓGICAS",false),
    campoArea("detalheEntradasAnalogicas","Detalhes das Entradas Analogicas","AI1: 0 ... 5 VCC","ENTRADAS ANALÓGICAS",false),
    campoTexto("saidasDigitais","Quantidade de Saídas Digitais","2","QUANTIDADE DE SAÍDAS DIGITAIS",false),
    campoArea("detalheSaidasDigitais","Tipos de Saídas Digitais","COLETOR ABERTO LO+: 0 ... 24 VCC","TIPOS DE SAÍDAS DIGITAIS",false),
    campoTexto("saidasAnalogicas","Quantidade de Saídas Analógicas","1","QUANTIDADE DE SAÍDAS ANALÓGICAS",false),
    campoArea("detalheSaidasAnalogicas","Detalhes das Saídas Analógicas","AO1: 0 ... 10 VCC / 4 ... 20 MA","SAÍDAS ANALÓGICAS",false),
    campoArea("saidasRele","Tipos de Saída de Relé","R1A 1 NA; R1B 1 NF; R1C COM","TIPOS DE SAÍDA DE RELÉ",false),
    campoArea("sobrecarga","Capacidade de Sobrecarga","120% POR 60 S; 150% POR 60 S","CAPACIDADE DE SOBRECARGA",false),
    campoArea("metodosControle","Métodos de Controle","CONTROLE VETORIAL DE CORRENTE DE MALHA ABERTA; V/F","MÉTODOS DE CONTROLE",false),
    campoLista("tipoFrenagem","Tipo de Frenagem","FRENAGEM DINÂMICA",["FRENAGEM DINÂMICA","FRENAGEM CC","RAMPA"],"TIPO DE FRENAGEM",false),
    campoLista("freioEMC","Freio EMC Integrado","SIM",["SIM","NÃO"],"FREIO EMC INTEGRADO",false),
    campoArea("disjuntorCompativel","Disjuntor Motor Compativel","TESYS GV2L08","DISJUNTOR MOTOR COMPATÍVEL",false),
    campoTexto("protocolo","Protocolo de Comunicação","MODBUS","PROTOCOLO DE COMUNICAÇÃO",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP21","IP54","IP55","IP65"],"GRAU DE PROTEÇÃO",false),
    campoTexto("altura","Altura","143 MM","ALTURA",false),
    campoTexto("largura","Largura","72 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","121,2 MM","PROFUNDIDADE",false)
  ]},
  borne:{nome:"Borne / Terminal",matkl:"ELE-BORN",montarTitulo:v=>["BORNE",v("tipoBorne"),v("secaoTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>([v("tipoBorne"),v("qtdCondutores"),v("secaoTitulo")].filter(Boolean).join("; ")+"; ADEQUADO PARA APLICAÇÕES EX E II;").trim(),avisoCertificado:true,ordem:["tensaoMax","tensaoIsolacao","correnteMax","pontosConexao","tecnologiaConexao","material","materiaisCondutores","secaoNominal","condutorFlexivel","comprimentoDesencape","montagem","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","2004-1207","120 G"),
    campoLista("tipoBorne","Tipo de Borne","TERRA",["TERRA","PASSAGEM","NEUTRO","SECCIONÁVEL","COM FUSÍVEL","DUPLO"],"TIPO DE BORNE",true),
    campoTexto("qtdCondutores","Quantidade de Condutores","2 CONDUTORES","QUANTIDADE DE CONDUTORES",true),
    campoTexto("secaoTitulo","Seção Transversal Nominal","6MM","SEÇÃO TRANSVERSAL",true),
    campoTexto("tensaoMax","Tensão Máxima","550 V","TENSÃO MÁXIMA",false),
    campoTexto("tensaoIsolacao","Tensão de Isolação","500 V","TENSÃO DE ISOLAÇÃO",false),
    campoTexto("correnteMax","Corrente Máxima","30 A","CORRENTE MÁXIMA",false),
    campoTexto("pontosConexao","Pontos de Conexão","2","PONTOS DE CONEXÃO",false),
    campoLista("tecnologiaConexao","Tecnologia de Conexão","PUSH-IN CAGE CLAMP®",["PUSH-IN CAGE CLAMP®","PARAFUSO","MOLA","CRIMPAGEM"],"TECNOLOGIA DE CONEXÃO",false),
    campoTexto("material","Material","POLIAMIDA 6.6","MATERIAL",false),
    campoTexto("materiaisCondutores","Materiais Condutores Conectaveis","COBRE","MATERIAIS CONDUTORES CONECTÁVEIS",false),
    campoTexto("secaoNominal","Seção Nominal","4 MM²","SEÇÃO NOMINAL",false),
    campoTexto("condutorFlexivel","Condutor Flexivel","0,5 ... 6 MM² / 20 ... 10 AWG","CONDUTOR FLEXÍVEL",false),
    campoTexto("comprimentoDesencape","Comprimento do Desencape","11 ... 13 MM","COMPRIMENTO DO DESENCAPE",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"TIPO DE MONTAGEM",false),
    campoTexto("altura","Altura","52,3 MM","ALTURA",false),
    campoTexto("largura","Largura","6,2 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","44 MM","PROFUNDIDADE",false)
  ]},
  borne_dist:{nome:"Borne de Distribuição",matkl:"ELE-BORN",montarTitulo:v=>["BORNE DE DISTRIBUIÇÃO",v("cor"),v("pontosTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["BORNE DE DISTRIBUIÇÃO",v("cor"),v("pontosTitulo"),v("fabricante")].filter(Boolean).join(" "),avisoCertificado:true,ordem:["tensaoClassificada","tensaoImpulso","correnteClassificada","correnteCondutor",{secao:"ENTRADAS"},"entradaPontos","entradaTecnologia","material","materiaisCondutores","entradaSecao","entradaCondutor","entradaDesencape","direcaoFiacao",{secao:"SAÍDAS"},"saidaPontos","saidaSecao","saidaCondutor","montagem","slotsOperacao","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","2006-8034","120 G"),
    campoLista("cor","Cor do Borne","AZUL",["AZUL","CINZA","VERMELHO","VERDE/AMARELO","PRETO"],"COR",true),
    campoTexto("pontosTitulo","Pontos de Conexão","(1-6)","PONTOS DE CONEXÃO",true),
    campoTexto("tensaoClassificada","Tensão Classificada","800 V","TENSÃO CLASSIFICADA",false),
    campoTexto("tensaoImpulso","Tensão de Impulso Classificada","8 KV","TENSÃO DE IMPULSO CLASSIFICADA",false),
    campoTexto("correnteClassificada","Corrente Classificada","41 A","CORRENTE CLASSIFICADA",false),
    campoTexto("correnteCondutor","Corrente no Condutor","57 A","CORRENTE NO CONDUTOR",false),
    campoTexto("entradaPontos","Pontos de Conexão de Entrada","1","PONTOS DE CONEXÃO",false),
    campoTexto("entradaTecnologia","Tecnologia de Conexão de Entrada","PUSH-IN CAGE CLAMP®","TECNOLOGIA DE CONEXÃO",false),
    campoTexto("material","Material","POLIAMIDA 6.6","MATERIAL",false),
    campoTexto("materiaisCondutores","Materiais Condutores Conectaveis","COBRE","MATERIAIS CONDUTORES CONECTÁVEIS",false),
    campoTexto("entradaSecao","Seção Nominal de Entrada","6 MM²","SEÇÃO NOMINAL",false),
    campoTexto("entradaCondutor","Condutor Flexivel de Entrada","0,5 ... 10 MM² / 20 ... 8 AWG","CONDUTOR FLEXÍVEL",false),
    campoTexto("entradaDesencape","Comprimento do Desencape","13 ... 15 MM","COMPRIMENTO DO DESENCAPE",false),
    campoTexto("direcaoFiacao","Direção da Fiacao","FIAÇÃO COM ENTRADA FRONTAL","DIREÇÃO DA FIAÇÃO",false),
    campoTexto("saidaPontos","Pontos de Conexão de Saída","6","PONTOS DE CONEXÃO",false),
    campoTexto("saidaSecao","Seção Nominal de Saída","1,5 MM²","SEÇÃO NOMINAL",false),
    campoTexto("saidaCondutor","Condutor Flexível de Saída","0,25 ... 1,5 MM² / 22 ... 16 AWG","CONDUTOR FLEXÍVEL",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"TIPO DE MONTAGEM",false),
    campoTexto("slotsOperacao","Slots de Operação","COM SLOTS DE OPERAÇÃO","SLOTS DE OPERAÇÃO",false),
    campoTexto("altura","Altura","73,8 MM","ALTURA",false),
    campoTexto("largura","Largura","9 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","32,9 MM","PROFUNDIDADE",false)
  ]},
  etiqueta:{nome:"Etiqueta / Identificação",matkl:"ELE-ETIQ",avisoCertificado:true,montarTitulo:v=>["ETIQUETA P/",v("funcao"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>v("funcao"),ordem:["tecnologiaImpressao","dimensoes","cor","quantidadeFornecimento","tipoEncaixe","compatibilidade","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","2009-110","120 G","PC",["PC","RL (ROLO)","CX","M"]),
    campoTexto("funcao","Funcao da Etiqueta","IDENTIFICAÇÃO BORNES","FUNÇÃO DA ETIQUETA",true),
    campoLista("tecnologiaImpressao","Tecnologia de Impressão","IMPRESSORA POR TERMO TRANSFERÊNCIA",["IMPRESSORA POR TERMO TRANSFERÊNCIA","IMPRESSORA TÉRMICA","LASER","ESCRITA MANUAL"],"TECNOLOGIA DE IMPRESSÃO",false),
    campoTexto("dimensoes","Dimensoes (A X L)","11 X 6 MM","DIMENSÕES (A X L)",false),
    campoLista("cor","Cor","BRANCO",["BRANCO","AMARELO","VERDE","VERMELHO","AZUL","TRANSPARENTE"],"COR",false),
    campoTexto("quantidadeFornecimento","Quantidade de Fornecimento","50 M EM ROLO - 5000 PEÇAS","QUANTIDADE DE FORNECIMENTO",false),
    campoTexto("tipoEncaixe","Tipo de Encaixe","ENCAIXE EM BORNE TOPJOB® S","TIPO DE ENCAIXE",false),
    campoArea("compatibilidade","Compativel com","BORNES TOPJOB® S; X-COM®S-SYSTEM; LINHAS 285/788/857/2857","COMPATÍVEL COM",false)
  ]},
  conversor:{nome:"Conversor de Protocolo",matkl:"ELE-MOD",avisoCertificado:true,montarTitulo:v=>["CONVERSOR",v("conversaoTitulo")].filter(Boolean).join(" "),cabecalho:v=>"CONVERSOR DE PROTOCOLO - "+v("conversao"),ordem:["tensaoEntrada","correnteEntrada","conectorAlimentacao","padroesSeriais","taxaTransmissao","portasRJ45","memoria","altura","largura","profundidade","peso","protocolos","configuracao","partNumber","fabricante"],campos:[
    ...camposComuns("MOXA","MGATE 5105-MB-EIP","120 G"),
    campoTexto("conversaoTitulo","Modelo / Conversao Resumida","SERIAL/ETHERNET IP (ANYBUS)","CONVERSÃO",true),
    campoTexto("conversao","Conversao","ETHERNET/IP / MODBUS","CONVERSÃO",true),
    campoTexto("tensaoEntrada","Tensão de Entrada","12 A 48 VCC","TENSÃO DE ENTRADA",false),
    campoTexto("correnteEntrada","Corrente de Entrada","455 MA A 12 VCC","CORRENTE DE ENTRADA",false),
    campoTexto("conectorAlimentacao","Conector de Alimentação","TERMINAL EUROBLOCK COM PARAFUSO","CONECTOR DE ALIMENTAÇÃO",false),
    campoTexto("padroesSeriais","Padrões Seriais","RS-232/422/485","PADRÕES SERIAIS",false),
    campoTexto("taxaTransmissao","Taxa de Transmissao","50 BPS A 921,6 KBPS","TAXA DE TRANSMISSÃO",false),
    campoTexto("portasRJ45","Portas RJ45","2","PORTAS RJ45",false),
    campoTexto("memoria","Memoria","SLOT PARA MICROSD ATÉ 32 GB","MEMÓRIA",false),
    campoTexto("altura","Altura","36 MM","ALTURA",false),
    campoTexto("largura","Largura","105 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","140 MM","PROFUNDIDADE",false),
    campoArea("protocolos","Protocolos Industriais","MODBUS TCP; ETHERNET/IP; MQTT","PROTOCOLOS INDUSTRIAIS",false),
    campoArea("configuracao","Opcoes de Configuração","CONSOLE WEB; UTILITÁRIO DE BUSCA; CONSOLE TELNET","OPÇÕES DE CONFIGURAÇÃO",false)
  ]}
});

Object.assign(GRUPOS,{
  modulo_io:{nome:"Módulo de I/O",matkl:"ELE-MOD",montarTitulo:v=>["MOD.",v("tipoModulo"),v("canais"),compactoTitulo(v("tensaoTitulo")),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["MÓDULO DE",v("tipoModulo"),v("canais"),v("tensaoTitulo"),v("fabricante")].filter(Boolean).join(" "),avisoCertificado:true,ordem:["canais","tipoSinal","caracteristicaEntrada","tensaoCampo","capacidadeCorrente","filtroEntrada","correnteCanal","faixaZero","faixaUm","larguraDados","tensaoSistema","consumoSistema","tecnologiaConexao","materiaisCondutores","condutores","altura","largura","profundidade","profundidadeTrilho","peso","cor","materialConstrucao","cargaFogo","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","750-430","120 G"),
    campoLista("tipoModulo","Tipo de Modulo","ENTRADA DIGITAL",["ENTRADA DIGITAL","SAÍDA DIGITAL","ENTRADA ANALÓGICA","SAÍDA ANALÓGICA","ENTRADA DE TEMPERATURA"],"TIPO DE MÓDULO",true),
    campoTexto("canais","Quantidade de Canais","8 CANAIS","NÚMERO DE CANAIS",true),
    campoTexto("tensaoTitulo","Tensão Nominal","24 V","TENSÃO NOMINAL",true),
    campoLista("tipoSinal","Tipo de Sinal","DIGITAL",["DIGITAL","ANALÓGICO","RTD","TERMOPAR"],"TIPO DE SINAL",false),
    campoTexto("caracteristicaEntrada","Caracteristica de Entrada","COMUTAÇÃO DE LADO ALTO","CARACTERÍSTICA DE ENTRADA",false),
    campoTexto("tensaoCampo","Tensão de Alimentação de Campo","24 VCC (-25 ... +30%)","TENSÃO DE ALIMENTAÇÃO (CAMPO)",false),
    campoTexto("capacidadeCorrente","Capacidade de Conducao de Corrente","10 A","CAPACIDADE DE CONDUÇÃO DE CORRENTE",false),
    campoTexto("filtroEntrada","Filtro de Entrada","3 MS","FILTRO DE ENTRADA",false),
    campoTexto("correnteCanal","Corrente de Entrada por Canal","2,8 MA","CORRENTE DE ENTRADA POR CANAL",false),
    campoTexto("faixaZero","Faixa de Tensão para Sinal 0","-3 ... +5 VCC","FAIXA DE TENSÃO PARA SINAL (0)",false),
    campoTexto("faixaUm","Faixa de Tensão para Sinal 1","15 ... 30 VCC","FAIXA DE TENSÃO PARA SINAL (1)",false),
    campoTexto("larguraDados","Largura Máxima dos Dados","8 BITS","LARGURA MÁXIMA DOS DADOS",false),
    campoTexto("tensaoSistema","Tensão de Alimentação do Sistema","5 VCC; VIA CONTATO DE DADOS","TENSÃO DE ALIMENTAÇÃO (SISTEMA)",false),
    campoTexto("consumoSistema","Consumo de Corrente do Sistema","17 MA","CONSUMO DE CORRENTE (ALIMENTAÇÃO DE 5 VCC)",false),
    campoTexto("tecnologiaConexao","Tecnologia de Conexão","8X CAGE CLAMP","TECNOLOGIA DE CONEXÃO",false),
    campoTexto("materiaisCondutores","Materiais Condutores Conectaveis","COBRE","MATERIAIS CONDUTORES CONECTÁVEIS",false),
    campoTexto("condutores","Condutores","0,08 ... 2,5 MM² / 28 ... 14 AWG","CONDUTORES",false),
    campoTexto("altura","Altura","100 MM","ALTURA",false),
    campoTexto("largura","Largura","12 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","67,8 MM","PROFUNDIDADE",false),
    campoTexto("profundidadeTrilho","Profundidade a Partir do Trilho DIN","60,6 MM","PROFUNDIDADE A PARTIR DA BORDA SUPERIOR DO TRILHO DIN",false),
    campoTexto("cor","Cor","CINZA CLARO","COR",false),
    campoTexto("materialConstrucao","Material de Construcao","POLICARBONATO; POLIAMIDA 6.6","MATERIAL DE CONSTRUÇÃO",false),
    campoTexto("cargaFogo","Carga do Fogo","0,933 MJ","CARGA DO FOGO",false)
  ]},
  fonte:{nome:"Fonte de Alimentação",matkl:"ELE-FONT",avisoCertificado:true,montarTitulo:v=>["FONTE DE ALIMENTAÇÃO",compactoTitulo(v("tensaoTitulo")),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"FONTE DE ALIMENTAÇÃO "+v("tensaoTitulo"),ordem:["modelo","fases",{secao:"ENTRADA"},"tensaoEntrada","correnteEntrada","frequencia",{secao:"SAÍDA"},"tensaoSaida","correnteSaida","potenciaSaida","eficiencia","protecoes","tipoOperacao","tipoConexao","secaoCondutor","altura","largura","profundidade","peso","montagem","ip","temperatura","certificacao","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","750-612","120 G"),
    campoTexto("tensaoTitulo","Tensão de Entrada - Tensão de Saída","230 VAC-24 VDC","TENSÃO DE ENTRADA-SAÍDA",true),
    campoTexto("modelo","Modelo","SISTEMA DE I/O WAGO 750","MODELO",false),
    campoLista("fases","Número de Fases","MONOFÁSICO",["MONOFÁSICO","BIFÁSICO","TRIFÁSICO"],"NÚMERO DE FASES",false),
    campoTexto("tensaoEntrada","Tensão de Entrada","230 VAC/DC","TENSÃO DE ENTRADA",false),
    campoArea("correnteEntrada","Corrente de Entrada","≤ 0,7 A (230 VAC); ≤ 1,2 A (115 VAC)","CORRENTE DE ENTRADA",false),
    campoTexto("frequencia","Frequência","47 ... 63 HZ / 0 HZ (CC)","FREQUÊNCIA",false),
    campoTexto("tensaoSaida","Tensão de Saída","24 VDC","TENSÃO DE SAÍDA",false),
    campoTexto("correnteSaida","Corrente de Saída","2,5 A","CORRENTE DE SAÍDA",false),
    campoTexto("potenciaSaida","Potência de Saída","60 W","POTÊNCIA DE SAÍDA",false),
    campoTexto("eficiencia","Eficiencia","86% (230 VAC)","EFICIÊNCIA",false),
    campoArea("protecoes","Proteções","PROTEÇÃO CONTRA CURTO-CIRCUITO; PROTEÇÃO CONTRA CIRCUITO ABERTO","PROTEÇÕES",false),
    campoTexto("tipoOperacao","Tipo de Operação","OPERAÇÃO EM PARALELO/SÉRIE","TIPO DE OPERAÇÃO",false),
    campoTexto("tipoConexao","Tipo de Conexão","CAGE CLAMP® (6 CONEXÕES)","TIPO DE CONEXÃO",false),
    campoTexto("secaoCondutor","Seção do Condutor","0,08 ... 2,5 MM² (28 ... 14 AWG)","SEÇÃO DO CONDUTOR",false),
    campoTexto("altura","Altura","100 MM","ALTURA",false),
    campoTexto("largura","Largura","12 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","69,8 MM","PROFUNDIDADE",false),
    campoLista("montagem","Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"MONTAGEM",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP40","IP54"],"GRAU DE PROTEÇÃO",false),
    campoTexto("temperatura","Temperatura de Operação","0 °C ... +60 °C","TEMPERATURA DE OPERAÇÃO",false),
    campoTexto("certificacao","Certificacoes","TÜV 12.1297 X","CERTIFICAÇÕES",false)
  ]},
  switch:{nome:"Switch Industrial",matkl:"ELE-SWIT",avisoCertificado:true,montarTitulo:v=>["SWITCH INDUSTRIAL",v("modelo"),v("qtdPortasTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["SWITCH INDUSTRIAL",v("modelo"),v("qtdPortasTitulo")].filter(Boolean).join(" "),ordem:["tipoSwitch","modoComutacao","numeroPortas","velocidade","padroesComunicacao","comprimentoCabo","tensao","consumoPotencia","consumoCorrente","montagem","altura","largura","profundidade","peso","ip","certificacao","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","852-111","0,2 KG"),
    campoTexto("modelo","Modelo","ECO","MODELO",true),
    campoTexto("qtdPortasTitulo","Quantidade de Portas","5 PORTAS","QUANTIDADE DE PORTAS",true),
    campoLista("tipoSwitch","Tipo de Switch","NÃO GERENCIÁVEL",["NÃO GERENCIÁVEL","GERENCIÁVEL","POE"],"TIPO DE SWITCH",false),
    campoTexto("modoComutacao","Modo de Comutação","ARMAZENAR E ENCAMINHAR, SEM BLOQUEIO","MODO DE COMUTAÇÃO",false),
    campoTexto("numeroPortas","Número de Portas","5 PORTAS RJ45","NÚMERO DE PORTAS",false),
    campoTexto("velocidade","Velocidade das Portas","10/100 MBPS","VELOCIDADE DAS PORTAS",false),
    campoArea("padroesComunicacao","Padrões de Comunicação","IEEE 802.3; IEEE 802.3u; IEEE 802.3x","PADRÕES DE COMUNICAÇÃO",false),
    campoTexto("comprimentoCabo","Comprimento Máximo do Cabo","100 M","COMPRIMENTO MÁXIMO DO CABO",false),
    campoTexto("tensao","Tensão de Alimentação","18-30 VDC","TENSÃO DE ALIMENTAÇÃO",false),
    campoTexto("consumoPotencia","Consumo Máximo de Potência","3 W","CONSUMO MÁXIMO DE POTÊNCIA",false),
    campoTexto("consumoCorrente","Consumo Máximo de Corrente","150 MA","CONSUMO MÁXIMO DE CORRENTE",false),
    campoLista("montagem","Tipo de Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL","RACK"],"TIPO DE MONTAGEM",false),
    campoTexto("altura","Altura","109,2 MM","ALTURA",false),
    campoTexto("largura","Largura","23,4 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","81 MM","PROFUNDIDADE",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP30","IP40","IP54","IP67"],"GRAU DE PROTEÇÃO",false),
    campoTexto("certificacao","Certificação","ATEX","CERTIFICAÇÃO",false)
  ]},
  acoplador:{nome:"Acoplador",matkl:"ELE-ACOP",avisoCertificado:true,montarTitulo:v=>["ACOPLADOR",v("protocoloTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"ACOPLADOR "+v("protocoloTitulo"),ordem:["protocoloTitulo","protocolosSuportados","velocidade","conexaoRede","meioTransmissao","comprimentoCabo","maxModulos","maxSemExtensao","tensao","consumo","conexaoAlimentacao","secao","montagem","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","750-362","120 G"),
    campoTexto("protocoloTitulo","Protocolo Principal","MODBUS TCP/UDP","PROTOCOLO PRINCIPAL",true),
    campoArea("protocolosSuportados","Protocolos Suportados","HTTP(S); BOOTP; DHCP; DNS; SNTP; FTP(S); SNMP","PROTOCOLOS SUPORTADOS",false),
    campoTexto("velocidade","Velocidade de Comunicação","10/100 MBIT/S","VELOCIDADE DE COMUNICAÇÃO",false),
    campoTexto("conexaoRede","Tipo de Conexão de Rede","2X RJ45","TIPO DE CONEXÃO DE REDE",false),
    campoTexto("meioTransmissao","Meio de Transmissao","PAR TRANÇADO S-UTP (CAT5)","MEIO DE TRANSMISSÃO",false),
    campoTexto("comprimentoCabo","Comprimento Máximo do Cabo","100 M","COMPRIMENTO MÁXIMO DO CABO",false),
    campoTexto("maxModulos","Quantidade Máxima de Modulos","250 MÓDULOS","QUANTIDADE MÁXIMA DE MÓDULOS",false),
    campoTexto("maxSemExtensao","Quantidade Máxima sem Extensao","5 MÓDULOS","QUANTIDADE MÁXIMA DE MÓDULOS SEM EXTENSÃO",false),
    campoTexto("tensao","Tensão de Alimentação","24 VDC (-25% ... +30%)","TENSÃO DE ALIMENTAÇÃO",false),
    campoTexto("consumo","Consumo","350 MA (ALIMENTAÇÃO INTERNA 5 V)","CONSUMO",false),
    campoTexto("conexaoAlimentacao","Conexão de Alimentação","2X CAGE CLAMP","CONEXÃO DE ALIMENTAÇÃO",false),
    campoTexto("secao","Seção Transversal","0,08-2,5 MM² (28-14 AWG)","SEÇÃO TRANSVERSAL",false),
    campoLista("montagem","Montagem","TRILHO DIN 35",["TRILHO DIN 35","PAINEL"],"MONTAGEM",false),
    campoTexto("altura","Altura","96,8 MM","ALTURA",false),
    campoTexto("largura","Largura","49,5 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","71,9 MM","PROFUNDIDADE",false)
  ]},
  computador:{nome:"Computador Industrial",matkl:"ELE-COMP",avisoCertificado:true,montarTitulo:v=>["COMPUTADOR INDUSTRIAL",v("modelo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"COMPUTADOR INDUSTRIAL "+v("modelo"),ordem:["modelo","cpu","memoria","capacidadeMemoria","armazenamento",{secao:"REDE"},"portasRede","velocidadeRede",{secao:"INTERFACE E/S"},"portasUSB","portasSeriais","portasCAN","dio",{secao:"VÍDEO"},"video","saidasVideo","expansao","alimentacao","sistemas","montagem","altura","largura","profundidade","peso","ip","certificacoes","partNumber","fabricante"],campos:[
    ...camposComuns("JHCTECH","KMDA-3303-S003","120 G"),
    campoTexto("modelo","Modelo","KMDA-3303","MODELO",true),
    campoTexto("cpu","CPU","INTEL® CORE™ I7-1165G7","CPU",false),
    campoTexto("memoria","Memoria","DDR4 SO-DIMM 3200 MHZ","MEMÓRIA",false),
    campoTexto("capacidadeMemoria","Capacidade Máxima de Memoria","32 GB","CAPACIDADE MÁXIMA",false),
    campoArea("armazenamento","Armazenamento","1 SLOT M.2 2280 KEY-M; 2 PORTAS mSATA SATA III 6 GBPS","ARMAZENAMENTO",false),
    campoTexto("portasRede","Quantidade de Portas de Rede","3 PORTAS","QUANTIDADE DE PORTAS",false),
    campoTexto("velocidadeRede","Velocidade de Rede","10/100/1000 MBPS","VELOCIDADE",false),
    campoTexto("portasUSB","Portas USB","4 USB 3.2 TIPO A + 2 USB 2.0 TIPO A","PORTAS USB",false),
    campoTexto("portasSeriais","Portas Seriais","6 (2 RS232, 2 RS485, 2 RS232/485 CONFIGURÁVEIS)","PORTAS SERIAIS",false),
    campoTexto("portasCAN","Portas CAN","2 PORTAS","PORTAS CAN",false),
    campoTexto("dio","Entradas / Sa Digitais","16 BITS ISO DIO","ENTRADAS/SAÍDAS DIGITAIS",false),
    campoTexto("video","Video","INTEL® UHD GRAPHICS / INTEL® IRIS® XE GRAPHICS","VÍDEO",false),
    campoTexto("saidasVideo","Sa de Video","2 HDMI (4096 X 2304 @ 60 HZ)","SAÍDAS DE VÍDEO",false),
    campoArea("expansao","Expansao","2 SLOTS MINI PCIE; 1 SLOT M.2 2280 KEY-M; 1 SLOT PARA CARTÃO SIM","EXPANSÃO",false),
    campoArea("alimentacao","Alimentação","9 A 36 VDC, TERMINAL PHOENIX DE 3 PINOS","ALIMENTAÇÃO",false),
    campoArea("sistemas","Suporte a Sistemas Operacionais","WINDOWS 11 IOT; WINDOWS 10 IOT; UBUNTU; RED HAT; ANDROID","SUPORTE OS",false),
    campoLista("montagem","Montagem","MESA OU TRILHO DIN 35",["MESA","TRILHO DIN 35","PAREDE"],"MONTAGEM",false),
    campoTexto("altura","Altura","201,4 MM","ALTURA",false),
    campoTexto("largura","Largura","112 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","73,5 MM","PROFUNDIDADE",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP40","IP54","IP65"],"GRAU DE PROTEÇÃO",false),
    campoTexto("certificacoes","Certificacoes","NENHUMA","CERTIFICAÇÕES",false)
  ]},
  clp:{nome:"CLP / Controlador",matkl:"ELE-CLP",montarTitulo:v=>["CLP",v("modelo"),v("comunicacaoTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>"CONTROLADOR LÓGICO PROGRAMÁVEL "+v("modelo"),avisoCertificado:true,ordem:["modelo","comunicacoes","protocoloEthernet","protocolosTelecontrol","visualizacao","so","cpu","baudrate","meioTransmissao","memoriaRAM","memoriaFlash","memoriaNaoVolatil","memoriaPrograma","memoriaDados","cartaoMemoria","maxModulos","maxSemExtensao","tensaoCampo","correnteCampo","tensaoSistema","correnteSistema","contatosPotencia","conexaoComunicacao","conexaoSistema","conexaoCampo","materiaisCondutores","condutores","altura","largura","profundidade","profundidadeTrilho","peso","cor","cargaFogo","partNumber","fabricante"],campos:[
    ...camposComuns("WAGO","750-8212","120 G"),
    campoTexto("modelo","Modelo","PFC200","MODELO",true),
    campoTexto("comunicacaoTitulo","Comunicação Principal","2XETHERNET","COMUNICAÇÃO PRINCIPAL",true),
    campoArea("comunicacoes","Comunicacoes","MODBUS TCP MASTER/SLAVE; MODBUS UDP; MODBUS RTU; ETHERNET","COMUNICAÇÕES",false),
    campoArea("protocoloEthernet","Protocolos Ethernet","DHCP; DNS; NTP; FTP","PROTOCOLO ETHERNET",false),
    campoArea("protocolosTelecontrol","Protocolos Telecontrol","IEC 60870-5-101/-103/-104; IEC-61850; DNP3","PROTOCOLOS TELECONTROL",false),
    campoTexto("visualizacao","Visualizacao","WEB VISU","VISUALIZAÇÃO",false),
    campoTexto("so","Sistema Operacional","REAL-TIME LINUX","SISTEMA OPERACIONAL",false),
    campoTexto("cpu","CPU","CORTEX A8; 1 GHZ","CPU",false),
    campoTexto("baudrate","Baudrate","ETHERNET - 10/100 MBIT/S","BAUDRATE",false),
    campoArea("meioTransmissao","Meio de Transmissao","ETHERNET - PAR TRANÇADO S-UTP; CAT. 5; 100 M","MEIO DE TRANSMISSÃO",false),
    campoTexto("memoriaRAM","Memoria Principal RAM","512 MB","MEMÓRIA PRINCIPAL (RAM)",false),
    campoTexto("memoriaFlash","Memoria Interna Flash","4096 MB","MEMÓRIA INTERNA (FLASH)",false),
    campoTexto("memoriaNaoVolatil","Memória Não Volátil","128 KBYTE","MEMÓRIA DE HARDWARE / SOFTWARE NÃO VOLÁTIL",false),
    campoTexto("memoriaPrograma","Memoria do Programa","CODESYS V2: 16 MB; CODESYS V3: 32 MB","MEMÓRIA DO PROGRAMA",false),
    campoTexto("memoriaDados","Memoria de Dados","CODESYS V2: 64 MB; CODESYS V3: 128 MB","MEMÓRIA DE DADOS",false),
    campoTexto("cartaoMemoria","Tipo de Cartao de Memoria","SD E SDHC DE ATÉ 32 GB","TIPO DE CARTÃO DE MEMÓRIA",false),
    campoTexto("maxModulos","Quantidade Máxima de Modulos por No","250","QUANTIDADE MÁXIMA DE MÓDULOS POR NÓ",false),
    campoTexto("maxSemExtensao","Número Máximo de Modulos sem Extensao","64","NÚMERO MÁXIMO DE MÓDULOS SEM EXTENSÃO DE BARRAMENTO",false),
    campoTexto("tensaoCampo","Tensão de Alimentação de Campo","24 VDC (-25 ... +30%)","TENSÃO DE ALIMENTAÇÃO (CAMPO)",false),
    campoTexto("correnteCampo","Corrente Total de Campo","10 A","CORRENTE TOTAL (CAMPO)",false),
    campoTexto("tensaoSistema","Tensão de Alimentação do Sistema","24 VDC (-25 ... +30%)","TENSÃO DE ALIMENTAÇÃO (SISTEMA)",false),
    campoTexto("correnteSistema","Corrente Total do Sistema","1700 MA","CORRENTE TOTAL (SISTEMA)",false),
    campoTexto("contatosPotencia","Contatos de Potência de Saída","3","QUANTIDADE DE CONTATOS DE POTÊNCIA DE SAÍDA",false),
    campoArea("conexaoComunicacao","Conexão de Comunicação","MODBUS TCP/UDP: 2X RJ45; MODBUS RTU: D-SUB 9","TECNOLOGIA DE CONEXÃO - COMUNICAÇÃO/BARRAMENTO DE CAMPO",false),
    campoTexto("conexaoSistema","Conexão de Alimentação do Sistema","2X CAGE CLAMP","TECNOLOGIA DE CONEXÃO - ALIMENTAÇÃO DO SISTEMA",false),
    campoTexto("conexaoCampo","Conexão de Alimentação de Campo","6X CAGE CLAMP","TECNOLOGIA DE CONEXÃO - ALIMENTAÇÃO DE CAMPO",false),
    campoTexto("materiaisCondutores","Materiais Condutores Conectaveis","COBRE","MATERIAIS CONDUTORES CONECTÁVEIS",false),
    campoTexto("condutores","Condutores","0,08 ... 2,5 MM² / 28 ... 14 AWG","CONDUTORES",false),
    campoTexto("altura","Altura","100 MM","ALTURA",false),
    campoTexto("largura","Largura","78,6 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","71,9 MM","PROFUNDIDADE",false),
    campoTexto("profundidadeTrilho","Profundidade da Borda Superior do Trilho DIN","64,7 MM","PROFUNDIDADE DA BORDA SUPERIOR DO TRILHO DIN",false),
    campoTexto("cor","Cor","CINZA CLARO","COR",false),
    campoTexto("cargaFogo","Carga de Fogo","2,145 MJ","CARGA DE FOGO",false)
  ]}
});

Object.assign(GRUPOS,{
  transformador:{nome:"Transformador",matkl:"ELE-TRAF",avisoCertificado:true,montarTitulo:v=>["TRAFO",v("tipo"),v("conversao"),compactoTitulo(v("potencia"))].filter(Boolean).join(" "),cabecalho:v=>["TRANSFORMADOR",v("tipo"),v("fases"),v("conversao")].filter(Boolean).join(" "),ordem:["tipo","potencia","fases",{secao:"PRIMÁRIO"},"tensaoPri","frequenciaPri","ligacaoPri",{secao:"SECUNDÁRIO"},"tensaoSec","frequenciaSec","ligacaoSec","fatorPotencia","tipoIsolacao","classeIsol","ip","montagem","conexao","altura","largura","profundidade","peso","temperatura","certificacoes","partNumber","fabricante"],campos:[
    ...camposComuns("GLOBAL TRANSFORMADORES","TI-1000","8 KG"),
    campoLista("tipo","Tipo","ISOLADOR",["ISOLADOR","AUTOTRANSFORMADOR","TOROIDAL","SECO","A ÓLEO"],"TIPO",true),
    campoTexto("conversao","Conversao","220VAC - 220VAC","CONVERSÃO",true),
    campoTexto("potencia","Potência Nominal","1000 VA","POTÊNCIA NOMINAL",true),
    campoLista("fases","Número de Fases","MONOFÁSICO",["MONOFÁSICO","BIFÁSICO","TRIFÁSICO"],"NÚMERO DE FASES",true),
    campoTexto("tensaoPri","Tensão Primaria","220 VAC","TENSÃO PRIMÁRIA",false),
    campoTexto("frequenciaPri","Frequência Primaria","60 HZ","FREQUÊNCIA",false),
    campoTexto("ligacaoPri","Ligacao Primaria","DELTA / ESTRELA - RELIGÁVEL","LIGAÇÃO",false),
    campoTexto("tensaoSec","Tensão Secundaria","220 VAC","TENSÃO SECUNDÁRIA",false),
    campoTexto("frequenciaSec","Frequência Secundaria","60 HZ","FREQUÊNCIA",false),
    campoTexto("ligacaoSec","Ligacao Secundaria","ESTRELA COM NEUTRO ACESSÍVEL","LIGAÇÃO",false),
    campoTexto("fatorPotencia","Fator de Potência","0,95","FATOR DE POTÊNCIA",false),
    campoLista("tipoIsolacao","Tipo de Isolação","GALVÂNICA",["GALVÂNICA","NÃO GALVÂNICA"],"TIPO DE ISOLAÇÃO",false),
    campoLista("classeIsol","Classe de Isolação","CLASSE B",["CLASSE A","CLASSE E","CLASSE B","CLASSE F","CLASSE H"],"CLASSE DE ISOLAÇÃO",false),
    campoLista("ip","Grau de Proteção","IP20",["IP20","IP23","IP44","IP54","IP65"],"GRAU DE PROTEÇÃO",false),
    campoLista("montagem","Montagem","PAINEL",["PAINEL","PISO","TRILHO DIN"],"MONTAGEM",false),
    campoLista("conexao","Tipo de Conexão","BORNE",["BORNE","PARAFUSO","CABO"],"TIPO DE CONEXÃO",false),
    campoTexto("altura","Altura","150 MM","ALTURA",false),
    campoTexto("largura","Largura","120 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","130 MM","PROFUNDIDADE",false),
    campoTexto("temperatura","Temperatura de Operação","-10 °C A +40 °C","TEMPERATURA DE OPERAÇÃO",false),
    campoTexto("certificacoes","Certificacoes","CE, IEC 61558","CERTIFICAÇÕES",false)
  ]},
  cabo:{nome:"Cabo",matkl:"ELE-CABO",avisoCertificado:true,montarTitulo:v=>["CABO",v("tipo"),viasSecaoTitulo(v("qtdVias"),v("secaoNominal"))].filter(Boolean).join(" "),cabecalho:v=>["CABO",v("tipo"),viasSecaoTitulo(v("qtdVias"),v("secaoNominal"))].filter(Boolean).join(" "),ordem:["categoria","tensaoIsolamento","corrente","conector","comprimento","qtdVias","secaoNominal","coresVias","temperatura","materialCondutor","diametroExterno","isolamentoExterno","cor","partNumber","fabricante"],campos:[
    ...camposComuns("SPARFLEX - FIO E CABOS","123456","120 G","M",["M","RL (ROLO)","PC"]),
    campoTexto("tipo","Tipo","BLINDADO EXTRA FLEXÍVEL","TIPO",true),
    campoTexto("qtdVias","Quantidade de Vias","7","QUANTIDADE DE VIAS",true),
    campoTexto("secaoNominal","Seção Transversal de Cada Via","22 AWG","SEÇÃO TRANSVERSAL DE CADA VIA",true),
    campoCoresVias("coresVias","Cor de Cada Via","qtdVias",true),
    campoTexto("categoria","Categoria","CABO BLINDADO","CATEGORIA",false),
    campoTexto("tensaoIsolamento","Tensão de Isolamento","300 V","TENSÃO DE ISOLAMENTO",false),
    campoTexto("corrente","Corrente","4 A","CORRENTE",false),
    campoTexto("conector","Conector","SEM CONECTOR","CONECTOR",false),
    campoTexto("comprimento","Comprimento do Cabo","COMERCIALIZA POR METRO","COMPRIMENTO DO CABO",false),
    campoTexto("temperatura","Temperatura Máxima","70 °C","TEMPERATURA MÁXIMA",false),
    campoTexto("materialCondutor","Material Condutor","COBRE ESTANHADO","MATERIAL CONDUTOR",false),
    campoTexto("diametroExterno","Di Externo","6,5 MM","DIÂMETRO EXTERNO",false),
    campoTexto("isolamentoExterno","Isolamento Externo","PVC","ISOLAMENTO EXTERNO",false),
    campoLista("cor","Cor da Cobertura Externa","PRETO",["PRETO","AZUL","VERMELHO","VERDE","AMARELO","CINZA"],"COR DA COBERTURA EXTERNA",false)
  ]},
  painel_quadro:{nome:"Painel / Quadro / Caixa",matkl:"ELE-PAIN",avisoCertificado:true,montarTitulo:v=>["PAINEL",v("dimensoesTitulo"),v("materialTitulo"),v("portasTitulo"),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["PAINEL",v("materialTitulo"),v("dimensoesTitulo"),v("portasTitulo"),v("fabricante")].filter(Boolean).join(" "),ordem:["material","cor","altura","largura","profundidade","peso",{secao:"PORTAS"},"qtdPortas","tipoPorta","visor",{secao:"PLACA DE MONTAGEM"},"placaMontagem","fechamento",{secao:"ACESSÓRIOS"},"flange","pingadeira","suporteFixacao","ip","partNumber","fabricante"],campos:[
    ...camposComuns("SPTECH","10.01.00644","120 G"),
    campoTexto("dimensoesTitulo","Dimensoes Externas Resumidas","500X500X300","DIMENSÕES",true),
    campoLista("materialTitulo","Material Abreviado","AC",["AC","AI","AL","ABS","PC"],"MATERIAL",true),
    campoTexto("portasTitulo","Configuração das Portas","PORTA DUPLA","QUANTIDADE DE PORTAS",true),
    campoTexto("material","Material","AÇO CARBONO #16","MATERIAL",false),
    campoTexto("cor","Cor / Acabamento","RAL 7035","COR / ACABAMENTO",false),
    campoTexto("altura","Altura","500 MM","ALTURA",false),
    campoTexto("largura","Largura","500 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","300 MM","PROFUNDIDADE",false),
    campoTexto("qtdPortas","Quantidade de Portas","2 PORTAS","QUANTIDADE",false),
    campoTexto("tipoPorta","Tipo de Porta","PORTA FRONTAL","TIPO",false),
    campoLista("visor","Visor","SIM",["SIM","NÃO"],"VISOR",false),
    campoArea("placaMontagem","Placa de Montagem","CHAPA ZINCADA #14","PLACA DE MONTAGEM",false),
    campoTexto("fechamento","Fechamento","FECHO LINGUETA FRONTAL COM MIOLO UNIVERSAL","FECHAMENTO",false),
    campoTexto("flange","Flange","INFERIOR","FLANGE",false),
    campoTexto("pingadeira","Pingadeira / Teto","TETO PROTETOR EM AÇO CARBONO","PINGADEIRA / TETO",false),
    campoTexto("suporteFixacao","Suporte de Fixação","TRASEIRO","SUPORTE DE FIXAÇÃO",false),
    campoLista("ip","Grau de Proteção","IP65",["IP54","IP55","IP65","IP66"],"GRAU DE PROTEÇÃO",false)
  ]},
  sinaleiro:{nome:"Sinaleiro / Piloto",matkl:"ELE-SINA",avisoCertificado:true,montarTitulo:v=>["SINALEIRO",v("cor"),compactoTitulo(v("tensao")),compactoTitulo(v("diametro")),v("fabricante")].filter(Boolean).join(" "),cabecalho:v=>["SINALEIRO",v("cor"),v("tensao"),v("diametro")].filter(Boolean).join(" "),ordem:["tensao","diametro","cor","fonteLum","tipoLente","ip","norma","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("SCHNEIDER","XB5AVB3","120 G"),
    campoLista("cor","Cor","VERDE",["VERDE","VERMELHO","AMARELO","AZUL","BRANCO","LARANJA"],"COR",true),
    campoTexto("tensao","Tensão de Alimentação","24 V","TENSÃO DE ALIMENTAÇÃO",true),
    campoTexto("diametro","Di do Sinaleiro","22 MM","DIÂMETRO DO SINALEIRO",true),
    campoLista("fonteLum","Tipo de Fonte Luminosa","LED",["LED","INCANDESCENTE","NEON"],"FONTE LUMINOSA",false),
    campoLista("tipoLente","Tipo de Lente","LISA",["LISA","FRESNEL","DIFUSA"],"TIPO DE LENTE",false),
    campoLista("ip","Grau de Proteção","IP65",["IP20","IP54","IP65","IP66","IP67"],"GRAU DE PROTEÇÃO",false),
    campoTexto("norma","Norma","IEC 60947-5-1","NORMA",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  acessorio:{nome:"Terminal Ilhós / Acessório",matkl:"ELE-ACES",avisoCertificado:true,montarTitulo:v=>[v("tipoAcessorio"),compactoTitulo(v("secao")),v("cor")].filter(Boolean).join(" "),cabecalho:v=>[v("tipoAcessorio"),v("secao"),v("cor")].filter(Boolean).join(" "),ordem:["diametroColar","secao","comprimento","awgMax","partNumber","fabricante"],campos:[
    ...camposComuns("WEIDMULLER","9019410000","120 G","PC",["PC","CX","KIT","M","RL (ROLO)"]),
    campoLista("tipoAcessorio","Tipo de Acessorio","TERMINAL ILHÓS",["TERMINAL ILHÓS","TERMINAL ILHÓS DUPLO","PRESILHA / FIM DE FILEIRA","PONTE / JUMPER","TAMPA LATERAL","SUPORTE / FIXADOR","CONECTOR / PLUG","OUTRO"],"TIPO DE ACESSÓRIO",true),
    campoTexto("secao","Seção Transversal","0,75 MM²","SEÇÃO TRANSVERSAL DO CONDUTOR",true),
    campoLista("cor","Cor","CINZA",["CINZA","BRANCO","VERMELHO","AZUL","VERDE","AMARELO","PRETO","LARANJA"],"COR",true),
    campoTexto("diametroColar","Di do Colar","2,8 MM","DIÂMETRO DO COLAR",false),
    campoTexto("comprimento","Comprimento da Decapagem","10 MM","COMPRIMENTO DA DECAPAGEM",false),
    campoTexto("awgMax","Seção de Conexão AWG Máxima","AWG 18","SEÇÃO TRANSVERSAL DE CONEXÃO DO FIO AWG, MÁX.",false)
  ]},
  barramento:{nome:"Barramento",matkl:"ELE-ACES",avisoCertificado:true,montarTitulo:v=>["BARRAMENTO",v("fases"),compactoTitulo(v("corrente")),compactoTitulo(v("tensao")),v("polos")].filter(Boolean).join(" "),cabecalho:v=>["BARRAMENTO FASE",v("fases")].filter(Boolean).join(" "),ordem:["tensaoTrabalho","tensaoIsolamento","corrente","fases","polos","polosFase","conexao","partNumber","fabricante"],campos:[
    ...camposComuns("STECK","S2F1000B","120 G"),
    campoLista("fases","Quantidade de Fases","BIFÁSICO",["MONOFÁSICO","BIFÁSICO","TRIFÁSICO"],"NÚMERO DE FASES",true),
    campoTexto("corrente","Corrente Nominal","80 A","CORRENTE NOMINAL",true),
    campoTexto("tensao","Tensão Nominal","440 V","TENSÃO NOMINAL",true),
    campoTexto("polos","Quantidade de Polos","57 POLOS","NÚMERO DE POLOS",true),
    campoTexto("tensaoTrabalho","Tensão de Trabalho","440 VAC","TENSÃO DE TRABALHO",false),
    campoTexto("tensaoIsolamento","Tensão de Isolamento","500 VAC","TENSÃO DE ISOLAMENTO",false),
    campoTexto("polosFase","Número de Polos por Fase","29 + 28","NÚMERO DE POLOS POR FASE",false),
    campoTexto("conexao","Tipo de Conexão","PARAFUSO M8","TIPO DE CONEXÃO",false)
  ]},
  chave:{nome:"Chave Seletora",matkl:"ELE-CHAV",avisoCertificado:true,montarTitulo:v=>["CHAVE SELETORA",v("posicoes"),compactoTitulo(v("corrente"))].filter(Boolean).join(" "),cabecalho:v=>["CHAVE SELETORA",v("polos"),v("posicoes"),v("corrente")].filter(Boolean).join(" "),ordem:["modelo","tensao","diametro","ip","norma","altura","largura","profundidade","peso","partNumber","fabricante"],campos:[
    ...camposComuns("PANDA MATERIAIS ELÉTRICOS","0050.081A","120 G"),
    campoTexto("posicoes","Quantidade de Posicoes","3 POSIÇÕES","QUANTIDADE DE POSIÇÕES",true),
    campoTexto("corrente","Corrente","32 A","CORRENTE",true),
    campoLista("polos","Quantidade de Polos","TRIPOLAR",["MONOPOLAR","BIPOLAR","TRIPOLAR","TETRAPOLAR"],"QUANTIDADE DE POLOS",true),
    campoTexto("modelo","Modelo","U3/32E/K","MODELO",false),
    campoTexto("tensao","Tensão Nominal","230 V","TENSÃO NOMINAL",false),
    campoTexto("diametro","Di de Fixação","22 MM","DIÂMETRO DE FIXAÇÃO",false),
    campoLista("ip","Grau de Proteção","IP65",["IP20","IP54","IP65","IP66"],"GRAU DE PROTEÇÃO",false),
    campoTexto("norma","Norma","IEC 60947-5-1","NORMA",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]},
  botao:{nome:"Botão / Pulsador",matkl:"ELE-BOTO",avisoCertificado:true,montarTitulo:v=>["BOTÃO DE PULSO",v("cor"),compactoTitulo(v("diametro")),compactoTitulo(v("corrente"))].filter(Boolean).join(" "),cabecalho:v=>["BOTÃO DE PULSO",v("diametro"),v("tipoContato")].filter(Boolean).join(" "),ordem:["corrente","tipoContato","diametro","tipoOp","tensao","iluminado","ip","norma","altura","largura","profundidade","peso","cor","partNumber","fabricante"],campos:[
    ...camposComuns("JETMAQ","RT-0042","120 G"),
    campoLista("cor","Cor","PRETO",["PRETO","AZUL","VERDE","VERMELHO","AMARELO","BRANCO"],"COR",true),
    campoTexto("diametro","Di","22 MM","DIÂMETRO",true),
    campoTexto("corrente","Corrente","370 A","CORRENTE",true),
    campoLista("tipoContato","Tipo de Contato","CONTATO NA",["CONTATO NA","CONTATO NF","1NA + 1NF","2NF","2NA"],"TIPO DE CONTATO",true),
    campoLista("tipoOp","Tipo de Operação","PULSO MOMENTÂNEO",["PULSO MOMENTÂNEO","EMERGÊNCIA COM TRAVA","LIGA/DESLIGA","DUPLO","ÓPTICO BIMANUAL"],"TIPO DE OPERAÇÃO",false),
    campoTexto("tensao","Tensão Nominal","24 VDC","TENSÃO NOMINAL",false),
    campoLista("iluminado","Iluminado","NÃO",["NÃO","SIM - LED","SIM - INCANDESCENTE"],"ILUMINADO",false),
    campoLista("ip","Grau de Proteção","IP66",["IP20","IP44","IP65","IP66","IP69"],"GRAU DE PROTEÇÃO",false),
    campoTexto("norma","Norma","IEC 60947-5-5 / EN 418","NORMA",false),
    campoTexto("altura","Altura","20 MM","ALTURA",false),
    campoTexto("largura","Largura","3 MM","LARGURA",false),
    campoTexto("profundidade","Profundidade","30 MM","PROFUNDIDADE",false)
  ]}
});

// Sugestoes abertas: o usuario pode selecionar uma opcao conhecida ou informar outro valor.
const OPCOES_PADRAO=[
  {teste:/\bfabricante\b/,valores:["ABB","ALLEN-BRADLEY","BALLUFF","EATON","FESTO","IFM","MITSUBISHI ELECTRIC","MOELLER","MOXA","OMRON","PEPPERL + FUCHS","PHOENIX CONTACT","PILZ","RITTAL","SCHMERSAL","SCHNEIDER ELECTRIC","SICK","SIEMENS","STECK","TURCK","WAGO","WEG","WEIDMULLER"]},
  {teste:/unidade de medida base|\bum\b/,valores:["PC","UN","CJ","KIT","M","M²","M³","KG","G","L","RL (ROLO)","CX"]},
  {teste:/\bpeso\b/,valores:["20 G","50 G","100 G","120 G","250 G","500 G","1 KG","2 KG","5 KG","10 KG"]},
  {teste:/grau de protecao|\bip\b/,valores:["IP20","IP21","IP30","IP40","IP44","IP54","IP55","IP65","IP66","IP67","IP68","IP69K"]},
  {teste:/montagem|tipo de fixacao|\bfixacao\b/,valores:["TRILHO DIN 35","PAINEL","PAREDE","PISO","POSTE","EMBUTIDO","RACK 19 POL.","FLANGE"]},
  {teste:/conexao|tecnologia de conexao/,valores:["MOLA","PUSH-IN","PARAFUSO","CONECTOR PLUGÁVEL","BORNE REMOVÍVEL","RJ45","M12","M8","USB","FIBRA ÓPTICA"]},
  {teste:/\btensao\b/,valores:["5 VDC","12 VDC","24 VDC","48 VDC","110 VDC","110 VAC","127 VAC","220 VAC","230 VAC","380 VAC","400 VAC","440 VAC","480 VAC","690 VAC"]},
  {teste:/\bcorrente\b|\bconsumo\b/,valores:["20 MA","100 MA","250 MA","500 MA","1 A","2 A","5 A","10 A","16 A","20 A","25 A","32 A","40 A","63 A","80 A","100 A","125 A"]},
  {teste:/\bfrequencia\b/,valores:["50 HZ","60 HZ","50 ... 60 HZ","400 HZ","1 KHZ","4 KHZ","8 KHZ","16 KHZ"]},
  {teste:/\bpotencia\b/,valores:["0,18 KW","0,25 KW","0,37 KW","0,55 KW","0,75 KW","1,5 KW","2,2 KW","4 KW","7,5 KW","11 KW","15 KW","22 KW"]},
  {teste:/temperatura/,valores:["-40 ... 70 °C","-25 ... 60 °C","-20 ... 55 °C","0 ... 50 °C","0 ... 60 °C"]},
  {teste:/altura|largura|profundidade|diametro|comprimento/,valores:["3 MM","5 MM","10 MM","20 MM","22 MM","30 MM","45 MM","50 MM","72 MM","100 MM","120 MM","150 MM","200 MM","300 MM","500 MM"]},
  {teste:/secao transversal|secao nominal|secao do condutor/,valores:["0,5 MM²","0,75 MM²","1 MM²","1,5 MM²","2,5 MM²","4 MM²","6 MM²","10 MM²","16 MM²","25 MM²","35 MM²","50 MM²","70 MM²","95 MM²"]},
  {teste:/\bcor\b/,valores:["BRANCO","CINZA","PRETO","AZUL","AZUL-CLARO","VERDE","VERDE/AMARELO","AMARELO","LARANJA","VERMELHO","MARROM"]},
  {teste:/\bmaterial\b|material de construcao/,valores:["AÇO CARBONO","AÇO GALVANIZADO","AÇO INOX 304","AÇO INOX 316","ALUMÍNIO","COBRE","LATÃO","POLIAMIDA","POLICARBONATO","PVC","ABS"]},
  {teste:/\bfases\b|numero de fases/,valores:["1F","2F","3F","MONOFÁSICO","BIFÁSICO","TRIFÁSICO"]},
  {teste:/\bpolos\b|numero de polos/,valores:["1 POLO","2 POLOS","3 POLOS","4 POLOS","MONOPOLAR","BIPOLAR","TRIPOLAR","TETRAPOLAR"]},
  {teste:/quantidade de canais|\bcanais\b/,valores:["1 CANAL","2 CANAIS","4 CANAIS","8 CANAIS","16 CANAIS","32 CANAIS"]},
  {teste:/quantidade de (entradas|saidas|portas|contatos|condutores|posicoes|vias)/,valores:["1","2","3","4","5","6","7","8","12","16","24","32"]},
  {teste:/\bprotocolo\b/,valores:["MODBUS RTU","MODBUS TCP","PROFINET","PROFIBUS DP","ETHERNET/IP","CANOPEN","DEVICE NET","IO-LINK","OPC UA","MQTT"]},
  {teste:/\bnorma\b/,valores:["IEC 60079","IEC 60204-1","IEC 60529","IEC 60947","IEC 61131-2","IEC 61800-5-1","NBR IEC 61439","UL 508"]},
  {teste:/\bsim\b|\bnao\b|integrado|gerenciavel|iluminado/,valores:["SIM","NÃO","A VERIFICAR"]}
];

function chaveCampo(c){
  return (c.id+" "+c.label).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}
function opcoesUnicas(valores){
  const vistos=new Set();
  return valores.filter(v=>{
    const chave=String(v||"").trim().toLocaleUpperCase("pt-BR");
    if(!chave||vistos.has(chave))return false;
    vistos.add(chave);return true;
  });
}
const UNIDADES_POR_FAMILIA={
  tensao:["MV","V","KV","VAC","VCA","VDC","VCC"],
  corrente:["µA","MA","A","KA","ACA","ACC"],
  comprimento:["MM","CM","M","KM"],
  secao:["MM²","CM²","M²","AWG"],
  massa:["MG","G","KG","T"],
  frequencia:["HZ","KHZ","MHZ","GHZ"],
  potencia:["W","KW","MW","VA","KVA","MVA","CV","HP"],
  dados:["KBPS","MBPS","GBPS","TBPS"],
  tempo:["MS","S","MIN","H"],
  rotacao:["RPM"],
  temperatura:["°C","°F"],
  percentual:["%"],
  pressao:["PA","KPA","MPA","BAR","PSI"],
  resistencia:["Ω","KΩ","MΩ"],
  energia:["J","KJ","MJ"],
  nivel:["DB"]
};
const ROTULOS_UNIDADE={
  MV:"mV",KV:"kV",VAC:"V AC",VCA:"V CA",VDC:"V DC",VCC:"V CC",
  "µA":"µA",MA:"mA",KA:"kA",MM:"mm",CM:"cm",KM:"km","MM²":"mm²","CM²":"cm²","M²":"m²",
  MG:"mg",G:"g",KG:"kg",HZ:"Hz",KHZ:"kHz",MHZ:"MHz",GHZ:"GHz",
  KW:"kW",MW:"MW",KVA:"kVA",MVA:"MVA",KBPS:"kbps",MBPS:"Mbps",GBPS:"Gbps",TBPS:"Tbps",
  MS:"ms",MIN:"min",KPA:"kPa",MPA:"MPa",KΩ:"kΩ",MΩ:"MΩ",KJ:"kJ",MJ:"MJ",DB:"dB"
};
function campoUsaUnidadeSeparada(c){
  return Boolean(c&&c.unidade&&c.tipo!=="textarea");
}
function unidadesCompativeis(unidade){
  const padrao=String(unidade||"").toUpperCase();
  const familia=familiaUnidade(padrao);
  return opcoesUnicas([padrao,...(UNIDADES_POR_FAMILIA[familia]||[padrao])]);
}
function rotuloUnidade(unidade){
  const u=String(unidade||"").toUpperCase();
  return ROTULOS_UNIDADE[u]||u;
}
function primeiraUnidade(ex,padrao,padraoSaida){
  const achado=String(ex||"").toUpperCase().match(padrao);
  return achado?padraoSaida(achado[0]):"";
}
function unidadeUnicaDoExemplo(exemplo){
  const ex=String(exemplo||"").toUpperCase();
  const regras=[
    [/(?:°|º)\s*C\b/,"°C"],
    [/\bMM\s*(?:²|2)(?:\s|$|[),;/])/,"MM²"],
    [/\b(KV|VDC|VCC|VAC|VCA|V)\b/,m=>m[1]],
    [/\b(MA|KA|ACA|ACC|A)\b/,m=>m[1]],
    [/\b(GHZ|MHZ|KHZ|HZ)\b/,m=>m[1]],
    [/\b(MVA|KVA|VA|MW|KW|W|CV|HP)\b/,m=>m[1]],
    [/\b(TBPS|GBPS|MBPS|KBPS)\b/,m=>m[1]],
    [/\b(MG|KG|G)\b/,m=>m[1]],
    [/\b(RPM)\b/,"RPM"],
    [/\b(MS)\b/,"MS"],
    [/[MKG]?Ω|\b(?:MOHM|KOHM|OHM)\b/,m=>m[0].toUpperCase()],
    [/\b(MJ|KJ|J)\b/,m=>m[1]],
    [/\b(MPA|KPA|PA|BAR|PSI)\b/,m=>m[1]],
    [/\b(DB)\b/,"DB"]
  ];
  const encontradas=[];
  regras.forEach(([padrao,saida])=>{
    const achado=ex.match(padrao);
    if(achado)encontradas.push(typeof saida==="function"?saida(achado):saida);
  });
  return encontradas.length===1?encontradas[0]:"";
}
function inferirUnidadeCampo(c){
  if(c.tipo==="textarea")return "";
  const chave=chaveCampo(c);
  const ex=String(c.ex||"").toUpperCase();
  if(/certific|fator de potencia|contatos de potencia|saidas de video/.test(chave))return "";
  if(/temperatura/.test(chave))return "°C";
  if(/secao transversal|secao nominal|secao do condutor/.test(chave))return "MM²";
  if(/altura|largura|profundidade|diametro|comprimento|dimensoes|distancia/.test(chave))return "MM";
  if(/\bpeso\b/.test(chave))return /\bKG\b/.test(ex)?"KG":"G";
  if(/awg|quantidade|numero de|modelo|part number|referencia|fabricante|certificado|grau de protecao|\bip\b|protocolo|norma|\bcor\b|tipo de|formato|montagem|fixacao/.test(chave))return "";
  if(/frequencia/.test(chave))return /\bKHZ\b/.test(ex)?"KHZ":"HZ";
  if(/potencia aparente/.test(chave))return /\bMVA\b/.test(ex)?"MVA":/\bKVA\b/.test(ex)?"KVA":"VA";
  if(/\bpotencia\b/.test(chave)){
    const detectada=primeiraUnidade(ex,/\b(MVA|KVA|VA|MW|KW|W|CV|HP|MA|KA|A)\b/,u=>u);
    return detectada||"W";
  }
  if(/\btensao\b/.test(chave)){
    const unidades=[...ex.matchAll(/\b(KV|VDC|VCC|VAC|VCA|V)\b/g)].map(m=>m[1]);
    return new Set(unidades).size>1?"":(unidades[0]||"V");
  }
  if(/\bcorrente\b|\bconsumo\b/.test(chave)){
    return primeiraUnidade(ex,/\b(MA|KA|ACA|ACC|A)\b/,u=>u)||"A";
  }
  if(/\bvelocidade\b|taxa de transmissao/.test(chave)){
    return primeiraUnidade(ex,/\b(GBPS|MBPS|KBPS|RPM)\b/,u=>u);
  }
  if(/\btempo\b/.test(chave))return /\bMS\b/.test(ex)?"MS":"S";
  if(/eficiencia|rendimento|sobrecarga/.test(chave))return "%";
  if(/\bpressao\b/.test(chave))return /\bKPA\b/.test(ex)?"KPA":"BAR";
  return unidadeUnicaDoExemplo(ex);
}
function enriquecerCampos(){
  Object.values(GRUPOS).forEach(g=>{
    g.campos.forEach(c=>{
      if(c.tipo!=="textarea"){
        const chave=chaveCampo(c);
        const sugestoes=OPCOES_PADRAO.filter(p=>p.teste.test(chave)).flatMap(p=>p.valores);
        c.ops=opcoesUnicas([c.ex,...(c.ops||[]),...sugestoes]);
      }
      c.unidade=inferirUnidadeCampo(c);
    });
  });
}
enriquecerCampos();

const MATKL_LABELS={
  disjuntor:"ELE-DISJ - Disjuntores",rele:"ELE-RELÉ - Reles",borne:"ELE-BORN - Bornes e Terminais",
  contatora:"ELE-CONT - Contatoras",
  transformador:"ELE-TRAF - Transformadores",inversor:"ELE-INV  - Inversores de Frequência",
  fonte:"ELE-FONT - Fontes de Alimentação",switch:"ELE-SWIT - Switches Industriais",
  cabo:"ELE-CABO - Cabos",painel:"ELE-PAIN - Paineis / Quadros / Caixas",
  botao:"ELE-BOTO - Botoes e Pulsadores",chave:"ELE-CHAV - Chaves Seletoras",
  sinaleiro:"ELE-SINA - Sinaleiros / Pilotos",rele_seg:"ELE-RSEG - Reles de Seguranca",
  disjuntor_dr:"ELE-DR   - Disjuntores DR / Diferenciais",
  barreira_prot:"ELE-BPROT - Barreiras de Proteção Intrinseca",
  barreira_seg:"ELE-BSEG  - Barreiras de Seguranca Intrinseca",
  sensor:"ELE-SENS  - Sensores",
  canaleta:"ELE-CANAL - Canaletas",
  trilho:"ELE-TRIL  - Trilhos DIN",
  modulo_io:"ELE-MOD   - Modulos de I/O",
  clp:"ELE-CLP   - CLPs / Controladores",
  etiqueta:"ELE-ETIQ  - Etiquetas / Identificação",
  acessorio:"ELE-ACES  - Acessorios"
};
Object.assign(MATKL_LABELS,{
  rele_cj:"ELE-RELÉ - Conjuntos de Relé",
  borne_dist:"ELE-BORN - Bornes de Distribuição",
  conversor:"ELE-MOD   - Conversores de Protocolo",
  acoplador:"ELE-ACOP  - Acopladores",
  computador:"ELE-COMP  - Computadores Industriais",
  painel_quadro:"ELE-PAIN  - Paineis / Quadros / Caixas",
  barramento:"ELE-ACES  - Barramentos"
});

// =====================================================================
//  PRODUTOS PERSONALIZADOS E PERSISTENCIA LOCAL
// =====================================================================
const GRUPOS_NATIVOS=new Set(Object.keys(GRUPOS));
const STORAGE_PRODUTOS="toledo.sap.produtos-personalizados.v1";
const SCHEMA_REGRAS="toledo.sap.regras";
const VERSAO_SCHEMA_REGRAS=1;
let produtosPersonalizados={};
let produtoEmEdicao=null;
let camposEditor=[];

function clonarDados(valor){return JSON.parse(JSON.stringify(valor));}
function slugProduto(valor){
  return String(valor||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,48);
}
function idCampoRegra(valor){
  let id=String(valor||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-zA-Z0-9_]+/g,"_").replace(/^_+|_+$/g,"").slice(0,64);
  if(/^\d/.test(id))id="campo_"+id;
  return id;
}
function armazenamentoLocalDisponivel(){
  try{
    if(typeof localStorage==="undefined")return false;
    const teste="__toledo_sap_teste__";
    localStorage.setItem(teste,"1");localStorage.removeItem(teste);
    return true;
  }catch(_){return false;}
}
function aplicarModeloRegra(modelo,v){
  return String(modelo||"").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,(_,id)=>v(id)||"")
    .replace(/\s+/g," ").replace(/\s+([,.;:/])/g,"$1").trim();
}
function sanitizarCampoPersonalizado(c,indice){
  const tipo=["text","select","textarea"].includes(c&&c.tipo)?c.tipo:"text";
  const id=idCampoRegra(c&&c.id)||("campo_"+(indice+1));
  const cond=c&&c.condicao&&c.condicao.campo?{
    campo:idCampoRegra(c.condicao.campo),
    operador:["igual","diferente","contem","preenchido","vazio"].includes(c.condicao.operador)?c.condicao.operador:"igual",
    valor:String(c.condicao.valor||"").trim()
  }:null;
  return{
    id,
    label:String(c&&c.label||id).trim().slice(0,120),
    req:Boolean(c&&c.req),
    ex:String(c&&c.ex||"").trim().slice(0,500),
    tipo,
    ops:opcoesUnicas([...(Array.isArray(c&&c.ops)?c.ops:[]),c&&c.ex].map(v=>String(v||"").trim()).filter(Boolean)),
    saida:String(c&&c.saida||c&&c.label||id).trim().slice(0,120).toUpperCase(),
    unidade:String(c&&c.unidade||"").trim().slice(0,16).toUpperCase(),
    naDescricao:c&&c.naDescricao!==false,
    ordemDescricao:Number.isFinite(Number(c&&c.ordemDescricao))?Number(c.ordemDescricao):indice+1,
    condicao:cond
  };
}
function sanitizarProdutoPersonalizado(def){
  const idBase=slugProduto(def&&def.id||def&&def.nome);
  const id=idBase.startsWith("custom_")?idBase:"custom_"+idBase;
  const campos=(Array.isArray(def&&def.campos)?def.campos:[]).slice(0,120).map(sanitizarCampoPersonalizado);
  const ids=new Set();
  campos.forEach((c,i)=>{
    let candidato=c.id||("campo_"+(i+1));
    let n=2;
    while(ids.has(candidato))candidato=c.id+"_"+n++;
    c.id=candidato;ids.add(candidato);
    if(c.condicao&&(!ids.has(c.condicao.campo)&&!campos.some(outro=>outro.id===c.condicao.campo)))c.condicao=null;
  });
  return{
    id,
    nome:String(def&&def.nome||"Produto Personalizado").trim().slice(0,120),
    matkl:String(def&&def.matkl||"SEM-MATKL").trim().slice(0,40).toUpperCase(),
    tituloModelo:String(def&&def.tituloModelo||"{{fabricante}} {{modelo}}").trim().slice(0,500),
    cabecalhoModelo:String(def&&def.cabecalhoModelo||def&&def.nome||"PRODUTO PERSONALIZADO").trim().slice(0,500),
    campos,
    personalizado:true,
    criadoEm:String(def&&def.criadoEm||new Date().toISOString()),
    atualizadoEm:String(def&&def.atualizadoEm||new Date().toISOString())
  };
}
function avaliarCondicaoCampo(c,getter){
  if(!c||!c.condicao||!c.condicao.campo)return true;
  return avaliarCondicaoGenerica(c.condicao,getter);
}
// Avaliador generico usado tanto por c.condicao (visibilidade) quanto por
// c.reqCondicao (obrigatoriedade condicional). Suporta operador "em" com
// lista de valores em `valores` (ou `valor` separado por virgula).
function avaliarCondicaoGenerica(cond,getter){
  if(!cond||!cond.campo)return true;
  const atual=String(getter(cond.campo)||"").trim();
  const a=atual.toLocaleUpperCase("pt-BR");
  const esperado=String(cond.valor||"").trim();
  const e=esperado.toLocaleUpperCase("pt-BR");
  switch(cond.operador){
    case"diferente":return a!==e;
    case"contem":return a.includes(e);
    case"preenchido":return Boolean(atual);
    case"vazio":return !atual;
    case"em":{
      const lista=Array.isArray(cond.valores)&&cond.valores.length
        ?cond.valores
        :String(cond.valor||"").split(/[,;|]/);
      return lista.map(v=>String(v).trim().toLocaleUpperCase("pt-BR")).filter(Boolean).includes(a);
    }
    case"naoEm":{
      const lista=Array.isArray(cond.valores)&&cond.valores.length
        ?cond.valores
        :String(cond.valor||"").split(/[,;|]/);
      return !lista.map(v=>String(v).trim().toLocaleUpperCase("pt-BR")).filter(Boolean).includes(a);
    }
    default:return a===e;
  }
}
// Retorna true quando o campo esta efetivamente obrigatorio no momento.
// Considera req estatico + reqCondicao dinamica (ex.: Preco obrigatorio
// somente para ZCOM/HAWA/ROH).
function campoObrigatorioAtivo(c,getter){
  if(!c||!c.req)return false;
  if(!c.reqCondicao||!c.reqCondicao.campo)return true;
  return avaliarCondicaoGenerica(c.reqCondicao,getter||valorBrutoCampo);
}
// Descricao curta usada como dica no label quando ha reqCondicao.
function descricaoReqCondicional(c){
  if(!c||!c.reqCondicao||!c.reqCondicao.campo)return"";
  const lista=Array.isArray(c.reqCondicao.valores)&&c.reqCondicao.valores.length
    ?c.reqCondicao.valores
    :String(c.reqCondicao.valor||"").split(/[,;|]/).map(v=>v.trim()).filter(Boolean);
  const alvos=lista.join("/");
  switch(c.reqCondicao.operador){
    case"em":return alvos?"obrigatório para "+alvos:"";
    case"naoEm":return alvos?"obrigatório exceto "+alvos:"";
    case"diferente":return alvos?"obrigatório se diferente de "+alvos:"";
    case"preenchido":return"obrigatório se "+(c.reqCondicao.campo)+" preenchido";
    case"vazio":return"";
    default:return alvos?"obrigatório se "+alvos:"";
  }
}
function hidratarProdutoPersonalizado(def){
  const limpo=sanitizarProdutoPersonalizado(def);
  const campos=limpo.campos.map(c=>({...c}));
  campos.forEach(c=>{
    if(c.tipo!=="textarea")c.ops=opcoesUnicas([c.ex,...(c.ops||[])]);
    if(!c.unidade)c.unidade=inferirUnidadeCampo(c);
  });
  const g={
    nome:limpo.nome,matkl:limpo.matkl,personalizado:true,
    tituloModelo:limpo.tituloModelo,cabecalhoModelo:limpo.cabecalhoModelo,
    campos,
    ordem:campos.filter(c=>c.naDescricao!==false).sort((a,b)=>a.ordemDescricao-b.ordemDescricao).map(c=>c.id)
  };
  g.montarTitulo=v=>aplicarModeloRegra(g.tituloModelo,v);
  g.cabecalho=v=>aplicarModeloRegra(g.cabecalhoModelo,v)||g.nome;
  return{def:limpo,grupo:g};
}
function removerProdutosPersonalizadosRuntime(){
  Object.keys(GRUPOS).filter(key=>!GRUPOS_NATIVOS.has(key)).forEach(key=>{
    delete GRUPOS[key];delete MATKL_LABELS[key];
    if(typeof GERADORES!=="undefined")delete GERADORES[key];
    if(typeof GRUPOS_DIMENSOES_COMBINADAS!=="undefined")GRUPOS_DIMENSOES_COMBINADAS.delete(key);
  });
}
function registrarProdutoPersonalizado(def){
  const {def:limpo,grupo}=hidratarProdutoPersonalizado(def);
  if(GRUPOS_NATIVOS.has(limpo.id))return false;
  produtosPersonalizados[limpo.id]=limpo;
  GRUPOS[limpo.id]=grupo;
  MATKL_LABELS[limpo.id]=limpo.matkl+" - "+limpo.nome;
  if(typeof GERADORES!=="undefined")GERADORES[limpo.id]=()=>gerarConformePlanilha(limpo.id);
  if(typeof GRUPOS_DIMENSOES_COMBINADAS!=="undefined"&&["altura","largura","profundidade"].every(id=>grupo.campos.some(c=>c.id===id)))GRUPOS_DIMENSOES_COMBINADAS.add(limpo.id);
  return true;
}
function reconstruirSeletorProdutos(selecionar=""){
  const select=document.getElementById("grupo");
  if(!select)return;
  const anterior=document.getElementById("grupoProdutosPersonalizados");
  if(anterior&&typeof anterior.remove==="function")anterior.remove();
  const defs=Object.values(produtosPersonalizados).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
  if(defs.length){
    const bloco=document.createElement("optgroup");
    bloco.id="grupoProdutosPersonalizados";bloco.label="Produtos Personalizados";
    defs.forEach(def=>{
      const op=document.createElement("option");
      op.value=def.id;op.textContent=def.nome;op.dataset.custom="true";bloco.appendChild(op);
    });
    select.appendChild(bloco);
  }
  if(selecionar&&GRUPOS[selecionar])select.value=selecionar;
}
function atualizarStatusPersistencia(mensagem="",erro=false){
  const el=document.getElementById("statusPersistencia");
  if(!el)return;
  const qtd=Object.keys(produtosPersonalizados).length;
  if(mensagem)el.textContent=mensagem;
  else if(armazenamentoLocalDisponivel())el.textContent=qtd+" produto(s) personalizado(s) salvo(s) neste navegador e neste caminho do arquivo. Exporte as regras para manter um backup portatil.";
  else el.textContent=qtd+" produto(s) carregado(s) somente nesta sessao. O armazenamento local esta indisponivel; exporte as regras antes de fechar.";
  el.style.background=erro?"var(--err-bg)":"var(--brand-050)";
  el.style.borderColor=erro?"var(--err-line)":"var(--brand-100)";
  el.style.color=erro?"var(--err)":"var(--brand-800)";
}
function salvarProdutosNoNavegador(){
  if(!armazenamentoLocalDisponivel()){
    atualizarStatusPersistencia("",true);return false;
  }
  try{
    const pacote={schema:SCHEMA_REGRAS,schemaVersion:VERSAO_SCHEMA_REGRAS,produtos:Object.values(produtosPersonalizados)};
    localStorage.setItem(STORAGE_PRODUTOS,JSON.stringify(pacote));
    atualizarStatusPersistencia();return true;
  }catch(_){
    atualizarStatusPersistencia("Não foi possível salvar as regras no navegador. Exporte um backup antes de fechar.",true);
    return false;
  }
}
function carregarProdutosDoNavegador(){
  removerProdutosPersonalizadosRuntime();produtosPersonalizados={};
  if(armazenamentoLocalDisponivel()){
    try{
      const bruto=localStorage.getItem(STORAGE_PRODUTOS);
      if(bruto){
        const pacote=JSON.parse(bruto);
        if(pacote&&pacote.schema===SCHEMA_REGRAS&&Array.isArray(pacote.produtos)){
          pacote.produtos.forEach(registrarProdutoPersonalizado);
        }
      }
    }catch(_){
      atualizarStatusPersistencia("As configurações locais não puderam ser lidas. Importe o último backup de regras.",true);
    }
  }
  reconstruirSeletorProdutos();atualizarStatusPersistencia();
}
function baixarJSONLocal(conteudo,nome){
  const blob=new Blob([JSON.stringify(conteudo,null,2)],{type:"application/json;charset=utf-8"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=nome;
  document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(()=>URL.revokeObjectURL(a.href),500);
}
function exportarRegrasPersonalizadas(){
  const produtos=Object.values(produtosPersonalizados);
  if(!produtos.length){toast("warn","Sem produtos personalizados","Cadastre um produto antes de exportar as regras.");return;}
  const pacote={schema:SCHEMA_REGRAS,schemaVersion:VERSAO_SCHEMA_REGRAS,aplicacao:"Gerador de Materiais SAP",exportadoEm:new Date().toISOString(),produtos};
  baixarJSONLocal(pacote,"regras_produtos_sap_"+new Date().toISOString().slice(0,10)+".json");
  toast("ok","Backup exportado","As regras personalizadas foram exportadas em JSON.");
}
function importarRegrasPersonalizadas(input){
  const arquivo=input.files&&input.files[0];if(!arquivo)return;
  const reader=new FileReader();
  reader.onload=e=>{
    try{
      const pacote=JSON.parse(e.target.result);
      if(!pacote||pacote.schema!==SCHEMA_REGRAS||Number(pacote.schemaVersion)!==VERSAO_SCHEMA_REGRAS||!Array.isArray(pacote.produtos))throw new Error("schema");
      const importados={};
      pacote.produtos.forEach(def=>{
        const limpo=sanitizarProdutoPersonalizado(def);
        const ids=limpo.campos.map(c=>c.id);
        const tokens=[...limpo.tituloModelo.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map(m=>m[1]);
        if(!def.id||!def.nome||!def.matkl||!def.tituloModelo||limpo.id==="custom_")throw new Error("dados");
        if(GRUPOS_NATIVOS.has(limpo.id))throw new Error("nativo");
        if(!limpo.campos.length||new Set(ids).size!==ids.length||tokens.some(token=>!ids.includes(token)))throw new Error("campos");
        importados[limpo.id]=limpo;
      });
      const conflitos=Object.keys(importados).filter(id=>produtosPersonalizados[id]);
      if(conflitos.length&&!confirm("Existem "+conflitos.length+" produto(s) com o mesmo identificador. Deseja substituir pelas regras importadas?"))return;
      Object.assign(produtosPersonalizados,importados);
      removerProdutosPersonalizadosRuntime();
      const defs=Object.values(produtosPersonalizados);produtosPersonalizados={};defs.forEach(registrarProdutoPersonalizado);
      salvarProdutosNoNavegador();reconstruirSeletorProdutos();renderListaProdutosPersonalizados();
      if(grupoAtual&&GRUPOS[grupoAtual]){document.getElementById("grupo").value=grupoAtual;carregarFormulario();}
      toast("ok","Regras importadas",Object.keys(importados).length+" produto(s) personalizado(s) carregado(s).");
    }catch(_){toast("err","Arquivo de regras inválido","Use um JSON exportado pelo gerenciador de produtos desta aplicação.");}
    finally{input.value="";}
  };
  reader.readAsText(arquivo);
}
function abrirGerenciadorProdutos(){
  produtoEmEdicao=null;renderListaProdutosPersonalizados();voltarListaProdutos();
  const dialog=document.getElementById("produtoDialog");
  if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
  agendarAlinhamentoRotulos(dialog);
}
function fecharGerenciadorProdutos(){
  const dialog=document.getElementById("produtoDialog");
  if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");
  const avisos=document.getElementById("dialogToastContainer");
  if(avisos)avisos.innerHTML="";
}
function renderListaProdutosPersonalizados(){
  const lista=document.getElementById("listaProdutosPersonalizados");if(!lista)return;
  const defs=Object.values(produtosPersonalizados).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
  if(!defs.length){
    lista.innerHTML='<div class="empty-config"><strong>Nenhum produto personalizado cadastrado.</strong><br>Use "Novo Produto" para criar os campos e as regras de título e descrição.</div>';return;
  }
  lista.innerHTML=defs.map(def=>
    '<div class="custom-item"><div class="custom-item-info"><div class="custom-item-title">'+escaparHTML(def.nome)+'<span class="badge-custom">Personalizado</span></div>'+
    '<div class="custom-item-meta">'+escaparHTML(def.id)+' · '+escaparHTML(def.matkl)+' · '+def.campos.length+' campos</div></div>'+
    '<div class="custom-item-actions"><button class="btn btn-secondary btn-sm" onclick="abrirEditorProduto(\''+def.id+'\')">Editar</button>'+
    '<button class="btn btn-secondary btn-sm" onclick="duplicarProdutoPersonalizado(\''+def.id+'\')">Duplicar</button>'+
    '<button class="btn btn-ghost btn-sm" onclick="excluirProdutoPersonalizado(\''+def.id+'\')">Excluir</button></div></div>'
  ).join("");
}
function camposIniciaisProduto(){
  return[
    {id:"fabricante",label:"Fabricante",req:true,ex:"WEG",tipo:"text",ops:["WEG","SIEMENS","SCHNEIDER ELECTRIC","WAGO"],saida:"FABRICANTE",unidade:"",naDescricao:true,ordemDescricao:1},
    {id:"modelo",label:"Modelo",req:true,ex:"MODELO-EXEMPLO",tipo:"text",ops:[],saida:"MODELO",unidade:"",naDescricao:true,ordemDescricao:2},
    {id:"partNumber",label:"Part Number / Referência",req:true,ex:"PN-EXEMPLO",tipo:"text",ops:[],saida:"PN",unidade:"",naDescricao:true,ordemDescricao:3},
    {id:"um",label:"Unidade de Medida Base",req:true,ex:"PC",tipo:"select",ops:["PC","UN","CJ","KIT"],saida:"",unidade:"",naDescricao:false,ordemDescricao:4}
  ].map(sanitizarCampoPersonalizado);
}
function preencherEditorProduto(def=null,duplicado=false){
  produtoEmEdicao=def&&!duplicado?def.id:null;
  const base=def?clonarDados(def):null;
  const nome=base?(duplicado?base.nome+" - Cópia":base.nome):"";
  document.getElementById("produtoNome").value=nome;
  document.getElementById("produtoMatkl").value=base?base.matkl:"ELE-";
  document.getElementById("produtoCabecalho").value=base?base.cabecalhoModelo:"";
  document.getElementById("produtoTituloModelo").value=base?base.tituloModelo:"";
  const id=base?(duplicado?"custom_"+slugProduto(nome):base.id):"";
  const campoId=document.getElementById("produtoId");campoId.value=id;campoId.readOnly=Boolean(produtoEmEdicao);
  camposEditor=base?base.campos.map(sanitizarCampoPersonalizado):camposIniciaisProduto();
  document.getElementById("previewRegra").hidden=true;
  renderCamposEditor();
}
function abrirEditorProduto(id=null){
  const def=id?produtosPersonalizados[id]:null;
  preencherEditorProduto(def,false);
  document.getElementById("produtoListaView").hidden=true;
  document.getElementById("produtoEditorView").hidden=false;
}
function duplicarProdutoPersonalizado(id){
  const def=produtosPersonalizados[id];if(!def)return;
  preencherEditorProduto(def,true);
  document.getElementById("produtoListaView").hidden=true;
  document.getElementById("produtoEditorView").hidden=false;
}
function voltarListaProdutos(){
  document.getElementById("produtoEditorView").hidden=true;
  document.getElementById("produtoListaView").hidden=false;
  renderListaProdutosPersonalizados();
}
function atualizarIdProdutoSugerido(){
  if(produtoEmEdicao)return;
  const nome=document.getElementById("produtoNome").value;
  document.getElementById("produtoId").value=nome?"custom_"+slugProduto(nome):"";
}
function sincronizarCamposEditorDoDOM(){
  camposEditor=camposEditor.map((anterior,i)=>{
    const obter=id=>document.getElementById(id+"_"+i);
    if(!obter("pf_label"))return anterior;
    const condCampo=obter("pf_cond_campo").value;
    return sanitizarCampoPersonalizado({
      id:obter("pf_id").value,label:obter("pf_label").value,req:obter("pf_req").checked,
      ex:obter("pf_ex").value,tipo:obter("pf_tipo").value,
      ops:obter("pf_ops").value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean),
      saida:obter("pf_saida").value,unidade:obter("pf_unidade").value,
      naDescricao:obter("pf_descricao").checked,ordemDescricao:Number(obter("pf_ordem").value)||i+1,
      condicao:condCampo?{campo:condCampo,operador:obter("pf_cond_op").value,valor:obter("pf_cond_valor").value}:null
    },i);
  });
}
function opcoesCamposCondicionais(indice,campoAtualId){
  return'<option value="">Sem condicao</option>'+camposEditor.map((c,i)=>i===indice?"":'<option value="'+escaparHTML(c.id)+'"'+(c.id===campoAtualId?" selected":"")+'>'+escaparHTML(c.label||c.id)+'</option>').join("");
}
function renderCamposEditor(){
  const alvo=document.getElementById("camposEditor");if(!alvo)return;
  alvo.innerHTML=camposEditor.map((c,i)=>{
    const cond=c.condicao||{campo:"",operador:"igual",valor:""};
    return'<div class="rule-field-card"><div class="rule-field-head"><div class="rule-field-title">Campo '+(i+1)+' · '+escaparHTML(c.label||c.id)+'</div>'+
      '<div class="rule-field-actions"><button class="icon-btn" onclick="moverCampoEditor('+i+',-1)" title="Mover para cima">&#8593;</button>'+
      '<button class="icon-btn" onclick="moverCampoEditor('+i+',1)" title="Mover para baixo">&#8595;</button>'+
      '<button class="icon-btn danger" onclick="removerCampoEditor('+i+')" title="Excluir campo">&times;</button></div></div>'+
      '<div class="rule-grid">'+
      '<div class="field span-2"><label for="pf_label_'+i+'">Nome do Campo <span class="req">*</span></label><input type="text" id="pf_label_'+i+'" value="'+escaparHTML(c.label)+'" onchange="sincronizarCamposEditorDoDOM();renderCamposEditor()"></div>'+
      '<div class="field"><label for="pf_id_'+i+'">Identificador <span class="req">*</span></label><input type="text" id="pf_id_'+i+'" value="'+escaparHTML(c.id)+'" onchange="sincronizarCamposEditorDoDOM();renderCamposEditor()"></div>'+
      '<div class="field"><label for="pf_tipo_'+i+'">Tipo de Preenchimento</label><select id="pf_tipo_'+i+'"><option value="text"'+(c.tipo==="text"?" selected":"")+'>Texto / sugestoes</option><option value="select"'+(c.tipo==="select"?" selected":"")+'>Lista aberta</option><option value="textarea"'+(c.tipo==="textarea"?" selected":"")+'>Texto longo</option></select></div>'+
      '<div class="field span-2"><label for="pf_ex_'+i+'">Exemplo <span class="req">*</span></label><input type="text" id="pf_ex_'+i+'" value="'+escaparHTML(c.ex)+'" placeholder="Ex.: 24 VDC"></div>'+
      '<div class="field"><label for="pf_unidade_'+i+'">Unidade Padrão</label><input type="text" list="listaUnidadesConfiguraveis" id="pf_unidade_'+i+'" value="'+escaparHTML(c.unidade)+'" placeholder="Ex.: VDC"></div>'+
      '<div class="field"><label for="pf_saida_'+i+'">Rotulo na Descrição</label><input type="text" id="pf_saida_'+i+'" value="'+escaparHTML(c.saida)+'"></div>'+
      '<div class="field span-2"><label for="pf_ops_'+i+'">Opcoes de Preenchimento (uma por linha)</label><textarea id="pf_ops_'+i+'" placeholder="24 VDC&#10;48 VDC&#10;220 VAC">'+escaparHTML((c.ops||[]).filter(v=>v!==c.ex).join("\n"))+'</textarea></div>'+
      '<div class="check-row"><input type="checkbox" id="pf_req_'+i+'"'+(c.req?" checked":"")+'><label for="pf_req_'+i+'">Obrigatório</label></div>'+
      '<div class="check-row"><input type="checkbox" id="pf_descricao_'+i+'"'+(c.naDescricao!==false?" checked":"")+'><label for="pf_descricao_'+i+'">Incluir na descrição</label></div>'+
      '<div class="field"><label for="pf_ordem_'+i+'">Ordem na Descrição</label><input type="number" min="1" id="pf_ordem_'+i+'" value="'+(Number(c.ordemDescricao)||i+1)+'"></div>'+
      '<div class="conditional-box"><div class="field"><label for="pf_cond_campo_'+i+'">Exibir somente se o campo</label><select id="pf_cond_campo_'+i+'">'+opcoesCamposCondicionais(i,cond.campo)+'</select></div>'+
      '<div class="field"><label for="pf_cond_op_'+i+'">Condicao</label><select id="pf_cond_op_'+i+'"><option value="igual"'+(cond.operador==="igual"?" selected":"")+'>for igual a</option><option value="diferente"'+(cond.operador==="diferente"?" selected":"")+'>for diferente de</option><option value="contem"'+(cond.operador==="contem"?" selected":"")+'>contiver</option><option value="preenchido"'+(cond.operador==="preenchido"?" selected":"")+'>estiver preenchido</option><option value="vazio"'+(cond.operador==="vazio"?" selected":"")+'>estiver vazio</option></select></div>'+
      '<div class="field"><label for="pf_cond_valor_'+i+'">Valor da Condicao</label><input type="text" id="pf_cond_valor_'+i+'" value="'+escaparHTML(cond.valor||"")+'" placeholder="Ex.: SIM"></div></div>'+
      '</div></div>';
  }).join("");
  atualizarTokensEditor();
}
function atualizarTokensEditor(){
  const alvo=document.getElementById("tokensTitulo");if(!alvo)return;
  alvo.innerHTML=camposEditor.map(c=>'<button type="button" class="token-btn" onclick="adicionarTokenTitulo(\''+c.id+'\')">{{'+escaparHTML(c.id)+'}}</button>').join("");
}
function adicionarTokenTitulo(id){
  const input=document.getElementById("produtoTituloModelo");
  const token="{{"+id+"}}",inicio=input.selectionStart??input.value.length,fim=input.selectionEnd??inicio;
  input.value=input.value.slice(0,inicio)+(inicio&&input.value[inicio-1]!==" "?" ":"")+token+input.value.slice(fim);
  input.focus();
}
function adicionarCampoEditor(){
  sincronizarCamposEditorDoDOM();
  const n=camposEditor.length+1;
  camposEditor.push(sanitizarCampoPersonalizado({id:"campo_"+n,label:"Novo Campo",req:false,ex:"EXEMPLO",tipo:"text",ops:[],saida:"NOVO CAMPO",unidade:"",naDescricao:true,ordemDescricao:n},n-1));
  renderCamposEditor();
}
function removerCampoEditor(indice){
  sincronizarCamposEditorDoDOM();
  if(camposEditor.length===1){toast("warn","Campo necessário","O produto precisa possuir ao menos um campo.");return;}
  camposEditor.splice(indice,1);renderCamposEditor();
}
function moverCampoEditor(indice,direcao){
  sincronizarCamposEditorDoDOM();
  const destino=indice+direcao;if(destino<0||destino>=camposEditor.length)return;
  [camposEditor[indice],camposEditor[destino]]=[camposEditor[destino],camposEditor[indice]];
  camposEditor.forEach((c,i)=>c.ordemDescricao=i+1);renderCamposEditor();
}
function coletarProdutoEditor(validar=true){
  sincronizarCamposEditorDoDOM();
  const nome=document.getElementById("produtoNome").value.trim();
  let id=slugProduto(document.getElementById("produtoId").value||nome);
  if(id&&!id.startsWith("custom_"))id="custom_"+id;
  const matkl=document.getElementById("produtoMatkl").value.trim().toUpperCase();
  const tituloModelo=document.getElementById("produtoTituloModelo").value.trim();
  const cabecalhoModelo=document.getElementById("produtoCabecalho").value.trim()||nome;
  if(validar){
    if(!nome||!id||!matkl||!tituloModelo){toast("err","Dados obrigatórios","Informe nome, identificador, MATKL e modelo do título.");return null;}
    if(GRUPOS_NATIVOS.has(id)){toast("err","Identificador protegido","Escolha outro identificador. Produtos originais não podem ser substituídos.");return null;}
    if(!produtoEmEdicao&&produtosPersonalizados[id]){toast("err","Identificador existente","Já existe um produto personalizado com esse identificador.");return null;}
    const ids=camposEditor.map(c=>c.id);
    if(new Set(ids).size!==ids.length){toast("err","Campos duplicados","Cada campo deve possuir um identificador único.");return null;}
    if(camposEditor.some(c=>!c.label||!c.id||!c.ex)){toast("err","Campos incompletos","Todos os campos precisam de nome, identificador e exemplo.");return null;}
    const tokens=[...tituloModelo.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map(m=>m[1]);
    const invalidos=tokens.filter(token=>!ids.includes(token));
    if(invalidos.length){toast("err","Variável inválida","O título usa campo inexistente: "+[...new Set(invalidos)].join(", "));return null;}
    if(!camposEditor.some(c=>c.naDescricao!==false)){toast("err","Descrição vazia","Inclua ao menos um campo na descrição.");return null;}
    const condInvalida=camposEditor.find(c=>c.condicao&&(!ids.includes(c.condicao.campo)||c.condicao.campo===c.id));
    if(condInvalida){toast("err","Condição inválida","Revise a condição configurada no campo "+condInvalida.label+".");return null;}
  }
  return sanitizarProdutoPersonalizado({
    id,nome,matkl,tituloModelo,cabecalhoModelo,campos:camposEditor,
    criadoEm:produtoEmEdicao&&produtosPersonalizados[produtoEmEdicao]?produtosPersonalizados[produtoEmEdicao].criadoEm:new Date().toISOString(),
    atualizadoEm:new Date().toISOString()
  });
}
function previsualizarProdutoEditor(){
  const def=coletarProdutoEditor(false);if(!def)return;
  const {grupo}=hidratarProdutoPersonalizado(def);
  const valores=Object.fromEntries(grupo.campos.map(c=>[c.id,c.ex]));
  const getter=id=>{
    const c=grupo.campos.find(campo=>campo.id===id);
    return c&&avaliarCondicaoCampo(c,campoId=>valores[campoId])?valores[id]||"":"";
  };
  document.getElementById("previewTitulo").textContent=trim40(grupo.montarTitulo(getter).toUpperCase());
  const linhas=[grupo.cabecalho(getter).toUpperCase()];
  grupo.ordem.forEach(id=>{
    const c=grupo.campos.find(campo=>campo.id===id);const valor=getter(id);
    if(c&&valor)linhas.push((c.saida||c.label).toUpperCase()+": "+valor.toUpperCase());
  });
  document.getElementById("previewDescricao").textContent=linhas.join("\n");
  document.getElementById("previewRegra").hidden=false;
  document.getElementById("previewRegra").scrollIntoView({behavior:"smooth",block:"nearest"});
}
function salvarProdutoEditor(){
  const def=coletarProdutoEditor(true);if(!def)return;
  if(produtoEmEdicao&&produtoEmEdicao!==def.id)delete produtosPersonalizados[produtoEmEdicao];
  produtosPersonalizados[def.id]=def;
  removerProdutosPersonalizadosRuntime();
  const defs=Object.values(produtosPersonalizados);produtosPersonalizados={};defs.forEach(registrarProdutoPersonalizado);
  const persistiu=salvarProdutosNoNavegador();
  reconstruirSeletorProdutos(def.id);produtoEmEdicao=def.id;
  document.getElementById("grupo").value=def.id;carregarFormulario();
  voltarListaProdutos();
  toast(persistiu?"ok":"warn",persistiu?"Produto salvo":"Produto salvo na sessão",persistiu?"As regras permanecerão neste navegador e podem ser exportadas como backup.":"Exporte as regras antes de fechar a aplicação.");
}
function excluirProdutoPersonalizado(id){
  const def=produtosPersonalizados[id];if(!def)return;
  if(!confirm('Excluir o produto personalizado "'+def.nome+'"? Esta ação não afeta os produtos originais.'))return;
  delete produtosPersonalizados[id];delete GRUPOS[id];delete GERADORES[id];delete MATKL_LABELS[id];
  if(typeof GRUPOS_DIMENSOES_COMBINADAS!=="undefined")GRUPOS_DIMENSOES_COMBINADAS.delete(id);
  salvarProdutosNoNavegador();reconstruirSeletorProdutos();
  if(grupoAtual===id){document.getElementById("grupo").value="";carregarFormulario();}
  renderListaProdutosPersonalizados();toast("ok","Produto excluído","Somente o produto personalizado foi removido.");
}

// =====================================================================
//  ESTADO
// =====================================================================
let grupoAtual="";
let historico=[];
let anexos={};
const CAMPOS_COMUNS=["tipoMaterial","origemMaterial","preco","aplicacao","fabricante","partNumber","um","peso"];

// =====================================================================
//  PERGUNTAS OBRIGATÓRIAS SAP (aplicadas a TODO produto)
// -------------------------------------------------------------------
// Descricao curta e Texto Basico sao gerados automaticamente. Estes
// campos abaixo aparecem no topo do formulario (bloco "Dados SAP Comuns")
// e tambem no final da descricao longa (via g.ordem).
// =====================================================================
const PERGUNTAS_OBRIGATORIAS_SAP=[
  {id:"tipoMaterial",label:"Tipo de material",req:true,tipo:"select",ops:["ZCOM","HAWA","HALB","ZPRO","ROH"],ex:"ZCOM",unidade:"",saida:"TIPO DE MATERIAL"},
  {id:"origemMaterial",label:"Origem",req:true,tipo:"select",ops:["Nacional","Importado"],ex:"Nacional",unidade:"",saida:"ORIGEM"},
  {id:"preco",label:"Preço (unitário)",req:true,reqCondicao:{campo:"tipoMaterial",operador:"em",valores:["ZCOM","HAWA","ROH"]},tipo:"text",ex:"1250,00",unidade:"",saida:"PREÇO UNITÁRIO"},
  {id:"aplicacao",label:"Aplicação / Centro de Lucro",req:false,tipo:"text",ex:"Balança Prix 5 Selo",unidade:"",saida:"APLICAÇÃO"}
];

// Insere as perguntas obrigatorias SAP no TOPO de g.campos e garante que
// aparecam no final da descricao longa (g.ordem). Idempotente.
function assegurarPerguntasObrigatoriasSAP(g){
  if(!g||!Array.isArray(g.campos))return;
  // 1) Inserir campos que ainda nao existem, mantendo ordem relativa.
  PERGUNTAS_OBRIGATORIAS_SAP.forEach((modelo,i)=>{
    if(g.campos.some(c=>c&&c.id===modelo.id))return;
    const novo={...modelo};
    if(novo.reqCondicao)novo.reqCondicao={...novo.reqCondicao};
    g.campos.splice(Math.min(i,g.campos.length),0,novo);
  });
  // 2) Anexar ao final de g.ordem para aparecer na descricao longa.
  if(Array.isArray(g.ordem)){
    PERGUNTAS_OBRIGATORIAS_SAP.forEach(modelo=>{
      const jaTem=g.ordem.some(token=>typeof token==="string"&&token===modelo.id);
      if(!jaTem)g.ordem.push(modelo.id);
    });
  }
}

// Garante que TODO produto tenha a pergunta "\u00c1 Classificada?" no formulario.
// Chamada de forma idempotente a partir de carregarFormulario(), sem alterar
// os campos ja existentes nos produtos que ja definem essa pergunta.
function assegurarPerguntaAreaClassificada(g){
  if(!g||!Array.isArray(g.campos))return;
  if(g.campos.some(c=>c&&c.id==="areaClass"))return;
  const campo={id:"areaClass",label:"Área Classificada?",req:false,tipo:"select",ops:["","Não","Sim"]};
  let idx=g.campos.findIndex(c=>c&&!CAMPOS_COMUNS.includes(c.id));
  if(idx<0)idx=g.campos.length;
  g.campos.splice(idx,0,campo);
}
// Garante que TODO produto tenha as perguntas "Marcação Ex" e "Certificado Ex",
// exibidas apenas quando areaClass === "Sim" (via c.condicao). Idempotente.
function assegurarPerguntasCertificadoMarcacao(g){
  if(!g||!Array.isArray(g.campos))return;
  const cond={campo:"areaClass",operador:"igual",valor:"Sim"};
  function inserir(campo){
    let idx=g.campos.findIndex(c=>c&&!CAMPOS_COMUNS.includes(c.id));
    if(idx<0)idx=g.campos.length;
    g.campos.splice(idx,0,campo);
  }
  if(!g.campos.some(c=>c&&c.id==="marcacaoEx")){
    inserir({id:"marcacaoEx",label:"Marcação Ex (se área classificada)",req:false,ex:"Ex e II 2G",tipo:"text",condicao:cond});
  }
  if(!g.campos.some(c=>c&&c.id==="certificadoEx")){
    inserir({id:"certificadoEx",label:"Certificado Ex (se área classificada)",req:false,ex:"TÜV 23.0203 X",tipo:"text",condicao:cond});
  }
}
const TIPOS_ICONE_PRODUTO={
  disjuntor:"bolt",rele:"relay",borne:"terminal",transformador:"transformer",inversor:"wave",
  fonte:"battery",switch:"network",cabo:"cable",painel:"panel",botao:"button",
  chave:"controls",sinaleiro:"signal",rele_seg:"shield",disjuntor_dr:"shieldBolt",
  barreira_prot:"barrier",barreira_seg:"shield",sensor:"sensor",canaleta:"channel",
  trilho:"rail",modulo_io:"module",clp:"cpu",etiqueta:"tag",acessorio:"tool",
  rele_cj:"relay",borne_dist:"terminal",conversor:"convert",acoplador:"link",
  computador:"monitor",painel_quadro:"panel",barramento:"busbar",contatora:"bolt"
};
const DESENHOS_ICONE_PRODUTO={
  bolt:'<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>',
  relay:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h3l4 6h3M7 15h3l4-6h3"/>',
  terminal:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><path d="M1 12h5m12 0h5"/>',
  transformer:'<path d="M8 5c-3 0-3 4 0 4s3 4 0 4-3 4 0 4M16 5c-3 0-3 4 0 4s3 4 0 4-3 4 0 4M12 3v18"/>',
  wave:'<path d="M2 12c2.5-8 5.5 8 8 0s5.5 8 8 0 3.5-6 4-3"/>',
  battery:'<rect x="3" y="6" width="16" height="12" rx="2"/><path d="M21 10v4M7 12h4m-2-2v4m5-2h2"/>',
  network:'<circle cx="5" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="m7 11 10-5M7 13l10 5"/>',
  cable:'<path d="M7 2v5m4-5v5M5 7h8v3a4 4 0 0 1-4 4v2a4 4 0 0 0 4 4h6"/><path d="M17 18h4v4h-4z"/>',
  panel:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h3m3 0h2M8 15h8"/><circle cx="8" cy="18" r="1"/>',
  button:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  controls:'<path d="M4 7h7m4 0h5M4 17h3m4 0h9"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  signal:'<rect x="7" y="2" width="10" height="20" rx="3"/><circle cx="12" cy="7" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="17" r="2"/>',
  shield:'<path d="M12 2 20 5v6c0 5-3.3 8.6-8 11-4.7-2.4-8-6-8-11V5z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
  shieldBolt:'<path d="M12 2 20 5v6c0 5-3.3 8.6-8 11-4.7-2.4-8-6-8-11V5z"/><path d="m13 6-4 7h3l-1 5 4-7h-3z"/>',
  barrier:'<path d="M5 3v18M19 3v18M5 7h14M5 12h14M5 17h14"/><path d="m8 7 3 5-3 5m8-10-3 5 3 5"/>',
  sensor:'<circle cx="5" cy="12" r="2"/><path d="M9 8a6 6 0 0 1 0 8m4-12a11 11 0 0 1 0 16"/>',
  channel:'<path d="M3 5h18v14H3zM7 5v14m10-14v14"/><path d="M7 9h10m-10 6h10"/>',
  rail:'<path d="M3 7h18M3 17h18M6 7v10m12-10v10"/><path d="M9 10h6v4H9z"/>',
  module:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h3m2 0h3M8 15h8M2 7h3m14 0h3M2 17h3m14 0h3"/>',
  cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4m14-6h4m-4 6h4"/>',
  tag:'<path d="M20 13 13 20 4 11V4h7z"/><circle cx="8.5" cy="8.5" r="1.5"/>',
  tool:'<path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 8.4 7.2 6.1 4.9a4 4 0 0 0 5 5L19 17.8 16.8 20l-7.9-7.9"/>',
  convert:'<path d="M4 7h13l-3-3m3 3-3 3M20 17H7l3 3m-3-3 3-3"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/>',
  monitor:'<rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  busbar:'<path d="M3 6h18v4H3zM3 14h18v4H3z"/><circle cx="7" cy="8" r="1"/><circle cx="17" cy="16" r="1"/>',
  component:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM2 9h3m14 0h3M2 15h3m14 0h3M9 2v3m6-3v3m-6 14v3m6-3v3"/>'
};
function tipoIconeProduto(chave,grupo){
  if(TIPOS_ICONE_PRODUTO[chave])return TIPOS_ICONE_PRODUTO[chave];
  const nome=String(grupo&&grupo.nome||chave||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
  if(nome.includes("FONTE")||nome.includes("ALIMENTAÇÃO"))return"battery";
  if(nome.includes("DISJUNTOR"))return"bolt";
  if(nome.includes("RELÉ"))return"relay";
  if(nome.includes("BORNE")||nome.includes("TERMINAL"))return"terminal";
  if(nome.includes("SENSOR"))return"sensor";
  if(nome.includes("PAINEL")||nome.includes("QUADRO")||nome.includes("CAIXA"))return"panel";
  if(nome.includes("CABO"))return"cable";
  if(nome.includes("SWITCH")||nome.includes("REDE"))return"network";
  if(nome.includes("COMPUTADOR")||nome.includes("IHM"))return"monitor";
  return"component";
}
function renderIconeProduto(chave,grupo){
  const tipo=tipoIconeProduto(chave,grupo);
  return'<span class="product-title-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+DESENHOS_ICONE_PRODUTO[tipo]+'</svg></span>';
}

// =====================================================================
//  FORMULARIO
// =====================================================================
function carregarFormulario(){
  const key=document.getElementById("grupo").value;
  grupoAtual=key;
  const fc=document.getElementById("formCard");
  const cc=document.getElementById("complementarCard");
  const rc=document.getElementById("resultCard");
  if(!key){fc.style.display="none";cc.style.display="none";rc.classList.remove("visible");rc.style.display="none";return;}
  const g=GRUPOS[key];
  assegurarPerguntasObrigatoriasSAP(g);
  assegurarPerguntaAreaClassificada(g);
  assegurarPerguntasCertificadoMarcacao(g);
  document.getElementById("formTitle").innerHTML=renderIconeProduto(key,g)+'<span class="product-title-text">'+escaparHTML(g.nome)+' - Campos de Cadastro SAP</span>';
  let html='<p class="section-label">Dados SAP Comuns</p><div class="field-grid">';
  g.campos.filter(c=>CAMPOS_COMUNS.includes(c.id)).forEach(c=>{html+=renderCampo(c);});
  html+='</div>';
  const tec=g.campos.filter(c=>!CAMPOS_COMUNS.includes(c.id));
  if(tec.length){html+='<p class="section-label" style="margin-top:22px">Atributos Técnicos - '+g.nome+'</p><div class="field-grid">';tec.forEach(c=>{html+=renderCampo(c);});html+='</div>';}
  document.getElementById("formBody").innerHTML=html;
  document.getElementById("nomePastaAnexos").value="";
  atualizarCondicionais();
  fc.style.display="block";cc.style.display="block";
  rc.classList.remove("visible");rc.style.display="none";
  anexos={};renderAnexos();
  atualizarStatusPastaAnexos(
    pastaRaizAnexosHandle
      ? 'Diretório vinculado: "'+pastaRaizAnexosHandle.name+'". A estrutura CADASTRO DE MATERIAIS \\ '+nomePastaTipoProduto(g,key)+' \\ Título sera resolvida automaticamente.'
      : "Primeiro uso: selecione a pasta CADASTRO DE MATERIAIS quando solicitado. Nas proximas gravacoes, a estrutura sera criada automaticamente.",
    pastaRaizAnexosHandle?"ok":""
  );
  document.getElementById("dataPortal").value="";
  document.getElementById("macrosEplan").value="";
  atualizarFluxoEplan();
  atualizarAvisoAmbienteAnexos();
}

function escaparHTML(v){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function exemploCampo(c){
  const exemplo=String(c.ex||((c.ops||[]).find(Boolean))||"").replace(/^ex\.?:?\s*/i,"");
  if(!campoUsaUnidadeSeparada(c))return"Ex.: "+exemplo;
  return"Ex.: "+separarValorEUnidade(exemplo,unidadeInicialCampo(c,exemplo),unidadesCompativeis(c.unidade)).valor;
}
function opcoesValorCampo(c){
  if(!campoUsaUnidadeSeparada(c))return(c.ops||[]).filter(Boolean);
  const unidades=unidadesCompativeis(c.unidade);
  return opcoesUnicas((c.ops||[]).filter(Boolean).map(valor=>separarValorEUnidade(valor,unidadeInicialCampo(c,valor),unidades).valor).filter(Boolean));
}
function renderSeletorUnidade(c,unidadeSelecionada,eventos=""){
  const opcoes=unidadesCompativeis(c.unidade);
  const selecionada=opcoes.includes(unidadeSelecionada)?unidadeSelecionada:String(c.unidade||"").toUpperCase();
  return'<select class="unit-select" id="u_'+escaparHTML(c.id)+'" aria-label="Unidade de '+escaparHTML(c.label)+'" title="Unidade de medida"'+eventos+'>'+
    opcoes.map(unidade=>'<option value="'+escaparHTML(unidade)+'"'+(unidade===selecionada?" selected":"")+'>'+escaparHTML(rotuloUnidade(unidade))+'</option>').join("")+
    '</select>';
}
function atributosCondicao(c){
  if(!c.condicao||!c.condicao.campo)return "";
  return' data-condicao-campo="'+escaparHTML(c.condicao.campo)+'" data-condicao-operador="'+escaparHTML(c.condicao.operador||"igual")+'" data-condicao-valor="'+escaparHTML(c.condicao.valor||"")+'"';
}
function listaCoresVias(valor){
  return String(valor||"").split(/\s*;\s*/).map((item,indice)=>
    item.replace(new RegExp("^VIA\\s*"+(indice+1)+"\\s*:\\s*","i"),"").replace(/^VIA\s*\d+\s*:\s*/i,"").trim()
  ).filter((item,indice,lista)=>item||indice<lista.length-1);
}
function textoCoresVias(valores){
  return valores.map((cor,indice)=>"VIA "+(indice+1)+": "+String(cor||"").trim()).join("; ");
}
function renderControleCoresVias(c,valor=""){
  return'<input type="hidden" id="f_'+escaparHTML(c.id)+'" value="'+escaparHTML(valor)+'">'+
    '<div class="conductor-colors-panel" id="cores_'+escaparHTML(c.id)+'" data-quantidade="-1"></div>'+
    '<p class="conductor-colors-hint">Selecione uma cor sugerida ou digite outra. Cada via deve ser informada separadamente.</p>';
}

function renderCampo(c){
  let inp="";
  const unidadeSeparada=campoUsaUnidadeSeparada(c);
  const eventoAtualizacao=' oninput="atualizarCondicionais();atualizarEstadoCampoObrigatorio(\''+c.id+'\')"';
  const eventoUnidade=c.unidade?' data-unidade="'+escaparHTML(c.unidade)+'" onblur="normalizarCampoUnidade(this,\''+c.id+'\')"':"";
  if(c.tipo==="cores-vias"){
    inp=renderControleCoresVias(c);
  }else if(c.tipo==="select"||(c.tipo!=="textarea"&&c.ops&&c.ops.length)){
    const listId="lista_"+grupoAtual+"_"+c.id;
    const ops=opcoesValorCampo(c).map(o=>'<option value="'+escaparHTML(o)+'"></option>').join("");
    inp='<input type="text" id="f_'+c.id+'" list="'+listId+'" autocomplete="off" placeholder="'+escaparHTML(exemploCampo(c))+'"'+eventoUnidade+eventoAtualizacao+'><datalist id="'+listId+'">'+ops+'</datalist>';
  }else if(c.tipo==="textarea"){
    inp='<textarea id="f_'+c.id+'" placeholder="'+escaparHTML(exemploCampo(c))+'"'+eventoAtualizacao+'></textarea>';
  }else{
    inp='<input type="text" id="f_'+c.id+'" placeholder="'+escaparHTML(exemploCampo(c))+'"'+eventoUnidade+eventoAtualizacao+'>'; 
  }
  if(unidadeSeparada){
    const unidadeInicial=unidadeInicialCampo(c,c.ex||"");
    inp='<div class="value-unit-control">'+inp+renderSeletorUnidade(c,unidadeInicial,' onchange="atualizarCondicionais();atualizarEstadoCampoObrigatorio(\''+c.id+'\')"')+'</div>';
  }
  const req=c.req?'<span class="req" aria-label="obrigatório">*</span>':"";
  const dicaCond=descricaoReqCondicional(c);
  const hintCond=dicaCond?' <small class="req-hint" title="'+escaparHTML(dicaCond)+'">('+escaparHTML(dicaCond)+')</small>':'';
  return '<div class="field'+(c.tipo==="cores-vias"?" conductor-colors-field":"")+'" data-field-id="'+escaparHTML(c.id)+'"'+atributosCondicao(c)+'><label for="f_'+c.id+'">'+c.label+req+hintCond+'</label>'+inp+'</div>';
}
function valorBrutoCampo(id){
  const el=document.getElementById("f_"+id);
  if(!el)return"";
  const unidade=document.getElementById("u_"+id);
  return unidade&&unidade.options?normalizarValorComUnidade(el.value,unidade.value):el.value.trim();
}
function campoAtivoNoFormulario(c){
  return avaliarCondicaoCampo(c,valorBrutoCampo);
}
function elementoEstadoCampo(c){
  return c&&c.tipo==="cores-vias"?document.getElementById("cores_"+c.id):document.getElementById("f_"+(c&&c.id||""));
}
function campoPreenchido(c){
  if(!c)return false;
  if(c.tipo!=="cores-vias")return Boolean(valorBrutoCampo(c.id));
  const quantidade=quantidadeViasNumerica(valorBrutoCampo(c.campoQuantidade));
  const entradas=Array.from(document.querySelectorAll('#cores_'+c.id+' .conductor-color-input'));
  return quantidade>0&&entradas.length===quantidade&&entradas.every(entrada=>Boolean(entrada.value.trim()));
}
function atualizarEstadoCampoObrigatorio(id){
  const c=campoAtual(id);
  const controle=elementoEstadoCampo(c);
  if(!c||!controle||controle.dataset.validacaoAtiva!=="true")return;
  const preenchido=campoPreenchido(c);
  controle.classList.toggle("campo-invalido",!preenchido);
  controle.classList.toggle("campo-validado",preenchido);
}
function ativarValidacaoCampo(c){
  const controle=elementoEstadoCampo(c);
  if(!controle)return;
  controle.dataset.validacaoAtiva="true";
  atualizarEstadoCampoObrigatorio(c.id);
}
function limparEstadoValidacaoCampo(c){
  const controle=elementoEstadoCampo(c);
  if(!controle)return;
  controle.classList.remove("campo-invalido","campo-validado");
  delete controle.dataset.validacaoAtiva;
}
function sincronizarCoresVias(id){
  const c=campoAtual(id);
  const oculto=document.getElementById("f_"+id);
  if(!c||!oculto)return;
  const valores=Array.from(document.querySelectorAll('#cores_'+id+' .conductor-color-input')).map(entrada=>entrada.value.trim());
  oculto.value=textoCoresVias(valores);
  atualizarEstadoCampoObrigatorio(id);
}
function atualizarCoresViasCampo(c){
  if(!c||c.tipo!=="cores-vias")return;
  const painel=document.getElementById("cores_"+c.id);
  const oculto=document.getElementById("f_"+c.id);
  if(!painel||!oculto)return;
  const quantidade=quantidadeViasNumerica(valorBrutoCampo(c.campoQuantidade));
  const atuaisVisiveis=Array.from(painel.querySelectorAll(".conductor-color-input")).map(entrada=>entrada.value.trim());
  const atuais=atuaisVisiveis.length?atuaisVisiveis:listaCoresVias(oculto.value);
  if(Number(painel.dataset.quantidade)===quantidade)return;
  painel.dataset.quantidade=String(quantidade);
  if(!quantidade){
    painel.innerHTML='<div class="conductor-colors-empty">Informe primeiro a quantidade de vias para liberar o preenchimento individual das cores.</div>';
    oculto.value="";
    atualizarEstadoCampoObrigatorio(c.id);
    return;
  }
  const listaId="lista_cores_"+grupoAtual+"_"+c.id;
  const opcoes=opcoesUnicas(c.ops||[]).map(cor=>'<option value="'+escaparHTML(cor)+'"></option>').join("");
  painel.innerHTML='<datalist id="'+listaId+'">'+opcoes+'</datalist><div class="conductor-colors-grid">'+
    Array.from({length:quantidade},(_,indice)=>'<div class="conductor-color-item"><label for="cor_'+escaparHTML(c.id)+'_'+(indice+1)+'">Via '+(indice+1)+'</label><input class="conductor-color-input" type="text" id="cor_'+escaparHTML(c.id)+'_'+(indice+1)+'" list="'+listaId+'" autocomplete="off" value="'+escaparHTML(atuais[indice]||"")+'" placeholder="Selecione ou digite" oninput="sincronizarCoresVias(\''+c.id+'\')"></div>').join("")+
    '</div>';
  sincronizarCoresVias(c.id);
}
function atualizarCondicionais(){
  const g=GRUPOS[grupoAtual];if(!g)return;
  g.campos.forEach(c=>{
    const wrapper=document.querySelector('#formBody .field[data-field-id="'+c.id+'"]');
    if(!wrapper)return;
    const ativo=campoAtivoNoFormulario(c);
    wrapper.hidden=!ativo;
    wrapper.setAttribute("aria-hidden",ativo?"false":"true");
    if(!ativo){
      limparEstadoValidacaoCampo(c);
    }else if(c.reqCondicao&&!campoObrigatorioAtivo(c,valorBrutoCampo)){
      // Campo visivel mas com obrigatoriedade condicional agora INATIVA:
      // limpa marcacao de invalido (usuario nao precisa mais preencher).
      limparEstadoValidacaoCampo(c);
    }
  });
  g.campos.filter(c=>c.tipo==="cores-vias"&&campoAtivoNoFormulario(c)).forEach(atualizarCoresViasCampo);
  const campoPasta=document.getElementById("nomePastaAnexos");
  if(campoPasta&&campoPasta.value){
    campoPasta.value="";
    marcarAnexosPendentes();
  }
  if(typeof renderAnexos==="function")renderAnexos();
  agendarAlinhamentoRotulos(document);
}

// =====================================================================
//  EPLAN DATA PORTAL
// =====================================================================
function precisaStepEplan(){
  const portal=document.getElementById("dataPortal");
  const macros=document.getElementById("macrosEplan");
  return Boolean(portal&&macros&&portal.value==="Sim"&&macros.value==="Nao");
}
function atualizarEstadoStepEplan(){
  const solicitacao=document.getElementById("eplanStepSolicitacao");
  const status=document.getElementById("eplanStepStatus");
  const card=document.getElementById("anexoCard_step");
  if(!solicitacao||!status)return;
  const necessario=precisaStepEplan();
  const associado=Boolean(anexos.step&&anexos.step.arquivo);
  solicitacao.hidden=!necessario;
  solicitacao.classList.toggle("complete",necessario&&associado);
  if(card)card.classList.toggle("is-required",necessario);
  status.textContent=associado
    ? 'STEP 3D associado: '+anexos.step.nome+'.'
    : "Associe um arquivo .STEP ou .STP em Documentos Anexos.";
}
function atualizarFluxoEplan(){
  const portal=document.getElementById("dataPortal");
  const macros=document.getElementById("macrosEplan");
  const campoMacros=document.getElementById("campoMacrosEplan");
  const el=document.getElementById("badgeDataPortal");
  if(!portal||!macros||!campoMacros||!el)return;
  const disponivel=portal.value==="Sim";
  campoMacros.hidden=!disponivel;
  if(!disponivel)macros.value="";
  if(!portal.value)el.innerHTML="";
  else if(portal.value==="Nao")el.innerHTML='<span class="dataportal-badge dataportal-nao">Produto sem cadastro no EPLAN Data Portal</span>';
  else if(!macros.value)el.innerHTML='<span class="dataportal-badge dataportal-nd">Cadastro localizado · confirme a Macro 3D</span>';
  else if(macros.value==="Sim")el.innerHTML='<span class="dataportal-badge dataportal-sim">Cadastro com Macro 3D</span>';
  else el.innerHTML='<span class="dataportal-badge dataportal-nao">Cadastro sem Macro 3D · STEP 3D necessário</span>';
  atualizarEstadoStepEplan();
  if(typeof renderAnexos==="function")renderAnexos();
  agendarAlinhamentoRotulos(document);
}
function atualizarBadgeDataPortal(){atualizarFluxoEplan();}

// =====================================================================
//  ANEXOS
// =====================================================================
const LABELS_ANEXO={manual:"Manual",orcamento:"Orçamento",desenho:"Desenho",step:"Arquivo 3D",certificadoEx:"Certificado Área Classificada",foto:"Foto do Produto"};
const CAMINHO_REDE_ANEXOS="\\\\fileserver3\\Engenharia de Desenvolvimento\\Z-Publico\\#PROJETOS ELETRICOS\\CADASTRO DE MATERIAIS";
const NOME_PASTA_AVALIAR="CADASTRO DE MATERIAIS";
const DB_ANEXOS_NOME="toledo.sap.pasta-anexos.v1";
const DB_ANEXOS_STORE="config";
let pastaRaizAnexosHandle=null;
function paginaAbertaEmCompartilhamentoRede(){
  try{return location.protocol==="file:"&&Boolean(location.hostname);}catch(_){return false;}
}
function salvamentoAnexosViaServidorDisponivel(){
  try{return Boolean(window.__SAPGER_CONFIG__&&/^https?:$/.test(location.protocol));}catch(_){return false;}
}
function mensagemBloqueioCompartilhamentoRede(){
  return "O navegador bloqueou o acesso a pastas porque este HTML foi aberto diretamente pelo fileserver. Copie o HTML para uma pasta local, como Downloads, abra essa copia e selecione CADASTRO DE MATERIAIS. O destino dos anexos continuara no fileserver.";
}
function atualizarAvisoAmbienteAnexos(){
  const aviso=document.getElementById("avisoExecucaoRedeAnexos");if(!aviso)return;
  const viaServidor=salvamentoAnexosViaServidorDisponivel();
  aviso.hidden=viaServidor||!paginaAbertaEmCompartilhamentoRede();
  const titulo=document.getElementById("tituloAutorizacaoAnexos");
  const texto=document.getElementById("textoAutorizacaoAnexos");
  if(viaServidor){
    if(titulo)titulo.textContent="Salvamento automático pelo portal";
    if(texto)texto.textContent="O servidor criará automaticamente Tipo do produto \\ Título dentro de CADASTRO DE MATERIAIS. Não é necessário autorizar uma pasta no navegador.";
  }else{
    if(titulo)titulo.textContent="Autorização necessária somente no primeiro uso";
    if(texto)texto.textContent="Quando o navegador abrir o seletor, selecione exatamente a pasta CADASTRO DE MATERIAIS. Depois disso, as pastas do tipo de produto e do título serão criadas automaticamente.";
  }
}
function adicionarAnexo(input,tipo){
  const f=input.files[0];if(!f)return;
  if(tipo==="foto"){
    processarFotoParaFundoBranco(f).then(processado=>{
      anexos[tipo]={nome:processado.name,arquivo:processado,tamanho:processado.size||0,salvo:false};
      renderAnexos();
    }).catch(()=>{
      if(typeof toast==="function")toast("err","Erro ao processar foto","Não foi possível aplicar fundo branco. Verifique se o arquivo é uma imagem válida.");
    }).finally(()=>{input.value="";});
    return;
  }
  anexos[tipo]={nome:f.name,arquivo:f,tamanho:f.size||0,salvo:false};
  renderAnexos();
  input.value="";
}
// Recebe um File de imagem e retorna um novo File PNG com fundo branco solido.
// Para imagens com transparencia, apenas compoe sobre branco. Para imagens
// opacas com fundo de cor solida (nao-branca), tenta identificar a cor de
// fundo pelas amostras de canto e substituir os pixels proximos por branco
// dentro de uma tolerancia. Nao remove fundos complexos/gradientes.
function processarFotoParaFundoBranco(file){
  return new Promise((resolve,reject)=>{
    if(!(file instanceof Blob))return reject(new Error("Arquivo invalido."));
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      try{
        URL.revokeObjectURL(url);
        const canvas=document.createElement("canvas");
        const w=canvas.width=img.naturalWidth||img.width;
        const h=canvas.height=img.naturalHeight||img.height;
        const ctx=canvas.getContext("2d");
        ctx.fillStyle="#ffffff";ctx.fillRect(0,0,w,h);
        ctx.drawImage(img,0,0,w,h);
        try{
          const dados=ctx.getImageData(0,0,w,h);
          const px=dados.data;
          function amostra(x,y){const i=(y*w+x)*4;return[px[i],px[i+1],px[i+2],px[i+3]];}
          const cantos=[amostra(0,0),amostra(w-1,0),amostra(0,h-1),amostra(w-1,h-1)];
          const media=cantos.reduce((a,c)=>[a[0]+c[0],a[1]+c[1],a[2]+c[2]],[0,0,0]).map(v=>v/cantos.length);
          const proximoDeBranco=media[0]>240&&media[1]>240&&media[2]>240;
          const homogeneo=cantos.every(c=>Math.abs(c[0]-media[0])<10&&Math.abs(c[1]-media[1])<10&&Math.abs(c[2]-media[2])<10);
          if(!proximoDeBranco&&homogeneo){
            const tolerancia=28;
            for(let i=0;i<px.length;i+=4){
              const dr=Math.abs(px[i]-media[0]);
              const dg=Math.abs(px[i+1]-media[1]);
              const db=Math.abs(px[i+2]-media[2]);
              if(dr<=tolerancia&&dg<=tolerancia&&db<=tolerancia){
                px[i]=255;px[i+1]=255;px[i+2]=255;px[i+3]=255;
              }
            }
            ctx.putImageData(dados,0,0);
          }
        }catch(_){/* cross-origin ou getImageData bloqueado; mantem composicao sobre branco */}
        canvas.toBlob(blob=>{
          if(!blob)return reject(new Error("Falha ao gerar imagem."));
          const base=(file.name||"foto").replace(/\.[^.]+$/,"")||"foto";
          resolve(new File([blob],base+".png",{type:"image/png"}));
        },"image/png");
      }catch(err){reject(err);}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Imagem invalida."));};
    img.src=url;
  });
}
function removerAnexo(tipo){delete anexos[tipo];renderAnexos();}
function formatarTamanhoArquivo(bytes){
  const total=Number(bytes)||0;
  if(total<1024)return total+" B";
  if(total<1024*1024)return(total/1024).toLocaleString("pt-BR",{maximumFractionDigits:1})+" KB";
  return(total/(1024*1024)).toLocaleString("pt-BR",{maximumFractionDigits:1})+" MB";
}
function tipoAnexoAplicavel(tipo){
  if(tipo==="certificadoEx"){
    const el=document.getElementById("f_areaClass");
    return Boolean(el&&String(el.value||"").trim().toLowerCase()==="sim");
  }
  if(tipo==="step"){
    // Se o produto possui Macro 3D no EPLAN, bloqueamos a inclusao de STEP 3D.
    const macros=document.getElementById("macrosEplan");
    if(macros&&macros.value==="Sim")return false;
    // Terminal Ilhós e similares nao possuem arquivo 3D disponivel.
    if(grupoAtual==="acessorio"){
      const tipoAcess=document.getElementById("f_tipoAcessorio");
      const v=String(tipoAcess&&tipoAcess.value||"").toLocaleUpperCase("pt-BR");
      if(v.includes("ILHOS")||v.includes("ILHÓS"))return false;
    }
    return true;
  }
  return true;
}
function renderAnexos(){
  const lista=document.getElementById("anexosLista");
  if(!lista)return;
  const tiposTodos=Object.keys(LABELS_ANEXO);
  const tipos=tiposTodos.filter(tipoAnexoAplicavel);
  // Remove anexos de tipos que deixaram de ser aplicaveis (ex.: areaClass mudou para Nao).
  tiposTodos.filter(t=>!tipos.includes(t)).forEach(t=>{if(anexos[t])delete anexos[t];});
  const e=Object.entries(anexos).filter(([tipo,item])=>item&&item.arquivo&&tipos.includes(tipo));
  tiposTodos.forEach(tipo=>{
    const item=anexos[tipo];
    const card=document.getElementById("anexoCard_"+tipo);
    const status=document.getElementById("anexoStatus_"+tipo);
    const acao=document.getElementById("anexoAcao_"+tipo);
    const remover=document.getElementById("anexoRemover_"+tipo);
    if(!card||!status||!acao||!remover)return;
    const aplicavel=tipos.includes(tipo);
    card.hidden=!aplicavel;
    if(!aplicavel){
      card.classList.remove("has-file","is-saved","is-required");
      status.textContent="Nenhum arquivo associado";
      acao.textContent="Associar arquivo";
      remover.hidden=true;
      return;
    }
    card.classList.toggle("has-file",Boolean(item));
    card.classList.toggle("is-saved",Boolean(item&&item.salvo));
    status.textContent=item?(item.salvo?"Salvo: ":"Associado: ")+item.nome+" · "+formatarTamanhoArquivo(item.tamanho):"Nenhum arquivo associado";
    acao.textContent=item?"Substituir arquivo":"Associar arquivo";
    remover.hidden=!item;
  });
  const salvos=e.filter(([,item])=>item.salvo).length;
  const contador=document.getElementById("contadorAnexos");
  if(contador){
    contador.textContent=e.length+" de "+tipos.length+" associados";
    contador.classList.toggle("ready",e.length>0);
  }
  lista.className="attachment-summary"+(e.length?" ready":"")+(e.length&&salvos===e.length?" saved":"");
  if(!e.length)lista.textContent="Nenhum documento associado. Selecione os arquivos que acompanham este produto.";
  else if(salvos===e.length)lista.textContent=e.length+" documento(s) associado(s) e salvo(s) na pasta do produto.";
  else lista.textContent=e.length+" documento(s) associado(s). Clique em Criar Estrutura e Salvar Anexos para concluir.";
  atualizarEstadoStepEplan();
}
function marcarAnexosPendentes(){
  Object.values(anexos).forEach(item=>{if(item)item.salvo=false;});
  renderAnexos();
}
function atualizarStatusPastaAnexos(mensagem,tipo=""){
  const el=document.getElementById("statusPastaAnexos");if(!el)return;
  el.className="network-status"+(tipo?" "+tipo:"");
  el.textContent=mensagem;
}
function abrirBancoPastaAnexos(){
  return new Promise((resolve,reject)=>{
    if(!window.indexedDB){resolve(null);return;}
    const req=window.indexedDB.open(DB_ANEXOS_NOME,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(DB_ANEXOS_STORE))req.result.createObjectStore(DB_ANEXOS_STORE);};
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
async function persistirHandlePastaAnexos(handle){
  const db=await abrirBancoPastaAnexos();if(!db)return;
  await new Promise((resolve,reject)=>{
    const tx=db.transaction(DB_ANEXOS_STORE,"readwrite");
    tx.objectStore(DB_ANEXOS_STORE).put(handle,"pastaRaiz");
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
  db.close();
}
async function lerHandlePastaAnexos(){
  const db=await abrirBancoPastaAnexos();if(!db)return null;
  const handle=await new Promise((resolve,reject)=>{
    const req=db.transaction(DB_ANEXOS_STORE,"readonly").objectStore(DB_ANEXOS_STORE).get("pastaRaiz");
    req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);
  });
  db.close();return handle;
}
async function removerHandlePastaAnexos(){
  const db=await abrirBancoPastaAnexos();if(!db)return;
  await new Promise((resolve,reject)=>{
    const tx=db.transaction(DB_ANEXOS_STORE,"readwrite");
    tx.objectStore(DB_ANEXOS_STORE).delete("pastaRaiz");
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
  db.close();
}
async function permissaoEscritaPasta(handle,solicitar=false){
  if(!handle)return false;
  const opcoes={mode:"readwrite"};
  if(typeof handle.queryPermission==="function"&&await handle.queryPermission(opcoes)==="granted")return true;
  if(solicitar&&typeof handle.requestPermission==="function"&&await handle.requestPermission(opcoes)==="granted")return true;
  return typeof handle.queryPermission!=="function";
}
function pastaSelecionadaEhAvaliar(handle){
  return Boolean(handle&&handle.kind==="directory"&&normalizarIdentidadePasta(handle.name,false)===normalizarIdentidadePasta(NOME_PASTA_AVALIAR,false));
}
async function selecionarPastaRaizAnexos(){
  const abertoPelaRede=paginaAbertaEmCompartilhamentoRede();
  if(abertoPelaRede&&!window.isSecureContext){
    throw new Error(mensagemBloqueioCompartilhamentoRede());
  }
  if(typeof window.showDirectoryPicker!=="function"){
    if(abertoPelaRede)throw new Error(mensagemBloqueioCompartilhamentoRede());
    throw new Error("Este navegador nao oferece acesso autorizado a pastas. Abra o arquivo no Microsoft Edge ou Google Chrome atualizado.");
  }
  atualizarStatusPastaAnexos('Selecione agora a pasta "CADASTRO DE MATERIAIS" no fileserver.',"warn");
  let handle;
  try{
    handle=await window.showDirectoryPicker({id:"avaliar-materiais-tb",mode:"readwrite"});
  }catch(err){
    if(err&&err.name==="AbortError")throw err;
    if(abertoPelaRede||!window.isSecureContext)throw new Error(mensagemBloqueioCompartilhamentoRede());
    throw err;
  }
  if(!handle||handle.kind!=="directory")throw new Error("A pasta selecionada nao e valida.");
  if(!pastaSelecionadaEhAvaliar(handle)){
    throw new Error('Pasta incorreta: "'+(handle.name||"sem nome")+'". Selecione exatamente a pasta CADASTRO DE MATERIAIS.');
  }
  if(!await permissaoEscritaPasta(handle,true))throw new Error("A permissao de gravacao na pasta selecionada nao foi concedida.");
  pastaRaizAnexosHandle=handle;
  try{await persistirHandlePastaAnexos(handle);}catch(_){}
  atualizarStatusPastaAnexos('Pasta CADASTRO DE MATERIAIS autorizada. A partir de agora, Tipo do produto \\ Título e os arquivos serao criados automaticamente.',"ok");
  return handle;
}
function sanitizarNomeWindows(nome,fallback="Produto"){
  let seguro=String(nome||"").replace(/[<>:"/\\|?*\u0000-\u001F]/g,"_").replace(/[. ]+$/g,"").trim();
  if(/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(seguro))seguro="_"+seguro;
  return seguro||fallback;
}
function singularizarTokenPasta(token){
  const t=String(token||"");
  if(t.length<=3)return t;
  if(t.endsWith("oes")||t.endsWith("aes"))return t.slice(0,-3)+"ao";
  if(t.endsWith("ais"))return t.slice(0,-3)+"al";
  if(t.endsWith("eis"))return t.slice(0,-3)+"el";
  if(t.endsWith("res")&&t.length>5)return t.slice(0,-2);
  if(t.endsWith("ches")||t.endsWith("shes"))return t.slice(0,-2);
  if(t.endsWith("s"))return t.slice(0,-1);
  return t;
}
function normalizarIdentidadePasta(nome,flexibilizarPlural=true){
  const tokens=String(nome||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g," ").trim().split(/\s+/).filter(Boolean);
  return(flexibilizarPlural?tokens.map(singularizarTokenPasta):tokens).join(" ");
}
function nomePastaTipoProduto(grupo,chave=grupoAtual){
  let nome=String(grupo&&grupo.nome||chave||"Produto").replace(/\bI\s*\/\s*O\b/gi,"IO");
  nome=nome.replace(/\s*\([^)]*\)\s*/g," ").trim();
  nome=(nome.split(/\s+\/\s+/)[0]||nome).trim();
  return sanitizarNomeWindows(nome,"Produto").toLocaleUpperCase("pt-BR");
}
function aliasesPastaTipoProduto(grupo,chave=grupoAtual){
  const nome=String(grupo&&grupo.nome||"");
  const semDetalhes=nome.replace(/\bI\s*\/\s*O\b/gi,"IO").replace(/\s*\([^)]*\)\s*/g," ").trim();
  return[
    String(chave||"").replace(/_/g," "),
    nome.replace(/\s*\/\s*/g," "),
    semDetalhes,
    (semDetalhes.split(/\s+\/\s+/)[0]||"").trim()
  ].filter(Boolean);
}
async function listarSubpastas(pasta){
  const encontradas=[];
  try{
    if(pasta&&typeof pasta.values==="function"){
      for await(const entrada of pasta.values())if(entrada&&entrada.kind==="directory")encontradas.push(entrada);
    }else if(pasta&&typeof pasta.entries==="function"){
      for await(const [,entrada] of pasta.entries())if(entrada&&entrada.kind==="directory")encontradas.push(entrada);
    }
  }catch(_){}
  return encontradas;
}
async function obterOuCriarPastaEquivalente(pastaPai,nomeCanonico,aliases=[],flexibilizarPlural=true){
  const candidatos=[nomeCanonico,...aliases].filter(Boolean);
  const identidades=new Set();
  candidatos.forEach(nome=>{
    identidades.add(normalizarIdentidadePasta(nome,false));
    if(flexibilizarPlural)identidades.add(normalizarIdentidadePasta(nome,true));
  });
  const existentes=await listarSubpastas(pastaPai);
  for(const pasta of existentes){
    const exatas=normalizarIdentidadePasta(pasta.name,false);
    const flexivel=normalizarIdentidadePasta(pasta.name,flexibilizarPlural);
    if(identidades.has(exatas)||identidades.has(flexivel))return{handle:pasta,nome:pasta.name,existente:true};
  }
  const nomeSeguro=sanitizarNomeWindows(nomeCanonico,"Produto");
  return{handle:await pastaPai.getDirectoryHandle(nomeSeguro,{create:true}),nome:nomeSeguro,existente:false};
}
async function obterPastaAvaliar(pastaAutorizada){
  if(!pastaSelecionadaEhAvaliar(pastaAutorizada)){
    throw new Error("A pasta autorizada nao e CADASTRO DE MATERIAIS. Selecione exatamente essa pasta para continuar.");
  }
  return{handle:pastaAutorizada,nome:pastaAutorizada.name||NOME_PASTA_AVALIAR,existente:true};
}
function tituloAtualPastaAnexos(){
  const g=GRUPOS[grupoAtual];
  const gerador=GERADORES[grupoAtual];
  if(!g||typeof gerador!=="function")return"";
  const ausentes=g.campos.filter(c=>campoObrigatorioAtivo(c,valorBrutoCampo)&&avaliarCondicaoCampo(c,valorBrutoCampo)&&!campoPreenchido(c));
  if(ausentes.length)return"";
  try{
    const resultado=gerador();
    return sanitizarNomeWindows(resultado&&resultado.curta,g.nome).toLocaleUpperCase("pt-BR");
  }catch(_){return"";}
}
function atualizarNomePastaAnexos(tituloForcado=""){
  const campo=document.getElementById("nomePastaAnexos");
  if(!campo)return"";
  const titulo=tituloForcado?sanitizarNomeWindows(tituloForcado,"Produto").toLocaleUpperCase("pt-BR"):tituloAtualPastaAnexos();
  if(campo.value!==titulo){
    campo.value=titulo;
    marcarAnexosPendentes();
  }
  return titulo;
}
function nomeArquivoUnico(nome,usados){
  const seguro=sanitizarNomeWindows(nome,"anexo");
  let candidato=seguro,indice=2;
  const ponto=seguro.lastIndexOf(".");
  const base=ponto>0?seguro.slice(0,ponto):seguro;
  const extensao=ponto>0?seguro.slice(ponto):"";
  while(usados.has(candidato.toLocaleUpperCase("pt-BR"))){candidato=base+"_"+indice+extensao;indice+=1;}
  usados.add(candidato.toLocaleUpperCase("pt-BR"));
  return candidato;
}
async function obterPastaRaizAnexos(){
  if(pastaRaizAnexosHandle&&!pastaSelecionadaEhAvaliar(pastaRaizAnexosHandle)){
    pastaRaizAnexosHandle=null;
    try{await removerHandlePastaAnexos();}catch(_){}
  }
  if(pastaRaizAnexosHandle&&await permissaoEscritaPasta(pastaRaizAnexosHandle,true))return pastaRaizAnexosHandle;
  /* A selecao ocorre diretamente durante o clique para preservar a autorizacao
     temporaria exigida pelo navegador. O handle persistido ja e restaurado no INIT. */
  return selecionarPastaRaizAnexos();
}
async function salvarAnexosPeloServidor(arquivos,grupo,tituloPasta){
  const config=window.__SAPGER_CONFIG__||{};
  const form=new FormData();
  const nomeTipo=nomePastaTipoProduto(grupo,grupoAtual);
  form.append("tipo",nomeTipo);
  form.append("titulo",tituloPasta);
  form.append("aliases",JSON.stringify(aliasesPastaTipoProduto(grupo,grupoAtual)));
  const usados=new Set();
  arquivos.forEach(item=>{
    const nomeArquivo=nomeArquivoUnico(item.nome,usados);
    form.append("arquivos",item.arquivo,nomeArquivo);
  });
  const resposta=await fetch((config.apiBase||"/api")+"/anexos",{
    method:"POST",
    credentials:"same-origin",
    headers:{"X-CSRF-Token":config.csrf||""},
    body:form
  });
  let dados={};
  try{dados=await resposta.json();}catch(_){}
  if(resposta.status===401){window.location.assign("/login");throw new Error("Sua sessão expirou. Entre novamente.");}
  if(!resposta.ok)throw new Error(dados&&dados.detail?dados.detail:"Não foi possível salvar os anexos pelo servidor.");
  return dados;
}
async function salvarAnexosNaRede(botao){
  if(precisaStepEplan()&&!(anexos.step&&anexos.step.arquivo)){
    const solicitacao=document.getElementById("eplanStepSolicitacao");
    atualizarEstadoStepEplan();
    toast("err","STEP 3D obrigatório","O cadastro no EPLAN não possui a Macro 3D. Associe um arquivo .STEP ou .STP antes de salvar.");
    if(solicitacao)solicitacao.scrollIntoView({behavior:"smooth",block:"center"});
    return;
  }
  const arquivos=Object.values(anexos).filter(item=>item&&item.arquivo);
  if(!arquivos.length){toast("warn","Nenhum anexo","Selecione ao menos um documento antes de salvar.");return;}
  const g=GRUPOS[grupoAtual];
  if(!g){toast("err","Produto não selecionado","Selecione um produto antes de salvar os anexos.");return;}
  const tituloPasta=atualizarNomePastaAnexos();
  if(!tituloPasta){
    const ausentes=g.campos.filter(c=>campoObrigatorioAtivo(c,valorBrutoCampo)&&avaliarCondicaoCampo(c,valorBrutoCampo)&&!campoPreenchido(c));
    ausentes.forEach(ativarValidacaoCampo);
    const detalhe=ausentes.length?" Preencha: "+ausentes.map(c=>c.label).join(", ")+".":"";
    toast("err","Título ainda não gerado","Preencha os campos obrigatórios para gerar o título que nomeará a pasta."+detalhe);
    atualizarStatusPastaAnexos("O titulo SAP precisa estar completo antes de criar a estrutura de anexos.","warn");
    return;
  }
  const textoOriginal=botao?botao.textContent:"";
  if(botao){botao.disabled=true;botao.textContent="Salvando...";}
  try{
    if(salvamentoAnexosViaServidorDisponivel()){
      const resultado=await salvarAnexosPeloServidor(arquivos,g,tituloPasta);
      arquivos.forEach(item=>{item.salvo=true;});
      renderAnexos();
      const mensagem=(resultado.saved||arquivos.length)+" arquivo(s) salvo(s) em "+resultado.path+".";
      atualizarStatusPastaAnexos(mensagem,"ok");toast("ok","Anexos salvos",mensagem);
      return;
    }
    const autorizada=await obterPastaRaizAnexos();
    const pastaAvaliar=await obterPastaAvaliar(autorizada);
    const nomeTipo=nomePastaTipoProduto(g,grupoAtual);
    const pastaTipo=await obterOuCriarPastaEquivalente(pastaAvaliar.handle,nomeTipo,aliasesPastaTipoProduto(g,grupoAtual),true);
    const pastaTitulo=await obterOuCriarPastaEquivalente(pastaTipo.handle,tituloPasta,[],false);
    const usados=new Set();
    for(const item of arquivos){
      const nomeArquivo=nomeArquivoUnico(item.nome,usados);
      const handleArquivo=await pastaTitulo.handle.getFileHandle(nomeArquivo,{create:true});
      const gravador=await handleArquivo.createWritable();
      await gravador.write(item.arquivo);
      await gravador.close();
    }
    arquivos.forEach(item=>{item.salvo=true;});
    renderAnexos();
    const caminhoRelativo=pastaAvaliar.nome+" \u005c "+pastaTipo.nome+" \u005c "+pastaTitulo.nome;
    const mensagem=arquivos.length+" arquivo(s) salvo(s) em "+caminhoRelativo+".";
    atualizarStatusPastaAnexos(mensagem,"ok");toast("ok","Anexos salvos",mensagem);
  }catch(err){
    if(err&&err.name==="AbortError"){atualizarStatusPastaAnexos("Operação cancelada. Nenhum novo arquivo foi salvo.","warn");return;}
    const mensagem=err&&err.message?err.message:"Não foi possível gravar os anexos na pasta de rede.";
    atualizarStatusPastaAnexos(mensagem,"err");toast("err","Erro ao salvar anexos",mensagem);
  }finally{
    if(botao){botao.disabled=false;botao.textContent=textoOriginal;}
  }
}
async function restaurarAutorizacaoPastaAnexos(){
  if(salvamentoAnexosViaServidorDisponivel()){
    pastaRaizAnexosHandle=null;
    atualizarStatusPastaAnexos("Pronto: o servidor salvará os anexos diretamente em CADASTRO DE MATERIAIS.","ok");
    return;
  }
  try{
    const salvo=await lerHandlePastaAnexos();if(!salvo)return;
    if(!pastaSelecionadaEhAvaliar(salvo)){
      pastaRaizAnexosHandle=null;
      try{await removerHandlePastaAnexos();}catch(_){}
      atualizarStatusPastaAnexos('Para ativar o salvamento automático, selecione a pasta CADASTRO DE MATERIAIS na próxima gravação.',"warn");
      return;
    }
    pastaRaizAnexosHandle=salvo;
    const concedida=await permissaoEscritaPasta(salvo,false);
    atualizarStatusPastaAnexos(
      concedida
        ? 'Pasta AVALIAR autorizada. Produto \\ Título e os arquivos serao criados automaticamente ao salvar.'
        : 'A pasta AVALIAR ja foi selecionada. Confirme novamente a permissao do navegador quando solicitado.',
      concedida?"ok":"warn"
    );
  }catch(_){}
}

// =====================================================================
//  VALOR
// =====================================================================
function familiaUnidade(unidade){
  const u=String(unidade||"").toUpperCase();
  if(/^(MV|KV|V|VAC|VCA|VDC|VCC)$/.test(u))return "tensao";
  if(/^(µA|UA|MA|KA|A|ACA|ACC)$/.test(u))return "corrente";
  if(/^(MM²|MM2|CM²|CM2|M²|M2|AWG)$/.test(u))return "secao";
  if(/^(MM|CM|M|KM)$/.test(u))return "comprimento";
  if(/^(MG|G|KG|T)$/.test(u))return "massa";
  if(/^(HZ|KHZ|MHZ|GHZ)$/.test(u))return "frequencia";
  if(/^(W|KW|MW|VA|KVA|MVA|CV|HP)$/.test(u))return "potencia";
  if(/^(KBPS|MBPS|GBPS|TBPS)$/.test(u))return "dados";
  if(/^(MS|S|MIN|H)$/.test(u))return "tempo";
  if(u==="RPM")return "rotacao";
  if(u==="°C"||u==="°F")return "temperatura";
  if(u==="%")return "percentual";
  if(/^(PA|KPA|MPA|BAR|PSI)$/.test(u))return "pressao";
  if(/^(Ω|KΩ|MΩ|OHM|KOHM|MOHM)$/.test(u))return "resistencia";
  if(/^(J|KJ|MJ)$/.test(u))return "energia";
  if(u==="DB")return "nivel";
  return "literal";
}
const ALIASES_UNIDADE={
  "µA":["µA","UA"],"MM²":["MM²","MM2"],"CM²":["CM²","CM2"],"M²":["M²","M2"],
  VAC:["VAC","V AC"],VCA:["VCA","V CA"],VDC:["VDC","V DC"],VCC:["VCC","V CC"],
  "°C":["°C","ºC"],"°F":["°F","ºF"],"Ω":["Ω","OHM"],"KΩ":["KΩ","KOHM"],"MΩ":["MΩ","MOHM"]
};
function caractereLetraUnidade(caractere){
  return Boolean(caractere&&/[A-ZÀ-ÖØ-Þ]/i.test(caractere));
}
function localizarTokenUnidade(texto,token){
  const origem=String(texto||"");
  const superior=origem.toLocaleUpperCase("pt-BR");
  const busca=String(token||"").toLocaleUpperCase("pt-BR");
  let inicio=0;
  while(busca&&(inicio=superior.indexOf(busca,inicio))!==-1){
    const antes=inicio?superior[inicio-1]:"";
    const depois=superior[inicio+busca.length]||"";
    if(!caractereLetraUnidade(antes)&&!caractereLetraUnidade(depois))return inicio;
    inicio+=busca.length;
  }
  return-1;
}
function aliasesDaUnidade(unidade){
  const canonica=String(unidade||"").toUpperCase();
  return opcoesUnicas([...(ALIASES_UNIDADE[canonica]||[]),canonica]).sort((a,b)=>b.length-a.length);
}
function unidadePresenteNoTexto(texto,unidades){
  const candidatas=[];
  unidades.forEach(unidade=>aliasesDaUnidade(unidade).forEach(alias=>candidatas.push({unidade,alias})));
  candidatas.sort((a,b)=>b.alias.length-a.alias.length);
  return(candidatas.find(item=>localizarTokenUnidade(texto,item.alias)>=0)||{}).unidade||"";
}
function removerTokenUnidade(texto,token){
  let resultado=String(texto||"");
  let posicao=localizarTokenUnidade(resultado,token);
  while(posicao>=0){
    resultado=resultado.slice(0,posicao)+resultado.slice(posicao+String(token).length);
    posicao=localizarTokenUnidade(resultado,token);
  }
  return resultado;
}
function separarValorEUnidade(valor,unidadePadrao,unidades=[]){
  const opcoes=opcoesUnicas([String(unidadePadrao||"").toUpperCase(),...unidades]).filter(Boolean);
  let texto=String(valor??"").replace(/\s+/g," ").trim();
  const detectada=unidadePresenteNoTexto(texto,opcoes)||String(unidadePadrao||"").toUpperCase();
  if(detectada){
    aliasesDaUnidade(detectada).forEach(alias=>{texto=removerTokenUnidade(texto,alias);});
    texto=texto.replace(/\s+/g," ").replace(/\s+([,.;:)\]])/g,"$1").replace(/([(])\s+/g,"$1").trim();
  }
  return{valor:texto,unidade:detectada};
}
function unidadeInicialCampo(c,valor=""){
  const opcoes=unidadesCompativeis(c&&c.unidade);
  return unidadePresenteNoTexto(valor,opcoes)||unidadePresenteNoTexto(c&&c.ex,opcoes)||String(c&&c.unidade||"").toUpperCase();
}
function valorJaTemUnidade(valor,unidade){
  const texto=String(valor||"");
  const familia=familiaUnidade(unidade);
  const padroes={
    tensao:/(?:\d|\s)(?:MV|KV|V(?:AC|CA|DC|CC)?|VOLTS?)\b/i,
    corrente:/(?:\d|\s)(?:µA|UA|MA|KA|A(?:CA|CC)?|AMP[EÈÉ]RES?)\b/i,
    comprimento:/(?:\d|\s)(?:MM|CM|KM|M|MIL[IÍ]METROS?|CENT[IÍ]METROS?|METROS?)\b/i,
    secao:/(?:\d|\s)(?:MM\s*(?:²|2)|CM\s*(?:²|2)|M\s*(?:²|2)|AWG)(?:\s|$|[),;/])/i,
    massa:/(?:\d|\s)(?:MG|KG|G|T|GRAMAS?|QUILOGRAMAS?)\b/i,
    frequencia:/(?:\d|\s)(?:GHZ|MHZ|KHZ|HZ)\b/i,
    potencia:/(?:\d|\s)(?:MW|KW|W|MVA|KVA|VA|CV|HP)\b/i,
    dados:/(?:\d|\s)(?:TBPS|GBPS|MBPS|KBPS|GBIT\/S|MBIT\/S)\b/i,
    tempo:/(?:\d|\s)(?:MS|S|SEGUNDOS?|MIN|MINUTOS?|H|HORAS?)\b/i,
    rotacao:/(?:\d|\s)(?:RPM|R\/MIN)\b/i,
    temperatura:/(?:\d|\s)(?:°|º)?\s*[CF]\b/i,
    percentual:/%/,
    pressao:/(?:\d|\s)(?:MPA|KPA|PA|BAR|PSI)\b/i,
    resistencia:/(?:\d|\s)(?:MΩ|KΩ|Ω|MOHM|KOHM|OHM)(?:\s|$|[),;/])/i,
    energia:/(?:\d|\s)(?:MJ|KJ|J)\b/i,
    nivel:/(?:\d|\s)DB\b/i
  };
  return padroes[familia]?padroes[familia].test(texto):new RegExp("\\b"+String(unidade).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b","i").test(texto);
}
function normalizarValorComUnidade(valor,unidade){
  const texto=String(valor??"").replace(/\s+/g," ").trim();
  if(!texto||!unidade||!/\d/.test(texto)||valorJaTemUnidade(texto,unidade))return texto;
  if(unidade==="%")return texto+"%";
  return texto+" "+unidade;
}
function campoAtual(id){
  const g=GRUPOS[grupoAtual];
  return g?g.campos.find(c=>c.id===id):null;
}
function normalizarCampoUnidade(el,id){
  const campo=campoAtual(id);
  if(!el||!campo||!campo.unidade)return;
  const seletor=document.getElementById("u_"+id);
  if(seletor&&seletor.options){
    const separado=separarValorEUnidade(el.value,seletor.value,Array.from(seletor.options).map(opcao=>opcao.value));
    el.value=separado.valor;
    if(Array.from(seletor.options).some(opcao=>opcao.value===separado.unidade))seletor.value=separado.unidade;
  }else el.value=normalizarValorComUnidade(el.value,campo.unidade);
}
function val(id){
  const el=document.getElementById("f_"+id);
  if(!el)return "";
  const campo=campoAtual(id);
  const seletor=document.getElementById("u_"+id);
  if(seletor&&seletor.options){
    normalizarCampoUnidade(el,id);
    return normalizarValorComUnidade(el.value,seletor.value);
  }
  const valor=normalizarValorComUnidade(el.value,campo&&campo.unidade);
  if(valor!==el.value)el.value=valor;
  return valor;
}
function trim40(str){return str.replace(/\s+/g," ").trim().substring(0,40);}
function setCharCount(el,text){const n=text.length;el.textContent=n+"/40";el.className="char-count "+(n<=35?"char-ok":n<=40?"char-warn":"char-over");}

// =====================================================================
//  GERADORES
// =====================================================================
const GERADORES={
  disjuntor(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),polos=val("polos"),in_=val("corrente"),curva=val("curva"),kA=val("ruptura"),vmax=val("tensao");
    const ip=val("ip"),norma=val("norma"),mont=val("montagem"),conex=val("conexao"),freq=val("frequencia"),area=val("areaClass"),exMk=val();
    const peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Miniatura")||tipo.includes("Minidisjuntor")?"DISJ-MINI":tipo.includes("Caixa Moldada")?"DISJ-CM":tipo.includes("Motor")?"DISJ-MOT":tipo.includes("Residual")?"DISJ-DR":"DISJ";
    const curta=trim40(tipoA+" "+polos+" "+in_+"A CRV"+curva+" "+kA+"kA "+vmax+"V");
    const linhas=["GRUPO: DISJUNTOR","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO          : "+(tipo||"--"),"POLOS         : "+(polos||"--"),"CORRENTE NOM. : "+(in_||"--")+" A","CURVA         : "+(curva||"--"),"TENSÃO MAX.   : "+(vmax||"--")+" V","CAP. RUPTURA  : "+(kA||"--")+" kA",freq?"FREQUÊNCIA    : "+freq:null,mont?"MONTAGEM      : "+mont:null,conex?"CONEXÃO       : "+conex:null,ip?"GRAU PROT.    : "+ip:null,norma?"NORMA         : "+norma:null,(alt||larg||prof)?"DIMENSÕES     : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO  : "+peso+" kg":null,(area==="Sim")?"AREA CLASS.   : Sim - "+(exMk||"ver marcacao"):null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  rele(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),vbob=val("tensaoBobina"),sbob=val("sinalBobina"),na=val("contatosNA"),nf=val("contatosNF"),ia=val("corrContatos"),va=val("tensContatos");
    const mont=val("montagem"),norma=val("norma"),area=val("areaClass"),exMk=val(),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Miniatura")?"RLE-MINI":tipo.includes("Potência")?"RLE-POT":tipo.includes("Interface")?"RLE-INT":tipo.includes("Temporizado")?"RLE-TEMP":"RELÉ";
    const curta=trim40(tipoA+" "+vbob+"V"+sbob+" "+na+"NA+"+nf+"NF "+ia+"A");
    const linhas=["GRUPO: RELÉ","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO           : "+(tipo||"--"),"TENSÃO BOBINA  : "+(vbob||"--")+" V "+(sbob||""),"CONTATOS NA    : "+(na||"--"),"CONTATOS NF    : "+(nf||"--"),ia?"CORRENTE CONT. : "+ia+" A":null,va?"TENSÃO CONT.   : "+va+" V":null,mont?"MONTAGEM       : "+mont:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null,(area==="Sim")?"AREA CLASS.    : Sim - "+(exMk||"ver marcacao"):null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  borne(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const sec=val("secao"),in_=val("corrente"),vn=val("tensao"),conex=val("conexao"),cor=val("cor");
    const larg=val("largura"),alt=val("altura"),prof=val("profundidade"),tesp=val("tipoEspecial"),norma=val("norma"),peso=val("peso");
    const tipoA=tesp?tesp.split(" ")[0].toUpperCase():"BORNE";
    const curta=trim40(tipoA+" "+sec+"MM2 "+in_+"A "+vn+"V "+conex.split(" ")[0].toUpperCase()+" "+cor.toUpperCase());
    const linhas=["GRUPO: BORNE / TERMINAL","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","SEÇÃO CONDUTOR : "+(sec||"--")+" mm2","CORRENTE NOM.  : "+(in_||"--")+" A","TENSÃO NOM.    : "+(vn||"--")+" V","TIPO CONEXÃO   : "+(conex||"--"),"COR            : "+(cor||"--"),larg?"LARGURA        : "+larg+" mm":null,alt?"ALTURA         : "+alt+" mm":null,prof?"PROFUNDIDADE   : "+prof+" mm":null,tesp?"TIPO ESPECIAL  : "+tesp:null,norma?"NORMA          : "+norma:null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  transformador(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),pot=val("potencia"),vpri=val("tensaoPri"),vsec=val("tensaoSec"),fases=val("fases"),freq=val("frequencia"),cls=val("classeIsol"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Toroidal")?"TRAFO-TOR":tipo.includes("Auto")?"AUTOTRF":tipo.includes("Trifasico")?"TRAFO-3F":"TRAFO";
    const curta=trim40(tipoA+" "+pot+" "+vpri+"V/"+vsec+"V "+(fases.includes("Tri")?"3F":"1F"));
    const linhas=["GRUPO: TRANSFORMADOR","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO           : "+(tipo||"--"),"POTÊNCIA       : "+(pot||"--"),"TENSÃO PRIMARIA: "+(vpri||"--")+" V","TENSÃO SECUND. : "+(vsec||"--")+" V","FASES          : "+(fases||"--"),freq?"FREQUÊNCIA     : "+freq:null,cls?"CLASSE ISOLAM. : "+cls:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  inversor(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const kW=val("potKW"),CV=val("potCV"),vent=val("tensaoEnt"),fent=val("fasesEnt"),isai=val("corrSaida"),prot=val("protocolo"),ip=val("ip"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const fasesA=fent.includes("Trifasico")?"3F":"1F";
    const curta=trim40("INV-FREQ "+kW+"KW "+(CV?CV+"CV":"")+" "+vent+"V"+fasesA+" "+isai+"A");
    const linhas=["GRUPO: INVERSOR DE FREQUÊNCIA","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","POTÊNCIA NOM.  : "+(kW||"--")+" kW"+(CV?" / "+CV+" CV":""),"TENSÃO ENTRADA : "+(vent||"--")+" V","FASES ENTRADA  : "+(fent||"--"),"CORRENTE SAÍDA : "+(isai||"--")+" A",prot?"PROTOCOLO COM. : "+prot:null,ip?"GRAU PROT.     : "+ip:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  fonte(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),vent=val("tensaoEnt"),vsai=val("tensaoSai"),isai=val("corrSaida"),pot=val("potencia"),mont=val("montagem"),ip=val("ip"),prot=val("protecoes"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Redundante")?"FONT-RED":tipo.includes("UPS")?"UPS":"FONTE";
    const curta=trim40(tipoA+" "+vent+"VAC/"+vsai+"VDC "+isai+"A "+pot+"W");
    const linhas=["GRUPO: FONTE DE ALIMENTAÇÃO","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO           : "+(tipo||"--"),"TENSÃO ENTRADA : "+(vent||"--")+" V AC","TENSÃO SAÍDA   : "+(vsai||"--")+" V DC","CORRENTE SAÍDA : "+(isai||"--")+" A","POTÊNCIA NOM.  : "+(pot||"--")+" W",mont?"MONTAGEM       : "+mont:null,ip?"GRAU PROT.     : "+ip:null,prot?"PROTEÇÕES      : "+prot:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  switch(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const rj=val("portasRJ"),sfp=val("portasFibra"),vel=val("velocidade"),ger=val("gerenciavel"),vali=val("tensao"),ip=val("ip"),mont=val("montagem"),prot=val("protocolo"),temp=val("tempOp"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const gerA=ger.includes("Nao")?"N-GER":"GER";
    const sfpStr=sfp?"+"+sfp+"SFP":"";
    const curta=trim40("SWITCH "+gerA+" "+rj+"P-RJ45"+sfpStr+" "+vel.replace(" Mbps","M").replace(" Gbps","G"));
    const linhas=["GRUPO: SWITCH INDUSTRIAL","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","PORTAS RJ-45   : "+(rj||"--"),sfp?"PORTAS SFP     : "+sfp:null,"VELOCIDADE     : "+(vel||"--"),"GERENCIAVEL    : "+(ger||"--"),"TENSÃO ALIM.   : "+(vali||"--"),ip?"GRAU PROT.     : "+ip:null,mont?"MONTAGEM       : "+mont:null,prot?"PROTOCOLO IND. : "+prot:null,temp?"TEMP. OPERAÇÃO : "+temp+" C":null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  cabo(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const sec=val("secao"),cond=val("condutores"),vn=val("tensao"),mat=val("material"),isol=val("isolamento"),cob=val("cobertura"),cor=val("cor"),norma=val("norma");
    const cobA=cob&&cob!=="Sem blindagem"?(cob.includes("Blindado")?"-BLD":cob.includes("Armado")?"-ARM":"-CUB"):"";
    const curta=trim40("CABO "+sec+"MM2 "+cond+"C "+vn+" "+(mat.includes("Cobre")?"CU":"AL")+" "+isol+cobA);
    const linhas=["GRUPO: CABO","FABRICANTE: "+(fab||"--"),"PART NUMBER / REFERÊNCIA: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","SEÇÃO          : "+(sec||"--")+" mm2","Nr CONDUTORES  : "+(cond||"--"),"TENSÃO NOM.    : "+(vn||"--"),"MATERIAL COND. : "+(mat||"--"),"ISOLAMENTO     : "+(isol||"--"),cob?"COBERTURA      : "+cob:null,cor?"COR / IDENT.   : "+cor:null,norma?"TIPO / NORMA   : "+norma:null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  painel(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),alt=val("altura"),larg=val("largura"),prof=val("profundidade"),mat=val("material"),pint=val("pintura"),ip=val("ip"),mont=val("montagem"),ent=val("entradaCabo"),norma=val("norma"),peso=val("peso");
    const tipoA=tipo.includes("Mural")?"QUAD-MRL":tipo.includes("Piso")?"PAIN-PIS":tipo.includes("Gabinete")?"GABIN":tipo.includes("Pedestal")?"PEDES":tipo.includes("Derivacao")?"CX-DERIV":"PAINEL";
    const matA=mat.includes("Inox")?(mat.includes("316")?"INOX-316":"INOX-304"):mat.includes("Poliester")?"GRP":mat.includes("Aluminio")?"ALU":"ACO";
    const curta=trim40(tipoA+" "+alt+"x"+larg+"x"+prof+"MM "+ip+" "+matA);
    const linhas=["GRUPO: PAINEL / QUADRO / CAIXA","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO           : "+(tipo||"--"),"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)","MATERIAL       : "+(mat||"--"),pint?"PINTURA        : "+pint:null,"GRAU PROT.     : "+(ip||"--"),mont?"MONTAGEM       : "+mont:null,ent?"ENTRADA CABOS  : "+ent:null,norma?"NORMA          : "+norma:null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  botao(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipoOp=val("tipoOp"),cor=val("cor"),diam=val("diam"),na=val("contatosNA"),nf=val("contatosNF"),il=val("iluminado"),ip=val("ip"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipoOp.includes("Emergência")?"BTN-EMRG":tipoOp.includes("Cogumelo")?"BTN-COG":tipoOp.includes("Trava")?"BTN-TRV":tipoOp.includes("Selector")?"CHV-SEL":"BOTÃO";
    const ilA=il&&il!=="Nao"&&il!==""?"-ILU":"";
    const curta=trim40(tipoA+" "+cor.toUpperCase()+" "+diam+" "+(na?na+"NA":"")+(nf?"+"+nf+"NF":"")+ilA);
    const linhas=["GRUPO: BOTÃO / PULSADOR","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO OPERAÇÃO  : "+(tipoOp||"--"),"COR            : "+(cor||"--"),"DIAM. FIXACAO  : "+(diam||"--"),na?"CONTATOS NA    : "+na:null,nf?"CONTATOS NF    : "+nf:null,il?"ILUMINADO      : "+il:null,ip?"GRAU PROT.     : "+ip:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  chave(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),pos=val("posicoes"),pol=val("polos"),in_=val("corrente"),vn=val("tensao"),diam=val("diam"),ip=val("ip"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Key")?"CHV-KEY":tipo.includes("Rotativa")?"CHV-ROT":tipo.includes("Comutação")?"CHV-COM":"CHV-SEL";
    const curta=trim40(tipoA+" "+pos.replace(" posicoes","P")+" "+(pol?pol+"POL":"")+" "+(in_?in_+"A":"")+" "+(diam||""));
    const linhas=["GRUPO: CHAVE SELETORA","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","TIPO           : "+(tipo||"--"),"Nr POSIÇÕES    : "+(pos||"--"),pol?"POLOS          : "+pol:null,in_?"CORRENTE NOM.  : "+in_+" A":null,vn?"TENSÃO NOM.    : "+vn+" V":null,diam?"DIAM. FIXACAO  : "+diam:null,ip?"GRAU PROT.     : "+ip:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  sinaleiro(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const cor=val("cor"),vn=val("tensao"),fl=val("fonteLum"),diam=val("diam"),lente=val("tipoLente"),ip=val("ip"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const flA=fl.includes("LED")?"LED":fl.includes("incandescente")?"LAMP-INC":"LAMP";
    const curta=trim40("SINAL-"+cor.toUpperCase().split(" ")[0]+" "+vn+"V "+flA+" "+(diam||""));
    const linhas=["GRUPO: SINALEIRO / PILOTO","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","COR            : "+(cor||"--"),"TENSÃO NOM.    : "+(vn||"--")+" V","FONTE LUMINOSA : "+(fl||"--"),diam?"DIAM. FIXACAO  : "+diam:null,lente?"TIPO LENTE     : "+lente:null,ip?"GRAU PROT.     : "+ip:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  rele_seg(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const func=val("funcao"),cat=val("categoria"),pl=val("pl"),sil=val("sil"),vbob=val("tensaoBobina"),cseg=val("contatosSeg"),caux=val("contatosAux"),tr=val("tempoResp"),mont=val("montagem"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const funcA=func.includes("Emergência")?"EMRG":func.includes("Porta")?"PORTA":func.includes("Cortina")?"CORT":func.includes("Tapete")?"TAPE":func.includes("maos")?"2MAOS":"RSEG";
    const curta=trim40("RSEG-"+funcA+" "+cat.replace("Cat. ","C")+" "+pl+" "+vbob+" "+cseg+"NA");
    const linhas=["GRUPO: RELÉ DE SEGURANÇA","FABRICANTE: "+(fab||"--"),"PART NUMBER: "+(pn||"--"),"","[ESPECIFICAÇÃO TECNICA]","FUNÇÃO SEG.    : "+(func||"--"),"CATEGORIA      : "+(cat||"--"),"NÍVEL DESEMPEN.: "+(pl||"--"),sil?"SIL            : "+sil:null,"TENSÃO BOBINA  : "+(vbob||"--"),"CONTATOS SEG.  : "+(cseg||"--")+" NA",caux?"CONTATOS AUX   : "+caux+" NF":null,tr?"TEMPO RESPOSTA : "+tr+" ms":null,mont?"MONTAGEM       : "+mont:null,norma?"NORMA          : "+norma:null,(alt||larg||prof)?"DIMENSÕES      : "+(alt||"--")+" x "+(larg||"--")+" x "+(prof||"--")+" mm (AxLxP)":null,peso?"PESO LÍQUIDO   : "+peso+" kg":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  disjuntor_dr(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),in_=val("corrente"),sens=val("sensibilidade"),tdisp=val("tipoDisparo"),curva=val("curva"),polos=val("polos"),vmax=val("tensao"),freq=val("frequencia"),capInt=val("capInterrupcao"),corrCC=val("corrCurtoCircuito"),mont=val("montagem"),conex=val("conexao"),secao=val("secao"),ip=val("ip"),norma=val("norma"),peso=val("peso"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Eletronico")?"DISJ-ELTR":tipo.includes("DR")?"DISJ-DR":"INT-DR";
    const curvaPart=curva?" CRV"+curva:"";
    const curta=trim40(tipoA+" "+polos+" "+in_+"A "+sens+"mA TIP-"+tdisp+curvaPart+" "+vmax+"V");
    const linhas=["TIPO: "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"MODELO: "+(pn||"--"),"PN: "+(pn||"--"),"","CORRENTE NOMINAL: "+(in_||"--")+" A","SENSIBILIDADE: "+(sens||"--")+" mA","TIPO DE DISPARO: "+(tdisp||"--"),curva?"CURVA DE DISPARO: "+curva:null,"NUMERO DE POLOS: "+(polos||"--"),"TENSÃO MÁXIMA DE OPERAÇÃO: "+(vmax||"--")+" VCA",freq?"FREQUÊNCIA: "+freq:null,capInt?"CAP. DE INTERRUP. E ESTABELECIMENTO: "+capInt+" KA":null,corrCC?"CORRENTE DE CURTO-CIRCUITO CONDICIONAL: "+corrCC+" KA":null,mont?"TIPO DE MONTAGEM: "+mont:null,conex?"TIPO DE CONEXÃO: "+conex:null,secao?"SEÇÃO TRANSVERSAL: "+secao+"MM²":null,ip?"GRAU DE PROTEÇÃO: "+ip:null,norma?"NORMA: "+norma:null,(alt||larg||prof)?"DIMENSÕES (A X L X P): "+(alt||"--")+" X "+(larg||"--")+" X "+(prof||"--")+" MM":null,peso?"PESO: "+peso+" KG":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  barreira_prot(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),canais=val("canais"),funcao=val("funcaoCanal"),vAlim=val("tensaoAlim"),vSai=val("tensaoSaida"),iSai=val("correnteSaida"),ex=val(),cert=val(),mont=val("montagem"),norma=val("norma"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Zener")?"BARR-ZEN":tipo.includes("Isolac")?"BARR-ISO":"BARR-PROT";
    const curta=trim40(tipoA+" "+canais+"CH "+funcao.split(" ")[0].toUpperCase()+" "+vAlim);
    const linhas=["TIPO: "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","NUMERO DE CANAIS: "+(canais||"--"),"FUNÇÃO DO CANAL: "+(funcao||"--"),"TENSÃO DE ALIMENTAÇÃO: "+(vAlim||"--"),vSai?"TENSÃO MAX. DE SAÍDA (Uo): "+vSai+" V":null,iSai?"CORRENTE MAX. DE SAÍDA (Io): "+iSai+" mA":null,"","MARCACAO EX: "+(ex||"--"),cert?"CERTIFICADO: "+cert:null,mont?"MONTAGEM: "+mont:null,norma?"NORMA: "+norma:null,(alt||larg||prof)?"DIMENSÕES (A X L X P): "+(alt||"--")+" X "+(larg||"--")+" X "+(prof||"--")+" MM":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  barreira_seg(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),canais=val("canais"),funcao=val("funcaoCanal"),vAlim=val("tensaoAlim"),vSai=val("tensaoSaida"),iSai=val("correnteSaida"),ex=val(),cert=val(),mont=val("montagem"),norma=val("norma"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Transistor")?"BARR-T":tipo.includes("Relé")?"BARR-R":tipo.includes("Analog")?"BARR-I":"BARR-SEG";
    const curta=trim40("BARR-SEG-"+tipoA.split("-")[1]+" "+canais+"CH "+vAlim);
    const linhas=["TIPO: BARREIRA DE SEGURANÇA INTRINSECA - "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","NUMERO DE CANAIS: "+(canais||"--"),"FUNÇÃO DO CANAL: "+(funcao||"--"),"TENSÃO DE ALIMENTAÇÃO: "+(vAlim||"--"),vSai?"TENSÃO MAX. DE SAÍDA (Uo): "+vSai+" V":null,iSai?"CORRENTE MAX. DE SAÍDA (Io): "+iSai+" mA":null,"","MARCACAO EX: "+(ex||"--"),cert?"CERTIFICADO: "+cert:null,mont?"MONTAGEM: "+mont:null,norma?"NORMA: "+norma:null,(alt||larg||prof)?"DIMENSÕES (A X L X P): "+(alt||"--")+" X "+(larg||"--")+" X "+(prof||"--")+" MM":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  sensor(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipoSensor"),diam=val("diametro"),dist=val("distOperacional"),vAlim=val("tensaoAlim"),conex=val("conexao"),saida=val("saida"),ip=val("ip"),ex=val(),cert=val(),ui=val("ui"),ii=val("ii"),ci=val("ci"),li=val("li"),norma=val("norma");
    const tipoA=tipo.includes("Indutivo")?"SENS-IND":tipo.includes("Capacitivo")?"SENS-CAP":tipo.includes("Fotoelet")?"SENS-FOT":tipo.includes("Magnet")?"SENS-MAG":"SENSOR";
    const curta=trim40(tipoA+(ex?" EX":"")+" "+diam+" SA"+dist+"MM "+saida.split(" ")[0].toUpperCase());
    const linhas=["TIPO: "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"MODELO: "+(pn||"--"),"PN: "+(pn||"--"),"","DIAMETRO: "+(diam||"--"),"DISTANCIA OPERACIONAL SA: "+(dist||"--")+" MM","TENSÃO DE ALIMENTAÇÃO: "+(vAlim||"--"),"CONEXÃO: "+(conex||"--"),"SAÍDA: "+(saida||"--"),ip?"GRAU DE PROTEÇÃO: "+ip:null,ex?"":null,ex?"MARCACAO EX: "+ex:null,cert?"CERTIFICADO EX: "+cert:null,ui?"Ui: "+ui+" V":null,ii?"Ii: "+ii+" mA":null,ci?"Ci: "+ci+" nF":null,li?"Li: "+li+" uH":null,norma?"NORMA: "+norma:null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  canaleta(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const larg=val("largura"),alt=val("altura"),tipo=val("tipo"),fixacao=val("fixacao"),cor=val("cor"),mat=val("material"),temp=val("tempTrabalho"),comp=val("comprimento"),norma=val("norma");
    const curta=trim40("CANALETA "+mat.toUpperCase().split(" ")[0]+" "+larg+"X"+alt+"MM "+cor.toUpperCase()+" ("+tipo.toUpperCase()+")");
    const linhas=["TIPO: CANALETA "+tipo.toUpperCase(),"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","LARGURA: "+(larg||"--")+" MM","ALTURA: "+(alt||"--")+" MM","TIPO: "+(tipo||"--"),fixacao?"FIXACAO: "+fixacao:null,"COR: "+(cor||"--"),"MATERIAL: "+(mat||"--"),temp?"TEMPERATURA DE TRABALHO: "+temp+" C":null,comp?"COMPRIMENTO POR BARRA: "+comp+" M":null,norma?"NORMA: "+norma:null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  trilho(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipo"),mat=val("material"),cor=val("cor"),fix=val("fixacao"),comp=val("comprimento"),norma=val("norma");
    const tipoA=tipo.replace(" ","").replace(",","").toUpperCase().split("M")[0]+"MM";
    const curta=trim40("TRILHO DIN "+tipo+" "+mat.split(" ")[0].toUpperCase());
    const linhas=["TIPO: TRILHO DIN PADRAO","FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","TIPO: "+(tipo||"--"),"MATERIAL: "+(mat||"--"),cor?"COR: "+cor:null,fix?"FIXACAO: "+fix:null,comp?"COMPRIMENTO POR BARRA: "+comp+" M":null,norma?"NORMA: "+norma:null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  modulo_io(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipoModulo"),canais=val("canais"),vAlim=val("tensaoAlim"),sinal=val("sinalEntrada"),corrCh=val("corrCanal"),conex=val("conexao"),ip=val("ip"),ex=val(),norma=val("norma"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Entrada Digital")?"MOD-DI":tipo.includes("Sa Digital")?"MOD-DO":tipo.includes("Entrada Analog")?"MOD-AI":tipo.includes("Sa Analog")?"MOD-AO":tipo.includes("Temperatura")?"MOD-RTD":tipo.includes("Conversor")?"CONV-PROT":"MODULO";
    const curta=trim40(tipoA+" "+canais+"CH "+vAlim);
    const linhas=["TIPO: MODULO DE "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","NUMERO DE CANAIS: "+(canais||"--")+" CANAIS","TIPO DE SINAL: "+(tipo.includes("Digital")?"DIGITAL":"ANALOGICO"),"TENSÃO DE ALIMENTAÇÃO: "+(vAlim||"--"),sinal?"SINAL DE ENTRADA/SAÍDA: "+sinal:null,corrCh?"CORRENTE POR CANAL: "+corrCh:null,conex?"TECNOLOGIA DE CONEXÃO: "+conex:null,ip?"GRAU DE PROTEÇÃO: "+ip:null,ex?"MARCACAO EX: "+ex:null,norma?"NORMA: "+norma:null,(alt||larg||prof)?"DIMENSÕES (A X L X P): "+(alt||"--")+" X "+(larg||"--")+" X "+(prof||"--")+" MM":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  clp(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipoCLP"),cpu=val("cpu"),ram=val("memoriaRAM"),flash=val("memoriaFlash"),vAlim=val("tensaoAlim"),prot=val("protocolo"),eth=val("portasEth"),io=val("entradaSaida"),ip=val("ip"),so=val("so"),ex=val(),norma=val("norma"),alt=val("altura"),larg=val("largura"),prof=val("profundidade");
    const tipoA=tipo.includes("Edge")?"CLP-EDGE":tipo.includes("Compacto")?"CLP-COMP":tipo.includes("Seguranca")?"CLP-SEG":tipo.includes("PAC")?"PAC":"CLP";
    const curta=trim40(tipoA+(io?" "+io:"")+" "+eth+"XETH "+vAlim+" "+fab.split(" ")[0]);
    const linhas=["TIPO: "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","PROCESSADOR: "+(cpu||"--"),"MEMORIA RAM: "+(ram||"--"),"MEMORIA FLASH: "+(flash||"--"),io?"ENTRADAS/SAIDAS ONBOARD: "+io:null,"TENSÃO DE ALIMENTAÇÃO: "+(vAlim||"--"),eth?"PORTAS ETHERNET: "+eth:null,"PROTOCOLOS DE COMUNICACAO:","  "+(prot||"--"),so?"SISTEMA OPERACIONAL: "+so:null,ip?"GRAU DE PROTEÇÃO: "+ip:null,ex?"MARCACAO EX: "+ex:null,norma?"NORMA: "+norma:null,(alt||larg||prof)?"DIMENSÕES (A X L X P): "+(alt||"--")+" X "+(larg||"--")+" X "+(prof||"--")+" MM":null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  etiqueta(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipoEtiqueta"),metodo=val("metodo"),qtd=val("quantidade"),dim=val("dimensoes"),cor=val("cor"),mat=val("material"),compat=val("compatibilidade");
    const tipoA=tipo.includes("TAG")?"ETIQ-TAG":tipo.includes("Borne")?"ETIQ-BORN":tipo.includes("Cabo")?"ETIQ-CABO":tipo.includes("Plaqueta")?"PLAQ":"ETIQ";
    const curta=trim40(tipoA+" "+cor.toUpperCase()+" "+fab.split(" ")[0]);
    const linhas=["TIPO: "+(tipo||"--"),"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),"","METODO DE MARCACAO: "+(metodo||"--"),qtd?"QUANTIDADE: "+qtd:null,dim?"SUPERFICIE DE IDENTIFICACAO: "+dim+" MM":null,"COR: "+(cor||"--"),mat?"MATERIAL: "+mat:null,compat?"COMPATIVEL COM: "+compat:null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  },
  acessorio(){
    const fab=val("fabricante").toUpperCase(),pn=val("partNumber").toUpperCase();
    const tipo=val("tipoAcessorio"),desc=val("descricao"),secao=val("secao"),cor=val("cor"),diam=val("diametroColar"),comp=val("comprimento"),awg=val("awgMax"),norma=val("norma");
    const tipoA=tipo.includes("Ilhós Duplo")?"TERM-ILH-D":tipo.includes("Ilhós")?"TERM-ILH":tipo.includes("Presilha")?"PRESIL":tipo.includes("Ponte")?"PONTE":tipo.includes("Tampa")?"TAMPA":tipo.includes("Suporte")?"SUPORT":tipo.includes("Conector")?"CONECT":tipo.includes("Parafuso")?"PARAF":tipo.includes("Vedante")?"VEDAN":"ACES";
    const secStr=secao?secao+"MM2":"";
    const corStr=cor?cor.toUpperCase():"";
    const curta=trim40(tipoA+(secStr?" "+secStr:"")+(corStr?" "+corStr:"")+" "+fab.split(" ")[0]);
    const linhas=[desc||tipo,"FABRICANTE: "+(fab||"--"),"PN: "+(pn||"--"),secao?"SEÇÃO TRANSVERSAL DO CONDUTOR: "+secao+"MM²":null,diam?"DIAMETRO DO COLAR: "+diam+" MM":null,comp?"COMPRIMENTO: "+comp+" MM":null,awg?"SEÇÃO TRANSVERSAL DE CONEXÃO DO FIO AWG, MAX.: "+awg:null,cor?"COR: "+cor:null,norma?"NORMA: "+norma:null].filter(l=>l!==null).join("\n");
    return{curta,longa:linhas};
  }
};

const GRUPOS_DIMENSOES_COMBINADAS=new Set(["barreira_prot","barreira_seg","sensor","disjuntor","disjuntor_dr","rele","rele_cj","rele_seg","inversor","borne","borne_dist","conversor","modulo_io","fonte","switch","acoplador","computador","clp","transformador","painel_quadro","sinaleiro","chave","botao"]);
const AVISO_CERTIFICADO="OBRIGATÓRIO FORNECIMENTO DE CERTIFICADO INMETRO PARA ÁREA CLASSIFICADA COM VALIDADE VIGENTE.";

function gerarConformePlanilha(key){
  const g=GRUPOS[key];
  const bruto=id=>val(id);
  const v=id=>{
    const campo=g.campos.find(c=>c.id===id);
    return campo&&avaliarCondicaoCampo(campo,bruto)?bruto(id):"";
  };
  const curta=trim40(g.montarTitulo(v).toUpperCase());
  const linhas=[];
  const cabecalho=(g.cabecalho?g.cabecalho(v):g.montarTitulo(v)).replace(/\s+/g," ").trim();
  if(cabecalho)linhas.push(cabecalho.toUpperCase());
  const ordem=g.ordem||[];
  const dimensoesCombinadas=GRUPOS_DIMENSOES_COMBINADAS.has(key);
  const idsDimensao=new Set(["altura","largura","profundidade"]);
  function secaoPossuiValor(inicio){
    for(let i=inicio;i<ordem.length;i++){
      const proximo=ordem[i];
      if(proximo&&typeof proximo==="object"&&proximo.secao)break;
      if(typeof proximo==="string"&&v(proximo))return true;
    }
    return false;
  }

  ordem.forEach((token,indice)=>{
    if(token&&typeof token==="object"&&token.secao){
      if(secaoPossuiValor(indice+1))linhas.push("");
      return;
    }
    if(typeof token!=="string")return;
    if(dimensoesCombinadas&&idsDimensao.has(token)){
      if(token!=="altura")return;
      const dims=["altura","largura","profundidade"].map(v).filter(Boolean);
      if(dims.length)linhas.push("DIMENSÕES (A X L X P): "+dims.join(" X "));
      return;
    }
    const campo=g.campos.find(c=>c.id===token);
    const valor=v(token);
    if(!campo||!valor)return;
    const rotulo=campo.saida||campo.label.toUpperCase();
    if(rotulo)linhas.push(rotulo.toUpperCase()+": "+valor);
    else linhas.push(valor);
    if(g.avisoCertificado&&(token==="marcacaoEx"||token==="certificadoEx"))linhas.push(AVISO_CERTIFICADO);
  });
  return{curta,longa:linhas.join("\n").replace(/\n{3,}/g,"\n\n").trim().toUpperCase()};
}

Object.keys(GRUPOS).forEach(key=>{
  if(typeof GRUPOS[key].montarTitulo==="function")GERADORES[key]=()=>gerarConformePlanilha(key);
});

// =====================================================================
//  GERAR
// =====================================================================
function gerar(){
  if(!grupoAtual){toast("warn","Atenção","Selecione um grupo de material.");return;}
  const g=GRUPOS[grupoAtual];
  const ausentes=g.campos.filter(c=>campoObrigatorioAtivo(c,valorBrutoCampo)&&avaliarCondicaoCampo(c,valorBrutoCampo)&&!campoPreenchido(c));
  if(ausentes.length){
    toast("err","Campos obrigatórios","Preencha: "+ausentes.map(c=>c.label).join(", "));
    ausentes.forEach(ativarValidacaoCampo);
    return;
  }
  const gerador=GERADORES[grupoAtual];
  if(!gerador){toast("err","Erro","Gerador não implementado para este grupo.");return;}
  const result=gerador();
  document.getElementById("resDescCurta").textContent=result.curta;
  atualizarNomePastaAnexos(result.curta);
  setCharCount(document.getElementById("charCount"),result.curta);
  document.getElementById("resMATKL").textContent=MATKL_LABELS[grupoAtual]||GRUPOS[grupoAtual].matkl;
  document.getElementById("resDescLonga").textContent=result.longa;
  const rc=document.getElementById("resultCard");
  rc.style.display="block";rc.classList.add("visible");
  rc.scrollIntoView({behavior:"smooth",block:"start"});
  historico.unshift({grupo:g.nome,curta:result.curta,longa:result.longa,matkl:MATKL_LABELS[grupoAtual]});
  renderHistorico();
  g.campos.forEach(limparEstadoValidacaoCampo);
  toast("ok","Pronto","Descrição SAP gerada com sucesso.");
}

// =====================================================================
//  EXPORTAR PARA FORNECEDOR
// =====================================================================
function exportarParaFornecedor(){
  if(!grupoAtual){toast("warn","Atenção","Selecione um grupo de material antes de exportar.");return;}
  const g=GRUPOS[grupoAtual];
  const valoresAtuais={};
  g.campos.forEach(c=>{valoresAtuais[c.id]=val(c.id);});
  const dataHoje=new Date().toLocaleDateString("pt-BR");
  const eplanAtual={
    status:document.getElementById("dataPortal").value,
    macros:document.getElementById("macrosEplan").value
  };

  function renderCampoS(c){
    const vAt=valoresAtuais[c.id]||"";
    const unidadeSeparada=campoUsaUnidadeSeparada(c);
    const unidades=unidadeSeparada?unidadesCompativeis(c.unidade):[];
    const partes=unidadeSeparada?separarValorEUnidade(vAt,unidadeInicialCampo(c,vAt),unidades):{valor:vAt,unidade:""};
    const eventoAtualizacao=' oninput="atualizarCondicionaisFornecedor();atualizarProgresso();limparErroFornecedor(this)"';
    const eventoUnidade=c.unidade?' data-unidade="'+escaparHTML(c.unidade)+'" onblur="normalizarUnidadeCampo(this)"':"";
    const inicio='<div class="field'+(c.tipo==="cores-vias"?" conductor-colors-field":"")+'" data-field-id="'+escaparHTML(c.id)+'"'+atributosCondicao(c)+'>';
    const rotulo='<label for="f_'+c.id+'">'+c.label+(c.req?'<span class="req">*</span>':'')+'</label>';
    let controle="";
    if(c.tipo==="cores-vias"){
      controle=renderControleCoresVias(c,vAt);
    }else if(c.tipo==="select"||(c.tipo!=="textarea"&&c.ops&&c.ops.length)){
      const listId="lista_"+c.id;
      const opts=opcoesValorCampo(c).map(o=>'<option value="'+escaparHTML(o)+'"></option>').join("");
      controle='<input type="text" id="f_'+c.id+'" name="'+c.id+'" list="'+listId+'" autocomplete="off" value="'+escaparHTML(partes.valor)+'" placeholder="'+escaparHTML(exemploCampo(c))+'"'+eventoUnidade+eventoAtualizacao+'><datalist id="'+listId+'">'+opts+'</datalist>';
    }else if(c.tipo==="textarea"){
      controle='<textarea id="f_'+c.id+'" name="'+c.id+'" placeholder="'+escaparHTML(exemploCampo(c))+'"'+eventoAtualizacao+'>'+escaparHTML(vAt)+'</textarea>';
    }else{
      controle='<input type="text" id="f_'+c.id+'" name="'+c.id+'" value="'+escaparHTML(partes.valor)+'" placeholder="'+escaparHTML(exemploCampo(c))+'"'+eventoUnidade+eventoAtualizacao+'>';
    }
    if(unidadeSeparada)controle='<div class="value-unit-control">'+controle+renderSeletorUnidade(c,partes.unidade,' onchange="atualizarCondicionaisFornecedor();atualizarProgresso();limparErroFornecedor(document.getElementById(\'f_'+c.id+'\'))"')+'</div>';
    return inicio+rotulo+controle+'</div>';
  }

  const ccHTML=g.campos.filter(c=>CAMPOS_COMUNS.includes(c.id)).map(renderCampoS).join("");
  const tecHTML=g.campos.filter(c=>!CAMPOS_COMUNS.includes(c.id)).map(renderCampoS).join("");
  const ccSection=ccHTML?'<p class="section-label">Dados SAP Comuns</p><div class="field-grid">'+ccHTML+'</div>':"";
  const tecSection=tecHTML?'<p class="section-label" style="margin-top:20px">Atributos Técnicos</p><div class="field-grid">'+tecHTML+'</div>':"";
  const camposRegra=JSON.stringify(g.campos.map(c=>({id:c.id,label:c.label,req:c.req,tipo:c.tipo||"text",unidade:c.unidade||"",condicao:c.condicao||null,campoQuantidade:c.campoQuantidade||"",ops:c.tipo==="cores-vias"?(c.ops||[]):[]})));
  const todosIds=JSON.stringify(g.campos.map(c=>c.id));
  const logoToledo=document.querySelector(".logo").src;
  const estilosPrincipais=document.getElementById("estilosPrincipais").textContent;
  const iconeProdutoFornecedor=renderIconeProduto(grupoAtual,g);

  const html=`<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Formulario de Cadastro - ${g.nome} - Toledo do Brasil</title>
<style>
${estilosPrincipais}
body{padding:0;}
.container{max-width:1280px;}
.supplier-note{padding:16px 18px;border-radius:var(--r-md);background:var(--brand-050);border:1px solid var(--brand-100);color:var(--brand-800);font-size:13px;line-height:1.6;margin-bottom:20px;}
.supplier-note ol{padding-left:20px;}
.supplier-summary{display:grid;grid-template-columns:1fr auto;align-items:center;gap:14px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--surface-2);margin-bottom:18px;}
.supplier-progress{height:8px;border-radius:8px;background:var(--line);overflow:hidden;}
.supplier-progress span{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--brand),var(--ok));transition:width .2s ease;}
.supplier-count{font:700 12px var(--font-mono);color:var(--brand-800);white-space:nowrap;}
.alerta{background:var(--err-bg);border:1px solid var(--err-line);color:var(--err);border-radius:var(--r-sm);padding:11px 14px;font-size:12.5px;margin-top:12px;display:none;}
.supplier-actions{display:flex;justify-content:flex-end;margin-top:20px;}
.supplier-actions .btn{min-width:230px;}
.supplier-eplan-grid{grid-template-columns:repeat(2,minmax(240px,1fr));max-width:980px;width:100%;margin:0 auto;}
.supplier-eplan-conditional[hidden],.supplier-eplan-warning[hidden]{display:none!important;}
.supplier-eplan-warning{margin-top:14px;padding:11px 14px;border:1px solid var(--warn-line);border-radius:var(--r-sm);background:var(--warn-bg);color:var(--warn);font-size:12px;line-height:1.5;}
.supplier-eplan-warning strong{display:block;margin-bottom:2px;}
.config-dialog{display:none!important;}
@media(max-width:600px){.supplier-summary{grid-template-columns:1fr}.supplier-eplan-grid{grid-template-columns:1fr;max-width:none}.supplier-actions .btn{width:100%}}
</style>
</head>
<body>
<div class="toast-container" id="toastContainer" aria-live="assertive" aria-atomic="false"></div>
<div class="container">
  <div class="header">
    <div class="header-id">
      <span class="eyebrow">Toledo do Brasil - Prix</span>
      <h1>Formulario do Fabricante <span>SAP</span></h1>
      <p class="header-sub">${g.nome} · Emissao: ${dataHoje}</p>
    </div>
    <div class="logo-wrap">
      <img class="logo" src="${logoToledo}" alt="PRIX - Toledo do Brasil" width="267" height="189">
    </div>
  </div>
  <div class="supplier-note">
    <strong>Instrucoes para o Fornecedor</strong>
    <ol>
      <li>Preencha <strong>todos os campos obrigatorios</strong> (marcados com <strong style="color:#DC2626">*</strong>).</li>
      <li>Informe se o produto possui cadastro no <strong>EPLAN Data Portal</strong> e, quando possuir, confirme as macros 3D.</li>
      <li>Se as macros nao estiverem disponiveis, envie tambem o arquivo <strong>STEP/STP 3D</strong>.</li>
      <li>Clique em <strong>"Exportar Respostas (JSON)"</strong> para baixar o arquivo de respostas.</li>
      <li>Envie o arquivo JSON baixado de volta ao solicitante da Toledo do Brasil.</li>
    </ol>
  </div>
  <div class="card">
    <h2>${iconeProdutoFornecedor}<span class="product-title-text">Dados do Material · ${g.nome}</span></h2>
    <div class="supplier-summary">
      <div class="supplier-progress"><span id="barraProgresso"></span></div>
      <div class="supplier-count" id="contadorProgresso">0 de 0 obrigatorios</div>
    </div>
    ${ccSection}
    ${tecSection}
  </div>
  <div class="card">
    <h2>EPLAN Data Portal e Informações Adicionais</h2>
    <div class="field-grid supplier-eplan-grid">
      <div class="field">
        <label for="dp_status">O produto possui cadastro no EPLAN Data Portal?<span class="req">*</span></label>
        <select id="dp_status" onchange="limparErroFornecedor(this);atualizarEplanFornecedor()">
          <option value="">Selecione uma opcao</option>
          <option value="Sim"${eplanAtual.status==="Sim"?" selected":""}>Sim, possui cadastro</option>
          <option value="Nao"${eplanAtual.status==="Nao"?" selected":""}>Nao possui cadastro</option>
        </select>
      </div>
      <div class="field supplier-eplan-conditional" id="dp_macro_field" hidden>
        <label for="dp_macro">O cadastro possui macros 3D?<span class="req">*</span></label>
        <select id="dp_macro" onchange="limparErroFornecedor(this);atualizarEplanFornecedor()">
          <option value="">Selecione uma opcao</option>
          <option value="Sim"${eplanAtual.macros==="Sim"?" selected":""}>Sim, possui macros 3D</option>
          <option value="Nao"${eplanAtual.macros==="Nao"?" selected":""}>Nao possui, enviar arquivo STEP 3D</option>
        </select>
      </div>
    </div>
    <div class="supplier-eplan-warning" id="dp_step_warning" hidden>
      <strong>Arquivo STEP 3D necessario</strong>
      Envie um arquivo .STEP ou .STP junto com o JSON de respostas para complementar o cadastro.
    </div>
    <div id="alertaVal" class="alerta"></div>
    <div class="supplier-actions">
      <button class="btn btn-primary" onclick="exportarJSON()">
        <span aria-hidden="true">&#8595;</span> Exportar Respostas (JSON)
      </button>
    </div>
  </div>
<div class="rodape"><p>Gerador de Materiais SAP V1.0 | Autor: Automação e Controle | Suporte: <a href="mailto:gestao.sistemas@toledobrasil.com">gestao.sistemas@toledobrasil.com</a></p></div>
</div>
<script>
const CAMPOS=${camposRegra};
const IDS=${todosIds};
function valorCampoFornecedor(id){
  const el=document.getElementById("f_"+id);
  if(!el)return"";
  const unidade=document.getElementById("u_"+id);
  return unidade?valorComUnidade(el.value,unidade.value):el.value.trim();
}
function avisoFornecedor(tipo,titulo,mensagem,duracao=5000){
  const container=document.getElementById("toastContainer");
  if(!container)return;
  const item=document.createElement("div");
  item.className="toast "+tipo;
  item.setAttribute("role",tipo==="err"?"alert":"status");
  item.innerHTML='<div class="toast-body"><div class="toast-title">'+titulo+'</div><div class="toast-msg">'+mensagem+'</div></div><button class="toast-close" type="button" aria-label="Fechar">&times;</button>';
  item.querySelector(".toast-close").onclick=()=>item.remove();
  container.appendChild(item);
  if(duracao>0)setTimeout(()=>{item.style.opacity="0";setTimeout(()=>item.remove(),300);},duracao);
}
function limparErroFornecedor(el){
  if(!el||el.dataset.validacaoAtiva!=="true")return;
  const preenchido=Boolean(String(el.value||"").trim());
  el.classList.toggle("campo-invalido",!preenchido);
  el.classList.toggle("campo-validado",preenchido);
}
function quantidadeViasFornecedor(valor){
  const achado=String(valor||"").match(/[0-9]+/);
  return achado?Math.min(64,Math.max(0,Number(achado[0])||0)):0;
}
function listaCoresFornecedor(valor){
  return String(valor||"").split(";").map(item=>
    item.replace(/^VIA[ ]*[0-9]+[ ]*:[ ]*/i,"").trim()
  ).filter((item,indice,lista)=>item||indice<lista.length-1);
}
function textoCoresFornecedor(valores){
  return valores.map((cor,indice)=>"VIA "+(indice+1)+": "+String(cor||"").trim()).join("; ");
}
function campoPorIdFornecedor(id){return CAMPOS.find(c=>c.id===id);}
function elementoEstadoFornecedor(c){
  return c&&c.tipo==="cores-vias"?document.getElementById("cores_"+c.id):document.getElementById("f_"+(c&&c.id||""));
}
function campoPreenchidoFornecedor(c){
  if(!c)return false;
  if(c.tipo!=="cores-vias")return Boolean(valorCampoFornecedor(c.id));
  const quantidade=quantidadeViasFornecedor(valorCampoFornecedor(c.campoQuantidade));
  const entradas=Array.from(document.querySelectorAll('#cores_'+c.id+' .conductor-color-input'));
  return quantidade>0&&entradas.length===quantidade&&entradas.every(entrada=>Boolean(entrada.value.trim()));
}
function atualizarEstadoFornecedor(c){
  const controle=elementoEstadoFornecedor(c);
  if(!controle||controle.dataset.validacaoAtiva!=="true")return;
  const preenchido=campoPreenchidoFornecedor(c);
  controle.classList.toggle("campo-invalido",!preenchido);
  controle.classList.toggle("campo-validado",preenchido);
}
function sincronizarCoresViasFornecedor(id){
  const c=campoPorIdFornecedor(id);
  const oculto=document.getElementById("f_"+id);
  if(!c||!oculto)return;
  const valores=Array.from(document.querySelectorAll('#cores_'+id+' .conductor-color-input')).map(entrada=>entrada.value.trim());
  oculto.value=textoCoresFornecedor(valores);
  atualizarEstadoFornecedor(c);
  atualizarProgresso();
}
function atualizarCoresViasFornecedor(c){
  if(!c||c.tipo!=="cores-vias")return;
  const painel=document.getElementById("cores_"+c.id);
  const oculto=document.getElementById("f_"+c.id);
  if(!painel||!oculto)return;
  const quantidade=quantidadeViasFornecedor(valorCampoFornecedor(c.campoQuantidade));
  const visiveis=Array.from(painel.querySelectorAll(".conductor-color-input")).map(entrada=>entrada.value.trim());
  const atuais=visiveis.length?visiveis:listaCoresFornecedor(oculto.value);
  if(Number(painel.dataset.quantidade)===quantidade)return;
  painel.dataset.quantidade=String(quantidade);
  painel.innerHTML="";
  if(!quantidade){
    const vazio=document.createElement("div");
    vazio.className="conductor-colors-empty";
    vazio.textContent="Informe primeiro a quantidade de vias para liberar o preenchimento individual das cores.";
    painel.appendChild(vazio);
    oculto.value="";
    atualizarEstadoFornecedor(c);
    return;
  }
  const lista=document.createElement("datalist");
  lista.id="lista_cores_"+c.id;
  (c.ops||[]).forEach(cor=>{const opcao=document.createElement("option");opcao.value=cor;lista.appendChild(opcao);});
  const grade=document.createElement("div");
  grade.className="conductor-colors-grid";
  for(let indice=0;indice<quantidade;indice++){
    const item=document.createElement("div");
    item.className="conductor-color-item";
    const rotulo=document.createElement("label");
    const entrada=document.createElement("input");
    entrada.type="text";
    entrada.className="conductor-color-input";
    entrada.id="cor_"+c.id+"_"+(indice+1);
    entrada.setAttribute("list",lista.id);
    entrada.autocomplete="off";
    entrada.placeholder="Selecione ou digite";
    entrada.value=atuais[indice]||"";
    entrada.addEventListener("input",()=>sincronizarCoresViasFornecedor(c.id));
    rotulo.setAttribute("for",entrada.id);
    rotulo.textContent="Via "+(indice+1);
    item.append(rotulo,entrada);
    grade.appendChild(item);
  }
  painel.append(lista,grade);
  sincronizarCoresViasFornecedor(c.id);
}
function regraAtivaFornecedor(c){
  if(!c.condicao||!c.condicao.campo)return true;
  const atual=valorCampoFornecedor(c.condicao.campo),esperado=String(c.condicao.valor||"").trim();
  const a=atual.toLocaleUpperCase("pt-BR"),e=esperado.toLocaleUpperCase("pt-BR");
  switch(c.condicao.operador){
    case"diferente":return a!==e;
    case"contem":return a.includes(e);
    case"preenchido":return Boolean(atual);
    case"vazio":return !atual;
    default:return a===e;
  }
}
function alinharRotulosFornecedor(){
  document.querySelectorAll(".field-grid").forEach(grade=>{
    const campos=Array.from(grade.children).filter(campo=>campo.classList.contains("field")&&!campo.hidden);
    const rotulos=campos.map(campo=>Array.from(campo.children).find(filho=>filho.tagName==="LABEL")).filter(Boolean);
    rotulos.forEach(rotulo=>{rotulo.style.minHeight="";});
    const linhas=new Map();
    campos.forEach(campo=>{
      const rotulo=Array.from(campo.children).find(filho=>filho.tagName==="LABEL");if(!rotulo)return;
      const topo=Math.round(campo.getBoundingClientRect().top);
      if(!linhas.has(topo))linhas.set(topo,[]);
      linhas.get(topo).push(rotulo);
    });
    linhas.forEach(linha=>{
      const maior=Math.max(18,...linha.map(rotulo=>Math.ceil(rotulo.getBoundingClientRect().height)));
      linha.forEach(rotulo=>{rotulo.style.minHeight=maior+"px";});
    });
  });
}
function agendarAlinhamentoFornecedor(){
  (window.requestAnimationFrame||function(fn){setTimeout(fn,0);})(alinharRotulosFornecedor);
}
function atualizarCondicionaisFornecedor(){
  CAMPOS.forEach(c=>{
    const wrapper=document.querySelector('.field[data-field-id="'+c.id+'"]');
    if(wrapper){
      wrapper.hidden=!regraAtivaFornecedor(c);
      if(wrapper.hidden){
        const el=elementoEstadoFornecedor(c);
        if(el){el.classList.remove("campo-invalido","campo-validado");delete el.dataset.validacaoAtiva;}
      }
    }
  });
  CAMPOS.filter(c=>c.tipo==="cores-vias"&&regraAtivaFornecedor(c)).forEach(atualizarCoresViasFornecedor);
  agendarAlinhamentoFornecedor();
}
function atualizarEplanFornecedor(){
  const status=document.getElementById("dp_status");
  const macro=document.getElementById("dp_macro");
  const macroField=document.getElementById("dp_macro_field");
  const avisoStep=document.getElementById("dp_step_warning");
  const disponivel=status&&status.value==="Sim";
  if(macroField)macroField.hidden=!disponivel;
  if(!disponivel&&macro)macro.value="";
  if(avisoStep)avisoStep.hidden=!(disponivel&&macro&&macro.value==="Nao");
  atualizarProgresso();
  agendarAlinhamentoFornecedor();
}
function atualizarProgresso(){
  const obrigatorios=CAMPOS.filter(c=>c.req&&regraAtivaFornecedor(c));
  const statusEplan=document.getElementById("dp_status");
  const macroEplan=document.getElementById("dp_macro");
  const exigeMacro=statusEplan&&statusEplan.value==="Sim";
  const preenchidos=obrigatorios.filter(c=>campoPreenchidoFornecedor(c)).length+
    (statusEplan&&statusEplan.value?1:0)+(exigeMacro&&macroEplan&&macroEplan.value?1:0);
  const total=obrigatorios.length+1+(exigeMacro?1:0),percentual=total?Math.round(preenchidos/total*100):100;
  document.getElementById("barraProgresso").style.width=percentual+"%";
  document.getElementById("contadorProgresso").textContent=preenchidos+" de "+total+" obrigatorios";
}
function familiaU(u){
  u=String(u||"").toUpperCase();
  if(["MV","KV","V","VAC","VCA","VDC","VCC"].includes(u))return "tensao";
  if(["µA","UA","MA","KA","A","ACA","ACC"].includes(u))return "corrente";
  if(["MM²","MM2","CM²","CM2","M²","M2","AWG"].includes(u))return "secao";
  if(["MM","CM","M","KM"].includes(u))return "comprimento";
  if(["MG","G","KG","T"].includes(u))return "massa";
  if(["HZ","KHZ","MHZ","GHZ"].includes(u))return "frequencia";
  if(["W","KW","MW","VA","KVA","MVA","CV","HP"].includes(u))return "potencia";
  if(["KBPS","MBPS","GBPS","TBPS"].includes(u))return "dados";
  if(["MS","S","MIN","H"].includes(u))return "tempo";
  if(u==="°C"||u==="°F")return "temperatura";
  if(u==="%")return "percentual";
  if(["PA","KPA","MPA","BAR","PSI"].includes(u))return "pressao";
  if(["Ω","KΩ","MΩ"].includes(u))return "resistencia";
  if(["J","KJ","MJ"].includes(u))return "energia";
  if(u==="DB")return "nivel";
  return "literal";
}
function temTokenU(texto,token){
  let inicio=0;
  while((inicio=texto.indexOf(token,inicio))!==-1){
    const antes=inicio?texto[inicio-1]:"";
    const depois=texto[inicio+token.length]||"";
    const antesValido=!antes||" 0123456789.,;:/()-+".includes(antes);
    const depoisValido=!depois||!"ABCDEFGHIJKLMNOPQRSTUVWXYZ".includes(depois);
    if(antesValido&&depoisValido)return true;
    inicio+=token.length;
  }
  return false;
}
function valorComUnidade(v,u){
  const texto=String(v||"").trim();
  if(!texto||!u||!texto.split("").some(c=>"0123456789".includes(c)))return texto;
  const familia=familiaU(u);
  const mapa={
    tensao:["VDC","VCC","VAC","VCA","MV","KV","V"],
    corrente:["µA","UA","MA","KA","ACA","ACC","A"],
    secao:["MM²","MM2","CM²","CM2","M²","M2","AWG"],
    comprimento:["MM","CM","KM","M"],
    massa:["MG","KG","G","T"],
    frequencia:["GHZ","MHZ","KHZ","HZ"],
    potencia:["MVA","KVA","VA","MW","KW","W","CV","HP"],
    dados:["TBPS","GBPS","MBPS","KBPS"],
    tempo:["MS","MIN","H","S"],
    temperatura:["°C","ºC","°F","ºF"],
    percentual:["%"],
    pressao:["MPA","KPA","PA","BAR","PSI"],
    resistencia:["MΩ","KΩ","Ω"],
    energia:["MJ","KJ","J"],
    nivel:["DB"],
    literal:[String(u).toUpperCase()]
  };
  const superior=texto.toUpperCase();
  if((mapa[familia]||mapa.literal).some(token=>temTokenU(superior,token)))return texto;
  if(u==="%")return texto+"%";
  return texto+" "+u;
}
const ALIASES_U={"µA":["µA","UA"],"MM²":["MM²","MM2"],"CM²":["CM²","CM2"],"M²":["M²","M2"],VAC:["VAC","V AC"],VCA:["VCA","V CA"],VDC:["VDC","V DC"],VCC:["VCC","V CC"],"°C":["°C","ºC"],"°F":["°F","ºF"],"Ω":["Ω","OHM"],"KΩ":["KΩ","KOHM"],"MΩ":["MΩ","MOHM"]};
function letraU(c){return Boolean(c&&/[A-ZÀ-ÖØ-Þ]/i.test(c));}
function posicaoU(texto,token){
  const origem=String(texto||""),superior=origem.toUpperCase(),busca=String(token||"").toUpperCase();
  let inicio=0;
  while(busca&&(inicio=superior.indexOf(busca,inicio))!==-1){
    if(!letraU(superior[inicio-1])&&!letraU(superior[inicio+busca.length]))return inicio;
    inicio+=busca.length;
  }
  return-1;
}
function separarUnidadeFornecedor(valor,seletor){
  const opcoes=Array.from(seletor.options).map(opcao=>opcao.value);
  const candidatos=[];
  opcoes.forEach(unidade=>(ALIASES_U[unidade]||[unidade]).forEach(alias=>candidatos.push({unidade,alias})));
  candidatos.sort((a,b)=>b.alias.length-a.alias.length);
  const detectado=candidatos.find(item=>posicaoU(valor,item.alias)>=0);
  const unidade=detectado?detectado.unidade:seletor.value;
  let texto=String(valor||"");
  (ALIASES_U[unidade]||[unidade]).sort((a,b)=>b.length-a.length).forEach(alias=>{
    let posicao=posicaoU(texto,alias);
    while(posicao>=0){texto=texto.slice(0,posicao)+texto.slice(posicao+alias.length);posicao=posicaoU(texto,alias);}
  });
  return{valor:texto.replace(/\s+/g," ").replace(/\s+([,.;:)\u005d])/g,"$1").trim(),unidade};
}
function normalizarUnidadeCampo(el){
  if(!el)return;
  const seletor=document.getElementById("u_"+el.id.replace(/^f_/,""));
  if(seletor){
    const separado=separarUnidadeFornecedor(el.value,seletor);
    el.value=separado.valor;
    if(Array.from(seletor.options).some(opcao=>opcao.value===separado.unidade))seletor.value=separado.unidade;
  }else if(el.dataset.unidade)el.value=valorComUnidade(el.value,el.dataset.unidade);
  atualizarProgresso();
}
function exportarJSON(){
  atualizarCondicionaisFornecedor();
  const aus=CAMPOS.filter(c=>c.req&&regraAtivaFornecedor(c)&&!campoPreenchidoFornecedor(c));
  const statusEplan=document.getElementById("dp_status");
  const macroEplan=document.getElementById("dp_macro");
  document.querySelectorAll(".campo-invalido,.campo-validado").forEach(el=>{el.classList.remove("campo-invalido","campo-validado");delete el.dataset.validacaoAtiva;});
  const invalidos=[];
  aus.forEach(c=>{
    const el=elementoEstadoFornecedor(c);
    if(el){el.dataset.validacaoAtiva="true";el.classList.add("campo-invalido");invalidos.push(el);}
  });
  const nomesAusentes=aus.map(c=>c.label);
  if(!statusEplan.value){
    statusEplan.dataset.validacaoAtiva="true";
    statusEplan.classList.add("campo-invalido");
    invalidos.push(statusEplan);
    nomesAusentes.push("O produto possui cadastro no EPLAN Data Portal?");
  }
  if(statusEplan.value==="Sim"&&!macroEplan.value){
    macroEplan.dataset.validacaoAtiva="true";
    macroEplan.classList.add("campo-invalido");
    invalidos.push(macroEplan);
    nomesAusentes.push("O cadastro possui macros 3D?");
  }
  const alerta=document.getElementById("alertaVal");
  if(invalidos.length){
    const mensagem="Preencha os campos obrigatórios: "+nomesAusentes.join(", ")+".";
    alerta.style.display="block";
    alerta.textContent=mensagem;
    avisoFornecedor("err","Campos obrigatorios",mensagem);
    invalidos[0].scrollIntoView({behavior:"smooth",block:"center"});
    invalidos[0].focus();
    return;
  }
  alerta.style.display="none";
  const d={grupo:"${grupoAtual}",nomeGrupo:"${g.nome}",dataExportacao:new Date().toISOString().split("T")[0],versao:"1.0",campos:{},dataportal:{status:document.getElementById("dp_status").value,macros3d:document.getElementById("dp_macro").value}};
  IDS.forEach(id=>{const el=document.getElementById("f_"+id);if(el){normalizarUnidadeCampo(el);d.campos[id]=valorCampoFornecedor(id);}});
  const blob=new Blob([JSON.stringify(d,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="respostas_${grupoAtual}_"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();document.body.removeChild(a);
  avisoFornecedor("ok","Respostas completas","Arquivo JSON gerado com sucesso.");
}
atualizarCondicionaisFornecedor();
atualizarEplanFornecedor();
window.addEventListener("resize",agendarAlinhamentoFornecedor);
<\/script>
</body>
</html>`;

  const blob=new Blob([html],{type:"text/html;charset=utf-8"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="formulario_"+grupoAtual+"_Toledo_"+new Date().toISOString().slice(0,10)+".html";
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  toast("ok","Exportado","Formulário HTML exportado. Envie ao fornecedor para preenchimento.");
}

// =====================================================================
//  IMPORTAR RESPOSTAS
// =====================================================================
function importarRespostas(input){
  const file=input.files[0];
  if(!file)return;
  if(!file.name.endsWith(".json")){toast("err","Formato inválido","Selecione um arquivo .json exportado pelo formulário do fornecedor.");return;}
  const reader=new FileReader();
  reader.onload=function(e){
    try{
      const dados=JSON.parse(e.target.result);
      if(!dados.grupo||!dados.campos){toast("err","Arquivo inválido","O arquivo não é um formulário de respostas válido.");return;}
      const sg=document.getElementById("grupo");
      if(sg.value!==dados.grupo){sg.value=dados.grupo;carregarFormulario();}
      const g=GRUPOS[dados.grupo];
      if(!g){toast("err","Grupo desconhecido","Grupo não encontrado.");return;}
      g.campos.forEach(c=>{
        const el=document.getElementById("f_"+c.id);
        if(el&&dados.campos[c.id]!==undefined){
          el.value=dados.campos[c.id];
          normalizarCampoUnidade(el,c.id);
        }
      });
      atualizarCondicionais();
      if(dados.dataportal){
        if(dados.dataportal.status)document.getElementById("dataPortal").value=dados.dataportal.status;
        if(dados.dataportal.macros3d)document.getElementById("macrosEplan").value=dados.dataportal.macros3d;
        atualizarFluxoEplan();
      }
      toast("ok","Respostas importadas","Formulário preenchido com as respostas do fornecedor. Verifique e clique em Gerar Descrição SAP.");
    }catch(err){toast("err","Erro ao importar","Não foi possível ler o arquivo. Verifique se é um JSON válido.");}
  };
  reader.readAsText(file);
  input.value="";
}

// =====================================================================
//  HISTORICO
// =====================================================================
function renderHistorico(){
  const hc=document.getElementById("historyCard");
  const hl=document.getElementById("historyList");
  if(!historico.length){hc.style.display="none";return;}
  hc.style.display="block";
  hl.innerHTML=historico.map((h,i)=>'<div class="history-item" onclick="restaurarHistorico('+i+')"><span class="h-group">'+h.grupo+'</span><span class="h-desc">'+h.curta+'</span><button class="h-del" onclick="event.stopPropagation();removerHistorico('+i+')" aria-label="Remover">&times;</button></div>').join("");
}
function restaurarHistorico(i){const h=historico[i];document.getElementById("resDescCurta").textContent=h.curta;atualizarNomePastaAnexos(h.curta);setCharCount(document.getElementById("charCount"),h.curta);document.getElementById("resMATKL").textContent=h.matkl;document.getElementById("resDescLonga").textContent=h.longa;const rc=document.getElementById("resultCard");rc.style.display="block";rc.classList.add("visible");rc.scrollIntoView({behavior:"smooth",block:"start"});}
function removerHistorico(i){historico.splice(i,1);renderHistorico();}
function limparHistorico(){historico=[];document.getElementById("historyCard").style.display="none";}

// =====================================================================
//  COPIAR
// =====================================================================
function copiar(id,btn){copiarTexto(document.getElementById(id).textContent,btn);}
function copiarTexto(txt,btn){
  const orig=btn.textContent;
  navigator.clipboard.writeText(txt).then(()=>{btn.textContent="Copiado!";btn.classList.add("copied");setTimeout(()=>{btn.textContent=orig;btn.classList.remove("copied");},2000);}).catch(()=>{const el=document.createElement("textarea");el.value=txt;document.body.appendChild(el);el.select();document.execCommand("copy");document.body.removeChild(el);btn.textContent="Copiado!";btn.classList.add("copied");setTimeout(()=>{btn.textContent=orig;btn.classList.remove("copied");},2000);});
}

// =====================================================================
//  LIMPAR
// =====================================================================
function limpar(){
  const g=GRUPOS[grupoAtual];if(!g)return;
  g.campos.forEach(c=>{
    const el=document.getElementById("f_"+c.id);
    if(el){el.value="";el.classList.remove("campo-invalido","campo-validado");delete el.dataset.validacaoAtiva;}
    const painelCores=document.getElementById("cores_"+c.id);
    if(painelCores){painelCores.classList.remove("campo-invalido","campo-validado");delete painelCores.dataset.validacaoAtiva;painelCores.dataset.quantidade="-1";}
    const unidade=document.getElementById("u_"+c.id);
    if(unidade)unidade.value=unidadeInicialCampo(c,c.ex||"");
  });
  atualizarCondicionais();
  document.getElementById("resultCard").classList.remove("visible");document.getElementById("resultCard").style.display="none";
  limparRascunho();
}

// =====================================================================
//  RASCUNHO (backup automatico contra F5 / fechar aba)
// =====================================================================
// Salva no localStorage o estado do formulario a cada input/change. Ao
// recarregar a pagina, restaura grupo, campos, dataPortal e macros do EPLAN.
// Arquivos anexos (blob) nao podem ser persistidos entre reloads; apenas o
// nome/tamanho e guardado como aviso para reassociacao.
const RASCUNHO_KEY="toledo.sap.rascunho.v1";
let _rascunhoTimer=null;
function agendarSalvarRascunho(){
  if(_rascunhoTimer)clearTimeout(_rascunhoTimer);
  _rascunhoTimer=setTimeout(salvarRascunho,400);
}
function salvarRascunho(){
  try{
    const estado={
      grupo:(document.getElementById("grupo")||{}).value||"",
      dataPortal:(document.getElementById("dataPortal")||{}).value||"",
      macrosEplan:(document.getElementById("macrosEplan")||{}).value||"",
      campos:{},
      unidades:{},
      anexosMeta:{},
      ts:Date.now()
    };
    document.querySelectorAll("#formBody input,#formBody textarea,#formBody select").forEach(el=>{
      if(!el.id)return;
      if(el.id.indexOf("f_")===0)estado.campos[el.id]=el.value;
      else if(el.id.indexOf("u_")===0)estado.unidades[el.id]=el.value;
      else if(el.id.indexOf("cor_")===0)estado.campos[el.id]=el.value;
    });
    Object.entries(anexos||{}).forEach(([tipo,item])=>{
      if(item&&item.nome){
        estado.anexosMeta[tipo]={nome:item.nome,tamanho:item.tamanho||0,salvo:!!item.salvo};
      }
    });
    localStorage.setItem(RASCUNHO_KEY,JSON.stringify(estado));
  }catch(_){/* localStorage bloqueado ou cheio */}
}
function restaurarRascunho(){
  try{
    const raw=localStorage.getItem(RASCUNHO_KEY);
    if(!raw)return;
    const estado=JSON.parse(raw);
    if(!estado||typeof estado!=="object")return;
    ["dataPortal","macrosEplan"].forEach(id=>{
      const v=estado[id];const el=document.getElementById(id);
      if(el&&v!==undefined&&v!=="")el.value=v;
    });
    if(estado.grupo){
      const selGrupo=document.getElementById("grupo");
      if(selGrupo&&GRUPOS[estado.grupo]){
        selGrupo.value=estado.grupo;
        if(typeof carregarFormulario==="function")carregarFormulario();
      }
    }
    if(estado.campos){
      Object.entries(estado.campos).forEach(([id,val])=>{
        const el=document.getElementById(id);
        if(el&&val!==undefined)el.value=val;
      });
    }
    if(estado.unidades){
      Object.entries(estado.unidades).forEach(([id,val])=>{
        const el=document.getElementById(id);
        if(el&&val!==undefined)el.value=val;
      });
    }
    if(typeof atualizarCondicionais==="function")atualizarCondicionais();
    if(typeof atualizarFluxoEplan==="function")atualizarFluxoEplan();
    if(estado.anexosMeta&&Object.keys(estado.anexosMeta).length){
      const nomes=Object.entries(estado.anexosMeta).map(([t,m])=>(LABELS_ANEXO[t]||t)+": "+m.nome).join("; ");
      if(typeof atualizarStatusPastaAnexos==="function"){
        atualizarStatusPastaAnexos("Rascunho restaurado. Reassocie os arquivos anexos anteriores ("+nomes+") antes de gravar novamente.","warn");
      }
    }
  }catch(_){/* JSON invalido - ignora */}
}
function limparRascunho(){
  try{localStorage.removeItem(RASCUNHO_KEY);}catch(_){}
}
if(typeof document!=="undefined"&&document.addEventListener){
  document.addEventListener("input",agendarSalvarRascunho,true);
  document.addEventListener("change",agendarSalvarRascunho,true);
}

// =====================================================================
//  INIT
// =====================================================================
carregarProdutosDoNavegador();
restaurarAutorizacaoPastaAnexos();
atualizarAvisoAmbienteAnexos();
restaurarRascunho();
if(typeof window!=="undefined"&&window.addEventListener)window.addEventListener("resize",()=>agendarAlinhamentoRotulos(document));
