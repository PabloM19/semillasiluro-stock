# Semillas Iluro · Guía de estilo

Referencia de la web pública, el portal de compras y su adaptación a la herramienta interna de stock. Las cifras de esta guía describen la implementación del rediseño.

## Marca y tipografía

- Usa el [logotipo original](../public/iluro/logo.png) sobre fondo blanco o papel claro. En una cabecera oscura va en un soporte claro con margen alrededor. El [símbolo](../public/iluro/favicon.png) sirve para espacios reducidos y favicon.
- Montserrat Variable es la familia de la web, el portal y el panel. Se sirve [en local](../public/iluro/montserrat.ttf), cubre pesos 100–900 y tiene Arial y sans-serif como respaldo. Consulta su [licencia OFL](../public/iluro/OFL.txt).
- En la web, el texto base es de 16 px y el peso general ronda 510. Títulos con peso 740, interlineado 1,09 y tracking de −0,042 em. Los titulares grandes se escalan con `clamp()`. El hero ronda 48–97 px en escritorio.
- En compras y stock, usa 14–16 px para trabajo habitual, 12–13 px para información secundaria y cifras tabulares para cantidades. Montserrat 650–730 para controles y encabezados de tabla. El panel usa un título de página de 32–57 px y mantiene el foco en el listado.

## Paleta

| Token de referencia | Valor | Función |
| --- | --- | --- |
| Tinta | `#1B261D` | Titulares y texto principal |
| Texto secundario | `#4A594D` | Metadatos, campos auxiliares y descripciones |
| Papel | `#FBFCF8` | Fondo principal |
| Blanco | `#FFFFFF` | Formularios, tarjetas y superficies de lectura |
| Verde claro | `#F0F3E7` | Secciones suaves y pie de la web pública |
| Hoja | `#E6EEDB` | Controles secundarios y selección suave |
| Línea | `#CDD7C8` | Bordes y divisiones |
| Verde principal | `#07653C` | Acción primaria, enlaces y foco |
| Verde profundo | `#064B2E` | Acceso profesional, acciones de mayor jerarquía y estados activos |
| Amarillo semilla | `#E2E868` | CTA sobre la fotografía y franja de contacto |
| Bosque del portal | `#093D28` | Cabecera del portal y del panel de stock |
| Verde suave del portal | `#E8F1E4` | Banda funcional, filtros y resumen de stock |
| Verde de disponibilidad | `#1C673D` | Existencias disponibles |
| Fondo de compras | `#F9FBF6` | Superficie de trabajo del portal |

El gris cálido del carrusel es `#F6F7F2`. Las portadas PDF alternan `#F0F3E9`, `#E7EFE4` y `#F2EFE3`. En stock, verde para disponible, ámbar para stock bajo y coral apagado para agotado o error, siempre con texto visible.

## Retícula, forma y controles

- La web pública tiene un ancho máximo de 1.330 px y márgenes de `clamp(18px, 4vw, 64px)`. Su cabecera fija mide 82 px en escritorio y 71 px en móvil. Hero a sangre con fotografía y acciones centradas.
- Trabaja con una base de 8 px y separaciones habituales de 8, 12, 16, 24 y 32 px. Radio de 8 px para controles y de 12–17 px para tarjetas, superficies y fotografía. Líneas suaves y sombras reservadas a elementos elevados o a las cubiertas de catálogos.
- Prioridad de botones: verde sólido para actuar, contorno verde para acciones secundarias, verde suave para explorar y enlace de color para acciones de baja jerarquía. Altura habitual de 44–48 px. Enlaces sin subrayado al pasar el cursor. Foco de teclado visible en verde.
- En móvil, mantener etiquetas completas, listas legibles y filtros que puedan reorganizarse. Los títulos e importes admiten cadenas largas. Mantener el estado de selección visible con texto y posición además del color.

## Web pública

| Área | Patrón reutilizable |
| --- | --- |
| Cabecera | Logo sobre blanco, navegación, teléfono, acceso profesional verde oscuro y lupa |
| Inicio | Hero con imagen real y CTA amarillo, recorrido por gamas con iconos y fotografía fija, novedades y destacados con composiciones distintas |
| Catálogo público | Barra lateral de familias, filtros propios, paginación y fichas con galería, referencia y acceso a consulta |
| Catálogos PDF | Tarjetas blancas con cubiertas originales sobre fondos pastel. Carrusel en inicio con flechas laterales y cuadrícula editorial en la página de PDF |
| Empresa y contacto | Fotos redondeadas, FAQ en acordeón, formulario de cuatro pasos, y mapa de Dosrius con dirección, horarios y enlace de ruta |
| Búsqueda global | Ventana con accesos por área, resultados agrupados, contador por filtro, flechas, Enter y Escape |
| Controles flotantes | Flecha tras el hero y asistencia con símbolo de Iluro que gira con el desplazamiento. Movimiento reducido respetado |
| Pie | Razón social a la izquierda, crédito Green Digital en el centro y enlaces legales a la derecha |

