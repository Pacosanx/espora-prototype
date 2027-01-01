import * as THREE from 'three';

 
 
export function sectionContours(positions,indices,groups,offset,normal=new THREE.Vector3(1,0,0),u=new THREE.Vector3(0,1,0),v=new THREE.Vector3(0,0,1)){
 const result=[];
 const distance=id=>normal.x*positions[id*3]+normal.y*positions[id*3+1]+normal.z*positions[id*3+2]-offset;
 for(const group of groups){
  if(group.materialIndex>1)continue;
  const points=new Map(),neighbors=new Map();
  const intersection=(a,b)=>{
   const id=a<b?a+':'+b:b+':'+a;
   if(!points.has(id)){
    const s=a*3,t=b*3,f=distance(a)/(distance(a)-distance(b)),p=new THREE.Vector3(positions[s],positions[s+1],positions[s+2]).lerp(new THREE.Vector3(positions[t],positions[t+1],positions[t+2]),f);
    points.set(id,new THREE.Vector2(p.dot(u),p.dot(v)));
   }
   return id;
  };
  for(let i=group.start;i<group.start+group.count;i+=3){
   const ids=[indices[i],indices[i+1],indices[i+2]],hits=[];
   for(let j=0;j<3;j++){
    const a=ids[j],b=ids[(j+1)%3];
    if((distance(a)<0)!==(distance(b)<0))hits.push(intersection(a,b));
   }
   if(hits.length!==2)continue;
   for(let j=0;j<2;j++){const a=hits[j],b=hits[1-j];if(!neighbors.has(a))neighbors.set(a,[]);neighbors.get(a).push(b);}
  }
  const visited=new Set(),starts=[...neighbors.keys()].sort((a,b)=>neighbors.get(a).length-neighbors.get(b).length);
  for(const first of starts){
   if(visited.has(first))continue;
   const contour=[];let at=first,previous=null;
   while(at&&!visited.has(at)){
    visited.add(at);contour.push(points.get(at));
    const next=neighbors.get(at).find(id=>id!==previous&&!visited.has(id));previous=at;at=next;
   }
   if(contour.length>=3&&Math.abs(THREE.ShapeUtils.area(contour))>1e-12)result.push({part:group.materialIndex,contour});
  }
 }
 return result;
}

