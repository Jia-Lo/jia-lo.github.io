/* Escena del almez: hoja real que cae, suelo real y árbol real separados en capas y animados con WebGL2. */
(() => {
const $ = s => document.querySelector(s);
const hero = $('#inicio'), cv = $('#escena'), barra = $('#carga i'), carga = $('#carga');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
const fallo = () => { hero.classList.add('plana', 'lista'); carga.hidden = true; };
if (!gl) return fallo();

/* ---------- unidades: el árbol mide 700 × 936 "u"; la hojarasca es 70 veces más pequeña ---------- */
const K = 70, G = [505, 772], HOJA = { cx: 338.2, cy: 418, w: 383.5, h: 653 };
const COMUN = `#version 300 es
precision highp float;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08;}
`;
const VS = `#version 300 es
in vec2 a;out vec2 s;void main(){s=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}`;
const FS = COMUN + `
in vec2 s;out vec4 o;
uniform sampler2D tA,tM,tC,tL,tN,tH,tT;
uniform vec2 C,Rx,mv;uniform float vh,asp,T,ky,la,foco,cae,tit,titF,sombraZ;uniform vec4 leaf;uniform float mano;
vec4 hoj(sampler2D t,vec2 uv,float l){vec4 c=vec4(0);float r=.72*exp2(l);vec2 e=1./vec2(textureSize(t,0));
 if(l<.3)return textureLod(t,uv,textureQueryLodX(uv)*0.+max(l,0.));
 for(int i=0;i<9;i++){float a=float(i)*2.4,d=sqrt(float(i)/9.)*r*2.2;c+=textureLod(t,uv+vec2(cos(a),sin(a))*d*e,l);}return c/9.;}
void main(){
 vec2 p=C+(s-.5)*vec2(asp,1.)*vh;
 /* --- cielo --- */
 vec2 ps=p+mv*10.;
 vec3 sky=texture(tC,vec2((ps.x+170.)/1490.,clamp(ps.y,0.,640.)/640.)).rgb;
 float alt=clamp(1.-ps.y/640.,-.0,1.6);
 sky=pow(sky,vec3(2.1,1.9,1.55))*mix(vec3(1.10,.86,.70),vec3(.50,.56,.66),smoothstep(0.,.95,alt));sky=mix(sky,vec3(dot(sky,vec3(.3,.55,.15))),.30*smoothstep(.1,.8,alt));
 float nb=fb(vec2(ps.x*.0021+T*.0035,ps.y*.0062));
 sky=mix(sky,sky*1.16+vec3(.045,.03,.02),smoothstep(.45,.75,nb)*.55);
 vec2 sd=(ps-vec2(452.,606.))/vec2(1.25,1.);float sol=length(sd);
 sky+=vec3(1.,.66,.30)*(exp(-sol/62.)*.5+exp(-sol/230.)*.26);
 float ti=texture(tT,s).r;
 vec3 col=mix(sky,vec3(1.,.985,.95),ti*tit*(1.-titF));
 /* --- árbol: el viento mueve la copa sobre el cielo --- */
 vec2 q0=p;vec2 uv0=(q0-vec2(Rx.x,0.))/vec2(Rx.y-Rx.x,936.);
 float w=texture(tM,clamp(uv0,0.,1.)).g;
 float raf=.55+.75*ns(vec2(T*.23-p.x*.0016,T*.07));
 vec2 d=vec2(sin(T*.8+p.x*.011+p.y*.006)*2.1,sin(T*.63+p.x*.013)*1.0);
 vec2 hf=vec2(ns(p*.055+vec2(T*.9,0.))-.5,ns(p*.055+vec2(9.,T*.8))-.5)*4.6+vec2(ns(p*.16+vec2(T*1.7,3.))-.5,ns(p*.16+vec2(3.,T*1.9))-.5)*2.6;
 vec2 q=q0-(d+hf)*w*raf*mano+mv*2.;
 vec2 uv=(q-vec2(Rx.x,0.))/vec2(Rx.y-Rx.x,936.);
 vec2 uc=clamp(uv,vec2(.0005),vec2(.9995));
 vec3 m=texture(tM,uc).rgb;vec3 t=texture(tA,uc).rgb;
 float A=uv.y<0.?0.:m.r;
 float brillo=ns(p*.045+vec2(T*.35,-T*.2));
 t*=mix(1.,.86+.34*brillo,w*mano);
 t=pow(t,vec3(1.16))*vec3(1.05,1.,.9);
 t+=vec3(1.,.62,.24)*exp(-length((p-vec2(452.,606.))/vec2(1.3,1.))/110.)*.22*(p.y<690.?1.:max(0.,1.-(p.y-690.)/60.));
 float lejos=smoothstep(600.,630.,p.y)*(1.-smoothstep(640.,860.,p.y))*smoothstep(330.,-20.,p.x);
 t=mix(t,vec3(.80,.70,.62),lejos*.34);
 float cres=smoothstep(430.,560.,p.x)*smoothstep(610.,622.,p.y)*(1.-smoothstep(646.,651.,p.y))*step(t.r,t.b+.05);
 t=mix(t,vec3(.86,.69,.56),cres*.62);
 t*=mix(1.,.62,smoothstep(690.,940.,p.y));
 col=mix(col,t,A);
 /* --- hojarasca --- */
 vec2 l=(p-G_)*70.;l.y/=ky;
 vec2 lu=(l+vec2(338.2,418.))/vec2(700.,933.);vec2 ln=(l+vec2(1038.2,751.))/vec2(2100.,1600.);
 vec2 rel=l/vec2(383.5,653.);
 float bor=la*(1.-smoothstep(22.,46.,length(p-G_)+16.*(fb(p*.22)-.5)));
 if(bor>.002){
  float baseL=max(0.,log2(vh*70./Rs_));
  float rad=smoothstep(.55,1.5,length(rel*vec2(.8,.92)));
  float L=baseL+mix(4.2,0.,foco)+rad*mix(1.2,2.6,foco)*(1.-smoothstep(16.,60.,vh));
  vec3 g=hoj(tN,ln,L).rgb;
  vec2 bd=min(ln,1.-ln);float fu=1.-smoothstep(.0,.07,min(bd.x*1.31,bd.y)+.05*(ns(l*.012)-.5)-.02);
  if(fu>.01){vec2 n2=mat2(.8,.6,-.6,.8)*l/vec2(2100.,1600.)*1.05+vec2(.37,.61),n3=mat2(-.45,.89,-.89,-.45)*l/vec2(2100.,1600.)*.94+vec2(.13,.29);
   g=mix(g,mix(hoj(tN,n2,L).rgb,hoj(tN,n3,L).rgb,smoothstep(.47,.53,ns(l*.0016+3.))),fu);}
  vec2 bb=min(lu,1.-lu)*vec2(700.,933.);float dentro=smoothstep(34.,52.,min(bb.x,bb.y));
  if(cae>0.){vec3 g2=hoj(tL,lu,L+.6).rgb;g=mix(g,g2,cae*dentro);}
  float c=cos(leaf.z),sn=sin(leaf.z);vec2 r=l-leaf.xy;r=vec2(c*r.x+sn*r.y,-sn*r.x+c*r.y)/leaf.w;
  vec2 hu=r/vec2(383.5,653.)+.5;
  float so=0.;if(all(greaterThan(hu,vec2(-.3)))&&all(lessThan(hu,vec2(1.3)))){for(int i=0;i<9;i++){float a=float(i)*2.4,dd=sqrt(float(i)/9.)*(.02+sombraZ*.22);so+=textureLod(tH,hu+vec2(cos(a),sin(a)*.6)*dd,1.+sombraZ*5.).a;}so/=9.;}
  g*=1.-so*(1.-cae)*mix(.75,.38,sombraZ);
  float vi=1.-.55*smoothstep(.3,1.15,length((s-.5)*vec2(min(asp,1.4),1.)*1.3));
  g*=mix(mix(.50,.96,foco)*vi,1.32,smoothstep(18.,75.,vh));
  g=pow(g,vec3(1.08))*vec3(1.03,.98,.93);
  col=mix(col,g,bor);
 }
 col=mix(col,vec3(1.,.985,.95),ti*tit*titF);
 col+=(h1(s*913.7+fract(T))-.5)/160.;
 o=vec4(col,1.);
}`.replace(/G_/g, `vec2(${G[0]}.,${G[1]}.)`).replace('textureQueryLodX(uv)*0.+', '').replace('Rs_', 'pxH').replace('uniform float mano;', 'uniform float mano,pxH;');

const VL = `#version 300 es
in vec2 g;out vec2 v;out vec3 n;out float hz;
uniform vec2 C;uniform float vh,asp,ky,uni,enr;uniform vec3 pos,rot;uniform vec2 org;
void main(){
 v=g;vec2 k=(g-.5)*vec2(383.5,653.);float x=k.x/190.,y=k.y/326.;
 float ax=x+.16*y;
 vec3 P=vec3(k,enr*(70.*ax*ax+46.*y*y-34.*x*y+16.*sin(y*5.+x*2.)));
 vec3 N=normalize(vec3(-enr*(140.*ax-34.*y)/190.,-enr*(92.*y-34.*x+80.*cos(y*5.))/326.,1.));
 float a=rot.x,b=rot.y,c=rot.z;
 mat3 X=mat3(1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)),Y=mat3(cos(b),0,-sin(b),0,1,0,sin(b),0,cos(b)),Z=mat3(cos(c),sin(c),0,-sin(c),cos(c),0,0,0,1);
 mat3 M=Z*Y*X;P=M*P+vec3(0,0,pos.z);n=M*N;hz=pos.z;
 float per=1700./max(200.,1700.-P.z);
 vec2 w=org+(P.xy*per+pos.xy)*uni*vec2(1,ky);
 vec2 s=(w-C)/(vec2(asp,1.)*vh);gl_Position=vec4(s.x*2.,-s.y*2.,0,1);
}`;
const FL = COMUN + `
in vec2 v;in vec3 n;in float hz;out vec4 o;uniform sampler2D tH;uniform float luz,des,ap;
void main(){vec4 t=texture(tH,v,des);if(t.a<.01)discard;vec3 N=normalize(n);bool rev=!gl_FrontFacing;
 vec3 S=normalize(vec3(-.5,-.62,.72));float d=abs(N.z)>0.?dot(rev?-N:N,S):0.;
 float dif=mix(.42,1.16,smoothstep(-.35,.9,d));
 float tras=max(0.,-dot(N,S)*(rev?-1.:1.))*.5;
 vec3 c=t.rgb;if(rev)c=mix(c,vec3(dot(c,vec3(.33))),.22)*vec3(.98,.95,.86);
 c*=mix(1.,dif,luz);c+=t.rgb*vec3(1.,.72,.2)*tras*luz;
 o=vec4(c,t.a*ap);}`;

function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.bindAttribLocation(p, 0, vs === VS ? 'a' : 'g'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
  return { p, u };
}
let P1, P2;
try { P1 = prog(VS, FS); P2 = prog(VL, FL); } catch (e) { console.error(e); return fallo(); }

const vaS = gl.createVertexArray(); gl.bindVertexArray(vaS);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
function malla(nx, ny) {
  const v = [], x = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; x.push(a, b, a + 1, a + 1, b, b + 1); }
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(x), gl.STATIC_DRAW);
  return { va, n: x.length };
}
const mG = malla(24, 36), mP = malla(5, 8);

