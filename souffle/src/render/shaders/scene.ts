// The matte world: first what each point is made of, then how the lamps reach it.

export const CAMERA = `
uniform vec4 cam;      // middle x, y, half width, half height of the picture at depth 0, in tiles
const float EYE = 22.0; // how far the eye stands
vec4 project(vec3 p){
  float w=(EYE+p.z)/EYE;
  vec2 s=(p.xy-cam.xy)/cam.zw;
  float n=(EYE-9.0)/EYE, f=(EYE+160.0)/EYE;
  float A=(f+n)/(f-n), B=-2.0*f*n/(f-n);
  return vec4(s.x,-s.y,A*w+B,w);
}
vec2 toWorld(vec2 uv,float z){ return cam.xy+(uv*2.0-1.0)*vec2(1.0,-1.0)*cam.zw*(EYE+z)/EYE; }
vec2 toScreen(vec3 p){ vec2 s=(p.xy-cam.xy)/cam.zw*EYE/(EYE+p.z); return vec2(s.x,-s.y)*0.5+0.5; }
`;

export const SCENE_VS = `
in vec3 pos; in vec4 nrm; in vec4 col;
uniform vec3 shift; uniform vec2 turn;
out vec3 P; out vec3 L; out vec3 N; out float glow; flat out vec3 C; flat out int M;
${CAMERA}
void main(){
  L=pos; P=vec3(pos.x*turn.x-pos.y*turn.y,pos.x*turn.y+pos.y*turn.x,pos.z)+shift;
  N=vec3(nrm.x*turn.x-nrm.y*turn.y,nrm.x*turn.y+nrm.y*turn.x,nrm.z);
  glow=max(nrm.w,0.0); C=col.rgb/255.0; M=int(col.a+0.5);
  gl_Position=project(P);
}`;

