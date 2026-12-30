# Product

<!-- impeccable:product-schema 1 -->

`SPEC.md` es la referencia detallada: reglas, datos, API y criterios de aceptación. Este archivo resume lo que el diseño debe respetar. Si se contradicen, vale `SPEC.md`.

## Platform

web

## Users

- **Principal:** gente del barrio que reserva una mesa desde el teléfono.
- **Secundario:** el personal del restaurante, que sigue el servicio del día, anota reservas por teléfono y ajusta los cupos en computadora, tableta o teléfono.

## Product Purpose

MesaEnPunto es el sitio de Chez Lina, un bistró francés en París. Permite ver el menú, los horarios, la dirección y el teléfono, y reservar en línea con confirmación inmediata. Al personal le da una vista en vivo del servicio.

Funciona bien si un cliente reserva sin ayuda desde el teléfono, si puede cancelar sin llamar y si ningún horario supera su cupo.

## Positioning

Un bistró francés en París. No hay un diferenciador confirmado más allá de lo que dice `SPEC.md`: no inventar una historia, una trayectoria ni una especialidad.

## Operating Context

- **Reservar:** personas y fecha, horario, datos de contacto, resumen y correo de confirmación.
- **Cancelar:** desde el enlace del correo, sin cuenta. Abrir el enlace no cancela nada.
- **Servicio:** el personal ve las reservas por horario, marca "Llegó" o "No llegó", cancela y agrega reservas por teléfono. Los cambios aparecen en 5 segundos o menos.
- **Atención:** martes a sábado. Almuerzo a las 12:00, 12:30, 13:00 y 13:30; cena a las 19:30, 20:00, 20:30 y 21:00.

## Capabilities and Constraints

- Interfaz y correos solo en español.
- En línea, de 1 a 8 personas, desde hoy hasta hoy + 60 días. Los grupos más grandes llaman por teléfono.
- Cupo inicial de 10 lugares por horario, ajustable por día de la semana y hora. Sin excepciones ni sobreventa.
- Sin cuentas de cliente, pagos, depósitos, pedidos en línea, plano del salón, modificación de reservas ni recordatorios.
- El menú vive en el código y no se edita desde la gestión.
- Una sola zona horaria: Europe/Paris.
- La página de inicio debe funcionar desde 360 px de ancho, con el botón **Reservar** visible sin desplazarse.
- **Vocabulario de la interfaz:** Reservar, Cancelar reserva, Llegó, No llegó, Correo no enviado.

## Brand Commitments

- El restaurante se llama **Chez Lina**; el sitio, **MesaEnPunto**.
- No hay logo ni identidad visual previa que conservar.
- **Sin decidir:** el tono de voz.

## Evidence on Hand

- **Menú:** inventado, en la sección 9 de `SPEC.md`. Se puede mostrar como menú del sitio, pero no presentarlo como evidencia de nada.
- **Dirección y teléfono:** ficticios, en la sección 2 de `SPEC.md`.
- **Fotos:** ocho de Pexels, en `public/photos/`, con autor y licencia en `public/photos/sources.md`. No presentarlas como fotos reales del local, de sus platos o de su equipo.
- **No existen:** reseñas, prensa, premios, cifras, historia del lugar ni biografía de Lina. No inventarlos.

## Product Principles

1. **El teléfono primero.** Quien reserva lo hace desde ahí.
2. **Reservar es la acción central.** Siempre a mano, sin cuenta ni pasos de más.
3. **Decir la verdad sobre los lugares.** La disponibilidad se muestra como es, y un horario lleno se explica sin perder los datos del cliente.
4. **Nada inventado que parezca real.** Lo que no está confirmado se omite.
5. **En la gestión, la claridad manda.** El personal la consulta en pleno servicio.

## Accessibility & Inclusion

- Contraste WCAG AA.
- Uso completo con teclado.
- Etiquetas en todos los campos.
