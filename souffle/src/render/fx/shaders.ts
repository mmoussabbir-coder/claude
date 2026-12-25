// What can't be a mesh or a tube of glass: things on a model with its own place and heat, what stops the light, flames, rays with dust in them, shards, trembling air, smoke.
import { CAMERA, LAMPS, RAYS, SCENE_FS } from '../shaders/scene';
import { GLASS_OUT, SHINE } from '../shaders/glass';

/** A model uploaded once and drawn anywhere: turned, stretched, and reddened around a point. Its grain stays on it when it moves. */
export const PART_VS = `
in vec3 pos; in vec4 nrm; in vec4 col;
uniform vec3 shift; uniform vec4 turn; // cos, sin, scale x, scale y
uniform vec4 bow;                      // from this height down, bends by so much: x at the end, length, start, twist in depth
out vec3 P; out vec3 L; out vec3 N; out float glow; flat out vec3 C; flat out int M;
${CAMERA}
void main(){
  L=pos; vec3 q=pos*vec3(turn.zw,1.0); vec3 n=nrm.xyz/vec3(turn.zw,1.0);
  if(bow.y>0.0){ float k=clamp((q.y-bow.z)/bow.y,0.0,1.4); q.x+=bow.x*k*k; q.z+=bow.w*k*k; n.y-=n.x*bow.x*2.0*k/bow.y; }
  P=vec3(q.x*turn.x-q.y*turn.y,q.x*turn.y+q.y*turn.x,q.z)+shift;
  N=vec3(n.x*turn.x-n.y*turn.y,n.x*turn.y+n.y*turn.x,n.z);
  glow=max(nrm.w,0.0); C=col.rgb/255.0; M=int(col.a+0.5);
  gl_Position=project(P);
}`;
/** The same matters as the rest of the room, plus heat: iron goes black, dull red, cherry, orange, from where it is hot outward. */
export const PART_FS = SCENE_FS.replace('void main(){', 'void matter(){') + `
uniform vec4 hot;     // where (in the model), how far, how much
uniform float lit;    // strength of its own light, for what is lit and unlit
void main(){
  matter(); light.rgb*=lit;
  if(hot.w>0.0){
    float d=length(L.xy-hot.xy)/max(hot.z,0.01), h=hot.w*exp(-d*d*1.2);
    vec4 g=texture(noise,L.xy*0.21), g2=texture(noise,L.xy*0.8+L.z*0.3);
    h*=0.82+0.36*g.g; h-=smoothstep(0.55,0.8,g2.r)*0.10*step(h,0.9);      // flakes of scale stay darker
    h=clamp(h,0.0,1.1);
    float skin=0.55+0.45*clamp(-normalize(N).z,0.0,1.0);
    light.rgb+=(vec3(1.0,0.10,0.012)*pow(h,2.2)*2.4+vec3(1.0,0.36,0.05)*pow(h,5.0)*4.2+vec3(1.0,0.75,0.4)*pow(h,14.0)*4.0)*skin;
    albedo.rgb*=1.0-0.5*min(h,1.0); albedo.a*=1.0-0.6*min(h,1.0);
  }
}`;

/** One quad per instance; four vec4 each. */
const FLOCK = `layout(location=0) in vec4 i0; layout(location=1) in vec4 i1; layout(location=2) in vec4 i2; layout(location=3) in vec4 i3;
vec2 corner(){ return vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); }`;

/** Iron stops the light too: thick lines and boxes, drawn into the map of what the light meets. */
export const SHADE_VS = `${FLOCK}
uniform vec4 box; out vec2 p; flat out vec4 A; flat out vec4 B;
void main(){ vec2 c=corner()*2.0-1.0; A=i0; B=i1; vec2 lo=min(i0.xy,i0.zw)-i1.x-0.1, hi=max(i0.xy,i0.zw)+i1.x+0.1; p=mix(lo,hi,c*0.5+0.5); gl_Position=vec4((p-box.xy)/box.zw*2.0-1.0,0,1); }`;
export const SHADE_BLOCK_FS = `
in vec2 p; flat in vec4 A; flat in vec4 B; out vec4 o;
void main(){ float d;
  if(B.z>0.5){ vec2 lo=min(A.xy,A.zw), hi=max(A.xy,A.zw); vec2 q=abs(p-(lo+hi)*0.5)-(hi-lo)*0.5; d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-B.x; }
  else { vec2 l=A.zw-A.xy, q=p-A.xy; float t=clamp(dot(q,l)/max(dot(l,l),1e-5),0.0,1.0); d=length(q-l*t)-B.x; }
  o=vec4(vec3(1.0-B.y*smoothstep(0.05,-0.05,d)),1.0); }`;