export const SCENE_FS = `
in vec3 P; in vec3 L; in vec3 N; in float glow; flat in vec3 C; flat in int M;
layout(location=0) out vec4 albedo;   // colour, shine
layout(location=1) out vec4 shape;    // normal, depth
layout(location=2) out vec4 light;    // own light, metal
uniform sampler2D noise; uniform sampler2D field; uniform vec4 fieldBox; uniform float time; uniform vec2 uSky; uniform float uFlash, uFire;
vec3 lin(vec3 c){ return c*c; }
void main(){
  vec3 n=normalize(N), q=L; vec3 a=abs(n);
  // the two directions along the surface
  vec2 w = a.z>max(a.x,a.y) ? q.xy : a.x>a.y ? q.zy : q.xz;
  vec3 U = a.z>max(a.x,a.y) ? vec3(1,0,0) : a.x>a.y ? vec3(0,0,1) : vec3(1,0,0);
  vec3 V = a.z>max(a.x,a.y) ? vec3(0,1,0) : a.x>a.y ? vec3(0,1,0) : vec3(0,0,1);
  vec4 big=texture(noise,w*0.031), mid=texture(noise,w*0.13+0.37), fine=texture(noise,w*0.51);
  vec3 c=lin(C); float gloss=0.12, metal=0.0; vec3 own=vec3(0); vec2 tilt=vec2(0);
  // relief from the noise, read twice
  vec2 e=vec2(0.02,0);
  bool wallp=M==12; float bare=0.0; vec3 pl=c; if(wallp){ float q=big.r*0.62+mid.r*0.25+big.a*0.35+fine.g*0.05; bare=smoothstep(0.60,0.615,q); c=lin(vec3(0.50,0.33,0.27)); }
  if(M==0||M==1||wallp){
    // bricks laid by hand: courses of 0.32, lengths that vary, joints that sink; stone: larger blocks
    vec2 sz = M!=1 ? vec2(0.78,0.30) : vec2(1.6,0.8);
    vec2 g=w+ (mid.rg-0.5)*0.05; g.y/=sz.y; float row=floor(g.y); g.x=g.x/sz.x+0.5*mod(row,2.0)+0.13*sin(row*12.9);
    vec2 id=vec2(floor(g.x),row), f=fract(g)-0.5;
    vec4 h=texture(noise,(id+0.5)*vec2(0.0713,0.1171));
    vec2 edge=(0.5-abs(f))*sz; float d=min(edge.x,edge.y);
    float px=length(fwidth(w))*0.8;
    float joint=smoothstep(0.012-px,0.034+px,d+(fine.g-0.5)*0.022);
    float keep=clamp(0.09/max(px,0.0001),0.0,1.0);          // far away the joints melt into a tone
    joint=mix(0.86,joint,keep);
    c*=mix(0.55,1.55,h.r)*mix(vec3(1.12,0.95,0.86),vec3(0.86,0.96,1.12),h.g);
    c=mix(c,c*vec3(0.32,0.3,0.34),smoothstep(0.62,0.86,h.b));   // over-burnt bricks, nearly blue
    c*=0.72+0.6*fine.g*fine.b*2.0;
    c=mix(lin(vec3(0.27,0.25,0.24))*(0.6+fine.g*0.7),c,joint);
    tilt=(h.ba-0.5)*0.22*joint - sign(f)*smoothstep(0.075,0.0,d)*vec2(edge.x<edge.y?1.0:0.0,edge.x<edge.y?0.0:1.0)*-0.55*keep;
    gloss=0.10+0.42*joint*smoothstep(0.55,0.9,h.a);              // some took glaze from the kiln
    if(wallp){ float q=big.r*0.62+mid.r*0.25+big.a*0.35+fine.g*0.05; float lip=smoothstep(0.575,0.60,q)*(1.0-bare);
      vec3 k=pl*(0.55+0.55*big.g+0.25*mid.g)*mix(vec3(1),vec3(0.62,0.72,0.70),smoothstep(0.4,0.75,big.b)); float cr=abs(mid.a-0.5); k*=mix(0.45,1.0,smoothstep(0.0,0.012,cr+0.004)); k*=1.0-lip*0.35;
      c=mix(k,c*0.75,bare); tilt=mix((mid.gb-0.5)*0.16+(fine.gb-0.5)*0.10+vec2(0.0,lip*0.7),tilt,bare); gloss=mix(0.14,gloss,bare); }
  } else if(M==2||M==9){
    float worn=smoothstep(0.45,0.75,mid.r); metal=1.0;
    c*=0.55+0.8*mid.g; 
    vec3 rust=lin(vec3(0.42,0.22,0.13)); float ru=smoothstep(0.56,0.8,big.r*0.6+mid.b*0.35+fine.g*0.12);
    if(M==2){ c=mix(c,rust,ru*0.75); metal=1.0-ru*0.8; } else { vec3 v=lin(vec3(0.22,0.42,0.36)); c=mix(c,v,ru*0.7); metal=1.0-ru*0.7; }
    gloss=mix(0.62,0.22,ru)*(0.7+0.4*worn);
    tilt=(mid.gb-0.5)*0.10;
  } else if(M==3){
    float grain=texture(noise,w*vec2(0.9,0.06)+big.r*0.05).g, fib=texture(noise,w*vec2(2.7,0.09)).b;
    c*=0.45+0.9*grain*0.8+0.3*fib; gloss=0.16; tilt=vec2((grain-0.5)*0.35,0.0);
  } else if(M==4){
    c*=0.6+0.7*big.r; c=mix(c,c*0.35,smoothstep(0.55,0.78,mid.r*0.55+big.a*0.5)); c*=0.85+0.3*fine.g;
    gloss=0.08; tilt=(mid.gb-0.5)*0.24+(fine.gb-0.5)*0.12;
  } else if(M==5){
    own=c*glow*glow*24.0*uFire*uFire; own.gb*=0.55+0.45*uFire; c*=0.1; 
  } else if(M==6){
    own=c*(glow*4.0); c=vec3(0);
    float hz=1.0/max(uSky.x,0.001); float dy=P.y-uSky.y; // above the sea line: storm clouds; below: the sea
    if(dy<0.0){ vec2 k=P.xy*vec2(0.0036,0.009)+vec2(time*0.0011,0.0); k+=(texture(noise,k*3.0).ra-0.5)*0.03; float n1=texture(noise,k).a, n2=texture(noise,k*2.3+vec2(time*0.0007,0.2)).r, n3=texture(noise,k*6.1).g;
      float cl=smoothstep(0.32,0.78,n1*0.62+n2*0.34+n3*0.10); float lit=smoothstep(0.5,0.0,abs(n1-0.52)*3.4)*n2; 
      own*=mix(0.12,2.0,cl*cl)+lit*3.4*(0.4+n3); own+=vec3(0.10,0.14,0.17)*exp(dy*0.10)*0.7; own+=vec3(0.55,0.72,1.0)*uFlash*(0.25+1.4*cl*n2); }
    else { float k=1.0/(0.4+dy*0.10); float wv=texture(noise,vec2(P.x*0.010*k,dy*0.05*k+time*0.006)).g*texture(noise,vec2(P.x*0.022*k-time*0.004,dy*0.11*k)).r; own*=0.35+1.7*smoothstep(0.22,0.5,wv); own+=vec3(0.10,0.13,0.15)*exp(-dy*0.35)*0.5+vec3(0.4,0.5,0.7)*uFlash*wv; }
  } else if(M==7){
    c*=0.6+0.7*mid.g; gloss=0.3; tilt=(fine.gb-0.5)*0.3;
  } else if(M==8){
    float spark=smoothstep(0.86,0.98,texture(noise,w*1.9).b);
    float rip=sin(w.x*7.0+sin(w.y*3.0+big.a*9.0)*1.3+w.y*2.0);
    c*=0.7+0.55*fine.g; tilt=(fine.gb-0.5)*0.35+vec2(rip*0.13,0.0); gloss=0.1+spark*0.7;
  } else if(M==10){
    c*=0.5+0.6*mid.g; gloss=0.05; tilt=(mid.gb-0.5)*0.4;
  } else {
    // coal: dark lumps of many sizes with fire deep between them, dying toward the bottom
    vec2 g=w*vec2(2.3,2.9)+(big.rg-0.5)*2.4+(mid.rg-0.5)*0.9; vec2 i0=floor(g), f=fract(g); float d1=9.0,d2=9.0; vec2 who=vec2(0), idc=vec2(0);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec4 h=texture(noise,(i0+o+0.5)*vec2(0.0513,0.0817)); vec2 r=o+(h.rg-0.5)*1.5+0.5-f; float d=dot(r,r); if(d<d1){d2=d1;d1=d;who=r;idc=i0+o;} else if(d<d2) d2=d; }
    float gap=sqrt(d2)-sqrt(d1); vec4 hc=texture(noise,(idc+0.5)*vec2(0.031,0.053)); float breath=0.6+0.4*sin(time*(0.5+hc.r)+hc.g*30.0);
    c*=0.3+fine.g*0.5; tilt=-who*0.8+(fine.gb-0.5)*0.4; gloss=0.12;
    float deep= a.z>0.9 ? exp(-max(-texture(field,(P.xy-fieldBox.xy)/fieldBox.zw).r,0.0)*2.3) : 1.0;
    float ash=smoothstep(0.35,0.7,hc.b); own=vec3(1.0,0.20,0.03)*(pow(1.0-smoothstep(0.0,0.42,gap+(fine.r-0.4)*0.25),2.2)*9.0+smoothstep(0.55,0.9,hc.a)*0.8*fine.r)*breath*deep;
    c=mix(c,vec3(0.16,0.15,0.15)*fine.g,ash*0.6*deep);
  }
  if(M<2||M==4||M==3||wallp){
    // soot climbs, damp falls: long soft stains that ignore the bricks
    float st=texture(noise,vec2(w.x*0.045,w.y*0.012)).a; c*=mix(0.45,1.15,smoothstep(0.2,0.75,st*0.6+big.r*0.5));
  }
  n=normalize(n+U*tilt.x+V*tilt.y);
  // the front of the masses: round near its edge, falling into the dark inside
  if(abs(P.z+0.75)<0.01&&a.z>0.9){
    vec2 fu=(P.xy-fieldBox.xy)/fieldBox.zw; vec2 px=1.0/vec2(textureSize(field,0));
    float d=-texture(field,fu).r;
    vec2 g=vec2(texture(field,fu+vec2(px.x*1.5,0)).r-texture(field,fu-vec2(px.x*1.5,0)).r, texture(field,fu+vec2(0,px.y*1.5)).r-texture(field,fu-vec2(0,px.y*1.5)).r);
    float r=1.0-clamp(d/0.34,0.0,1.0); if(length(g)>0.001) n=normalize(n+vec3(normalize(g)*r*r*1.5,0.0));
    c=mix(c,vec3(dot(c,vec3(0.3,0.5,0.2)))*vec3(0.92,0.96,1.08),0.45); c*=mix(0.60,0.035,smoothstep(0.10,1.25,d));
    gloss*=mix(1.0,0.4,smoothstep(0.2,1.2,d));
  }
  albedo=vec4(sqrt(clamp(c,0.0,1.0)),gloss); shape=vec4(n,P.z); light=vec4(own,metal);
}`;