/* ---------- texturas, con progreso real ---------- */
let W, H, asp, ancho; const maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE);
const mide = () => { const r = hero.getBoundingClientRect(); W = Math.max(320, r.width); H = Math.max(420, cv.clientHeight || innerHeight); asp = W / H; };
mide(); ancho = W > 640 && maxT >= 3000;
const RX = ancho ? [-170, 1319.52] : [-60.24, 759.77];
const V = window.ALMEZ_IMG || 'img/';
const lista = { tA: ancho ? 'arbol-ancho.jpg' : 'arbol-movil.jpg', tM: ancho ? 'mask-ancho.jpg' : 'mask-movil.jpg', tC: 'cielo.png', tL: 'hojarasca.jpg', tN: 'hojarasca-sin.jpg', tH: 'hoja.webp' };
const pesos = { tA: ancho ? 7e5 : 5e5, tM: 48e4, tC: 7e3, tL: 38e4, tN: 85e4, tH: 58e3 }, got = {}, tex = {};
const pinta = () => { const t = Object.values(pesos).reduce((a, b) => a + b), g = Object.values(got).reduce((a, b) => a + b, 0); barra.style.transform = `scaleX(${Math.min(1, g / t)})`; };
async function trae(k) {
  const r = await fetch(V + lista[k]); if (!r.ok) throw new Error(lista[k]);
  const partes = []; let n = 0;
  if (r.body) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; partes.push(value); n += value.length; got[k] = Math.min(n, pesos[k]); pinta(); } } else partes.push(await r.arrayBuffer());
  got[k] = pesos[k]; pinta();
  const tipo = /png$/.test(lista[k]) ? 'image/png' : /webp$/.test(lista[k]) ? 'image/webp' : 'image/jpeg';
  const url = URL.createObjectURL(new Blob(partes, { type: tipo })), im = new Image(); im.src = url; await im.decode();
  const t = tex[k] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, k === 'tH' ? gl.RGBA : gl.RGB, k === 'tH' ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, im);
  const mip = k !== 'tC'; if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  const wr = k === 'tN' ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
  URL.revokeObjectURL(url);
}

