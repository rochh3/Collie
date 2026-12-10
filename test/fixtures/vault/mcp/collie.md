---
titulo: Collie (esta bóveda)
descripcion: Da a cualquier IA acceso de lectura a esta bóveda y le permite proponer borradores. También es el canal entre la web y Claude Code.
tipo: mcp
transporte: stdio
command: node
args: ["{{COLLIE_DIR}}/src/mcp.mjs"]
permisos: [lectura]
tags: [nucleo]
icono: hub
---

# Collie como conector

Expone la bóveda por MCP: `collie_buscar`, `collie_leer`, `collie_listar_packs`, `collie_escanear`, `collie_guardar_borrador` y `collie_responder`.
Las [[metodologia-trabajo-con-ia|metodologías]] aparecen además como *prompts* (en Claude Code: `/mcp__collie__<nombre>`).

Así una IA distinta de Claude (Codex, Gemini, Cursor) consulta la misma experiencia **en vivo**, sin copiar ficheros.