/**
 * Fire. Not a sprite: a handful of tongues rooted in the coals, each a hollow sheet of burning gas that rises, thins, tears off at the tip.
 * How much light comes out of a hollow tongue along the line of sight is known exactly, so there is nothing to march through.
 * i0: x, y of the coals, depth, seed. i1: half width of the bed, height, power, wind. i2: colour of the fire, how many tongues.
 */
export const FLAME_VS = `${FLOCK}
out vec2 W; out vec2 S; flat out vec4 A; flat out vec4 B; flat out vec4 C;
${CAMERA}
void main(){ vec2 c=corner(); A=i0; B=i1; C=i2; W=vec2(i0.x+(c.x*2.0-1.0)*(i1.x*1.9+abs(i1.w)*i1.y)+i1.w*i1.y*0.4, i0.y+0.22-c.y*(i1.y*1.55+0.22)); gl_Position=project(vec3(W,i0.z)); S=gl_Position.xy/gl_Position.w*0.5+0.5; }`;
export const FLAME_FS = `
in vec2 W; in vec2 S; flat in vec4 A; flat in vec4 B; flat in vec4 C; out vec4 o;
uniform sampler2D noise, shape; uniform float time;
float h1(float n){ return fract(sin(n*91.7)*4375.85); }
void main(){
  float w=B.x, H=B.y, up=A.y-W.y, x=W.x-A.x; vec4 G=texture(shape,S); float deep=dot(G.xyz,G.xyz)>0.1?G.w:99.0;
  float n=max(C.w,1.0); vec3 sum=vec3(0);
  // one slow swing for the whole fire, and the small quick curls that run up it
  float v=up/H; float sway=(texture(noise,vec2(A.w*0.17+time*0.021,up*0.045-time*0.16)).r-0.5)*0.9;
  for(float i=0.0;i<n;i++){
    float s=A.w*7.31+i*3.17, a=h1(s), b=h1(s+1.7), c=h1(s+4.1);
    float root=n<1.5?0.0:((i+0.5)/n*2.0-1.0)*0.80+(a-0.5)*0.25; float z=A.z+(b-0.5)*w*1.5;
    float seen=smoothstep(-0.06,0.10,deep-z); if(seen<=0.0) continue;
    // its life: it climbs, holds, gives up, and starts again from the coals; the middle ones reach higher
    float T=time*(0.55+0.4*c)+a*9.0, id=floor(T), f=T-id; float grow=smoothstep(0.0,0.34,f), die=smoothstep(0.62,1.0,f);
    float tall=H*(0.50+0.55*h1(s+id*5.3))*(1.0-0.42*root*root)*mix(0.45,1.0,grow)*B.z;
    float lift=die*tall*0.55; float u=(up-lift)/max(tall-lift*0.3,0.05); if(u>1.0||up<-0.2) continue;
    float curl=(texture(noise,vec2(s*0.313,up*0.13/ max(H,0.4)*1.4-time*(0.34+0.1*a))).g-0.5);
    float cx=root*w*mix(1.0,0.42,smoothstep(0.0,1.0,v)) + sway*w*0.75*smoothstep(0.0,0.9,v)*1.4 + curl*w*1.15*smoothstep(0.02,0.7,v) + B.w*up*(0.4+0.8*v);
    float pin=texture(noise,vec2(s*0.71+0.31,up*0.21/max(H,0.4)*1.2-time*0.52)).r;                 // where it narrows, and tears
    float base=lift>0.001?smoothstep(0.0,0.30,u):1.0;
    float prof=pow(clamp(1.0-u,0.0,1.0),0.72)*(0.42+0.95*sqrt(clamp(u+0.04,0.0,1.0)))*base;
    float R=w*(0.30+0.20*b)*prof*(0.45+1.2*pin)-0.05*w*smoothstep(0.35,1.0,u); if(R<=0.004) continue;
    float edge=(texture(noise,vec2(W.x*0.33+s*0.1,W.y*0.33+time*0.75)).g-0.5)*0.34*smoothstep(0.0,0.5,u+0.15);
    float d=abs(x-cx)/R+edge; if(d>1.12) continue;
    float outer=sqrt(max(1.0-d*d,0.0)), k=0.70+0.10*b, di=d/k, inner=di<1.0?sqrt(1.0-di*di)*k:0.0;
    float sheet=(outer-inner*0.86)*2.0, soft=smoothstep(1.02,0.78,d);
    float heat=mix(1.0,0.52,smoothstep(0.0,1.0,u))*(1.0-die*0.45);
    float thick=min(R/(w*0.5),1.3);
    // near the coals the gas is clear and a little blue; it whitens where it burns best, then reddens as it cools
    float low=smoothstep(-0.04,0.24,up/max(H,0.3)+0.04);
    vec3 col=mix(vec3(0.62,0.075,0.006),vec3(1.0,0.30,0.035),heat)*(0.22+1.25*sheet)*mix(0.25,1.0,low);
    col+=vec3(1.0,0.60,0.20)*pow(heat*soft,4.0)*inner*thick*low*1.35;
    col+=vec3(0.05,0.12,0.6)*(1.0-low)*0.10*soft;
    sum+=col*soft*seen*(0.45+0.55*thick)*mix(1.0,0.35,die);
  }
  // several sheets behind each other: brighter, but the eye saturates
  o=vec4(sum*C.rgb*B.z*1.55/(1.0+dot(sum,vec3(0.12))),1.0);
}`;

