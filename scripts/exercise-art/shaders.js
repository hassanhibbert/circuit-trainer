export const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

export const GEO = `#version 300 es
precision highp float; precision highp int;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform vec2 uRes; uniform vec3 uCx,uCy,uCz,uCo; uniform float uScale; uniform float uSex;
uniform vec3 P,W,N,H; uniform mat3 Mp,Mw,Mc,Mh;
uniform vec3 aS[2],aE[2],aH[2],aN[2],aD[2],aB[2]; uniform float aPalm[2];
uniform vec3 lJ[2],lK[2],lA[2],lN[2],lT[2],lU[2];
uniform float uMus[13]; uniform float uArm[2]; uniform float uTop;
uniform int nE; uniform vec4 eA[20],eB[20],eC[20];
int gM; float gPart;

float ell(vec3 p, vec3 r){ float a=length(p/r), b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float rc(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba=b-a; float l2=dot(ba,ba), rr=r1-r2, a2=l2-rr*rr, il2=1./l2;
  vec3 pa=p-a; float y=dot(pa,ba), z=y-l2; vec3 xx=pa*l2-ba*y; float x2=dot(xx,xx), y2=y*y*l2, z2=z*z*l2;
  float k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-r2;
  if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-r1;
  return (sqrt(x2*a2*il2)+y*rr)*il2-r1;
}
float cyl(vec3 p, vec3 a, vec3 b, float r, float rd){
  vec3 ba=normalize(b-a), pa=p-(a+b)*.5; float h=length(b-a)*.5, y=dot(pa,ba);
  vec2 d=vec2(length(pa-ba*y)-r+rd, abs(y)-h+rd); return min(max(d.x,d.y),0.)+length(max(d,0.))-rd;
}
float box(vec3 p, vec3 h, float r){ vec3 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float tt(vec3 p, vec3 a, vec3 b){ vec3 ba=b-a; return clamp(dot(p-a,ba)/dot(ba,ba),0.,1.); }
void put(inout float d, float e, int m, float part){ if(e<d){ d=e; gM=m; gPart=part; } }

float bell(vec3 p, vec3 top, vec3 dn, vec3 ax, float s){
  vec3 q0=p-top; vec3 ay=-dn, az=cross(ax,ay); vec3 q=vec3(dot(q0,ax),dot(q0,ay),dot(q0,az))/s; q.x=abs(q.x);
  float b=length(q-vec3(0.,-.165,0.))-.098; b=max(b,-(q.y+.25));
  float hd=rc(q,vec3(0.),vec3(.05,-.004,0.),.0165,.0165);
  hd=min(hd,rc(q,vec3(.05,-.004,0.),vec3(.066,-.04,0.),.0165,.0165));
  hd=min(hd,rc(q,vec3(.066,-.04,0.),vec3(.056,-.1,0.),.0165,.022));
  return smin(b,hd,.02)*s;
}
float torsoD(vec3 p){
  float f=uSex;
  vec3 q=(p-P)*Mp, w=(p-W)*Mw, c=(p-W)*Mc;
  float d=ell(q-vec3(0.,-.005,-.005), mix(vec3(.148,.115,.098),vec3(.156,.12,.1),f));
  vec3 g=vec3(abs(q.x),q.yz);
  d=smin(d, ell(g-vec3(.065,-.048,-.031), mix(vec3(.074,.08,.062),vec3(.077,.081,.063),f)), .04);
  d=smin(d, ell(w-vec3(0.,.02,.0), mix(vec3(.133,.17,.092),vec3(.112,.17,.08),f)), .07);
  d=smin(d, ell(c-vec3(0.,.215,-.005), mix(vec3(.156,.185,.108),vec3(.13,.175,.094),f)), .07);
  vec3 a=vec3(abs(c.x),c.yz);
  d=smin(d, ell(a-mix(vec3(.105,.2,-.035),vec3(.085,.2,-.03),f), mix(vec3(.066,.13,.06),vec3(.05,.12,.05),f)), .04);
  d=smin(d, mix(ell(a-vec3(.074,.268,.066),vec3(.082,.062,.044)), ell(a-vec3(.06,.24,.062),vec3(.054,.05,.046)), f), mix(.022,.03,f));
  d=smin(d, rc(a,vec3(.03,.43,-.02),vec3(mix(.15,.125,f),.352,-.015),mix(.044,.034,f),mix(.042,.034,f)), .04);
  // centre line and rib edge
  if(c.z>0.||w.z>0.) d+=mix(.0045,.002,f)*exp(-pow(w.x/.011,2.))*smoothstep(-.1,0.,w.y)*smoothstep(.32,.2,c.y);
  if(c.z<0.) d+=.006*exp(-pow(c.x/.016,2.))*smoothstep(.36,.25,c.y);
  if(uSex<.5 && w.z>0.) d+=.0022*(exp(-pow((w.y-.02)/.008,2.))+exp(-pow((w.y-.085)/.008,2.)))*smoothstep(.075,.05,abs(w.x));
  return d;
}
float thighD(vec3 p,int i){
  float g=mix(1.09,.95,uSex); vec3 J=lJ[i],K=lK[i],n=lN[i];
  float d=rc(p,J,K,.084*g,.052*g);
  d=smin(d,rc(p,mix(J,K,.25)+n*.022,mix(J,K,.78)+n*.014,.062*g,.046*g),.03);
  return smin(d,rc(p,mix(J,K,.2)-n*.022,mix(J,K,.7)-n*.016,.06*g,.044*g),.03);
}
float segd(vec3 p, vec3 a, vec3 b){ return length(p-mix(a,b,tt(p,a,b))); }
float legD(vec3 p,int i){
  float g=mix(1.09,.95,uSex); vec3 J=lJ[i],K=lK[i],A=lA[i],n=lN[i];
  vec3 ax=normalize(K-J);
  float d=rc(p,J,K,.084*g,.052*g);
  d=smin(d,rc(p,mix(J,K,.25)+n*.022,mix(J,K,.78)+n*.014,.062*g,.046*g),.03);
  d=smin(d,rc(p,mix(J,K,.2)-n*.022,mix(J,K,.7)-n*.016,.06*g,.044*g),.03);
  float s=rc(p,K,A,.045*g,.031*g);
  vec3 sn=normalize(n-normalize(A-K)*dot(n,normalize(A-K)));
  s=smin(s,rc(p,mix(K,A,.17)-sn*.022,mix(K,A,.45)-sn*.014,.044*g,.034*g),.03);
  return smin(d,s,mix(.05,.008,smoothstep(0.,.2,length(p-K))));
}
float shoeD(vec3 p,int i){
  vec3 A=lA[i],t=lT[i],u=lU[i];
  float d=rc(p,A-u*.032-t*.035,A-u*.045+t*.125,.047,.036);
  d=smin(d,rc(p,A+u*.005,A-u*.03+t*.05,.042,.034),.04);
  return max(d,-(dot(p-A,u)+.08))*.95;
}
float handD(vec3 p,int i){
  vec3 Hh=aH[i],d=aD[i],n=aB[i],s=cross(d,n); vec3 q0=p-Hh; vec3 q=vec3(dot(q0,s),dot(q0,n),dot(q0,d));
  float g=mix(1.,.9,uSex);
  if(aPalm[i]>.5){
    float e=box(q-vec3(0.,0.,.055),vec3(.037,.013,.05)*g,.012);
    float side=q.x; 
    for(int k=0;k<4;k++){ float x=(float(k)-1.5)*.0195; e=smin(e,rc(q,vec3(x,0.,.095),vec3(x*1.25,-.002,.155-abs(float(k)-1.6)*.011),.0105*g,.0085*g),.008); }
    float sd=i==0?-1.:1.;
    e=smin(e,rc(q,vec3(sd*.03,0.,.03),vec3(sd*.062,.0,.085),.013*g,.01*g),.012);
    return e;
  }
  float e=box(q-vec3(0.,0.,.052),vec3(.036,.03,.04)*g,.024);
  return smin(e,rc(q,vec3(.0,.03,.03),vec3(.012,.036,.065),.013,.011),.012);
}
float map(vec3 p){
  float d=1e3; gM=0; gPart=0.;
  float bound=length(p-W)-1.35;
  float T=torsoD(p); float body=T; float arms=1e3, legs=1e3;
  float g=mix(1.,.8,uSex);
  for(int i=0;i<2;i++){
    vec3 S=aS[i],E=aE[i],Hh=aH[i],n=aN[i];
    float u=rc(p,S,E,.05*g,.037*g);
    u=smin(u,length(p-mix(S,E,.08))-.067*g,.04);
    u=smin(u,rc(p,mix(S,E,.36)+n*.016,mix(S,E,.74)+n*.014,.036*g,.031*g),.02);
    u=smin(u,rc(p,mix(S,E,.26)-n*.017,mix(S,E,.66)-n*.012,.038*g,.031*g),.02);
    float f=rc(p,E,Hh,.036*g,.0235*g);
    f=smin(f,rc(p,mix(E,Hh,.14),mix(E,Hh,.42),.041*g,.034*g),.025);
    u=smin(u,f,mix(.03,.004,smoothstep(0.,.13,length(p-E))));
    u=smin(u,handD(p,i),.014);
    float kk=mix(.055,.003,smoothstep(.03,.17,length(p-S)));
    if(u<arms) arms=u;
    float b=smin(body,u,kk);
    if(b<d){ d=b; gM=1; gPart=u<T?2.+float(i):1.; }
    body=min(body,b);
  }
  for(int i=0;i<2;i++){
    float l=legD(p,i);
    float kk=mix(.07,.003,smoothstep(.05,.24,length(p-lJ[i])));
    float b=smin(T,l,kk);
    if(b<d){ d=b; gM=1; gPart=l<T?4.+float(i):1.; }
  }
  float hq; { vec3 h=(p-H)*Mh;
    hq=ell(h-vec3(0.,.018,-.008),vec3(.076,.098,.094));
    hq=smin(hq,ell(h-vec3(0.,-.045,.022),mix(vec3(.056,.066,.064),vec3(.05,.062,.06),uSex)),.045);
    hq=smin(hq,ell(vec3(abs(h.x),h.yz)-vec3(.076,-.005,-.008),vec3(.01,.024,.016)),.008);
    hq=smin(hq,ell(h-vec3(0.,-.012,.084),vec3(.011,.022,.014)),.02);
    float nk=rc(p,N-Mc[1]*.05-Mc[2]*.012,H-Mh[1]*.04-Mh[2]*.02,mix(.056,.042,uSex),mix(.05,.039,uSex));
    float e=smin(hq,nk,.03); float b=smin(e,T,.045);
    if(b<d){ d=b; gM=1; gPart=e<T?6.:1.; }
    float hair=ell(h-vec3(0.,.026,-.014),vec3(.083,.1,.099));
    hair=max(hair,dot(h-vec3(0.,.045,.055),normalize(vec3(0.,-.8,1.))));
    hair=max(hair,-(h.y-.004+max(0.,-h.z-.012)*1.1));
    if(uSex>.5) hair=smin(hair,length(h-vec3(0.,.075,-.105))-.04,.015);
    put(d,hair,6,6.);
  }
  // shorts
  { float s=1e3; vec3 q=(p-P)*Mp;
    float hem=mix(.5,.42,uSex);
    float base=max(T-.007, q.y-.085);
    for(int i=0;i<2;i++){
      float l=thighD(p,i); float kk=mix(.07,.003,smoothstep(.05,.24,length(p-lJ[i])));
      vec3 ax=lK[i]-lJ[i]; float ll=length(ax); float y=dot(p-lJ[i],ax/ll);
      float e=max(min(smin(T,l,kk)-.008, l-.011), y-hem*ll);
      e=max(e,q.y-.085);
      s=min(s,e);
    }
    s=min(s,max(base,-1.));
    // keep the shorts off the shins and arms
    put(d,s,2,1.);
  }
  if(uTop>.5){
    vec3 c=(p-W)*Mc; vec3 a=vec3(abs(c.x),c.yz);
    float t=T-.006;
    t=max(t,-(length(vec3(a.x*1.0,c.y-.46,c.z*.55))-mix(.115,.12,uSex)));
    for(int i=0;i<2;i++) t=max(t,-(length((p-aS[i]))-mix(.083,.074,uSex)));
    t=max(t, c.y-.405);
    if(uTop>1.5) t=max(t,-(c.y-.115)); else { vec3 q=(p-P)*Mp; t=max(t,-(q.y-.0)); t-=.003; }
    put(d,t,3,1.);
  }
  for(int i=0;i<2;i++){ float s=shoeD(p,i); if(s<d){ d=s; gM=dot(p-lA[i],lU[i])<-.058?5:4; gPart=7.+float(i);} }
  for(int i=0;i<nE;i++){
    int ty=int(eA[i].w+.5); vec3 a=eA[i].xyz,b=eB[i].xyz; float e; int m=int(eC[i].w+.5);
    if(ty==0) e=rc(p,a,b,eC[i].x,eC[i].y);
    else if(ty==1) e=cyl(p,a,b,eC[i].x,eC[i].y);
    else if(ty==2){ vec3 q=p-a; float cs=cos(eB[i].w),sn=sin(eB[i].w); q.xz=vec2(cs*q.x-sn*q.z,sn*q.x+cs*q.z); e=box(q,b,eC[i].x); }
    else e=bell(p,a,b,eC[i].xyz,eB[i].w);
    put(d,e,m,20.+float(i));
  }
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0009,-.0009); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float shadow(vec3 p, vec3 l){ float t=.025,r=1.; for(int i=0;i<36;i++){ float h=map(p+l*t); if(h<.0008) return 0.; r=min(r,14.*h/t); t+=clamp(h,.008,.12); if(t>1.6) break; } return clamp(r,0.,1.); }
float ao(vec3 p, vec3 n){ float s=0.,w=1.; for(int i=1;i<=5;i++){ float h=.022*float(i); s+=(h-map(p+n*h))*w; w*=.72; } return clamp(1.-s*5.,0.,1.); }
float band(float x,float a,float b,float s){ return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x); }
float muscle(vec3 p, vec3 n){
  vec3 c=(p-W)*Mc, w=(p-W)*Mw, q=(p-P)*Mp; vec3 nc=n*Mc,nq=n*Mp; float m=0.; int part=int(gPart+.5);
  float tn=smoothstep(.02,.004,torsoD(p)); if(part==1||part==2||part==3){
    m=max(m,uMus[0]*band(c.y,.215,.325,.02)*smoothstep(.0,.35,nc.z)*smoothstep(.165,.135,abs(c.x)));
    m=max(m,uMus[4]*band(c.y,.08,.36,.035)*smoothstep(.05,-.35,nc.z)*smoothstep(.2,.17,abs(c.x)));
    m=max(m,uMus[5]*smoothstep(-.09,-.05,w.y)*smoothstep(.2,.17,c.y)*smoothstep(.1,.45,nc.z)*smoothstep(.095,.07,abs(c.x)));
    m=max(m,uMus[6]*smoothstep(-.09,-.05,w.y)*smoothstep(.18,.14,c.y)*smoothstep(.5,.75,abs(nc.x)));
    m=max(m,uMus[11]*smoothstep(-.07,-.04,w.y)*smoothstep(.15,.1,c.y)*smoothstep(-.1,-.5,nc.z)*smoothstep(.1,.07,abs(c.x)));
  }
  m*=tn;
  if((part==1||part==4||part==5)&&min(length(p-lJ[0]),length(p-lJ[1]))<.2){
    m=max(m,uMus[7]*band(q.y,-.15,.06,.03)*smoothstep(.1,-.35,nq.z));
    m=max(m,uMus[12]*band(q.y,-.12,.03,.03)*smoothstep(.1,.45,nq.z));
  }
  for(int i=0;i<2;i++){
    float t=dot(p-aS[i],aE[i]-aS[i])/dot(aE[i]-aS[i],aE[i]-aS[i]);
    float away=length(p-aS[i]);
    if(part==2+i||away<.1){
      if(length(p-aS[i])<.16) m=max(m,uArm[i]*uMus[1]*smoothstep(.095,.075,length(p-mix(aS[i],aE[i],.1))));
      float f=dot(n,aN[i]);
      float on=uArm[i]>.5&&part==2+i&&segd(p,aS[i],aE[i])<segd(p,aE[i],aH[i])+.004&&segd(p,aS[i],aE[i])<.085?1.:0.;
      m=max(m,on*uMus[2]*band(t,.3,.86,.06)*smoothstep(.0,.4,f));
      m=max(m,on*uMus[3]*band(t,.22,.9,.06)*smoothstep(.0,-.4,f));
    }
    if(part==4+i||part==1){
      vec3 J=lJ[i],K=lK[i],A=lA[i]; float u=dot(p-J,K-J)/dot(K-J,K-J); float f=dot(n,lN[i]);
      float near=smoothstep(.135,.11,segd(p,J,K))*(part==4+i?smoothstep(-.004,.012,segd(p,K,A)-segd(p,J,K)+.012):1.);
      m=max(m,near*uMus[8]*band(u,.16,.9,.07)*smoothstep(-.05,.35,f));
      m=max(m,near*uMus[9]*band(u,.24,.92,.07)*smoothstep(.05,-.35,f));
      float v=dot(p-K,A-K)/dot(A-K,A-K); if(segd(p,K,A)>.075) v=9.;
      if(part==4+i) m=max(m,uMus[10]*band(v,.1,.62,.07)*smoothstep(.1,-.3,f));
    }
  }
  return m;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y*uScale;
  vec3 ro=uCo+uCx*uv.x+uCy*uv.y+uCz*4., rd=-uCz;
  float t=0.; float d=1.; bool hit=false;
  // slab around the scene
  t=max(0.,2.2);
  for(int i=0;i<150;i++){ d=map(ro+rd*t); if(d<.0006){hit=true;break;} t+=d*.86; if(t>6.6) break; }
  float tf=(-ro.y)/rd.y;
  vec3 L=normalize(-uCx*.55+uCy*.85+uCz*.75);
  if(hit && t<tf+.012){
    vec3 p=ro+rd*t; map(p); int m=gM; float part=gPart;
    vec3 n=nrm(p); map(p); gPart=part;
    float mu=(m==1||m==2||m==3)?muscle(p,n):0.;
    o0=vec4(dot(n,uCx),dot(n,uCy),dot(n,uCz),t);
    o1=vec4(float(m)+part*100.,mu,shadow(p+n*.004,L),ao(p,n));
  } else {
    vec3 p=ro+rd*tf; float s=0.; float h=map(p);
    // soft contact shadow plus what sits straight above
    float a=0.; for(int i=0;i<6;i++){ float y=.02+.055*float(i)*float(i)*.6+.03*float(i); a+=max(0.,y*.9+.05-map(p+vec3(0.,y,0.)))/(y*.9+.05)*exp(-y*2.6); }
    o0=vec4(0.,0.,1.,99.); o1=vec4(-1.,smoothstep(.055,.045,map(p+vec3(0.,.05,0.)))  ,clamp(a*.42,0.,1.),1.);
  }
}`;

