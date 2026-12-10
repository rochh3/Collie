---
name: revision-seguridad-web
description: Guía una revisión de seguridad de una aplicación web propia o con autorización (bug bounty / pentest) priorizando IDOR, control de acceso y lógica de negocio. Úsala cuando el usuario quiera auditar una web con permiso.
titulo: Revisión de seguridad web
tags: [seguridad, bug-bounty]
icono: shield
aliases: [pentest web, auditoría web]
---

# Revisión de seguridad web

> [!warning] Solo con autorización
> Confirma el alcance (scope) por escrito antes de lanzar nada. Sigue el [[flujo-bug-bounty]].

## Orden de ataque (más rentable primero)
1. Mapa de la superficie: endpoints, roles, objetos con ID.
2. **Control de acceso**: cambia IDs entre dos cuentas propias (IDOR/BOLA).
3. Lógica de negocio: precios, cantidades negativas, condiciones de carrera.
4. Inyecciones donde la entrada llega a un intérprete.
5. Configuración: CORS, cabeceras, ficheros expuestos.

Checklist detallada en `references/checklist.md`. Antes de reportar, valida con la [[guia-seguridad-mcp]] si usaste herramientas automáticas.