/* ---------- el nombre se dibuja entre el cielo y el árbol ---------- */
const tc = document.createElement('canvas'), tx = tc.getContext('2d'); tex.tT = gl.createTexture();
let est, esc = 1, lentos = 0, cuenta = 0; // encuadre y calidad adaptable
function encuadra() {
  mide();
  const dpr = Math.min(devicePixelRatio || 1, W > 900 ? 1.75 : 2.25) * esc;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const mov = asp < 1.12; hero.classList.toggle('alto', mov);
  let vh1, C1, A0, vh0;
  if (mov) { vh1 = Math.max(612 / asp, 980); C1 = [345, 934 - vh1 / 2]; A0 = [.5, .63]; vh0 = Math.max(730 / asp, 1180) / K; }
  else { vh1 = Math.min(900, 1486 / asp); const w = vh1 * asp; C1 = [Math.max(-167 + w / 2, 350 + .15 * w), 884 - vh1 / 2]; C1[0] = Math.min(C1[0], 1318 - w / 2); A0 = [.32, .52]; vh0 = 980 / K; }
  const C0 = [G[0] - (A0[0] - .5) * asp * vh0, G[1] - (A0[1] - .5) * vh0];
  est = { mov, vh0, vh1, C0, C1 };
  const q = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * q), ch = Math.round(H * q); tc.width = cw; tc.height = ch;
  tx.fillStyle = '#000'; tx.fillRect(0, 0, cw, ch); tx.fillStyle = '#fff'; tx.textBaseline = 'alphabetic';
  let f = 200; const F = z => `500 ${z}px "Ibarra Real Nova", "Hoefler Text", Georgia, serif`; tx.font = F(f);
  const an = tx.measureText('Almez').width / f, copaY = (118 - (C1[1] - vh1 / 2)) / vh1 * ch;
  let x, y;
  if (mov) { f = Math.min(cw * .9 / an, copaY * .55); y = copaY + f * .07; x = (cw - an * f) / 2; }
  else { f = Math.min(cw * .44 / an, ch * .42); x = cw * .965 - an * f; y = ch * .17 + f * .62; }
  tx.font = F(f); tx.fillText('Almez', x, y);
  hero.style.setProperty('--lx', ((700 - C1[0]) / (asp * vh1) + .5) * W + 'px'); hero.style.setProperty('--ty', (y / q) + 'px'); hero.style.setProperty('--tx', (x / q) + 'px'); hero.style.setProperty('--tt', ((y - f * .72) / q) + 'px');
  hero.classList.toggle('corto', mov && (y - f * .72) / q < 172);
  gl.bindTexture(gl.TEXTURE_2D, tex.tT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tc);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
}

