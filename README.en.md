<div align="center">

<img src="ui/logo.png" width="96" alt="Collie">

# Collie

[Español](README.md) · **English**

**Herd your AIs: what they know, how they work and which tools they use, all in one place.**

Keep your methods, knowledge, skills and MCP connectors in a Markdown vault (which opens in Obsidian) and set up,
in one click, a profile for **Claude Code, Codex, Gemini CLI, Cursor or Claude Desktop**.

![Node.js](https://img.shields.io/badge/Node.js_22+-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![MCP](https://img.shields.io/badge/MCP-Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Obsidian](https://img.shields.io/badge/Obsidian-7C3AED?style=for-the-badge&logo=obsidian&logoColor=white)

![Tests](https://img.shields.io/badge/tests-51_passing-2ea44f?style=flat-square)
![Dependencies](https://img.shields.io/badge/dependencies-0-2ea44f?style=flat-square)
![Languages](https://img.shields.io/badge/interface-español_|_english-2ea44f?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

<img src="docs/screenshots/en/perfiles.png" alt="Collie home screen in English, with three example profiles" width="900">

</div>

---

## ✨ What it is

Every AI stores what it knows in a different place and format (`~/.claude/skills`, `~/.codex/config.toml`,
`~/.gemini/settings.json`…). And when you use the same AI for very different things, everything gets mixed up:
pentesting skills show up while you are writing a cloud report.

Collie gives you **a single source of truth** and **profiles that do not mix**:

- 📚 **A Markdown vault** with five types of item: skills, MCP connectors, methods, knowledge notes and profiles. It opens in Obsidian and items link to each other with `[[wikilinks]]`.
- 🧩 **Isolated profiles.** Each profile lives in its own folder with only what it needs. You open the AI inside it and it sees nothing else.
- 🗂️ **You choose what goes in each profile** with a selector by type and category, with search and tag filters, even if you have hundreds of skills.
- 🛡️ **Optional security review.** A skill or an MCP server is code your AI runs: if you turn it on in Settings, Collie looks for hidden instructions, remote execution, credential theft and unpinned dependencies before installing.
- 🔌 **Claude Code plugins per profile.** Turn on only the profile's plugins in each folder and turn off the global ones that do not belong there.
- 🤖 **Connected to Claude Code.** Claude queries the vault as an MCP server and can propose new items or improve an existing one (“Improve with Claude”). They arrive as drafts for you to approve.
- 🌍 **In Spanish and English.** A button in the top bar switches the whole interface, tutorial included. Your notes stay as you wrote them.
- 🪶 **No dependencies.** Just Node.js: no `npm install` and no supply chain to watch.

## 📸 A quick look

> The example vault is written in Spanish, so its profiles and skills appear in Spanish in the screenshots.

<table>
  <tr>
    <td width="50%">
      <h3>🧩 One profile per task</h3>
      Each profile has its own colour and background drawing. You choose what your AI will know and which AI you
      will use. Before touching anything it shows you which files it will create, and you can always undo it.
    </td>
    <td width="50%"><img src="docs/screenshots/en/perfil.png" alt="Page of the Oficina (office) profile"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/piezas.png" alt="Item selector of a profile"></td>
    <td>
      <h3>🗂️ What your AI will know</h3>
      A tabbed selector (skills, tools, methods, notes and sources) with search, tag filters and “Selected only”.
      With many skills, they are grouped by category and each group can be selected at once. The coloured dots show
      which other profiles already have each item.
    </td>
  </tr>
  <tr>
    <td>
      <h3>📚 A sorted library</h3>
      Skills are grouped automatically by area (Security, Office, Programming, Cloud…) and, within each area, by
      subgroup. The coloured dots show which profiles use each item.
    </td>
    <td><img src="docs/screenshots/en/biblioteca.png" alt="Skills library"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/skill.png" alt="Page of a skill"></td>
    <td>
      <h3>📝 Readable pages</h3>
      Each item reads like a document, with its category, tags and links. Edit it from the web or from Obsidian, or
      ask Claude to improve it.
    </td>
  </tr>
</table>

<div align="center">
  <h3>🧭 Tutorial</h3>
  <p>Short guides that walk through the app step by step, highlighting each part: a general tour, the office profile from the inside and how to create a profile. Open it with the <code>?</code> key.</p>
  <img src="docs/screenshots/en/tutorial.png" alt="List of tutorial guides" width="700">
</div>

---

## 🚀 Getting started

### Requirements

| | |
|---|---|
| **Node.js** | 22 or later. Nothing else to install |
| **Claude Code** | Only to connect it over MCP. Everything else works without it |

### 1. Start it

```bash
git clone https://github.com/rochh3/Collie.git
cd Collie
npm start        # → http://127.0.0.1:4545
```

The interface starts in Spanish if your browser is set to Spanish (or Catalan, Galician or Basque) and in English
otherwise. The **ES / EN** button at the top changes it.

By default Collie runs in **test mode**: it writes to `.collie/pruebas-home` and not to your AIs' real configuration.
Switch it in **Settings** when you are ready.

### 2. Connect Claude Code (optional)

```bash
claude mcp add collie -s user -- node /path/to/collie/src/mcp.mjs
claude --dangerously-load-development-channels server:collie
```

With the first line, Claude can search and read the vault and propose drafts. The second opens the channel so the web
can send it requests (“Improve with Claude”). The steps are also in **Settings**. Any other MCP client can connect the
same way: the JSON is in **Settings → Connect other models**.

### 3. Day-to-day use

1. **Import** brings in the skills and MCP servers your AIs already use (read-only, nothing is deleted).
2. **Create profile** groups what you need for one context, such as the office or a specific project.
3. **▶ Open** sets up the profile in its folder and opens the AI right inside it: Claude Code in Windows Terminal (WSL), VS Code, Cursor, Codex or Gemini CLI.

### Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the web and the API on `127.0.0.1:4545` |
| `npm run dev` | Same, restarting when the code changes |
| `npm run mcp` | Starts the MCP server (stdio) |
| `npm test` | Runs the 51 tests (`node --test`) |

---

## 🏗️ How it works

```
┌──────────────┐  HTTP + token  ┌──────────────────┐   writes     ┌──────────────────────────┐
│ Web (ui/)    │ ─────────────▶ │  src/server.mjs  │ ───────────▶ │ Each AI's profiles       │
│ ES modules   │                │  API + scanner   │              │ Claude · Codex · Gemini… │
└──────────────┘                └──────────────────┘              └──────────────────────────┘
                                   │          │ channel
                          ┌────────┘          ▼
                          ▼            ┌──────────────┐   MCP (stdio)   ┌──────────────┐
                    ┌───────────┐      │ src/mcp.mjs  │ ◀─────────────▶ │ Claude Code  │
                    │  vault/   │ ◀─── │ MCP server   │                 │ (your        │
                    │ Markdown  │      └──────────────┘                 │  session)    │
                    └───────────┘                                       └──────────────┘
```

- **The vault is the truth.** The AIs get generated copies; nothing is written without showing the diff first, and it can be undone.
- **One adapter per AI** (`src/core/adapters.mjs`): each knows where and in which format its tool expects a skill, an MCP server or instructions.
- **The hub is also an MCP server.** Claude Code, Codex or Gemini query the vault live with `collie_buscar`, `collie_leer` and `collie_listar_packs`, and propose items with `collie_guardar_borrador`.
- **Bilingual interface** (`ui/idioma.js`): the Spanish text in the code is the key and `ui/en.js` holds its translation. A test fails if any text is left untranslated.
- **Documented decisions** in `docs/ADR/` (in Spanish): Markdown vault, zero dependencies, MCP channel and per-folder profiles.

| Folder | Contents |
|---|---|
| `src/core/` | Frontmatter, vault, scanner, adapters, sync, channel, plugins and launcher |
| `src/` | `server.mjs` (web + API) and `mcp.mjs` (MCP server + channel) |
| `ui/` | Interface with no build step (ES modules), local fonts, tutorial and English texts (`en.js`) |
| `vault/` | Example vault: skills, connectors, methods, notes and profiles |
| `docs/` | Vision, requirements, architecture, security, testing, roadmap and ADRs (Obsidian format, in Spanish) |
| `test/` | `node --test` |

## 🔐 Security

Collie writes configuration that **runs code**, so it is designed as an attractive target. The full threat model is in
[`docs/03-Seguridad.md`](docs/03-Seguridad.md) (in Spanish). The essentials:

- **Protected local API:** random token on every start (compared in constant time), `Host` and `Origin` checks against CSRF and DNS rebinding, and a CSP with no inline scripts.
- **No path traversal:** `[a-z0-9-]` slugs and path containment both in the vault and in the destinations.
- **Secrets stay out of the vault:** credentials go to a file with `0600` permissions and the API never returns them.
- **The AI proposes, you decide:** Claude only creates drafts; the web only sends commands from a closed list, and free text is confirmed first.
- **No shell with user data** when opening terminals: the launcher uses a temporary script with quoted values.

> The scanner uses heuristics: it is a first barrier, not an audit. Enough obfuscation can evade it.

## 📄 License

[MIT](LICENSE) © 2026 Alberto Rocha Sánchez.
