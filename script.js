// Animación WebGL original de Cielo estrellado (3).html.
(function(){
  const fragmentSource = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform float uDpr; uniform float uLoop;
#define TAU 6.28318530718

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){float n=hash(p);return vec2(n,hash(p+n+17.3));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}

/* capa de estrellas: puntos de ~1px físico, siempre nítidos */
vec3 stars(vec2 fc,float cell,float dens,float rad,float k,float ph,float mw,float colorful){
  vec2 id=floor(fc/cell); vec2 r=hash2(id+k*13.7);
  float on=step(1.-dens*(1.+2.2*mw),hash(id*1.31+k));
  vec2 ctr=(id+.2+.6*r)*cell;
  vec2 d=fc-ctr; float dd=dot(d,d);
  float b=pow(hash(id+7.7+k),2.2)*.9+.1;
  float tw=.5+.5*sin(TAU*floor(1.+3.*r.x)*ph+TAU*r.y);
  float core=exp(-dd/(rad*rad));
  float halo=exp(-sqrt(dd)/(rad*3.5))*.22*step(1.2,rad);
  vec3 tint=vec3(.86,.9,1.);
  if(colorful>0.){float h=hash(id+3.3); if(h>.93)tint=vec3(1.,.55,.5); else if(h>.86)tint=vec3(.6,1.,.8); else if(h>.6)tint=vec3(.7,.8,1.);}
  return tint*(core+halo)*b*tw*on;
}

vec2 Bz(vec2 a,vec2 b,vec2 c3,vec2 d,float u){float v=1.-u;return v*v*v*a+3.*v*v*u*b+3.*v*u*u*c3+u*u*u*d;}
vec2 Fp(vec2 f,float ws){return vec2((f.x-.5)*ws,.5-f.y);}   /* fracción de pantalla -> escena */

/* cometa que recorre una curva; la cola sigue el camino real que dejó atrás */
vec3 cometP(vec2 c,vec2 P0,vec2 P1,vec2 P2,vec2 P3,float u,float du,float w,vec3 col,float fade,float seed,float ph){
  float cd=1e9,ct=1.,core=0.,mid=0.,halo=0.;
  vec2 prev=Bz(P0,P1,P2,P3,u);
  for(int i=1;i<=22;i++){
    float t1=float(i)/22.;
    vec2 cur=Bz(P0,P1,P2,P3,u-du*t1);
    vec2 ba=cur-prev;
    float h=clamp(dot(c-prev,ba)/dot(ba,ba),0.,1.);
    float d=length(c-prev-ba*h);
    float t=(float(i-1)+h)/22.;
    float fall=pow(1.-t,1.1), ww=w*(1.-.7*t);
    core=max(core,exp(-pow(d/(ww*.3),2.))*fall);
    mid =max(mid ,exp(-pow(d/(ww*1.1),2.))*fall);
    halo=max(halo,exp(-pow(d/(ww*4.5),2.))*fall*.4);
    if(d<cd){cd=d;ct=t;}
    prev=cur;
  }
  vec3 o=vec3(.9,.96,1.)*core*1.1+col*mid*.95+col*halo;
  vec2 g=c*130.+seed; vec2 id=floor(g);
  vec2 f=fract(g)-.5-(hash2(id)-.5)*.6;
  o+=col*exp(-dot(f,f)*34.)*step(.972,hash(id+seed))*exp(-cd/(w*3.))*pow(1.-ct,1.1)*1.4;
  vec2 hp=Bz(P0,P1,P2,P3,u); float r=length(c-hp);
  float pulse=1.+.14*sin(TAU*3.*ph+seed);
  /* cabeza con forma de estrella: núcleo chico + 4 rayos largos + 4 diagonales cortos */
  float an=.25*sin(TAU*ph+seed);
  vec2 hq=c-hp; hq=vec2(cos(an)*hq.x-sin(an)*hq.y,sin(an)*hq.x+cos(an)*hq.y);
  vec2 ah=abs(hq);
  float rays=exp(-ah.x/(w*3.4))*exp(-ah.y/(w*.24))+exp(-ah.y/(w*3.4))*exp(-ah.x/(w*.24));
  vec2 dq=vec2(hq.x+hq.y,hq.x-hq.y)*.7071;
  float diag=(exp(-abs(dq.x)/(w*1.5))*exp(-abs(dq.y)/(w*.2))+exp(-abs(dq.y)/(w*1.5))*exp(-abs(dq.x)/(w*.2)))*.55;
  o+=vec3(1.)*exp(-r*r/(w*w*.3))*1.3*pulse;
  o+=mix(vec3(1.),col,.4)*(rays+diag)*.95*pulse;
  o+=col*exp(-r*r/(w*w*12.))*.32*pulse;
  o+=col*exp(-r/(w*9.))*.1;
  return o*fade;
}

vec4 clouds(vec2 c,vec2 s,float ph,float mw){
  vec2 dr=.16*vec2(cos(TAU*ph),sin(TAU*ph));
  vec2 q=vec2(c.x*6.5,c.y*7.5)+dr+vec2(3.1,1.7);
  vec2 w=vec2(fbm(q+vec2(0.,1.3)),fbm(q+vec2(5.2,2.8)));
  q+=(w-.5)*.85;
  float v=fbm(q);
  float edge=smoothstep(.15,.9,length((s-.5)*vec2(1.,.85))*2.);
  float thr=.6-.1*edge+.14*mw;
  float body=smoothstep(thr,thr+.018,v);
  float l=fbm(q+vec2(-.55,.83)*.07);               /* luz desde arriba a la izquierda */
  float fine=fbm(q*2.6+7.);
  float lit=clamp((v-l)*10.+.3+(fine-.5)*.9,0.,1.);
  float depth=smoothstep(thr,thr+.25,v);
  vec3 cc=mix(vec3(.02,.025,.09),vec3(.09,.1,.27),depth);
  cc=mix(cc,vec3(.5,.52,.9),lit*smoothstep(thr,thr+.08,v)*(.35+.65*edge));
  cc+=vec3(.04,.05,.12)*fine*body;                 /* textura pintada */
  return vec4(cc,body*(.8+.2*edge));
}

void main(){
  vec2 fc=gl_FragCoord.xy/uDpr;
  vec2 c=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec2 s=gl_FragCoord.xy/uRes;
  float ax=uRes.x/uRes.y, ph=uT/uLoop;

  /* cielo */
  vec3 col=mix(vec3(.006,.01,.045),vec3(.015,.03,.14),smoothstep(0.,.5,s.y));
  col=mix(col,vec3(.008,.012,.06),smoothstep(.5,1.,s.y)*.8);

  /* vía láctea */
  vec2 md=normalize(vec2(.42,.9)); vec2 mo=vec2(.02,-.12);
  float dist=abs(dot(c-mo,vec2(-md.y,md.x)));
  float mw=exp(-pow(dist/.2,2.))*(.45+.9*fbm(c*3.5+4.));
  mw*=smoothstep(.22,.62,fbm(c*8.+vec2(9.,2.)))*.8+.35;
  col+=vec3(.1,.14,.4)*mw*.38+vec3(.45,.3,.45)*mw*mw*.06;

  /* estrellas */
  vec3 st=stars(fc,8.,.16,.55,1.,ph,mw,0.)*.7
         +stars(fc,17.,.2,.8,2.,ph,mw,0.)
         +stars(fc,43.,.34,1.15,3.,ph,mw,1.)*1.25;
  vec2 rc=vec2(dot(c,vec2(.85,.5)),dot(c,vec2(-.5,.85)));
  float sk=smoothstep(.56,.82,fbm(vec2(rc.x*1.3,rc.y*9.)+vec2(2.,0.)+.1*vec2(cos(TAU*ph),sin(TAU*ph))))*.2*(1.-mw)*smoothstep(.2,.8,length(s-.5)*1.6);
  vec4 cl=vec4(0.);
  col+=st*(1.-cl.a*.92);

  /* nubes */
  col=mix(col,cl.rgb,cl.a);

  /* cometas: mismas trayectorias que tu GIF (azul y magenta se cruzan y caen por la izquierda) */
  float ws=min(ax,1.1);
  float ep=mix(ph,ph*ph*(3.-2.*ph),.35);
  float u=-.1+1.1*ep;
  float du=mix(.16,.5,smoothstep(0.,.85,ph));          /* las colas se alargan como en el GIF */
  float fd=smoothstep(0.,.08,ph)*(1.-smoothstep(.88,1.,ph));
  vec2 a0=Fp(vec2(.58,-.06),ws),a1=Fp(vec2(.14,.16),ws),a2=Fp(vec2(.40,.50),ws),a3=Fp(vec2(.03,.76),ws);
  vec2 b0=Fp(vec2(.521,.196),ws),b1=Fp(vec2(.159,.567),ws),b2=Fp(vec2(.087,.436),ws),b3=Fp(vec2(.009,.707),ws);
  col+=cometP(c,a0,a1,a2,a3,u+.06,du,.016,vec3(.25,.55,1.),fd,3.,ph);
  col+=cometP(c,b0,b1,b2,b3,u+.02,du*.9,.011,vec3(1.,.3,.7),fd,11.,ph);
  col+=vec3(.05,.1,.25)*cl.a*(fd*exp(-length(c-Bz(a0,a1,a2,a3,u+.06))*2.5)*.9)
      +vec3(.22,.05,.15)*cl.a*(fd*exp(-length(c-Bz(b0,b1,b2,b3,u+.02))*2.5)*.8);

  /* tonos y dither contra el banding */
  col=pow(col,vec3(1.02));
  col+=(hash(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(col,1.);
}
`; 
  var cv=document.getElementById('sky');
  var gl=cv.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:/export/.test(location.search)});
  if(!gl)return;                                 /* sin WebGL: queda el degradado de CSS */
  function sh(t,src){var s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s;}
  var pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(pr);gl.useProgram(pr);
  var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  var U={res:gl.getUniformLocation(pr,'uRes'),t:gl.getUniformLocation(pr,'uT'),dpr:gl.getUniformLocation(pr,'uDpr'),loop:gl.getUniformLocation(pr,'uLoop')};
  var LOOP=8,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var quality=1,MAXPX=3.2e6;

  function size(){
    var d=Math.min(window.devicePixelRatio||1,3)*quality,w=cv.clientWidth,h=cv.clientHeight;
    var k=Math.min(1,Math.sqrt(MAXPX/(w*h*d*d)));d*=k;       /* tope de píxeles para que fluya en celulares */
    cv.width=Math.max(1,Math.round(w*d));cv.height=Math.max(1,Math.round(h*d));
    gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(U.res,cv.width,cv.height);gl.uniform1f(U.dpr,d);gl.uniform1f(U.loop,LOOP);
  }
  function render(t){gl.uniform1f(U.t,t);gl.drawArrays(gl.TRIANGLES,0,3);}
  window.__render=function(t,w,h){cv.style.width=w+'px';cv.style.height=h+'px';quality=1;MAXPX=1e9;size();render(t);};

  var t0=performance.now(),acc=0,n=0,last=t0,paused=false;
  function loop(now){
    if(!paused){
      var dt=now-last;last=now;acc+=dt;n++;
      if(n===45){var avg=acc/n;acc=0;n=0;                      /* calidad adaptable */
        if(avg>26&&quality>.55){quality*=.85;size();}}
      render(((now-t0)/1000)%LOOP);
    }
    requestAnimationFrame(loop);
  }
  addEventListener('resize',function(){size();if(reduce)render(3.2);});
  document.addEventListener('visibilitychange',function(){paused=document.hidden;last=performance.now();});
  size();
  if(reduce){render(3.2);}else if(!/export/.test(location.search)){requestAnimationFrame(loop);}
})();

