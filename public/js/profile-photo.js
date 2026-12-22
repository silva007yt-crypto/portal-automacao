// Foto de perfil em Firestore. A imagem é compactada no navegador e somente
// o próprio usuário ou um administrador pode atualizar a foto; sem Firebase Storage/Blaze.
import {db,doc,updateDoc} from './firebase-core.js';

const MIN_SIDE=64;
const MAX_IMAGE_FILE=8*1024*1024;
const MAX_DATA_URL=120000; // Firestore rule allows up to 135000 chars.
const imageData=(value)=>typeof value==='string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value) && value.length<=135000 ? value : '';
const initials=(name)=>String(name||'U').trim().slice(0,2).toUpperCase();
let activeUser=null;
let modal=null;
let selected=null;
let saving=false;
const canEdit=(record)=>!!activeUser && !!record?.uid && (activeUser.admin===true || record.uid===activeUser.uid);

function paintAvatar(button,record){
  if(!button)return;
  button.dataset.avatarUid=record.uid;
  button.dataset.avatarName=record.name||record.username||'Usuário';
  button.dataset.avatarView=imageData(record.photo);
  button.setAttribute('aria-label','Foto de '+String(record.name||record.username||'usuário'));
  button.title=record.uid===activeUser?.uid?'Minha foto — clique para visualizar ou alterar':(activeUser?.admin===true?'Visualizar ou alterar foto':'Ampliar foto');
  const photo=imageData(record.photo);
  button.querySelector('img')?.remove();
  if(photo){
    const img=document.createElement('img');
    img.src=photo;img.alt='Foto de '+String(record.name||record.username||'usuário');
    img.loading='lazy';img.decoding='async';
    button.appendChild(img);
  }
  const ini=button.querySelector('.sapger-avatar-initials, .user-avatar-initials');
  if(ini)ini.textContent=initials(record.name||record.username);
}

export function setUserPhoto(button,record){
  paintAvatar(button,record);
}