export const MAX_LIGHTS = 14;
export const RAYS = 48; // steps along a ray, one row each

/** Shared by all that is lit: how much light, and of which colour, reaches a point of the plane where she lives. */
export const LAMPS = `
#define MAXL ${MAX_LIGHTS}
uniform int count; uniform vec4 lampAt[MAXL];   // x, y, z, reach
uniform vec4 lampIs[MAXL];                      // colour, haze
uniform sampler2D reach;                        // what is left of each lamp's light: angle across, distance down, one band per lamp
vec3 left(int i, vec2 p, float soft){
  vec2 d=p-lampAt[i].xy; float r=length(d), R=lampAt[i].w; float a=atan(d.y,d.x)/6.2831853+0.5;
  float v=clamp(r/R,0.0,1.0)*${RAYS}.0-0.5; v=clamp(v,0.5,${RAYS}.0-0.5);
  if(lampAt[i].z>1.6) return vec3(1);
  float y=(float(i)*${RAYS}.0+v)/(float(MAXL)*${RAYS}.0);
  float s=soft/max(r,0.6)/6.2831853;
  return (texture(reach,vec2(a,y)).rgb*2.0+texture(reach,vec2(a-s,y)).rgb+texture(reach,vec2(a+s,y)).rgb
    +texture(reach,vec2(a-s*2.1,y)).rgb*0.6+texture(reach,vec2(a+s*2.1,y)).rgb*0.6)/5.2;
}
float fall(float d,float R){ float k=clamp(1.0-pow(d/R,4.0),0.0,1.0); return k*k/(1.0+d*d*0.22); }
`;