/* ---------- guion ---------- */
let posada = 0;
const CAE = 5.0, NOMBRE = 1.5, ALEJA = 5.4, FIN = CAE + NOMBRE + ALEJA;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let t = quieto ? FIN : 0, T = 0, ult = 0, vel = 1, visible = true, foco = null, zf = 0, pf = null, listo = false, mv = [0, 0], mo = [0, 0];
const semilla = i => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
const caen = Array.from({ length: 11 }, (_, i) => ({ s: semilla(i + 1), r: semilla(i + 40), f: semilla(i + 80), v: 1 / (13 + 11 * semilla(i + 120)) }));

function puntoFoco(z) { // cámara final: general o acercada a un punto
  const e = est; if (!pf) return { vh: e.vh1, C: e.C1 };
  const vh = e.mov ? 520 : 430, a = e.mov ? [.5, .27] : [.33, .5];
  const Cx = [pf[0] - (a[0] - .5) * asp * vh, pf[1] - (a[1] - .5) * vh];
  return { vh: Math.exp(mx(Math.log(e.vh1), Math.log(vh), z)), C: [mx(e.C1[0], Cx[0], z), mx(e.C1[1], Cx[1], z)] };
}
function dibuja() {
  const e = est, tf = cl(t / CAE), z = cl((t - CAE - NOMBRE) / ALEJA), ez = z < .5 ? 4 * z * z * z : 1 - Math.pow(-2 * z + 2, 3) / 2;
  const fin = puntoFoco(zf);
  const vh = Math.exp(mx(Math.log(e.vh0), Math.log(fin.vh), ez)), kk = (vh - e.vh0) / (fin.vh - e.vh0);
  const C = [mx(e.C0[0], fin.C[0], kk), mx(e.C0[1], fin.C[1], kk)];
  const ky = mx(1, .34, ss(.15, .75, ez));
  /* la hoja: cae, planea y se posa justo donde estaba en la fotografía */
  const q = 1 - tf, am = Math.pow(q, .72), fi = 2.1 + tf * 10.5, alto = e.vh0 * K, anch = alto * asp;
  const sw = Math.sin(fi) * am;
  const px = sw * Math.min(420, anch * .36), py = -(alto * .98) * Math.pow(q, 1.25) + Math.cos(fi * 2) * 46 * am, pz = 620 * Math.pow(q, 1.1);
  const rot = [.95 * am * Math.cos(fi + .7) - .25 * am, 1.05 * Math.cos(fi) * am, .85 * sw + .5 * q * q], enr = Math.min(1.25, q * 3.2);
  if (tf >= 1 && !posada) { posada = 1; if (t < CAE + 1) dispatchEvent(new Event('almez:posada')); } if (tf < .9) posada = 0;
  const cae = ss(.985, 1, tf), focoL = ss(.62, 1, tf);
  const dpr = cv.height / H;
  gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); gl.useProgram(P1.p); gl.bindVertexArray(vaS);
  ['tA', 'tM', 'tC', 'tL', 'tN', 'tH', 'tT'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(P1.u[k], i); });
  const u = P1.u, f1 = (k, v) => gl.uniform1f(u[k], v);
  gl.uniform2f(u.C, C[0], C[1]); gl.uniform2f(u.Rx, RX[0], RX[1]); gl.uniform2f(u.mv, mv[0] * kk, mv[1] * kk);
  f1('vh', vh); f1('asp', asp); f1('T', T); f1('ky', ky); f1('la', 1 - ss(60, 300, vh)); f1('foco', focoL); f1('cae', cae); f1('pxH', H * dpr);
  f1('mano', quieto ? 0 : 1); f1('sombraZ', cl(pz / 620)); gl.uniform4f(u.leaf, px + pz * .28, py + pz * .42, rot[2], 1 + pz * .0003);
  const nm = ss(CAE - .1, CAE + NOMBRE, t);
  f1('tit', quieto ? 1 - zf : nm * (1 - zf)); f1('titF', 1 - ss(26, 210, vh));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.useProgram(P2.p);
  const v = P2.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.tH); gl.uniform1i(v.tH, 0);
  gl.uniform2f(v.C, C[0], C[1]); gl.uniform1f(v.vh, vh); gl.uniform1f(v.asp, asp);
  if (cae < 1) {
    gl.bindVertexArray(mG.va); gl.uniform1f(v.ky, 1); gl.uniform1f(v.uni, 1 / K); gl.uniform1f(v.enr, enr); gl.uniform2f(v.org, G[0], G[1]);
    gl.uniform3f(v.pos, px, py, pz); gl.uniform3f(v.rot, ...rot); gl.uniform1f(v.luz, ss(0, .25, q)); gl.uniform1f(v.des, 0); gl.uniform1f(v.ap, 1 - cae);
    gl.drawElements(gl.TRIANGLES, mG.n, gl.UNSIGNED_SHORT, 0);
  }
  /* hojas que siguen cayendo del árbol */
  const hay = quieto ? 0 : ss(.8, 1, z);
  if (hay > 0) {
    gl.bindVertexArray(mP.va); gl.uniform1f(v.ky, 1); gl.uniform1f(v.enr, 1.6); gl.uniform1f(v.luz, 1); gl.uniform1f(v.des, -.6);
    for (const h of caen) {
      const k = (T * h.v + h.s) % 1, x0 = 90 + h.r * 540, y0 = 430 + h.f * 130, y1 = 690 + h.s * 190, m = T * (1.1 + h.f) + h.s * 9;
      gl.uniform2f(v.org, x0 + Math.sin(m) * 17 + k * 46, mx(y0, y1, k) + Math.cos(m * 2) * 4); gl.uniform3f(v.pos, 0, 0, 0);
      gl.uniform1f(v.uni, .019 + h.r * .013); gl.uniform3f(v.rot, Math.cos(m) * 1.1, Math.sin(m * .9) * 1.3, m * .5);
      gl.uniform1f(v.ap, hay * ss(0, .08, k) * (1 - ss(.9, 1, k))); gl.drawElements(gl.TRIANGLES, mP.n, gl.UNSIGNED_SHORT, 0);
    }
  }
  for (const b of puntos) { const p = [+b.dataset.u, +b.dataset.v]; b.style.transform = `translate(${((p[0] - C[0]) / (asp * vh) + .5) * W}px,${((p[1] - C[1]) / vh + .5) * H}px)`; }
  const h = hero.classList; h.toggle('nombre', t > CAE + .3); h.toggle('lista', t >= FIN - 1.1);
}
const puntos = document.getElementsByClassName('punto');
let raf = 0;
function ciclo(n) {
  raf = 0; if (!listo || !visible || document.hidden) return;
  const dt = Math.min(.05, (n - ult) / 1000 || 0); ult = n; T += dt; if (listo) t = Math.min(FIN, t + dt * vel);
  if (listo && dt > 0 && !quieto) { cuenta++; if (dt > .027) lentos++; if (cuenta >= 45) { if (lentos > 24 && esc > .5) { esc = Math.max(.5, esc * .78); encuadra(); } cuenta = lentos = 0; } }
  const ob = foco ? 1 : 0; zf += (ob - zf) * (1 - Math.exp(-dt * 3.1)); if (quieto) zf = ob; if (!foco && zf < .004) { zf = 0; pf = null; }
  mv[0] += (mo[0] - mv[0]) * .04; mv[1] += (mo[1] - mv[1]) * .04;
  dibuja(); if (!quieto || Math.abs(ob - zf) > .001) pide();
}
const pide = () => { if (!raf) raf = requestAnimationFrame(ciclo); };

