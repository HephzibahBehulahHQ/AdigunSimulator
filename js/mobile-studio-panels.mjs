// Responsive view state only; native project/account operations stay in App.
export function bindMobileStudioPanels({document,window,setPanel}){
 const media=window.matchMedia('(max-width:900px)');
 const panels={left:document.querySelector('.library-panel'),right:document.querySelector('.inspector-panel')};
 let desktop={left:true,right:true},prior=false;
 function sync(){
  if(media.matches){if(!prior){desktop=Object.fromEntries(Object.entries(panels).map(([side,panel])=>[side,!panel.classList.contains('collapsed')]));setPanel('left',false);setPanel('right',false)}}
  else if(prior){setPanel('left',desktop.left);setPanel('right',desktop.right)}
  prior=media.matches;
 }
 const escape=event=>{if(event.key!=='Escape'||!media.matches||document.querySelector('dialog[open]'))return;for(const side of ['left','right'])if(!panels[side].classList.contains('collapsed'))setPanel(side,false)};
 media.addEventListener('change',sync);document.addEventListener('keydown',escape);sync();
 return ()=>{media.removeEventListener('change',sync);document.removeEventListener('keydown',escape)};
}
