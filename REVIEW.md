# Revisiones de código

Qué señalar al revisar un cambio de MesaEnPunto, y con qué gravedad. Las reglas del producto están en `SPEC.md`.

## Important

Aquí, Important quiere decir que el cambio puede dejar a un cliente sin mesa, abrir la gestión a quien no debe, exponer datos personales o impedir que se revierta la base. En concreto:

### Un conteo de lugares equivocado

- Los lugares libres son el cupo menos las personas de las reservas no canceladas de ese día y horario. `booked`, `arrived` y `no_show` ocupan lugares; `cancelled` no.
- Se suman personas (`party_size`), no reservas, y una reserva solo cuenta en su propio horario.
- Dos reservas simultáneas nunca superan el cupo: bloquear la fila de `slots` (`FOR UPDATE`), sumar e insertar van en la misma transacción, y la suma va en una consulta posterior al bloqueo.
- El cupo vale también para el personal y las reservas por teléfono, y se valida en el servidor.
- Una fecha que cambia de día también falsea el conteo: columnas `date` leídas como `Date`, conversión a UTC o un “hoy” que no es el de París.

### Una ruta que no verifica la sesión

- Toda ruta de acceso “Personal” en la tabla de la API de `SPEC.md` llama a `getSessionUser` y responde `401` sin sesión, antes de leer o cambiar datos. Cada método se verifica por separado.
- `POST /api/reservations` es pública, pero `source: "phone"` requiere sesión.
- Cada página de `/dashboard` llama a `requirePageUser`. Verificar la sesión solo en un layout no alcanza.
- Una ruta nueva que no está en la tabla y no verifica la sesión también es Important, salvo que el cambio la declare pública en `SPEC.md`.

### Datos de clientes donde no deben estar

Nombres, correos y teléfonos, y también el token para cancelar, que da acceso a la reserva. No deben aparecer en:

- Los registros, incluidos los mensajes de error de SMTP o de PostgreSQL que los contienen. La única excepción es el correo completo que `lib/mailer.ts` escribe cuando falta configurar el SMTP.
- Las respuestas de rutas públicas, salvo los datos de la propia reserva para quien la crea o abre su enlace.
- Las URL, salvo el token en su propio enlace, y los mensajes de error que ve otra persona.
- El repositorio: código, tests, datos de demo y capturas usan datos ficticios y direcciones `@example.com`.

En la base, el token solo se guarda como hash.

### Una migración sin el paso down

- Cada archivo de `migrations/` tiene un bloque `-- up` y un bloque `-- down`, y el `down` deshace todo lo que hace el `up`. Un `down` vacío o incompleto cuenta como si faltara.

Otro bug que rompa una regla de `SPEC.md` en un caso real también es Important. Explica siempre el caso concreto: qué entrada o situación lleva a qué resultado equivocado. Si no puedes describirlo, no es Important.

## Nit

- El estilo, los nombres, los comentarios y la organización del código son Nit como máximo, nunca Important.
- Como máximo, tres Nit por revisión. Si hay más, elige los tres más útiles y omite el resto.

## Qué no señalar

Lo que ya revisa la CI (`.github/workflows/ci.yml`): linter, formato, errores de tipos y tests que fallan.