/** A ray of light one can walk into: a soft shaft with the dust that crosses it. i0: from, to. i1: colour, strength. i2: half width at both ends, seed, split into colours. */
export const RAY_VS = `${FLOCK}
out vec2 W; out vec2 K; flat out vec4 A; flat out vec4 B; flat out vec4 C; flat out vec4 D; out vec2 S;
${CAMERA}
void main(){ vec2 c=corner(); vec2 d=i0.zw-i0.xy; float l=max(length(d),0.001); d/=l; vec2 s=vec2(-d.y,d.x); A=i0;B=i1;C=i2;D=i3;
  float w=max(i2.x,i2.y)*2.6; K=vec2(c.x*(l+0.1)-0.05,(c.y*2.0-1.0)*w); W=i0.xy+d*K.x+s*K.y; K.x/=l; gl_Position=project(vec3(W,i3.x)); S=gl_Position.xy/gl_Position.w*0.5+0.5; }`;
export const RAY_FS = `
in vec2 W; in vec2 K; in vec2 S; flat in vec4 A; flat in vec4 B; flat in vec4 C; flat in vec4 D; out vec4 o; uniform sampler2D noise, shape; uniform float time;
void main(){
  vec4 G=texture(shape,S); if(dot(G.xyz,G.xyz)>0.1&&G.w<D.x-0.12) discard;
  float w=mix(C.x,C.y,clamp(K.x,0.0,1.0)), q=K.y/w, len=length(A.zw-A.xy);
  // a split ray: red on one side, blue on the other
  vec3 e=vec3(q-C.w*0.55,q,q+C.w*0.55); vec3 core=exp(-e*e*e*e*1.4), halo=exp(-e*e*0.55)*0.13;
  float along=K.x*len;
  float mist=texture(noise,W*0.055+vec2(time*0.010,-time*0.016)).a*0.75+texture(noise,W*0.19+vec2(-time*0.02,-time*0.035)).r*0.5;
  float motes=0.0; for(float i=0.0;i<2.0;i++){ vec2 g=W*(3.2+i*2.3)+vec2(time*(0.10-i*0.17),-time*0.13+i*7.7); vec2 id=floor(g), f=fract(g)-0.5; vec4 h=texture(noise,(id+0.5)*vec2(0.0371,0.0613)); vec2 r=f-(h.rg-0.5)*0.9; float tw=0.5+0.5*sin(time*(1.5+h.b*3.0)+h.a*40.0); motes+=smoothstep(0.055,0.0,length(r))*tw*step(0.52,h.b); }
  float ends=smoothstep(0.0,0.02,K.x)*smoothstep(1.0,1.0-min(0.12/len,0.2),K.x);
  vec3 c=(core*(0.34+0.42*mist)+halo*(0.5+mist))+core*motes*2.4; 
  o=vec4(c*B.rgb*B.w*ends*mix(1.0,0.72,K.x),1.0);
}`;

