---
tipo: doc
titulo: Visión del producto
estado: mvp
actualizado: 2026-12-01
tags: [collie, producto]
---

# Visión · Collie

> [!tip] En una frase
> **Collie** es el sitio donde una persona (o un equipo) guarda *cómo trabaja* y *qué sabe*, y desde donde eso se instala, revisado y con un clic, en las IAs que use: Claude, Codex, Gemini, Cursor…

## Problema
- El conocimiento útil para una IA está disperso en ficheros con rutas y formatos distintos según la herramienta (`~/.claude/skills`, `~/.codex/config.toml`, `~/.gemini/settings.json`…).
- Un usuario medio no sabe qué es un MCP ni dónde se configura, y tampoco puede saber si una skill de internet es peligrosa.
- Los equipos no tienen una forma de repartir "la forma de trabajar de la casa" a todos sus miembros por igual.

## Para quién
| Perfil | Qué necesita | Qué le da Collie |
|---|---|---|
| Usuario no técnico | Que la IA "sepa" cosas sin tocar ficheros | Packs por perfil, lenguaje llano, un botón |
| Usuario avanzado | Una sola fuente de verdad para varias IAs | Bóveda Markdown + sincronización multi-IA |
| Responsable de equipo | Repartir conocimiento aprobado y seguro | Revisión de seguridad, borradores y aprobación |

## Principios
1. **La bóveda es la verdad.** Markdown plano, compatible con [[02-Arquitectura#Bóveda|Obsidian]]; las IAs reciben copias generadas.
2. **Nada se escribe sin enseñarlo antes.** Planificar → previsualizar diff → aplicar → poder deshacer.
3. **Seguro por defecto.** Modo pruebas al arrancar, escaneo en cada instalación, secretos fuera de la bóveda. Ver [[03-Seguridad]].
4. **La IA propone, la persona decide.** Lo que crea Claude llega como borrador.
5. **Estándares abiertos.** Agent Skills (`SKILL.md`) y MCP; nada propietario.

## Qué aporta frente a lo existente
Los gestores actuales (HarnessKit, SkillDock, MCP Dock, Docker MCP Toolkit…) son *instaladores para developers*. Collie añade:
- **Metodología y conocimiento** como piezas de primera clase (no solo skills y MCP).
- **Grafo de conocimiento** con wikilinks: las piezas se relacionan.
- **Revisión de seguridad** antes de instalar (skills maliciosas, MCP sin fijar).
- **Asistente integrado**: la web habla con la sesión de Claude Code de la terminal (canal MCP).
- **El hub como MCP**: cualquier IA consulta la bóveda en vivo sin copiar nada.

Siguiente: [[01-Requisitos]] · [[05-Roadmap]]
