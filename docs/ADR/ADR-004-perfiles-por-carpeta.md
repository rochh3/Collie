---
tipo: adr
estado: aceptada
fecha: 2026-12-01
---
# ADR-004 · Perfiles aislados por carpeta de trabajo

**Contexto.** El usuario quiere alternar entre contextos (pentesting, trabajo cloud…) sin que se mezclen skills, conectores, metodología ni conocimiento.

**Opciones.** (a) Interruptor global: activar un pack retira el anterior de `~/.claude`. (b) `CLAUDE_CONFIG_DIR` por perfil: aislamiento total pero exige iniciar sesión en cada perfil y duplica ajustes. (c) Carpeta por perfil con la configuración **de proyecto** de cada IA.

**Decisión.** (c) como opción por defecto; (a) queda disponible como "Global" + "Retirar". Las fuentes de conocimiento no se copian: se sirven por un MCP limitado al perfil (`COLLIE_PERFIL`).

**Consecuencias.** + Varias sesiones a la vez, una por perfil. + No toca la configuración global. + El conocimiento grande (vault de 200 notas) se consulta bajo demanda, no ocupa contexto. − Lo que haya en global sigue viéndose en todos los perfiles. − La primera vez la IA pide confiar en los conectores de la carpeta.
