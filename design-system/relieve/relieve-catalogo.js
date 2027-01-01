 
 
import {instalarVistasPrevias} from './relieve-dom.js';
const raiz=document.documentElement;
document.fonts.ready.then(()=>{instalarVistasPrevias(document);});
