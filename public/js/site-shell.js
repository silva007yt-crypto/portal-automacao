export function addShell(user,{className=''}={}){
  if(document.querySelector('#sapger-topbar'))return;
  const bar=document.createElement('header');bar.id='sapger-topbar';bar.className='sapger-topbar '+className;
  const initial=(user.username||'U').slice(0,2).toUpperCase();
  bar.innerHTML='<div class="sapger-topbar-inner"><div class="sapger-topbar-actions">'+
   '<a class="sapger-btn sapger-btn-ghost" href="/?retorno=aplicacoes#aplicacoes">← Aplicações</a>'+
   '<div class="sapger-userchip"><button type="button" class="sapger-avatar" data-avatar-uid="" title="Minha foto — clique para alterar"><span class="sapger-avatar-initials"></span></button><span class="sapger-userchip-info">'+
   '<span class="sapger-userchip-name"></span><span class="sapger-userchip-role"></span></span></div>'+
   '<a class="sapger-btn sapger-btn-ghost" href="/logout">Sair</a></div></div>';
  bar.querySelector('.sapger-avatar-initials').textContent=initial;
  bar.querySelector('.sapger-avatar').dataset.avatarUid=user.uid;
  bar.querySelector('.sapger-userchip-name').textContent=user.username;
  bar.querySelector('.sapger-userchip-role').textContent=user.role;
  document.body.insertBefore(bar,document.body.firstChild);
}
export function loadClassic(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error('Não foi possível carregar '+src));document.body.appendChild(script);});}
