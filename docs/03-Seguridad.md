---
tipo: doc
titulo: Modelo de amenazas y controles
estado: mvp
actualizado: 2026-12-01
tags: [collie, seguridad]
---

# Seguridad

Collie **escribe configuración que ejecuta código** (un MCP es un proceso; una skill son instrucciones con permisos del agente). Es un objetivo atractivo.

## Amenazas → controles
| # | Amenaza | Control en el MVP |
|---|---|---|
| A1 | Skill de terceros con instrucciones ocultas (zero-width, bidi, *Tags* U+E0000) | Regla `unicode-oculto` (alto) |
| A2 | Skill que descarga y ejecuta (`curl … \| sh`) o lee credenciales | `pipe-a-shell`, `secretos-locales` (alto) |
| A3 | Inyección de prompt / ocultar acciones al usuario | `inyeccion-prompt`, `ocultar-al-usuario` (alto) |
| A4 | MCP con paquete sin fijar o `@latest` (cadena de suministro) | `version-sin-fijar`, `version-latest` (medio) |
| A5 | MCP remoto sin TLS / Docker privilegiado / acceso a todo el disco | `mcp-sin-tls`, `docker-*`, `acceso-total-disco` |
| A6 | Secretos escritos en la bóveda (que se comparte) | `secreto-en-boveda` + credenciales en `.collie/secretos.json` (0600), nunca devueltas por la API |
| A7 | Otra web del navegador llama a la API local (CSRF / DNS rebinding) | Token por arranque, `Host` local, `Origin` propio, CSP sin inline |
| A8 | Path traversal al crear piezas o al escribir destinos | Slugs `[a-z0-9-]`, contención de rutas en bóveda y destino |
| A9 | La IA escribe directamente piezas activas | Solo `collie_guardar_borrador` (estado borrador, no sobrescribe) |
| A10 | La web inyecta prompts arbitrarios en la terminal | Lista cerrada de órdenes; texto libre solo tras confirmación |
| A11 | Romper la config del usuario | Modo pruebas por defecto, diff previo, detección de cambios concurrentes, copia y deshacer |

## Límites conocidos
- Heurísticas por regex: se evaden con ofuscación suficiente. Es una primera barrera, no una auditoría; la revisión "a fondo" con Claude complementa.
- Sin firma ni procedencia de piezas (ver [[05-Roadmap]]).
- La ruta de Claude Desktop es la de Linux; en Windows/macOS cambia.
- `deshacer` solo revierte la última aplicación.
