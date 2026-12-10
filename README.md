# ◆ Collie — hub de IA

Gestiona en un solo sitio, de forma visual, **lo que saben tus IAs**: metodologías de trabajo, conocimiento, skills y conectores MCP. Los guarda en una bóveda Markdown (abrible en **Obsidian**), los revisa en busca de riesgos y los instala con un clic en **Claude Code, Codex, Gemini CLI, Cursor y Claude Desktop**.

> MVP — ver `docs/` (formato Obsidian): visión, requisitos, arquitectura, seguridad, pruebas y roadmap.

## Arrancar
```bash
npm start            # → http://127.0.0.1:4545  (Node ≥ 22, sin dependencias)
npm test             # 45 pruebas
```
Por defecto escribe en una **carpeta de pruebas** (`.collie/pruebas-home`), no en tus IAs reales. Se cambia en *Ajustes*.

## Conectar Claude Code (asistente desde la web)
```bash
claude mcp add collie -s user -- node /ruta/a/collie/src/mcp.mjs
claude --dangerously-load-development-channels server:collie
```
Sin la segunda línea, Collie funciona igual como MCP (Claude puede buscar/leer la bóveda y proponer borradores), pero la web no puede enviarle peticiones.

## Uso personal: perfiles que no se mezclan
1. **Fuentes** → conecta tu vault de Obsidian (solo lectura; marca carpetas privadas).
2. **Importar** → trae tus skills y MCP actuales a la bóveda.
3. **Packs y perfiles** → crea un pack por contexto (p. ej. *Pentesting*, *Trabajo*), elige *Perfil aislado* y aplica.
4. Trabaja abriendo la IA en la carpeta del perfil: `cd ~/perfiles-ia/pentesting && claude`.
5. ¿Otro modelo? *Ajustes → Conectar otros modelos* te da el JSON para cualquier cliente MCP.

## Estructura
```
vault/      bóveda (skills/, mcp/, metodologias/, conocimiento/, packs/)
src/core/   frontmatter · vault · scanner · adapters · sync · channel
src/        server.mjs (web + API) · mcp.mjs (servidor MCP + canal)
ui/         interfaz (ES modules, sin build)
docs/       documentación (Obsidian)
test/       node --test
```

## Tutorial interactivo

Botón **Tutorial** arriba a la derecha (o tecla `?`). Centro de misiones con tres recorridos guiados que señalan cada parte de la interfaz: *Tutorial completo* (6 niveles), *Misión: modo pentesting* y *Misión: modo trabajo*. Progreso, XP y logros se guardan en el navegador (`localStorage`); código en `ui/tour.js` y `ui/tour.css`.

## Abrir un perfil en un clic

En **Mis perfiles**, **▶ Abrir** prepara el perfil en la carpeta de trabajo y abre la IA ya dentro: Claude Code en una pestaña de Windows Terminal (WSL), VS Code con la extensión de Claude, Cursor, Codex o Gemini CLI (solo los instalados). El **⚙** elige carpeta (explorador de carpetas, recientes) y programa, y opcionalmente una primera petición; la elección se recuerda. Código: `src/core/lanzador.mjs` (sin shell con datos del usuario: las terminales reciben un guion temporal con valores entrecomillados). Tests: `test/lanzador.test.mjs` (`COLLIE_LANZAR=simular` para no abrir ventanas).

## Plugins de Claude Code por perfil

Biblioteca → **Plugins** muestra el catálogo de tus marketplaces (`~/.claude/plugins`, solo lectura), qué está descargado y qué está activo en global, con una revisión de lo que trae cada uno (skills, comandos, agentes, hooks, conectores). «Añadir a perfil» lo guarda en el pack (`plugins: [nombre@marketplace]`). Al instalar/abrir el perfil, Collie escribe en su `.claude/settings.json`: `enabledPlugins` a `true` para los del pack, a `false` para los activos en global que no son del pack (desactivable con `aislar_plugins: false`) y `extraKnownMarketplaces` para poder reinstalarlos en otra máquina. Los que falten se descargan al abrir (`claude plugin install … -s project`, salvo en modo pruebas). Verificado con Claude real: un `false` en la carpeta apaga un plugin activo en global. Código: `src/core/plugins.mjs`; tests: `test/plugins.test.mjs`.

## Skills clasificadas

La Biblioteca agrupa las skills por **categorías generales** (Seguridad, Ofimática, Programación, Datos y análisis, Cloud y sistemas, Escritura y contenido, Investigación; dentro de Seguridad, subgrupos: Metodología, Reconocimiento, Vulnerabilidades web, Red team e infraestructura, Informes, Móvil, Web3), con filtro por área y vista lista/tarjetas. La clasificación es automática (`src/core/categorias.mjs`, por nombre y descripción, así que las skills nuevas caen solas) y se corrige desde la ficha de cada skill; las correcciones se guardan en `.collie/categorias.json`, sin tocar el SKILL.md.
