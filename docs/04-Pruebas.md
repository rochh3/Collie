---
tipo: doc
titulo: Plan y resultados de pruebas
estado: mvp
actualizado: 2026-12-01
tags: [collie, pruebas]
---

# Pruebas

Ejecutar: `npm test` (Node test runner, sin dependencias). **Resultado 2026-12-01: 32/32 ✅** (~4 s). Los tests usan `test/fixtures/vault`, no la bóveda personal.

## Automáticas (`test/`)
| Área | Qué se comprueba | Requisitos |
|---|---|---|
| Frontmatter | Escalares, listas, mapas, bloques `\|`, ida y vuelta, wikilinks con alias/sección | RF-02, RF-04 |
| Bóveda | Sin enlaces rotos, retroenlaces, búsqueda por alias, no sale de la carpeta, no sobrescribe | RF-01..06 |
| Escáner | Skill maliciosa de demo (4 reglas), ASCII smuggling con *Tags*, MCP sin versión / `@latest` / sin TLS / secreto | RF-20 |
| Sync | plan no escribe · aplicar conserva claves ajenas · bloques CLAUDE.md/AGENTS.md · TOML de Codex · idempotencia · **deshacer deja el destino byte a byte igual** | RF-12..17 |
| Sync | No pisa un conector ajeno; bloquea riesgo alto; detecta cambios concurrentes; secretos desde credenciales | RF-14, RF-21, RF-22 |
| Canal | Lista cerrada, validación de ids/longitud, ciclo creada→enviada→hecha | RF-33, RF-34 |
| MCP (stdio real) | Handshake, 6 herramientas, prompts, recursos, borrador seguro | RF-30..32, RF-35 |
| MCP canal | Sin `--channels` no consume la cola; con `--dangerously-load-development-channels server:collie` empuja `notifications/claude/channel` | RF-33 |
| HTTP | 401 sin token, 403 con Origin ajeno, CSP, sin path traversal, modo real exige confirmación, aplicar/deshacer por API, credenciales nunca devueltas y fichero 0600 | RNF-02, RNF-03 |

| Perfiles | Rutas de proyecto por IA, nada fuera de la carpeta, dos perfiles sin mezcla, carpeta personalizada y aislada en pruebas | RF-18, RF-43 |
| Retirar / actualizar | Retirar deja la config del usuario intacta y deshacer lo repone; quitar una pieza del pack la retira al reinstalar | RF-40..42 |
| Fuentes | Exclusión, privadas, alias, wikilinks, acceso por pack, sin path traversal | RF-50..53 |
| MCP por perfil | Proceso real con `COLLIE_PERFIL`: no ve piezas ni fuentes de otro pack; prompts filtrados | RF-37 |
| Triaje | Aceptar baja el nivel; cambiar el contenido invalida la aceptación | RF-24 |
| Importar | Detecta skills/MCP (JSON y TOML), ignora lo instalado por Collie, no copia secretos sin permiso | RF-60, RF-61 |
| Canal | Reclamo atómico entre sesiones; órdenes dirigidas a un perfil | RF-38 |

## Manuales / de extremo a extremo (hechas)
1. **Interfaz en navegador** (Chrome, 1440×900): inicio, ficha con hallazgos, plan con diff, aplicar → idempotente, grafo, asistente con orden en cola. Sin errores de consola.
2. **Claude real usando Collie como MCP** (headless, `--mcp-config` aislado, sin tocar la config del usuario): Claude buscó la metodología, creó la skill `preparar-actas` como **borrador** enlazada con [[metodologia-trabajo-con-ia]] y [[revision-en-dos-pasos]], y apareció en la web para aprobar.

3. **Perfiles con datos reales (modo pruebas)**: una bóveda de Obsidian real conectada (unas 200 notas, parte en carpetas privadas), más de 80 skills y 3 MCP importados. Claude abierto en la carpeta de un perfil de seguridad encontró las notas de la fuente, incluidas las privadas que ese perfil permite; abierto en la de un perfil de trabajo no vio ni la fuente ni nada de seguridad.

## Pendiente de probar
- Canal con una sesión interactiva real (`claude --dangerously-load-development-channels server:collie`).
- Modo real sobre un `~/.claude.json` grande con proyectos.
- Codex / Gemini leyendo de verdad lo sincronizado.
