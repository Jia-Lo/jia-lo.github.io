"""Comprueba datos.json antes de publicar. Uso: python3 casas/comprobar.py"""
import json, os, datetime as dt
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "datos.json"), encoding="utf-8"))
MAX = dict(precio=25, ubicacion=20, vivienda=20, estado=15, extras=10, legal=10)
for k in ("actualizado", "proxima"): dt.date.fromisoformat(d[k])
assert isinstance(d["resumen"], str) and len(d["seleccion"]) <= 5, "máximo cinco casas"
for c in d["seleccion"]:
    for k in "id nombre municipio tipo precio total datos mejor peor nota puntos falta enlace dato dibujo dorm banos m2 terraza garaje ascensor porque".split(): assert k in c, (c.get("nombre"), k)
    assert set(c["puntos"]) == set(MAX) and all(0 <= c["puntos"][k] <= m for k, m in MAX.items()), c["nombre"]
    assert sum(c["puntos"].values()) == c["nota"], ("la nota no suma", c["nombre"])
    assert c["dibujo"] in ("bloque", "duplex", "adosado") and all(c[k] in (True, False, None) for k in ("terraza", "garaje", "ascensor")), c["nombre"]
    assert len(c["porque"]) <= 90, ("frase demasiado larga", c["nombre"])
    assert len(c["total"]) == 2 and c["precio"] < c["total"][0] <= c["total"][1], c["nombre"]
    assert c["enlace"].startswith("https://") and dt.date.fromisoformat(c["dato"]) <= dt.date.fromisoformat(d["actualizado"]), c["nombre"]
campos = dict(promociones="nombre municipio desde protegida estado detalle enlace", vigilancia="nombre municipio precio detalle enlace",
              descartes="nombre municipio precio motivo", noticias="titulo resumen fuente fecha enlace", portales="nombre estado detalle enlace")
for s, ks in campos.items():
    for x in d[s]: assert all(k in x for k in ks.split()), (s, x)
texto = json.dumps(d, ensure_ascii=False).lower()
for p in ("oferta inicial", "ahorro", "sueldo", "nómina", "ingresos del comprador", "precio máximo que"): assert p not in texto, ("dato privado", p)
print("Correcto:", {k: len(v) for k, v in d.items() if isinstance(v, list)})
