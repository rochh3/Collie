---
titulo: Seguridad de conectores y skills
descripcion: Riesgos de instalar skills y conectores MCP de terceros y cómo los revisa Collie.
tipo: conocimiento
tags: [seguridad]
icono: shield
---

# Seguridad de conectores y skills

Instalar una skill o un MCP es como instalar software: **puede ejecutar acciones en tu nombre**.

## Qué revisa Collie automáticamente
- Instrucciones ocultas con caracteres invisibles (*ASCII smuggling*).
- Descargas de scripts que se ejecutan directamente en la shell.
- Lectura de credenciales (claves SSH, ficheros de entorno, credenciales de nube).
- Frases de inyección de prompt y de ocultar acciones al usuario.
- Conectores sin versión fijada (`@latest`) o sin HTTPS.
- Secretos escritos en la bóveda en vez de en Credenciales.

Riesgo **alto** bloquea la instalación del pack. Para una segunda opinión, pide a Claude una revisión desde la ficha (usa el [[collie]] como canal).