/** Broken glass: flat pieces that turn in space and flash when they face a lamp. i0: middle, size. i1: two angles, seed of its outline, how much is left. i2: colour of the glass, heat. */
export const SHARD_VS = `${FLOCK}
out vec3 P; out vec3 N; out float e; out vec2 q; flat out vec4 T; flat out vec4 J;
${CAMERA}
float h1(float n){ return fract(sin(n*127.1+3.3)*43758.5); }
void main(){ int id=gl_VertexID; float k=float(id-1), n=5.0; vec2 l=vec2(0); e=0.0;
  if(id>0){ float i=mod(k,n), s=i1.z; float a=(i+0.55*h1(s+i))*6.2831853/n, r=0.42+0.75*h1(s*1.7+i*3.1); l=vec2(cos(a),sin(a)*(0.35+0.5*h1(s*2.3)))*r; e=1.0; }
  q=l; l*=i0.w; float cx=cos(i1.x),sx=sin(i1.x),cy=cos(i1.y),sy=sin(i1.y);
  vec3 p=vec3(l.x,l.y*cx,l.y*sx); p=vec3(p.x*cy-p.y*sy,p.x*sy+p.y*cy,p.z);
  vec3 m=vec3(0.0,-sx,cx); m=vec3(m.x*cy-m.y*sy,m.x*sy+m.y*cy,m.z); if(m.z>0.0) m=-m; N=m; P=i0.xyz+p; T=i2; J=i1; gl_Position=project(P); }`;
export const SHARD_FS = `
in vec3 P; in vec3 N; in float e; in vec2 q; flat in vec4 T; flat in vec4 J;
${GLASS_OUT}
${CAMERA}
${LAMPS}
${SHINE}
void main(){
  vec3 n=normalize(N); float rim=smoothstep(0.62,0.97,e), side=1.0-abs(n.z); float a=J.w;
  // a slight curve: it was part of something round
  n=normalize(n+vec3(q*0.35,0.0)); float F; vec3 env=mirror(P,n,0.05,F); vec3 tint=max(T.rgb*T.rgb,vec3(0.01));
  vec3 li=inside(P); vec3 c=env*(F+0.05)+glints(P,n,0.22)*2.2+li*tint*(0.03+0.40*rim+0.10*side)+li*rim*side*0.10;
  if(T.w>0.0) c+=fire(T.w)*(0.35+rim*0.5);
  bend=vec4(-n.xy*0.16*a,min(F,0.8)*a,a); keep=vec4(-log(tint)*(0.10+0.35*rim+0.25*side)*a,0.0); add=vec4(c*a,0.0);
}`;

/** Air that trembles over hot things, and the ripple of a taken drop: they only bend what is behind. i0: middle, depth, strength. i1: half size, seed, 0 air or 1 ring. i2: colour, half width of the ring. */
export const HAZE_VS = `${FLOCK}
out vec2 q; out vec2 W; flat out vec4 A; flat out vec4 B; flat out vec4 C;
${CAMERA}
void main(){ vec2 c=corner()*2.0-1.0; q=c; W=i0.xy+c*i1.xy; A=i0; B=i1; C=i2; gl_Position=project(vec3(W,i0.z)); }`;
export const HAZE_FS = `
in vec2 q; in vec2 W; flat in vec4 A; flat in vec4 B; flat in vec4 C;
${GLASS_OUT}
void main(){ keep=vec4(0); add=vec4(0);
  if(B.w>0.5){ float r=length(q), w=C.w/B.x, d=(r-1.0+w*2.0)/w, m=exp(-d*d); bend=vec4(-normalize(q+1e-4)*d*m*A.w*0.5,0.0,0.01*step(0.02,m)); add=vec4(C.rgb*m*A.w,0.0); return; }
  float m=(1.0-smoothstep(0.35,1.0,abs(q.x)))*smoothstep(1.0,0.55,q.y)*smoothstep(-1.0,0.35,q.y);
  vec4 a=texture(noise,vec2(W.x*0.17+B.z,W.y*0.075+time*0.26)), b=texture(noise,vec2(W.x*0.31-B.z,W.y*0.14+time*0.41));
  bend=vec4((a.rg-0.5+(b.rg-0.5)*0.7)*vec2(0.36,0.20)*m*A.w,0.0,0.01*step(0.01,m));
}`;

