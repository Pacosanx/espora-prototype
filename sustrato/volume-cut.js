import * as THREE from 'three';
 
export class VolumeCut {
 constructor(api){
  this.api=api;this.source=api.context.bagMesh.geometry;this.bounds=new THREE.Box3().setFromBufferAttribute(this.source.attributes.position);
  this.anchor=this.bounds.getCenter(new THREE.Vector3());this.normal=new THREE.Vector3(1,0,0);this.u=new THREE.Vector3(0,1,0);this.v=new THREE.Vector3(0,0,1);this.origin=this.anchor.clone();this.plane=new THREE.Plane();
  this.enabled=false;this.guideVisible=false;this.guideOpacity=.12;this.contourVisible=false;this.contourSegments=[];this.revision=0;
  this.pose={orientation:'longitudinal',position:50,rotation:0,inclination:0,side:'a'};this.setPose({});
 }
 setEnabled(value){this.enabled=value;this.api.setState({cut:value});}
 reset(){this.setPose({orientation:'longitudinal',position:50,side:'a'});}
 contains(p){return !this.enabled||this.plane.distanceToPoint(p)>=-1e-8;}
 positionAtOffset(offset){return THREE.MathUtils.clamp((offset-this.minProjection)/this.span*100,0,100);}
 setPose(values){
  Object.assign(this.pose,values);const p=this.pose;
  if(values.orientation==='longitudinal'){p.rotation=0;p.inclination=0;}if(values.orientation==='transverse'){p.rotation=0;p.inclination=90;}
  p.position=THREE.MathUtils.clamp(p.position,0,100);p.inclination=THREE.MathUtils.clamp(p.inclination,-90,90);p.rotation=((p.rotation+180)%360+360)%360-180;
  const yaw=THREE.MathUtils.degToRad(p.rotation),pitch=THREE.MathUtils.degToRad(p.inclination);
  this.normal.set(Math.cos(pitch)*Math.cos(yaw),Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch));this.u.set(-Math.sin(yaw),Math.cos(yaw),0);this.v.crossVectors(this.normal,this.u).normalize();
  const positions=this.source.attributes.position.array;let lo=Infinity,hi=-Infinity;
  for(let i=0;i<positions.length;i+=3){const d=this.normal.x*positions[i]+this.normal.y*positions[i+1]+this.normal.z*positions[i+2];lo=Math.min(lo,d);hi=Math.max(hi,d);}
  this.minProjection=lo;this.maxProjection=hi;this.middle=this.anchor.dot(this.normal);this.span=hi-lo;this.offset=lo+this.span*p.position/100;
  this.origin.copy(this.anchor).addScaledVector(this.normal,this.offset-this.middle);
  const sign=p.side==='b'?-1:1;this.plane.normal.copy(this.normal).multiplyScalar(-sign);this.plane.constant=this.offset*sign;
  this.api.setPlane(this.normal.toArray().map(v=>v*sign),this.offset*sign);
  this.contourSegments=[];const ids=this.source.index.array,a=new THREE.Vector3(),b=new THREE.Vector3(),hits=[];
  for(let k=0;k<ids.length;k+=3){hits.length=0;for(let e=0;e<3;e++){a.fromArray(positions,ids[k+e]*3);b.fromArray(positions,ids[k+(e+1)%3]*3);const da=a.dot(this.normal)-this.offset,db=b.dot(this.normal)-this.offset;if(da*db<0)hits.push(a.clone().lerp(b,da/(da-db)));}if(hits.length===2)this.contourSegments.push(...hits[0].toArray(),...hits[1].toArray());}
  this.revision++;
 }
}
