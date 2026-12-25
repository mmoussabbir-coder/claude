// Glass. Every piece adds what it does to three pictures, in any order: how it bends what is behind, what it keeps of the light, what it adds.
// Then one pass looks at the scene through the sum.
import { CAMERA, LAMPS } from './scene';

export const GLASS_OUT = `
layout(location=0) out vec4 bend;  // offset x, y in tiles; how much it mirrors; how much it is there
layout(location=1) out vec4 keep;  // light kept, per colour; frost
layout(location=2) out vec4 add;   // light added
uniform sampler2D echo;            // the scene, small and soft: what the glass mirrors
uniform sampler2D noise; uniform float time; uniform vec2 screen;
`;

/** Lamps seen on the skin of the glass, front and back, and the room mirrored in it. n points to the eye (z < 0). */
export const SHINE = `
uniform vec2 mine; // the lamp she carries: it lights the others, not herself
vec3 fire(float h){ // colour of glass at a given heat, 0 to 1
  h=clamp(h,0.0,1.0); return vec3(1.0,0.16,0.012)*pow(h,1.5)*2.6+vec3(1.0,0.42,0.05)*pow(h,4.0)*4.5+vec3(1.0,0.80,0.45)*pow(h,12.0)*7.0; }
vec3 mirror(vec3 p, vec3 n, float rough, out float F){
  float c=clamp(-n.z,0.0,1.0); F=0.04+0.96*pow(1.0-c,5.0);
  vec2 su=toScreen(p); vec2 r=vec2(n.x,-n.y)*2.0*c; vec2 at=su+r*vec2(0.30,0.42);
  vec3 env=textureLod(echo,at,1.0+rough*3.0).rgb*(0.35+1.2*(1.0-c));
  return env;
}
// light that wanders inside coloured glass and makes the whole piece glow with its own colour
vec3 inside(vec3 p){ vec3 s=vec3(0); for(int i=0;i<count;i++){ if(distance(lampAt[i].xy,mine)<0.3) continue; float d=length(lampAt[i].xyz-p); if(d<lampAt[i].w) s+=lampIs[i].rgb*fall(d,lampAt[i].w)*left(i,p.xy,0.5); } return s; }
vec3 glints(vec3 p, vec3 n, float rough){
  vec3 s=vec3(0); 
  for(int i=0;i<count;i++){
    if(distance(lampAt[i].xy,mine)<0.3) continue;
    vec3 l=lampAt[i].xyz-p; l.z-=1.6; float d=length(l); if(d>lampAt[i].w) continue; l/=d;
    vec3 t=left(i,p.xy,0.3); if(t.r+t.g+t.b<0.02) continue;
    vec3 h=normalize(l+vec3(0,0,-1)); float a=max(dot(n,h),0.0);
    // the lamp mirrored by the front, then, upside down and softer, by the back
    vec3 m=vec3(-n.x,-n.y,n.z); float b=max(dot(m,h),0.0);
    float q=mix(900.0,60.0,rough);
    float g=pow(a,q)*2.6+pow(a,q*0.12)*0.16+pow(b,q*0.35)*0.8;
    s+=lampIs[i].rgb*fall(d,lampAt[i].w)*t*g;
  }
  return s;
}`;

export const TUBE_VS = `
in vec3 pos; in vec3 dir; in vec4 shape; in vec4 tint; in vec4 more;
out vec3 P; out float s; out float r; out float slope; out float wall; out vec2 ax; out vec4 tnt; out vec4 mor; out float along;
${CAMERA}
void main(){
  vec2 t=dir.xy; float l=length(t); t= l>0.001 ? t/l : vec2(0,1);
  vec2 b=vec2(-t.y,t.x);
  P=pos+vec3(b*shape.x*shape.y,0.0); s=shape.x; r=shape.y; slope=shape.z; wall=shape.w; ax=t; tnt=tint; mor=more; along=dot(pos.xy,t);
  gl_Position=project(P);
}`;

