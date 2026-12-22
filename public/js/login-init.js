import {auth,configured,currentUser,session,signInWithEmailAndPassword} from './firebase-core.js';
import {firebaseConfig} from '/firebase-config.js';
const form=document.querySelector('#loginForm'), input=document.querySelector('#username'),pass=document.querySelector('#password');
const show=(s)=>{const e=document.querySelector('#loginError');e.hidden=false;e.textContent=s;};
const params=new URLSearchParams(location.search);
if(!configured){show('Configure o arquivo public/firebase-config.js com os dados do projeto Firebase antes de publicar.');form.querySelector('[type="submit"]').disabled=true;}
else if(params.get('erro')==='permissao')show('Sua conta não tem um perfil ativo. Solicite ao administrador o cadastro no Firestore.');
else if(params.get('erro')==='config')show('A configuração Firebase ainda não foi preenchida.');
if(configured){try{const u=await currentUser();if(u&&await session({redirect:false})) location.replace('/');}catch(e){show('Falha ao conectar ao Firebase: '+e.message);}}
document.querySelector('#passwordToggle')?.addEventListener('click',()=>{pass.type=pass.type==='password'?'text':'password';});
// O Firebase Auth utiliza identificadores tecnicos em formato de e-mail.
// Os funcionarios digitam somente o usuario; nao precisam ter caixa de e-mail.
const usuarioEmail = (nome) => {
 const usuario=nome.trim().toLowerCase();
 if (!/^[a-z0-9._-]{1,64}$/.test(usuario)) {
   throw new Error('Use somente letras, numeros, ponto, hifen ou sublinhado no nome de usuario.');
 }
 const projectId=String(firebaseConfig.projectId || '').trim().toLowerCase();
 if (!/^[a-z0-9-]+$/.test(projectId)) throw new Error('Projeto Firebase nao configurado.');
 return `${usuario}@${projectId}.web.app`;
};
document.querySelector('#forgotPassword')?.addEventListener('click',(e)=>{
 e.preventDefault();
 const dialog=document.querySelector('#passwordHelpDialog');
 if(dialog && typeof dialog.showModal==='function') dialog.showModal();
 else show('Procure o administrador para redefinir sua senha.');
});
form?.addEventListener('submit',async(e)=>{
 e.preventDefault();const button=form.querySelector('[type="submit"]');button.disabled=true;
 try{await signInWithEmailAndPassword(auth,usuarioEmail(input.value),pass.value);const user=await session({redirect:false});if(!user)throw new Error('Sem perfil ativo no Firestore (users/UID).');location.assign('/');}
 catch(ex){show('Não foi possível entrar: '+ex.message);} finally{button.disabled=false;}
});
