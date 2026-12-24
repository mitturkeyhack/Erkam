// ERKAM giriş filmi — gerçek zamanlı 3B: usturlap kilitli kündekâri kapı.
// Bütün hareket tek değere (t, ms) bağlıdır; t müziğin saatidir. Kaynak: uc/film3b.js, esbuild ile paketlenir.
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Group, Mesh, InstancedMesh, Points, BufferGeometry, BufferAttribute, InstancedBufferAttribute, PlaneGeometry, SphereGeometry, BoxGeometry, CylinderGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShaderMaterial, WebGLRenderTarget, DepthTexture, PMREMGenerator, Color, Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, SpotLight, PointLight, FogExp2,
  HalfFloatType, UnsignedByteType, UnsignedIntType, RGBAFormat, DepthFormat, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, ClampToEdgeWrapping, NoToneMapping, LinearSRGBColorSpace, NoColorSpace, ShaderChunk, AdditiveBlending, CustomBlending, NormalBlending, NoBlending, OneFactor, ZeroFactor, SrcAlphaFactor, OneMinusSrcAlphaFactor, AddEquation, DoubleSide, FrontSide, BackSide, PCFShadowMap, DynamicDrawUsage, GLSL3
} from 'three';

import BANT from './m/bant.json';
const V = window.ERKAM_KAPI, PI = Math.PI;
const S = V.sabit, ZB = S.ZB;
const nefes = () => new Promise(r => setTimeout(r, 0));      // hazırlık parça parça: arayüz donmasın
const kis = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), kar = (a, b, k) => a + (b - a) * k, ara = (t, a, b) => kis((t - a) / (b - a));
const yum = q => q * q * (3 - 2 * q), yum5 = q => q * q * q * (q * (q * 6 - 15) + 10), cik = (q, n = 3) => 1 - Math.pow(1 - q, n), gir = (q, n = 3) => Math.pow(q, n);
const gc = q => q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
const mandal = q => { if (q <= 0) return 0; if (q >= 1) return 1; const c = 1.9; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };   // dişli: hafif taşar, oturur

// ---------- veri ----------
async function coz() {
  const h = atob(V.veri), b = new Uint8Array(h.length); for (let i = 0; i < h.length; i++) b[i] = h.charCodeAt(i);
  const a = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), G = {};
  for (const e of V.man) {
    const n = e.n, q = new Uint16Array(a, e.p, n * 3), o = new Int8Array(a, e.q, n * 2), ao = new Uint8Array(a, e.a, n), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), u = e.u !== undefined && new Uint16Array(a, e.u, n * 2);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) P[i * 3 + k] = e.lo[k] + q[k * n + i] / 65535 * e.s[k];
      let x = o[i] / 127, y = o[n + i] / 127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const X = x; x = (1 - Math.abs(y)) * (X >= 0 ? 1 : -1); y = (1 - Math.abs(X)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
      if (u) { U[i * 2] = e.ul[0] + u[i] / 65535 * e.us[0]; U[i * 2 + 1] = e.ul[1] + u[n + i] / 65535 * e.us[1]; } else { U[i * 2] = P[i * 3]; U[i * 2 + 1] = P[i * 3 + 1]; }
    }
    const x = e.b === 16 ? new Uint16Array(a, e.x, e.i) : new Uint32Array(a, e.x, e.i), I = new (n < 65536 ? Uint16Array : Uint32Array)(e.i); let s = 0; for (let i = 0; i < e.i; i++) { const d = x[i]; s += (d >>> 1) ^ -(d & 1); I[i] = s; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('uv', new BufferAttribute(U, 2)); g.setAttribute('ao', new BufferAttribute(Float32Array.from(ao, v => v / 255), 1)); g.setIndex(new BufferAttribute(I, 1)); G[e.ad] = g; g.userData.mal = e.mal;
  }
  return G;
}

// ---------- ekran kartında üretilen dokular ----------
const GURULTU = `
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
vec2 h2(vec2 p){return vec2(h1(p+3.17),h1(p*1.37+71.9))*2.-1.;}
float gn(vec2 p,vec2 per){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);
 return mix(mix(dot(h2(a),f),dot(h2(vec2(b.x,a.y)),f-vec2(1,0)),u.x),mix(dot(h2(vec2(a.x,b.y)),f-vec2(0,1)),dot(h2(b),f-1.),u.x),u.y);}
float fbm(vec2 p,vec2 per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*gn(p,per);p=p*2.+vec2(17.,9.);per*=2.;a*=.5;}return s;}
float fb(vec2 uv,vec2 f,int o){return fbm(uv*f,f,o);}
float hucre(vec2 p,vec2 per){vec2 i=floor(p);float m=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y);vec2 q=g+.5+h2(mod(g,per))*.42-p;m=min(m,dot(q,q));}return sqrt(m);}
`;
const TAM = `out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`;
const DOKU = {
  metal: `float yuk(vec2 u){float s=0.;for(int i=0;i<4;i++){float a=float(i);vec2 f=i==0?vec2(150.,3.):i==1?vec2(4.,170.):i==2?vec2(210.,7.):vec2(9.,240.);float n=gn(u*f+a*13.,f);s+=smoothstep(.34,.62,abs(n))*(.5+.5*h1(floor(u*f*.13)+a));}return s*.35+fb(u,vec2(90.),2)*.35;}
   void main(){float e=1./900.;float h=yuk(vUv),x=yuk(vUv+vec2(e,0.)),y=yuk(vUv+vec2(0.,e));vec2 n=vec2(h-x,h-y)*.55;float leke=fb(vUv,vec2(5.),5)*.5+.5,parmak=smoothstep(.15,.5,fb(vUv+.3,vec2(11.),4));
   c=vec4(n*.5+.5,clamp(leke*.75+parmak*.35,0.,1.),smoothstep(.42,.75,fb(vUv+.7,vec2(7.),5)*.5+.5));}`,
  ahsap: `float damar(vec2 u,out float koyu){vec2 q=u;q.x+=.018*sin(u.y*6.2832+3.*fb(u,vec2(2.,1.),3))+.05*fb(u,vec2(3.,1.),4);float k=q.x*9.+2.2*fb(vec2(q.x,u.y),vec2(4.,2.),4);float h=fract(k);float yl=smoothstep(0.,.75,h)*(1.-smoothstep(.86,1.,h));
    float lif=fb(vec2(q.x,u.y),vec2(120.,3.),3)*.6+fb(vec2(q.x,u.y),vec2(260.,9.),2)*.4;koyu=yl*.62+lif*.9+fb(u,vec2(3.),4)*.55;return lif;}
   float goz(vec2 u){vec2 f=vec2(190.,14.);vec2 q=u*f;q.x+=.4*sin(q.y);float n=gn(q,f);return smoothstep(.34,.5,n);}
   float yuk(vec2 u){float k;float l=damar(u,k);return l*.5+k*.25-goz(u)*.9;}
   void main(){float k;damar(vUv,k);float g=goz(vUv);vec3 a=vec3(.030,.0125,.0062),b=vec3(.105,.046,.020),d=vec3(.215,.105,.047);float m=clamp(k*.72+.42,0.,1.);vec3 r=mix(a,b,smoothstep(.05,.55,m));r=mix(r,d,smoothstep(.55,1.05,m)*.85);r*=1.-.62*g;r*=.86+.28*(fb(vUv,vec2(2.),3)+.5);
    if(kip==0)c=vec4(pow(r,vec3(1./2.2)),clamp(.46+.22*(1.-m)+.25*g,0.,1.));else{float e=1./1024.;float h=yuk(vUv);c=vec4(vec2(h-yuk(vUv+vec2(e,0.)),h-yuk(vUv+vec2(0.,e)))*.9*.5+.5,1.-g,1.);}}`,
  tas: `float catlak(vec2 u){float n=abs(fb(u+.02*fb(u,vec2(9.),3),vec2(3.),5));return 1.-smoothstep(.0,.012,n);}
   float yuk(vec2 u){float p=(1.-smoothstep(.08,.30,hucre(u*46.,vec2(46.))))*step(.55,h1(mod(floor(u*46.),46.)));return fb(u,vec2(6.),6)*1.1+fb(u,vec2(70.),3)*.32-p*.30-catlak(u)*.22;}
   void main(){float h=yuk(vUv);float l=fb(vUv+.4,vec2(3.),5)+.5,s=fb(vUv,vec2(8.),5)+.5;vec3 r=mix(vec3(.155,.135,.108),vec3(.36,.315,.25),smoothstep(.25,.8,l));r=mix(r,vec3(.23,.165,.10),smoothstep(.55,.85,s)*.45);r*=.72+.5*clamp(h*.9+.5,0.,1.);r*=1.-.5*catlak(vUv);
    if(kip==0)c=vec4(pow(r,vec3(1./2.2)),clamp(.80-.12*l,0.,1.));else{float e=1./1024.;c=vec4(vec2(h-yuk(vUv+vec2(e,0.)),h-yuk(vUv+vec2(0.,e)))*3.4*.5+.5,smoothstep(.35,.7,fb(vUv+.8,vec2(2.),5)+.5),1.);}}`
};