export const TUBE_FS = `
in vec3 P; in float s; in float r; in float slope; in float wall; in vec2 ax; in vec4 tnt; in vec4 mor; in float along;
${GLASS_OUT}
${CAMERA}
${LAMPS}
${SHINE}
void main(){
  float k=clamp(s,-1.0,1.0), fw=max(fwidth(s),0.0001);
  float there=1.0-smoothstep(1.0-fw*1.5,1.0,abs(k)); if(there<=0.0) discard;
  float c=sqrt(max(1.0-k*k,0.0)); vec2 b=vec2(-ax.y,ax.x);
  float ribs=mor.y*255.0, heat=mor.x, frost=mor.z, swirl=mor.w;
  float ph=asin(k); if(ribs>0.5) ph+=0.16*sin(ph*ribs+along*1.4)*smoothstep(1.0,0.8,abs(k));
  vec3 n=normalize(vec3(b*sin(ph)-ax*slope*0.8,-cos(ph)));
  // hand-made: the skin is never quite even
  vec4 w=texture(noise,P.xy*0.11+vec2(r,wall)); n=normalize(n+vec3((w.rg-0.5)*0.10,0.0));
  float full=wall<=0.0?1.0:0.0, ri=r*(1.0-wall);
  float inner=sqrt(max(ri*ri-k*k*r*r,0.0)); float th= full>0.5 ? 2.0*c*r : 2.0*(c*r-inner);
  float len=length(n.xy);
  vec2 off= full>0.5 ? -n.xy*(r*1.5+0.10)*pow(len,1.3) : -n.xy*pow(len,5.0)*(0.25+r*0.45)-n.xy*wall*r*0.35;
  vec3 T=max(tnt.rgb*tnt.rgb,vec3(0.004));
  vec3 od=-log(T)*th*1.7;
  if(swirl>0.0){ float q=sin(ph*1.0+along*7.0); float m=smoothstep(0.55,0.9,q)*swirl; od+=m*0.35; frost=max(frost,m*0.7); }
  float F; vec3 env=mirror(P,n,frost,F);
  vec3 a=env*F*1.1+glints(P,n,frost*0.8+0.08)*(1.0-0.55*frost);
  // the inner skin mirrors too: the second line that makes a bottle a bottle
  if(full<0.5){ float k2=clamp(k*r/ri,-1.0,1.0); if(abs(k*r)<ri){ float c2=sqrt(1.0-k2*k2); float F2=0.04+0.96*pow(1.0-c2,5.0); a+=env*F2*0.55; F+=F2*0.4; } }
  { vec3 q=inside(P); float e=pow(1.0-c,1.6); a+=q*T*(0.035+0.30*e+0.06*min(th*2.0,1.0))+q*e*e*0.05; }
  if(heat>0.0) a+=fire(heat*(0.72+0.28*c))*(0.25+min(th*1.6,1.0));
  bend=vec4(off*there,min(F,0.95)*there,there); keep=vec4(od,frost)*there; add=vec4(a*there,0.0);
}`;