export const SHADE_FS = `
in vec2 uv; out vec4 o;
uniform sampler2D albedo, shape, own, field, noise; uniform vec4 fieldBox; uniform vec3 sky, ground; uniform float time;
uniform vec3 mist; // colour of the far air
uniform sampler2D thrown; uniform vec4 castAt; uniform vec2 castIs; // a shadow thrown on the far wall
${CAMERA}
${LAMPS}
float D(float nh,float r){ float a=r*r, a2=a*a, d=nh*nh*(a2-1.0)+1.0; return a2/(3.14159*d*d); }
void main(){
  vec4 A=texture(albedo,uv), S=texture(shape,uv), E=texture(own,uv);
  float z=S.w; vec3 col=E.rgb;
  vec3 c=A.rgb*A.rgb; float metal=E.a;
  if(dot(S.xyz,S.xyz)>0.1){
    vec3 n=normalize(S.xyz); vec2 xy=toWorld(uv,z); vec3 p=vec3(xy,z);
    vec3 eye=normalize(vec3(cam.xy,-EYE)-p);
    float rough=mix(0.85,0.16,A.a); vec3 f0=mix(vec3(0.04),c,metal); vec3 dif=c*(1.0-metal);
    vec2 fu=(xy-fieldBox.xy)/fieldBox.zw; vec2 px=1.0/vec2(textureSize(field,0)); float sd=texture(field,fu).r;
    vec2 g=vec2(texture(field,fu+vec2(px.x*2.0,0)).r-texture(field,fu-vec2(px.x*2.0,0)).r, texture(field,fu+vec2(0,px.y*2.0)).r-texture(field,fu-vec2(0,px.y*2.0)).r);
    // where this point asks for its light: in the open, just outside of the mass it belongs to
    vec2 ask=xy; bool front=z<-0.5; float push=max(0.0,0.22-sd); if(z<2.7&&length(g)>0.001) ask+=normalize(g)*push;
    // corners and walls near a mass keep less of the light that comes from everywhere
    float ao= front? 0.55 : z<2.7 ? clamp(0.35+z*0.0+sd*0.5+0.35,0.35,1.0) : mix(1.0,smoothstep(-1.2,1.6,sd),0.75);
    float up=0.5-0.5*n.y; col+=(dif+f0*0.35)*mix(ground,sky,up)*ao;
    float shade=1.0; if(castIs.x>0.0&&z>6.0&&z<12.0){ vec2 q=(xy-castAt.xy)/castAt.zw; if(abs(q.x-0.5)<0.5&&abs(q.y-0.5)<0.5) shade-=castIs.x*textureLod(thrown,q,castIs.y*5.0).a; col*=mix(1.0,shade,0.8); }
    for(int i=0;i<count;i++){
      vec3 l=vec3(lampAt[i].xy,lampAt[i].z)-p; if(front) l.z=min(l.z,-1.1);
      float d=length(l); if(d>lampAt[i].w) continue; l/=d;
      float nl=dot(n,l); nl=max((nl+0.12)/1.12,0.0); if(nl<=0.0) continue;
      vec3 h=normalize(l+eye); float nh=max(dot(n,h),0.0), vh=max(dot(eye,h),0.0);
      vec3 fr=f0+(1.0-f0)*pow(1.0-vh,5.0);
      // deeper things see more around the masses: their shadow is wider and weaker
      vec3 t=left(i,ask,0.25+max(z,0.0)*0.12);
      col+=lampIs[i].rgb*shade*fall(d,lampAt[i].w)*t*nl*(dif*0.9+fr*min(D(nh,rough),6.0)*0.35);
    }
    // the air between the eye and the far wall
    float far=1.0-exp(-max(z-1.0,0.0)*0.035); col=mix(col,mist,far);
  }
  o=vec4(col,1.0);
}`;

