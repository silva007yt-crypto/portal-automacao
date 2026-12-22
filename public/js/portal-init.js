import {session,unlock,installExit,renderFailure} from './firebase-core.js';
import {installApiAdapter} from './firebase-api.js?v=sap-admin-20261104';
import {loadClassic} from './site-shell.js';
import {installProfilePhoto} from './profile-photo.js';
try{
 const user=await session();if(user){
  // Manutenção SAP: apenas administradores veem o serviço e seus atalhos.
  document.querySelectorAll('.application-card[data-app-id="sap"]').forEach(card=>{
    if(user.admin===true) card.hidden=false;
    else card.remove();
  });
  const cards=document.querySelectorAll('.application-card[data-app-id]');
  document.querySelector('.app-count').textContent=`${cards.length} aplicações`;
  cards.forEach((card,index)=>card.querySelector('.app-number').textContent=String(index+1).padStart(2,'0'));
  installApiAdapter(user);installExit();
  document.querySelectorAll('.sapger-userchip-name').forEach(e=>e.textContent=user.username);
  document.querySelectorAll('.hero-greeting').forEach(e=>e.textContent=`Olá, ${user.username}.`);
  document.querySelectorAll('.sapger-userchip').forEach(e=>e.title=user.username);
  document.querySelectorAll('.sapger-userchip-role').forEach(e=>e.textContent=user.role);
  document.querySelectorAll('.sapger-avatar-initials').forEach(e=>e.textContent=user.username.slice(0,2).toUpperCase());
  installProfilePhoto(user);
  if(user.admin){document.querySelector('.admin-zone')?.style.setProperty('display','block');}
  const r=await fetch('/api/auth/preferences/shortcuts');
  if(r.ok){window.__PORTAL_SHORTCUTS__=(await r.json()).shortcuts;}
  await loadClassic('/js/portal-inline.js?v=sap-admin-20261104');unlock();
 }
}catch(error){renderFailure(error);}
