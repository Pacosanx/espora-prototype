import {installConnectionScrolling} from './espora/connection-scroll.js';
installConnectionScrolling(document);
const pairs=[['viewer-project','viewer-project-menu'],['viewer-report','viewer-report-menu']];
function closeMenus(){for(const [button,menu] of pairs){document.getElementById(menu).hidden=true;document.getElementById(button).setAttribute('aria-expanded','false');}}
for(const [buttonId,menuId] of pairs){const button=document.getElementById(buttonId),menu=document.getElementById(menuId);button.addEventListener('click',()=>{const opening=menu.hidden;closeMenus();menu.hidden=!opening;button.setAttribute('aria-expanded',String(opening));});}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.viewer-shell-menu,#viewer-project,#viewer-report'))closeMenus();});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const open=pairs.find(([,id])=>!document.getElementById(id).hidden);if(open){closeMenus();document.getElementById(open[0]).focus();}});
