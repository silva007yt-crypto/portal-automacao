// Firebase modular Web SDK: sem Cloud Run, sem servidor Python e sem chaves privadas.
import { firebaseConfig } from '/firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import { getFirestore, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, collection, writeBatch } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
const app = configured ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;

async function currentUser() {
  if (!auth) return null;
  return new Promise((resolve, reject) => {
    let unsubscribe = null;
    unsubscribe = onAuthStateChanged(auth, u => {
      if (unsubscribe) unsubscribe();
      resolve(u);
    }, reject);
  });
}
async function session({redirect=true}={}) {
  if (!configured) {
    if (redirect) location.replace('/login?erro=config');
    return null;
  }
  const user = await currentUser();
  if (!user) {
    if (redirect) location.replace('/login');
    return null;
  }
  const userDoc = await getDoc(doc(db,'users',user.uid));
  const profile = userDoc.exists() ? userDoc.data() : null;
  if (!profile || profile.active !== true) {
    if (redirect) location.replace('/login?erro=permissao');
    return null;
  }
  return {uid:user.uid, email:user.email, username:profile.name || user.email?.split('@')[0] || 'Usuário', role:profile.admin===true?'admin':'user', admin:profile.admin===true, ...profile};
}
function unlock() { document.documentElement.classList.remove('fb-locked'); document.documentElement.classList.add('firebase-authorized'); }
function renderFailure(err) {
  const el=document.createElement('div');el.setAttribute('role','alert');
  el.style.cssText='position:fixed;z-index:2147483647;top:10%;left:10%;right:10%;padding:24px;border-radius:12px;background:white;color:#8e2525;font:16px/1.6 Arial;box-shadow:0 15px 60px #0005;';
  el.textContent='Falha de conexão com Firebase: '+(err?.message || err)+'. Confirme as configurações do projeto, as regras e o acesso à internet.';
  document.documentElement.classList.remove('fb-locked');document.body.appendChild(el);
}
function installExit() {
  document.addEventListener('click', async event => {
    const a=event.target.closest('a[href="/logout"]'); if (!a) return;
    event.preventDefault();try {await signOut(auth);} finally {location.assign('/login');}
  });
}
export { app, auth, db, configured, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, collection, writeBatch, session, currentUser, unlock, installExit, renderFailure, signInWithEmailAndPassword, signOut, sendPasswordResetEmail };
