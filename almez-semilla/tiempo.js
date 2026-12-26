/* Secuencia del tiempo: de la semilla al árbol de 160 años. Fotogramas de una recreación en 3D. */
(() => {
const $ = s => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = window.TIEMPO, nS = T.semilla.length, nA = T.edades.length, N = nS + nA, im = new Array(N);
const url = i => 'img/t/' + String(i).padStart(3, '0') + '.webp';
let cola = [], enc = 0, vistas = [];
for (const p of [12, 6, 3, 1]) for (let i = 0; i < N; i++) if ((i % p === 0 || i === N - 1) && !cola.includes(i)) cola.push(i);
const carga = () => { while (enc < 6 && cola.length) { const i = cola.shift(), m = new Image(); enc++; m.onload = () => { im[i] = m; enc--; vistas.forEach(f => f()); carga(); }; m.onerror = () => { enc--; carga(); }; m.src = url(i); } };
let empezada = false; const empieza = () => { if (!empezada) { empezada = true; carga(); } };
const cerca = x => { x = Math.round(x); for (let d = 0; d < N; d++) { if (im[x - d]) return x - d; if (im[x + d]) return x + d; } return -1; };
function pinta(cv, x, modo) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height; if (!w) return;
  const a = Math.floor(x), b = Math.min(N - 1, a + 1), f = x - a; let k = im[a] && im[b] ? a : cerca(x); if (k < 0) return;
  const alto = modo === 'der' && h > w * 1.1, l = alto ? Math.max(w, h * .82) : Math.max(w, h), an = modo === 'der' && w > h, px = an ? w - h : (w - l) / 2, s = an ? h : l, py = an ? 0 : alto ? h - l : (h - l) / 2;
  const cielo = m => { if (!alto) return; if (!m.k) { m.k = document.createElement('canvas'); m.k.width = 5; m.k.height = 1; m.k.getContext('2d').drawImage(m, 0, 0, m.naturalWidth * .3, 3, 0, 0, 5, 1); } c.drawImage(m.k, 0, 0, 5, 1, px, 0, s, py + 1); };
  c.globalAlpha = 1; cielo(im[k]); c.drawImage(im[k], px, py, s, s);
  if (k === a && im[b] && f > .02 && !(a === nS - 1)) { c.globalAlpha = f; cielo(im[b]); c.drawImage(im[b], px, py, s, s); c.globalAlpha = 1; }
  if (a === nS - 1 && im[b]) { c.globalAlpha = f; cielo(im[b]); c.drawImage(im[b], px, py, s, s); c.globalAlpha = 1; }
}
const mide = cv => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, 1500 / (Math.max(r.width, r.height) * d)); cv.width = r.width * d * k; cv.height = r.height * d * k; };
const edadA = e => { const E = T.edades; if (e <= E[0]) return nS; for (let i = 1; i < nA; i++) if (e <= E[i]) return nS + i - 1 + (e - E[i - 1]) / (E[i] - E[i - 1]); return N - 1; };

