---
version: 1
slug: "app-dashboard-page-tsx"
primary_target: "app/dashboard/page.tsx"
related_targets: ["app/login/page.tsx", "app/dashboard/slots/page.tsx"]
---

# Gestión (/login, /dashboard, /dashboard/slots)

Modo: Operate. Público: el personal, de pie, con el teléfono o la tableta en el salón, o en la computadora de la entrada; luz de sala, muchas consultas cortas. Tarea: ver quién llega, marcar llegadas, anotar reservas por teléfono y ajustar cupos.
Datos: solo la API de SPEC.md, sección 7. No se cambia la API ni la base de datos.
Límites de la API hoy: no rechaza por falta de lugares, no envía correos y no informa `emailStatus`. La interfaz comprueba los lugares antes de enviar y no promete ningún correo.

## Direction contract

- **THESIS:** El servicio es la carta del día: dos columnas, almuerzo y cena, con cada horario en su orden. Rechaza el panel de cifras grandes, tarjetas iguales y barra lateral.
- **OWN-WORLD:** Blanco, tinta y un solo azul para la acción, lo elegido y la ocupación. Bricolage Grotesque: estrecha y pesada solo en el día, los horarios y "Chez Lina". Tarjetas blancas con línea fina; en el acceso, una región azul entera.
- **STORY:** Entiende qué día ve y cuántas personas hay por horario, marca quién llegó con un toque y confía en que lo que ve está al día.
- **FIRST VIEWPORT:** Encabezado blanco con "Chez Lina", Servicio y Cupos. Debajo, el día en grande a la izquierda y el cambio de fecha a la derecha; luego almuerzo y cena. "Agregar reserva" es azul: arriba a la derecha en la computadora y fijo abajo en el teléfono.
- **FORM:** seed: none (pinned). "Lista por horario con nombre, personas, teléfono, origen y estado"; "Tabla de martes a sábado por horario, con el cupo editable"; "SlotCard para el panel: la hora, el indicador, las reservas y sus botones"; "el mismo estilo que el sitio, más sobrio".
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
