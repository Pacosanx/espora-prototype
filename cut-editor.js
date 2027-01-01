import {CutGizmo} from './cut-gizmo.js';
import {Ribbons} from './demo-overlays.js';
import {PALETTE,COLOR_FAMILIES} from './palette.js';
import {setEye} from './inspector.js';
import {bindNamedMarker} from '/espora-prototype/design-system/components/named-marker.js';

export class CutEditor{
 constructor({scene,camera,orbit,canvas,stage,cutaway,pause,setEnabled,changed,beforeEdit,marker,markerLabel='Corte · Seta'}){
  Object.assign(this,{cutaway,pause,setEnabled,changed});this.width=1;this.color='white';this.lastRevision=-1;
  const $=id=>document.getElementById(id);this.$=$;
  this.contour=new Ribbons(PALETTE.white,true);this.contour.renderOrder=4;this.contour.visible=false;scene.add(this.contour);
  this.gizmo=new CutGizmo({scene,camera,orbit,canvas,stage,cutaway,pause,change:pose=>this.change(pose),finishEdit:()=>this.edit(false)});
  $('cut-edit').onclick=()=>{pause();if(!this.gizmo.editing){beforeEdit();setEnabled(true);}this.edit(!this.gizmo.editing);};
  $('cut-orientation').onchange=e=>this.change({orientation:e.target.value});
  for(const [id,key] of [['cut-position','position'],['cut-position-range','position'],['cut-rotation','rotation'],['cut-inclination','inclination']])$(id).oninput=e=>{if(e.target.value===''||!e.target.checkValidity())return;this.change({[key]:Number(e.target.value)});};
  $('cut-side').onchange=e=>this.change({side:e.target.value});
  $('cut-guide').onclick=()=>{cutaway.guideVisible=!cutaway.guideVisible;setEye('cut-guide',cutaway.guideVisible);};
  $('cut-contour').onclick=()=>{cutaway.contourVisible=!cutaway.contourVisible;setEye('cut-contour',cutaway.contourVisible);};
  $('cut-opacity').oninput=e=>{cutaway.guideOpacity=Number(e.target.value)/100;this.sync();};
  $('cut-width').oninput=e=>{if(e.target.checkValidity()&&e.target.value)this.width=Number(e.target.value);};
  document.querySelectorAll('[data-cut-color]').forEach(button=>button.onclick=()=>{this.color=button.dataset.cutColor;this.sync();});
  $('cut-reset').onclick=()=>{pause();cutaway.reset();cutaway.guideVisible=cutaway.contourVisible=false;this.edit(false);this.sync();changed();};
  bindNamedMarker(document,'marker-cut',label=>{pause();marker(label||markerLabel,this.snapshot());});
  this.sync();
 }
 edit(editing){this.gizmo.setEditing(editing);this.$('cut-edit').setAttribute('aria-pressed',String(editing));this.$('cut-edit').firstChild.textContent=editing?'Terminar edición ':'Editar corte ';this.$('cut-edit-help').hidden=!editing;}
 change(pose){this.pause();this.cutaway.setPose(pose);this.sync();this.changed();}
 sync(){
  const $=this.$,p=this.cutaway.pose;
  for(const [id,value] of [['cut-orientation',p.orientation],['cut-side',p.side],['cut-position',p.position],['cut-position-range',p.position],['cut-rotation',p.rotation],['cut-inclination',p.inclination]])$(id).value=typeof value==='number'?String(Math.round(value*10)/10):value;
  for(const id of ['cut-rotation','cut-inclination'])$(id).disabled=p.orientation!=='free';
  $('cut-opacity').value=Math.round(this.cutaway.guideOpacity*100);$('cut-opacity-value').textContent=Math.round(this.cutaway.guideOpacity*100)+'%';$('cut-width').value=this.width;
  setEye('cut-guide',this.cutaway.guideVisible);setEye('cut-contour',this.cutaway.contourVisible);
  document.querySelectorAll('[data-cut-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cutColor===this.color)));
  const [family,tone]=this.color.split('-');this.contour.material.uniforms.tint.value.set(this.color==='white'?PALETTE.white:COLOR_FAMILIES[family][tone]);
 }
 snapshot(){return {pose:{...this.cutaway.pose},guide:this.cutaway.guideVisible,opacity:this.cutaway.guideOpacity,contour:this.cutaway.contourVisible,width:this.width,color:this.color};}
 restore(state){if(!state?.pose)return;this.pause();this.cutaway.setPose(state.pose);this.cutaway.guideVisible=!!state.guide;this.cutaway.contourVisible=!!state.contour;this.cutaway.guideOpacity=state.opacity??.12;this.width=state.width??1;this.color=state.color??'white';this.edit(false);this.setEnabled(true);this.sync();this.changed();}
 frame(growth,width,height){
  const cut=this.cutaway;this.gizmo.frame(growth);
  this.contour.visible=cut.enabled&&growth>0&&cut.contourVisible;
  if(this.lastRevision!==cut.revision){this.contour.setSegments(cut.contourSegments);this.lastRevision=cut.revision;}
  this.contour.style(.85,this.width,'solid');this.contour.frame(0,width,height);
 }
}
