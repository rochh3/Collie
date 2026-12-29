<div align="center">

<img src="ui/logo.png" width="96" alt="Collie">

# Collie

**Español** · [English](README.en.md)

**Pastorea tus IAs: lo que saben, cómo trabajan y qué herramientas usan, en un solo sitio.**

Guarda tus metodologías, tu conocimiento, tus skills y tus conectores MCP en una bóveda Markdown (que se abre
en Obsidian) y prepara con un clic un perfil para **Claude Code, Codex, Gemini CLI, Cursor o Claude Desktop**.

![Node.js](https://img.shields.io/badge/Node.js_22+-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![MCP](https://img.shields.io/badge/MCP-Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Obsidian](https://img.shields.io/badge/Obsidian-7C3AED?style=for-the-badge&logo=obsidian&logoColor=white)

![Tests](https://img.shields.io/badge/tests-51_pasan-2ea44f?style=flat-square)
![Dependencias](https://img.shields.io/badge/dependencias-0-2ea44f?style=flat-square)
![Idiomas](https://img.shields.io/badge/interfaz-español_|_english-2ea44f?style=flat-square)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue?style=flat-square)

<img src="docs/screenshots/perfiles.png" alt="Pantalla principal de Collie con los perfiles Oficina, Seguridad ofensiva y Trabajo" width="900">

</div>

---

## ✨ Qué es

Cada IA guarda lo que sabe en un sitio y con un formato distinto (`~/.claude/skills`, `~/.codex/config.toml`,
`~/.gemini/settings.json`…). Y cuando usas la misma IA para cosas muy diferentes, todo se mezcla: las skills de
pentesting aparecen mientras redactas un informe de cloud.

Collie sirve para tener **una sola fuente de verdad** y **perfiles que no se mezclan**:

- 📚 **Una bóveda Markdown** con cinco tipos de pieza: skills, conectores MCP, metodologías, notas de conocimiento y perfiles. Se abre en Obsidian y las piezas se enlazan con `[[wikilinks]]`.
- 🧩 **Perfiles aislados.** Cada perfil vive en su carpeta con solo lo que necesita. Abres la IA dentro y no ve nada más.
- 🗂️ **Eliges qué lleva cada perfil** con un selector por tipos y categorías, con buscador y filtro por etiquetas, aunque tengas cientos de skills.
- 🛡️ **Revisión de seguridad opcional.** Una skill o un MCP es código que tu IA ejecuta: si la activas en Ajustes, Collie busca instrucciones ocultas, ejecución remota, robo de credenciales y dependencias sin fijar antes de instalar.
- 🔌 **Plugins de Claude Code por perfil.** Activa en cada carpeta solo los plugins del perfil y apaga los globales que no tocan.
- 🤖 **Conectado a Claude Code.** Claude consulta la bóveda como servidor MCP y puede proponer piezas nuevas o mejorar una existente («Mejorar con Claude»). Llegan como borrador para que las apruebes.
- 🌍 **En español y en inglés.** Un botón en la barra superior cambia el idioma de toda la interfaz, tutorial incluido. Tus notas se quedan como las escribiste.
- 🪶 **Sin dependencias.** Solo Node.js: nada de `npm install` ni cadena de suministro que vigilar.

## 📸 Un vistazo

<table>
  <tr>
    <td width="50%">
      <h3>🧩 Un perfil para cada tarea</h3>
      Cada perfil tiene su color y su dibujo de fondo. Eliges qué sabrá tu IA y con qué IA lo usarás. Antes de
      tocar nada te enseña qué ficheros va a crear, y siempre se puede deshacer.
    </td>
    <td width="50%"><img src="docs/screenshots/perfil.png" alt="Página del perfil Oficina"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/piezas.png" alt="Selector de piezas de un perfil"></td>
    <td>
      <h3>🗂️ Qué sabrá tu IA</h3>
      Un selector por pestañas (skills, herramientas, métodos, notas y fuentes) con buscador, filtro por
      etiquetas y «Solo las elegidas». Con muchas skills se agrupan por categoría y cada grupo se elige entero.
      Los puntos de color indican en qué otros perfiles está ya cada pieza.
    </td>
  </tr>
  <tr>
    <td>
      <h3>📚 Biblioteca clasificada</h3>
      Las skills se agrupan solas por área (Seguridad, Ofimática, Programación, Cloud…) y, dentro de cada
      área, por subgrupo. Los puntos de color dicen en qué perfiles se usa cada pieza.
    </td>
    <td><img src="docs/screenshots/biblioteca.png" alt="Biblioteca de skills"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/skill.png" alt="Ficha de una skill"></td>
    <td>
      <h3>📝 Fichas legibles</h3>
      Cada pieza se ve como un documento, con su categoría, sus etiquetas y sus enlaces. Se edita desde la web
      o desde Obsidian, y se puede pedir a Claude que la mejore.
    </td>
  </tr>
</table>

<div align="center">
  <h3>🌍 En tu idioma</h3>
  <p>El botón <b>EN / ES</b> cambia la interfaz al momento y lo recuerda. La bóveda de ejemplo está en español.</p>
  <img src="docs/screenshots/en/perfiles.png" alt="Pantalla principal de Collie en inglés" width="700">
</div>

<div align="center">
  <h3>🧭 Tutorial</h3>
  <p>Guías cortas que recorren la app paso a paso resaltando cada parte: una visita general, el perfil de oficina por dentro y cómo crear un perfil. Se abre con la tecla <code>?</code>.</p>
  <img src="docs/screenshots/tutorial.png" alt="Lista de guías del tutorial" width="700">
</div>

---

## 🚀 Empezar

### Requisitos

| | |
|---|---|
| **Node.js** | 22 o superior. No hay que instalar nada más |
| **Claude Code** | Solo para conectarlo como MCP. Todo lo demás funciona sin él |

### 1. Arrancar

```bash
git clone https://github.com/rochh3/Collie.git
cd Collie
npm start        # → http://127.0.0.1:4545
```

Por defecto Collie trabaja en **modo pruebas**: escribe en `.collie/pruebas-home` y no en la configuración
real de tus IAs. Cuando lo tengas claro, se cambia en **Ajustes**.

### 2. Conectar Claude Code (opcional)

```bash
claude mcp add collie -s user -- node /ruta/a/collie/src/mcp.mjs
claude --dangerously-load-development-channels server:collie
```

Con la primera línea, Claude puede buscar y leer la bóveda y proponer borradores. La segunda abre el canal para
que la web pueda enviarle peticiones («Mejorar con Claude»). Los pasos también están en **Ajustes**. Cualquier otro cliente MCP puede conectarse igual: el JSON está en
**Ajustes → Conectar otros modelos**.

### 3. Usarlo en el día a día

1. **Importar** trae las skills y los MCP que ya usan tus IAs (solo lectura, no borra nada).
2. **Crear perfil** agrupa lo que necesitas para un contexto, por ejemplo *Oficina* o un proyecto concreto.
3. **▶ Abrir** prepara el perfil en su carpeta y abre la IA ya dentro: Claude Code en Windows Terminal (WSL), VS Code, Cursor, Codex o Gemini CLI.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Arranca la web y la API en `127.0.0.1:4545` |
| `npm run dev` | Igual, reiniciando al cambiar el código |
| `npm run mcp` | Arranca el servidor MCP (stdio) |
| `npm test` | Ejecuta los 51 tests (`node --test`) |

---

## 🏗️ Cómo funciona

```
┌──────────────┐  HTTP + token  ┌──────────────────┐   escribe    ┌──────────────────────────┐
│ Web (ui/)    │ ─────────────▶ │  src/server.mjs  │ ───────────▶ │ Perfiles de cada IA      │
│ ES modules   │                │  API + escáner   │              │ Claude · Codex · Gemini… │
└──────────────┘                └──────────────────┘              └──────────────────────────┘
                                   │          │ canal
                          ┌────────┘          ▼
                          ▼            ┌──────────────┐   MCP (stdio)   ┌──────────────┐
                    ┌───────────┐      │ src/mcp.mjs  │ ◀─────────────▶ │ Claude Code  │
                    │  vault/   │ ◀─── │ servidor MCP │                 │ (tu sesión)  │
                    │ Markdown  │      └──────────────┘                 └──────────────┘
                    └───────────┘
```

- **La bóveda es la verdad.** Las IAs reciben copias generadas; nada se escribe sin enseñar antes el diff, y se puede deshacer.
- **Adaptadores por IA** (`src/core/adapters.mjs`): saben dónde y en qué formato entiende cada herramienta una skill, un MCP o unas instrucciones.
- **El hub también es un MCP.** Claude Code, Codex o Gemini consultan la bóveda en vivo con `collie_buscar`, `collie_leer` y `collie_listar_packs`, y proponen piezas con `collie_guardar_borrador`.
- **Interfaz en dos idiomas** (`ui/idioma.js`): el español del código es la clave y `ui/en.js` guarda su traducción. Un test falla si algún texto se queda sin traducir.
- **Decisiones documentadas** en `docs/ADR/`: bóveda Markdown, cero dependencias, canal MCP y perfiles por carpeta.

| Carpeta | Contenido |
|---|---|
| `src/core/` | Frontmatter, bóveda, escáner, adaptadores, sincronización, canal, plugins y lanzador |
| `src/` | `server.mjs` (web + API) y `mcp.mjs` (servidor MCP + canal) |
| `ui/` | Interfaz sin build (ES modules), fuentes tipográficas locales, tutorial y textos en inglés (`en.js`) |
| `vault/` | Bóveda de ejemplo: skills, conectores, metodologías, notas y perfiles |
| `docs/` | Visión, requisitos, arquitectura, seguridad, pruebas, roadmap y ADRs (formato Obsidian) |
| `test/` | `node --test` |

## 🔐 Seguridad

Collie escribe configuración que **ejecuta código**, así que está diseñado como un objetivo atractivo.
El modelo de amenazas completo está en [`docs/03-Seguridad.md`](docs/03-Seguridad.md). Lo principal:

- **API local protegida:** token aleatorio en cada arranque (comparado en tiempo constante), comprobación de `Host` y `Origin` contra CSRF y DNS rebinding, y CSP sin scripts inline.
- **Sin path traversal:** slugs `[a-z0-9-]` y contención de rutas tanto en la bóveda como en los destinos.
- **Secretos fuera de la bóveda:** las credenciales van a un fichero con permisos `0600` y la API nunca las devuelve.
- **La IA propone, tú decides:** Claude solo crea borradores; la web solo envía órdenes de una lista cerrada, y el texto libre se confirma antes.
- **Sin shell con datos del usuario** al abrir terminales: el lanzador usa un guion temporal con los valores entrecomillados.

> El escáner usa heurísticas: es una primera barrera, no una auditoría. Una ofuscación suficiente puede evadirlo.

## 📄 Licencia

[MIT](LICENSE) © 2026 Alberto Rocha Sánchez.
