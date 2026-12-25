// The picture of a miniature film set: one soft key light with its shadow, the light of the sky, what the snow sends back, little lamps, real fluff, a lens close to its subject.
export const COMMON = `
uniform vec4 cam;    // centre x, y, half width, half height
uniform vec3 eye;    // where the lens is; it looks straight ahead, shifted, so that uprights stay upright
uniform float time;
#define NEAR (-eye.z*0.24)
const float FAR=190.0;
vec4 project(vec3 p){ float d=p.z-eye.z, D=-eye.z, w=d/D; vec2 s=(p.xy-eye.xy)+(eye.xy-cam.xy)*w;
  return vec4(s.x/cam.z, -s.y/cam.w, ((FAR+NEAR)/(FAR-NEAR)*d-2.0*FAR*NEAR/(FAR-NEAR))/D, w); }
float depthOf(float zb){ return 2.0*FAR*NEAR/(FAR+NEAR-(zb*2.0-1.0)*(FAR-NEAR)); }
`;
export const VS = `in vec3 pos; in vec3 obj; in vec4 nrm; in vec4 col; ${COMMON}
uniform mat4 sun; uniform float shell; uniform vec2 wind;
out vec3 P, Q, N; out vec4 S; flat out vec4 C; flat out float E;
void main(){ vec3 p=pos; N=normalize(nrm.xyz); C=vec4(col.rgb/255.0,col.a); E=nrm.w;
  bool fluffy=(col.a<0.5||abs(col.a-10.0)<0.5);
  if(shell>0.0){ if(!fluffy||nrm.w<=0.004){ gl_Position=vec4(2.0,2.0,2.0,1.0); P=Q=vec3(0.0); S=vec4(0.0); return; }
    float len=nrm.w*0.5; p+=N*len*shell+vec3(wind.x,0.35,0.0)*len*shell*shell*0.45; }
  P=p; Q=obj; S=sun*vec4(pos+N*0.045,1.0); gl_Position=project(p); }`;
export const SUN_VS = `in vec3 pos; in vec3 obj; in vec4 nrm; in vec4 col; uniform mat4 sun; void main(){ gl_Position=sun*vec4(pos,1.0); if(abs(col.a-6.0)<0.5||abs(col.a-5.0)<0.5) gl_Position=vec4(2.0,2.0,2.0,1.0); }`;
export const SUN_FS = `void main(){}`;