/** Blocks and panes of glass, and water: all that is cut out of the room's map. */
export const BULK_FS = `
in vec2 uv; uniform sampler2D field; uniform vec4 fieldBox;
${GLASS_OUT}
${CAMERA}
${LAMPS}
${SHINE}
vec3 at(vec2 p){ return texture(field,(p-fieldBox.xy)/fieldBox.zw).rgb; }
void main(){
  vec2 p=toWorld(uv,-0.5); vec3 f=at(p); float px=fwidth(p.x);
  bend=keep=add=vec4(0);
  float g=f.g;
  if(g<px){
    float there=smoothstep(px,-px,g), d=-g; vec2 e=vec2(0.09,0);
    vec2 gr=vec2(at(p+e.xy).g-at(p-e.xy).g,at(p+e.yx).g-at(p-e.yx).g); gr/=max(length(gr),0.001);
    float R=0.30, k=clamp(1.0-d/R,0.0,1.0); vec4 w=texture(noise,p*0.043), w2=texture(noise,p*0.12+0.5);
    vec3 n=normalize(vec3(gr*k*k*1.6+(w.rg-0.5)*0.35+(w2.rg-0.5)*0.12,-1.0));
    float th=0.5+1.3*(1.0-k*k);
    vec2 off=-n.xy*0.75-(w.ba-0.5)*0.55;
    vec3 od=vec3(0.42,0.08,0.13)*th;
    float F; vec3 P=vec3(p,-0.5); vec3 env=mirror(P,n,0.12,F);
    vec3 a=env*(F+0.02)+glints(P,n,0.16)*0.9;
    // bubbles caught when it was poured
    vec2 q=p*1.7; vec2 id=floor(q); vec4 h=texture(noise,(id+0.5)*vec2(0.0471,0.0693)); vec2 c=q-id-0.25-h.rg*0.5; float br=0.03+0.08*h.b*h.b; float bd=length(c)/br;
    if(bd<1.0&&h.a>0.42&&d>0.12){ off+=c/br*0.35; a+=env*pow(bd,6.0)*1.2+vec3(0.02); F+=0.5*pow(bd,8.0); }
    // the edge catches the light of the whole block
    float rim=smoothstep(0.10,0.0,d); vec3 gl=inside(P); a+=gl*vec3(0.35,0.86,0.80)*(0.006+0.16*rim+0.05*k*k)+vec3(0.04,0.10,0.095)*(rim*0.8+0.03);
    bend+=vec4(off,min(F,0.9),1.0)*there; keep+=vec4(od,0.05)*there; add+=vec4(a,0)*there;
  }
  float wd=f.b;
  if(wd<0.6){
    float wave=sin(p.x*2.3+time*1.6)*0.035+sin(p.x*5.1-time*2.3)*0.018+(texture(noise,vec2(p.x*0.09+time*0.02,time*0.03)).r-0.5)*0.12;
    float up=at(p-vec2(0,0.3)).b; float dd=wd; 
    // only the free surface moves
    if(up>wd+0.1) dd+=wave+0.10;
    if(dd<0.0&&f.r>-0.05){
      float t=smoothstep(0.0,-px*1.5,dd); vec4 w=texture(noise,p*vec2(0.05,0.09)+vec2(time*0.016,-time*0.021)), v=texture(noise,p*vec2(0.09,0.05)-vec2(time*0.013,time*0.017));
      vec2 r=(w.rg+v.gr-1.0); float line=smoothstep(-0.12,0.0,dd)*step(wd+0.1,up);
      vec3 P=vec3(p,-0.4); vec3 n=normalize(vec3(r*0.9,-1.0)); float F; vec3 env=mirror(P,n,0.2,F);
      bend+=vec4(r*0.6,0.03+line*0.35,1.0)*t; keep+=vec4(vec3(0.9,0.36,0.27)*(0.35+min(-dd,3.0)*0.5),0.12)*t;
      add+=vec4(env*(0.05+line*0.9)+glints(P,n,0.5)*(0.25+line),0)*t;
    }
  }
  if(bend.w<=0.0) discard;
}`;

export const LOOK_FS = `
in vec2 uv; out vec4 o; uniform sampler2D scene, bend, keep, add, echo; uniform vec4 cam;
void main(){
  vec4 B=texture(bend,uv); vec3 A=texture(add,uv).rgb;
  if(B.w<=0.001){ o=vec4(texture(scene,uv).rgb+A,1.0); return; }
  vec4 K=texture(keep,uv); vec2 d=clamp(B.xy,-2.5,2.5)/(cam.zw*2.0)*vec2(1.0,-1.0);
  // red bends a little less than blue
  vec3 c=vec3(texture(scene,uv+d*0.93).r,texture(scene,uv+d).g,texture(scene,uv+d*1.08).b);
  if(K.a>0.01){ vec3 s=textureLod(echo,uv+d,clamp(K.a*3.0,0.0,3.0)).rgb; c=mix(c,s*1.05,clamp(K.a*1.4,0.0,1.0)); }
  c*=exp(-K.rgb)*(1.0-min(B.z,0.92)*min(B.w,1.0));
  o=vec4(c+A,1.0);
}`;
