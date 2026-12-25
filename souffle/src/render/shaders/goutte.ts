// Goutte: soft balls melted into one skin, seen through from front to back, with the breath and two small bubbles inside.
import { CAMERA, LAMPS } from './scene';
import { GLASS_OUT, SHINE } from './glass';

export const BALLS = 12;

export const GOUTTE_VS = `
uniform vec4 around; out vec2 W; out vec2 S;
${CAMERA}
void main(){ vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)); W=around.xy+c*around.zw; gl_Position=project(vec3(W,0.0)); S=gl_Position.xy*0.5+0.5; }`;

export const GOUTTE_FS = `
in vec2 W; in vec2 S;
${GLASS_OUT}
uniform sampler2D field; uniform vec4 fieldBox;
uniform vec4 ball[${BALLS}]; uniform int balls; uniform float melt; // how much the balls run together
uniform float heat, wall; uniform vec3 tint; uniform vec4 air[4];    // bubbles: x, y, radius, brightness: the breath, the eyes, one more
uniform float crack; uniform float pulse;
uniform vec4 neck; uniform vec2 thread; // the pulled part: from the hold to her, its thickness at the ends and in the middle
${CAMERA}
${LAMPS}
${SHINE}
float body(vec3 p,float f){
  float d=1e3; for(int i=0;i<balls;i++){ float e=length(p-vec3(ball[i].xy,ball[i].z))-ball[i].w; float h=clamp(0.5+0.5*(d-e)/melt,0.0,1.0); d=mix(d,e,h)-melt*h*(1.0-h); }
  if(thread.x>0.0){ vec2 ab=neck.zw-neck.xy; float k=clamp(dot(p.xy-neck.xy,ab)/dot(ab,ab),0.0,1.0); vec2 c=neck.xy+ab*k; c.y+=sin(k*3.14159)*length(ab)*0.035;
    float r=mix(thread.y,thread.x,pow(abs(k*2.0-1.0),2.4)); float e=length(p-vec3(c,0.0))-r; float h=clamp(0.5+0.5*(d-e)/0.12,0.0,1.0); d=mix(d,e,h)-0.12*h*(1.0-h); }
  float w=0.02-f; float h=clamp(0.5+0.5*(d-w)/-0.07,0.0,1.0); return mix(d,w,h)+0.07*h*(1.0-h); // flattened by what it touches
}
vec3 grad(vec3 p,float f,float f1,float f2){ vec2 e=vec2(0.012,0); float d=body(p,f);
  return normalize(vec3(body(p+e.xyy,f1)-d,body(p+e.yxy,f2)-d,body(p+e.yyx,f)-d)); }
void main(){
  vec2 fu=(W-fieldBox.xy)/fieldBox.zw; float f=min(texture(field,fu).r,texture(field,fu).g), f1=min(texture(field,fu+vec2(0.012,0)/fieldBox.zw).r,texture(field,fu+vec2(0.012,0)/fieldBox.zw).g), f2=min(texture(field,fu+vec2(0,0.012)/fieldBox.zw).r,texture(field,fu+vec2(0,0.012)/fieldBox.zw).g);
  bend=keep=add=vec4(0);
  float t=-0.9, m=1e3; bool hit=false;
  for(int i=0;i<26;i++){ float d=body(vec3(W,t),f); m=min(m,d); if(d<0.004){hit=true;break;} t+=d*0.9; if(t>0.9) break; }
  float px=max(fwidth(W.x),fwidth(W.y));
  if(!hit&&m>px) discard;
  float there=hit?1.0:clamp(1.0-m/px,0.0,1.0);
  vec3 p=vec3(W,min(t,0.6)); vec3 n=grad(p,f,f1,f2); if(!hit){ n.z=min(n.z,-0.02); n=normalize(n); }
  float t2=0.9; for(int i=0;i<18;i++){ float d=body(vec3(W,t2),f); if(d<0.006) break; t2-=d*0.9; if(t2<t) break; }
  vec3 pb=vec3(W,max(t2,t)); vec3 nb=grad(pb,f,f1,f2); float th=max(t2-t,0.0);
  // hot: the skin moves, thick and slow
  vec4 w=texture(noise,W*0.13+vec2(0.0,-time*0.03)); n=normalize(n+vec3((w.rg-0.5)*0.22*heat,0.0));
  vec2 off=(-n.xy*0.62+nb.xy*0.0-nb.xy*0.30)*(0.25+th*0.75);
  vec3 od=-log(max(tint*tint,vec3(0.01)))*th*mix(1.15,1.7,heat);
  float F; vec3 env=mirror(p,n,0.0,F); vec3 a=env*F*1.15+glints(p,n,0.04);
  float edge=pow(1.0-clamp(-n.z,0.0,1.0),2.0);
  // cold: a pale light lives in it, so that one always knows where she is
  vec3 pale=mix(vec3(0.55,0.86,1.0),tint,0.35);
  float rimc=pow(1.0-clamp(-n.z,0.0,1.0),3.2);
  a+=(1.0-heat)*pale*(rimc*0.95+0.018+0.05*th*th)*(0.8+pulse*0.6);
  // a long window of light on the shoulder, and its small echo at the foot: what the eye reads as "glass"
  { vec3 q=vec3(-0.46,-0.62,-0.63); float s1=smoothstep(0.955,0.985,dot(n,q))*(0.7+0.3*w.r), s2=smoothstep(0.90,0.99,dot(n,vec3(0.52,0.60,-0.60))); a+=(1.0-heat)*(s1*vec3(0.85,0.95,1.0)*1.25+s2*pale*0.32); }
  // hot: the thicker, the brighter; the skin cools first
  float run=0.82+0.36*w.b*w.a*1.6; { float core=smoothstep(0.05,0.95,th)*clamp(-n.z,0.0,1.0); a+=fire(heat*(0.30+0.56*core)*run)*heat*1.15; }
  a+=heat*vec3(1.0,0.07,0.004)*edge*1.0; { vec3 q=inside(p); a+=q*mix(tint*0.16,vec3(0.02),heat)*(0.2+edge); }
  // seen from the front, bubbles are bent toward the middle: read them through the skin
  vec2 look=W-n.xy*0.10*th;
  for(int i=0;i<4;i++){ if(air[i].z<=0.0) continue;
    vec2 d=look-air[i].xy; float q=length(d)/air[i].z; float aw=px/air[i].z; if(q<1.0+aw){ float k=smoothstep(1.0+aw,1.0-aw,q); vec2 dn=d/air[i].z; float ring=pow(min(q,1.0),5.0);
      if(i==0){ // the breath: a slow turning mist held in a large bubble
        float s=texture(noise,dn*0.055+vec2(time*0.017,-time*0.011)).a*texture(noise,dn*0.12-vec2(time*0.03,0.0)).r*2.6;
        off+=dn*0.12*k*(1.0-heat*0.5); a+=k*(ring*0.40+s*(1.0-q*q)*0.62)*air[i].w*mix(pale,vec3(1.0,0.80,0.45),heat)*(1.0+pulse*0.6); }
      else { // eyes: two clear bubbles, dark when she glows, light when she is clear, with one spark each
        vec3 c=mix(vec3(0.75,0.95,1.0)*1.7,vec3(0.10,0.012,0.0),heat); float spark=smoothstep(0.42,0.20,length(dn-vec2(-0.32,-0.36)));
        a=mix(a,c,k*air[i].w*mix(0.82,0.93,heat)); od*=1.0-k; a+=spark*k*vec3(1.0,0.96,0.9)*2.4*air[i].w; a+=ring*k*vec3(1.0,0.75,0.5)*0.25; F*=1.0-k*0.8; } } }
  // about to break: white lines from inside
  if(crack>0.0){ vec2 q=W*3.1; vec4 h=texture(noise,q*0.06); float l=abs(fract((h.r+h.g*0.5)*5.0)-0.5); a+=smoothstep(0.045*crack,0.0,l)*crack*vec3(0.9,1.0,1.1)*1.3*smoothstep(0.02,0.2,th); }
  bend=vec4(off*there*mix(1.0,0.5,heat),min(F,0.9)*there,there); keep=vec4(od,0.10*heat)*there; add=vec4(a*there,0.0);
}`;