export const FS = `in vec3 P, Q, N; in vec4 S; flat in vec4 C; flat in float E; out vec4 o; ${COMMON}
uniform sampler2D noise; uniform highp sampler2DShadow shade; uniform highp sampler2D shadeRaw;
uniform float shell; uniform vec3 sunDir, sunIs, skyIs, sideIs, bounceIs, mist, mistHigh; uniform float mistNear, mistFar;
uniform int count; uniform vec4 lampAt[16]; uniform vec3 lampIs[16];
uniform vec3 skyTop, skyMid, skyLow; uniform vec4 disc; // where the light is in the painted sky
vec3 lin(vec3 c){ return c*c*(0.3*c+0.7); }
vec4 tri(vec3 q, vec3 n, float f){ vec3 w=abs(n); w=pow(w,vec3(4.0)); w/=w.x+w.y+w.z; return texture(noise,q.zy*f)*w.x+texture(noise,q.xz*f+0.37)*w.y+texture(noise,q.xy*f+0.71)*w.z; }
// a height from the picture itself: enough for fibres, grains and stitches
vec3 bump(vec3 n, float h, float k){ vec3 dx=dFdx(P), dy=dFdy(P); vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); if(abs(det)<1e-12) return n; vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 q=abs(det)*n-k*g; float l=length(q); return l>1e-14?q/l:n; }
float dither(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))); }
float shadow(){ vec3 s=S.xyz*0.5+0.5; if(s.x<0.01||s.y<0.01||s.x>0.99||s.y>0.99||s.z>0.999) return 1.0;
  float a=dither()*6.2832, px=1.0/2048.0, gap=0.0, n=0.0;
  // the further the thing that shades, the softer its edge: a big lamp near a small set
  for(int i=0;i<8;i++){ float r=sqrt((float(i)+0.5)/8.0)*14.0, t=a+float(i)*2.4; float z=texture(shadeRaw,s.xy+vec2(cos(t),sin(t))*r*px).r; if(z<s.z-0.0017){ gap+=s.z-z; n+=1.0; } }
  if(n<0.5) return 1.0; float R=clamp(gap/n*150.0,1.3,13.0), sum=0.0;
  for(int i=0;i<14;i++){ float r=sqrt((float(i)+0.5)/14.0)*R, t=a+float(i)*2.4; sum+=texture(shade,vec3(s.xy+vec2(cos(t),sin(t))*r*px,s.z-0.0016)); } return sum/14.0; }
void main(){
  vec3 c=lin(C.rgb), n=normalize(N), v=normalize(eye-P); int m=int(C.a+0.5); float own=0.0;
  if(m==6){ // a sheet of paper painted by hand behind the set
    float h=clamp((P.y+34.0)/62.0,0.0,1.0); vec2 q=P.xy*0.0105; float b=texture(noise,vec2(q.x*0.45,q.y*2.6)).r-0.5, b2=texture(noise,vec2(q.x*0.9+0.2,q.y*7.0)).g-0.5;
    h=clamp(h+b*0.20+b2*0.06,0.0,1.0); vec3 s=h<0.52?mix(skyTop,skyMid,smoothstep(0.0,0.52,h)):mix(skyMid,skyLow,smoothstep(0.52,0.98,h));
    float d=length(P.xy-disc.xy); s+=skyLow*vec3(1.0,0.75,0.45)*0.22*exp(-d*d/700.0); s=mix(s,vec3(1.25,0.20,0.075)*(1.0+b2*0.25),smoothstep(disc.z,disc.z-0.30,d+b2*0.5)*disc.w);
    s*=1.0+0.10*(texture(noise,P.xy*0.06).b-0.5)+b2*0.10; o=vec4(s,1.0); return; }
  if(m==5){ float e=texture(noise,Q.xy*0.11+Q.z*0.07).r; o=vec4(c*(3.2+2.2*e)*E,1.0); return; }
  float wrap=0.0, gloss=0.0, rough=0.5, fuzz=0.0, scatter=0.0; vec3 tint=vec3(1.0);
  if(m==0||m==10){ // felted wool
    vec4 a=tri(Q,n,0.42), b=tri(Q.yzx*vec3(1.0,1.35,0.8),n,1.25);
    vec3 w1=Q+0.10*(tri(Q,n,0.7).rga-0.5); float s1=tri(w1*vec3(1.0,0.16,1.0),n,2.6).b, s2=tri(w1.yxz*vec3(0.18,1.0,0.6)+0.4,n,2.4).b; float hair=max(smoothstep(0.56,0.80,s1),smoothstep(0.58,0.82,s2)); float h=b.g*0.5+b.b*0.4+a.g*0.5+hair*0.55;
    if(shell>0.0){ float dots=tri(Q,n,1.9).b*0.62+tri(Q.zxy,n,3.6).b*0.38; float keep=0.40+0.36*shell; float cover=smoothstep(-0.035,0.045,dots+0.10*(a.g-0.5)-keep); if(cover<0.05) discard; own=-cover; c*=0.96+0.22*shell+0.16*hair; }
    else { n=bump(n,h,0.06); c*=0.80+0.24*b.g+0.30*hair; }
    c*=mix(0.88,1.12,a.r); c=mix(c,c*vec3(1.10,1.0,0.90),a.a*0.5); wrap=0.42; fuzz=m==10?0.35:0.85; if(m==10) scatter=0.6; }
  else if(m==1){ // salt and baking soda
    vec4 a=tri(Q,n,0.16), b=tri(Q,n,1.6); n=bump(n,a.r*0.30+a.g*0.10+b.b*0.09,0.10); c*=0.95+0.07*b.g; wrap=0.55; scatter=1.0;
    float sp=tri(Q,n,3.4).b; vec3 hv=normalize(v+sunDir); float tw=fract(sp*91.7+dot(floor(P*14.0),vec3(0.71,0.37,0.53))); own=smoothstep(0.80,0.90,sp)*smoothstep(0.93,1.0,tw)*0.9*max(0.0,dot(n,hv)); }
  else if(m==2){ // small planks, stained and brushed
    float g=texture(noise,Q.xy*vec2(0.10,1.15)+Q.z*0.31).g, g2=texture(noise,Q.xy*vec2(0.35,3.6)+Q.z*0.17).b, st=texture(noise,Q.xy*vec2(0.05,0.28)).r;
    c*=mix(0.62,1.18,g)*mix(0.86,1.08,g2)*mix(0.8,1.12,st); n=bump(n,g*0.7+g2*0.4,0.05); wrap=0.08; gloss=0.10; rough=0.45; }
  else if(m==3){ // card
    vec4 a=tri(Q,n,0.55), b=tri(Q,n,2.6); float lay=0.0; if(abs(n.y)<0.5){ lay=sin(Q.y*150.0)*0.5; c*=0.95+0.05*lay; } n=bump(n,b.b*0.6+a.g*0.5,0.035); c*=0.90+0.16*a.r+0.08*(b.g-0.5); wrap=0.15; }
  else if(m==4){ // a row of V, as hands make them
    vec2 k=Q.xy; float cu=fract(k.x)-0.5, row=k.y+abs(cu)*1.05, f=fract(row)-0.5; float px=max(fwidth(k.x),fwidth(k.y)), away=smoothstep(0.10,0.34,px); float st=1.0-smoothstep(0.18,0.5,abs(f)); st*=smoothstep(0.0,0.10,abs(cu))*smoothstep(0.5,0.40,abs(cu));
    st=mix(st,0.62,away); n=bump(n,st*0.9+texture(noise,k*vec2(0.9,0.4)).b*0.25*(1.0-away),0.05); c*=0.42+0.66*st; c*=0.9+0.2*texture(noise,k*0.21).g; wrap=0.35; fuzz=0.7; }
  else if(m==7){ gloss=1.0; rough=0.05; }
  else if(m==8){ float a=tri(Q,n,0.8).r; gloss=0.8; rough=0.28; c*=0.55+0.6*a; }
  else if(m==9){ vec4 a=tri(Q,n,1.1); n=bump(n,a.g*0.5+a.r,0.02); c*=0.78+0.4*a.r; gloss=0.07; rough=0.4; wrap=0.1; }
  float nl=dot(n,sunDir), sh=nl>-wrap?shadow():0.0; float dif=clamp((nl+wrap)/(1.0+wrap),0.0,1.0);
  // light that has gone a little way inside comes out coloured
  vec3 through=mix(vec3(1.0),vec3(1.0,0.93,0.82),scatter*(1.0-dif));
  vec3 L=sunIs*dif*sh*through;
  float up=-n.y*0.5+0.5; vec3 amb=mix(bounceIs,skyIs,up)+sideIs*max(0.0,n.x*0.7-n.z*0.35); L+=amb*(0.62+0.38*up);
  L+=scatter*vec3(0.03,0.07,0.10);
  vec3 r=reflect(-v,n), spec=vec3(0.0); if(gloss>0.0){ vec3 h=normalize(v+sunDir); float pw=2.0/(rough*rough); spec+=sunIs*pow(max(0.0,dot(n,h)),pw)*(pw*0.04+0.12)*sh*gloss; spec+=mix(bounceIs,skyIs*1.6+skyMid*0.6,smoothstep(0.3,-0.4,r.y))*gloss*(0.06+0.5*pow(1.0-max(0.0,dot(n,v)),4.0)); }
  for(int i=0;i<count;i++){ vec3 l=lampAt[i].xyz-P; float d2=dot(l,l), R=lampAt[i].w; if(d2>R*R) continue; float d=sqrt(d2), f=1.0-d/R; f*=f; float q=(dot(n,l/d)+max(wrap,0.12))/(1.0+max(wrap,0.12)); vec3 k=lampIs[i]*f/(0.35+d2*0.22); L+=k*max(0.0,q); if(gloss>0.0) spec+=k*pow(max(0.0,dot(r,l/d)),1.5/(rough*rough))*gloss; }
  float edge=pow(1.0-clamp(dot(n,v),0.0,1.0),2.6); vec3 rim=fuzz*edge*(sunIs*(0.30+0.55*sh)*max(0.0,0.35+0.65*dot(n,sunDir))+amb*0.75);
  vec3 col=c*(L+rim*0.9)+spec+max(0.0,own)*sunIs*sh;
  float dz=P.z; float f=smoothstep(mistNear,mistFar,dz); f=1.0-exp(-f*2.3); col=mix(col,mix(mist,mistHigh,clamp((8.0-P.y)/42.0,0.0,1.0)),f*0.88);
  o=vec4(col,own<0.0?-own:1.0); }`;

