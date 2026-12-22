// Adapta o contrato antigo /api/* ao Cloud Firestore. Autorização real: firestore.rules.
import { db, doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, collection, writeBatch } from './firebase-core.js';
let profile = null;
const schema='toledo.sap.regras';
const asText=(v)=>String(v ?? '');
const safeId=(v)=>{const id=asText(v).trim();if(!id || id.includes('/')) throw new Error('Identificador inválido.');return id;};
const makeId=()=>String(Date.now()*100 + Math.floor(Math.random()*100)); // id numerico compatível com editor original
const many=async(col)=> (await getDocs(collection(db,col))).docs.map(d=>({id:d.id,...d.data()}));
const readDoc=async(col,id)=> {const ref=await getDoc(doc(db,col,safeId(id)));return ref.exists()?ref.data():null;};
const change=async(col,id,payload)=>setDoc(doc(db,col,safeId(id)),payload);
const erase=async(col,id)=>deleteDoc(doc(db,col,safeId(id)));
const payload=async opts => {if(!opts.body)return {};if(opts.body instanceof FormData) throw Object.assign(new Error('Anexos de arquivos no servidor não disponíveis no Firebase Spark. Use a exportação local do aplicativo.'),{status:501});return JSON.parse(opts.body);};
const sortBy=(field)=>(a,b)=>asText(a[field]).localeCompare(asText(b[field]),'pt-BR');
const err=(status,msg)=>Object.assign(new Error(msg),{status});
async function route(parts,method,opts) {
  if (!profile) throw err(401,'Sessão não iniciada');
  const [resource,id,next,...rest]=parts;
  if(resource!=='auth' && profile.admin!==true) throw err(403,'Gerador de Materiais SAP em manutenção. Acesso restrito a administradores.');
  const write=method!=='GET';
  if (write && resource!=='auth' && !profile.admin) throw err(403,'Somente administradores podem modificar cadastros compartilhados.');
  if(resource==='auth') {
    if(id==='me' && !write) return profile;
    if(id==='preferences' && next==='shortcuts') {
      const ref=doc(db,'preferences',profile.uid);
      if(method==='GET')return {shortcuts:((await getDoc(ref)).data()?.shortcuts || [])};
      if(method==='PUT') {const data=await payload(opts);const shortcuts=Array.isArray(data.shortcuts)?data.shortcuts.slice(0,5):[];await setDoc(ref,{shortcuts});return {shortcuts};}
    }
    throw err(404,'Rota de autenticação não disponível.');
  }
  if(resource==='produtos') {
    if(method==='GET'&&!id)return {schema,schemaVersion:1,produtos:(await many('produtos')).sort(sortBy('nome'))};
    if(method==='POST'&&!id){const p=await payload(opts);if(await readDoc('produtos',p.id))throw err(409,'Produto já cadastrado.');await change('produtos',p.id,p);return p;}
    if(method==='PUT'&&id){const p=await payload(opts);if(!await readDoc('produtos',id))throw err(404,'Produto não encontrado.');await change('produtos',p.id,p);if(p.id!==id)await erase('produtos',id);return p;}
    if(method==='DELETE'&&id){await erase('produtos',id);return null;}
    if(method==='PUT'&&!id){const p=await payload(opts);if(p.schema!==schema||p.schemaVersion!==1||!Array.isArray(p.produtos))throw err(400,'Backup de produtos inválido.');
      // Commit atomico, limite da operacao Firestore (<500 escrituras).
      const old=await many('produtos');if(old.length+p.produtos.length>450)throw err(400,'Backup grande demais para importação direta.');
      const batch=writeBatch(db);old.forEach(x=>batch.delete(doc(db,'produtos',safeId(x.id))));p.produtos.forEach(x=>batch.set(doc(db,'produtos',safeId(x.id)),x));await batch.commit();return {schema,schemaVersion:1,produtos:p.produtos};}
  }
  if(resource==='unidades') {
    if(method==='GET'){const items=(await many('unidades')).sort((a,b)=>sortBy('familia')(a,b)||(+a.ordem||0)-(+b.ordem||0));const porFamilia={};items.forEach(x=>(porFamilia[x.familia]??=[]).push(x.sigla));return {porFamilia,itens:items,authoritative:items.length>0};}
    if(method==='POST'){const x=await payload(opts);x.id=makeId();await change('unidades',x.id,x);return x;}
    if(method==='PUT'&&id){const x={...await payload(opts),id:Number(id)};await change('unidades',id,x);return x;}
    if(method==='DELETE'&&id){await erase('unidades',id);return null;}
  }
  if(resource==='campos-overrides') {
    if(method==='GET'){const overrides={};(await many('campos_overrides')).forEach(x=>{(overrides[x.grupo]??={})[x.field]=x.patch;});return {overrides};}
    if(id&&next) {
      const key=safeId(encodeURIComponent(id)+'--'+encodeURIComponent(next));
      if(method==='DELETE'){await erase('campos_overrides',key);return null;}
      if(method==='PUT'){const raw=await payload(opts);const patch=Object.fromEntries(Object.entries(raw).filter(([,v])=>v!==null));await change('campos_overrides',key,{grupo:id,field:next,patch});return {grupo:id,field:next,patch};}
    }
  }
  if(resource==='perguntas') {
    if(method==='GET'){const perguntas=(await many('perguntas')).sort((a,b)=>sortBy('grupo')(a,b)||(+a.ordem||0)-(+b.ordem||0));const excluidas=(await many('perguntas_ocultas')).filter(q=>q.bloqueada!==true).map(q=>({grupo:q.grupo,fieldId:q.fieldId}));return {perguntas,excluidas};}
    if(id==='ocultas'&&next&&rest[0]) {
      const fieldId=rest[0];const key=safeId(encodeURIComponent(next)+'--'+encodeURIComponent(fieldId));
      if(method==='POST'&&rest[1]==='descartar'){await change('perguntas_ocultas',key,{grupo:next,fieldId,bloqueada:true});return null;}
      if(method==='POST'){const x={grupo:next,fieldId,bloqueada:false};await change('perguntas_ocultas',key,x);return x;}
      if(method==='DELETE'){await erase('perguntas_ocultas',key);return null;}
    }
    if(method==='POST'&&!id){const b=await payload(opts);const x={id:Number(makeId()),grupo:b.grupo_key,fieldId:b.field_id,label:b.label,tipo:b.tipo||'text',ex:b.ex||'',unidade:b.unidade||'',req:!!b.req,ops:b.ops||[],saida:b.saida||b.label,naDescricao:b.na_descricao!==false,ordem:b.ordem||0};await change('perguntas',x.id,x);return x;}
    if(method==='PUT'&&id){const old=await readDoc('perguntas',id);if(!old)throw err(404,'Pergunta não encontrada.');const b=await payload(opts);const x={...old,label:b.label,tipo:b.tipo||'text',ex:b.ex||'',unidade:b.unidade||'',req:!!b.req,ops:b.ops||[],saida:b.saida||b.label,naDescricao:b.na_descricao!==false,ordem:b.ordem||0};await change('perguntas',id,x);return x;}
    if(method==='DELETE'&&id){await erase('perguntas',id);return null;}
  }
  if(resource==='anexos'&&method==='POST') throw err(501,'Não há upload de anexos no Spark sem backend. Utilize a exportação local; nenhum arquivo foi enviado.');
  throw err(404,'Operação não implementada: '+method+' /api/'+parts.join('/'));
}
export function installApiAdapter(user) {
  profile=user;
  const realFetch=window.fetch.bind(window);
  window.fetch=async function(request,opts={}){
    const url=typeof request==='string'?request:request.url;
    const u=new URL(url,location.href);
    if(u.origin!==location.origin||!u.pathname.startsWith('/api/')) return realFetch(request,opts);
    const method=(opts.method||(request instanceof Request?request.method:'GET')).toUpperCase();
    const parts=u.pathname.slice(5).split('/').filter(Boolean).map(decodeURIComponent);
    try {
      const result=await route(parts,method,opts);
      if(result===null) return new Response(null,{status:204});
      return new Response(JSON.stringify(result),{status:method==='POST'?201:200,headers:{'Content-Type':'application/json;charset=utf-8'}});
    } catch(e) {console.error('[Firebase API]',e);return new Response(JSON.stringify({detail:e.message}),{status:e.status||500,headers:{'Content-Type':'application/json'}});}
  };
}
