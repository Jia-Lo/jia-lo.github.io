# Casas en el Corredor del Henares

Página: https://jia-lo.github.io/casas/ (independiente de la galería; no se enlaza desde ella ni se indexa).

- `index.html`: la página. No hace falta tocarla en cada revisión.
- `datos.json`: todo el contenido. Es lo único que cambia cada dos días.
- `comprobar.py`: valida `datos.json`. Se ejecuta siempre antes de publicar.

## Reglas

1. La web y este repositorio son públicos. Nunca se escriben aquí datos del comprador: ingresos, ahorro, presupuesto tope, ofertas ni precio máximo a pagar.
2. Solo casas y enlaces reales. `dato` es la fecha de la ficha consultada; si falta algo, se dice en `falta`.
3. Una casa entra en `seleccion` solo si se ha abierto su ficha original. Máximo cinco, con nota de 65 o más.
4. Alquiladas, ocupadas, sin posesión, nuda propiedad y cesiones de remate van a `descartes`.
5. Los portales que bloquean el acceso se marcan como «Bloqueado». No se rodean los bloqueos.
6. No se toca ningún archivo fuera de `casas/`.

## Campos visuales de `seleccion`

- `dibujo`: `bloque`, `duplex` o `adosado`.
- `dorm`, `banos` (texto, por ejemplo «1 baño y aseo») y `m2`.
- `terraza`, `garaje` y `ascensor`: `true`, `false` o `null` si no hay dato. `terraza_txt` es opcional, por ejemplo «Patio».
- `porque`: una sola frase, de 90 caracteres como máximo.
- En `promociones`, `protegida` es `true` o `false`.

La página debe seguir siendo muy visual y sencilla: pocas palabras y nada de secciones nuevas.