export const SCREEN = `out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;
/** Dark in the corners where things meet. */
export const AO_FS = `in vec2 uv; out vec4 o; uniform highp sampler2D deep; ${COMMON}
vec3 at(vec2 u){ float d=depthOf(texture(deep,u).r), w=d/-eye.z; vec2 s=vec2(u.x*2.0-1.0,1.0-u.y*2.0)*cam.zw*w; return vec3(eye.xy+(cam.xy-eye.xy)*w+s,d); }
void main(){ vec3 p=at(uv); if(p.z>70.0){ o=vec4(1.0); return; } vec3 n=normalize(cross(dFdy(p),dFdx(p))); if(n.z>0.0) n=-n;
  float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(0.0671,0.00584))))*6.283, sum=0.0; float R=0.85+p.z*0.012, k=R*(-eye.z)/p.z/cam.z*0.5;
  for(int i=0;i<14;i++){ float r=(float(i)+0.6)/14.0, t=a+float(i)*2.4; vec2 u=uv+vec2(cos(t),sin(t)*cam.z/cam.w)*r*r*k; vec3 d=at(u)-p; float l=length(d)+1e-4; sum+=max(0.0,dot(d,n)/l-0.24)*smoothstep(R*1.6,0.0,l); }
  o=vec4(clamp(1.0-sum/14.0*2.9,0.0,1.0)); }`;
/** Puts the shade in, and measures how far from sharp each point is. */
export const MIX_FS = `in vec2 uv; out vec4 o; uniform sampler2D img, ao; uniform highp sampler2D deep; uniform vec2 focus; uniform vec2 px; ${COMMON}
void main(){ float zb=texture(deep,uv).r, d=depthOf(zb); float a=0.0,w=0.0; for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 u=uv+(vec2(x,y)-0.5)*px*2.0; float e=depthOf(texture(deep,u).r), k=1.0/(0.02+abs(e-d)); a+=texture(ao,u).r*k; w+=k; } a/=w;
  vec3 c=texture(img,uv).rgb*mix(vec3(0.13,0.18,0.24),vec3(1.0),a); float D=-eye.z, off=d-D; float s=off>0.0?max(0.0,off-focus.x)/d*focus.y:min(0.0,off+focus.x*0.6)/d*2.2; c=c.r>=0.0&&c.g>=0.0&&c.b>=0.0?c:vec3(0.0); o=vec4(min(c,vec3(12.0)),clamp(s,-1.0,1.0)); }`;
/** The lens: what is near or far opens into discs. */
export const LENS_FS = `in vec2 uv; out vec4 o; uniform sampler2D img; uniform vec2 px; uniform float open;
void main(){ vec4 c=texture(img,uv); float mine=abs(c.a), a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(0.0671,0.00584))))*6.283; vec3 sum=c.rgb; float w=1.0, near=0.0;
  for(int i=0;i<60;i++){ float r=sqrt((float(i)+0.5)/60.0), t=a+float(i)*2.39996; vec4 s=texture(img,uv+vec2(cos(t),sin(t))*r*open*px); float reach=s.a<0.0?-s.a:min(s.a,mine+0.02); float k=smoothstep(r-0.12,r+0.02,reach); k*=1.0+0.5*max(0.0,dot(s.rgb,vec3(0.33))-1.0); sum+=s.rgb*k; w+=k; if(s.a<0.0) near+=k/60.0; }
  o=vec4(sum/w,clamp(max(mine,near*1.6),0.0,1.0)); }`;
export const DOWN_FS = `in vec2 uv; out vec4 o; uniform sampler2D img; uniform vec2 px; uniform float first; void main(){ vec3 s=texture(img,uv).rgb*4.0; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.0-1.0; s+=texture(img,uv+d*px).rgb; } s/=8.0; if(first>0.5) s=max(vec3(0.0),s-1.25); o=vec4(s,1.0); }`;
export const UP_FS = `in vec2 uv; out vec4 o; uniform sampler2D img; uniform vec2 px; void main(){ vec3 s=vec3(0.0); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.0-1.0; s+=texture(img,uv+d*px).rgb*2.0; s+=texture(img,uv+(i<2?vec2(d.x*2.0,0.0):vec2(0.0,d.x*2.0))*px).rgb; } o=vec4(s/12.0,1.0); }`;
export const LAST_FS = `in vec2 uv; out vec4 o; uniform sampler2D img, soft, glow, noise; uniform float time, fade;
vec3 film(vec3 x){ x=max(vec3(0.0),x*0.80); vec3 a=x*(2.51*x+0.03), b=x*(2.43*x+0.59)+0.14; vec3 c=clamp(a/b,0.0,1.0); return mix(c,vec3(dot(c,vec3(0.3,0.59,0.11))),0.02); }
void main(){ vec4 a=texture(img,uv), b=texture(soft,uv)*0.25; vec2 e=1.35/vec2(textureSize(soft,0)); for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.0-1.0; b+=texture(soft,uv+d*e)*0.125; b+=texture(soft,uv+(i<2?vec2(d.x*1.5,0.0):vec2(0.0,d.x*1.5))*e)*0.0625; } vec3 c=mix(a.rgb,b.rgb,smoothstep(0.02,0.16,b.a)); c+=texture(glow,uv).rgb*0.30;
  vec2 d=uv-0.5; c*=1.0-dot(d,d)*0.55; c=film(c*fade); c=pow(c,vec3(1.0/2.2)); c=mix(c,c*c*(3.0-2.0*c),0.22);
  float g=texture(noise,gl_FragCoord.xy/512.0+fract(vec2(time*7.13,time*3.77))).b-0.5; c+=g*0.035*(1.0-c*0.5); o=vec4(c,1.0); }`;
/** Snow in the air. */
export const FLAKE_VS = `in vec4 at; in vec4 is; ${COMMON} out vec2 q; out vec4 c; void main(){ vec2 k=vec2(float(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4),float(gl_VertexID>=2&&gl_VertexID!=3))*2.0-1.0; q=k; c=is; gl_Position=project(vec3(at.xy+k*at.w,at.z)); }`;
export const FLAKE_FS = `in vec2 q; in vec4 c; out vec4 o; uniform sampler2D noise; void main(){ float d=length(q)+0.35*(texture(noise,q*0.05+c.a*7.0).g-0.5); float a=smoothstep(1.0,0.55,d); if(a<0.01) discard; o=vec4(c.rgb,a*min(1.0,c.a)); }`;
