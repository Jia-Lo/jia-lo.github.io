(()=>{'use strict';
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const H=document.documentElement,fo=$$('.folio'),ids=fo.map(f=>f.id),nom=fo.map(f=>f.getAttribute('aria-label'));
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches,ancho=()=>innerWidth>=900;
let i=0,paso=null;
/* ---------- estado ---------- */
function pinta(){fo.forEach((f,k)=>f.classList.toggle('act',k===i));$('#nt').textContent=nom[i];$('#nn').textContent=i?`Página ${i} de ${fo.length-1}, ver índice`:'Ver índice';
 $('#ant').disabled=!i;$('#sig').disabled=i===fo.length-1;$$('#dlg a').forEach(a=>a.getAttribute('href')==='#'+ids[i]?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 [i-1,i+1].forEach(k=>fo[k]&&$$('img',fo[k]).forEach(m=>{m.loading='eager'}));cierra()}
function fija(k){i=k;pinta();scrollTo(0,0);history.replaceState(null,'','#'+ids[k]);if(ids[k]==='piezas')desmonta()}
/* ---------- paso de página ---------- */
function calco(k,y){const d=document.createElement('div');d.className='cl';d.style.cssText=`width:${H.clientWidth}px;top:${-y}px`;const c=fo[k].cloneNode(true);c.classList.add('act');$$('[id]',c).forEach(e=>e.removeAttribute('id'));c.removeAttribute('id');$$('img',c).forEach(m=>{m.loading='eager'});d.append(c);return d}
function prepara(k,dir){const W=H.clientWidth,y=scrollY,n=document.createElement('div');n.id='paso';n.setAttribute('aria-hidden','true');n.inert=true;
 const caja=(cls,css,k2,y2,off)=>{const e=document.createElement('div');e.className=cls;e.style.cssText=css;if(k2!=null){const c=calco(k2,y2);c.style.left=-off+'px';e.append(c)}const s=document.createElement('div');s.className='som';e.append(s);return e};
 const g=document.createElement('div');g.className='giro';let pon;
 if(ancho()){const M=W/2;
  n.append(caja('me',`left:0;width:${M}px`,dir>0?i:k,dir>0?y:0,0),caja('me',`left:${M}px;width:${M}px`,dir>0?k:i,dir>0?0:y,M));
  g.style.cssText=`width:${M}px;left:${dir>0?M:0}px;transform-origin:${dir>0?'0':'100%'} 50%`;
  const a=caja('cara','',i,y,dir>0?M:0),b=caja('cara rev','',k,0,dir>0?0:M);g.append(a,b);n.append(g);const so=$$('.som',n);
  pon=p=>{g.style.transform=`rotateY(${-dir*180*p}deg)`;const s=Math.sin(p*Math.PI);so[dir>0?1:0].style.opacity=.32*(1-p);so[dir>0?0:1].style.opacity=.22*Math.max(0,p-.5)*2*(1-p)*2;so[2].style.opacity=.3*s;so[3].style.opacity=.3*s}
 }else{const ab=dir>0?k:i,ar=dir>0?i:k;n.append(caja('me','left:0;right:0',ab,dir>0?0:y,0));g.style.cssText='left:0;right:0;transform-origin:0 50%';g.append(caja('cara','',ar,dir>0?y:0,0));n.append(g);const so=$$('.som',n);
  pon=p=>{const q=dir>0?p:1-p;g.style.transform=`rotateY(${-104*q}deg)`;so[0].style.opacity=.34*(1-q);so[1].style.opacity=.34*q}}
 document.body.append(n);pon(0);return{n,pon,k,p:0,dir}}
function anima(o,a,ms,fin){const d=o.p,t0=performance.now();o.viva=true;(function f(t){const u=Math.min(1,Math.max(0,(t-t0)/ms)),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;o.p=d+(a-d)*e;o.pon(o.p);u<1?requestAnimationFrame(f):fin()})(t0)}
function acaba(o,si){anima(o,si?1:0,(quieto?1:ancho()?820:560)*Math.max(.35,Math.abs((si?1:0)-o.p)),()=>{if(si)fija(o.k);o.n.remove();paso=null})}
function ve(k){if(paso||k===i||k<0||k>=fo.length)return;if(quieto||H.classList.contains('seguido')){fija(k);return}paso=prepara(k,k>i?1:-1);acaba(paso,true)}
$('#ant').onclick=()=>ve(i-1);$('#sig').onclick=()=>ve(i+1);
addEventListener('keydown',e=>{if(/INPUT/.test(e.target.tagName)||$('#dlg').open||H.classList.contains('seguido'))return;if(e.key==='ArrowRight')ve(i+1);if(e.key==='ArrowLeft')ve(i-1);if(e.key==='Escape')cierra()});
/* el dedo mueve la hoja */
let t=null;
addEventListener('touchstart',e=>{if(paso||e.touches.length>1||H.classList.contains('seguido')||e.target.closest('.nodrag,.lup.on,dialog,.barra,#nota')){t=null;return}t={x:e.touches[0].clientX,y:e.touches[0].clientY,h:performance.now(),o:null}},{passive:true});
addEventListener('touchmove',e=>{if(!t)return;const dx=e.touches[0].clientX-t.x,dy=e.touches[0].clientY-t.y;
 if(!t.o){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){t=null;return}if(Math.abs(dx)<14)return;const k=i+(dx<0?1:-1);if(k<0||k>=fo.length){t=null;return}if(quieto){t=null;ve(k);return}t.x0=t.x+(dx<0?-14:14);t.o=paso=prepara(k,dx<0?1:-1)}
 e.cancelable&&e.preventDefault();const m=(e.touches[0].clientX-t.x0)*-t.o.dir/(innerWidth*.85);t.o.p=Math.max(0,Math.min(1,m));t.o.pon(t.o.p)},{passive:false});
const suelta=()=>{if(!t||!t.o){t=null;return}const o=t.o,v=o.p/Math.max(1,performance.now()-t.h);t=null;acaba(o,o.p>.3||v>.0009)};
addEventListener('touchend',suelta);addEventListener('touchcancel',suelta);
/* ---------- enlaces, notas y glosario ---------- */
const nota=$('#nota');let vuelve=null;
function cierra(){nota.hidden=true;if(vuelve&&document.contains(vuelve)&&nota.contains(document.activeElement))vuelve.focus({preventScroll:true});vuelve=null}
$('button',nota).onclick=cierra;
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a){return}const id=a.getAttribute('href').slice(1),d=document.getElementById(id);if(!d)return;
 if(a.matches('.r,.g')){e.preventDefault();const c=$('div',nota);c.innerHTML=a.matches('.r')?`<b>Fuente ${id.slice(1)}.</b> ${d.innerHTML}`:`<b>${$('dt',d).textContent}.</b> ${$('dd',d).textContent}`;nota.hidden=false;vuelve=a;return}
 const k=ids.indexOf(id);if(k<0)return;if(H.classList.contains('seguido'))return;e.preventDefault();$('#dlg').open&&$('#dlg').close();ve(k)});
