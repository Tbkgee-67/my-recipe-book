(()=> {
 'use strict';
 const dialog=document.getElementById('recipeBookInstallInvite');
 const installButton=document.getElementById('recipeBookInstallAction');
 const laterButton=document.getElementById('recipeBookInstallLater');
 const instructions=document.getElementById('recipeBookInstallInstructions');
 const toolsButton=document.getElementById('installAppFromToolsBtn');
 if(!dialog||!installButton||!laterButton||!instructions)return;
 const DISMISSED_KEY='myRecipeBook_installInviteDismissed_v3';
 let deferredPrompt=null,inviteShown=false;
 const isInstalled=()=>{
  try{return window.matchMedia('(display-mode: standalone)').matches||
   window.matchMedia('(display-mode: minimal-ui)').matches||
   window.navigator.standalone===true||
   document.referrer.startsWith('android-app://');}
  catch(error){return false;}
 };
 const deviceInstructions=()=>{
  const ua=navigator.userAgent||'';
  if(/Android/i.test(ua))return '<strong>Install on Android</strong><br>In Chrome, open the menu (⋮) and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>, then follow the prompts.';
  if(/iPhone|iPad|iPod/i.test(ua))return '<strong>Install on iPhone or iPad</strong><br>Open this website in Safari, tap Share, choose <strong>Add to Home Screen</strong>, then tap Add.';
  return '<strong>Install on your computer</strong><br>In Chrome or Edge, open the browser menu and choose <strong>Install My Recipe Book</strong> when available.';
 };
 const openDialog=()=>{
  if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}
 };
 const showInvite=()=>{
  if(inviteShown||isInstalled())return;
  try{
   const dismissedAt=Number(localStorage.getItem(DISMISSED_KEY)||0);
   if(dismissedAt&&Date.now()-dismissedAt<7*24*60*60*1000)return;
   if(dismissedAt)localStorage.removeItem(DISMISSED_KEY);
  }catch(error){}
  inviteShown=true;openDialog();
 };
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();deferredPrompt=event;
  installButton.textContent='⬇ Install My Recipe Book';
 });
 window.addEventListener('appinstalled',()=>{
  deferredPrompt=null;
  try{localStorage.setItem(DISMISSED_KEY,'installed');}catch(error){}
  if(dialog.open&&typeof dialog.close==='function')dialog.close();
 });
 installButton.addEventListener('click',async()=>{
  if(isInstalled()){
   instructions.innerHTML='<strong>My Recipe Book is already installed on this device.</strong><br>You can open it from your home screen.';
   instructions.hidden=false;return;
  }
  if(deferredPrompt){
   const promptEvent=deferredPrompt;deferredPrompt=null;
   try{
    await promptEvent.prompt();
    const choice=await promptEvent.userChoice;
    if(choice&&choice.outcome==='accepted'){
     try{localStorage.setItem(DISMISSED_KEY,'installed');}catch(error){}
     if(dialog.open&&typeof dialog.close==='function')dialog.close();return;
    }
   }catch(error){}
  }
  instructions.innerHTML=deviceInstructions();instructions.hidden=false;
  installButton.textContent='See installation instructions';
 });
 const dismiss=()=>{
  try{localStorage.setItem(DISMISSED_KEY,String(Date.now()));}catch(error){}
  if(dialog.open&&typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');
 };
 laterButton.addEventListener('click',dismiss);
 dialog.addEventListener('click',event=>{if(event.target===dialog)dismiss();});
 dialog.addEventListener('cancel',dismiss);
 if(toolsButton){
  toolsButton.hidden=false;
  toolsButton.addEventListener('click',()=>{
   if(isInstalled()){
    instructions.innerHTML='<strong>My Recipe Book is already installed on this device.</strong><br>You can open it from your home screen.';
    instructions.hidden=false;
   }else if(!deferredPrompt){
    instructions.innerHTML=deviceInstructions();instructions.hidden=false;
    installButton.textContent='See installation instructions';
   }
   openDialog();
  });
 }
 if(!isInstalled()){
  window.setTimeout(()=>{
   const welcome=document.getElementById('welcomeGuideDlg');
   if(welcome&&welcome.open)welcome.addEventListener('close',()=>window.setTimeout(showInvite,500),{once:true});
   else showInvite();
  },2200);
 }
})();