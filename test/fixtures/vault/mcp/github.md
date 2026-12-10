---
titulo: GitHub
descripcion: Conector remoto oficial de GitHub para leer repositorios, issues y pull requests.
tipo: mcp
transporte: http
url: https://api.githubcopilot.com/mcp/
variables: [GITHUB_TOKEN]
cabecera_auth: Authorization
permisos: [lectura, escritura]
tags: [desarrollo]
icono: git
---

# GitHub (remoto)

El token **no** se guarda en la bóveda: solo el nombre de la variable (`GITHUB_TOKEN`). El valor va en *Ajustes → Credenciales* y Collie lo inyecta al sincronizar. Ver [[guia-seguridad-mcp]].
