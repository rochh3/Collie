---
titulo: Retest · verificación de remediación
descripcion: Replicar las vulnerabilidades de una auditoría previa para comprobar si han sido corregidas, siguiendo el PoC del informe original.
tipo: metodologia
tags: [seguridad, retest]
icono: shield
---

# Retest · verificación de remediación

Modo **retest**: el objetivo NO es un pentest nuevo, es **replicar los hallazgos de una
auditoría anterior** para comprobar si siguen explotables. No se buscan vulnerabilidades
nuevas ni se amplía la superficie: solo lo que figura en el informe original.

## 0. Espera el documento

No empieces a probar nada hasta tener el **informe de la auditoría previa**. De él se saca
todo: la lista de hallazgos, los pasos de reproducción (la metodología viene explicada ahí) y
el alcance. El documento manda; si describe cómo se explotó algo, se siguen **esos** pasos.

## 1. Por cada hallazgo (de mayor a menor severidad)

1. **Reproduce** siguiendo el PoC del informe lo más fielmente posible.
2. Si los pasos no bastan (entorno cambiado, WAF nuevo, detalle omitido), apóyate en
   [[flujo-bug-bounty]] y en tu base de conocimiento para completar técnica/payloads — sin salir de la
   vulnerabilidad original.
3. **Clasifica**:
   - **Remediado** — ya no explotable; explica qué lo bloquea.
   - **No remediado** — sigue explotable; aporta evidencia.
   - **Parcialmente remediado** — mitigado pero con bypass/residual; detállalo.
   - **No verificable** — no se puede comprobar (entorno caído, sin credenciales…); di por qué.

## 2. Rigor (el falso negativo es el error caro)

Antes de marcar algo como **Remediado**, agota el catálogo de bypass conocidos de esa clase
(carga su skill `hunt-*`). Decir "arreglado" sobre algo que sigue vivo es el peor fallo de un
retest. Marcador único, confirmación OOB si es ciega, n≥10 si es timing. `sleep` entre
peticiones. Pasa la validación (7 preguntas) antes de dar un resultado por bueno.

## 3. Higiene y límites

No salgas del alcance del informe. Limpia secretos y datos de terceros de cualquier evidencia
antes de guardarla. Pide autorización solo por motivos reales (PII de terceros, evasión de WAF
explícita, KYC), nunca por quedarte sin ideas.

## 4. Entregable

Tabla de retest, una fila por hallazgo original:
`ID | Hallazgo | Severidad orig. | Estado | Evidencia/nota`. Informe formal con `report-writing`.

## Organización del trabajo

Una carpeta por cliente dentro del perfil (`<cliente>/entrada/` para el informe original,
`<cliente>/resultado/` para la tabla y evidencias). El registro persistente confidencial va en
tu base de conocimiento privada (p. ej. tu vault de Obsidian), no en la bóveda de Collie.
