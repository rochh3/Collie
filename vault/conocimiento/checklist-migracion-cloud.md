---
titulo: Checklist de migración cloud
descripcion: Lista de comprobación para preparar, ejecutar y cerrar una migración a cloud.
tipo: conocimiento
tags: [trabajo, cloud]
icono: check
---

# Checklist de migración cloud

## Antes
- [ ] Inventario de aplicaciones y dependencias (incluidas las implícitas: DNS, certificados, cron, colas)
- [ ] Clasificación de datos y requisitos de residencia
- [ ] Línea base de rendimiento y costes actual
- [ ] Landing zone: cuentas/suscripciones, red, identidad, logging centralizado
- [ ] Estrategia por carga (7 R) acordada

## Durante
- [ ] Migración de datos probada con volumen real y medida de ventana
- [ ] Pruebas funcionales y de carga en destino
- [ ] Plan de corte con responsables y horario
- [ ] Vuelta atrás ensayada

## Después
- [ ] Monitorización y alertas equivalentes o mejores
- [ ] Revisión de costes a 30 días (rightsizing, reservas)
- [ ] Desmantelar origen y actualizar documentación/ADR
