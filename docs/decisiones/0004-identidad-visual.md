# 0004. Identidad visual "Grimorio" y nombre del sitio

Fecha: 2026-11-29
Estado: aceptada

## Contexto

Se compararon tres direcciones (Grimorio, Neón arcano y Bosque y oro) con una página de muestra. Ezequiel eligió Grimorio y el nombre **Modern RPG**.

## Decisión

- **Estilo:** fantasía clásica, ámbar sobre fondo oscuro cálido.
- **Tipografías:** Cinzel para títulos y Inter para el cuerpo, cargadas con `next/font/google`.
- **Tema oscuro por defecto**, con alternancia a un tema claro de pergamino. La elección se guarda en el navegador (con `try/catch`) y se aplica antes de pintar la página para evitar destellos.
- **Colores** (variables con los nombres de shadcn/ui, para que encajen cuando se sumen sus componentes):

| Variable | Oscuro | Claro |
|---|---|---|
| `--background` | `#0f0d0b` | `#f7f0e1` |
| `--foreground` | `#efe6d2` | `#2b2116` |
| `--card` | `#1a1612` | `#fffaf0` |
| `--muted-foreground` | `#b9ac94` | `#5f5340` |
| `--primary` | `#e0a43a` | `#8a5200` |
| `--primary-foreground` | `#1a1204` | `#fffaf0` |
| `--border` | `#3a3027` | `#dccfb4` |

Todos los pares de texto y fondo tienen contraste de al menos 5,6 a 1 (el mínimo de accesibilidad es 4,5 a 1).

## Consecuencias

- La portada no enlaza a páginas que todavía no existen: muestra "Próximamente" hasta que lleguen.
- El tema claro es el mismo estilo en versión pergamino; si no gusta, se ajusta sin tocar los componentes, porque todo usa variables.
- El pie de página no muestra el año a propósito: calcularlo con `new Date()` choca con `cacheComponents`, que está activo en este proyecto.
