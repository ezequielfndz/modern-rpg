# 0008: Tipografía del texto y fondo decorativo propio

Fecha: 2026-12-01. Estado: aceptada. Completa la nota [0007](0007-tipografia-metamorphous.md).

## Tipografía
- **Metamorphous** queda para el logo, los títulos de sección y los encabezados fijos.
- **Los nombres de los juegos** (tarjetas y título de la ficha) y **el texto general** usan **Alegreya Sans**, de Google Fonts (licencia SIL OFL), en lugar de Inter. Motivo: en Metamorphous la "u" se parece a una "v" y los números bajan de la línea ("Baldvr's Gate"), lo que perjudica la lectura de nombres que la gente busca; y Inter es muy común, así que le quitaba personalidad.
- Se pide a la fuente números alineados a la altura de las mayúsculas (`font-variant-numeric: lining-nums`).
- Cambiar de fuente es tocar `layout.tsx` y las dos variables `--font-sans` y `--font-heading` de `globals.css`.

## Fondo decorativo
Se descartaron los fondos del buscador de Magnific (antes Freepik): son material con derechos de autor; la página solo dice "gratis para uso comercial" como resumen, sin el texto de la licencia ni si pide atribución. Si se quieren usar más adelante, hay que leer la licencia de cada recurso y dar el crédito que pida (en una página de créditos).

En su lugar, `ArcaneBackdrop` dibuja con código un círculo arcano (anillos, marcas, estrella de doce puntas, puntos). Es original, no pesa (un SVG), toma el color ámbar del tema, y gira muy despacio solo si la persona no pidió reducir el movimiento. Detrás de las superficies de vidrio hace que el efecto se note.

## Ajuste (Tarea 15)

El círculo arcano quedaba arriba a la derecha y casi no pasaba por detrás de las tarjetas,
así que el vidrio no tenía nada que desenfocar. Ahora es más grande, baja hasta la grilla y
tiene más opacidad (más en el tema claro, donde el ámbar oscuro sobre pergamino se pierde).
Las secciones usan `overflow-x-clip` para que el dibujo no genere scroll horizontal.
