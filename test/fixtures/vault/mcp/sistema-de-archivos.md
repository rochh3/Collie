---
titulo: Sistema de archivos (Documentos)
descripcion: Permite a la IA leer y escribir ficheros dentro de la carpeta Documentos, y solo ahí.
tipo: mcp
transporte: stdio
command: npx
args: ["-y", "@modelcontextprotocol/server-filesystem", "{{HOME}}/Documentos"]
permisos: [lectura, escritura]
tags: [oficina, ficheros]
icono: folder
---

# Sistema de archivos

Conector oficial de referencia. Limítalo **siempre** a una carpeta concreta: nunca a `/` ni a toda la carpeta personal.

> [!tip] Para el usuario
> Es como darle a la IA una llave solo de un cajón. Ver [[glosario-ia]].
