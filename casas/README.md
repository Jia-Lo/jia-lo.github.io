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

- Precio, 20: cuanto más barato en coste total, mejor.
- Cerca de Alcalá, 25: Alcalá tiene prioridad y se lleva el máximo.
- Habitaciones y baños, 20.
- Patio, jardín o parcela, 20: cuanto más grande, más puntos. Se usa `exterior_m2` y, si no se sabe, `parcela`; sin metros conocidos son 12. Una terraza grande llega a 14.
- Casa grande e independiente, 15.

Campos: `tipo` (`casa`, `adosado`, `duplex`, `piso`), `dorm`, `banos` (un aseo cuenta 0,5), `banos_txt`, `m2`, `exterior` (`patio`, `jardin`, `terraza`, `balcon` o `null`), `exterior_txt`, opcionales `exterior_m2` y `parcela` en m², `garaje` y `ascensor` (`true`, `false` o `null` sin dato), `porque` (75 caracteres como máximo).

## Favoritos, rebajadas y vendidas

- Los favoritos se guardan en el navegador de cada visitante, así que no se pueden ver desde aquí. Por eso se siguen **todas** las casas que han pasado por el ranking.
- `estado`: `venta` o `vendida`. Una casa que sale del ranking pasa a `seguidas` con sus datos completos y el mismo `id`; nunca se borra.
- Si el anuncio ha desaparecido o figura vendido, pasa a `seguidas` con `estado: vendida`. Si la web falla o bloquea, no se marca: se deja como estaba.
- Si baja el precio, se cambian `precio` y `total`, y el anterior va en `precio_anterior`. La página pone sola el cartel «Rebajada».
- Al cambiar `index.html`, se suma 1 a `V` y a `version` de `datos.json`: así se recarga la página de quien tenga una copia antigua.

## Promociones y aviso

- El aviso azul de arriba muestra las promociones **nuevas desde la última visita** de cada persona; si no hay, las protegidas a punto de salir. Depende del `id`: no se cambia nunca el de una promoción que ya existe.
- `fase`: `proxima` (aún no se puede comprar) o `venta`. `alta`: día en que se añadió. `como`: qué hacer para apuntarse. `estado`: tres palabras.
- Las de fase `proxima` salen en el orden del archivo: primero las más cercanas y con más posibilidades.
- Las vendidas o canceladas se quitan de `promociones` y pasan a `descartes`.
- Solo compra o cooperativa. El Plan Vive y demás alquileres no entran.
- Dónde mirar: Neinor, Albaluz, Top Gestión, Víveme, Galivivienda, Prygesa, Nidra Homes, ORA Gestión, Asentis, GICAMAN, ayuntamientos de la zona, PisoPropio, Yaencontre, La Crónica del Henares, MiraCorredor, Nueva Alcarria y El Heraldo del Henares.

La página se lee en un minuto. No se añaden secciones ni texto.

## Agencias de Alcalá

En cada revisión se recorren las 20 agencias de Alcalá de Henares de la lista del proyecto (`claude/agencias-de-alcala.md`), con viviendas de 200.000 a 280.000 €. Se pasan todas las páginas de cada cartera y se abre la ficha de las que encajen. Cuentan también las casas que estas agencias venden en otros municipios de la zona.

## Zonas de Alcalá que no entran

Reyes Católicos (avenida y barrio), El Chorrillo y Campo del Ángel. Una vivienda de estas zonas no va al ranking ni a `vigilancia`, aunque sea barata. Los portales suelen meter Campo del Ángel dentro de Chorrillo, a veces como «Parque del Ángel»: se mira la calle en la ficha.

La Rinconada, Nueva Alcalá (Venecia) y Puerta de Madrid sí entran, aunque una agencia las anuncie como Reyes Católicos: se mira la calle.

En los pueblos de alrededor interesan sobre todo chalets, adosados, dúplex y casas con jardín, terraza grande o parcela. Un piso corriente de pueblo no compite con uno de Alcalá.
