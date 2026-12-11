---
titulo: Chrome DevTools
descripcion: Deja que la IA abra un Chrome aislado y lo depure como en las herramientas de desarrollo (consola, red, rendimiento, capturas).
tipo: mcp
transporte: stdio
estado: activo
tags: [navegador, desarrollo]
command: npx
args:
  - "-y"
  - chrome-devtools-mcp@latest
  - "--headless"
  - "--isolated"
---

# Chrome DevTools

Conector oficial de Chrome DevTools para MCP. Con `--isolated` usa un perfil de navegador temporal, sin tus
sesiones ni cookies, y con `--headless` no abre ventana.

Fija la versión (`chrome-devtools-mcp@x.y.z`) cuando lo uses a diario: `@latest` puede cambiar sin avisar.