export async function kur(tuval, sec = {}) {
  const O = sec.olcu || 2296.08, V4 = O / 4;
  const R = new WebGLRenderer({ canvas: tuval, alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!sec.sakla });
  const gl = R.getContext(); R.toneMapping = NoToneMapping; R.outputColorSpace = LinearSRGBColorSpace; R.autoClear = false; R.setPixelRatio(1); R.info.autoReset = true;
  const kalite = Object.assign({ doku: 1024, golge: 1024, ornek: 4, alan: true, isin: true }, sec.kalite);
  const sahne = new Scene(), kam = new PerspectiveCamera(30, 1, .05, 60); sahne.fog = new FogExp2(0x010705, .03);
  const tamG = new PlaneGeometry(1, 1), tamK = new OrthographicCamera(-.5, .5, .5, -.5, 0, 1), tamM = new Mesh(tamG); tamM.frustumCulled = false; const tamS = new Scene(); tamS.add(tamM);
  const ciz = (m, h) => { tamM.material = m; R.setRenderTarget(h || null); R.render(tamS, tamK); };
  const govde = (frag, u, ek = {}) => new ShaderMaterial(Object.assign({ glslVersion: GLSL3, vertexShader: TAM, fragmentShader: 'precision highp float;in vec2 vUv;layout(location=0) out vec4 c;' + frag, uniforms: u, depthTest: false, depthWrite: false, blending: NoBlending }, ek));
  const doku = (frag, kip = 0, w = kalite.doku) => {
    const h = new WebGLRenderTarget(w, w, { format: RGBAFormat, type: UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: Math.min(8, R.capabilities.getMaxAnisotropy()), colorSpace: NoColorSpace });
    const m = govde(GURULTU + 'uniform int kip;' + frag, { kip: { value: kip } }); ciz(m, h); m.dispose(); return h.texture;
  };
  if (!sec.zorla) {                                       // yavaş ekran kartı en başta, küçük bir parçayla anlaşılır
    const son = new Uint8Array(4), olc = () => { const t0 = performance.now(), d = doku(DOKU.metal, 0, 256); R.setRenderTarget(null); gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, son); d.dispose(); return performance.now() - t0; };
    olc(); await nefes(); const ms = Math.min(olc(), olc()); if (ms > 45) { R.dispose(); R.forceContextLoss(); throw new Error('ekran kartı yavaş: ' + ms); } await nefes();
  }
  const D = {}; for (const [k, f, n] of [['metal', 'metal', 0], ['ahsap', 'ahsap', 0], ['ahsapN', 'ahsap', 1], ['tas', 'tas', 0], ['tasN', 'tas', 1]]) { D[k] = doku(DOKU[f], n, k === 'metal' ? 1024 : kalite.doku);
    await nefes(); }
  const G = await coz(); await nefes();

  // ---------- ortam ışığı: karanlık stüdyo, birkaç yumuşak ışık kutusu ----------
  const pm = new PMREMGenerator(R);
  function ortam(kutular, zemin, lob = [], ince = false) {
    const s = new Scene(), at = []; const L = lob.map(([y, k, r]) => { const v = new Vector3(...y).normalize(); return `r+=vec3(${r.map(x => x.toFixed(3))})*exp(${k.toFixed(2)}*(dot(d,vec3(${[v.x, v.y, v.z].map(x => x.toFixed(4))}))-1.));`; }).join('');
    const kur1 = new Mesh(new SphereGeometry(15, 48, 32), new ShaderMaterial({ glslVersion: GLSL3, side: BackSide, depthWrite: false, vertexShader: 'out vec3 y;void main(){y=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;in vec3 y;out vec4 c;void main(){vec3 d=normalize(y);vec3 r=vec3(${zemin.map(x => x.toFixed(4))});${L}c=vec4(r,1.);}` })); s.add(kur1); at.push(kur1);
    for (const [yer, boy, renk] of kutular) { const m = new Mesh(new PlaneGeometry(boy[0], boy[1]), new MeshBasicMaterial({ color: new Color(...renk), side: DoubleSide })); m.position.set(...yer); m.lookAt(0, 0, 0); s.add(m); at.push(m); }
    const t = pm.fromScene(s, .012, .1, 40, { size: ince ? 256 : 128 }).texture; at.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); return t;
  }
  const ORT = {}, ORTF = {
    gece: () => ortam([[[-6, 1.5, 5], [.55, 9], [30, 26, 19.5]], [[7.5, -1, .6], [.30, 8], [2, 11, 7.5]], [[0, 8, 2], [6, .45], [20, 15, 9]]], [.004, .0045, .0035],
      [[[-.62, .42, 1.1], 16, [2.6, 1.95, 1.25]], [[.55, -.62, .9], 14, [.55, .27, .09]], [[1.4, -.2, .1], 16, [.02, .16, .10]]]),
    makro: () => ortam([[[-3.2, 4.5, 4.2], [.45, 9], [40, 35, 27]], [[4.6, 2.4, 3.4], [.30, 8], [16, 13, 9]], [[7, -1.5, 1.5], [.5, 9], [2, 17, 11]], [[0, -7, 3], [7, .35], [15, 7.5, 2.2]], [[-1, 8, 1], [8, .5], [14, 13, 11]]], [.0035, .0055, .0048],
      [[[-.6, .75, .7], 22, [1.5, 1.2, .85]], [[.85, .5, .5], 24, [.30, .24, .15]], [[.9, -.5, .3], 14, [.03, .30, .19]]], true),
    altin: () => ortam([[[-4.5, 3.5, 4.5], [.8, 7], [34, 30, 23]], [[5, 2, 2.5], [.5, 8], [20, 16, 10]], [[0, 8, 2], [7, .7], [20, 17, 12]], [[1, -7, 3], [6, .6], [12, 6, 2]]], [.02, .013, .006],
      [[[-.6, .6, 1.], 9, [2.0, 1.5, .95]], [[.9, .1, .8], 12, [.55, .34, .14]], [[.3, -.9, .6], 9, [.75, .32, .08]]]),
    sahne: () => ortam([[[-5.4, 4.2, 5.5], [.7, 7], [34, 31, 26]], [[7, 1.5, 2.5], [.7, 9], [2.4, 19, 12]], [[2.5, 7.5, -1], [7, .8], [22, 18, 12]], [[-8, -1.5, 1], [.5, 7], [9, 13, 14]]], [.006, .011, .010],
      [[[-.62, .52, 1.], 13, [3.4, 2.9, 2.25]], [[.75, -.85, .9], 10, [1.15, .46, .13]], [[1.1, .25, .5], 9, [.10, .66, .40]]], true)
  };
  for (const k in ORTF) { ORT[k] = ORTF[k](); await nefes(); }
  const ORTK = { altin: 1, altinduz: 1, amblem: 1, yildiz: 1.05, bronz: .9, mine: .85, ahsap: .30, ahsapkoyu: .15, tas: .20, zemin: .42, cevher: .8 };
  const ortDon = new Euler();
  function ortamAyar(o, g, am = 1) { for (const k in M) { const m = M[k], ab = k === 'amblem' || k === 'yildiz', h = am > 1 && ab ? ORT.altin : o; if (m.envMap !== h) m.envMap = h; m.envMapIntensity = g * ORTK[k] * (k === 'amblem' || k === 'yildiz' ? am : 1); m.envMapRotation.copy(ortDon); } }


  // ---------- malzemeler ----------
  const U = { isik: { value: 1 }, metalD: { value: D.metal }, kapiU: { value: new Vector4(0, 0, 0, 0) }, halkaI: { value: new Vector4(0, 0, 0, 0) } };
  const ZEMIN = `
    float pz=max(0.,vDn.z),lx=abs(vDn.x)*1.5/(pz+1.5),py=.02+.16*pz;float yol2=(1.-smoothstep(kapiU.x-py*.25,kapiU.x+py,lx))*kapiU.y*smoothstep(-.4,.1,vDn.z);
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.62,.26)*yol2*5.*smoothstep(0.,.12,kapiU.x)/(1.+pz*pz*.22);
    vec3 gv=normalize(vDn-cameraPosition);vec3 gn=normalize(vec3((tn.r-.5)*.22,1.,(tn.g-.5)*.22));vec3 gr=reflect(gv,gn);
    if(gr.z<-.02&&vDn.z>0.){vec3 gh=vDn-gr*(vDn.z-.08)/gr.z;float gd=distance(gh,vDn),bl=.03+gd*.055*(1.-su)+gd*.018;float fr=.035+.965*pow(1.-max(0.,dot(-gv,gn)),5.);float r2=length(gh.xy);
     float dsk=1.-smoothstep(1.02-bl,1.05+bl,r2),hlk=smoothstep(.62-bl,.66+bl,r2)*dsk;float tht=(1.-smoothstep(1.46-bl,1.5+bl,abs(gh.x)))*step(gh.y,3.2);
     vec3 yn=vec3(.055,.026,.012)*tht*kapiU.z+vec3(1.,.62,.24)*(hlk*.95+dsk*.10)*kapiU.z*(1.-smoothstep(.02,.5,kapiU.x))+vec3(1.,.50,.14)*hlk*halkaI.z*2.2*(1.-smoothstep(.02,.5,kapiU.x));
     yn+=vec3(1.,.80,.52)*(1.-smoothstep(kapiU.x-bl,kapiU.x+bl,abs(gh.x)))*smoothstep(0.,.02,kapiU.x)*kapiU.y*7.*(1.-smoothstep(2.2,2.9,gh.y));
     reflectedLight.indirectSpecular+=yn*fr*mix(.55,3.2,su);}`;
  const ISIKLAR = ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if(directLight.color.r+directLight.color.g+directLight.color.b>2e-4)RE_Direct( directLight,');
  function isle(m, tur) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tMetal: U.metalD, halkaI: U.halkaI, kapiU: U.kapiU, tN2: { value: tur.n || null }, tA2: { value: tur.a || null } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao;varying float vAo;varying vec3 vYer;varying vec2 vU2;varying vec3 vRd;varying vec3 vDn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vYer=position;vU2=uv;vRd=mat3(modelViewMatrix)*vec3(position.xy,0.);vDn=(modelMatrix*vec4(position,1.)).xyz;');
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;varying vec3 vYer;varying vec2 vU2;varying vec3 vRd;varying vec3 vDn;uniform vec4 halkaI,kapiU;uniform sampler2D tMetal,tN2,tA2;\nvec3 egN(vec3 n,vec2 d,vec3 yer,vec2 u){vec3 a=dFdx(yer),b=dFdy(yer);vec2 s=dFdx(u),t=dFdy(u);vec3 p=cross(b,n),q=cross(n,a);vec3 T=p*s.x+q*t.x,B=p*s.y+q*t.y;float k=max(dot(T,T),dot(B,B));k=k==0.?0.:inversesqrt(k);return normalize(n+T*k*d.x+B*k*d.y);}');
      if (tur.tip === 'metal') f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          vec4 mt=texture2D(tMetal,vYer.xy*${(tur.olcek || 1.15).toFixed(2)}+vYer.z*.7);${tur.torna ? `vec2 tk=vYer.xy;float tr=length(tk);float tv=tr*${tur.torna === 2 ? '900.' : '520.'};float tz=1.-smoothstep(.35,1.4,fwidth(tv));float tn1=(texture2D(tMetal,vec2(tr*9.1,.37)).b-.5)+(texture2D(tMetal,vec2(tr*41.7,.71)).b-.5);${tur.torna === 1 ? 'float ol=exp(-pow((tr-.8585)/.0016,2.))*(tr-.8585)/.0016+exp(-pow((tr-.9695)/.0016,2.))*(tr-.9695)/.0016;' : 'float ol=0.;'}float tgr=(sin(tv)*.35+sin(tv*2.71+1.3)*.35+tn1*1.6)*tz;` : ''}float kir=1.-smoothstep(.12,.62,vAo);roughnessFactor=clamp(roughnessFactor*(.62+.85*mt.b)+kir*.22+mt.a*${(tur.pas || .1).toFixed(2)},.06,1.);diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.27,.20),clamp(kir*.85+mt.a*${(tur.pas || .1).toFixed(2)},0.,1.));`)
        .replace('#include <normal_fragment_maps>', `normal=egN(normal,(mt.rg-.5)*${(tur.cizik || .16).toFixed(3)}${tur.torna ? '+tk/max(tr,1e-3)*(tgr*.050-ol*1.1)' : ''},-vViewPosition,vYer.xy);`);
      if (tur.tip === 'mine') f = f.replace('#include <normal_fragment_maps>', `normal=egN(normal,eg,-vViewPosition,vYer.xy);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float mr=length(vYer.xy),ma=atan(vYer.y,vYer.x);float ns=mr<.36?96.:216.;float fa=ma*ns+1.9*sin(mr*(mr<.36?52.:84.)),fr=mr*420.;float wa=min(fwidth(fa),fwidth(abs(ma))*ns+.001),wr=fwidth(fr);float s1=sin(fa),s2=sin(fr);float dl=s1/sqrt(s1*s1+.02+wa*wa*.9),dr=s2/sqrt(s2*s2+.05+wr*wr*.9);vec2 rad=vYer.xy/max(mr,1e-4),tan2=vec2(-rad.y,rad.x);
          float sn=smoothstep(.015,.07,mr);vec2 eg=(tan2*dl*.125+rad*dr*.030)*sn;float oy=1.-smoothstep(.5,2.2,wa);diffuseColor.rgb*=mix(1.,.62+.62*smoothstep(-.9,.9,cos(fa)),oy*sn);`);
      if (tur.tip === 'dokulu') f = f.replace('#include <map_fragment>', `vec4 ta=texture2D(tA2,vU2*${(tur.kat || 1).toFixed(2)});diffuseColor.rgb*=pow(ta.rgb,vec3(2.2));`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nvec4 tn=texture2D(tN2,vU2*${(tur.kat || 1).toFixed(2)});roughnessFactor=clamp(ta.a+${(tur.puruz || 0).toFixed(2)},.05,1.);${tur.islak ? 'float su=smoothstep(.30,.72,tn.b);roughnessFactor=mix(roughnessFactor,.10,su*.85);diffuseColor.rgb*=1.-.45*su;' : ''}`)
        .replace('#include <normal_fragment_maps>', `normal=egN(normal,(tn.rg-.5)*${(tur.kabart || 1).toFixed(2)}${tur.islak ? '*(1.-.8*su)' : ''},-vViewPosition,vU2);`);
      if (tur.torna) f = f.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
