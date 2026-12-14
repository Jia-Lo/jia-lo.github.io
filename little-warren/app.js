/* Little Warren · pizarra de la cartera */
(() => {
  const COLORES = { warren: "#d28e05", sp: "#338ced", objetivo: "#c9cdbf", efectivo: "#6f7a6c" };
  // Paleta categórica validada (orden fijo, color sigue a la acción, nunca al ranking)
  const PALETA = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#9887ef", "#eb6263"];

  const num = (v, d = 2) => Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v, d = 2) => (Math.abs(v) < 0.005 ? "" : v > 0 ? "+" : "") + num(Math.abs(v) < 0.005 ? 0 : v, d) + " %";
  const clase = v => (v >= 0.005 ? "sube" : v <= -0.005 ? "baja" : "");
  const flecha = v => (v >= 0.005 ? "▲ " : v <= -0.005 ? "▼ " : "");
  const fechaLarga = f => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const fechaCorta = f => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = id => document.getElementById(id);

  async function cargar(ruta) {
    const r = await fetch(`${ruta}?v=${Date.now()}`, { cache: "no-store" });
    if (!r.ok) throw new Error(ruta);
    return r.json();
  }

  function estadoMercado() {
    const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
    const d = ny.getDay(), m = ny.getHours() * 60 + ny.getMinutes();
    const abierto = d > 0 && d < 6 && m >= 570 && m < 960;
    const chip = $("estado-mercado");
    chip.textContent = abierto ? "● Wall Street abierto" : "○ Wall Street cerrado";
    chip.className = "chip " + (abierto ? "alcista" : "neutral");
  }

  function render(est, ord) {
    const inicio = est.inicio;
    const valorPos = est.posiciones.reduce((s, p) => s + p.acciones * p.precio_actual, 0);
    const valor = est.efectivo + valorPos;
    const spAct = est.sp500_actual || inicio.sp500;
    const rent = (valor / inicio.capital - 1) * 100;
    const spRent = (spAct / inicio.sp500 - 1) * 100;
    const ventaja = rent - spRent;
    const dias = Math.max(0, Math.round((Date.now() - new Date(inicio.fecha + "T21:00:00Z")) / 864e5));
    const objetivoHoy = est.agente.objetivo_ventaja_anual * Math.max(dias, 1) / 365;
    const h = est.historial;
    const previo = h.length > 1 ? h[h.length - 2].valor : inicio.capital;
    const cambioDia = (valor / previo - 1) * 100;
    const ventas = est.operaciones.filter(o => o.tipo === "VENTA");
    const aciertos = ventas.filter(o => o.resultado > 0).length;

    $("actualizado").textContent = `Última actualización: ${new Date(est.actualizado).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" })} · Día ${dias + 1} de la partida`;

    // KPIs
    const progreso = Math.max(0, Math.min(100, ventaja / est.agente.objetivo_ventaja_anual * 100));
    $("kpis").innerHTML = `
      <div class="kpi destacado"><div class="etiqueta">Valor de la cartera</div>
        <div class="valor">${num(valor)} <small style="font-size:.55em">monedas</small></div>
        <div class="sub ${clase(cambioDia)}">${flecha(cambioDia)}${pct(cambioDia)} desde la última sesión</div></div>
      <div class="kpi"><div class="etiqueta">Rentabilidad de Warren</div>
        <div class="valor ${clase(rent)}">${flecha(rent)}${pct(rent)}</div>
        <div class="sub">desde las 1.000 iniciales</div></div>
      <div class="kpi"><div class="etiqueta">El rival: S&amp;P 500</div>
        <div class="valor ${clase(spRent)}">${flecha(spRent)}${pct(spRent)}</div>
        <div class="sub">${num(spAct)} puntos (empezó en ${num(inicio.sp500)})</div></div>
      <div class="kpi"><div class="etiqueta">Ventaja sobre el índice</div>
        <div class="valor ${clase(ventaja)}">${ventaja >= 0 ? "+" : ""}${num(ventaja)} pts</div>
        <div class="sub">Meta anual: +${est.agente.objetivo_ventaja_anual} pts</div>
        <div class="progreso" title="Progreso hacia la meta anual"><span style="width:${progreso}%"></span></div></div>
      <div class="kpi"><div class="etiqueta">Efectivo</div>
        <div class="valor">${num(est.efectivo)}</div>
        <div class="sub">${num(est.efectivo / valor * 100, 0)} % de la cartera sin invertir</div></div>
      <div class="kpi"><div class="etiqueta">Operaciones</div>
        <div class="valor">${est.operaciones.length}</div>
        <div class="sub">${ventas.length ? `${aciertos} de ${ventas.length} ventas con beneficio` : "Aún no ha cerrado ninguna"}</div></div>`;

    graficaCarrera(est, objetivoHoy);
    notaDia(est);
    posiciones(est);
    reparto(est, valor);
    operaciones(est, ord);
    noticias(est);
    reglas(est);
  }

  function graficaCarrera(est) {
    const h = est.historial;
    const base = new Date(est.inicio.fecha + "T12:00:00");
    const etiquetas = h.map(p => fechaCorta(p.fecha));
    const obj = h.map(p => {
      const d = (new Date(p.fecha + "T12:00:00") - base) / 864e5;
      return +(p.sp500_1000 * (1 + est.agente.objetivo_ventaja_anual / 100 * d / 365)).toFixed(2);
    });
    $("leyenda-carrera").innerHTML = `
      <span><i style="border-color:${COLORES.warren}"></i>Little Warren</span>
      <span><i style="border-color:${COLORES.sp}"></i>S&amp;P 500 (con 1.000 monedas)</span>
      <span><i class="discontinua" style="border-color:${COLORES.objetivo}"></i>Meta: S&amp;P 500 + 5 % al año</span>`;

    const crosshair = {
      id: "crosshair",
      afterDraw(c) {
        const a = c.tooltip?._active;
        if (!a || !a.length) return;
        const x = a[0].element.x, { top, bottom } = c.chartArea, ctx = c.ctx;
        ctx.save(); ctx.strokeStyle = "rgba(243,241,231,.35)"; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.restore();
      }
    };
    const solo = h.length === 1;
    new Chart($("grafica-carrera"), {
      type: "line",
      data: {
        labels: etiquetas,
        datasets: [
          { label: "Little Warren", data: h.map(p => p.valor), borderColor: COLORES.warren, backgroundColor: "rgba(210,142,5,.12)", fill: "origin", borderWidth: 3, pointRadius: solo ? 6 : 0, pointHoverRadius: 6, tension: .25 },
          { label: "S&P 500", data: h.map(p => p.sp500_1000), borderColor: COLORES.sp, borderWidth: 2, pointRadius: solo ? 5 : 0, pointHoverRadius: 5, tension: .25 },
          { label: "Meta (+5 %/año)", data: obj, borderColor: COLORES.objetivo, borderDash: [6, 5], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 3, tension: .25 }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#111a15", borderColor: "rgba(243,241,231,.25)", borderWidth: 1, padding: 10,
            titleFont: { family: "Inter", weight: "600" }, bodyFont: { family: "JetBrains Mono" },
            callbacks: { label: c => ` ${c.dataset.label}: ${num(c.parsed.y)} monedas` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: "#9ea798", font: { family: "Inter" }, maxRotation: 0, autoSkipPadding: 18 }, border: { color: "rgba(243,241,231,.2)" } },
          y: { grid: { color: "rgba(243,241,231,.07)" }, ticks: { color: "#9ea798", font: { family: "JetBrains Mono" }, callback: v => num(v, 0) }, border: { display: false }, suggestedMin: 960, suggestedMax: 1040 }
        }
      },
      plugins: [crosshair]
    });

    // Tabla accesible
    $("tabla-historial").innerHTML = `<table><thead><tr><th>Fecha</th><th>Little Warren</th><th>S&amp;P 500 (base 1.000)</th><th>S&amp;P 500 (puntos)</th><th>Diferencia</th></tr></thead><tbody>${
      [...h].reverse().map(p => `<tr><td>${fechaCorta(p.fecha)}</td><td>${num(p.valor)}</td><td>${num(p.sp500_1000)}</td><td>${num(p.sp500)}</td><td class="${clase(p.valor - p.sp500_1000)}">${num(p.valor - p.sp500_1000)}</td></tr>`).join("")
    }</tbody></table>`;
    const boton = $("ver-tabla");
    boton.onclick = () => {
      const t = $("tabla-historial"); t.hidden = !t.hidden;
      boton.textContent = t.hidden ? "Ver tabla" : "Ocultar tabla";
      boton.setAttribute("aria-expanded", String(!t.hidden));
    };
  }

  function notaDia(est) {
    const n = est.diario[est.diario.length - 1];
    if (!n) return;
    const anteriores = est.diario.slice(0, -1).reverse().slice(0, 4);
    $("nota-dia").innerHTML = `
      <h2 class="manuscrita">Nota del día</h2>
      <div class="fecha">${fechaLarga(n.fecha)}${n.animo ? ` · ánimo: <b>${esc(n.animo)}</b>` : ""}</div>
      <p class="manuscrita" style="font-size:24px;margin:10px 0 0;color:var(--warren-claro)">${esc(n.titulo || "")}</p>
      <p class="texto">${esc(n.nota)}</p>
      ${anteriores.length ? `<details style="font-size:13px;color:var(--tiza-2)"><summary>Notas anteriores</summary>${anteriores.map(a => `<p><b>${fechaCorta(a.fecha)}</b> · ${esc(a.titulo || "")}: ${esc(a.nota)}</p>`).join("")}</details>` : ""}
      <div class="firma">— Little Warren</div>`;
  }

  function colorDe(est) {
    // color fijo por ticker en orden de primera aparición en el historial de operaciones
    const orden = [];
    est.operaciones.forEach(o => { if (!orden.includes(o.ticker)) orden.push(o.ticker); });
    est.posiciones.forEach(p => { if (!orden.includes(p.ticker)) orden.push(p.ticker); });
    return t => PALETA[orden.indexOf(t) % PALETA.length];
  }

  function posiciones(est) {
    const cont = $("posiciones");
    if (!est.posiciones.length) {
      cont.innerHTML = `<p class="vacio">Todavía todo en efectivo. Sus primeras órdenes se ejecutan en la próxima sesión de mercado.</p>`;
      return;
    }
    cont.innerHTML = est.posiciones.map(p => {
      const valor = p.acciones * p.precio_actual;
      const r = (p.precio_actual / p.precio_medio - 1) * 100;
      const g = Math.abs(valor - p.coste) < 0.005 ? 0 : valor - p.coste;
      const stop = p.stop_pct ?? -8, obj = p.objetivo_pct ?? 15;
      const pos = Math.max(0, Math.min(100, (r - stop) / (obj - stop) * 100));
      const entrada = (0 - stop) / (obj - stop) * 100;
      return `<div class="posicion">
        <div class="arriba"><div><div class="ticker">${esc(p.ticker)}</div><div class="nombre">${esc(p.nombre)} · ${esc(p.sector || "")}</div></div>
          <div class="pnl ${clase(r)}">${flecha(r)}${pct(r)}<div style="font-size:12px">${g >= 0 ? "+" : ""}${num(g)} mon.</div></div></div>
        <div class="datos">
          <div>Compró a<b>${num(p.precio_medio)} $</b></div>
          <div>Ahora<b>${num(p.precio_actual)} $</b></div>
          <div>Valor<b>${num(valor)}</b></div>
        </div>
        <div class="semaforo" title="Del stop-loss (${stop} %) al objetivo (+${obj} %)"><span class="entrada" style="left:${entrada}%"></span><span class="marca" style="left:${pos}%"></span></div>
        <div class="semaforo-leyenda"><span>stop ${stop} %</span><span>compra</span><span>objetivo +${obj} %</span></div>
        ${p.estrategia ? `<span class="etiqueta-estrategia">${esc(p.estrategia)}</span>` : ""}
        <ol class="tesis">${(p.tesis || []).map(t => `<li>${esc(t)}</li>`).join("")}</ol>
        <div class="nombre" style="margin-top:6px">${num(p.acciones, 4)} acciones · desde el ${fechaCorta(p.fecha_compra)}</div>
      </div>`;
    }).join("");
  }

  function reparto(est, valor) {
    const color = colorDe(est);
    const items = est.posiciones.map(p => ({ nombre: p.ticker, valor: p.acciones * p.precio_actual, color: color(p.ticker) }))
      .sort((a, b) => b.valor - a.valor);
    items.push({ nombre: "Efectivo", valor: est.efectivo, color: COLORES.efectivo });
    new Chart($("grafica-reparto"), {
      type: "doughnut",
      data: { labels: items.map(i => i.nombre), datasets: [{ data: items.map(i => +i.valor.toFixed(2)), backgroundColor: items.map(i => i.color), borderColor: "#1f2b25", borderWidth: 2, hoverOffset: 6 }] },
      options: {
        maintainAspectRatio: false, cutout: "68%",
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: "#111a15", bodyFont: { family: "JetBrains Mono" }, callbacks: { label: c => ` ${c.label}: ${num(c.parsed)} (${num(c.parsed / valor * 100, 1)} %)` } }
        }
      }
    });
    $("donut-centro").innerHTML = `<div class="grande">${num(valor, 0)}</div><div class="peq">monedas</div>`;
    $("reparto-lista").innerHTML = items.map(i => `<li><span class="punto" style="background:${i.color}"></span><span>${esc(i.nombre)}</span><span class="num">${num(i.valor)}</span><span class="num">${num(i.valor / valor * 100, 1)} %</span></li>`).join("");
  }

  function operaciones(est, ord) {
    const pend = (ord && ord.pendientes) || [];
    $("pendientes").innerHTML = pend.length ? `<div class="pendiente">⏳ <b>${pend.length} orden${pend.length > 1 ? "es" : ""} en cola</b> para ejecutarse al precio real en la próxima apertura de Wall Street: ${
      pend.map(o => `<b>${o.tipo === "COMPRA" ? "comprar" : "vender"} ${esc(o.ticker)}</b>${o.importe ? ` (${num(o.importe, 0)} mon.)` : ""}`).join(", ")}.
      ${pend.map(o => `<details style="margin-top:6px"><summary>${esc(o.ticker)}: ¿por qué?</summary><ol>${(o.motivo || []).map(m => `<li>${esc(m)}</li>`).join("")}</ol></details>`).join("")}</div>` : "";

    const pintar = filtro => {
      const lista = [...est.operaciones].reverse().filter(o => filtro === "todas" || o.tipo === filtro);
      $("operaciones").innerHTML = lista.length ? lista.map(o => `
        <li class="operacion ${o.tipo}">
          <div class="cab"><span class="tipo ${o.tipo}">${o.tipo}${o.automatica ? " · STOP" : ""}</span>
            <span class="ticker">${esc(o.ticker)}</span><span class="nombre" style="color:var(--tiza-3);font-size:13px">${esc(o.nombre)}</span>
            <span class="cuando">${fechaLarga(o.fecha)} · ${esc(o.hora)} (Madrid)</span></div>
          <div class="cifras">
            <span>Precio <b>${num(o.precio)} $</b></span>
            <span>Acciones <b>${num(o.acciones, 4)}</b></span>
            <span>Importe <b>${num(o.importe)}</b></span>
            ${o.tipo === "VENTA" ? `<span>Resultado <b class="${clase(o.resultado)}">${o.resultado >= 0 ? "+" : ""}${num(o.resultado)} (${pct(o.resultado_pct)})</b></span>` : ""}
            <span>Precio de ${esc(o.precio_tipo || "mercado")} · ${esc(o.fuente || "Yahoo Finance")}</span>
            ${o.estrategia ? `<span class="etiqueta-estrategia" style="margin:0">${esc(o.estrategia)}</span>` : ""}
          </div>
          <div class="porque">¿Por qué ${o.tipo === "COMPRA" ? "compra" : "vende"}?</div>
          <ol>${(o.motivo || []).map(m => `<li>${esc(m)}</li>`).join("")}</ol>
        </li>`).join("") : `<p class="vacio">Aún no hay ${filtro === "VENTA" ? "ventas" : filtro === "COMPRA" ? "compras" : "operaciones"} ejecutadas.</p>`;
    };
    document.querySelectorAll(".filtro").forEach(b => b.onclick = () => {
      document.querySelectorAll(".filtro").forEach(x => x.classList.toggle("activo", x === b));
      pintar(b.dataset.filtro);
    });
    pintar("todas");
  }

  function noticias(est) {
    const enCartera = new Set(est.posiciones.map(p => p.ticker));
    const n = est.noticias || { items: [] };
    $("fecha-noticias").textContent = n.fecha ? fechaLarga(n.fecha) : "";
    const icono = { alcista: "▲ alcista", bajista: "▼ bajista", neutral: "● neutral" };
    $("noticias").innerHTML = n.items.map((x, i) => `
      <article class="noticia">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="num">${i + 1}</span><span class="chip ${x.impacto}">${icono[x.impacto] || x.impacto}</span></div>
        <h3>${esc(x.titulo)}</h3>
        <p>${esc(x.resumen)}</p>
        <div class="pie-noticia">${(x.tickers || []).map(t => `<span class="tk ${enCartera.has(t) ? "en-cartera" : ""}" title="${enCartera.has(t) ? "En la cartera" : ""}">${esc(t)}</span>`).join("")}
          <span>· ${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.fuente)}</a>` : esc(x.fuente)}</span></div>
      </article>`).join("");
  }

  function reglas(est) {
    $("vigilancia").innerHTML = (est.vigilancia || []).map(v => `<li><b>${esc(v.ticker)}</b> · ${esc(v.nombre)}<br>${esc(v.motivo)}</li>`).join("") || `<li>Nada en el radar ahora mismo.</li>`;
    $("reglas").innerHTML = est.agente.reglas.map(r => `<div class="regla"><b>${esc(r.titulo)}</b><span>${esc(r.texto)}</span></div>`).join("");
    $("estrategias").innerHTML = est.agente.estrategias.map(s => `<div class="estrategia"><b>${esc(s.nombre)}</b>${esc(s.texto)}</div>`).join("");
  }

  async function iniciar() {
    estadoMercado();
    try {
      const [est, ord] = await Promise.all([cargar("data/estado.json"), cargar("data/ordenes.json").catch(() => null)]);
      if (window.Chart) {
        Chart.defaults.color = "#c9cdbf";
        Chart.defaults.font.family = "Inter";
      }
      render(est, ord);
    } catch (e) {
      console.error(e);
      $("actualizado").textContent = "No se pudieron cargar los datos de la cartera.";
    }
  }
  iniciar();
})();
