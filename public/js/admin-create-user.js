import {firebaseConfig} from '/firebase-config.js';
import {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import {initializeAuth,inMemoryPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {runTransaction} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {db,session,doc} from './firebase-core.js';

let creating=false;
const messages={
  'auth/weak-password':'A senha deve ter pelo menos 6 caracteres.',
  'auth/password-does-not-meet-requirements':'A senha não atende aos requisitos de segurança do Firebase.',
  'auth/invalid-credential':'Esse usuário já possui uma conta. Confira a senha para concluir um cadastro ainda sem perfil.',
  'auth/wrong-password':'Esse usuário já possui uma conta. Confira a senha para concluir um cadastro ainda sem perfil.',
  'auth/user-disabled':'Essa conta está desativada no Firebase Authentication.',
  'auth/admin-restricted-operation':'O cadastro de contas pelo portal está bloqueado na configuração do Firebase.',
  'auth/network-request-failed':'Não foi possível conectar. Confira sua conexão e tente novamente.',
  'auth/too-many-requests':'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
  'permission-denied':'Sua conta não tem permissão para cadastrar usuários.'
};

export async function createPortalUser({name,password,active,admin}){
  if(creating)throw new Error('Aguarde o cadastro em andamento.');
  name=String(name||'').trim().toLowerCase();
  if(!/^[a-z0-9._-]{1,64}$/.test(name))throw new Error('Use até 64 letras sem acentos, números, ponto, hífen ou sublinhado no usuário.');
  if(typeof password!=='string'||password.length<6)throw new Error('A senha deve ter pelo menos 6 caracteres.');
  if(typeof active!=='boolean'||typeof admin!=='boolean')throw new Error('Perfil ou status inválido.');
  creating=true;
  let secondaryApp,secondaryAuth,accountReady=false;
  try{
    const actor=await session({redirect:false});
    if(actor?.admin!==true)throw new Error('Somente administradores podem cadastrar usuários.');
    // Separate in-memory session: never replaces or persists over the administrator's login.
    secondaryApp=initializeApp(firebaseConfig,'portal-user-registration');
    secondaryAuth=initializeAuth(secondaryApp,{persistence:inMemoryPersistence});
    const email=name+'@'+firebaseConfig.projectId+'.web.app';
    let credential;
    try{
      credential=await createUserWithEmailAndPassword(secondaryAuth,email,password);
    }catch(error){
      if(error.code!=='auth/email-already-in-use')throw error;
      // Recover an interrupted registration only with its password and no existing profile.
      credential=await signInWithEmailAndPassword(secondaryAuth,email,password);
    }
    const ref=doc(db,'users',credential.user.uid);
    accountReady=true;
    // Write with the MAIN administrator session; Firestore rejects ordinary accounts.
    await runTransaction(db,async transaction=>{
      if((await transaction.get(ref)).exists()){
        const error=new Error('Esse usuário já está cadastrado. Use as ações na lista para alterar seu perfil.');
        error.code='portal/profile-exists';throw error;
      }
      transaction.set(ref,{name,active,admin});
    });
    return {uid:credential.user.uid,name,active,admin};
  }catch(error){
    const message=messages[error.code]||error.message||'Não foi possível cadastrar o usuário.';
    throw new Error(accountReady&&error.code!=='portal/profile-exists'?'A conta de acesso existe, mas o perfil não foi salvo. Tente novamente com o mesmo usuário e senha. '+message:message);
  }finally{
    try{if(secondaryAuth)await signOut(secondaryAuth);}catch{}
    try{if(secondaryApp)await deleteApp(secondaryApp);}catch{}
    creating=false;
  }
}
