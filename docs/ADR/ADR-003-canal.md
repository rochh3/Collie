---
tipo: adr
estado: aceptada
fecha: 2026-12-01
---
# ADR-003 · Web ↔ Claude Code mediante canal MCP y cola en disco

**Contexto.** El usuario quiere pedir cosas desde la web y que las haga su sesión de Claude Code (con su contexto y permisos), no una IA aparte.

**Decisión.** Reutilizar el patrón probado del plugin devsecops: cola de órdenes en disco escrita por la web; el servidor MCP la empuja con `notifications/claude/channel` (canales, *research preview*) y Claude responde con una herramienta. Solo se empuja si Claude se arrancó con el canal; si no, la orden espera.

**Consecuencias.** + Sin puertos nuevos ni credenciales: la confianza la da la propia sesión. + Si no hay canal, Collie sigue siendo un MCP normal. − Depende de una función en vista previa (`--dangerously-load-development-channels`). − Solo Claude Code tiene canal hoy; el resto de IAs usan el MCP en modo consulta.