#ifdef USE_ANISOTROPY
{vec3 Tr=vRd-normal*dot(vRd,normal);float tl=length(Tr);if(tl>1e-5){Tr/=tl;tbn=mat3(Tr,cross(normal,Tr),normal);}}
#endif`);
      f = f.replace('#include <lights_fragment_begin>', ISIKLAR).replace('#include <aomap_fragment>', `{float A=clamp(vAo*1.18+.02,0.,1.);reflectedLight.indirectDiffuse*=A;
          #if defined(USE_CLEARCOAT)
          clearcoatSpecularIndirect*=mix(A,1.,.35);
          #endif
          float dnv=saturate(dot(geometryNormal,geometryViewDir));reflectedLight.indirectSpecular*=computeSpecularOcclusion(dnv,A,material.roughness);
          reflectedLight.directDiffuse*=mix(1.,A,.55);reflectedLight.directSpecular*=mix(1.,A,.75);
          float hr=length(vDn.xy);if(${tur.tip === 'dokulu' ? '' : 'false&&'}halkaI.z>0.&&hr<2.6&&vDn.z<.6){float ha=abs(mod(atan(vDn.y,vDn.x)-halkaI.x+9.42478,6.28319)-3.14159);float hw=1.-smoothstep(halkaI.y-.30,halkaI.y+.10,ha);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.50,.16)*halkaI.z*hw*exp(-abs(hr-.93)*2.7)*(.35+.65*A);}${tur.islak ? ZEMIN : ''}}`);
      s.fragmentShader = f;
    }; m.customProgramCacheKey = () => JSON.stringify([tur.tip, tur.olcek, tur.pas, tur.cizik, tur.kat, tur.puruz, tur.kabart, tur.islak, tur.torna]); return m;
  }
  const M = {
    altin: isle(new MeshPhysicalMaterial({ color: new Color(1.0, .665, .250), metalness: 1, roughness: .25, anisotropy: .62 }), { tip: 'metal', pas: .10, cizik: .10, torna: 1 }),
    altinduz: isle(new MeshStandardMaterial({ color: new Color(1.0, .665, .250), metalness: 1, roughness: .27 }), { tip: 'metal', pas: .12, cizik: .16 }),
    amblem: isle(new MeshStandardMaterial({ color: new Color(1.0, .715, .290), metalness: 1, roughness: .19 }), { tip: 'metal', pas: .02, cizik: .13, olcek: 2.6 }),
    yildiz: isle(new MeshStandardMaterial({ color: new Color(1.0, .715, .290), metalness: 1, roughness: .27 }), { tip: 'metal', pas: .03, cizik: .30, olcek: 3.4 }),
    bronz: isle(new MeshPhysicalMaterial({ color: new Color(.105, .080, .052), metalness: 1, roughness: .40, anisotropy: .5 }), { tip: 'metal', pas: .30, cizik: .22, torna: 1 }),
    mine: isle(new MeshPhysicalMaterial({ color: new Color(.0015, .125, .062), metalness: .96, roughness: .24, clearcoat: 1, clearcoatRoughness: .03 }), { tip: 'mine' }),
    ahsap: isle(new MeshPhysicalMaterial({ color: new Color(.62, .56, .52), metalness: 0, roughness: .5, clearcoat: .30, clearcoatRoughness: .30 }), { tip: 'dokulu', a: D.ahsap, n: D.ahsapN, kabart: 1.0, puruz: .0, kat: 1.9 }),
    ahsapkoyu: isle(new MeshStandardMaterial({ color: new Color(.22, .20, .19), metalness: 0, roughness: .8 }), { tip: 'dokulu', a: D.ahsap, n: D.ahsapN, kabart: .8, puruz: .2 }),
    tas: isle(new MeshStandardMaterial({ color: new Color(.66, .70, .68), metalness: 0, roughness: .9 }), { tip: 'dokulu', a: D.tas, n: D.tasN, kabart: 1.3, kat: 2.1 }),
    zemin: isle(new MeshStandardMaterial({ color: new Color(.40, .45, .43), metalness: 0, roughness: .8 }), { tip: 'dokulu', a: D.tas, n: D.tasN, kabart: .9, islak: 1, kat: 1.2 })
  };
  // mücevher: içten ışıyan kesme cam. Örnek rengi = ışığı
  M.cevher = new MeshPhysicalMaterial({ color: new Color(.002, .030, .016), metalness: 0, roughness: .10, ior: 1.75, clearcoat: 1, clearcoatRoughness: .02, emissive: 0xffffff, emissiveIntensity: 1 });
  M.cevher.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 nur;varying vec3 vNur;varying vec3 vYer;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNur=nur;vYer=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNur;varying vec3 vYer;').replace('#include <emissivemap_fragment>', `float nv=saturate(dot(normalize(normal),normalize(vViewPosition)));float cz=length(vYer.xy)/.027;vec3 nn=normalize(normal);float kk=dot(nn.xy,vec2(.62,-.72));float dol=smoothstep(.20,.95,vNur.r);float ic=.055+1.35*smoothstep(.02,.80,kk)*(.35+.65*cz)+.20*exp(-cz*cz*5.);float yan1=1.15*exp(-cz*cz*1.5)+.40;totalEmissiveRadiance=vNur*mix(ic,yan1*(.45+.75*nv),dol);`);
  };

  // ---------- sahne kurulumu ----------
  const ayna = new Vector3(-1, 1, 1), gol = (m, at = true, al = true) => { m.castShadow = at; m.receiveShadow = al; return m; };
  const kanat = {}, halka = { mucevher: [], rakam: [], kafes: [], gobek: [] }, cevherler = [], pimler = [], surguler = [];
  const mt4 = new Matrix4(), q4 = new Quaternion(), e3 = new Euler(), p3 = new Vector3(), s3 = new Vector3(1, 1, 1);
  const YARDIM = { al: a => G[a] };
  for (const a of ['kafesR', 'rakamR', 'rakamL', 'pim', 'vida', 'kabara', 'kakma', 'surgu', 'yuva']) G[a].userData.mal = 'altinduz'; G.klavuz.userData.mal = 'bronz'; G.yildiz.userData.mal = 'yildiz';
  function parca(ad, yan, mal) { const m = gol(new Mesh(G[ad + (G[ad + yan] ? yan : 'R')] || G[ad], mal || M[(G[ad + 'R'] || G[ad]).userData.mal])); if (yan === 'L' && !G[ad + 'L']) m.scale.copy(ayna); return m; }
  for (const yan of ['L', 'R']) {
    const y = yan === 'R' ? 1 : -1, men = new Group(), ic = new Group(); men.position.set(y * (S.W - .012), 0, -.05); ic.position.set(-y * (S.W - .012), 0, .05); men.add(ic); sahne.add(men); kanat[yan] = { men, ic, y };
    for (const a of ['kanat', 'kanatzemin', 'kakma']) { const m = gol(new Mesh(G[a], M[G[a].userData.mal])); if (y < 0) m.scale.copy(ayna); ic.add(m); }
    const kb = new InstancedMesh(G.kabara, M.altinduz, V.kab.length); V.kab.forEach(([x, yy, z, o], i) => kb.setMatrixAt(i, mt4.compose(p3.set(y * x, yy, z), q4.identity(), s3.set(o, o, o)))); s3.set(1, 1, 1); kb.frustumCulled = false; ic.add(gol(kb, false));
    for (const a of ['taban', 'cerceve', 'yuvaici', 'mine']) ic.add(parca(a, yan));
    const h1 = new Group(), h2 = new Group(), h3 = new Group(), h4 = new Group(); ic.add(h1, h2, h3, h4);
    h1.add(parca('yuvali', yan)); h2.add(parca('rakamhalka', yan), parca('rakamdudak', yan), parca('rakam', yan)); h3.add(parca('kafes', yan)); h4.add(parca('gobek', yan), parca('gobekcerceve', yan));
    halka.mucevher.push(h1); halka.rakam.push(h2); halka.kafes.push(h3); halka.gobek.push(h4);
    const bas = yan === 'R' ? 0 : 20, yv = new InstancedMesh(G.yuva, M.altinduz, 20), cg = G.tas.clone(), cv = new InstancedMesh(cg, M.cevher, 20), nur = new InstancedBufferAttribute(new Float32Array(60), 3); nur.setUsage(DynamicDrawUsage); cg.setAttribute('nur', nur);
    for (let i = 0; i < 20; i++) { const a = PI / 2 - (bas + i + .5) * PI / 20; mt4.makeTranslation(.914 * Math.cos(a), .914 * Math.sin(a), ZB + .070); yv.setMatrixAt(i, mt4); cv.setMatrixAt(i, mt4); }
    yv.frustumCulled = cv.frustumCulled = false; h1.add(gol(yv, false), cv); cevherler.push({ cv, nur, bas });
    const pm1 = new InstancedMesh(G.pim, M.altinduz, 60); pm1.instanceMatrix.setUsage(DynamicDrawUsage); pm1.frustumCulled = false; ic.add(gol(pm1)); pimler.push({ m: pm1, bas: yan === 'R' ? 0 : 60 });
    const vd = new InstancedMesh(G.vida, M.altinduz, 4); for (let i = 0; i < 4; i++) { const a = PI / 2 - (yan === 'R' ? 0 : PI) - (i + .5) * PI / 4; vd.setMatrixAt(i, mt4.makeTranslation(1.0 * Math.cos(a) * 1.053, 1.053 * Math.sin(a), ZB + .099)); } vd.frustumCulled = false; ic.add(vd);
    // sürgü kılavuzları
    for (const yy of [1.40, -1.40]) for (const x of [.24, .43]) { const k = gol(new Mesh(G.klavuz, M.bronz)); k.position.set(y * x, yy, .05); ic.add(k); }
  }
  [[1.40, 'R'], [-1.40, 'L']].forEach(([yy, y]) => { const s = gol(new Mesh(G.surgu, M.altinduz)); s.position.set(0, yy, .108); kanat[y].ic.add(s); surguler.push({ s, y: y === 'R' ? 1 : -1 }); });
  const oyukU = { g: { value: 0 }, don: { value: 0 }, yakin: { value: 0 } }, oyuk = new Mesh(new PlaneGeometry(.062, .062), new ShaderMaterial({ glslVersion: GLSL3, uniforms: oyukU, vertexShader: 'out vec2 u;void main(){u=position.xy/.0290;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;in vec2 u;uniform float g,don,yakin;out vec4 c;void main(){float r=length(u);if(r>1.)discard;float s=sin(don),o=cos(don);vec2 w=vec2(o*u.x-s*u.y,s*u.x+o*u.y);float yon=dot(normalize(w+1e-4),vec2(.62,-.78));float duvar=smoothstep(.60,.97,r);vec3 k=vec3(.0035,.0028,.0018)*(1.-duvar);k+=vec3(.42,.235,.070)*duvar*(.05+.75*smoothstep(-.1,1.,yon))*(.45+yakin*3.);float d=length(w-vec2(.05,-.08));k+=vec3(1.,.38,.07)*(exp(-d*d*7.)*g*.62+(exp(-d*d*2.2)*1.6+.25)*yakin);c=vec4(k,1.);}' }));
  { const a = PI / 2 - 39.5 * PI / 20; oyuk.position.set(.914 * Math.cos(a), .914 * Math.sin(a), ZB + .0745); halka.mucevher[0].add(oyuk); }
  const amblem = new Group(); const hl = gol(new Mesh(G.hilal, M.amblem)), yl = gol(new Mesh(G.yildiz, M.yildiz)); amblem.add(hl, yl); sahne.add(amblem);
  for (const a of ['tas_ic', 'tas_duvar', 'zemin', 'esik']) sahne.add(gol(new Mesh(G[a], M[G[a].userData.mal]), a === 'tas_ic'));
  { const a = gol(new Mesh(G.tas_bant, M.tas), false), b = gol(new Mesh(G.tas_bant, M.tas), false); b.scale.copy(ayna); sahne.add(a, b); }

  // kapının ardı: ışık ve onun içinden görünen gerçek uygulama (alfa=0)
  const delikU = { isik: { value: 0 }, acik: { value: 0 } };
  const delik = new Mesh(new PlaneGeometry(16, 20), new ShaderMaterial({ glslVersion: GLSL3, vertexShader: 'out vec3 y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'precision highp float;in vec3 y;uniform float isik,acik;out vec4 c;void main(){if(cameraPosition.z>.02){vec3 a=mix(cameraPosition,y,cameraPosition.z/(cameraPosition.z-y.z));float yy=a.y-1.15,gw=yy>0.?sqrt(max(0.,4.2025-yy*yy))-.55:1.5;if(abs(a.x)>gw+.035||a.y<-2.715||yy>2.05){c=vec4(.001,.002,.0015,1.);return;}}float d=length((y.xy-vec2(0.,.1))*vec2(1.,.62));vec3 r=mix(vec3(1.,.88,.66),vec3(1.,.58,.22),smoothstep(0.,2.8,d));c=vec4(r*isik*exp(-d*d*.07),1.-acik);}', uniforms: delikU, blending: NoBlending, depthWrite: false }));
  delik.position.set(0, 0, -1.9); delik.visible = false; delik.renderOrder = -20; sahne.add(delik);

  sahne.traverse(m => { if (!m.isMesh || m.renderOrder) return; const k = Object.keys(M).find(k => M[k] === m.material); m.renderOrder = { amblem: -9, yildiz: -9, cevher: -8, altinduz: -7, altin: -6, bronz: -6, mine: -5, ahsap: -4, ahsapkoyu: -3, tas: -2, zemin: -1 }[k] || 0; });

  // ---------- ışıklar ----------
  const ana = new SpotLight(new Color(1.0, .93, .80), 0, 0, .30, 1, 1.4); ana.position.set(-4.6, 5.4, 4.6); ana.target.position.set(.12, -.12, 0); sahne.add(ana, ana.target); ana.castShadow = true; ana.shadow.mapSize.set(kalite.golge, kalite.golge); ana.shadow.camera.near = 3; ana.shadow.camera.far = 16; ana.shadow.bias = -.0006; ana.shadow.normalBias = .006; ana.shadow.radius = 2.2;
  R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false; let golgeN = 0, golgeY = null; R.shadowMap.type = PCFShadowMap;
  const yan = new SpotLight(new Color(.22, 1.0, .66), 0, 0, .7, .9, 1.2); yan.position.set(5.4, 2.6, 1.7); yan.target.position.set(0, .2, 0); sahne.add(yan, yan.target);
  const isikci = new PointLight(new Color(1, .56, .18), 0, 4.5, 1.7); sahne.add(isikci);
  const ark = [new PointLight(new Color(1, .66, .32), 0, 7, 1.6), new PointLight(new Color(1, .66, .32), 0, 7, 1.6)]; ark[0].position.set(0, .9, -.9); ark[1].position.set(0, -1.4, -.9); sahne.add(...ark);

  // ---------- yoldaşın ışığı ----------
  const nurM = new ShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, uniforms: { g: { value: 0 }, boy: { value: .1 } }, vertexShader: 'uniform float boy;out vec2 u;void main(){u=position.xy*2.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*boy*2.;gl_Position=projectionMatrix*m;}', fragmentShader: 'precision highp float;in vec2 u;uniform float g;out vec4 c;void main(){float r=length(u);if(r>1.)discard;float k=pow(1.-r,3.);float cek=1.-smoothstep(.02,.20,r);c=vec4((vec3(1.,.50,.13)*k*1.3+vec3(1.,.86,.62)*cek*9.)*g,0.);}' });
  const nurE = new Mesh(new PlaneGeometry(1, 1), nurM); nurE.frustumCulled = false; nurE.renderOrder = 5; sahne.add(nurE);
  const IZ = 90, izG = new BufferGeometry(), izA = new BufferAttribute(new Float32Array(IZ * 4), 4); izA.setUsage(DynamicDrawUsage); izG.setAttribute('position', new BufferAttribute(new Float32Array(IZ * 3), 3)); izG.setAttribute('iz', izA);
  const nokM = (frag, vert, u) => new ShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, uniforms: u, vertexShader: vert, fragmentShader: 'precision highp float;' + frag });
  const izM = nokM('in float g;out vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;float k=pow(max(0.,1.-r),2.2);c=vec4(vec3(1.,.45,.10)*k*g,0.);}', 'in vec4 iz;uniform float px;out float g;void main(){g=iz.w;vec4 m=viewMatrix*vec4(iz.xyz,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*.030/max(.05,-m.z)*(.35+iz.w),1.,64.);}', { px: { value: 800 } });
  const izP = new Points(izG, izM); izP.frustumCulled = false; sahne.add(izP);
  // toz
  const TOZ = 340, tg = new BufferGeometry(), tp = new Float32Array(TOZ * 3), tr = new Float32Array(TOZ); let toh = 9; const rs = () => (toh = (toh * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < TOZ; i++) { tp[i * 3] = rs(); tp[i * 3 + 1] = rs(); tp[i * 3 + 2] = rs(); tr[i] = rs(); } tg.setAttribute('position', new BufferAttribute(tp, 3)); tg.setAttribute('r', new BufferAttribute(tr, 1));
  const tozU = { t: { value: 0 }, px: { value: 800 }, g: { value: 0 }, mrk: { value: new Vector3() }, kutu: { value: new Vector3(3, 6, 5) }, nur: { value: new Vector4() }, kapi: { value: 0 }, odak: { value: 5 } };
  const toz = new Points(tg, nokM('in float g;in vec3 rk;in float yay;out vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;float k=mix(pow(max(0.,1.-r),1.6),(1.-smoothstep(.82,1.,r))*(.55+.45*r),yay);c=vec4(rk*k*g,0.);}',
    'in float r;uniform float t,px,g0,kapi,odak;uniform vec3 mrk,kutu;uniform vec4 nur;out float g;out vec3 rk;out float yay;uniform float g_;void main(){vec3 p=position;p+=vec3(sin(t*.11+r*40.)*.03+t*.006*(r-.5),t*(.004+.008*r),cos(t*.09+r*70.)*.03);p=fract(p-mrk/kutu);p=(p-.5)*kutu+mrk;vec4 m=viewMatrix*vec4(p,1.);float z=-m.z;gl_Position=projectionMatrix*m;float b=.0045+.006*r*r;float coc=clamp(abs(1./z-1./odak)*px*.011,0.,26.);float s=px*b/max(.08,z);gl_PointSize=clamp(s+coc,1.2,46.);yay=smoothstep(2.,10.,coc);float d=distance(p,nur.xyz);vec3 a=vec3(.55,.75,.70)*(.35+.65*r);rk=a+vec3(1.,.55,.18)*nur.w*3.2/(1.+d*d*26.);float kk=kapi/(1.+pow(length(p.xy-vec2(0.,.1))*.9,2.)*2.);rk+=vec3(1.,.72,.38)*kk*6.;g=g_*smoothstep(.10,.35,z)*(s*s)/pow(gl_PointSize,1.7)*(.5+.5*sin(t*.8+r*90.));}', Object.assign(tozU, { g_: { value: .5 } })));
  toz.frustumCulled = false; toz.renderOrder = 6; sahne.add(toz);
  // üstten süzülen ışık huzmeleri
  const huzU = { t: { value: 0 }, g: { value: 0 } }, huz = new Group();
  const huzM = new ShaderMaterial({ glslVersion: GLSL3, transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, uniforms: huzU, vertexShader: 'out vec2 u;out vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'precision highp float;in vec2 u;in vec3 w;uniform float t,g;out vec4 c;' + GURULTU + 'void main(){float k=pow(max(0.,sin(u.x*3.1416)),2.6)*smoothstep(0.,.45,u.y)*(1.-smoothstep(.55,1.,u.y));float n=.55+.75*fbm(vec2(u.x*7.+w.z,u.y*1.2-t*.05),vec2(64.),3);n*=.6+.8*(fbm(w.xy*1.4+vec2(t*.05,-t*.03),vec2(64.),3)+.5);c=vec4(vec3(.62,.86,.86)*k*max(0.,n)*g,0.);}' });
  for (let i = 0; i < 3; i++) { const m = new Mesh(new PlaneGeometry(1.5 + i * .5, 9), huzM); m.position.set(-1.5 + i * 1.0, 1.5, .8 + i * .5); m.rotation.set(0, .2, -.42 + i * .05); m.renderOrder = 4; huz.add(m); } sahne.add(huz);

  // ---------- görüntü zinciri: alan derinliği, parlama, ışın, renk ----------
  let W = 0, H = 0, oy = {}, PX = 1, kutu = .4136; const VEC = () => ({ value: new Vector2() });
  const HAZIR = `uniform sampler2D tR,tZ;uniform vec2 px;uniform float yakin,uzak,odak,ac,ici;float zz(vec2 u){float d=texture(tZ,u).r;return yakin*uzak/(uzak-d*(uzak-yakin));}float coc(float z){return clamp(ac*(1./odak-1./z),-1.,1.);}`;
  const F = {
    kucult: govde(HAZIR + `void main(){vec4 s=vec4(0.);float w=0.,k=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)-.5)*px;vec4 a=texture(tR,vUv+o);float q=1./(1.+max(a.r,max(a.g,a.b))*.35);s+=a*q;w+=q;float f=coc(zz(vUv+o));k=abs(f)>abs(k)?f:k;}s/=w;c=vec4(s.rgb+(1.-s.a)*ici*vec3(1.,.93,.80),s.a);kk=k;}`.replace('void main', 'layout(location=1) out float kk;void main'), {}),
    yay: govde(`uniform sampler2D tR,tK;uniform vec2 px;uniform float rmax;void main(){float k0=texture(tK,vUv).r;vec4 m=texture(tR,vUv);vec4 s=m;float w=1.;float a=6.28319*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=1;i<26;i++){float r=sqrt(float(i)/25.);a+=2.39996;vec2 o=vec2(cos(a),sin(a))*r*rmax*px;float k=texture(tK,vUv+o).r;float bk=abs(k);float kab=k<0.?bk:min(bk,abs(k0)*1.15+.0);float g=smoothstep(r-.12,r+.02,kab);vec4 t=texture(tR,vUv+o);s+=t*g;w+=g;}c=s/w;}`, {}),
    duz: govde(`uniform sampler2D tR,tK;uniform vec2 px;void main(){float k=abs(texture(tK,vUv).r);vec4 m=texture(tR,vUv);vec4 s=m*2.;float w=2.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 o=vec2(cos(a),sin(a))*px*(i%2==0?1.:1.5);float g=step(k*.4,abs(texture(tK,vUv+o).r)+.02);s+=texture(tR,vUv+o)*g;w+=g;}c=mix(m,s/w,smoothstep(.04,.2,k));}`, {}),
    asagi: govde(`uniform sampler2D tR;uniform vec2 px;uniform float esik;void main(){vec4 s=texture(tR,vUv)*4.;s+=texture(tR,vUv-px);s+=texture(tR,vUv+px);s+=texture(tR,vUv+vec2(px.x,-px.y));s+=texture(tR,vUv-vec2(px.x,-px.y));vec3 r=s.rgb/8.;if(esik>0.){float l=max(r.r,max(r.g,r.b));r*=smoothstep(esik*.55,esik*2.1,l);r=min(r,vec3(40.));}c=vec4(r,1.);}`, {}),
    yukari: govde(`uniform sampler2D tR,tO;uniform vec2 px;uniform float k;void main(){vec3 s=texture(tR,vUv+vec2(-px.x*2.,0.)).rgb;s+=texture(tR,vUv+vec2(-px.x,px.y)).rgb*2.;s+=texture(tR,vUv+vec2(0.,px.y*2.)).rgb;s+=texture(tR,vUv+px).rgb*2.;s+=texture(tR,vUv+vec2(px.x*2.,0.)).rgb;s+=texture(tR,vUv+vec2(px.x,-px.y)).rgb*2.;s+=texture(tR,vUv+vec2(0.,-px.y*2.)).rgb;s+=texture(tR,vUv-px).rgb*2.;c=vec4(texture(tO,vUv).rgb+s/12.*k,1.);}`, {}),
    isin: govde(HAZIR+`uniform vec2 mrk;uniform float boy,ad,esz;void main(){vec2 d=(mrk-vUv)*boy/12.;vec2 u=vUv;vec3 s=vec3(0.);float w=1.,n=0.;for(int i=0;i<12;i++){vec3 q=texture(tR,u).rgb;if(esz>0.)q=min(q,vec3(3.))*step(esz,zz(u));s+=q*w;n+=w;w*=ad;u+=d;}c=vec4(s/n,1.);}`, {}),
    son: govde(HAZIR+`uniform sampler2D tY,tK,tB,tI;uniform vec2 boyut;uniform float t,parla,isinG,poz,vin,gren,sap,alan,kon,flas,sol,onz,pus,yaziK;
      vec3 ton(vec3 x){x*=poz;x=max(vec3(0.),x);/* AgX benzeri: parlaklar yumuşakça beyaza gider */mat3 g=mat3(.842479,.0784336,.0792237,.0423282,.878468,.0791661,.0423756,.0784336,.879142);x=g*x;x=clamp((log2(max(x,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;return x;}
      vec3 geri(vec3 v){mat3 g=mat3(1.19687900512017,-.0980208811401368,-.0990297440797205,-.0528968517574562,1.15190312990417,-.0989611768448433,-.0529716355144438,-.0980434501171241,1.15107367264116);return g*v;}
      float hs(vec2 p){p=fract(p*vec2(.1031,.1030)+t*.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      vec4 al(vec2 u){float k=abs(texture(tK,u).r)*alan;vec4 a=texture(tR,u),b=texture(tY,u);return mix(a,b,smoothstep(.06,.30,k));}
      void main(){vec2 m=vUv-.5;vec2 s=m*dot(m,m)*sap;vec4 q=al(vUv);q.r=al(vUv+s).r;q.b=al(vUv-s).b;vec3 x=q.rgb;vec3 b=texture(tB,vUv).rgb;float a=q.a,on=onz>0.?1.-.86*step(zz(vUv),onz):1.;float hv=mix(pus,1.,a)*on;x+=b*parla*hv;x+=texture(tI,vUv).rgb*isinG*hv;
       float v=1.-vin*smoothstep(.25,1.05,length(m*vec2(boyut.x/boyut.y*1.5,1.))*1.35);x*=mix(1.,v,a);x*=1.-yaziK*(1.-smoothstep(.10,.44,vUv.y))*a;x+=flas*vec3(1.,.86,.66);
       vec3 z=geri(ton(x));z=clamp(z,0.,1.);/* gölgelere yeşil, ışıklara sıcaklık */float l=dot(z,vec3(.2126,.7152,.0722));z=pow(z,vec3(1.28))*1.06;l=dot(z,vec3(.2126,.7152,.0722));z=mix(vec3(l),z,1.30);z=max(z,0.);float sk=clamp(z.r-z.b,0.,1.);z.g+=.17*sk*(1.-sk)*smoothstep(.02,.35,z.r)*step(z.g,z.r);z+=vec3(-.002,.006,.004)*(1.-l)*a;z*=mix(vec3(1.),vec3(1.03,1.,.965),smoothstep(.35,1.,l));z+=(hs(gl_FragCoord.xy)-.5)*gren*a;z=clamp(z,0.,1.);
       c=vec4(z,a)*sol;c.rgb=min(c.rgb,vec3(1.));}`, {})
  };
  for (const k in F) { const f = F[k].fragmentShader; for (const m of f.matchAll(/uniform (\w+) ([\w,]+);/g)) for (const a of m[2].split(',')) F[k].uniforms[a] = m[1] === 'vec2' ? VEC() : { value: m[1] === 'float' ? 0 : null }; }
  const hed = (w, h, o = {}) => new WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type: HalfFloatType, format: RGBAFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }, o));
  function boyut(w, h, oran) {
    const gw = Math.round(w * oran), gh = Math.round(h * oran); if (gw === W && gh === H) return; W = gw; H = gh; PX = oran; R.setSize(W, H, false);
    for (const k in oy) (Array.isArray(oy[k]) ? oy[k] : [oy[k]]).forEach(x => x.dispose());
    const z = new DepthTexture(W, H, UnsignedIntType); z.format = DepthFormat; z.minFilter = z.magFilter = NearestFilter;
    oy = { ana: hed(W, H, { samples: kalite.ornek, depthBuffer: true, depthTexture: z }), yari: hed(W / 2, H / 2, { count: 2 }), yay: hed(W / 2, H / 2), duz: hed(W / 2, H / 2), as: [], yu: [], i1: hed(W / 4, H / 4), i2: hed(W / 4, H / 4) };
    let a = W / 2, b = H / 2; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { a /= 2; b /= 2; oy.as.push(hed(a, b)); oy.yu.push(hed(a, b)); }
    kam.aspect = W / H;
  }

  // ---------- zaman çizelgesi ----------
  const B = n => n * V4, T0 = { ses: O, macro: O * 2, yuva: O * 3, otur: O * 4, kapi: O * 5, varis: O * 6 };
  const bant = BANT; const oku = (i, t) => { const z = bant[i]; if (!z) return 0; const y = Math.max(0, t * .03), k = y | 0, a = parseInt(z[k] || '0', 36), b = parseInt(z[k + 1] || '0', 36); return (a + (b - a) * (y - k)) / 30; };
  const D9 = PI / 20;                                   // 9°: bir göz
  // her vuruşta bir diş atan halkalar
  function dis(t, bas, adim, son, sure = 300) { let r = 0; for (let k = 0; B(k) + bas <= Math.min(t, son); k++) r += adim * mandal(kis((t - B(k) - bas) / sure)); return r; }
  const YUVA_A = PI / 2 - 39.5 * D9, HED = -17 * D9;     // boş göz bu dönüşte sağ altta durur
  function donme(t) {
    // mücevher halkası
    const adimG = 2 * D9; let g0 = -(2 + 8 * 2) * D9 * 0; const n1 = 8, sonG = HED;
    let g = sonG - adimG * -1 * 0; // dolgu
    const basG = sonG + adimG * (n1 + 0) + D9; g = basG - D9 * mandal(ara(t, 1550, 1850)) - dis(t, T0.ses, adimG, T0.ses + B(n1) - 5);
    let r = -5 * D9 + D9 * mandal(ara(t, 1550, 1850)) + dis(t, T0.ses, 3 * D9, T0.ses + B(10) - 5), k = 4 * D9 - D9 * mandal(ara(t, 1550, 1850)) - dis(t, T0.ses, 4 * D9, T0.ses + B(10) - 5, 380);
    // hizalanma: her biri kendi vuruşunda yerine oturur
    const tr = 2 * PI, kap = x => Math.ceil(x / tr) * tr;
    if (t > T0.otur) {
      g = kar(g, 0, mandal2(ara(t, T0.otur + B(1.15), T0.otur + B(3))));
      r = kar(r, kap(r) + 0, mandal2(ara(t, T0.otur + B(.9), T0.otur + B(2))));
      k = kar(k, -kap(-k), mandal2(ara(t, T0.otur + B(1.4), T0.otur + B(2.5))));
    }
    return [g, r, k];
  }
  const mandal2 = q => { if (q <= 0) return 0; if (q >= 1) return 1; const w = .82; if (q < w) return 1.012 * gc(q / w); const z = (q - w) / (1 - w); return 1 + .012 * Math.cos(z * PI * 2.5) * (1 - z); };
  const vurus = (t, bas, son) => { let v = 0; for (let k = 0; B(k) + bas <= Math.min(t, son); k++) v += Math.exp(-(t - B(k) - bas) / 170); return v; };

  // kamera: konum, bakılan yer, yatay görüş (birim), odak uzaklığı düzeltmesi, diyafram
  const yol = (p, q) => { const n = p.length - 1, x = kis(q) * n, i = Math.min(n - 1, x | 0), f = x - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)]; return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
  function kamera(t) {
    const as = kam.aspect; let p, h, fov, od, ac = .5, yu = 0, kay = .12;
    const uz = (gen, f) => gen / 2 / (Math.tan(f * PI / 360) * as);           // bu genişliği gösteren uzaklık
    if (t < T0.ses) {                                                          // 1. çekim: amblem, tam karşıdan yakına süzülür
      const q = yum(ara(t, 250, O + 250)); fov = kar(26, 34, q); const D0 = uz(S.RA / (.4167 * kutu), 26);
      p = yol([[0, 0, D0], [-.10, -.10, D0 * .62], [-.40, -.34, 1.05], [-.52, -.42, .74]], q); h = yol([[0, 0, .1], [.0, .0, .1], [.015, .02, .12], [.035, .035, .13]], q); od = Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - .16); ac = kar(.1, 1.15, q); yu = -.10 * q; kay = kar(.12, .07, q);
    } else if (t < T0.macro) {                                                 // 2. çekim: vuruşla birlikte bütün kapı
      const q = ara(t, T0.ses, T0.macro), e = cik(q, 2.4); fov = 40; const a = uz(kar(3.75, 2.62, e), fov); p = [kar(.95, .10, e), kar(-1.35, -.05, e), a]; h = [0, kar(.22, 0, e), 0]; od = Math.hypot(...p) - .1; ac = .35; yu = kar(.035, 0, e); kay = kar(.05, .12, e);
    } else if (t < T0.yuva) {                                                  // 3. çekim: rakam ve pimlerin arasından
      const q = ara(t, T0.macro, T0.yuva), a = kar(-.62, .30, yum(q) * .5 + q * .5); fov = 40; const r = 1.30, ra = .80; p = [r * Math.cos(a), r * Math.sin(a), kar(.52, .60, q)]; h = [ra * Math.cos(a + .42), ra * Math.sin(a + .42), .06]; od = Math.hypot(p[0] - .905 * Math.cos(a + .30), p[1] - .905 * Math.sin(a + .30), p[2] - .13); ac = 1.05; yu = a * .55 - .22; kay = .10;
    } else if (t < T0.otur) {                                                  // 4. çekim: halkadaki boş yer
      const q = ara(t, T0.yuva, T0.otur), e = yum(q), a = YUVA_A + HED, u = [.914 * Math.cos(a), .914 * Math.sin(a)]; fov = 34; const d = uz(kar(.92, .52, e), fov); p = [u[0] + kar(.30, .05, e), u[1] - kar(.34, .16, e), d]; h = [u[0], u[1], .1]; od = Math.hypot(p[0] - u[0], p[1] - u[1], p[2] - .13); ac = .95; yu = kar(.10, -.02, e);
    } else if (t < T0.kapi) {                                                  // 5. çekim: ışık yayılır, kamera geri kaçar
      const q = ara(t, T0.otur + 90, T0.kapi), e = cik(q, 4.2), a = YUVA_A + HED, u = [.914 * Math.cos(a), .914 * Math.sin(a)]; fov = kar(34, 37, e); const d = kar(uz(.52, 34), uz(2.55, 37), e); p = [kar(u[0] + .05, 0, e), kar(u[1] - .16, 0, e), d]; h = [kar(u[0], 0, e), kar(u[1], 0, e), .06]; od = p[2] - .1; ac = kar(.95, .3, e); yu = kar(-.02, 0, e);
    } else {                                                                   // 6. çekim: geri çekil, kanatlar açılsın, sonra hızlanarak içeri
      const g1 = yum(ara(t, T0.kapi - 60, T0.kapi + B(2.25))), g2 = gir(ara(t, T0.kapi + B(1.55), T0.varis), 2.7); fov = 37 + 13 * g2; const D1 = uz(2.55, 37), D2 = uz(3.62, 37), d = kar(D1, D2, g1) * (1 - g2) + -.75 * g2; p = [0, .02 * g1, d]; h = [0, p[1], d - 1]; od = Math.max(1.4, kar(d - .1, d + .6, g1)); ac = .16 * (1 - g1); kay = kar(.12, .02, g1);
    }
    // elde tutulan kameranın nefesi
    const s = t / 1000, n = .0035 * Math.min(3, od); p[0] += n * (Math.sin(s * 1.3) + .5 * Math.sin(s * 2.9 + 1)); p[1] += n * (Math.sin(s * 1.1 + 2) + .5 * Math.sin(s * 3.3));
    const sr = Math.exp(-Math.max(0, t - T0.otur) / 150) * (t >= T0.otur ? 1 : 0) + .55 * Math.exp(-Math.max(0, t - T0.ses) / 160) * (t >= T0.ses ? 1 : 0) + .4 * Math.exp(-Math.max(0, t - T0.kapi) / 200) * (t >= T0.kapi ? 1 : 0);
    p[0] += sr * .012 * od * Math.sin(t * .09); p[1] += sr * .014 * od * Math.sin(t * .077 + 1);
    kam.fov = fov; kam.up.set(Math.sin(yu), Math.cos(yu), 0); kam.position.set(...p); kam.lookAt(...h); kam.near = Math.max(.02, od * .06); kam.far = 40; kam.setViewOffset(W, H, 0, Math.round(kay * H), W, H); kam.updateMatrixWorld(); return { od, ac };
  }

  const z3 = new Vector3(), z4 = new Vector3(), izYer = [];
  const ZUM = [.004, .50, .215], SICAK = [1.0, .385, .055];
  function nurYol(t, son) {                                 // merceğin yanından gelir, kavisle yuvaya iner
    const q = ara(t, T0.yuva + B(1.75), T0.otur), e = q < 1 ? kar(yum(q), gir(q, 1.7), .55) : 1; const a = [son.x + .34, son.y - .46, 1.5], b = [son.x + .42, son.y + .20, .72], c = [son.x + .02, son.y + .12, .36], d = [son.x, son.y, son.z], u = 1 - e;
    return [0, 1, 2].map(k => u * u * u * a[k] + 3 * u * u * e * b[k] + 3 * u * e * e * c[k] + e * e * e * d[k]);
  }
  let sonDolu = null, sonKam = { od: 3, ac: .3 };
  function hareket(t) {
    const [g, r, k] = donme(t); halka.mucevher.forEach(o => o.rotation.z = g); halka.rakam.forEach(o => o.rotation.z = r); halka.kafes.forEach(o => o.rotation.z = k);
    // spektrum pimleri
    const canli = t < T0.otur ? ara(t, T0.ses - 30, T0.ses + 60) * (1 - .75 * yum(ara(t, T0.yuva + B(1.6), T0.yuva + B(2.6)))) : Math.max(0, Math.exp(-(t - T0.otur) / 520)) * 1.0;
    pimler.forEach(({ m, bas }) => { for (let i = 0; i < 60; i++) { const n = bas + i, a = PI / 2 - (n + .5) * PI / 60, s = Math.abs(((n + 60) % 120) - 60) / 60 * 15.01, j = s | 0, v = kar(oku(j, t), oku(Math.min(15, j + 1), t), s - j); const uz = .905 + kis(v * .92 * canli, 0, 1) * .172; mt4.makeRotationZ(a - PI / 2); mt4.setPosition(uz * Math.cos(a), uz * Math.sin(a), ZB + .045); m.setMatrixAt(i, mt4); } m.instanceMatrix.needsUpdate = true; });
    // sürgüler
    surguler.forEach(({ s, y }, i) => { s.position.x = y * .475 * cik(ara(t, T0.otur + B(3.35 + i * .18), T0.otur + B(3.75 + i * .18)), 4); });
    // kanatlar
    const ac = .035 * mandal(ara(t, T0.kapi, T0.kapi + 260)) + 1.46 * gc(ara(t, T0.kapi + B(.42), T0.kapi + B(3.05)));
    kanat.R.men.rotation.y = -ac; kanat.L.men.rotation.y = ac;
    // amblem
    const kal = t >= T0.kapi; amblem.visible = true;
    if (!kal) { amblem.position.set(0, 0, 0); amblem.rotation.set(0, 0, 0); amblem.scale.setScalar(1); amblem.matrixAutoUpdate = true; }
    // yoldaşın ışığı
    const a = YUVA_A + g; z3.set(.914 * Math.cos(a), .914 * Math.sin(a), ZB + .088);
    const u0 = T0.yuva + B(1.75), son = z3; let nurG = 0, yer = [son.x, son.y, son.z];
    if (t >= u0 && t < T0.otur) { yer = nurYol(t, son); nurG = yum(ara(t, u0, u0 + 160)); } else if (t >= T0.otur) nurG = 1;
    const patla = t >= T0.otur ? Math.exp(-(t - T0.otur) / 330) : 0, sonG = 1 - yum(ara(t, T0.kapi, T0.kapi + 500));
    nurE.position.set(...yer); nurE.visible = nurG > .001 && sonG > .01; nurM.uniforms.g.value = nurG * sonG * (t < T0.otur ? .85 : .42 + 2.4 * patla); nurM.uniforms.boy.value = t < T0.otur ? .085 : kar(.075, .30, patla);
    isikci.position.set(yer[0], yer[1], yer[2] + (t < T0.otur ? 0 : .10)); isikci.intensity = nurG * sonG * (t < T0.otur ? .42 : .20 + 2.6 * patla);
    for (let i = 0; i < IZ; i++) { const tt = t - i * 9.5; let w = 0, y2 = yer; if (tt >= u0 && t < T0.otur + 260 && tt < T0.otur) { y2 = nurYol(tt, son); w = Math.pow(1 - i / IZ, 1.8) * .85; const d = i / IZ; y2 = [y2[0] + Math.sin(i * 7.3) * .012 * d, y2[1] + Math.cos(i * 5.1) * .012 * d - d * d * .02, y2[2]]; } izA.setXYZW(i, y2[0], y2[1], y2[2], w); } izA.needsUpdate = true; izP.visible = t > u0 && t < T0.otur + 300;
    // mücevherlerin ışığı: önce loş zümrüt ve müzikle nefes, sonra senden başlayan dalga
    const dolu = t >= T0.otur; if (dolu !== sonDolu) { sonDolu = dolu; const c = cevherler[0], a9 = PI / 2 - 39.5 * PI / 20; mt4.makeScale(dolu ? 1 : 1e-4, dolu ? 1 : 1e-4, dolu ? 1 : 1e-4); mt4.setPosition(.914 * Math.cos(a9), .914 * Math.sin(a9), ZB + .070); c.cv.setMatrixAt(19, mt4); c.cv.instanceMatrix.needsUpdate = true; } oyuk.visible = !dolu; oyukU.don.value = g; oyukU.yakin.value = Math.pow(ara(t, T0.otur - 520, T0.otur), 2.2); oyukU.g.value = t > T0.yuva ? (.10 + .34 * (.5 - .5 * Math.cos((t - T0.yuva) / V4 * PI))) * ara(t, T0.yuva, T0.yuva + 300) : .06;
    const kv = oku(1, t), uy = yum(ara(t, T0.ses - 20, T0.ses + 120)), nf = .5 + .5 * Math.sin(t / 260);
    cevherler.forEach(({ nur, bas }) => { for (let i = 0; i < 20; i++) { const n = bas + i; let R1, G1, B1;
      if (n === 39) { const s = t < T0.otur ? 0 : 1; R1 = (5.2 + 14 * patla) * s; G1 = (2.3 + 9 * patla) * s; B1 = (.42 + 4.5 * patla) * s; }
      else { const uzk = Math.min(n + 1, 39 - n), gc1 = t - T0.otur - uzk * 44, y3 = gc1 < 0 ? 0 : 1, par = gc1 < 0 ? 0 : Math.exp(-gc1 / 210), tit = .72 + .28 * Math.sin(t * .003 + n * 2.1), l = (.10 + 1.0 * uy + 2.3 * kv * uy * (.5 + .5 * Math.sin(n * .9 + t * .004))) * tit; const z = 1 - .55 * ara(t, T0.yuva, T0.yuva + 700) * (1 - y3);
        R1 = kar(ZUM[0] * l * z * 1.7, SICAK[0] * (3.1 + 9 * par), y3); G1 = kar(ZUM[1] * l * z * 1.7, SICAK[1] * (3.1 + 9 * par), y3); B1 = kar(ZUM[2] * l * z * 1.7, SICAK[2] * (3.1 + 9 * par), y3); }
      nur.setXYZ(i, R1, G1, B1); } nur.needsUpdate = true; });
    { const gc2 = t - T0.otur; U.halkaI.value.set(a, Math.max(0, gc2 / 44) * D9, gc2 > 0 ? (.42 + .8 * Math.exp(-gc2 / 500)) * (1 - .6 * ara(t, T0.kapi + B(2), T0.varis)) : 0, 0); }
    // ışıklar ve ortam
    const vr = vurus(t, T0.ses, T0.yuva + B(2) - 5), dus = t >= T0.ses ? 1 : 0; const son6 = 1 - .55 * ara(t, T0.kapi + B(1), T0.varis);
    const e1 = ortDon; let og = 1;
    if (!dus) { const q = ara(t, 0, O); e1.set(.10 * q, kar(-.30, 1.0, yum(ara(t, 120, 2150))), .22 * q); og = 1.15 * yum(ara(t, 60, 900)) * (1 - ara(t, 2190, 2230) * .82) + .0; }
    else if (t < T0.macro) { e1.set(0, kar(-.35, .30, ara(t, T0.ses, T0.macro)), 0); og = .34 + .46 * vr + .9 * Math.exp(-(t - T0.ses) / 190); }
    else if (t < T0.yuva) { e1.set(.10, kar(.55, -.55, ara(t, T0.macro, T0.yuva)), .2); og = .40 + .30 * vr; }
    else if (t < T0.otur) { const q = ara(t, T0.yuva + B(1.6), T0.yuva + B(2.4)); e1.set(.05, kar(.25, -.25, ara(t, T0.yuva, T0.otur)), .1); og = kar(.60 + .25 * vr, .24, yum(q)); }
    else { e1.set(0, kar(-.25, .35, ara(t, T0.otur, T0.kapi + 900)), 0); og = (.62 + 1.1 * patla) * son6; }
    const g1 = t < T0.ses ? 0 : t < T0.macro ? 1 + .35 * vr : t < T0.yuva ? .16 + .10 * vr : t < T0.otur ? kar(1, .30, yum(ara(t, T0.yuva + B(1.6), T0.yuva + B(2.4)))) : (1 + .6 * patla) * son6;
    ortamAyar(t < T0.ses ? ORT.gece : t >= T0.macro && t < T0.otur ? ORT.makro : ORT.sahne, og, t < T0.kapi + 120 ? 1 : 1.0001 + .55 * ara(t, T0.kapi + 120, T0.kapi + B(1.2)));
    ana.intensity = 105 * g1 * anaIsik(t); yan.intensity = 20 * g1; huzU.g.value = .035 * g1 * (t < T0.macro || t > T0.otur ? 1 : 0); huz.visible = huzU.g.value > 0; huzU.t.value = t / 1000;
    // kapının ardındaki ışık
    const yr = t < T0.kapi ? .0 : 1, yarikG = yr * (1 - Math.exp(-(t - T0.kapi) / 90)); const gor = yum(ara(t, T0.kapi + B(1.25), T0.kapi + B(2.6))); delik.visible = yr > 0; delikU.isik.value = yarikG * kar(16, 0, gor); delikU.acik.value = gor;
    ark.forEach(l => l.intensity = yarikG * kar(5, 26, ara(ac, .03, .5)) * (1 - .45 * gor)); U.kapiU.value.set(1.488 * (1 - Math.cos(ac)) + .004, yarikG * (1 - .25 * gor), g1, 0);
    tozU.t.value = t / 1000; tozU.nur.value.set(yer[0], yer[1], yer[2], isikci.intensity); tozU.kapi.value = yarikG * ara(ac, .02, .5) * (1 - .6 * gor);
    sahne.fog.density = t < T0.ses ? .02 : .055;
    return { patla, yarikG, ac, gor, vr };
  }

  const YON = [[-4.6, 5.4, 4.6], [4.8, 5.0, 4.4], [-.6, 7.4, 3.4], [-5.4, 1.6, 3.6], [-4.6, 5.4, 4.6]];
  function anaIsik(t) {
    let y = YON[0], k = 1; if (t >= T0.ses && t < T0.macro) { const q = (t - T0.ses) / V4, n = q | 0, f = q - n; y = YON[n % 4]; k = .34 + 1.15 * Math.exp(-f * 2.6) + (n === 3 ? .35 * f : 0); }
    ana.position.set(...y); return k;
  }

  // amblemi kameraya bağlı uçur: kilitten kopar, başlıktaki logonun yerine iner
  function amblemUcur(t, logo) {
    if (t < T0.kapi) return 1;
    const a = yum(ara(t, T0.kapi + 60, T0.kapi + B(1.5))), b = gc(ara(t, T0.kapi + B(2.1), T0.varis - 30)), th = Math.tan(kam.fov * PI / 360), pm0 = kam.projectionMatrix.elements;
    // kapıdaki yeri (kamera uzayı) -> kameranın önünde sabit büyüklük -> başlıktaki logo
    const c0 = new Vector3(0, 0, 0).applyMatrix4(kam.matrixWorldInverse); c0.z = Math.min(c0.z, -.6); const gor0 = 1 / (-c0.z * th), g37 = Math.tan(37 * PI / 360), buy = kar(1 / (2.55 / 2 / (g37 * kam.aspect) * g37), .60, a * .75), D0 = 3.0;
    const s1 = Math.exp(kar(Math.log(gor0), Math.log(buy), a)), x0 = 0, y0 = kar(c0.y / -c0.z / th, .015, a);
    let hx = 0, hy = .8, ho = .05; if (logo) { hx = logo.x / logo.W * 2 - 1; hy = 1 - logo.y / logo.H * 2; ho = logo.b * 10 / 24 / logo.H * 2; }
    const s2 = ho / S.RA * 1.0, sc = Math.exp(kar(Math.log(s1), Math.log(s2), b)), X = kar(x0, (hx + pm0[8]) * 1, b), Y = kar(y0, hy + pm0[9], b) - .05 * Math.sin(b * PI);
    const P = new Vector3(X * D0 * th * kam.aspect, Y * D0 * th, -D0), e = new Euler(-.08 * Math.sin(a * PI) * (1 - b), .50 * Math.sin(a * PI) - .75 * Math.sin(b * PI), 0);
    // kapıdan koparken gerçek derinliğinden öne süzülür
    const dz = kar(-c0.z, D0, a), k = dz / D0; P.multiplyScalar(k); amblem.scale.setScalar(sc * th * D0 * k);
    amblem.quaternion.copy(kam.quaternion).multiply(new Quaternion().setFromEuler(e)); amblem.position.copy(P.applyMatrix4(kam.matrixWorld)); return b;
  }

  function kare(t, ek = {}) {
    if (!W) return; const d = hareket(t); sonKam = kamera(t); const { od, ac } = sonKam; const b = amblemUcur(t, ek.logo); 
    const pxb = H / (2 * Math.tan(kam.fov * PI / 360)); izM.uniforms.px.value = pxb; tozU.px.value = pxb; tozU.odak.value = od; z4.set(0, 0, -1).applyQuaternion(kam.quaternion).multiplyScalar(od * .72).add(kam.position); tozU.mrk.value.copy(z4); tozU.kutu.value.set(od * .95, od * 1.9, od * 1.25); toz.material.uniforms.g_.value = t < T0.ses ? .20 * ara(t, 300, 1200) : .42 * (1 - ara(t, T0.varis - B(1.3), T0.varis - 260));
    { const y = ana.position.x + ana.position.y * 9 + (t >= T0.kapi ? 100 : 0); if (ana.intensity > 0 && (y !== golgeY || (golgeN++ & 1))) R.shadowMap.needsUpdate = true; golgeY = y; }
    R.setRenderTarget(oy.ana); R.setClearColor(0x010504, 1); R.clear(true, true, false); R.render(sahne, kam);
    const A = oy.ana.texture, Z = oy.ana.depthTexture, w2 = oy.yari.width, h2 = oy.yari.height; const kucuk = F.kucult.uniforms; kucuk.tR.value = A; kucuk.tZ.value = Z; kucuk.px.value.set(1 / W, 1 / H); kucuk.yakin.value = kam.near; kucuk.uzak.value = kam.far; kucuk.odak.value = od; kucuk.ac.value = ac * od * .85; kucuk.ici.value = 1.5 * d.gor * (1 - ara(t, T0.varis - B(1.1), T0.varis - 60)); ciz(F.kucult, oy.yari);
    let bul = oy.yari.textures[0]; if (kalite.alan) { const y = F.yay.uniforms; y.tR.value = oy.yari.textures[0]; y.tK.value = oy.yari.textures[1]; y.px.value.set(1 / w2, 1 / h2); y.rmax.value = h2 * .021; ciz(F.yay, oy.yay); const z = F.duz.uniforms; z.tR.value = oy.yay.texture; z.tK.value = oy.yari.textures[1]; z.px.value.set(1 / w2, 1 / h2); ciz(F.duz, oy.duz); bul = oy.duz.texture; }
    let k0 = bul, kw = w2, kh = h2; oy.as.forEach((h, i) => { const u = F.asagi.uniforms; u.tR.value = k0; u.px.value.set(1 / kw, 1 / kh); u.esik.value = i ? 0 : 1.15; ciz(F.asagi, h); k0 = h.texture; kw = h.width; kh = h.height; });
    let son = oy.as[oy.as.length - 1].texture; for (let i = oy.as.length - 2; i >= 0; i--) { const u = F.yukari.uniforms; u.tR.value = son; u.tO.value = oy.as[i].texture; u.px.value.set(1 / oy.as[i].width, 1 / oy.as[i].height); u.k.value = .86; ciz(F.yukari, oy.yu[i]); son = oy.yu[i].texture; }
    const isinG = kalite.isin ? d.yarikG * (1 - .35 * d.gor) * (1 - ara(t, T0.varis - B(1.2), T0.varis - 80)) : 0; if (isinG > .01) { z3.set(0, .1, -.4).project(kam); const u = F.isin.uniforms; u.mrk.value.set(z3.x * .5 + .5, z3.y * .5 + .5); u.tR.value = oy.yari.textures[0]; u.tZ.value = Z; u.yakin.value = kam.near; u.uzak.value = kam.far; u.esz.value = Math.max(.1, kam.position.z + 1.6); u.boy.value = .42; u.ad.value = .90; ciz(F.isin, oy.i1); u.tR.value = oy.i1.texture; u.esz.value = 0; u.boy.value = .42 / 12 * 3; u.ad.value = .97; ciz(F.isin, oy.i2); }
    const s = F.son.uniforms; s.tR.value = A; s.tY.value = bul; s.tK.value = oy.yari.textures[1]; s.tB.value = son; s.tI.value = isinG > .01 ? oy.i2.texture : oy.as[oy.as.length - 1].texture; s.px.value.set(1 / W, 1 / H); s.boyut.value.set(W, H); s.t.value = (t * .06 | 0) % 97; s.parla.value = .075; s.isinG.value = isinG * .16; s.poz.value = 1 - .16 * d.yarikG * ara(d.ac, .03, .4); s.vin.value = .55; s.gren.value = .030; s.sap.value = .0040 + .009 * d.patla; s.alan.value = kalite.alan ? 1 : 0; s.tZ.value = Z; s.yakin.value = kam.near; s.uzak.value = kam.far; s.onz.value = t >= T0.kapi ? amblem.position.distanceTo(kam.position) + .35 : 0; s.pus.value = .22 * (1 - ara(t, T0.kapi + B(2.2), T0.varis - 120)); s.kon.value = 1.0; s.flas.value = .045 * d.patla * d.patla + (t >= T0.ses ? .03 * Math.exp(-(t - T0.ses) / 90) : 0); s.sol.value = ek.sol === undefined ? 1 : ek.sol; s.yaziK.value = ek.yazi === undefined ? .72 : ek.yazi; ciz(F.son, null); return b;
  }
  const api = {
    boyut, kare, T0, R, kalite,
    kutu: v => { kutu = v; },                                            // 2B amblemin kutu/ekran oranı
    olcek: t => .94 + .06 * gir(ara(t, T0.kapi + B(1.55), T0.varis), 2.7),   // arkadaki uygulamanın büyüklüğü
    derle: () => R.compileAsync ? R.compileAsync(sahne, kam) : Promise.resolve(R.compile(sahne, kam)),
    bekle: () => { const p = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; },
    // bütün gölgelendiriciler ve dokular küçük bir hedefte bir kez çalışsın: filmde takılma olmasın
    isit: async () => { boyut(48, 104, 1); for (const t of [600, 3000, 5400, 8700, 9260, 10400, 12500, 13300]) { kare(t); await nefes(); } },
    bit: () => { for (const k in oy) (Array.isArray(oy[k]) ? oy[k] : [oy[k]]).forEach(x => x.dispose()); oy = {}; W = 0; pm.dispose(); R.dispose(); try { R.forceContextLoss(); } catch (e) { /* yok */ } }
  };
  return api;
}
window.ERKAM_FILM = { kur };
