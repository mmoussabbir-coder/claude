export const DOWN_FS = `
in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 px; uniform float first;
vec3 s(float x,float y){ vec3 c=min(texture(src,uv+vec2(x,y)*px).rgb,vec3(60.0)); return c; }
float w(vec3 c){ return first>0.5 ? 1.0/(1.0+max(c.r,max(c.g,c.b))*0.5) : 1.0; }
void main(){ vec3 a=s(-1.,-1.),b=s(1.,-1.),c=s(-1.,1.),d=s(1.,1.),e=s(0.,0.),f=s(-2.,0.),g=s(2.,0.),h=s(0.,-2.),i=s(0.,2.);
  float wa=w(a),wb=w(b),wc=w(c),wd=w(d),we=w(e),wf=w(f)*.5,wg=w(g)*.5,wh=w(h)*.5,wi=w(i)*.5;
  o=vec4((a*wa+b*wb+c*wc+d*wd+e*we+f*wf+g*wg+h*wh+i*wi)/(wa+wb+wc+wd+we+wf+wg+wh+wi),1.0); }`;
export const UP_FS = `
in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 px; uniform float gain;
vec3 s(float x,float y){ return texture(src,uv+vec2(x,y)*px).rgb; }
void main(){ o=vec4((s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.0*(s(0.,-1.)+s(0.,1.)+s(-1.,0.)+s(1.,0.))+4.0*s(0.,0.))/16.0*gain,1.0); }`;
export const FILM_FS = `
in vec2 uv; out vec4 o; uniform sampler2D scene, bloom; uniform vec2 size; uniform float time, exposure, fade, bloomed; uniform vec3 warm, cool, veil;
vec3 curve(vec3 x){ // a film curve that keeps the colour of fire instead of burning it to white too soon
  const mat3 A=mat3(0.842,0.0423,0.0424,0.0784,0.878,0.0784,0.0792,0.0792,0.879);
  const mat3 Z=mat3(1.197,-0.0528,-0.0530,-0.098,1.152,-0.098,-0.099,-0.0990,1.151);
  x=A*max(x,vec3(0)); x=clamp((log2(max(x,vec3(1e-10)))+12.47393)/16.5,0.0,1.0);
  vec3 y=x*x, z=y*y; x=15.5*z*y-40.14*z*x+31.96*z-6.868*y*x+0.4298*y+0.1191*x-0.00232;
  float l=dot(x,vec3(0.2126,0.7152,0.0722)); x=pow(max(x,vec3(0)),vec3(1.28)); x=l*0.0+mix(vec3(dot(x,vec3(0.2126,0.7152,0.0722))),x,1.34);
  return pow(max(Z*x,vec3(0)),vec3(1.0)); }
float h(vec2 p){ vec3 q=fract(p.xyx*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 c=uv-0.5; vec3 col=texture(scene,uv).rgb+texture(bloom,uv).rgb*bloomed;
  col*=exposure*(1.0-dot(c,c)*0.55);
  col=curve(col); float l=dot(col,vec3(0.3,0.59,0.11)); col*=mix(cool,warm,smoothstep(0.02,0.55,l));
  col+=(h(uv*size+fract(time)*61.0)-0.5)*0.022*(1.0-l*0.6);
  col=mix(veil,col,fade); o=vec4(col,1.0);
}`;
