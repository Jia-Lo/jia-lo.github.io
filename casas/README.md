# Casas en el Corredor del Henares

Página: https://jia-lo.github.io/casas/ (independiente de la galería; no se enlaza desde ella ni se indexa).

- `index.html`: la página. No hace falta tocarla en cada revisión.
- `datos.json`: todo el contenido. Es lo único que cambia cada dos días.
- `comprobar.py`: valida `datos.json`. Se ejecuta siempre antes de publicar.

## Reglas

1. La web y este repositorio son públicos. Nunca se escriben aquí datos del comprador: ingresos, ahorro, presupuesto tope, ofertas ni precio máximo a pagar.
2. `ranking` tiene cinco casas como máximo, **listas para vivir ya**. La obra nueva sin entregar va solo a `promociones`.
3. Una casa entra en el ranking solo si se ha abierto su ficha original. `dato` es la fecha de la ficha.
4. Alquiladas, ocupadas, sin posesión, nuda propiedad, cesiones de remate y casas que no admiten hipoteca van a `descartes`.
5. Los portales que bloquean el acceso se marcan como «Bloqueado». No se rodean los bloqueos.
6. No se toca ningún archivo fuera de `casas/`.

## Compatibilidad (sobre 100)

La calcula `comprobar.py`, que también ordena el ranking. No se escribe a mano.

- Precio, 25: cuanto más barato en coste total, mejor.
- Cerca de Alcalá, 20: Alcalá tiene el máximo.
- Habitaciones y baños, 20.
- Patio o jardín, 20: la terraza puntúa mucho menos.
- Casa grande e independiente, 15.

Campos: `tipo` (`casa`, `adosado`, `duplex`, `piso`), `dorm`, `banos` (un aseo cuenta 0,5), `banos_txt`, `m2`, `exterior` (`patio`, `jardin`, `terraza`, `balcon` o `null`), `exterior_txt`, `garaje` y `ascensor` (`true`, `false` o `null` sin dato), `porque` (75 caracteres como máximo).

## Favoritos, rebajadas y vendidas

- Los favoritos se guardan en el navegador de cada visitante, así que no se pueden ver desde aquí. Por eso se siguen **todas** las casas que han pasado por el ranking.
- `estado`: `venta` o `vendida`. Una casa que sale del ranking pasa a `seguidas` con sus datos completos y el mismo `id`; nunca se borra.
- Si el anuncio ha desaparecido o figura vendido, pasa a `seguidas` con `estado: vendida`. Si la web falla o bloquea, no se marca: se deja como estaba.
- Si baja el precio, se cambian `precio` y `total`, y el anterior va en `precio_anterior`. La página pone sola el cartel «Rebajada».
- Al cambiar `index.html`, se suma 1 a `V` y a `version` de `datos.json`: así se recarga la página de quien tenga una copia antigua.

La página se lee en un minuto. No se añaden secciones ni texto.
