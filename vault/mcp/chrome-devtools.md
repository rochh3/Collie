---
titulo: chrome-devtools
descripcion: Conector importado de Claude Code.
tipo: mcp
transporte: stdio
estado: activo
origen: Claude Code
tags: [importado]
command: npx
args:
  - "-y"
  - chrome-devtools-mcp@latest
  - "--headless"
  - "--isolated"
  - "--acceptInsecureCerts"
  - "--executablePath"
  - /home/rochh/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome
  - "--chromeArg=--proxy-server=http://127.0.0.1:8899"
  - "--chromeArg=--ignore-certificate-errors"
---

# chrome-devtools

Importado de Claude Code.
