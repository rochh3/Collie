<div align="center">

<img src="ui/logo.png" width="96" alt="Collie">

# Collie

**Pastorea tus IAs: lo que saben, cómo trabajan y qué herramientas usan, en un solo sitio.**

Guarda tus metodologías, tu conocimiento, tus skills y tus conectores MCP en una bóveda Markdown (que se abre
en Obsidian), revísalos en busca de riesgos y prepara con un clic un perfil para **Claude Code, Codex,
Gemini CLI, Cursor o Claude Desktop**.

![Node.js](https://img.shields.io/badge/Node.js_22+-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![MCP](https://img.shields.io/badge/MCP-Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Obsidian](https://img.shields.io/badge/Obsidian-7C3AED?style=for-the-badge&logo=obsidian&logoColor=white)

![Tests](https://img.shields.io/badge/tests-45_pasan-2ea44f?style=flat-square)
![Dependencias](https://img.shields.io/badge/dependencias-0-2ea44f?style=flat-square)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue?style=flat-square)

<img src="docs/screenshots/perfiles.png" alt="Pantalla principal de Collie con los perfiles Oficina, Seguridad ofensiva y Trabajo" width="900">

</div>

---

## ✨ Qué es

Cada IA guarda lo que sabe en un sitio y con un formato distinto (`~/.claude/skills`, `~/.codex/config.toml`,
`~/.gemini/settings.json`…). Y cuando usas la misma IA para cosas muy diferentes, todo se mezcla: las skills de
pentesting aparecen mientras redactas un informe de cloud.

Hice Collie para tener **una sola fuente de verdad** y **perfiles que no se mezclan**:

- 📚 **Una bóveda Markdown** con cinco tipos de pieza: skills, conectores MCP, metodologías, notas de conocimiento y perfiles. Se abre en Obsidian y las piezas se enlazan con `[[wikilinks]]`.
- 🧩 **Perfiles aislados.** Cada perfil vive en su carpeta con solo lo que necesita. Abres la IA dentro y no ve nada más.
- 🛡️ **Revisión de seguridad antes de instalar.** Una skill o un MCP es código que tu IA ejecuta: Collie busca instrucciones ocultas, ejecución remota, robo de credenciales y dependencias sin fijar.
- 🔌 **Plugins de Claude Code por perfil.** Activa en cada carpeta solo los plugins del perfil y apaga los globales que no tocan.
- 🤖 **Habla con tu sesión de Claude Code.** Pides una skill desde la web y Claude la redacta en la terminal. Llega como borrador para que la apruebes.
- 🪶 **Sin dependencias.** Solo Node.js: nada de `npm install` ni cadena de suministro que vigilar.

## 📸 Un vistazo

<table>
  <tr>
    <td width="50%">
      <h3>🧩 Un perfil para cada tarea</h3>
      Eliges qué sabrá tu IA (skills, herramientas, métodos y notas) y con qué IA lo usarás. Antes de tocar
      nada te enseña qué ficheros va a crear, y siempre se puede deshacer.
    </td>
    <td width="50%"><img src="docs/screenshots/perfil.png" alt="Ficha del perfil Seguridad ofensiva"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/seguridad.png" alt="Revisión de seguridad de las piezas"></td>
    <td>
      <h3>🛡️ Revisión de seguridad</h3>
      Cada pieza se clasifica como segura o de riesgo bajo, medio o alto, explicando el motivo: Unicode
      oculto, <code>curl | sh</code>, lectura de credenciales, inyección de prompt, paquetes con
      <code>@latest</code>, MCP remotos sin TLS…
    </td>
  </tr>
  <tr>
    <td>
      <h3>📚 Biblioteca clasificada</h3>
      Las skills se agrupan solas por área (Seguridad, Ofimática, Programación, Cloud…) y, dentro de
      Seguridad, por fase: metodología, reconocimiento, vulnerabilidades web, informes…
    </td>
    <td><img src="docs/screenshots/biblioteca.png" alt="Biblioteca de skills"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/mapa.png" alt="Mapa de la bóveda en forma de grafo"></td>
    <td>
      <h3>🕸️ Mapa de la bóveda</h3>
      Un grafo con todas las piezas y sus enlaces, como el de Obsidian: se ve de un vistazo qué metodología
      usa qué skill y en qué perfiles está.
    </td>
  </tr>
  <tr>
    <td>
      <h3>🤖 Asistente Claude</h3>
      La web envía peticiones a tu sesión de Claude Code a través de un canal MCP. Claude lee la bóveda,
      redacta la pieza y la guarda como borrador: nunca escribe directamente en algo activo.
    </td>
    <td><img src="docs/screenshots/asistente.png" alt="Asistente conectado a Claude Code"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/skill.png" alt="Ficha de una skill"></td>
    <td>
      <h3>📝 Fichas legibles</h3>
      Cada pieza se ve como un documento, con su categoría, su nivel de riesgo y sus etiquetas. Se edita
      desde la web o desde Obsidian, y se puede pedir a Claude que la mejore.
    </td>
  </tr>
</table>

<div align="center">
  <h3>🐶 Tutorial interactivo</h3>
  <p>Un centro de misiones con recorridos guiados que señalan cada parte de la interfaz, con XP y logros. Se abre con la tecla <code>?</code>.</p>
  <img src="docs/screenshots/tutorial.png" alt="Centro de misiones del tutorial" width="700">
</div>

---

## 🚀 Empezar

### Requisitos

| | |
|---|---|
| **Node.js** | 22 o superior. No hay que instalar nada más |
| **Claude Code** | Solo para el asistente. Todo lo demás funciona sin él |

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
claude mcp add collie -s user -- node /ruta/a/Collie/src/mcp.mjs
claude --dangerously-load-development-channels server:collie
```

Con la primera línea, Claude puede buscar y leer la bóveda y proponer borradores. La segunda abre el canal para
que la web pueda enviarle peticiones. Cualquier otro cliente MCP puede conectarse igual: el JSON está en
**Ajustes → Conectar otros modelos**.

### 3. Usarlo en el día a día

1. **Importar** trae las skills y los MCP que ya usan tus IAs (solo lectura, no borra nada).
2. **Crear perfil** agrupa lo que necesitas para un contexto, por ejemplo *Pentesting* o *Trabajo*.
3. **▶ Abrir** prepara el perfil en su carpeta y abre la IA ya dentro: Claude Code en Windows Terminal (WSL), VS Code, Cursor, Codex o Gemini CLI.

### Comandos

| Comando | Qué hace |
|---|---|
| `npm start` | Arranca la web y la API en `127.0.0.1:4545` |
| `npm run dev` | Igual, reiniciando al cambiar el código |
| `npm run mcp` | Arranca el servidor MCP (stdio) |
| `npm test` | Ejecuta los 45 tests (`node --test`) |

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
- **Decisiones documentadas** en `docs/ADR/`: bóveda Markdown, cero dependencias, canal MCP y perfiles por carpeta.

| Carpeta | Contenido |
|---|---|
| `src/core/` | Frontmatter, bóveda, escáner, adaptadores, sincronización, canal, plugins y lanzador |
| `src/` | `server.mjs` (web + API) y `mcp.mjs` (servidor MCP + canal) |
| `ui/` | Interfaz sin build (ES modules), grafo y tutorial |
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
