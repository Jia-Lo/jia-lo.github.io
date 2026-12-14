/* Little Warren · cartera en directo */
(() => {
  const C = { warren: "#2B3DFF", rival: "#7D8491", sube: "#0A9F5C", baja: "#E5383B", tinta: "#14152B", t2: "#5B6070", t3: "#8A8F9C", linea: "#E3E5EA" };
  // Paleta validada para los avatares: el color sigue a la acción, no a su posición en la lista
  const PALETA = ["#257de0", "#f47230", "#00a888", "#6a4ce2", "#e24d8b", "#008a17", "#d28e05", "#ec4647"];

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const n = (v, d = 2) => Number(v || 0).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" });
  const eur = (v, d = 2) => n(v, d) + " €";
  const signo = v => (v >= 0.005 ? "+" : v <= -0.005 ? "−" : "");
  const abs = v => Math.abs(v) < 0.005 ? 0 : Math.abs(v);
  const eurS = (v, d = 2) => signo(v) + n(abs(v), d) + " €";
  const pctS = (v, d = 2) => signo(v) + n(abs(v), d) + " %";
  const cls = v => (v >= 0.005 ? "sube" : v <= -0.005 ? "baja" : "plano");
  const dia = f => new Date(f + "T12:00:00");
  const fCorta = f => dia(f).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const fLarga = f => dia(f).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

  let EST, ORD, PRE, graficaHeroe, rango = "todo";
  const graficasDetalle = {};

  async function cargar(ruta, opcional) {
    try {
      const r = await fetch(`${ruta}?v=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) throw new Error(ruta);
      return await r.json();
    } catch (e) { if (opcional) return null; throw e; }
  }

  const fx = () => EST.eurusd_actual || EST.inicio.eurusd || 1;
  const valorPos = p => p.acciones * p.precio_actual / fx();
  const valorTotal = () => EST.efectivo + EST.posiciones.reduce((s, p) => s + valorPos(p), 0);
  const colorDe = (() => {
    let orden;
    return t => {
      if (!orden) {
        orden = [];
        [...EST.operaciones.map(o => o.ticker), ...EST.posiciones.map(p => p.ticker)].forEach(x => { if (!orden.includes(x)) orden.push(x); });
      }
      return PALETA[orden.indexOf(t) % PALETA.length];
    };
  })();

  /* ---------- Mercado ---------- */
  function mercado() {
    const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
    const d = ny.getDay(), m = ny.getHours() * 60 + ny.getMinutes();
    const abierto = d > 0 && d < 6 && m >= 570 && m < 960;
    const el = $("mercado");
    el.textContent = abierto ? "Wall Street abierto" : "Wall Street cerrado";
    el.classList.toggle("abierto", abierto);
  }

  /* ---------- Héroe ---------- */
  function heroe() {
    const valor = valorTotal();
    const ini = EST.inicio;
    const h = EST.historial;
    const ult = h[h.length - 1];
    const bench = ult ? ult.benchmark : ini.capital;
    const total = valor - ini.capital, totalPct = (valor / ini.capital - 1) * 100;
    const ayer = h.length > 1 ? h[h.length - 2].valor : ini.capital;
    const hoy = valor - ayer, hoyPct = (valor / ayer - 1) * 100;
    const [ent, dec] = n(valor).split(",");
    $("valor-total").innerHTML = `${ent}<span class="cent">,${dec} €</span>`;
    $("variacion").innerHTML = `
      <span class="${cls(hoyPct)}">${eurS(Math.abs(hoy) < 1 ? 0 : hoy)} (${pctS(hoyPct)}) en la última sesión</span>
      <span class="${cls(totalPct)}">${eurS(Math.abs(total) < 1 ? 0 : total)} (${pctS(totalPct)}) desde que empezó</span>`;

    // Meta mensual: ventaja sobre el S&P 500 en el mes en curso
    const mes = (ult ? ult.fecha : ini.fecha).slice(0, 7);
    const previos = h.filter(x => x.fecha.slice(0, 7) < mes);
    const base = previos.length ? previos[previos.length - 1] : { valor: ini.capital, benchmark: ini.capital };
    const wMes = (valor / base.valor - 1) * 100, sMes = (bench / base.benchmark - 1) * 100, vMes = wMes - sMes;
    const { objetivo_mensual_min: mn, objetivo_mensual_max: mx } = EST.agente;
    const nombreMes = dia(mes + "-15").toLocaleDateString("es-ES", { month: "long" });

    const peg = $("pegatina");
    const frase = vMes > mx ? ["Va sobrado.", "Que no se le suba a la cabeza."]
      : vMes >= mn ? ["En zona objetivo.", "Así, campeón."]
      : vMes > 0.05 ? ["Por delante, pero raspando.", `Le faltan ${n(mn - vMes)} pts para la meta.`]
      : vMes > -0.05 ? ["Empate técnico.", "El mes acaba de empezar."]
      : ["El S&P le está dando un repaso.", `Va ${n(-vMes)} pts por detrás.`];
    peg.innerHTML = `${frase[0]}<small>${frase[1]}</small>`;
    peg.hidden = false;

    const minE = -6, maxE = 8, pos = v => (Math.max(minE, Math.min(maxE, v)) - minE) / (maxE - minE) * 100;
    $("meta").innerHTML = `
      <div class="meta-texto">
        <span>Meta de ${nombreMes}: ganarle al S&amp;P 500 entre <b>${mn} y ${mx} puntos</b></span>
        <span>Warren <b class="${cls(wMes)}">${pctS(wMes)}</b> &nbsp; S&amp;P 500 <b class="${cls(sMes)}">${pctS(sMes)}</b> &nbsp; Ventaja <b class="${cls(vMes)}">${signo(vMes)}${n(abs(vMes))} pts</b></span>
      </div>
      <div class="regla-meta" role="img" aria-label="Ventaja del mes: ${n(vMes)} puntos. Meta entre ${mn} y ${mx}.">
        <div class="pista"></div>
        <div class="zona" style="left:${pos(mn)}%;width:${pos(mx) - pos(mn)}%"></div>
        <div class="cero" style="left:${pos(0)}%"></div>
        <div class="yo" style="left:${pos(vMes)}%"></div>
      </div>
      <div class="regla-marcas">
        <span style="left:${pos(minE)}%;transform:none">${minE} pts</span>
        <span style="left:${pos(0)}%">0</span>
        <span style="left:${pos(mn)}%">+${mn}</span>
        <span style="left:${pos(mx)}%">+${mx}</span>
        <span style="left:auto;right:0;transform:none">+${maxE} pts</span>
      </div>`;

    graficaPrincipal();
  }

  function datosRango() {
    const h = EST.historial;
    if (rango === "hoy" && EST.intradia && EST.intradia.puntos && EST.intradia.puntos.length) {
      const p = EST.intradia.puntos;
      return { etiquetas: p.map(x => x.hora === "cierre" ? "Cierre" : x.hora), w: p.map(x => x.valor), s: p.map(x => x.benchmark) };
    }
    let lista = h;
    if (rango === "1s") lista = h.slice(-5);
    if (rango === "1m") lista = h.slice(-22);
    if (rango === "todo" || lista.length < 2) {
      // el punto de partida siempre visible
      const inicio = { fecha: EST.inicio.fecha, valor: EST.inicio.capital, benchmark: EST.inicio.capital };
      if (rango === "todo" && (!h.length || h[0].fecha !== EST.inicio.fecha)) lista = [inicio, ...h];
    }
    return { etiquetas: lista.map(x => fCorta(x.fecha)), w: lista.map(x => x.valor), s: lista.map(x => x.benchmark) };
  }

  const etiquetasFinales = {
    id: "etiquetasFinales",
    afterDatasetsDraw(c) {
      const ctx = c.ctx;
      c.data.datasets.forEach((ds, i) => {
        const meta = c.getDatasetMeta(i); const pt = meta.data[meta.data.length - 1];
        if (!pt || ds.sinEtiqueta) return;
        ctx.save();
        ctx.font = "600 13px 'Instrument Sans', system-ui, sans-serif"; ctx.fillStyle = ds.borderColor;
        const izq = pt.x - c.chartArea.left < 90;
        ctx.textAlign = izq ? "left" : "right";
        const y = pt.y + (i === 0 ? -12 : 20);
        ctx.fillText(ds.label, izq ? pt.x + 10 : pt.x - 4, y);
        ctx.restore();
      });
    }
  };
  const cruz = {
    id: "cruz",
    afterDraw(c) {
      const a = c.tooltip && c.tooltip._active;
      if (!a || !a.length) return;
      const x = a[0].element.x, { top, bottom } = c.chartArea, ctx = c.ctx;
      ctx.save(); ctx.strokeStyle = "rgba(20,21,43,.25)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.restore();
    }
  };
  const tooltip = {
    backgroundColor: C.tinta, padding: 12, cornerRadius: 10, displayColors: true, boxWidth: 8, boxHeight: 8, usePointStyle: true,
    titleFont: { weight: "600" },
  };

  function graficaPrincipal() {
    const d = datosRango();
    const uno = d.w.length === 1;
    // escala mínima de ±0,6 % para que un céntimo no parezca un desplome
    const todos = [...d.w, ...d.s], lo = Math.min(...todos), hi = Math.max(...todos), mid = (lo + hi) / 2;
    const medio = Math.max((hi - lo) / 2 * 1.15, mid * 0.006);
    const cfg = {
      type: "line",
      data: {
        labels: d.etiquetas,
        datasets: [
          { label: "Warren", data: d.w, borderColor: C.warren, borderWidth: 3, pointRadius: uno ? 5 : 0, pointHoverRadius: 6, pointBackgroundColor: C.warren, tension: .3, fill: { target: 1, above: "rgba(43,61,255,.08)", below: "rgba(229,56,59,.07)" } },
          { label: "S&P 500", data: d.s, borderColor: C.rival, borderWidth: 2, pointRadius: uno ? 4 : 0, pointHoverRadius: 5, pointBackgroundColor: C.rival, tension: .3 }
        ]
      },
      options: {
        maintainAspectRatio: false, animation: { duration: 500 },
        layout: { padding: { top: 24, right: 6 } },
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false }, tooltip: { ...tooltip, callbacks: { label: c => ` ${c.dataset.label}: ${eur(c.parsed.y)}` } } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: C.t3, maxRotation: 0, autoSkipPadding: 24 } },
          y: { position: "right", grid: { color: "#ECEEF2" }, border: { display: false }, ticks: { color: C.t3, callback: v => n(v / 1000, 1) + "k" }, min: mid - medio, max: mid + medio }
        }
      },
      plugins: [etiquetasFinales, cruz]
    };
    if (graficaHeroe) graficaHeroe.destroy();
    graficaHeroe = new Chart($("grafica-heroe"), cfg);
  }

  /* ---------- Resumen ---------- */
  function resumen() {
    const valor = valorTotal();
    const invertido = EST.posiciones.reduce((s, p) => s + valorPos(p), 0);
    const ventas = EST.operaciones.filter(o => o.tipo === "VENTA");
    const realizado = ventas.reduce((s, o) => s + (o.resultado || 0), 0);
    const ganadoras = ventas.filter(o => o.resultado > 0).length;
    $("resumen").innerHTML = `
      <div class="dato"><p>Invertido</p><p class="n">${eur(invertido, 0)}</p><p class="s">${n(invertido / valor * 100, 0)} % en ${EST.posiciones.length} acciones</p></div>
      <div class="dato"><p>Efectivo</p><p class="n">${eur(EST.efectivo, 0)}</p><p class="s">${n(EST.efectivo / valor * 100, 0)} % esperando su momento</p></div>
      <div class="dato"><p>Ganancia ya cobrada</p><p class="n ${cls(realizado)}">${eurS(realizado, 0)}</p><p class="s">${ventas.length ? `${ganadoras} de ${ventas.length} ventas en positivo` : "Todavía no ha vendido nada"}</p></div>
      <div class="dato"><p>Dólar</p><p class="n">${n(fx(), 4)}</p><p class="s">dólares por euro</p></div>`;
  }

  /* ---------- Cartera en lista ---------- */
  function sparkline(t, color) {
    const serie = (PRE && PRE[t]) ? PRE[t].slice(-30).map(x => x[1]) : [];
    if (serie.length < 2) return `<svg class="spark" width="84" height="30" aria-hidden="true"></svg>`;
    const mn = Math.min(...serie), mx = Math.max(...serie), r = mx - mn || 1;
    const pts = serie.map((v, i) => `${(i / (serie.length - 1) * 80 + 2).toFixed(1)},${(28 - (v - mn) / r * 26).toFixed(1)}`).join(" ");
    return `<svg class="spark" width="84" height="30" viewBox="0 0 84 30" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function cartera() {
    const lista = $("cartera");
    const pos = [...EST.posiciones].sort((a, b) => valorPos(b) - valorPos(a));
    if (!pos.length) {
      lista.innerHTML = `<li class="vacio">Todo en efectivo. Mirando el mercado con los brazos cruzados.</li>`;
    } else {
      lista.innerHTML = pos.map(p => {
        const v = valorPos(p), g = v - p.coste_eur, gp = (v / p.coste_eur - 1) * 100;
        const color = colorDe(p.ticker);
        return `<li>
          <button class="fila-accion" aria-expanded="false" aria-controls="det-${p.ticker}" data-ticker="${esc(p.ticker)}">
            <span class="ident"><span class="avatar" style="background:${color}">${esc(p.ticker.slice(0, 4))}</span>
              <span style="min-width:0"><span class="nom" style="display:block">${esc(p.nombre)}</span><span class="sub" style="display:block">${n(p.acciones, 2)} acciones a ${n(p.precio_actual)} $</span></span></span>
            <span class="num col-inv">${eur(p.coste_eur, 0)}</span>
            <span class="num col-ahora">${eur(v, 0)}<small>${n(v / valorTotal() * 100, 1)} %</small></span>
            <span class="resultado ${cls(gp)}">${pctS(gp)}<small style="display:block;font-weight:500;font-size:11px;text-align:right">${eurS(g, 0)}</small></span>
            ${sparkline(p.ticker, cls(gp) === "baja" ? C.baja : C.sube)}
          </button>
          <div class="detalle" id="det-${p.ticker}" hidden></div>
        </li>`;
      }).join("");
    }
    lista.insertAdjacentHTML("beforeend", `<li class="fila-efectivo"><span class="ident"><span class="avatar">€</span><span><span class="nom" style="display:block">Efectivo</span><span class="sub" style="display:block">Munición para la próxima idea</span></span></span><span class="num col-inv vacia"></span><span class="num" style="text-align:right;font-weight:500">${eur(EST.efectivo, 0)}</span><span class="resultado plano">${n(EST.efectivo / valorTotal() * 100, 1)} %</span><span class="vacia"></span></li>`);

    lista.querySelectorAll(".fila-accion").forEach(b => b.addEventListener("click", () => {
      const abierto = b.getAttribute("aria-expanded") === "true";
      const det = $("det-" + b.dataset.ticker);
      b.setAttribute("aria-expanded", String(!abierto));
      det.hidden = abierto;
      if (!abierto && !det.dataset.listo) { detalle(b.dataset.ticker, det); det.dataset.listo = "1"; }
    }));
  }

  function detalle(t, el) {
    const p = EST.posiciones.find(x => x.ticker === t);
    const v = valorPos(p);
    const distStop = (p.stop_precio / p.precio_actual - 1) * 100;
    const distObj = (p.objetivo_precio / p.precio_actual - 1) * 100;
    const ops = EST.operaciones.filter(o => o.ticker === t).reverse();
    const cat = p.catalizador || {};
    el.innerHTML = `
      <div class="lienzo-detalle"><canvas id="g-${esc(t)}" aria-label="Precio de ${esc(p.nombre)} en los últimos 3 meses con sus niveles de stop y objetivo"></canvas></div>
      <div class="cifras-detalle">
        <div><p>Compró a</p><p class="n">${n(p.precio_medio)} $</p><p class="s">${fCorta(p.fecha_compra)}</p></div>
        <div><p>Precio ahora</p><p class="n">${n(p.precio_actual)} $</p><p class="s">vale ${eur(v, 0)}</p></div>
        <div><p>Stop${p.trailing ? " dinámico" : "-loss"}</p><p class="n baja">${n(p.stop_precio)} $</p><p class="s">${pctS(distStop, 1)} desde aquí</p></div>
        <div><p>Objetivo</p><p class="n sube">${p.tp_tomado ? "Cobrado" : n(p.objetivo_precio) + " $"}</p><p class="s">${p.tp_tomado ? "deja correr la otra mitad" : pctS(distObj, 1) + " desde aquí"}</p></div>
      </div>
      ${cat.texto ? `<div class="catalizador">${cat.fecha ? `<b>${fCorta(cat.fecha)}</b>` : `<b>Próximo</b>`}<span>${esc(cat.texto)}</span></div>` : ""}
      <div class="dos-col">
        <div class="bloque-texto"><h4>Por qué la tiene ${p.estrategia ? `<span class="etiqueta">${esc(p.estrategia)}</span>` : ""}</h4><ol>${(p.tesis || []).map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>
        <div class="bloque-texto"><h4>Qué espera que pase</h4><p>${esc(p.prevision || "Sin previsión escrita todavía.")}</p>
          <h4 style="margin-top:14px">Sus movimientos con ${esc(t)}</h4>
          <p>${ops.map(o => `${o.tipo === "COMPRA" ? "Compró" : "Vendió"} ${n(o.acciones, 2)} a ${n(o.precio)} $ el ${fCorta(o.fecha)}`).join(". ") || "—"}.</p></div>
      </div>`;
    const serie = (PRE && PRE[t]) || [];
    if (!serie.length || !window.Chart) return;
    const lineas = {
      id: "niveles",
      afterDatasetsDraw(c) {
        const { ctx, chartArea: a, scales: { y } } = c;
        [[p.precio_medio, "Compra", C.t2], [p.stop_precio, "Stop", C.baja], ...(p.tp_tomado ? [] : [[p.objetivo_precio, "Objetivo", C.sube]])].forEach(([val, txt, col]) => {
          const yy = y.getPixelForValue(val);
          if (yy < a.top - 2 || yy > a.bottom + 2) return;
          ctx.save(); ctx.strokeStyle = col; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(a.left, yy); ctx.lineTo(a.right, yy); ctx.stroke();
          ctx.setLineDash([]); ctx.font = "600 12px 'Instrument Sans', system-ui, sans-serif"; ctx.fillStyle = col; ctx.textAlign = "left";
          ctx.fillText(`${txt} ${n(val)} $`, a.left + 6, yy - 5); ctx.restore();
        });
      }
    };
    const vals = serie.map(x => x[1]).concat([p.stop_precio, p.precio_medio, p.tp_tomado ? p.precio_medio : p.objetivo_precio]);
    graficasDetalle[t] = new Chart($("g-" + t), {
      type: "line",
      data: { labels: serie.map(x => fCorta(x[0])), datasets: [{ label: t, data: serie.map(x => x[1]), borderColor: colorDe(t), borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: .25 }] },
      options: {
        maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false }, tooltip: { ...tooltip, displayColors: false, callbacks: { label: c => ` ${n(c.parsed.y)} $` } } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: C.t3, maxRotation: 0, autoSkipPadding: 30 } },
          y: { position: "right", min: Math.min(...vals) * 0.97, max: Math.max(...vals) * 1.03, grid: { color: "#ECEEF2" }, border: { display: false }, ticks: { color: C.t3, callback: v => n(v, 0) } }
        }
      },
      plugins: [lineas, cruz]
    });
  }

  /* ---------- Nota del día y alarmas ---------- */
  function nota() {
    const d = EST.diario[EST.diario.length - 1];
    if (!d) { $("nota").hidden = true; return; }
    const ant = EST.diario.slice(0, -1).reverse().slice(0, 5);
    $("nota").innerHTML = `
      <p class="discreto">Nota del ${fLarga(d.fecha)}${d.animo ? `, ánimo ${esc(d.animo)}` : ""}</p>
      <h2>${esc(d.titulo || "Nota del día")}</h2>
      <p class="cita">${esc(d.nota)}</p>
      <span class="firma">Little Warren</span>
      ${ant.length ? `<details><summary>Notas anteriores</summary>${ant.map(a => `<p><b>${fCorta(a.fecha)}.</b> ${esc(a.titulo || "")}. ${esc(a.nota)}</p>`).join("")}</details>` : ""}`;
  }

  function alarmas() {
    const pos = EST.posiciones;
    $("alarmas").innerHTML = pos.length ? pos.map(p => {
      const lo = p.stop_precio, hi = p.tp_tomado ? Math.max(p.precio_max || p.precio_actual, p.precio_actual) * 1.05 : p.objetivo_precio;
      const at = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
      const ds = (p.stop_precio / p.precio_actual - 1) * 100, dob = (p.objetivo_precio / p.precio_actual - 1) * 100;
      const r = (p.precio_actual / p.precio_medio - 1) * 100;
      return `<li class="alarma">
        <div class="alarma-cab"><span class="tk">${esc(p.ticker)}</span><span class="ahora ${cls(r)}">${n(p.precio_actual)} $ (${pctS(r, 1)})</span></div>
        <div class="barra-precio" role="img" aria-label="${esc(p.ticker)}: precio ${n(p.precio_actual)} dólares, stop ${n(p.stop_precio)}, ${p.tp_tomado ? "objetivo ya cobrado" : "objetivo " + n(p.objetivo_precio)}">
          <span class="entrada" style="left:${at(p.precio_medio)}%" title="Precio de compra"></span>
          <span class="pin" style="left:${at(p.precio_actual)}%"></span>
        </div>
        <div class="alarma-pie">
          <span>Vende todo si baja de<b class="baja">${n(p.stop_precio)} $</b>${n(Math.abs(ds), 1)} % por debajo${p.trailing ? ", stop dinámico" : ""}</span>
          <span class="der">${p.tp_tomado ? `Objetivo cobrado<b class="sube">La mitad, vendida</b>deja correr el resto` : `Cobra la mitad en<b class="sube">${n(p.objetivo_precio)} $</b>${n(Math.abs(dob), 1)} % por encima`}</span>
        </div>
      </li>`;
    }).join("") : `<li class="alarma">Sin posiciones, sin alarmas.</li>`;

    const cola = (ORD && ORD.pendientes) || [];
    $("cola").innerHTML = cola.length ? `<div class="cola"><b>${cola.length === 1 ? "1 orden" : cola.length + " órdenes"} en cola</b> para la próxima revisión con el mercado abierto: ${cola.map(o => `${o.tipo === "COMPRA" ? "comprar" : "vender"} <b>${esc(o.ticker)}</b>${o.importe ? ` por ${eur(o.importe, 0)}` : ""}${o.limite ? ` si baja de ${n(o.limite)} $` : ""}`).join(", ")}.</div>` : "";
  }

  /* ---------- Actividad ---------- */
  const esMovil = () => window.matchMedia("(max-width: 720px)").matches;
  let verTodasOps = false, verTodasNoticias = false;
  function actividad(filtro = "todas") {
    const todas = [...EST.operaciones].reverse().filter(o => filtro === "todas" || o.tipo === filtro);
    const limite = verTodasOps ? Infinity : (esMovil() ? 4 : 8);
    const ops = todas.slice(0, limite);
    const boton = $("mas-actividad");
    boton.hidden = todas.length <= limite;
    boton.textContent = `Ver las ${todas.length} operaciones`;
    boton.onclick = () => { verTodasOps = true; actividad(filtro); };
    $("actividad").innerHTML = ops.length ? ops.map(o => {
      const verbo = o.tipo === "COMPRA" ? "Compra" : "Vende";
      const auto = o.automatica === "stop" ? "Stop automático" : o.automatica === "objetivo" ? "Objetivo cumplido" : "";
      return `<li class="op">
        <div class="op-fecha"><b>${fCorta(o.fecha)}</b>${esc(o.hora)} h</div>
        <div>
          <div class="op-titulo"><span class="verbo ${o.tipo}">${verbo} ${esc(o.ticker)}</span><span class="discreto">${esc(o.nombre)}</span>${auto ? `<span class="auto">${auto}</span>` : ""}${o.estrategia ? `<span class="etiqueta">${esc(o.estrategia)}</span>` : ""}</div>
          <p class="op-cifras"><b>${n(o.acciones, 4)}</b> acciones a <b>${n(o.precio)} $</b> (${n(o.precio_eur || o.precio)} €), total <b>${eur(o.importe)}</b>${o.tipo === "VENTA" ? `, resultado <b class="${cls(o.resultado)}">${eurS(o.resultado)} (${pctS(o.resultado_pct)})</b>` : ""}. Precio de ${esc(o.precio_tipo || "mercado")} en ${esc(o.fuente || "Yahoo Finance")}.</p>
          <ol>${(o.motivo || []).map(m => `<li>${esc(m)}</li>`).join("")}</ol>
        </div>
      </li>`;
    }).join("") : `<li class="vacio">Nada por aquí todavía.</li>`;
  }

  /* ---------- Noticias y cómo piensa ---------- */
  function noticias() {
    const mias = new Set(EST.posiciones.map(p => p.ticker));
    const nn = EST.noticias || { items: [] };
    $("fecha-noticias").textContent = nn.fecha ? `${nn.items.length} noticias del ${fLarga(nn.fecha)}` : "";
    const imp = { alcista: "Alcista", bajista: "Bajista", neutral: "Neutral" };
    const limite = verTodasNoticias ? Infinity : (esMovil() ? 5 : 15);
    const boton = $("mas-noticias");
    boton.hidden = nn.items.length <= limite;
    boton.textContent = `Ver las ${nn.items.length} noticias`;
    boton.onclick = () => { verTodasNoticias = true; noticias(); };
    $("noticias").innerHTML = nn.items.slice(0, limite).map(x => `
      <li class="noticia">
        <span class="marca-impacto ${esc(x.impacto)}" title="${imp[x.impacto] || ""}"></span>
        <div>
          <h3>${esc(x.titulo)}</h3>
          <p>${esc(x.resumen)}</p>
          <div class="pie-n"><span class="${x.impacto === "alcista" ? "sube" : x.impacto === "bajista" ? "baja" : ""}" style="font-weight:600">${imp[x.impacto] || ""}</span>
            ${(x.tickers || []).map(t => `<span class="chip-tk ${mias.has(t) ? "mio" : ""}" title="${mias.has(t) ? "Está en su cartera" : ""}">${esc(t)}</span>`).join("")}
            ${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.fuente)}</a>` : esc(x.fuente)}</div>
        </div>
      </li>`).join("");
  }

  function piensa() {
    $("reglas").innerHTML = EST.agente.reglas.map(r => `<li><b>${esc(r.titulo)}</b><span>${esc(r.texto)}</span></li>`).join("");
    $("estrategias").innerHTML = EST.agente.estrategias.map(s => `<dt>${esc(s.nombre)}</dt><dd>${esc(s.texto)}</dd>`).join("");
    $("radar").innerHTML = (EST.vigilancia || []).map(v => `<li><b>${esc(v.ticker)}</b>, ${esc(v.nombre)}. ${esc(v.motivo)}</li>`).join("") || "<li>Nada en el radar.</li>";
  }

  function pestañas(sel, cb) {
    document.querySelectorAll(sel).forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll(sel).forEach(x => x.setAttribute("aria-selected", String(x === b)));
      cb(b);
    }));
  }

  function navegacionMovil() {
    const enlaces = [...document.querySelectorAll(".pestanas-movil a")];
    const secciones = enlaces.map(a => document.querySelector(a.getAttribute("href")));
    const obs = new IntersectionObserver(ent => {
      ent.forEach(e => {
        if (e.isIntersecting) enlaces.forEach(a => a.classList.toggle("activa", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secciones.forEach(s => s && obs.observe(s));
  }

  // Si vuelves a la pestaña tras un rato, recarga para ver los precios nuevos
  let cargadaEn = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - cargadaEn > 5 * 60 * 1000) location.reload();
  });

  async function iniciar() {
    mercado();
    try {
      [EST, ORD, PRE] = await Promise.all([cargar("data/estado.json"), cargar("data/ordenes.json", true), cargar("data/precios.json", true)]);
      if (window.Chart) { Chart.defaults.font.family = "'Instrument Sans', system-ui, -apple-system, Segoe UI, sans-serif"; Chart.defaults.color = C.t2; }
      const act = EST.actualizado ? new Date(EST.actualizado) : null;
      $("actualizado").textContent = act ? `Actualizado ${act.toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "";
      heroe(); resumen(); cartera(); nota(); alarmas(); actividad(); noticias(); piensa();
      pestañas(".rangos button", b => { rango = b.dataset.rango; graficaPrincipal(); });
      pestañas(".filtros button", b => actividad(b.dataset.filtro));
      navegacionMovil();
    } catch (e) {
      console.error(e);
      $("valor-total").textContent = "Sin datos";
      $("variacion").textContent = "No se han podido cargar los datos de la cartera. Recarga la página en unos segundos.";
    }
  }
  iniciar();
})();
