# 0007: Tipografía de títulos, Metamorphous

Fecha: 2026-11-30. Estado: aceptada. Reemplaza la elección de Cinzel de la nota [0004](0004-identidad-visual.md) (Inter se mantiene para el texto).

## Contexto
Ezequiel quería una fuente de títulos con más personalidad. Se consideró **Flavia** (Rautan Studio, 1001Fonts), pero su licencia es "gratis solo para uso personal" y no aclara el uso en web: un portafolio público puede contar como uso comercial.

## Decisión
Los títulos usan **Metamorphous**, de Google Fonts (licencia abierta SIL OFL, apta para web). Se carga con `next/font/google`, que la sirve desde el propio sitio.

## Consecuencias
- Metamorphous tiene un solo peso (400). Se desactiva la síntesis de negritas (`font-synthesis-weight: none`) para que los títulos no se vean con una negrita falsa. Inter sigue usando sus pesos reales.
- A diferencia de Cinzel, que dibuja todo en versalitas, Metamorphous muestra minúsculas: los títulos se ven en mayúsculas y minúsculas.
- Es más ancha que Cinzel: se ajustó el tamaño del nombre grande del pie de página.
- Cambiar de fuente en el futuro es tocar una línea en `layout.tsx` y otra en `globals.css`.
