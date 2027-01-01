 
 
 
export const INDIVIDUAL_VARIATION=[
 {height:.025,aspect:.025,cup:-.012,wave:.008,bend:.010,phase:.3},
 {height:-.035,aspect:-.035,cup:.016,wave:.006,bend:-.012,phase:1.4},
 {height:.045,aspect:.018,cup:.008,wave:.009,bend:.008,phase:2.6},
 {height:-.020,aspect:.040,cup:-.018,wave:.007,bend:-.010,phase:3.8},
 {height:.032,aspect:-.026,cup:.020,wave:.008,bend:.014,phase:4.7},
 {height:-.042,aspect:.030,cup:-.006,wave:.010,bend:-.009,phase:5.6},
 {height:.012,aspect:-.038,cup:.012,wave:.007,bend:.011,phase:6.3}
];
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

export function applySpecimenVariation(positions,profiles,roots,owners,specimen=null){
 for(let i=0;i<positions.length;i+=3){
  const owner=specimen??owners[i/3],v=INDIVIDUAL_VARIATION[owner],profile=profiles[owner];
  const root=roots?.[owner]??[0,0,0];
  const x=positions[i]-root[0],y=positions[i+1]-root[1],z=positions[i+2]-root[2];
  const [cx,cy,h,radius]=profile;
  const height=Math.max(.00001,h),r=Math.max(.00001,radius),upper=smooth(.15*height,.85*height,z);
  const dx=x-cx,dy=y-cy,theta=Math.atan2(dy,dx),u=Math.min(1.2,Math.hypot(dx,dy)/r);
  const wave=1+v.wave*u*u*(Math.sin(3*theta+v.phase)+.35*Math.sin(5*theta-v.phase));
  positions[i]=root[0]+x+upper*(dx*((1+v.aspect)*wave-1)+v.bend*r);
  positions[i+1]=root[1]+y+upper*dy*((1-v.aspect)*wave-1);
  positions[i+2]=root[2]+z+v.height*height*smooth(.15*height,height,z)+upper*v.cup*r*u*u;
 }
 return positions;
}