function makeModal(){
  if(modal)return modal;
  modal=document.createElement('dialog');
  modal.id='profile-photo-dialog';modal.className='photo-profile-dialog';
  modal.innerHTML=`<div class="photo-profile-head">
   <div><span class="photo-profile-label">Perfil</span><h2 id="photo-profile-title">Foto do usuário</h2></div>
   <button type="button" class="photo-close" aria-label="Fechar">×</button>
  </div>
  <div class="photo-profile-body">
   <div class="photo-display"><img alt="Foto ampliada" hidden><span class="photo-fallback">US</span></div>
   <p class="photo-hint">A foto aparece centralizada no portal e no gerenciamento de acessos.</p>
   <div class="photo-actions" hidden>
    <label class="photo-upload-label" for="profile-photo-file">Escolher foto</label>
    <input id="profile-photo-file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
    <button type="button" id="profile-photo-remove" class="photo-secondary">Remover foto</button>
   </div>
   <p id="profile-photo-status" role="status" aria-live="polite"></p>
  </div>`;
  document.body.appendChild(modal);
  modal.querySelector('.photo-close').addEventListener('click',()=>{if(!saving)modal.close();});
  modal.addEventListener('cancel',ev=>{if(saving)ev.preventDefault();});
  modal.addEventListener('click',ev=>{if(ev.target===modal&&!saving)modal.close();});
  modal.querySelector('#profile-photo-file').addEventListener('change',async ev=>{
    const file=ev.target.files?.[0];ev.target.value='';
    if(!file||saving||!canEdit(selected))return;
    const target={...selected};
    try{
      setBusy(true,'Preparando foto…');
      const photo=await compressImage(file);
      await savePhoto(target,photo);
      setBusy(false,'Foto atualizada com sucesso.');
    }catch(err){setBusy(false,'Não foi possível salvar a foto: '+(err?.message||err));}
  });
  modal.querySelector('#profile-photo-remove').addEventListener('click',async()=>{
    if(saving||!canEdit(selected))return;
    const target={...selected};
    try{
      setBusy(true,'Removendo foto…');
      await savePhoto(target,'');
      setBusy(false,'Foto removida.');
    }catch(err){setBusy(false,'Não foi possível remover a foto: '+(err?.message||err));}
  });
  return modal;
}
async function savePhoto(target,photo){
  if(!canEdit(target))throw new Error('Você não tem permissão para editar esta foto.');
  await updateDoc(doc(db,'users',target.uid),{photo});
  if(target.uid===activeUser.uid)activeUser.photo=photo;
  const updated={...target,photo};
  for(const button of document.querySelectorAll('[data-avatar-uid]')){
    if(button.dataset.avatarUid===target.uid)paintAvatar(button,updated);
  }
  if(selected?.uid===target.uid){selected=updated;refreshDialog();}
  document.dispatchEvent(new CustomEvent('portal-photo-saved',{detail:updated}));
}
function setBusy(busy,message){
  saving=busy;
  const box=makeModal();
  box.querySelector('.photo-close').disabled=busy;
  box.querySelector('#profile-photo-file').disabled=busy;
  box.querySelector('#profile-photo-remove').disabled=busy;
  box.querySelector('.photo-upload-label').classList.toggle('disabled',busy);
  box.querySelector('#profile-photo-status').textContent=message||'';
}
function refreshDialog(){
  const d=makeModal();const img=d.querySelector('.photo-display img');
  const photo=imageData(selected?.photo);
  img.hidden=!photo;if(photo)img.src=photo;else img.removeAttribute('src');
  d.querySelector('.photo-fallback').hidden=!!photo;
  d.querySelector('.photo-fallback').textContent=initials(selected?.name||selected?.username);
  d.querySelector('#photo-profile-title').textContent=selected?.uid===activeUser?.uid?'Minha foto de perfil':'Foto de '+(selected?.name||selected?.username||'usuário');
  d.querySelector('.photo-actions').hidden=!canEdit(selected);
  d.querySelector('.photo-hint').hidden=!canEdit(selected);
  d.querySelector('#profile-photo-status').textContent='';
}
function openProfile(record){if(saving)return;selected={...record};refreshDialog();const d=makeModal();if(!d.open)d.showModal();}
export function openMyPhoto(){if(activeUser)openProfile(activeUser);}
export function installProfilePhoto(user){
  activeUser=user;
  // The SAP classic script may create the chip after this module loads.
  const decorate=()=>{
    for(const button of document.querySelectorAll('#sapger-topbar .sapger-avatar')){
      paintAvatar(button,activeUser);
    }
  };
  decorate();
  if(document.documentElement.dataset.profilePhotoInstalled==='true')return;
  document.documentElement.dataset.profilePhotoInstalled='true';
  document.addEventListener('click',(event)=>{
    const button=event.target.closest('[data-avatar-uid], #sapger-topbar .sapger-avatar');
    if(button){
      const uid=button.dataset.avatarUid||activeUser.uid;
      const name=button.dataset.avatarName|| (uid===activeUser.uid?activeUser.username:'Usuário');
      const photo=uid===activeUser.uid?activeUser.photo:button.dataset.avatarView;
      event.preventDefault();openProfile({uid,name,photo});
      return;
    }
    if(event.target.closest('[data-edit-my-photo]')){event.preventDefault();openMyPhoto();}
  });
  document.addEventListener('portal-photo-saved',decorate);
}

async function compressImage(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Escolha uma foto JPG, PNG ou WebP.');
  if(file.size>MAX_IMAGE_FILE)throw new Error('A foto deve ter até 8 MB.');
  const url=URL.createObjectURL(file);
  let img;
  try{
    img=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=()=>reject(new Error('Imagem inválida.'));el.src=url;});
    if(img.naturalWidth<MIN_SIDE||img.naturalHeight<MIN_SIDE)throw new Error('A foto deve ter pelo menos 64 × 64 pixels.');
    if(img.naturalWidth>16000||img.naturalHeight>16000)throw new Error('A resolução da foto é grande demais.');
    for(const side of [480,384,320,256,192,160]){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw new Error('O navegador não permite preparar a foto.');
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      const scale=Math.max(side/img.naturalWidth,side/img.naturalHeight);
      const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
      ctx.drawImage(img,(side-w)/2,(side-h)/2,w,h);
      for(const quality of [.78,.64,.5,.38]){
        const data=canvas.toDataURL('image/jpeg',quality);
        if(data.length<=MAX_DATA_URL)return data;
      }
    }
    throw new Error('Não foi possível reduzir o tamanho da foto.');
  } finally {URL.revokeObjectURL(url);}
}