function inside(p,loop){let hit=false;for(let i=0,j=loop.length-1;i<loop.length;j=i++){const a=loop[i],b=loop[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
function regions(sections){
 const result=[];
 for(const part of [0,1]){
  const loops=sections.filter(s=>s.part===part).map(s=>({...s,area:Math.abs(THREE.ShapeUtils.area(s.contour)),parent:null,depth:0})).sort((a,b)=>b.area-a.area);
  for(let i=0;i<loops.length;i++){const loop=loops[i];for(let j=i-1;j>=0;j--)if(inside(loop.contour[0],loops[j].contour)){loop.parent=loops[j];loop.depth=loop.parent.depth+1;break;}}
  for(const loop of loops)if(loop.depth%2===0)result.push({part,contour:loop.contour,holes:loops.filter(l=>l.parent===loop&&l.depth%2===1).map(l=>l.contour)});
 }
 return result;
}

function tissueMaterial(part){
 const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 tissuePosition;').replace('#include <begin_vertex>','#include <begin_vertex>\ntissuePosition=position.yz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 tissuePosition;
float tissueHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float tissueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tissueHash(i),tissueHash(i+vec2(1.,0.)),f.x),mix(tissueHash(i+vec2(0.,1.)),tissueHash(i+vec2(1.,1.)),f.x),f.y);}
`).replace('#include <color_fragment>',`#include <color_fragment>
vec2 tissueAxis=tissuePosition*vec2(${part===1?'700.,18.':'30.,600.'});
float fiber=tissueNoise(tissueAxis)+.3*tissueNoise(tissuePosition*850.);
diffuseColor.rgb*=.94+.08*fiber;`);
 };
 material.customProgramCacheKey=()=>`mushroom-section-${part}`;
 return material;
}

export class MushroomCutaway{
 constructor(scene,source,neckIds){
  this.source=source;this.neckIds=neckIds;this.enabled=false;
  this.pose={orientation:'longitudinal',position:50,rotation:0,inclination:0,side:'a'};
  this.normal=new THREE.Vector3(1,0,0);this.u=new THREE.Vector3(0,1,0);this.v=new THREE.Vector3(0,0,1);
  this.origin=new THREE.Vector3();this.bounds=new THREE.Box3();this.offset=0;this.span=1;
  this.guideVisible=false;this.guideOpacity=.12;this.contourVisible=false;this.contourSegments=[];this.revision=0;
  this.plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
  this.geometry=new THREE.BufferGeometry();
  this.materials=[0,1].map(tissueMaterial);
  this.mesh=new THREE.Mesh(this.geometry,this.materials);this.mesh.frustumCulled=false;this.mesh.visible=false;scene.add(this.mesh);
 }
 setEnabled(enabled,materials){
  this.enabled=enabled;
  for(const material of materials){material.clippingPlanes=enabled?[this.plane]:[];material.needsUpdate=true;}
  this.mesh.visible=enabled;
 }
 setPose(values){
  Object.assign(this.pose,values);
  if(values.orientation==='longitudinal'){this.pose.rotation=0;this.pose.inclination=0;}
  if(values.orientation==='transverse'){this.pose.rotation=0;this.pose.inclination=90;}
  this.pose.position=THREE.MathUtils.clamp(this.pose.position,0,100);this.pose.rotation=((this.pose.rotation+180)%360+360)%360-180;this.pose.inclination=THREE.MathUtils.clamp(this.pose.inclination,-90,90);
 }
 reset(){this.setPose({orientation:'longitudinal',position:50,side:'a'});}
 positionAtOffset(offset){return offset<=this.middle?50*(offset-this.minProjection)/Math.max(1e-9,this.middle-this.minProjection):50+50*(offset-this.middle)/Math.max(1e-9,this.maxProjection-this.middle);}
 contains(position){return !this.enabled||this.plane.distanceToPoint(position)>=-1e-8;}
 update(positions,visibleParts,growth,mode){
  const yaw=THREE.MathUtils.degToRad(this.pose.rotation),pitch=THREE.MathUtils.degToRad(this.pose.inclination);
  this.normal.set(Math.cos(pitch)*Math.cos(yaw),Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch));
  this.u.set(-Math.sin(yaw),Math.cos(yaw),0);this.v.crossVectors(this.normal,this.u).normalize();
  const anchor=new THREE.Vector3(),p=new THREE.Vector3();this.bounds.makeEmpty();let min=Infinity,max=-Infinity;
  for(let i=0;i<positions.length;i+=3){p.fromArray(positions,i);this.bounds.expandByPoint(p);const d=p.dot(this.normal);min=Math.min(min,d);max=Math.max(max,d);}
  for(const id of this.neckIds)anchor.add(p.fromArray(positions,id*3));anchor.divideScalar(this.neckIds.length);
  const middle=anchor.dot(this.normal),t=this.pose.position/100;
  this.middle=middle;this.minProjection=min;this.maxProjection=max;
  this.span=Math.max(1e-6,max-min);this.offset=(t<=.5?THREE.MathUtils.lerp(min,middle,t*2):THREE.MathUtils.lerp(middle,max,(t-.5)*2))+this.span*1e-7;
  this.origin.copy(anchor).addScaledVector(this.normal,this.offset-middle);
  const sign=this.pose.side==='b'?-1:1;this.plane.normal.copy(this.normal).multiplyScalar(-sign);this.plane.constant=this.offset*sign;
  this.revision++;this.contourSegments=[];this.mesh.visible=this.enabled&&growth>0;if(!this.mesh.visible)return;
  const sections=regions(sectionContours(positions,this.source.index.array,this.source.groups,this.offset,this.normal,this.u,this.v)),vertices=[],colors=[];
  const groups=[];let start=0;
  for(const {part,contour,holes} of sections){
   if(visibleParts[part===0?'cap':'stem'])for(const loop of [contour,...holes])for(let i=0;i<loop.length;i++)for(const p of [loop[i],loop[(i+1)%loop.length]]){const world=new THREE.Vector3().addScaledVector(this.u,p.x).addScaledVector(this.v,p.y).addScaledVector(this.normal,this.offset);this.contourSegments.push(world.x,world.y,world.z);}
   const triangles=THREE.ShapeUtils.triangulateShape(contour,holes),flat=contour.concat(...holes);
   for(const face of triangles)for(const id of face){
    const p=flat[id],world=new THREE.Vector3().addScaledVector(this.u,p.x).addScaledVector(this.v,p.y).addScaledVector(this.normal,this.offset);vertices.push(world.x,world.y,world.z);
    const grain=.94+.035*Math.sin(p.x*92+p.y*31)+.018*Math.sin(p.y*410+p.x*17);
    colors.push(.86*grain,.80*grain,.68*grain);
   }
   groups.push({start,count:triangles.length*3,materialIndex:part});start+=triangles.length*3;
  }
  if(!this.geometry.attributes.position||this.geometry.attributes.position.array.length<vertices.length){
   this.geometry.dispose();this.geometry=new THREE.BufferGeometry();this.mesh.geometry=this.geometry;
   const capacity=Math.ceil(Math.max(3072,2**Math.ceil(Math.log2(vertices.length)))/9)*9;
   for(const name of ['position','color'])this.geometry.setAttribute(name,new THREE.BufferAttribute(new Float32Array(capacity),3).setUsage(THREE.DynamicDrawUsage));
  }
  for(const [name,values] of [['position',vertices],['color',colors]]){const attribute=this.geometry.attributes[name];attribute.array.set(values);attribute.needsUpdate=true;}
  this.geometry.clearGroups();for(const group of groups)this.geometry.addGroup(group.start,group.count,group.materialIndex);
  this.geometry.setDrawRange(0,start);this.geometry.computeVertexNormals();
  ['cap','stem'].forEach((part,i)=>{this.materials[i].visible=visibleParts[part];this.materials[i].wireframe=mode==='wireframe';});
 }
}
