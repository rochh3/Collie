---
tipo: doc
titulo: Arquitectura
estado: mvp
actualizado: 2026-12-01
tags: [collie, arquitectura]
---

# Arquitectura

```mermaid
flowchart LR
  subgraph Usuario
    W[Web Collie<br/>127.0.0.1:4545]
    O[Obsidian]
  end
  subgraph Collie
    S[server.mjs<br/>API HTTP]
    V[(Bóveda<br/>Markdown)]
    C[[Canal<br/>.collie/canal]]
    M[mcp.mjs<br/>servidor MCP stdio]
    Y[sync + adaptadores]
    E[escáner]
  end
  subgraph IAs
    CC[Claude Code]
    CX[Codex]
    GM[Gemini CLI]
    CU[Cursor]
  end
  W --> S
  O <--> V
  S <--> V
  S --> E
  S --> Y --> CC & CX & GM & CU
  S -- orden --> C -- recoge --> M
  M -- notifications/claude/channel --> CC
  CC -- collie_responder / collie_guardar_borrador --> M --> V
  CX & GM & CU -. MCP: buscar/leer .-> M
```

## Bóveda
Carpeta `vault/` = vault de Obsidian. Una pieza = un fichero:

| Tipo | Ruta | Campos clave del frontmatter |
|---|---|---|
| Skill | `skills/<slug>/SKILL.md` (+ ficheros) | `name`, `description` (estándar) |
| Conector | `mcp/<slug>.md` | `transporte`, `command`, `args`, `url`, `variables` |
| Metodología | `metodologias/<slug>.md` | `titulo`, `descripcion` |
| Conocimiento | `conocimiento/<slug>.md` | `titulo`, `descripcion`, `aliases` |
| Pack | `packs/<slug>.md` | `skills`, `mcps`, `metodologias`, `conocimiento`, `destinos` |

Comunes: `tags`, `aliases`, `icono`, `estado` (`activo` / `borrador`). Plantillas de variables en conectores: `{{COLLIE_DIR}}`, `{{HOME}}`.

## Módulos (`src/core/`)
- **frontmatter.mjs** — parser YAML mínimo + wikilinks (sin dependencias).
- **vault.mjs** — carga, resolución de enlaces (slug, título, alias), búsqueda, grafo, crear/editar con contención de rutas.
- **scanner.mjs** — reglas de texto y de configuración MCP → nivel `ok/bajo/medio/alto`.
- **adapters.mjs** — dónde y cómo entiende cada IA una skill, un MCP y unas instrucciones.
- **sync.mjs** — `planificar()` (puro, calcula antes/después) → `aplicar()` (copia + escribe + estado) → `deshacer()`.
- **channel.mjs** — cola de órdenes (lista cerrada), latido, historial.

## Cómo se traduce un pack
| Pieza | Claude Code | Codex | Gemini CLI | Cursor | Claude Desktop |
|---|---|---|---|---|---|
| Skill | `~/.claude/skills/` | `~/.agents/skills/` | `~/.gemini/skills/` | — | .zip manual |
| Conocimiento | skill `collie-conocimiento-<pack>` con `references/` | ídem | ídem | — | — |
| Metodología | bloque en `~/.claude/CLAUDE.md` | bloque en `~/.codex/AGENTS.md` | bloque en `~/.gemini/GEMINI.md` | — | — |
| Conector | `~/.claude.json › mcpServers` | `~/.codex/config.toml` (bloque) | `settings.json › mcpServers` | `~/.cursor/mcp.json` | `claude_desktop_config.json` (solo stdio) |

Los bloques van entre marcas `collie:inicio pack=X` / `collie:fin pack=X`: se pueden regenerar o quitar sin tocar lo demás.

## Canal web ↔ terminal
Mismo patrón que el plugin devsecops: la web no habla con Claude; deja una orden en `.collie/canal/ordenes/`. El MCP de Collie, arrancado por Claude Code, la recoge cada segundo y la empuja como `notifications/claude/channel`. Solo empuja si detecta que Claude se arrancó con `--dangerously-load-development-channels server:collie` (si no, Claude Code descartaría la orden en silencio). Claude responde con `collie_responder`. Ver [[ADR/ADR-003-canal]].

## Perfiles aislados
Un pack con `alcance: perfil` se instala en su carpeta (`carpeta:` o `~/perfiles-ia/<pack>`) usando las rutas **de proyecto** de cada IA:

| | Claude Code | Codex | Gemini CLI | Cursor |
|---|---|---|---|---|
| Skills | `.claude/skills/` | `.agents/skills/` | `.gemini/skills/` | — |
| Conectores | `.mcp.json` | `.codex/config.toml` | `.gemini/settings.json` | `.cursor/mcp.json` |
| Metodología | `CLAUDE.md` | `AGENTS.md` | `GEMINI.md` | `.cursor/rules/collie-<pack>.mdc` |

Abrir la IA en esa carpeta = trabajar con ese perfil. Dos terminales, dos perfiles, sin mezcla. Lo global de cada IA sigue cargándose también: para aislar del todo, deja en global solo lo común.

Cada instalación se registra en `.collie/estado.json › instalados` (`alcance|raíz|pack` → ficheros, bloques y claves escritas). Con eso se **retira** limpio y, al reinstalar, se quitan las piezas que salieron del pack.

## Fuentes externas
`.collie/fuentes.json` lista carpetas Markdown (p. ej. el vault de Obsidian) que se indexan en solo lectura, con caché por fecha de modificación (y TTL corto para discos lentos como `/mnt/c`). Un pack declara `fuentes: [...]` y, si necesita las carpetas privadas, `acceso_privado: [...]`. En el perfil se instala el conector `collie` con `COLLIE_PERFIL=<pack>`: el MCP filtra búsquedas, lecturas, prompts y recursos a ese pack.

## Decisiones
- [[ADR/ADR-001-boveda-markdown]]
- [[ADR/ADR-002-sin-dependencias]]
- [[ADR/ADR-003-canal]]
- [[ADR/ADR-004-perfiles-por-carpeta]]