const dlg=$('#dlg');$('#ind').onclick=()=>dlg.showModal();$('#dx').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
$('#todo').onclick=()=>{dlg.close();H.classList.add('seguido');const b=document.createElement('button');b.textContent='Volver a pasar páginas';b.id='rep2';b.style.cssText='position:fixed;right:12px;bottom:12px;z-index:21;background:#1E2A26;color:#fff;border:0;border-radius:4px;padding:.8em 1.1em;font-weight:600';b.onclick=()=>{H.classList.remove('seguido');b.remove();pinta();scrollTo(0,0)};document.body.append(b);fo[i].scrollIntoView()};
addEventListener('hashchange',()=>{const k=ids.indexOf(location.hash.slice(1));if(k>=0&&k!==i&&!H.classList.contains('seguido'))ve(k)});
/* ---------- la lámina se desmonta ---------- */
let des=0;
async function desmonta(){const f=$('#piezas'),en=$('.ent',f),im=$$('.pi img',f);if(quieto)return;const yo=++des;im.forEach(m=>{m.getAnimations().forEach(a=>a.cancel());m.style.opacity=0});$$('figcaption',f).forEach(c=>{c.getAnimations().forEach(a=>a.cancel());c.style.opacity=0});
 await Promise.all([en,...im].map(m=>m.decode?m.decode().catch(()=>{}):0));if(yo!==des)return;
 const mov=!ancho(),alto=mov?Math.min(innerHeight*.72,H.clientWidth*1.45):Math.min(innerHeight-230,$('.desp',f).offsetHeight);en.style.height=alto+'px';
 const E=en.getBoundingClientRect();en.animate([{opacity:0},{opacity:1}],{duration:260,fill:'forwards'});await new Promise(r=>setTimeout(r,850));if(yo!==des)return;
 en.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'});
 im.forEach((m,n)=>{const r=m.getBoundingClientRect(),[l,tp,w]=m.dataset.b.split(',').map(Number),s=E.width*w/100/r.width;m.style.opacity=1;
  m.animate([{transform:`translate(${E.left+E.width*l/100-r.left}px,${E.top+E.height*tp/100-r.top}px) scale(${s})`},{transform:'none'}],{duration:1250,delay:120+n*70,easing:'cubic-bezier(.6,0,.15,1)',fill:'backwards'});
  const c=m.closest('.pz').querySelector('figcaption');c.style.opacity=1;c.animate([{opacity:0},{opacity:1}],{duration:450,delay:1050+n*70,fill:'backwards'})})}
