import * as THREE from 'three';

 
export class OpeningPicker {
  constructor({camera,orbit,canvas,bagMesh,stage=canvas.parentElement,pause=()=>{},onPick=()=>{},onChange=()=>{},onHover=()=>{},acceptPoint=()=>true}) {
    Object.assign(this,{camera,orbit,canvas,bagMesh,pause,onPick,onChange,onHover,acceptPoint});
    this.active=false;
    this.pointerId=null;
    this.raycaster=new THREE.Raycaster();
    this.pointer=new THREE.Vector2();
    this.hint=canvas.ownerDocument.createElement('div');
    this.hint.className='opening-pick-hint';
    this.hint.hidden=true;
    this.hint.setAttribute('role','status');
    this.hint.setAttribute('aria-live','polite');
    stage.append(this.hint);
    this.down=e=>this.pointerDown(e);
    this.move=e=>this.pointerMove(e);
    this.up=e=>this.pointerUp(e);
    this.abort=e=>{if(this.active&&e.pointerId===this.pointerId)this.cancel();};
    this.key=e=>{if(this.active&&e.key==='Escape'){e.preventDefault();this.cancel();}};
    canvas.addEventListener('pointerdown',this.down,true);
    canvas.addEventListener('pointermove',this.move,true);
    canvas.addEventListener('pointerup',this.up,true);
    canvas.addEventListener('pointercancel',this.abort,true);
    canvas.ownerDocument.addEventListener('keydown',this.key);
  }

  start() {
    if(this.active)return;
    this.pause();
    this.previousOrbitEnabled=this.orbit.enabled;
    this.previousCursor=this.canvas.style.cursor;
    this.active=true;
    this.orbit.enabled=false;
    this.canvas.style.cursor='crosshair';
    this.setHint('Marcá la abertura sobre la bolsa · Esc para cancelar');
    this.hint.hidden=false;
    this.canvas.dataset.openingPicking='true';
    this.onChange(true);
  }

  cancel() {
    if(!this.active)return;
    this.releasePointer();
    this.active=false;
    this.orbit.enabled=this.previousOrbitEnabled;
    this.canvas.style.cursor=this.previousCursor;
    delete this.canvas.dataset.openingPicking;
    this.hint.hidden=true;
    this.onHover(null);
    this.onChange(false);
  }

  setHint(message) {this.hint.textContent=message;}

  hitAt(event) {
    const rect=this.canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return null;
    this.pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    this.camera.updateMatrixWorld();
    this.bagMesh.updateMatrixWorld(true);
    this.raycaster.setFromCamera(this.pointer,this.camera);
    const hits=this.raycaster.intersectObject(this.bagMesh,false);
    if(!hits.length){this.setHint('Elegí un punto sobre la bolsa · Esc para cancelar');return null;}
     
    const hit=hits[0],accepted=this.acceptPoint(hit);
    if(accepted!==true){
      this.setHint(typeof accepted==='string'?accepted:'Elegí una zona del relleno · Esc para cancelar');
      return null;
    }
    this.setHint('Marcá la abertura sobre la bolsa · Esc para cancelar');
    return hit;
  }

  pointerDown(event) {
    if(!this.active||event.button!==0)return;
    event.preventDefault();event.stopImmediatePropagation();
    const hit=this.hitAt(event);
    if(!hit)return;
    this.pointerId=event.pointerId;
    try{this.canvas.setPointerCapture(event.pointerId);}catch{}
    this.onHover(hit);
  }

  pointerMove(event) {
    if(!this.active)return;
    event.preventDefault();event.stopImmediatePropagation();
    this.onHover(this.hitAt(event));
  }

  pointerUp(event) {
    if(!this.active||event.button!==0)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(this.pointerId!==event.pointerId)return;
    const hit=this.hitAt(event);
    this.releasePointer();
    if(!hit){this.onHover(null);return;}
    this.onPick(hit.point.clone(),hit);
    this.cancel();
  }

  releasePointer() {
    if(this.pointerId===null)return;
    try{if(this.canvas.hasPointerCapture(this.pointerId))this.canvas.releasePointerCapture(this.pointerId);}catch{}
    this.pointerId=null;
  }

  dispose() {
    this.cancel();
    const {canvas}=this;
    canvas.removeEventListener('pointerdown',this.down,true);
    canvas.removeEventListener('pointermove',this.move,true);
    canvas.removeEventListener('pointerup',this.up,true);
    canvas.removeEventListener('pointercancel',this.abort,true);
    canvas.ownerDocument.removeEventListener('keydown',this.key);
    this.hint.remove();
  }
}
