import {installApplicationHelp} from './application-help.js?v=20261207-manual';
import {session,unlock,installExit,renderFailure} from './firebase-core.js';
import {addShell} from './site-shell.js';
import {installProfilePhoto} from './profile-photo.js';
try {
  const user=await session();
  if(user){addShell(user,{className:location.pathname.startsWith('/tsr')?'sapger-topbar--tsr':''});installExit();installProfilePhoto(user);installApplicationHelp();unlock();}
}catch(error){renderFailure(error);}
