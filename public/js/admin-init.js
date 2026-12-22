import {db,session,unlock,installExit,renderFailure,collection,getDocs,doc,updateDoc,writeBatch} from './firebase-core.js';
import {createPortalUser} from './admin-create-user.js?v=20261104';
import {addShell} from './site-shell.js';
import {installProfilePhoto,setUserPhoto} from './profile-photo.js?v=admin-photos-20261104';

function el(tag,className='',text=''){
 const node=document.createElement(tag);if(className)node.className=className;if(text)node.textContent=text;return node;
}
function badge(text,kind){return el('span','badge '+kind,text);}
function status(message){document.querySelector('#status').textContent=message;}

async function start(user){
 addShell(user,{className:'admin-topbar'});installExit();installProfilePhoto(user);
 const bar=document.querySelector('#sapger-topbar .sapger-topbar-inner');
 if(bar){
  const brand=document.createElement('a');brand.className='admin-brand';brand.href='/';
  const logo=document.createElement('img');logo.src='/omp-assets/logo-prix-branco.png';logo.alt='';
  const copy=document.createElement('span');copy.className='admin-brand-copy';
  const a=document.createElement('strong');a.textContent='Portal Automação';
  const b=document.createElement('small');b.textContent='Toledo do Brasil · Prix';
  copy.append(a,b);brand.append(logo,copy);bar.prepend(brand);
 }

 const tbody=document.querySelector('#users');
 async function loadUsers(){
  const rows=(await getDocs(collection(db,'users'))).docs.map(d=>({uid:d.id,...d.data()})).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'pt-BR'));
  document.querySelector('#user-count').textContent=String(rows.length);
  tbody.replaceChildren();
  if(!rows.length){const tr=el('tr'),td=el('td','empty-row','Nenhum usuário cadastrado.');td.colSpan=5;tr.append(td);tbody.append(tr);return;}
  for(const p of rows){
   const tr=el('tr');
   const nm=el('td'), cell=el('span','user-cell');
   const avatar=el('button','user-avatar');avatar.type='button';avatar.append(el('span','user-avatar-initials',String(p.name||'?').slice(0,2).toUpperCase()));
   setUserPhoto(avatar,p);
   const meta=el('span','user-meta');meta.append(el('strong','',p.name||'(sem nome)'));if(p.uid===user.uid)meta.append(el('small','','Você'));cell.append(avatar,meta);nm.append(cell);
   const identity=el('td');const uid=el('code','uid',p.uid);uid.title=p.uid;identity.append(uid);
   const level=el('td');const role=p.admin===true;level.append(badge(role?'Administrador':'Usuário',role?'admin':'user'));
   const st=el('td');const isActive=p.active===true;st.append(badge(isActive?'Ativo':'Inativo',isActive?'on':'off'));
   const actions=el('td','actions');
   const roleButton=el('button','',role?'Rebaixar':'Promover');roleButton.type='button';roleButton.disabled=p.uid===user.uid;
   roleButton.title=roleButton.disabled?'Não é possível alterar seu próprio perfil de administrador':'Alternar administrador / usuário';
   roleButton.addEventListener('click',async()=>{
    const next=!role;
    if(!confirm((next?'Promover ':'Rebaixar ')+(p.name||'usuário')+'?'))return;
    try{roleButton.disabled=true;await updateDoc(doc(db,'users',p.uid),{admin:next});status('Perfil atualizado.');await loadUsers();}
    catch(err){status('Erro ao atualizar perfil: '+err.message);roleButton.disabled=false;}
   });
   const statusButton=el('button','',isActive?'Desativar':'Ativar');statusButton.type='button';statusButton.disabled=p.uid===user.uid;
   statusButton.title=statusButton.disabled?'Não é possível desativar sua própria conta':'';
   statusButton.addEventListener('click',async()=>{
    if(!confirm((isActive?'Desativar ':'Ativar ')+(p.name||'usuário')+'?'))return;
    try{statusButton.disabled=true;await updateDoc(doc(db,'users',p.uid),{active:!isActive});status('Status atualizado.');await loadUsers();}
    catch(err){status('Erro ao atualizar status: '+err.message);statusButton.disabled=false;}
   });
   const photoButton=el('button','','Alterar foto');photoButton.type='button';
   photoButton.addEventListener('click',()=>avatar.click());
   actions.append(photoButton,roleButton,statusButton);
   tr.append(nm,identity,level,st,actions);tbody.append(tr);
  }
 }
 document.querySelector('#create').addEventListener('submit',async event=>{
  event.preventDefault();const form=event.currentTarget;
  const button=form.querySelector('[type=submit]');
  if(button.disabled)return;
  const message=document.querySelector('#create-status');
  const name=form.querySelector('#name').value.trim().toLowerCase();
  const password=form.querySelector('#password').value;
  const active=form.querySelector('#active').value==='true';
  const admin=form.querySelector('#role').value==='admin';
  const fields=Array.from(form.elements);fields.forEach(field=>field.disabled=true);
  message.textContent='Criando usuário…';
  let created=false;
  try{
   await createPortalUser({name,password,active,admin});
   created=true;form.reset();
   message.textContent='Usuário '+name+' criado com sucesso. '+(active?'Já pode entrar com usuário e senha.':'O acesso está inativo até você ativá-lo.');
   await loadUsers();
  }catch(err){message.textContent=created?'Usuário criado. Atualize a página para recarregar a lista.':'Não foi possível concluir: '+err.message;}
  finally{fields.forEach(field=>field.disabled=false);}
 });
 document.querySelector('#importData').addEventListener('click',async()=>{
  const statusImport=document.querySelector('#importStatus'), input=document.querySelector('#importFile');
  if(!input.files.length){statusImport.textContent='Selecione o JSON exportado localmente.';return;}
  try{
   const raw=JSON.parse(await input.files[0].text());
   if(raw.schema!=='toledo.portal.firestore-migracao'||raw.version!==1||!raw.collections)throw new Error('Formato de migração inválido.');
   const allowed=['unidades','produtos','campos_overrides','perguntas','perguntas_ocultas'];
   const entries=allowed.flatMap(c=>(raw.collections[c]||[]).map(x=>({collection:c,data:x})));
   if(entries.length>10000)throw new Error('Quantidade de registros inesperada.');
   if(!confirm('Importar '+entries.length+' registros? Registros com o mesmo identificador serão substituídos.'))return;
   statusImport.textContent='Importando '+entries.length+' registros...';
   for(let index=0;index<entries.length;index+=400){
    const batch=writeBatch(db);
    for(const row of entries.slice(index,index+400)){
     const data={...row.data};const id=String(data.id);delete data.id;
     if(row.collection==='unidades'||row.collection==='perguntas')data.id=Number(id);
     batch.set(doc(db,row.collection,id),data);
    }await batch.commit();
   }
   statusImport.textContent=entries.length+' registros enviados ao Firestore com sucesso.';
  }catch(err){statusImport.textContent='Erro na importação: '+err.message;}
 });
 document.addEventListener('portal-photo-saved',ev=>{
  // Update selected profile photo immediately without clearing other entries.
  const row=Array.from(tbody.querySelectorAll('[data-avatar-uid]')).find(b=>b.dataset.avatarUid===ev.detail.uid);
  if(row)setUserPhoto(row,{uid:ev.detail.uid,name:row.dataset.avatarName,photo:ev.detail.photo});
 });
 await loadUsers();unlock();
}
try{const user=await session();if(user){if(user.admin!==true){location.replace('/');}else await start(user);}}catch(err){renderFailure(err);}