/** Dust in the air of the plane where she lives: this is where the beams become visible, with the colours they took from the glass. */
export const AIR_FS = `
in vec2 uv; out vec4 o; uniform sampler2D noise; uniform float time; uniform sampler2D field; uniform vec4 fieldBox;
${CAMERA}
${LAMPS}
void main(){
  vec2 p=toWorld(uv,0.4); vec3 c=vec3(0);
  float dust=texture(noise,p*0.021+vec2(time*0.004,-time*0.006)).a*0.9+texture(noise,p*0.06+vec2(-time*0.007,-time*0.011)).r*0.6;
  dust=smoothstep(0.25,1.25,dust)*1.5+0.25;
  for(int i=0;i<count;i++){ float d=length(vec3(p-lampAt[i].xy,lampAt[i].z*0.6)); if(d>lampAt[i].w) continue;
    c+=lampIs[i].rgb*lampIs[i].a*fall(d,lampAt[i].w)*left(i,p,0.12)*dust; }
  c*=smoothstep(-0.35,0.25,texture(field,(p-fieldBox.xy)/fieldBox.zw).r)*0.93+0.07; o=vec4(c*0.030,1.0);
}`;

/** What the light meets in the plane: walls stop it, glass colours it. */
export const BLOCK_FS = `
in vec2 uv; out vec4 o; uniform sampler2D field; uniform vec4 fieldBox; uniform vec4 box; // the piece of the world this map covers
void main(){ vec2 p=box.xy+uv*box.zw; vec4 f=texture(field,(p-fieldBox.xy)/fieldBox.zw);
  float s=smoothstep(-0.10,0.06,f.r); float g=smoothstep(0.05,-0.05,f.g), w=smoothstep(0.05,-0.05,f.b);
  o=vec4(mix(vec3(1),vec3(0.80,0.93,0.90),g)*mix(vec3(1),vec3(0.72,0.88,0.93),w)*s,1.0); }`;

export const REACH_FS = `
in vec2 uv; out vec4 o; uniform sampler2D block; uniform vec4 box; 
#define MAXL ${MAX_LIGHTS}
uniform vec4 lampAt[MAXL]; uniform int count;
void main(){
  float y=uv.y*float(MAXL); int i=int(y); if(i>=count){ o=vec4(0); return; }
  float k=fract(y)*${RAYS}.0, a=(uv.x-0.5)*6.2831853; vec2 dir=vec2(cos(a),sin(a)); float R=lampAt[i].w, st=R/${RAYS}.0;
  vec3 t=vec3(1); 
  for(float s=0.5;s<k+0.4;s+=0.5){ float r=s*st; if(r<0.3) continue; vec2 p=(lampAt[i].xy+dir*r-box.xy)/box.zw;
    t*=pow(texture(block,p).rgb,vec3(st*2.2)); if(t.r+t.g+t.b<0.01) break; }
  o=vec4(t,1.0);
}`;