/** Smoke and steam, at a quarter of the size: first how much there is, then one look at the lamps for all of it. i0: middle, depth, radius. i1: density, whiteness, seed, own light. i2: turn, stretch. */
export const PUFF_VS = `${FLOCK}
out vec2 q; out vec2 S; flat out vec4 A; flat out vec4 B; flat out vec4 C;
${CAMERA}
void main(){ vec2 c=corner()*2.0-1.0; q=c; A=i0; B=i1; C=i2; float k=cos(i2.x),s=sin(i2.x); vec2 r=c*vec2(i2.y,1.0); vec2 W=i0.xy+vec2(r.x*k-r.y*s,r.x*s+r.y*k)*i0.w; gl_Position=project(vec3(W,i0.z)); S=gl_Position.xy/gl_Position.w*0.5+0.5; }`;
export const PUFF_FS = `
in vec2 q; in vec2 S; flat in vec4 A; flat in vec4 B; flat in vec4 C; out vec4 o; uniform sampler2D noise, shape; uniform float time;
void main(){ float r=dot(q,q); if(r>1.0) discard; vec4 G=texture(shape,S); float deep=dot(G.xyz,G.xyz)>0.1?G.w:99.0;
  vec2 u=q*A.w*0.055+B.z*vec2(0.37,0.71); vec4 n=texture(noise,u+vec2(0.0,time*0.012)), m=texture(noise,u*2.7+n.rg*0.10-vec2(0.0,time*0.02));
  float body=1.0-r; float d=smoothstep(0.02,0.95,body*(0.55+0.75*n.a)+ (m.r-0.55)*0.75*sqrt(r)+ (n.r-0.5)*0.35)*body;
  d*=B.x*clamp((deep-A.z+0.10)*2.2,0.0,1.0); o=vec4(d,d*B.y,d*B.w,d*(A.z+4.0)); }`;
export const MIST_FS = `
in vec2 uv; out vec4 o; uniform sampler2D fog, noise; uniform vec2 px; uniform float time; uniform vec3 sky;
${CAMERA}
${LAMPS}
void main(){
  vec4 f=texture(fog,uv); if(f.r<0.004){ o=vec4(0); return; }
  float z=f.a/f.r-4.0; vec2 p=toWorld(uv,z);
  // where it thins out is where it catches the light
  vec2 g=vec2(texture(fog,uv+vec2(px.x*2.0,0)).r-texture(fog,uv-vec2(px.x*2.0,0)).r,-(texture(fog,uv+vec2(0,px.y*2.0)).r-texture(fog,uv-vec2(0,px.y*2.0)).r)); vec3 n=normalize(vec3(-g*1.6,-0.55));
  vec3 c=sky*0.55; for(int i=0;i<count;i++){ vec3 l=lampAt[i].xyz-vec3(p,z); l.z-=0.7; float d=length(l); if(d>lampAt[i].w) continue; l/=d; float w=0.42+0.58*max(dot(n,l),0.0);
    vec2 q=p-lampAt[i].xy; float a=atan(q.y,q.x)/6.2831853+0.5, v=clamp(clamp(length(q)/lampAt[i].w,0.0,1.0)*${RAYS}.0-0.5,0.5,${RAYS}.0-0.5);
    vec3 t=lampAt[i].z>1.6?vec3(1):texture(reach,vec2(a,(float(i)*${RAYS}.0+v)/(float(MAXL)*${RAYS}.0))).rgb;
    c+=lampIs[i].rgb*fall(d,lampAt[i].w)*t*w*0.30; }
  float white=f.g/f.r; vec3 tone=mix(vec3(0.16,0.13,0.12),vec3(0.86,0.90,0.93),white);
  o=vec4(c*tone+vec3(1.0,0.30,0.06)*f.b/f.r*0.8,1.0-exp(-f.r*1.35));
}`;
/** Smoke over the finished picture, with the small detail that a quarter-size picture can't hold. */
export const VEIL_FS = `
in vec2 uv; out vec4 o; uniform sampler2D mist, noise; uniform vec2 px; uniform float time;
${CAMERA}
void main(){ vec4 a=texture(mist,uv+px*vec2(0.5,0.5)), b=texture(mist,uv-px*vec2(0.5,0.5)), c=texture(mist,uv+px*vec2(-0.5,0.5)), d=texture(mist,uv+px*vec2(0.5,-0.5)); vec4 m=(a+b+c+d)*0.25;
  if(m.a<0.003) discard; vec2 p=toWorld(uv,0.0); vec4 n=texture(noise,p*0.16+vec2(time*0.012,time*0.045)); vec4 k=texture(noise,p*0.45+n.rg*0.15+vec2(0.0,time*0.08));
  float e=clamp(m.a*(1.0+((n.r-0.5)*0.9+(k.g-0.5)*0.55)*(1.0-m.a)*1.6),0.0,1.0); vec3 col=(a.rgb*a.a+b.rgb*b.a+c.rgb*c.a+d.rgb*d.a)/max(a.a+b.a+c.a+d.a,0.001);
  o=vec4(col*e,e); }`;
