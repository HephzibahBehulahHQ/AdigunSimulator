import { validateAvatar } from "./account-profile.mjs";
// Candidate remains off until the product-local migration and real ownership checks pass.
export const ACCOUNT_PROFILE_ENABLED = false;
export function createAccountProfileUi({document,account,store,translate,getLocale,enabled=ACCOUNT_PROFILE_ENABLED}) {
  const node=id=>document.querySelector('#'+id);
  const open=node('account-profile-open'),panel=node('account-profile-panel'),form=node('account-profile-form'),name=node('account-profile-name'),file=node('account-profile-image'),image=node('account-profile-preview'),status=node('account-profile-status'),save=node('account-profile-save'),back=node('account-profile-back'),setup=node('account-profile-setup'),session=node('account-session'),dialog=node('account-dialog');
  if(!open || !panel || !form)return null;
  let owner=null,generation=0,editing=false,busy=false,previewUrl=null;
  const t=key=>translate(getLocale(),key);
  const clear=()=>{if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}name.value='';file.value='';image.removeAttribute('src');image.hidden=true;status.textContent='';};
  function close(){editing=false;generation++;clear();panel.hidden=true;session.hidden=account.state.status!=='signed-in';}
  function current(ticket,id){return ticket===generation&&account.state.status==='signed-in'&&account.state.user?.id===id;}
  function render(profile){if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}name.value=profile.display_name||'';file.value='';if(profile.avatarBlob){previewUrl=URL.createObjectURL(profile.avatarBlob);image.src=previewUrl;image.hidden=false}else{image.removeAttribute('src');image.hidden=true}}
  function unavailable(error){return t(error.message==='profile-invalid-image'?'accountProfileImageInvalid':error.message==='profile-invalid-name'?'accountProfileNameInvalid':'accountProfileUnavailable')}
  open.disabled=!enabled;setup.hidden=enabled;
  open.addEventListener('click',async()=>{
    if(!enabled || busy || account.state.status!=='signed-in')return;
    const id=account.state.user?.id,ticket=++generation;editing=true;session.hidden=true;panel.hidden=false;clear();status.textContent=t('accountProfileLoading');save.disabled=true;busy=true;
    try{const profile=await store.load();if(current(ticket,id)){render(profile);status.textContent=profile.avatar_path&&!profile.avatarBlob?t('accountProfileUnavailable'):'';name.focus()}}
    catch(error){if(current(ticket,id))status.textContent=unavailable(error)}
    finally{if(current(ticket,id)){busy=false;save.disabled=false}}
  });
  file.addEventListener('change',async()=>{
    const selected=file.files?.[0];if(!enabled || busy || !selected)return;
    const id=account.state.user?.id,ticket=++generation;busy=true;save.disabled=true;
    try{await validateAvatar(selected);if(typeof createImageBitmap==='function'){const decoded=await createImageBitmap(selected);decoded.close();}if(!current(ticket,id))return;
      if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(selected);image.src=previewUrl;image.hidden=false;status.textContent='';
    }catch{if(current(ticket,id)){file.value='';status.textContent=t('accountProfileImageInvalid');}}
    finally{if(current(ticket,id)){busy=false;save.disabled=false;}}
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(!enabled || busy || account.state.status!=='signed-in')return;
    const id=account.state.user?.id,ticket=++generation;busy=true;save.disabled=true;status.textContent=t('accountProfileSaving');
    try{const saved=await store.save({displayName:name.value,avatarFile:file.files?.[0]??null});if(!current(ticket,id))return;name.value=saved.display_name;file.value='';status.textContent=t('accountProfileSaved');
      try{const profile=await store.load();if(current(ticket,id)){render(profile);if(profile.avatar_path&&!profile.avatarBlob)status.textContent=t('accountProfileSavedPreviewUnavailable')}}catch{if(current(ticket,id))status.textContent=t('accountProfileSavedPreviewUnavailable')}
    }catch(error){if(current(ticket,id))status.textContent=unavailable(error)}
    finally{if(current(ticket,id)){busy=false;save.disabled=false}}
  });
  back.addEventListener('click',()=>{busy=false;save.disabled=false;close();});
  dialog.addEventListener('close',()=>{busy=false;save.disabled=false;close();});
  return Object.freeze({renderState(state){const next=state.status==='signed-in'?state.user?.id??null:null;if(next!==owner){owner=next;busy=false;save.disabled=false;close();}else if(editing){session.hidden=true;panel.hidden=false;}},dispose(){close();}});
}
