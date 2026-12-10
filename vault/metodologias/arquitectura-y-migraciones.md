---
titulo: Arquitectura y migraciones
descripcion: Cómo abordar diseños de arquitectura y migraciones a cloud: inventario, decisiones documentadas, plan por fases y vuelta atrás.
tipo: metodologia
tags: [trabajo, cloud, arquitectura]
icono: compass
aliases: [migración cloud, arquitectura cloud]
---

# Arquitectura y migraciones

1. **Inventario antes que diseño** — qué hay hoy (servicios, dependencias, datos, SLAs, costes). Pregunta lo que falte.
2. **Requisitos no funcionales explícitos** — disponibilidad, RPO/RTO, latencia, cumplimiento, coste objetivo.
3. **Decisiones como ADR** — contexto, opciones, decisión, consecuencias. Nunca una decisión sin alternativa descartada.
4. **Estrategia por carga** (las 7 R): retirar, retener, rehost, replatform, refactor, recompra, reubicar.
5. **Plan por fases** con criterio de salida medible y **plan de vuelta atrás** en cada una.
6. **Seguridad desde el diseño** — identidad (mínimo privilegio), red, cifrado, secretos, registro.
7. Aplica [[revision-en-dos-pasos]] a cada entregable.

Checklist en [[checklist-migracion-cloud]].
