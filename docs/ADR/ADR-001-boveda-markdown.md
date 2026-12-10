---
tipo: adr
estado: aceptada
fecha: 2026-12-01
---
# ADR-001 · La bóveda es Markdown plano compatible con Obsidian

**Contexto.** Hay que guardar piezas heterogéneas, editables por personas y por IAs, versionables y portables.

**Decisión.** Un fichero Markdown por pieza con frontmatter YAML y `[[wikilinks]]`; skills con el layout estándar `skills/<slug>/SKILL.md`. Sin base de datos: el índice se reconstruye al leer.

**Consecuencias.** + Obsidian, git y cualquier editor funcionan sin más. + Las skills ya están en formato estándar. − La búsqueda es lineal (suficiente hasta miles de notas). − El YAML se limita a un subconjunto.
