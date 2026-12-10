---
titulo: Flujo de bug bounty
descripcion: Fases de trabajo en un programa de bug bounty, de scope a informe, con puertas de validación.
tipo: metodologia
tags: [seguridad, bug-bounty]
icono: target
---

# Flujo de bug bounty

1. **Scope**: lee el programa entero; apunta qué está fuera de alcance.
2. **Recon**: superficie, tecnologías, roles. Nada de ataques todavía.
3. **Hunting**: hipótesis → prueba mínima → evidencia. Prioriza la [[revision-seguridad-web]].
4. **Validación**: ¿impacto real?, ¿reproducible?, ¿dentro de scope? Si no, se descarta.
5. **Informe**: impacto primero, pasos reproducibles, sin «podría potencialmente».

Las evidencias se limpian de secretos y datos de terceros antes de guardarlas.
