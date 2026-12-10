---
name: preparar-actas
description: Redacta actas de reunión con decisiones, responsables y fechas, a partir de notas o transcripciones. Úsala cuando el usuario pida un acta, resumen de reunión o lista de acuerdos.
titulo: Preparar actas
tipo: skill
estado: borrador
autor: claude
creado: 2026-12-01
tags: [oficina, reuniones, actas]
---

# Preparar actas

Redacta el acta de una reunión a partir de notas, apuntes o una transcripción. Sigue el método de [[metodologia-trabajo-con-ia]] y aplica [[revision-en-dos-pasos]] antes de entregarla.

## Pasos

1. **Contexto**: pregunta (si no lo dan) fecha, lugar, asistentes, convocante y orden del día.
2. **Extraer**: separa lo que se decidió, quién se encarga de cada cosa y para cuándo. No inventes nada que no esté en las notas.
3. **Marcar huecos**: si falta un responsable o una fecha, escribe `[PENDIENTE]` en lugar de suponerlo.
4. **Redactar** con esta estructura:
   - Datos de la reunión (fecha, hora, lugar, asistentes, convocante)
   - Orden del día
   - Decisiones adoptadas (una por línea, con el texto exacto del acuerdo)
   - Responsables y fechas (tabla: acción | responsable | fecha límite | estado)
   - Temas pendientes o sin resolver
   - Próxima reunión
5. **Revisar**: relee como una persona exigente que no estuvo en la reunión y comprueba que cada decisión tiene responsable y fecha, o está marcada como `[PENDIENTE]`.
6. **Entregar** el acta corregida y, aparte, qué cambiaste (máx. 3 puntos).

## Reglas
- Nunca atribuyas una decisión a alguien que no la tomó o no consta en las notas.
- Si el acta contiene datos confidenciales, revisa antes [[politica-datos-empresa]].

Enlaza a: metodologia/metodologia-trabajo-con-ia, metodologia/revision-en-dos-pasos, conocimiento/politica-datos-empresa