window.ALMEZ = {
  ver(p) { t = FIN; if (p && foco && !quieto) { /* de un punto a otro sin salir */ } foco = p; if (p) pf = p; pide(); },
  repetir() { foco = null; zf = 0; pf = null; vel = 1; t = 0; hero.classList.remove('lista', 'nombre'); pide(); },
  saltar() { vel = 7; },
  paso(s, z = 0, p = null, sin) { if (sin) { tx.fillRect(0, 0, 0, 0); tx.fillStyle = '#000'; tx.fillRect(0, 0, tc.width, tc.height); gl.bindTexture(gl.TEXTURE_2D, tex.tT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tc); } t = s; T = s; zf = z; pf = p; dibuja(); }, FIN
};
const acelera = () => { if (t < FIN) vel = Math.max(vel, 4); };
addEventListener('scroll', () => { if (scrollY > 24) acelera(); }, { passive: true });
if (matchMedia('(hover:hover)').matches && !quieto) hero.addEventListener('pointermove', e => { mo = [(e.clientX / W - .5) * -1.6, (e.clientY / H - .5) * -.9]; });
let aW = 0, aH = 0;
new ResizeObserver(() => { if (!listo) return; const w = hero.clientWidth, h = cv.clientHeight; if (w === aW && Math.abs(h - aH) < 2) return; aW = w; aH = h; encuadra(); dibuja(); }).observe(hero);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { ult = performance.now(); pide(); } }).observe(hero);
document.addEventListener('visibilitychange', () => { ult = performance.now(); pide(); });
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fallo(); });

const fuente = document.fonts ? Promise.race([document.fonts.load('500 200px "Ibarra Real Nova"', 'Almez'), new Promise(r => setTimeout(r, 2500))]) : 0;
Promise.all([...Object.keys(lista).map(trae), fuente]).then(() => {
  encuadra(); aW = hero.clientWidth; aH = cv.clientHeight; listo = true; carga.classList.add('fuera'); cv.classList.add('ok'); ult = performance.now(); pide();
}).catch(e => { console.error(e); fallo(); });
})();
