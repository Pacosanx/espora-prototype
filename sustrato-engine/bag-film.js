 
export function configureBagFilm(material, condensation, bagScale=1) {
 const previous=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  previous(shader);
  shader.uniforms.eCondensation=condensation;
  shader.uniforms.eFilmScale={value:bagScale};
  shader.fragmentShader=`uniform float eCondensation; uniform float eFilmScale;
   vec2 epBagHash(vec2 p){
    // Hash integer feature identities, avoiding amplified sin/fract rounding
    // differences when neighboring fragments evaluate the angular boundary.
    uvec2 cell=uvec2(ivec2(floor(p+.5)));
    uvec2 q=uvec2(cell.x*1597334677u^cell.y*3812015801u,cell.x*2246822519u^cell.y*3266489917u);
    q^=q>>16u;q*=uvec2(2246822519u,3266489917u);
    q^=q>>13u;q*=uvec2(3266489917u,2246822519u);q^=q>>16u;
    return vec2(q>>8u)*(1./16777216.);
   }
   float epBagNoiseHash(vec2 p,float period){return epBagHash(vec2(mod(p.x,period),p.y)).x;}
   float epBagNoise(vec2 p,float period){
    // Derive the fractional part from this same floor result; separate fract()
    // evaluation can round differently at lattice boundaries on the GPU.
    vec2 id=floor(p),f=clamp(p-id,0.,1.);f=f*f*(3.-2.*f);
    return mix(mix(epBagNoiseHash(id,period),epBagNoiseHash(id+vec2(1.,0.),period),f.x),mix(epBagNoiseHash(id+vec2(0.,1.),period),epBagNoiseHash(id+1.,period),f.x),f.y);
   }
   // One complete revolution. Every spatial field below repeats at u + 1,
   // including noise corners, feature identities and the falling-drop distance.
   vec2 epBagUV(vec3 p){return vec2(atan(p.y+.04,p.x+.14)/6.2831853+.5,p.z);}
   float epBagHaze(vec2 uv,float t){
    float patchValue=epBagNoise(uv*vec2(8.,1.35),8.)+.25*epBagNoise(uv*vec2(23.,3.7)+17.,23.);
    float birth=.02+.23*epBagNoise(uv*vec2(6.,.9)+41.,6.);
    // Fixed patches fill slowly; no scrolling texture or wall-clock animation.
    return (.12+.88*smoothstep(birth,birth+.32,t))*(.23+.77*smoothstep(.27,.9,patchValue));
   }
   vec3 epBagDrop(vec2 uv,float t,float density,float period){
    // Warped cellular field: features can occupy the whole cell, including its
    // edges. Search neighbors so growing drops are never clipped into squares.
    vec2 warpUV=vec2(uv.x*16./period,uv.y*.13);
    uv+=1.15*vec2(epBagNoise(warpUV+71.,16.),epBagNoise(warpUV-23.,16.));
    vec2 id=floor(uv),f=clamp(uv-id,0.,1.);
    vec3 water=vec3(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 cell=id+vec2(float(x),float(y));
     vec2 identity=vec2(mod(cell.x,period),cell.y);
     vec2 seed=epBagHash(identity),variation=epBagHash(identity+29.);
     vec2 p=f-vec2(float(x),float(y))-seed;
     float angle=6.2831853*variation.y;
     p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
     float birth=.02+.55*variation.x;
     float mature=smoothstep(birth,birth+.24,t);
     float radius=(.055+.23*variation.y*variation.y)*(.25+1.04*mature);
     vec2 shape=vec2(radius,radius*(.68+.68*seed.x));
     float d=length(p/shape);
     // Small pairs merge with different separations and angles, rather than a
     // repeated companion position. Missing cells leave quieter, clearer areas.
     if(seed.x>.77)d=min(d,length((p-vec2(radius*(.55+seed.y),radius*(variation.x-.5)))/(shape*.72)));
     float present=step(1.-density,epBagHash(identity+113.).x)*(.12+.88*mature);
     vec3 drop=vec3(1.-smoothstep(.55,1.,d),smoothstep(.60,.82,d)-smoothstep(.82,1.04,d),pow(max(0.,1.-d*d),2.))*present;
     water=max(water,drop);
    }
    return water;
   }
   vec4 epBagRun(vec2 uv,float t){
    vec4 water=vec4(0.);
    for(int i=0;i<6;i++){
     vec2 seed=epBagHash(vec2(float(i)+73.,91.));
     float birth=.30+.42*seed.x,travel=.42*smoothstep(birth,birth+.20,t);
     float runWeight=smoothstep(birth-.07,birth,t)*(1.-smoothstep(birth+.31,birth+.45,t));
     vec2 origin=vec2(seed.x,-1.1+seed.y*2.05);
     vec2 d=uv-origin+vec2(0.,travel);
     d.x=(d.x-floor(d.x+.5))*6.1575216;
     float r=length(d/vec2(.018,.033));
     float head=(1.-smoothstep(.45,1.,r))*runWeight;
     float rim=(smoothstep(.55,.8,r)-smoothstep(.8,1.07,r))*runWeight;
     float trail=(1.-smoothstep(.004,.011,abs(d.x)))*step(0.,d.y)*step(d.y,travel)*runWeight;
     water=max(water,vec4(head,rim,pow(max(0.,1.-r*r),2.)*.0018*runWeight,trail));
    }
    return water;
   }
   vec4 epBagWater(vec2 uv,float t){
    float density=.16+.70*smoothstep(.23,.80,epBagNoise(uv*vec2(13.,2.1)+37.,13.));
    // Integer circumferential periods close the field. Height-dependent shear
    // preserves irregularity without rotating a flat, nonperiodic texture.
    vec3 micro=epBagDrop(vec2(uv.x*222.+uv.y*9.,uv.y*36.),t,density,222.);
    vec3 drops=epBagDrop(vec2(uv.x*74.-uv.y*5.,uv.y*12.)+vec2(43.,11.),t,density*.78,74.);
    vec4 run=epBagRun(uv,t);
    float body=max(max(micro.x,drops.x*.85),run.x),rim=max(max(micro.y,drops.y),run.y);
    return vec4(body,rim,micro.z*.00055+drops.z*.0013+run.z,run.w);
   }
   `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec4 epWater=vec4(0.);
   float epHaze=0.;
   if(eCondensation>.5){
    vec2 epUV=epBagUV(ePosition/eFilmScale);
    epWater=epBagWater(epUV,eTime);
    epHaze=epBagHaze(epUV,eTime);
    epHaze*=1.-.65*epWater.w;
    vec3 epDx=dFdx(-vViewPosition),epDy=dFdy(-vViewPosition);
    vec3 epRx=cross(epDy,normal),epRy=cross(normal,epDx);
    float epDet=dot(epDx,epRx);
    normal=normalize(normal-sign(epDet)*(dFdx(epWater.z)*epRx+dFdy(epWater.z)*epRy)/max(abs(epDet),1.e-8));
   }`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float epFresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   vec3 epFilmPosition=ePosition/eFilmScale;
   float epPleat=.5+.5*sin(epFilmPosition.z*18.+epFilmPosition.x*32.+sin(epFilmPosition.y*21.));
   float epWet=eCondensation*(.33*epHaze+.23*epWater.x+.09*epWater.y);
   diffuseColor.a=clamp(.045+.17*epFresnel+.025*epPleat+epWet,.0,.66);
   outgoingLight=mix(outgoingLight,vec3(.73,.76,.74),.74*epHaze*eCondensation);
   outgoingLight+=vec3(.18,.20,.20)*epFresnel+vec3(.28)*epWater.y*eCondensation;
   #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> 'bag-film-condensation-periodic-v4';
 return material;
}
