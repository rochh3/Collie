---
tipo: doc
titulo: Requisitos
estado: mvp
actualizado: 2026-12-01
tags: [collie, requisitos]
---

# Requisitos

Estado: ✅ hecho en el MVP · 🟡 parcial · ⬜ pendiente. Las pruebas que lo cubren están en [[04-Pruebas]].

## Funcionales

### Bóveda
| ID | Requisito | Estado |
|---|---|---|
| RF-01 | Guardar 5 tipos de pieza: skill, conector MCP, metodología, conocimiento, pack | ✅ |
| RF-02 | Formato Markdown + frontmatter YAML, abrible en Obsidian | ✅ |
| RF-03 | Skills conforme al estándar Agent Skills (`SKILL.md` + ficheros de apoyo) | ✅ |
| RF-04 | Enlaces `[[wikilink]]` (con alias y sección) y retroenlaces | ✅ |
| RF-05 | Búsqueda por título, alias, etiqueta y contenido | ✅ |
| RF-06 | Crear y editar piezas desde la web con vista previa | ✅ |
| RF-07 | Grafo visual de relaciones con filtro por tipo | ✅ |
| RF-08 | Historial de versiones de cada pieza (git) | ⬜ |

### Instalación en IAs
| ID | Requisito | Estado |
|---|---|---|
| RF-10 | Detectar qué IAs hay instaladas (solo lectura) | ✅ |
| RF-11 | Adaptadores: Claude Code, Codex, Gemini CLI, Cursor, Claude Desktop | ✅ |
| RF-12 | Previsualizar los cambios fichero a fichero con diff antes de escribir | ✅ |
| RF-13 | Aplicar con copia de seguridad y deshacer la última aplicación | ✅ |
| RF-14 | No pisar configuración del usuario (claves ajenas, conectores con el mismo nombre) | ✅ |
| RF-15 | Metodologías → bloque gestionado en CLAUDE.md / AGENTS.md / GEMINI.md | ✅ |
| RF-16 | Conocimiento → skill de referencia con carga progresiva (`references/`) | ✅ |
| RF-17 | Modo pruebas (carpeta aislada) por defecto; modo real con confirmación escrita | ✅ |
| RF-18 | **Perfiles aislados**: instalar un pack en su propia carpeta de trabajo (alcance proyecto) | ✅ |
| RF-19 | Exportar skills como .zip para claude.ai / Claude Desktop | ⬜ |
| RF-40 | Registro por instalación (qué escribió cada pack y dónde) | ✅ |
| RF-41 | **Retirar** un pack limpio (global o perfil) y deshacer la retirada | ✅ |
| RF-42 | Actualizar un pack retira las piezas que ya no incluye | ✅ |
| RF-43 | Comando "abrir perfil" por IA (`cd <carpeta> && claude`) | ✅ |

### Fuentes externas
| ID | Requisito | Estado |
|---|---|---|
| RF-50 | Conectar carpetas Markdown externas (vault de Obsidian) en solo lectura, sin copiarlas | ✅ |
| RF-51 | Carpetas ignoradas y carpetas **privadas** (solo para packs con `acceso_privado`) | ✅ |
| RF-52 | Explorar, buscar y leer notas de una fuente con wikilinks resueltos | ✅ |
| RF-53 | Un pack declara sus fuentes; su IA las consulta por MCP limitado al perfil | ✅ |

### Importar
| ID | Requisito | Estado |
|---|---|---|
| RF-60 | Detectar skills y MCP ya configurados (Claude Code, Codex, Gemini, Cursor, Desktop, LM Studio) | ✅ |
| RF-61 | Importar a la bóveda sin copiar secretos; opcionalmente a Credenciales | ✅ |
| RF-62 | Mover (no copiar) skills globales a un perfil para aislarlas del todo | ⬜ |

### Seguridad
| ID | Requisito | Estado |
|---|---|---|
| RF-20 | Escaneo heurístico de cada pieza (ver [[03-Seguridad]]) | ✅ |
| RF-21 | Bloquear packs con riesgo alto salvo confirmación explícita | ✅ |
| RF-22 | Credenciales fuera de la bóveda, inyectadas al sincronizar | ✅ |
| RF-23 | Revisión "a fondo" delegada en Claude | ✅ |
| RF-24 | Triaje de falsos positivos (aceptar con motivo, atado al hash del contenido) | ✅ |

### Asistente / interoperabilidad
| ID | Requisito | Estado |
|---|---|---|
| RF-30 | Servidor MCP con la bóveda (buscar, leer, escanear, proponer borradores) | ✅ |
| RF-31 | Metodologías publicadas como *prompts* MCP | ✅ |
| RF-32 | Notas publicadas como *recursos* MCP (`collie://tipo/slug`) | ✅ |
| RF-33 | Canal web → sesión de Claude Code (`notifications/claude/channel`) | ✅ |
| RF-34 | Respuestas de Claude visibles en la web con estado por orden | ✅ |
| RF-35 | Lo creado por la IA entra como borrador y requiere aprobación | ✅ |
| RF-36 | Canal equivalente para otras IAs (Codex/Gemini) | ⬜ |
| RF-37 | MCP con ámbito de perfil (`COLLIE_PERFIL`): solo ve piezas y fuentes de su pack | ✅ |
| RF-38 | Canal multisesión: reclamo atómico de órdenes y órdenes dirigidas a un perfil | ✅ |
| RF-39 | Snippet para conectar cualquier cliente MCP (LM Studio, VS Code…), general o por pack | ✅ |

## No funcionales
| ID | Requisito | Cómo se cumple |
|---|---|---|
| RNF-01 | Cero dependencias, arranque con un comando | Node ≥ 22 nativo, `npm start` |
| RNF-02 | Solo local | Escucha en 127.0.0.1 |
| RNF-03 | API protegida frente a otras webs | Token por arranque, Host local, Origin propio, CSP |
| RNF-04 | Usable por no técnicos | Lenguaje llano, packs, vista previa, deshacer |
| RNF-05 | Accesible y responsive | Teclado (Ctrl K), `prefers-color-scheme`, container queries |
| RNF-06 | Portabilidad de la bóveda | Markdown plano; sin base de datos |
| RNF-07 | Idempotencia | Aplicar dos veces el mismo pack no produce cambios |

## Fuera de alcance del MVP
Multiusuario/servidor compartido, marketplace público, firma de piezas, sincronización en la nube, app de escritorio empaquetada. Ver [[05-Roadmap]].