/* ---------- relato que avanza con el dedo ---------- */
const sec = $('#semilla'), cv = $('#tiempo'), fr = $('#frase'), cu = $('#cuando'), hi = $('#hilo i');
const CORTE = .60, E = [[0, 'Otoño', 'Todo empieza con un fruto de un centímetro.'], [.115, 'Semanas después', 'Lo dulce se va. Queda lo importante.'], [.25, 'Invierno', 'El frío la prepara.'], [.345, 'Primavera', 'Antes de buscar la luz, busca el agua.'], [.45, 'Primavera', 'Y entonces, la luz.'], [CORTE, 0, 'Tres veranos frágiles.'], [.695, 0, 'Ya casi no te necesita.'], [.77, 0, 'Crece aunque nadie lo mire.'], [.86, 0, 'Da sombra a quien no lo plantó.'], [.925, 0, 'Quien lo plantó ya no está.'], [.978, 0, 'Y sigue creciendo.']];
let ult = -1, q = 0, x = 0, meta = 0;
const cuadro = p => { if (p < CORTE) { const t = p / CORTE, S = T.semilla; let i = 1; while (i < nS - 1 && S[i] < t) i++; return i - 1 + Math.min(1, Math.max(0, (t - S[i - 1]) / (S[i] - S[i - 1]))); } return nS - 1 + Math.min(nA, (p - CORTE) / (.985 - CORTE) * nA); };
function dibuja(p) {
  pinta(cv, Math.min(N - 1, cuadro(p)), 'der'); hi.style.transform = `scaleY(${p})`;
  let k = 0; while (k < E.length - 1 && p >= E[k + 1][0]) k++;
  if (k !== ult) { ult = k; fr.classList.remove('ok'); setTimeout(() => { fr.textContent = E[ult][2]; fr.classList.add('ok'); }, quieto ? 0 : 230); }
  if (E[k][1]) cu.textContent = E[k][1]; else { const c = cuadro(p) - nS, i = Math.max(0, Math.min(nA - 1, Math.floor(c))), j = Math.min(nA - 1, i + 1), a = Math.round(T.edades[i] + (T.edades[j] - T.edades[i]) * Math.max(0, Math.min(1, c - i))); cu.textContent = a + (a === 1 ? ' año' : ' años'); }
}
const prog = () => { const r = sec.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
const paso = () => { q = 0; x += (meta - x) * (quieto ? 1 : .22); if (Math.abs(meta - x) < .0004) x = meta; dibuja(x); if (x !== meta) q = requestAnimationFrame(paso); };
const pide = () => { meta = prog(); if (!q) q = requestAnimationFrame(paso); };
addEventListener('scroll', () => { if (dentro) pide(); }, { passive: true }); let dentro = false;
new IntersectionObserver(([e]) => { dentro = e.isIntersecting; if (dentro) { empieza(); pide(); } }, { rootMargin: '60% 0px' }).observe(sec);
new ResizeObserver(() => { mide(cv); dibuja(x); }).observe(cv); vistas.push(() => { if (dentro) dibuja(x); });
/* reproducción automática: desplaza la página sola y para en cuanto se toca */
const bt = $('#solo'); let auto = 0; const para = () => { if (auto) { cancelAnimationFrame(auto); auto = 0; bt.textContent = 'Verlo solo'; } };
bt.onclick = () => { if (auto) return para(); const r = sec.getBoundingClientRect(), top = scrollY + r.top, L = r.height - innerHeight; let p0 = prog(); if (p0 > .97) p0 = 0; let t0 = 0; bt.textContent = 'Parar'; const f = t => { t0 = t0 || t; const p = p0 + (t - t0) / 38000; scrollTo({ top: top + L * Math.min(1, p), behavior: 'instant' }); if (p < 1) auto = requestAnimationFrame(f); else para(); }; auto = requestAnimationFrame(f); };
['wheel', 'touchmove', 'keydown'].forEach(e => addEventListener(e, para, { passive: true }));

/* ---------- el árbol de tu edad ---------- */
const mc = $('#mio'), ano = $('#ano'), hoy = new Date().getFullYear(), tx = $('#miot'), ms = $('#mios'), mas = $('#mas'); let em = 1, an = 0, nac = 0, sal = 0;
const pm = () => { pinta(mc, edadA(em), 'c'); $('#mioe').textContent = Math.round(em) + (Math.round(em) === 1 ? ' año' : ' años'); };
new ResizeObserver(() => { mide(mc); pm(); }).observe(mc); vistas.push(() => { if (sal) pm(); }); new IntersectionObserver(([e]) => { if (e.isIntersecting) { sal = 1; empieza(); pm(); } }, { rootMargin: '80% 0px' }).observe(mc);
const ve = (h, d, fin) => { cancelAnimationFrame(an); const a = em; let t0 = 0; const f = t => { t0 = t0 || t; const k = quieto ? 1 : Math.min(1, (t - t0) / d), z = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); em = a + (h - a) * z; pm(); if (k < 1) an = requestAnimationFrame(f); else fin(); }; an = requestAnimationFrame(f); };
$('#fnac').onsubmit = e => { e.preventDefault(); const v = +ano.value; if (!(v >= 1900 && v <= hoy)) { tx.textContent = `Escribe un año entre 1900 y ${hoy}.`; ms.textContent = ''; ano.focus(); return; } nac = v; em = 1; const ed = hoy - v; mas.hidden = true; tx.textContent = 'Creciendo contigo…'; ms.textContent = ''; ve(Math.max(1, ed), 1600 + ed * 55, () => { tx.textContent = ed < 1 ? 'Acaba de brotar. Como tú.' : `Tendría ${ed} ${ed === 1 ? 'año' : 'años'}, como tú.`; ms.textContent = ed < 4 ? 'Todavía necesita que alguien lo riegue en verano.' : ed < 25 ? 'Ya se vale solo. Y le queda casi todo por crecer.' : 'Ya da sombra. Y todavía es un árbol joven.'; mas.hidden = false; }); };
mas.onclick = () => { mas.hidden = true; tx.textContent = 'Los años pasan…'; ms.textContent = ''; ve(160, 7000, () => { tx.textContent = `En ${nac + 160} seguirá ahí.`; ms.textContent = 'Alguien que aún no ha nacido se sentará a su sombra. Puede que sepa quién lo plantó.'; }); };
window.TIEMPO.ir = (p) => { x = meta = p; dibuja(p); }; window.TIEMPO.listo = () => cola.length + enc; window.TIEMPO.carga = empieza;
})();
