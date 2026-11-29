# 0003. Librerías de UI

Fecha: 2026-11-29
Estado: aceptada (2026-11-29)

## Contexto

Ezequiel propuso cinco librerías para dar estilo al sitio. Se revisó la página oficial de cada una el 2026-11-29. Varias no declaran licencia, versión de Tailwind ni compatibilidad con Next.js en su sitio; esos datos se verifican al instalar cada pieza, no se dan por supuestos.

## Decisión

- **Base: shadcn/ui.** Componentes propios en el repositorio, sin dependencia cerrada.
- **Animate UI: sí, con moderación.** Se instala con `npx @animate-ui/cli@latest animate all`. Sus piezas útiles para este proyecto: Tabs, Switch, Progress, Sliding Number (para promedios de puntuación) y Toast. Antes de instalar se verifica la licencia en su repositorio de GitHub.
- **Uiverse: sí, para detalles sueltos.** Botones, tarjetas, loaders. Su sitio dice que es gratis para uso personal y comercial, sin nombrar una licencia; se anota de qué elemento sale cada pieza.
- **Vengeance UI: solo piezas puntuales.** Se instala por la CLI de shadcn (`npx shadcn@latest add @vengeanceui/[componente]`). No declara licencia y su pie dice "All rights reserved", así que antes de usar cualquier pieza se confirma la licencia en su repositorio.
- **Forge UI: por ahora no.** Tiene nivel gratis y nivel Pro de pago, y el sitio no muestra pasos de instalación ni licencia del nivel gratis.
- **UI Lora: no.** Está pensada para compartir componentes con React Native, que este proyecto no usa.

## Consecuencias

- Pocas dependencias de animación, para que el sitio se vea consistente y cargue rápido.
- Cada pieza externa que entre al repositorio queda anotada (origen y licencia) en este documento.
- Riesgo a vigilar: el proyecto usa Tailwind con un cargador de Turbopack en lugar de PostCSS; hay que confirmar que `shadcn` se inicializa bien en esa configuración antes de instalar nada más.
