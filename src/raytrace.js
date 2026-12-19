// Screen-space rays in view units. The depth buffer is shared with contact
// shadows. No history buffer, scene copies or extra per-fire render passes.
export const rays=`
 uniform vec2 projectUV;
 uniform vec3 sunRay;
 uniform vec4 fireView;
 uniform int raySteps;
 vec2 toScreen(vec3 p){return .5+projectUV*p.xy/(-p.z);}
 // March away from the shaded surface, with tighter sampling at the origin.
 // Suppress intersections behind the visible depth layer and fade at screen edges.
 float traceRay(vec3 p,vec3 ray,float travel,out vec2 hit){
  hit=vec2(.5);
  float previous=0.;
  for(int i=1;i<=10;i++){
   if(i>raySteps)break;
   float f=float(i)/float(raySteps);
   float t=travel*f*(.31+.69*f);
   vec3 q=p+t*ray;
   if(q.z>=-planes.x)return 0.;
   vec2 uv=toScreen(q);
   float edge=max(abs(uv.x-.5),abs(uv.y-.5));
   if(edge>=.5)return 0.;
   float gap=-q.z-eye(uv);
   float thickness=.055+.14*t+.25*abs(ray.z)*(t-previous);
   if(gap>.008&&gap<thickness){
    hit=uv;
    return (1.-smoothstep(.436,.5,edge))*(1.-smoothstep(.48*thickness,thickness,gap))*(1.-smoothstep(.8,1.,f));
   }
   previous=t;
  }
  return 0.;
 }
 vec3 rayLight(vec3 c,float depth){
  vec3 pos=vec3((coord-.5)/projectUV,-1.)*depth;
  vec3 dx=dFdx(pos),dy=dFdy(pos);
  if(depth>13.)return c;
  vec3 N=cross(dx,dy);
  if(dot(N,N)<1.e-14)return c;
  N=normalize(N);
  vec3 I=normalize(pos);
  if(dot(N,I)>0.)N=-N;
  float facing=-dot(N,I);
  float fade=1.-smoothstep(8.,13.,depth);
  vec3 start=pos+N*max(.017,.0032*depth);
  vec3 L=fireView.xyz-pos;
  float d=length(L);
  vec2 hit;
  if(fireView.w>.01&&d<5.8){
   L/=max(.01,d);
   float lambert=max(0.,dot(N,L));
   float power=fireView.w*(1.-smoothstep(3.,5.8,d))*fade;
   if(lambert>.025){
    float visibility=1.-traceRay(start,L,d*.91,hit);
    float diffuse=lambert/(1.+d*d*.67);
    vec3 bounce=vec3(1.,.335,.086)*(.10+.79*sqrt(max(c,vec3(0.))));
    c+=power*diffuse*(bounce*(.09+.94*visibility)-c*.53*(1.-visibility));
   }
   // Follow the reflected ray into visible geometry. Fire is translucent
   // and does not write depth, so also intersect its hot core analytically.
   vec3 R=reflect(I,N);
   float along=dot(L*d,R);
   if(along>.08){
    float weight=traceRay(start,R,min(5.,along+.42),hit);
    vec3 reflected=texture2D(frame,hit).rgb;
    float spec=.16+.84*pow(1.-facing,3.);
    float miss=length(R*along-L*d);
    float core=1.-smoothstep(.05,.32+.07*d,miss);
    c+=power*spec*(.38*weight*clamp(reflected,0.,1.6)+vec3(1.,.38,.074)*core*(1.-weight)*1.34);
   }
  }else if(dot(N,sunRay)>.08){
   c*=1.-.23*fade*length(sunRay)*traceRay(start,normalize(sunRay),.58,hit);
  }
  return c;
 }`
