"""Calcula la compatibilidad, ordena el ranking y valida datos.json. Uso: python3 casas/comprobar.py"""
import json, os, datetime as dt
RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "datos.json")
d = json.load(open(RUTA, encoding="utf-8"))
CERCA = {"Alcalá de Henares": 20, "Meco": 16, "Camarma de Esteruelas": 16, "Torres de la Alameda": 16, "Los Santos de la Humosa": 16,
  "Villalbilla": 16, "Anchuelo": 16, "Torrejón de Ardoz": 16, "Daganzo": 16, "Azuqueca de Henares": 14, "Villanueva de la Torre": 14,
  "Loeches": 14, "Ajalvir": 14, "Alovera": 12, "Quer": 12, "Cabanillas del Campo": 10, "Chiloeches": 10, "Guadalajara": 8}
MAX = dict(precio=25, cerca=20, habitaciones=20, patio=20, grande=15)

def puntos(c):
    precio = round(max(0, min(25, 25 - 20 * (c["total"][1] - 190000) / 90000)))
    dorm = 13 if c["dorm"] >= 4 else {3: 10, 2: 6}.get(c["dorm"], 0)
    ban = 7 if c["banos"] >= 2.5 else 6 if c["banos"] >= 2 else 4 if c["banos"] >= 1.5 else 2
    m = 7 if c["m2"] >= 140 else 5 if c["m2"] >= 110 else 3 if c["m2"] >= 85 else 1
    return dict(precio=precio, cerca=CERCA.get(c["municipio"], 6), habitaciones=dorm + ban,
                patio=dict(patio=20, jardin=20, terraza=8, balcon=3)[c["exterior"]] if c["exterior"] else 0,
                grande=dict(casa=8, adosado=7, duplex=4, piso=0)[c["tipo"]] + m)

for k in ("actualizado", "proxima"): dt.date.fromisoformat(d[k])
assert 1 <= len(d["ranking"]) <= 5, "entre una y cinco casas"
for c in d["ranking"]:
    for k in "id nombre municipio tipo precio total dorm banos banos_txt m2 exterior exterior_txt garaje ascensor porque peor falta enlace dato".split(): assert k in c, (c.get("nombre"), k)
    assert c["precio"] < c["total"][0] <= c["total"][1], c["nombre"]
    assert len(c["porque"]) <= 75 and len(c["nombre"]) <= 32, ("texto demasiado largo", c["nombre"])
    assert c["enlace"].startswith("https://") and dt.date.fromisoformat(c["dato"]) <= dt.date.fromisoformat(d["actualizado"]), c["nombre"]
    c["puntos"] = puntos(c); c["compatibilidad"] = sum(c["puntos"].values())
d["ranking"].sort(key=lambda c: (-c["compatibilidad"], c["total"][1]))
campos = dict(promociones="nombre municipio desde protegida estado detalle enlace", vigilancia="nombre municipio precio detalle enlace",
              descartes="nombre municipio precio motivo", noticias="titulo resumen fuente fecha enlace", portales="nombre estado detalle enlace")
for s, ks in campos.items():
    for x in d[s]: assert all(k in x for k in ks.split()), (s, x)
texto = json.dumps(d, ensure_ascii=False).lower()
for p in ("oferta inicial", "ahorro", "sueldo", "nómina", "ingresos del comprador", "precio máximo que"): assert p not in texto, ("dato privado", p)
json.dump(d, open(RUTA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for i, c in enumerate(d["ranking"], 1): print(i, c["compatibilidad"], c["nombre"], c["municipio"], c["puntos"])
