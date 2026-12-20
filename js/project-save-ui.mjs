import { parseProject, serializeProject, createEmptyProject } from './core.mjs';

export function namedProject(project, name, { copy = false, newId = () => createEmptyProject().id } = {}) {
  const title = String(name ?? '').trim();
  if (!title || title.length > 100) throw new Error('save-name-invalid');
  const next = parseProject(serializeProject(project));
  if (copy) next.id = newId();
  next.metadata = { ...next.metadata, name:title, updatedAt:new Date().toISOString() };
  return next;
}
export function nativeProjectFilename(name) {
  let base = String(name).trim().replace(/\.adigun\.json$/i,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').replace(/[. ]+$/g,'') || 'Adigun-project';
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(base)) base='Adigun-'+base;
  return base+'.adigun.json';
}

export function createProjectSaveUi({ document, getProject, captureContext, canCloud, ownerLabel, saveDevice, saveCloud, download, onCommitted, translate, getLocale, canPickFile = () => typeof globalThis.window?.showSaveFilePicker==='function' && globalThis.window.isSecureContext }) {
  const node=id=>document.querySelector('#'+id);
  const dialog=node('project-save-dialog'),form=node('project-save-form'),name=node('project-save-name'),destination=node('project-save-destination'),copy=node('project-save-copy'),submit=node('project-save-confirm'),message=node('project-save-message'),help=node('project-save-help'),owner=node('project-save-owner');
  const cloudOption=destination.querySelector('[value="cloud"]'),fileOption=destination.querySelector('[value="download"]');
  let context=null,busy=false,revision=0,opener=null;
  const t=key=>translate(getLocale(),key);
  function details(){help.textContent=t(destination.value==='device'?'saveDeviceHelp':destination.value==='cloud'?'saveCloudHelp':destination.value==='download'?(canPickFile()?'saveNativePickerHelp':'saveDownloadHelp'):'saveChooseHelp')+(!canCloud()?' '+t('saveGuestReloadWarning'):'')}
  function close(){revision++;context=null;busy=false;submit.disabled=false;if(dialog.open)dialog.close();}
  dialog.addEventListener('close',()=>{revision++;context=null;busy=false;submit.disabled=false;opener?.focus?.()});
  node('project-save-cancel').addEventListener('click',close);
  destination.addEventListener('change',()=>{message.textContent='';details()});
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;
    if(!context?.isCurrent()){message.textContent=t('saveContextChanged');return;}
    if(!['device','cloud','download'].includes(destination.value)){message.textContent=t('saveChooseHelp');destination.focus();return;}
    if(destination.value==='cloud'&&!canCloud()){message.textContent=t('cloudSignInRequired');return;}
    let candidate;try{candidate=namedProject(context.project,name.value,{copy:copy.checked});}catch{message.textContent=t('saveNameInvalid');name.focus();return;}
    const active=context,ticket=++revision,chosen=destination.value;
    busy=true;submit.disabled=true;message.textContent=t('saveInProgress');
    try{
      // Download is invoked directly in the user gesture, before awaiting another service.
      const acknowledgement=await (chosen==='device'?saveDevice(candidate,active):chosen==='cloud'?saveCloud(candidate,active):download(candidate,active));
      if(ticket!==revision||!active.isCurrent())return;
      if(!acknowledgement || typeof acknowledgement.durable!=='boolean')throw new Error('save-unconfirmed');
      onCommitted(candidate,{destination:chosen,durable:acknowledgement.durable});
      context=captureContext();name.value=candidate.metadata.name;copy.checked=false;
      message.textContent=t(chosen==='device'?(acknowledgement.recentUnavailable?'saveDeviceRecentUnavailable':'saveDeviceDone'):chosen==='cloud'?'saveCloudDone':acknowledgement.durable?'saveFileDone':'saveDownloadStarted');
    }catch(error){if(ticket===revision&&active.isCurrent())message.textContent=t(error?.name==='AbortError'?'saveCancelled':'saveFailed');}
    finally{if(ticket===revision){busy=false;submit.disabled=false;}}
  });
  return Object.freeze({
    open(preferred=''){
      if(busy)return;
      fileOption.textContent=t(canPickFile()?'saveOnDevicePicker':'saveDownloadFile');opener=document.activeElement;context=captureContext();name.value=context.project.metadata.name||'';copy.checked=false;message.textContent='';owner.textContent=ownerLabel();cloudOption.disabled=!canCloud();destination.value=['device','cloud','download'].includes(preferred)?preferred:'';
      if(destination.value==='cloud'&&!canCloud())destination.value='';details();if(!dialog.open)dialog.showModal();name.focus();name.select?.();
    },
    renderAccount(){if(context&&!context.isCurrent())close();},
    close
  });
}

export async function downloadNativeProject(project, {window,document,isCurrent=()=>true}) {
  const filename=nativeProjectFilename(project.metadata.name),text=serializeProject(project);
  if(typeof window.showSaveFilePicker==='function'&&window.isSecureContext){
    if(window.navigator.userActivation?.isActive===false)throw new Error('save-user-gesture-required');
    const handle=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'Adigun native project',accept:{'application/json':['.json']}}]});
    if(!isCurrent())throw new Error('save-context-changed');
    const stream=await handle.createWritable();
    try{if(!isCurrent())throw new Error('save-context-changed');await stream.write(text);if(!isCurrent())throw new Error('save-context-changed');await stream.close();}
    catch(error){await stream.abort?.().catch(()=>{});throw error;}
    return {durable:true};
  }
  if(!isCurrent())throw new Error('save-context-changed');
  const url=window.URL.createObjectURL(new Blob([text],{type:'application/json'}));
  try{const link=document.createElement('a');link.href=url;link.download=filename;link.click();}
  finally{window.setTimeout(()=>window.URL.revokeObjectURL(url),1500);}
  return {durable:false};
}
