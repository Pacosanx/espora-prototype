import * as THREE from 'three';

 
 
export class CutGizmo{
 constructor({scene,camera,orbit,canvas,stage,cutaway,pause,change,finishEdit}){
  Object.assign(this,{camera,orbit,canvas,stage,cutaway,pause,change,finishEdit});this.editing=false;this.drag=null;this.raycaster=new THREE.Raycaster();
  this.root=new THREE.Group();scene.add(this.root);
  const white=()=>new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,transparent:true,opacity:.82});
   
   
  const sheetMaterial=new THREE.ShaderMaterial({
   uniforms:{guideOpacity:{value:.12}},side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader:`varying vec2 guideUV;
    void main(){guideUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
   fragmentShader:`uniform float guideOpacity;varying vec2 guideUV;
    void main(){
     float radius=length(guideUV*2.0-1.0);
     float fade=exp(-5.0*radius*radius)*(1.0-smoothstep(.80,1.0,radius));
     float alpha=guideOpacity*fade;
     if(alpha<.0001)discard;
     gl_FragColor=vec4(vec3(1.0),alpha);
     #include <colorspace_fragment>
    }`
  });
  this.sheet=new THREE.Mesh(new THREE.PlaneGeometry(2,2),sheetMaterial);this.sheet.renderOrder=9;this.root.add(this.sheet);
  this.yaw=new THREE.Mesh(new THREE.TorusGeometry(1,.007,6,128),white());this.pitch=new THREE.Mesh(this.yaw.geometry,white());
  for(const mesh of [this.yaw,this.pitch]){mesh.renderOrder=11;this.root.add(mesh);}
  this.translation=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),1,0xffffff,.10,.045);this.root.add(this.translation);
  for(const object of [this.translation.line,this.translation.cone]){object.material.depthTest=false;object.material.depthWrite=false;object.renderOrder=11;}
  this.dom=document.createElement('div');this.dom.className='cut-gizmo-handles';stage.append(this.dom);this.handles={};
  for(const [kind,label] of Object.entries({yaw:'Girar plano de corte',pitch:'Inclinar plano de corte',move:'Desplazar plano de corte'})){
   const button=document.createElement('button');button.type='button';button.className='cut-gizmo-handle';button.dataset.cutHandle=kind;button.setAttribute('aria-label',label);button.title=label+' · Arrastrar o usar las flechas';button.innerHTML='<span class="timeline-handle" aria-hidden="true"></span>';this.dom.append(button);this.handles[kind]=button;
   button.addEventListener('pointerdown',event=>this.begin(event,kind));button.addEventListener('pointermove',event=>this.move(event));button.addEventListener('pointerup',event=>this.end(event));button.addEventListener('pointercancel',event=>this.end(event,true));button.addEventListener('lostpointercapture',()=>this.end());
   button.addEventListener('keydown',event=>{const steps={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};if(!(event.key in steps))return;event.preventDefault();this.pause();const d=steps[event.key]*(event.shiftKey?10:1);this.change(kind==='move'?{position:cutaway.pose.position+d}:{orientation:'free',[kind==='yaw'?'rotation':'inclination']:cutaway.pose[kind==='yaw'?'rotation':'inclination']+d});});
  }
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&this.editing){this.end(null,true);this.finishEdit();}});window.addEventListener('blur',()=>this.end(null,true));this.root.visible=false;this.dom.hidden=true;
 }
 setEditing(editing){if(!editing)this.end();this.editing=editing;}
 point(event){const r=this.canvas.getBoundingClientRect();this.raycaster.setFromCamera(new THREE.Vector2((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2),this.camera);return this.raycaster.ray;}
 begin(event,kind){
  if(event.button!==0||!this.editing||!this.cutaway.enabled)return;
  event.preventDefault();event.stopPropagation();this.pause();this.orbit.update();
  const center=this.cutaway.origin.clone(),axis=kind==='yaw'?new THREE.Vector3(0,0,1):kind==='pitch'?this.cutaway.u.clone().negate():this.cutaway.normal.clone();
  const cameraDirection=this.camera.getWorldDirection(new THREE.Vector3()),planeNormal=kind==='move'?cameraDirection.clone().addScaledVector(axis,-cameraDirection.dot(axis)):axis.clone();
  if(planeNormal.lengthSq()<.001)planeNormal.copy(cameraDirection);planeNormal.normalize();
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(planeNormal,center),hit=this.point(event).intersectPlane(plane,new THREE.Vector3());
  const r=this.canvas.getBoundingClientRect(),screen=center.clone().project(this.camera);screen.set(r.left+(screen.x+1)*r.width/2,r.top+(1-screen.y)*r.height/2,0);
  this.drag={kind,axis,center,plane,hit,pose:{...this.cutaway.pose},offset:this.cutaway.offset,x:event.clientX,y:event.clientY,screen,orbitEnabled:this.orbit.enabled,pointer:event.pointerId,button:event.currentTarget};
  this.orbit.enabled=false;this.dom.classList.add('dragging');event.currentTarget.setPointerCapture(event.pointerId);
 }
 move(event){
  const d=this.drag;if(!d||event.pointerId!==d.pointer)return;event.preventDefault();
  const hit=this.point(event).intersectPlane(d.plane,new THREE.Vector3());
  if(d.kind==='move'){
   let delta=hit&&d.hit?hit.sub(d.hit).dot(d.axis):0;
    
   if(Math.abs(d.axis.dot(this.camera.getWorldDirection(new THREE.Vector3())))>.98)delta=(d.y-event.clientY)*this.radius/90;
   this.change({position:this.cutaway.positionAtOffset(d.offset+delta)});
  }else{
   let angle;
   if(hit&&d.hit&&Math.abs(d.axis.dot(this.camera.getWorldDirection(new THREE.Vector3())))>.08){const a=d.hit.clone().sub(d.center).normalize(),b=hit.sub(d.center).normalize();angle=Math.atan2(d.axis.dot(a.clone().cross(b)),a.dot(b));}
   else{const a=Math.atan2(d.y-d.screen.y,d.x-d.screen.x),b=Math.atan2(event.clientY-d.screen.y,event.clientX-d.screen.x);angle=-(b-a)*(d.axis.dot(this.camera.getWorldDirection(new THREE.Vector3()))>0?-1:1);}
   const field=d.kind==='yaw'?'rotation':'inclination';this.change({orientation:'free',[field]:d.pose[field]+THREE.MathUtils.radToDeg(angle)});
  }
 }
 end(event,cancel=false){const d=this.drag;if(!d)return;if(event&&event.pointerId!==d.pointer)return;this.drag=null;if(cancel)this.change(d.pose);this.orbit.enabled=d.orbitEnabled;this.dom.classList.remove('dragging');if(d.button.hasPointerCapture(d.pointer))d.button.releasePointerCapture(d.pointer);}
 frame(growth){
  const cut=this.cutaway,visible=cut.enabled&&growth>0;this.root.visible=visible&&(this.editing||cut.guideVisible);this.dom.hidden=!(visible&&this.editing);if(!this.root.visible)return;
  const size=cut.bounds.getSize(new THREE.Vector3()),r=this.stage.getBoundingClientRect(),view=cut.origin.clone().applyMatrix4(this.camera.matrixWorldInverse);
  const perPixel=2*Math.max(.01,-view.z)*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))/Math.max(1,r.height);
  this.radius=Math.min(Math.max(size.length()*.26,42*perPixel),Math.min(r.width,r.height)*.22*perPixel);this.root.position.copy(cut.origin);
  this.sheet.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),cut.normal);this.sheet.scale.setScalar(size.length()*.90);this.sheet.visible=this.editing||cut.guideVisible;this.sheet.material.uniforms.guideOpacity.value=cut.guideOpacity;
  this.yaw.visible=this.pitch.visible=this.translation.visible=this.editing;this.yaw.scale.setScalar(this.radius);this.pitch.scale.setScalar(this.radius*.9);this.pitch.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),cut.u.clone().negate());
  this.translation.setDirection(cut.normal);this.translation.setLength(this.radius*1.35,this.radius*.15,this.radius*.065);
  const yawAngle=Math.PI*.22;
  const anchors={yaw:new THREE.Vector3(Math.cos(yawAngle),Math.sin(yawAngle),0).multiplyScalar(this.radius),pitch:cut.normal.clone().multiplyScalar(this.radius*.9),move:cut.normal.clone().multiplyScalar(this.radius*1.35)};
  for(const [kind,local] of Object.entries(anchors)){const point=local.add(cut.origin).project(this.camera),button=this.handles[kind];button.hidden=point.z<-1||point.z>1;button.style.left=(point.x+1)*r.width/2+'px';button.style.top=(1-point.y)*r.height/2+'px';}
 }
 capture(render){const visible=this.root.visible,hidden=this.dom.hidden;this.root.visible=false;this.dom.hidden=true;try{return render();}finally{this.root.visible=visible;this.dom.hidden=hidden;}}
}
