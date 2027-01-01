import * as THREE from 'three';
import {VolumeCut} from '../sustrato/volume-cut.js';
 
export class CorteConjunto extends VolumeCut {
 constructor(escena){
  const caja=escena.limites(true).clone(),t=caja.getSize(new THREE.Vector3()),g=new THREE.BoxGeometry(t.x,t.y,t.z).translate(...caja.getCenter(new THREE.Vector3()).toArray());
  super({context:{bagMesh:{geometry:g}},setState(){},setPlane(){}});this.escena=escena;this.setPose({});
 }
 setEnabled(value){this.enabled=value;this.setPose({});}
 setPose(values){
  super.setPose(values);if(!this.escena)return;
  this.escena.setPlano(this.enabled?this.plane:null);
  this.contourSegments=this.escena.poligonos().flatMap(([,p])=>p.flatMap((v,i)=>[...v.toArray(),...p[(i+1)%p.length].toArray()]));
 }
}
