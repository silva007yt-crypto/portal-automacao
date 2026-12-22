import {session,unlock,renderFailure,installExit} from './firebase-core.js';
import {installApiAdapter} from './firebase-api.js?v=sap-admin-20261104';
import {loadClassic} from './site-shell.js';
import {installProfilePhoto} from './profile-photo.js';
try {
 const user=await session();
 if(user && user.admin!==true){
  location.replace('/?aviso=sap-manutencao#aplicacoes');
 }else if(user){
  installExit();installApiAdapter(user);
  const r=await fetch('/api/produtos');if(!r.ok)throw new Error('Não foi possível acessar produtos: '+r.status);
  // Antes do bridge síncrono: os cadastros compartilhados entram no cache local.
  localStorage.setItem('toledo.sap.produtos-personalizados.v1',JSON.stringify(await r.json()));
  window.__SAPGER_CONFIG__={user:{id:user.uid,username:user.username,role:user.role},csrf:'firebase-auth',apiBase:'/api',avatarUrl:user.photo||''};
  await loadClassic('/static/app-bridge.js');
  installProfilePhoto(user);
  await loadClassic('/sap-app.js');
  unlock();
 }
}catch(error){document.body.replaceChildren();renderFailure(error);}
