---
tipo: adr
estado: aceptada
fecha: 2026-12-01
---
# ADR-002 · Node nativo, sin dependencias ni build

**Contexto.** MVP rápido de probar; la herramienta instala configuración que ejecuta código, así que su propia cadena de suministro debe ser mínima.

**Decisión.** Node ≥ 22 (`node:http`, `node:test`), JSON-RPC del MCP implementado a mano, UI en módulos ES nativos con CSS moderno (oklch, `:has()`, container queries, View Transitions) y sin CDN.

**Consecuencias.** + `npm start` y listo; superficie de ataque mínima; CSP estricta posible. − Más código propio (parser YAML, Markdown, grafo). Para v0.4 se valorará Tauri + un framework UI.