$('#rep').onclick=()=>{scrollTo({top:0});desmonta()};
/* ---------- lupa ---------- */
$$('.lup').forEach(c=>{const b=$('.blupa',c),m=$('img',c);let L=null;const Z=2.6;
 b.onclick=()=>{const on=c.classList.toggle('on');b.textContent=on?'Quitar lupa':'Lupa';if(on){L=document.createElement('div');L.className='lente';c.append(L);const r=m.getBoundingClientRect(),q=c.getBoundingClientRect();pon(r.left+r.width*.45,r.top+r.height*.55)}else{L.remove();L=null}};
 function pon(x,y,tac){const r=m.getBoundingClientRect(),q=c.getBoundingClientRect(),u=Math.max(0,Math.min(1,(x-r.left)/r.width)),v=Math.max(0,Math.min(1,(y-r.top)/r.height));const R=95;
  L.style.left=r.left-q.left+u*r.width+'px';L.style.top=r.top-q.top+v*r.height-(tac?120:0)+'px';L.style.backgroundImage=`url("${m.currentSrc||m.src}")`;L.style.backgroundSize=`${r.width*Z}px ${r.height*Z}px`;L.style.backgroundPosition=`${R-3-u*r.width*Z}px ${R-3-v*r.height*Z}px`}
 c.addEventListener('pointermove',e=>L&&pon(e.clientX,e.clientY,e.pointerType==='touch'));c.addEventListener('pointerdown',e=>L&&!e.target.closest('button')&&pon(e.clientX,e.clientY,e.pointerType==='touch'))});
/* ---------- clave ---------- */
const K={a:['¿Cómo salen los nervios de la hoja?','Mira el envés, justo donde empieza el limbo.',[['Tres nervios principales nacen juntos en la base','b'],['Un nervio central con laterales paralelos, en espina de pez','olmo']]],
b:['¿Hasta dónde llegan los dientes?','Cuenta los de un solo lado.',[['Solo en el tercio superior: de 8 a 16','sin'],['Por casi todo el borde: más de 20','c']]],
c:['¿Qué forma tiene la hoja?','Mide el largo y el ancho en la parte más ancha.',[['Al menos el doble de larga que de ancha, con una punta muy larga y fina','aus'],['Ancha, casi en corazón, con la punta corta','occ']]]};
const X={olmo:['Un olmo (<i>Ulmus</i>)','Confírmalo con el fruto, plano y con ala, y con la corteza parda y muy agrietada.'],sin:['<i>Celtis sinensis</i>, almez de China','Confírmalo con la hoja brillante y el fruto de 5 a 8 mm, pardo rojizo al madurar.'],aus:['<i>Celtis australis</i>, el almez','Confírmalo con el haz áspero y el fruto negro de 8,5 a 12 mm, con pedúnculo largo.'],occ:['<i>Celtis occidentalis</i>, almez americano','Confírmalo con el fruto de 8 a 11 mm y con 30 a 40 dientes por lado que llegan hasta la base.']};
const cl=$('#cl');let ruta=['a'];
function clave(foco){const k=ruta[ruta.length-1],q=K[k];cl.innerHTML=q?`<h3 tabindex="-1">${q[0]}</h3><p>${q[1]}</p><div class="op">${q[2].map(o=>`<button type="button" data-k="${o[1]}">${o[0]}</button>`).join('')}</div>`:`<p class="pie">Lo más probable</p><h3 tabindex="-1">${X[k][0]}</h3><p>${X[k][1]}</p>`;
 if(ruta.length>1)cl.insertAdjacentHTML('beforeend',`<button type="button" class="atr" data-k="<">Volver a la pregunta anterior</button>`);foco&&$('h3',cl).focus({preventScroll:true})}
cl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.dataset.k==='<'?ruta.pop():ruta.push(b.dataset.k);clave(true)});clave();
/* ---------- semilla necesaria ---------- */
const nf=n=>n.toLocaleString('es-ES',{maximumFractionDigits:n<10?1:0}),cp=$('#cp'),cg=$('#cg'),cx=$('#cx');
function calc(){const n=Math.min(1e5,Math.max(0,+cp.value||0)),s=Math.ceil(n/(cg.value/100)/(1-cx.value/100));$('#cgo').textContent=cg.value+' %';$('#cxo').textContent=cx.value+' %';const a=s/9600*1000,b=s/3800*1000,k=b>=1000;
 $('#cr').innerHTML=n?`Siembra unas <b>${nf(s)} semillas</b>: entre ${nf(k?a/1000:a)} y ${nf(k?b/1000:b)} ${k?'kg':'g'}.`:'Escribe cuántas plantas quieres.'}
[cp,cg,cx].forEach(e=>e.addEventListener('input',calc));calc();
/* arranque */
const k0=ids.indexOf(location.hash.slice(1));i=k0>0?k0:0;pinta();if(ids[i]==='piezas')desmonta();
})();