La web se genera con Python 3 a partir de `contenido.json`, con HTML, CSS y JavaScript nativo. `iluro.css` contiene la base. `tarjetas-producto.css` comparte patrones entre portada y catálogo. `catalogo.css`, `contacto.css` y sus scripts especializados contienen las variantes de página. Para movimiento, la web usa `IntersectionObserver`, `position: sticky` y `requestAnimationFrame`. Respeta `prefers-reduced-motion`.

## Portal de compras

- Acceso con una fotografía a la izquierda y formulario a la derecha, en dos superficies alineadas. En móvil aparecen en vertical. Solo correo, contraseña y acción principal.
- Cabecera propia en verde bosque con logotipo, nombre del portal y acceso para volver a la web pública. Segunda banda para Catálogo, Cesta y Mis pedidos. Selección verde clara y franja en el borde inferior. La cesta cuenta formatos, incluidos varios formatos de una misma referencia.
- El catálogo combina buscador, familia, formato y disponibilidad con tres vistas: tarjetas, tabla y lista. Cada producto muestra el formato, la referencia, el stock, el precio y el control de cantidad. El formulario de añadir conserva la cantidad al cambiar de vista.
- Cesta con miniatura, ajustes de cantidad, importe por línea, subtotal y modalidad de entrega. Historial con detalle, repetición de pedido y CSV.
- `portal.css` define la cabecera, filtros, controles, lista, tabla y estados. `portal.js` controla las interacciones. `portal-demo.js` y `portal-datos.js` alimentan la variante de demostración. La oferta de compra de esta versión usa precios y existencias simulados.

## Adaptación a stock interno

- [CSS aplicado](../app/iluro-stock.css). Los tokens `--iluro-*` sirven de referencia para nuevos componentes. El panel toma del portal la cabecera verde bosque, los fondos verde claro y el acento de la sección activa. En el menú lateral, el acento ocupa el borde izquierdo.
- Resumen abre por defecto y reúne referencias bajo mínimos, pedidos pendientes vencidos o con fecha límite en los próximos siete días y movimientos recientes. Cada fila abre el registro correspondiente. Existencias comparte con la oferta profesional el encabezado con foto de cultivo, el selector de presentación, los filtros alineados y el listado con miniaturas y separadores.
- El menú lateral sigue el orden de Baby Plant. En escritorio se puede contraer para mostrar solo los iconos y en móvil se abre desde la cabecera. La búsqueda rápida, las notificaciones y la cuenta están en la cabecera.
- Los filtros dan acceso por familia, estado, ubicación, nombre, SKU, código interno y lote. La fila presenta referencia y formato y permite desplegar sus lotes.
- Distingue el código interno `IL-…` de la referencia pública del proveedor. El mismo producto puede aparecer con varios formatos y referencias. La unidad de control es el formato recibido: un pack, una bandeja, una caja o una unidad de venta según la referencia.
- Usa los nombres del [catálogo semilla](../lib/iluro-catalogue.json). Sus 14 familias mantienen la clasificación del rediseño. Para datos de origen y locales del proyecto, consulta [Fuentes de imágenes](FUENTES-IMAGENES.json).
- Prioriza el stock disponible, comprometido y en revisión. Las entradas suman al físico. Los pedidos B2B comprometen formatos por referencia. Expedir un pedido reduce el físico y el compromiso. Cancelarlo recupera la disponibilidad.

## Zonas de almacén

El panel propone zonas para semillas y envasados, plantíos de campaña y planta en maceta. La preparación y expedición enlaza con Pedidos B2B. Los lotes separados para revisión conservan su propio acceso. Los nombres de las zonas y las cantidades son de la maqueta.

Iluro documenta la venta de plantíos, cactus y suculentas, y anunció una ampliación con invernadero y reparto propio. Las tarjetas utilizan una caja del catálogo, el exterior del invernadero y una foto de los cactus en Iberflora. [Catálogo](https://semillasiluro.com/tienda/) · [Nuevas instalaciones](https://semillasiluro.com/nuevas-instalaciones/) · [Iberflora](https://semillasiluro.com/feria-internacional-iberflora_2024/)

## Hojas de estilo del rediseño

- Web pública. [Base y componentes](css-referencia/iluro.css), [catálogo](css-referencia/catalogo.css), [tarjetas de producto](css-referencia/tarjetas-producto.css) y [contacto](css-referencia/contacto.css).
- Portal de compras. [Estilos del portal](css-referencia/portal.css).
- Stock interno. [Tokens y estilos del panel](../app/iluro-stock.css).
