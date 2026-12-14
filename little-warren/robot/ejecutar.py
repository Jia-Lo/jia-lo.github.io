"""
Robot de precios de Little Warren.

Lee las órdenes que Little Warren deja en data/ordenes.json, las ejecuta al
precio REAL de mercado (Yahoo Finance) y valora la cartera frente al S&P 500.

Modos:
  apertura -> ejecuta órdenes pendientes al precio en vivo (solo si el mercado
              de EE. UU. está abierto hoy) y actualiza valoración.
  cierre   -> NO ejecuta órdenes nuevas; valora al cierre y aplica stop-loss.
  forzar   -> ejecuta órdenes al último precio disponible (cierre más reciente)
              y valora. Para la sesión inaugural o ejecuciones manuales.
"""
import json
import os
import sys
import datetime as dt
from zoneinfo import ZoneInfo

import yfinance as yf

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EST = os.path.join(BASE, "data", "estado.json")
ORD = os.path.join(BASE, "data", "ordenes.json")
NY = ZoneInfo("America/New_York")
MAD = ZoneInfo("Europe/Madrid")
INDICE = "^GSPC"


def cargar(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def guardar(p, d):
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")


def ultimo_cierre(ticker):
    """Último cierre diario disponible -> (precio, 'YYYY-MM-DD')."""
    h = yf.Ticker(ticker).history(period="10d", interval="1d", auto_adjust=False)
    h = h.dropna(subset=["Close"])
    if h.empty:
        return None, None
    fecha = h.index[-1].tz_convert(NY).date().isoformat() if h.index[-1].tzinfo else h.index[-1].date().isoformat()
    return round(float(h["Close"].iloc[-1]), 4), fecha


def precio_vivo(ticker):
    """Precio de la última vela de 1 minuto -> (precio, datetime NY)."""
    h = yf.Ticker(ticker).history(period="1d", interval="1m", auto_adjust=False)
    h = h.dropna(subset=["Close"])
    if h.empty:
        return None, None
    return round(float(h["Close"].iloc[-1]), 4), h.index[-1].tz_convert(NY)


def mercado_abierto_hoy():
    p, ts = precio_vivo("SPY")
    if ts is None:
        return False
    ahora = dt.datetime.now(NY)
    return ts.date() == ahora.date() and (ahora - ts) < dt.timedelta(minutes=30)


def valor_cartera(est):
    return est["efectivo"] + sum(p["acciones"] * p["precio_actual"] for p in est["posiciones"])


def nuevo_id(est):
    return max([o["id"] for o in est["operaciones"]] + [0]) + 1


def comprar(est, orden, precio, tipo_precio, ahora):
    importe = min(float(orden["importe"]), est["efectivo"])
    if importe < 1 or not precio:
        return None
    acciones = round(importe / precio, 4)
    importe = round(acciones * precio, 2)
    est["efectivo"] = round(est["efectivo"] - importe, 2)
    pos = next((p for p in est["posiciones"] if p["ticker"] == orden["ticker"]), None)
    if pos:
        total = pos["acciones"] + acciones
        pos["precio_medio"] = round((pos["acciones"] * pos["precio_medio"] + importe) / total, 4)
        pos["acciones"] = round(total, 4)
        pos["coste"] = round(pos["coste"] + importe, 2)
        pos["precio_actual"] = precio
    else:
        est["posiciones"].append({
            "ticker": orden["ticker"],
            "nombre": orden.get("nombre", orden["ticker"]),
            "sector": orden.get("sector", ""),
            "acciones": acciones,
            "precio_medio": precio,
            "precio_actual": precio,
            "coste": importe,
            "fecha_compra": ahora.astimezone(NY).date().isoformat(),
            "stop_pct": orden.get("stop_pct", -8),
            "objetivo_pct": orden.get("objetivo_pct", 15),
            "estrategia": orden.get("estrategia", ""),
            "tesis": orden.get("tesis", orden.get("motivo", [])),
        })
    op = {
        "id": nuevo_id(est), "tipo": "COMPRA", "ticker": orden["ticker"],
        "nombre": orden.get("nombre", orden["ticker"]), "acciones": acciones,
        "precio": precio, "importe": importe, "precio_tipo": tipo_precio,
        "fecha": ahora.astimezone(MAD).strftime("%Y-%m-%d"),
        "hora": ahora.astimezone(MAD).strftime("%H:%M"),
        "estrategia": orden.get("estrategia", ""), "motivo": orden.get("motivo", []),
        "fuente": "Yahoo Finance",
    }
    est["operaciones"].append(op)
    return op


def vender(est, orden, precio, tipo_precio, ahora, automatica=False):
    pos = next((p for p in est["posiciones"] if p["ticker"] == orden["ticker"]), None)
    if not pos or not precio:
        return None
    acc = pos["acciones"] if orden.get("acciones", "todo") == "todo" else min(float(orden["acciones"]), pos["acciones"])
    acc = round(acc, 4)
    importe = round(acc * precio, 2)
    resultado = round((precio - pos["precio_medio"]) * acc, 2)
    est["efectivo"] = round(est["efectivo"] + importe, 2)
    pos["acciones"] = round(pos["acciones"] - acc, 4)
    pos["coste"] = round(pos["precio_medio"] * pos["acciones"], 2)
    if pos["acciones"] <= 0.0001:
        est["posiciones"].remove(pos)
    op = {
        "id": nuevo_id(est), "tipo": "VENTA", "ticker": orden["ticker"],
        "nombre": pos.get("nombre", orden["ticker"]), "acciones": acc, "precio": precio,
        "importe": importe, "precio_tipo": tipo_precio,
        "precio_compra": pos["precio_medio"], "resultado": resultado,
        "resultado_pct": round((precio / pos["precio_medio"] - 1) * 100, 2),
        "fecha": ahora.astimezone(MAD).strftime("%Y-%m-%d"),
        "hora": ahora.astimezone(MAD).strftime("%H:%M"),
        "estrategia": orden.get("estrategia", "Gestión del riesgo" if automatica else ""),
        "motivo": orden.get("motivo", []), "automatica": automatica,
        "fuente": "Yahoo Finance",
    }
    est["operaciones"].append(op)
    return op


def main():
    modo = (sys.argv[1] if len(sys.argv) > 1 else "cierre").strip().lower()
    est = cargar(EST)
    ords = cargar(ORD)
    ahora = dt.datetime.now(dt.timezone.utc)
    log = []

    # 1) Ejecutar órdenes pendientes
    ejecutar = modo == "forzar" or (modo == "apertura" and mercado_abierto_hoy())
    if modo == "apertura" and not ejecutar:
        log.append("Mercado cerrado hoy: las órdenes siguen pendientes.")
    if ejecutar and ords.get("pendientes"):
        restantes = []
        # primero ventas (liberan efectivo), luego compras
        for orden in sorted(ords["pendientes"], key=lambda o: 0 if o["tipo"] == "VENTA" else 1):
            if modo == "forzar":
                precio, _ = ultimo_cierre(orden["ticker"])
                tipo_precio = "último cierre"
            else:
                precio, _ = precio_vivo(orden["ticker"])
                tipo_precio = "mercado (apertura)"
            if precio is None:
                restantes.append(orden)
                log.append(f"Sin precio para {orden['ticker']}: orden pendiente.")
                continue
            op = comprar(est, orden, precio, tipo_precio, ahora) if orden["tipo"] == "COMPRA" \
                else vender(est, orden, precio, tipo_precio, ahora)
            if op:
                log.append(f"{op['tipo']} {op['ticker']} {op['acciones']} acc a {precio}")
            else:
                ords.setdefault("descartadas", []).append({**orden, "razon": "sin efectivo o sin posición"})
        ords["pendientes"] = restantes
        ords["ultima_ejecucion"] = ahora.astimezone(MAD).isoformat(timespec="minutes")

    # 2) Valorar posiciones al último precio
    usar_vivo = modo == "apertura" and ejecutar
    for pos in list(est["posiciones"]):
        precio, _ = precio_vivo(pos["ticker"]) if usar_vivo else ultimo_cierre(pos["ticker"])
        if precio:
            pos["precio_actual"] = precio
        # 3) Stop-loss automático (solo con precios de cierre)
        if modo in ("cierre", "forzar") and precio:
            caida = (precio / pos["precio_medio"] - 1) * 100
            if caida <= pos.get("stop_pct", -8):
                op = vender(est, {
                    "ticker": pos["ticker"], "acciones": "todo",
                    "motivo": [
                        f"Salta mi stop-loss: {pos['ticker']} cae un {abs(caida):.1f} % desde mi precio de compra.",
                        "Mi regla de oro es que una pérdida pequeña no se convierta en una grande.",
                        "Acepto el error, vendo y libero el dinero para una idea mejor.",
                    ],
                }, precio, "cierre (stop automático)", ahora, automatica=True)
                if op:
                    log.append(f"STOP {pos['ticker']} a {precio}")

    # 4) Índice de referencia e historial
    sp, fecha_sp = (precio_vivo(INDICE)[0], dt.datetime.now(NY).date().isoformat()) if usar_vivo else ultimo_cierre(INDICE)
    if sp:
        valor = round(valor_cartera(est), 2)
        punto = {
            "fecha": fecha_sp, "valor": valor, "sp500": round(sp, 2),
            "sp500_1000": round(1000 * sp / est["inicio"]["sp500"], 2),
            "efectivo": est["efectivo"],
        }
        est["historial"] = [h for h in est["historial"] if h["fecha"] != fecha_sp] + [punto]
        est["historial"].sort(key=lambda h: h["fecha"])
        est["sp500_actual"] = round(sp, 2)

    est["actualizado"] = ahora.astimezone(MAD).isoformat(timespec="minutes")
    est["ultimo_modo_robot"] = modo
    guardar(EST, est)
    guardar(ORD, ords)
    print("\n".join(log) or "Sin operaciones.")
    print(f"Valor cartera: {valor_cartera(est):.2f} | efectivo {est['efectivo']}")


if __name__ == "__main__":
    main()
