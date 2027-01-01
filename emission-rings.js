import * as THREE from 'three';
import {smooth} from './motion.js';
import {vertexPart} from './specimen-parts.js';

export function hash(id,salt=0){let x=(id+salt+1)>>>0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;}
export function chooseRingIds(gills,zone,count){
 const ids=[];for(let i=0;i<gills.length;i++)if(zone==='all'||(zone==='gills'?!!gills[i]:!gills[i]))ids.push(i);
 ids.sort((a,b)=>hash(a,831)-hash(b,831));return ids.slice(0,count);
}
 
 
export class EmissionRings{
 constructor(scene,geometry,bindings,weights,gills,albedo){
  Object.assign(this,{geometry,bindings,weights,gills,albedo,enabled:true,zone:'gills',count:650,size:1});
  this.capacity=1600;this.ids=[];
  const plane=new THREE.PlaneGeometry(2.12,2.12);
  const colors=new THREE.InstancedBufferAttribute(new Float32Array(this.capacity*3),3);
  const visibility=new THREE.InstancedBufferAttribute(new Float32Array(this.capacity),1);
  plane.setAttribute('ringColor',colors);plane.setAttribute('ringVisibility',visibility);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
   vertexShader:`attribute vec3 ringColor; attribute float ringVisibility;
    varying vec2 local; varying vec3 tint; varying float visibility;
    void main(){local=position.xy;tint=ringColor;visibility=ringVisibility;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
   fragmentShader:`varying vec2 local; varying vec3 tint; varying float visibility;
    void main(){float d=length(local);float px=max(fwidth(d),0.0001);
     float a=(1.0-smoothstep(0.35*px,1.15*px,abs(d-1.0)))*visibility;
     if(a<0.008)discard;gl_FragColor=vec4(tint,a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  this.mesh=new THREE.InstancedMesh(plane,material,this.capacity);this.mesh.frustumCulled=false;this.mesh.renderOrder=3;scene.add(this.mesh);
   
   
  const depth=()=>new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,depthTest:true,transparent:true,side:THREE.DoubleSide});
  this.occluder=new THREE.Mesh(geometry,[depth(),depth()]);this.occluder.frustumCulled=false;this.occluder.renderOrder=2;scene.add(this.occluder);
  this.colors=colors;this.visibility=visibility;this.dummy=new THREE.Object3D();this.p=new THREE.Vector3();this.n=new THREE.Vector3();this.z=new THREE.Vector3(0,0,1);this.twist=new THREE.Quaternion();this.key=new THREE.Vector3(-2.5,1,2.4).normalize();
  this.select();
 }
 select(){this.ids=chooseRingIds(this.gills,this.zone,this.count);this.mesh.count=this.ids.length;}
 update(growth){
  const p=this.geometry.attributes.position.array,n=this.geometry.attributes.normal.array;
  const development=smooth(.001,.018,smooth(.16,.9,growth)),birth=smooth(0,.025,growth),scale=Math.sqrt(smooth(0,.68,growth));
  this.mesh.visible=this.enabled&&growth>0;this.occluder.visible=this.mesh.visible;this.occluder.material[this.gillMaterialIndex??1].visible=development>.01;
  if(this.visibleParts)for(const [part,index] of Object.entries({cap:0,stem:1,gills:2}))this.occluder.material[index].visible=this.visibleParts[part]&&(part!=='gills'||development>.01);
  for(let j=0;j<this.ids.length;j++){
   const id=this.ids[j],s=id*3,a=this.bindings[s]*3,b=this.bindings[s+1]*3,c=this.bindings[s+2]*3,wa=this.weights[s],wb=this.weights[s+1],wc=this.weights[s+2];
   this.p.set(p[a]*wa+p[b]*wb+p[c]*wc,p[a+1]*wa+p[b+1]*wb+p[c+1]*wc,p[a+2]*wa+p[b+2]*wb+p[c+2]*wc);
   this.n.set(n[a]*wa+n[b]*wb+n[c]*wc,n[a+1]*wa+n[b+1]*wb+n[c+1]*wc,n[a+2]*wa+n[b+2]*wb+n[c+2]*wc).normalize();if(this.n.lengthSq()<.1)this.n.copy(this.z);
   const radius=(.025+.11*Math.pow(hash(id,59),2))*this.size*scale;
   this.dummy.position.copy(this.p).addScaledVector(this.n,.0015*scale);
   this.dummy.quaternion.setFromUnitVectors(this.z,this.n);this.twist.setFromAxisAngle(this.z,hash(id,91)*Math.PI*2);this.dummy.quaternion.multiply(this.twist);
   this.dummy.scale.set(radius,radius*(.35+.65*hash(id,219)),1);this.dummy.updateMatrix();this.mesh.setMatrixAt(j,this.dummy.matrix);
   const shade=.65+.45*Math.max(0,this.n.dot(this.key)),variation=.8+.4*hash(id,103);
   if(this.tint)this.tint.toArray(this.colors.array,j*3);
   else for(let k=0;k<3;k++)this.colors.array[j*3+k]=Math.min(.95,Math.max(.06,this.albedo[s+k]*shade*variation*1.35));
   const part=this.gills[id]?'gills':vertexPart(this.bindings[s]);
   this.visibility.array[j]=(this.visibleParts&&!this.visibleParts[part])||(this.cutaway&&!this.cutaway.contains(this.p))?0:(.35+.45*hash(id,3))*birth*(this.gills[id]?development:1);
  }
  this.mesh.instanceMatrix.needsUpdate=true;this.colors.needsUpdate=true;this.visibility.needsUpdate=true;
 }
}