export const POST = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D g0,g1; uniform vec2 uRes; uniform int uStyle; uniform vec3 uPal[20]; uniform float uPx;
vec4 A(vec2 c){ return texelFetch(g0,ivec2(clamp(c,vec2(0.),uRes-1.)),0);} vec4 B(vec2 c){ return texelFetch(g1,ivec2(clamp(c,vec2(0.),uRes-1.)),0);}
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
float edge(vec2 c, float r, out bool eq){
  vec4 a=A(c),b=B(c); float e=0.; eq=false; float ma=b.x<0.?-1.:mod(b.x,100.);
  for(int i=0;i<16;i++){ float th=float(i)*.3927; vec2 q=c+vec2(cos(th),sin(th))*r; vec4 a2=A(q),b2=B(q); float m2=b2.x<0.?-1.:mod(b2.x,100.);
    float k=0.; bool sa=(ma<0.)!=(m2<0.); if(sa) k=1.;
    else if(ma>=0.){ if(abs(ma-m2)>.5) k=1.; if(abs(a.w-a2.w)>.03+.02*(1.-a.z)/max(a.z,.15)) k=1.; }
    e=max(e,k); }
  return e; }
void main(){
  vec2 c=gl_FragCoord.xy; vec4 a=A(c),b=B(c); int m=b.x<0.?-1:int(mod(b.x,100.)+.5); vec3 n=a.xyz;
  if(uStyle==0){
    if(m<0){ o=vec4(vec3(0.),b.z*.62); return; }
    vec3 col=lin(uPal[m]); vec3 L=normalize(vec3(-.55,.85,.75)), F=normalize(vec3(.8,.1,.6)); vec3 hv=normalize(L+vec3(0.,0.,1.));
    float dif=max(dot(n,L),0.)*mix(.25,1.,b.z), fil=max(dot(n,F),0.), fr=pow(1.-max(n.z,0.),3.);
    float gloss=m>=10&&m<=11||m==16?.5:.13;
    vec3 teal=lin(vec3(0.,.86,.80));
    if(b.y>0.) col=mix(col,teal*(m==1?1.:.72),b.y*(m==1?.95:.8));
    vec3 r=col*(dif*1.0+fil*.2+(.26+.2*n.y)*b.w)*1.0;
    r+=gloss*pow(max(dot(n,hv),0.),m>=10?40.:18.)*b.z;
    r+=fr*vec3(.34,.42,.46)*b.w*(.35+.65*max(n.y*.6+.4,0.));
    r=r/(1.+r*.18); o=vec4(pow(r,vec3(1./2.2)),1.); return;
  }
  if(uStyle==1){
    if(m<0){ o=vec4(0.,0.,0.,b.y*.32); return; }
    vec3 L=normalize(vec3(-.6,.72,.5)); float k=dot(n,L);
    float s=smoothstep(.10,.13,k)*smoothstep(.35,.5,b.z);
    vec3 col=uPal[m]; vec3 sh=col*mix(vec3(.66,.60,.68),vec3(.62,.66,.72),m==1?0.:1.);
    vec3 r=mix(sh,col,s); if(m>=10&&m<20) r=mix(r,min(col*1.35+.05,1.),smoothstep(.93,.945,k)*s);
    bool eq; float e=edge(c,uPx*1.1,eq); vec4 a2=a; 
    // thin dark seam only where one part passes in front of another
    float seam=0.; for(int i=0;i<12;i++){ float th=float(i)*.5236; vec4 q=A(c+vec2(cos(th),sin(th))*uPx*1.6); if(q.w<90. && a.w-q.w>.035) seam=1.; }
    r=mix(r,r*.55,seam); o=vec4(r,1.); return;
  }
  bool eq; float e=edge(c,uPx*1.55,eq);
  if(m<0){ float ln=e; vec3 lc=uPal[0]; float q=0.,sk=0.; for(int i=0;i<16;i++){ float th=float(i)*.3927; vec4 z=B(c+vec2(cos(th),sin(th))*uPx*1.55); if(z.x>0.){ float mm=mod(z.x,100.); q=max(q,mm); if(mm<9.5) sk=1.; } }
    if(sk<.5){ lc=uPal[7]; if((q>9.5&&q<11.5)||(q>14.5&&q<16.5)) lc=uPal[10]; }
    o=vec4(lc,ln); return; }
  vec3 f=uPal[m]; bool e2=m>=10; vec3 lc=e2?uPal[7]:uPal[0];
  if(m==10||m==11||m==15||m==16) { f=uPal[m]; lc=e>.5?mix(f,uPal[9],.75):f; }
  float hatch=0.; if(!e2 && m!=6){ float k=dot(n,normalize(vec3(-.6,.72,.5))); hatch=smoothstep(.02,.0,k)*.0+ (k<.12?1.:0.); f=mix(f,uPal[8],hatch); }
  o=vec4(mix(f,lc,e),1.);
}`;
