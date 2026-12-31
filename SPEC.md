# MesaEnPunto: especificación

Sitio web de **Chez Lina**, un bistró francés en París, con reservas en línea y una página de gestión para el personal.

Los puntos marcados con **[S]** son supuestos míos, no decisiones tuyas. Están reunidos en la sección 11 para que los revises.

## 1. Alcance

**Incluye**

- Página de inicio con menú, días y horas de atención, dirección y teléfono.
- Reserva en línea con confirmación inmediata y correo.
- Cancelación por el cliente desde un enlace en el correo, sin cuenta.
- Gestión para el personal: servicio del día en vivo, reservas por teléfono, cancelaciones, llegadas y cupos.

**No incluye**

- Varios restaurantes o sedes, plano del salón o asignación de mesas.
- Cuentas de cliente, modificación de reservas (se cancela y se reserva de nuevo), pagos o depósitos.
- Pedidos en línea, eventos, promociones o edición del menú desde la gestión.
- Cierre de fechas puntuales, como feriados o vacaciones (ver sección 11).
- Roles o permisos distintos entre el personal.
- Recordatorios por correo o SMS.

**Idioma:** el sitio y los correos, solo en español. El código, los nombres de archivos, las tablas y las rutas de la API, en inglés.

## 2. Datos del restaurante

| Dato | Valor |
|---|---|
| Nombre del restaurante | Chez Lina |
| Nombre del sitio | MesaEnPunto |
| Dirección (ficticia) | 12 rue de l'Exemple, 75000 Paris |
| Teléfono (ficticio) | 01 99 00 12 34 |
| Días de atención | Martes a sábado; cerrado domingo y lunes |
| Horarios de almuerzo | 12:00, 12:30, 13:00, 13:30 |
| Horarios de cena | 19:30, 20:00, 20:30, 21:00 |
| Zona horaria | `Europe/Paris` |

## 3. Reglas de reserva

Las mismas reglas valen para las reservas en línea y por teléfono, salvo donde se indica, y se validan siempre en el servidor.

1. **Personas:** de 1 a 8 en línea. Para más de 8, el sitio invita a llamar, y el personal registra el grupo por teléfono si el horario tiene lugares.
2. **Fecha:** desde hoy hasta hoy + 60 días, ambos incluidos. "Hoy" es la fecha actual en París.
3. **Cuenta el día, no la hora:** todos los horarios de hoy se pueden reservar, incluso los que ya pasaron.
4. **Horario:** solo los horarios de la sección 2, en días de atención.
5. **Cupo:** 10 lugares por horario al inicio, ajustables por día de la semana y hora.
6. **Descuento:** una reserva ocupa lugares solo en su propio horario. Cuatro personas a las 19:30 dejan 6 lugares a las 19:30 y no afectan las 20:00.
7. **Lugares libres:** cupo menos la suma de personas de las reservas no canceladas. Nunca se muestra un número negativo.
8. **Sin excepciones:** si no hay lugares suficientes, la reserva se rechaza, también para el personal.
9. **Sin sobreventa:** dos reservas simultáneas nunca pueden superar el cupo.
10. **Máximo por correo, solo en línea:** 3 reservas próximas (`booked`, desde hoy) por dirección de correo. Una cancelada libera su lugar en la cuenta.
11. **Máximo por conexión, solo en línea:** 10 reservas guardadas por hora por dirección IP. Los rechazos no cuentan.

### Estados

| Estado | Significado | Ocupa lugares |
|---|---|---|
| `booked` | Reservada, estado inicial | Sí |
| `arrived` | Llegó | Sí |
| `no_show` | No llegó | Sí **[S]** |
| `cancelled` | Cancelada por el cliente o el personal; definitiva | No |

El personal puede pasar entre `booked`, `arrived` y `no_show` para corregir errores **[S]**. `arrived` y `no_show` se aceptan desde el día de la reserva (en París), nunca antes; volver a `booked` se puede siempre. En fechas futuras, la gestión muestra esos botones deshabilitados y explica por qué. Solo se cancela una reserva `booked` **[S]**.

## 4. Sitio público

### 4.1 Inicio (`/`)

- Presentación de Chez Lina con un botón **Reservar** visible sin desplazarse, menú, días y horas, dirección y teléfono (enlace `tel:`).
- Debe ser muy bonita y funcionar igual de bien en el teléfono, desde 360 px de ancho.
- **Dirección visual:** moderna, con la foto de noche a pantalla completa, un titular enorme, un solo azul intenso y sin marcos, degradados ni efecto de vidrio. Está documentada en `DESIGN.md`.
- **Fotos:** de Pexels, en `public/photos/`. El pie aclara que no muestran el restaurante, sus platos ni su equipo.
- **Reservar una mesa:** en el encabezado, en una barra sobre la foto (día, personas y horario) y, en el teléfono, en un botón fijo abajo. Todos llevan a `/book?date=&party=&time=` con lo elegido en la barra. Cuando la barra no está a la vista, lo elegido se lee junto al botón, con un enlace para cambiarlo.
- **Valores iniciales:** 2 personas y las 20:00 de hoy. Si ya pasaron, el próximo horario de hoy; después del último, el siguiente día de atención a las 20:00. Las horas pasadas de hoy se pueden elegir igual (sección 3, regla 3).
- **Dirección:** el enlace "Cómo llegar" busca en Google Maps la dirección de `lib/restaurant.ts`.
- **Página no encontrada:** en español, con enlace al inicio y teléfono.

### 4.2 Reservar (`/book`)

1. El cliente elige personas y fecha. Los días cerrados y fuera de rango no se pueden elegir.
2. Ve los horarios de almuerzo y cena. Los que no tienen lugares suficientes para su grupo aparecen deshabilitados.
3. Deja nombre, correo y teléfono; los tres son obligatorios.
4. Al confirmar, ve la foto de la página de inicio arriba y, debajo, sobre fondo blanco, el resumen de la reserva y el aviso de que recibirá un correo.

Si el horario se llena mientras completa el formulario, ve un mensaje claro y los horarios actualizados, sin perder sus datos.

### 4.3 Ver y cancelar la reserva (`/reservation/[token]`)

- Muestra la reserva y un botón **Cancelar reserva**. Abrir el enlace no cancela nada: algunos programas de correo abren los enlaces automáticamente.
- El botón pide confirmar antes de cancelar, porque no se puede deshacer.
- Se puede cancelar hasta el día de la reserva, incluido **[S]**.
- Si ya está cancelada, ya pasó o el enlace no es válido, se explica y se muestra el teléfono.

## 5. Gestión del personal

| Página | Contenido |
|---|---|
| `/login` | Inicio de sesión |
| `/dashboard` | Servicio del día, reserva por teléfono y agregar a una persona |
| `/dashboard/slots` | Cupos |

`/dashboard` y `/dashboard/slots` requieren iniciar sesión; sin sesión, llevan a `/login`. Debe funcionar en computadora, tableta y teléfono.

### 5.1 Acceso (`/login`)

- Una cuenta por persona, con correo y contraseña de al menos 12 caracteres **[S]**. Todas tienen los mismos permisos.
- Desde `/dashboard`, quien ya tiene cuenta agrega a otra persona con su nombre, correo y una contraseña inicial **[S]**.
- La primera cuenta real se crea con un script de línea de comandos, que también restablece contraseñas y elimina cuentas **[S]**. La API además permite ver, corregir y eliminar cuentas, todavía sin pantalla en la gestión. En local, `npm run seed` crea una cuenta de demo.

### 5.2 Servicio del día (`/dashboard`)

- Lista por horario con nombre, personas, teléfono, origen (en línea o teléfono) y estado; total de personas y cupo de cada horario.
- Abre en hoy y permite cambiar de fecha.
- **Se actualiza sin recargar la página:** todo cambio aparece en 5 segundos o menos. Si se pierde la conexión, se avisa que los datos pueden estar desactualizados.
- Acciones: **Llegó**, **No llegó** y **Cancelar** (con confirmación).
- Si se cancela y hay correo, el cliente recibe un aviso.

### 5.3 Reserva por teléfono (`/dashboard`)

- Se abre desde el servicio del día, con el mismo formulario y las mismas reglas de la sección 3.
- Nombre y teléfono obligatorios; correo opcional **[S]**. Si hay correo, se envía la misma confirmación.

### 5.4 Cupos (`/dashboard/slots`)

- Tabla de martes a sábado por horario, con el cupo editable (entero de 0 en adelante). Un cupo de 0 cierra ese horario todas las semanas.
- El cambio vale de inmediato para todas las fechas futuras.
- Si el nuevo cupo queda por debajo de lo ya reservado, las reservas se conservan y el horario deja de aceptar más.

## 6. Correos

| Correo | Cuándo | Contenido |
|---|---|---|
| Confirmación | Al crear una reserva con correo | Fecha, hora, personas, dirección, teléfono y enlace para cancelar |
| Cancelación | Cuando cancela el personal | Datos de la reserva cancelada y teléfono |

- **Asuntos:** "[Chez Lina] Tu mesa del <día> a las <hora>" y "[Chez Lina] Tu reserva está cancelada".
- El enlace para cancelar es `SITE_URL/reservation/<token>`. `SITE_URL` es obligatoria en producción; en local, si falta, se usa `http://localhost:3000`.
- Si faltan `SMTP_HOST`, `SMTP_PORT` o `MAIL_FROM`, el correo completo se escribe en el log y cuenta como no enviado.
- Versión HTML y de texto simple.
- El correo se envía después de guardar la reserva. Si el envío falla, **la reserva sigue siendo válida**, se registra el error y la gestión muestra "Correo no enviado" **[S]**.

## 7. Tecnología

- **Aplicación:** Next.js (App Router), TypeScript, Tailwind, shadcn/ui.
- **API:** REST, con route handlers de Next.js.
- **Datos:** PostgreSQL con `pg` y migraciones en archivos SQL, sin ORM.
- **Correo:** SMTP con nodemailer; Mailpit en local.
- **Pruebas:** Vitest y Playwright.
- **Entorno:** Docker Compose para la aplicación, PostgreSQL y Mailpit.
- **CI:** GitHub Actions con lint, tipos, pruebas y build en cada push.
- **AWS:** ECS Express Mode y Aurora PostgreSQL Serverless v2, en un solo stack (ver "Puesta en línea").

### Modelo de datos

Tres tablas:

| Tabla | Columnas principales |
|---|---|
| `users` | `id`, `name`, `email` (único), `password_hash`, `created_at` |
| `slots` | `id`, `weekday` (ISO: martes es 2, sábado es 6), `time`, `seats`; (`weekday`, `time`) único |
| `reservations` | `id`, `reference` (6 caracteres, única), `date`, `time`, `party_size`, `name`, `email` (opcional), `phone`, `source` (`online`, `phone`), `status`, `cancel_token_hash`, `email_status`, `created_at`, `updated_at` |

Una migración carga los 40 horarios semanales (5 días × 8 horas) con cupo 10.

### Datos de demo

`npm run seed` carga datos ficticios para probar el sitio en local:

- Una cuenta de personal, cuyo correo y contraseña se muestran al terminar.
- Los 40 horarios, con cupo 10.
- Diez reservas en los próximos dos días de atención, hoy incluido, en línea y por teléfono, con distintos estados. Respetan las reglas de la sección 3. El primer día tiene las 12:30 llenas y 6 lugares reservados a las 20:00.
- Usa direcciones `@example.com` y no envía correos.
- Cada ejecución restablece todo: **borra todas las reservas**, también las que no son de demo, y vuelve los cupos a 10. No duplica datos. Solo corre si `DATABASE_URL` apunta a una base local (`localhost`, `127.0.0.1`, `::1` o un socket) y se niega si `NODE_ENV` es `production` **[S]**.

### Puesta en línea (AWS)

- **Stack:** `infra/stack.yml`, en `eu-north-1`. ECS Express Mode (una copia, 0,25 vCPU y 0,5 GB) da la dirección HTTPS; Aurora va de 0 a 1 ACU y se pausa tras 5 minutos sin conexiones.
- **Workflows, a mano:** **Desplegar** construye la imagen de `main` y actualiza el stack. **Destruir** pide confirmación y borra todo, también los datos, sin copia.
- **Al iniciar el servicio:** se aplican las migraciones y, solo si no hay cuentas ni reservas, se cargan los datos de demo (`scripts/seed-if-empty.ts`). Nunca borra datos existentes.
- **Es una demo pública:** la cuenta de demo y su contraseña están en el repositorio. Antes de recibir clientes reales hay que quitar esa carga, eliminar la cuenta y configurar el SMTP.
- **Correos:** sin SMTP, quedan en el log `/mesaenpunto/app` durante 7 días.
- **Salud:** el balanceador revisa `/`, que no consulta la base. `/api/health` la despierta: puede responder `503` hasta que termina de iniciar.
- **Secretos:** en GitHub, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `DB_PASSWORD` y `SESSION_SECRET`. El usuario IAM `mesaenpunto-github` tiene solo los permisos de `infra/github-policy.json`.
- **Costo estimado:** 39 USD al mes fijos, más 0,07 USD por hora con la base despierta. `/dashboard` abierto la mantiene despierta.

### Decisiones técnicas

- **Sobreventa:** dentro de una transacción se bloquea la fila de `slots` (`SELECT … FOR UPDATE`), se suman las personas y recién entonces se inserta.
- **Fechas:** `date` y `time` son valores locales de París, sin conversión a UTC. `pg` debe devolver `DATE` como texto, para que ninguna fecha cambie de día.
- **Actualización en vivo:** consulta periódica cada pocos segundos. Alcanza para un restaurante y evita mantener conexiones abiertas.
- **Sesión:** cookie firmada con un secreto del servidor y con vencimiento, sin tabla de sesiones **[S]**. Dura 12 horas **[S]**. En cada solicitud se comprueba que la cuenta todavía exista.

### API

| Método y ruta | Acceso | Función |
|---|---|---|
| `GET /api/health` | Público | Estado del servicio: `200` si la app y la base de datos responden; `503` si la base falla o tarda más de 3 segundos |
| `POST /api/auth` | Público | Iniciar sesión |
| `DELETE /api/auth` | Personal | Cerrar sesión |
| `GET /api/users` | Personal | Ver las cuentas |
| `POST /api/users` | Personal | Agregar a una persona |
| `GET /api/users/:id` | Personal | Ver una cuenta |
| `PATCH /api/users/:id` | Personal | Cambiar el nombre o el correo, no la contraseña |
| `DELETE /api/users/:id` | Personal | Eliminar una cuenta, salvo la propia |
| `GET /api/slots` | Personal | Ver cupos |
| `PUT /api/slots` | Personal | Cambiar los cupos, todos o ninguno: lista de `{ id, seats }` |
| `POST /api/slots` | Personal | Crear un horario que falte, solo en los días y horas de la sección 2 |
| `GET /api/slots/:id` | Personal | Ver un cupo |
| `PATCH /api/slots/:id` | Personal | Cambiar un solo cupo |
| `DELETE /api/slots/:id` | Personal | Eliminar un horario semanal: deja de aceptar reservas |
| `GET /api/availability?date=` | Público | Lugares libres por horario: lista de `{ time, free }`, solo para los días que se pueden reservar |
| `POST /api/reservations` | Público | Crear una reserva; `source: "phone"` requiere sesión |
| `GET /api/reservations?date=` | Personal | Servicio del día |
| `GET /api/reservations/export?date=` | Personal | Descargar en CSV las reservas no canceladas del día (hora, personas, nombre, correo y teléfono), con **Exportar CSV** en `/dashboard` |
| `GET /api/reservations/:id` | Personal | Ver una reserva |
| `PATCH /api/reservations/:id` | Personal | Cambiar el estado, incluida la cancelación |
| `DELETE /api/reservations/:id` | Personal | Borrar una reserva y sus datos personales; para anularla se usa el estado `cancelled` |
| `GET /api/reservations/token/:token` | Enlace | Ver la reserva |
| `POST /api/reservations/token/:token/cancel` | Enlace | Cancelarla |

Los errores usan `{ "error": { "code", "message" } }`, con mensaje en español: `400` datos inválidos, `401` sin sesión o credenciales incorrectas, `404` no encontrado, `409` sin lugares, cambio de estado no permitido, correo ya registrado, horario que ya existe o intento de eliminar la propia cuenta, `429` límite alcanzado, `503` servicio no disponible.

## 8. Seguridad, privacidad y accesibilidad

- Contraseñas con un hash lento y con sal; sesión en cookie firmada, `HttpOnly`, `Secure` (en producción) y `SameSite=Lax`.
- Token de cancelación aleatorio, de al menos 128 bits; en la base se guarda solo su hash.
- La API pública nunca expone datos de otros clientes. Los registros no incluyen datos personales ni tokens, salvo el correo que se escribe en el log cuando falta configurar el SMTP (sección 6): en producción, el SMTP debe estar configurado.
- Aviso breve junto al formulario: los datos se usan solo para gestionar la reserva.
- Uso completo con teclado, etiquetas en los campos y contraste WCAG AA.
- **Límites de intentos:** los de reservas están en la sección 3. Al iniciar sesión, 10 intentos fallidos cada 15 minutos por dirección IP **[S]**. No se bloquea por cuenta, para que nadie pueda dejar afuera al personal.
- Los límites por IP viven en la memoria del proceso: valen para un solo servidor y se reinician con él. Una red IPv6 /64 cuenta como una dirección. En producción hace falta un único proxy inverso delante que agregue la IP del cliente al final de `X-Forwarded-For`; sin él, el encabezado se puede falsear.
- Secretos en variables de entorno, nunca en el repositorio.

## 9. Menú propuesto

Menú de ejemplo, para que lo corrijas. Vive en un archivo del código y no se edita desde la gestión.

**Entradas**

| Plato | Descripción | Precio |
|---|---|---|
| Sopa de cebolla gratinada | Caldo de res, pan tostado y queso comté | 11 € |
| Huevos con mayonesa | Huevos de campo, mayonesa de la casa y cebollín | 8 € |
| Paté de campaña | Cerdo, pepinillos y pan de masa madre | 12 € |
| Puerros a la vinagreta | Mostaza antigua y avellanas (vegetariano) | 10 € |

**Platos principales**

| Plato | Descripción | Precio |
|---|---|---|
| Boeuf bourguignon | Res al vino tinto, zanahorias, champiñones y tocino | 24 € |
| Confit de pato | Papas salteadas con ajo y perejil | 25 € |
| Steak frites | Entrecot, papas fritas y salsa a la pimienta | 27 € |
| Pescado a la meunière | Pescado del día, mantequilla, limón y papas al vapor | 26 € |
| Ratatouille | Verduras asadas, tomillo y polenta cremosa (vegetariano) | 19 € |

**Postres**

| Plato | Descripción | Precio |
|---|---|---|
| Crème brûlée | Vainilla y azúcar caramelizada | 9 € |
| Tarta Tatin | Manzana caramelizada y crema fresca | 10 € |
| Mousse de chocolate | Chocolate negro y flor de sal | 9 € |
| Tabla de quesos | Tres quesos franceses y pan | 13 € |

## 10. Criterios de aceptación

**Reglas y API (Vitest, con PostgreSQL real donde intervenga la base)**

- [ ] En línea se aceptan 1 y 8 personas; se rechazan 0 y 9.
- [ ] Se aceptan hoy y hoy + 60 días; se rechazan ayer y hoy + 61.
- [ ] A las 20:15 de París se acepta una reserva para hoy a las 19:30.
- [ ] "Hoy" es correcto cerca de la medianoche de París y en los cambios de hora.
- [ ] Se rechazan domingo, lunes y las horas que no existen.
- [ ] Con 8 lugares ocupados de 10, se aceptan 2 personas y se rechazan 3, en línea y por teléfono.
- [ ] Con 10 lugares libres, de varias reservas simultáneas de 4 personas se aceptan exactamente dos.
- [ ] Una cancelación libera los lugares; "No llegó" no los libera.
- [ ] Bajar el cupo por debajo de lo reservado conserva las reservas y bloquea las nuevas.
- [ ] Si falla el SMTP, la reserva queda guardada y marcada.
- [ ] Toda ruta de personal responde `401` sin sesión.

**Recorridos completos (Playwright, en tamaño de teléfono y de computadora)**

- [ ] Un cliente reserva, recibe el correo en Mailpit y cancela desde el enlace.
- [ ] Abrir el enlace de cancelación sin presionar el botón no cancela la reserva.
- [ ] Una reserva en línea aparece en el servicio del día, ya abierto, en 5 segundos o menos.
- [ ] El personal inicia sesión, agrega una reserva por teléfono, marca "Llegó" y cancela otra.
- [ ] El personal cambia un cupo y el sitio público lo refleja.
- [ ] Una persona con cuenta agrega a otra, y esta puede entrar.

**Entorno**

- [ ] `docker compose up` levanta todo en una computadora limpia, con las migraciones aplicadas.
- [ ] `npm run seed` carga los datos de demo, y ejecutarlo dos veces no los duplica.
- [ ] GitHub Actions pasa completo.

### Orden de construcción

1. Base del proyecto, Docker, migraciones, datos de demo y CI.
2. Reglas de reserva, API pública y correos.
3. Página de reserva y cancelación.
4. Acceso y gestión del personal.
5. Paso de diseño y página de inicio.
6. Recorridos completos y revisión final.
7. Después: AWS.

## 11. Puntos por revisar

**Consecuencias de lo que decidiste**

1. **Horas pasadas:** un cliente puede reservar hoy a las 19:30 cuando ya son las 20:15, y recibirá una confirmación.
2. **Feriados y vacaciones:** no hay forma de cerrar una fecha puntual. Poner el cupo en 0 cierra ese día y hora todas las semanas hasta que se restaure.
3. **Grupos de más de 8:** el sitio les pide llamar. El personal los registra por teléfono, siempre que el horario tenga lugares.

**Supuestos [S] que puedes cambiar**

4. "No llegó" no libera lugares, y el personal puede corregir "Llegó" y "No llegó".
5. Solo se cancelan reservas en estado `booked`; el cliente puede hacerlo hasta el mismo día, incluido.
6. El correo es opcional en las reservas por teléfono.
7. Quien agrega una cuenta define la contraseña inicial, de 12 caracteres o más. Restablecer contraseñas se hace por línea de comandos; eliminar cuentas, también por la API.
8. La gestión señala los correos no enviados; no hay reintento automático.
9. La sesión es una cookie firmada, porque no hay tabla de sesiones, y dura 12 horas. Cerrar sesión borra la cookie del navegador, pero no invalida una copia hecha antes. `npm run seed` solo corre con una base local.
10. Entendí "menú fijo" como un menú que no se edita desde la gestión, no como una fórmula de precio cerrado.

**Pendiente antes de publicar con clientes reales**

11. Cuánto tiempo se conservan los datos personales y el aviso de privacidad completo (RGPD).
12. Proxy inverso que agregue la IP del cliente: los límites por IP dependen de él (sección 8). Con varios servidores, hay que llevarlos a un lugar compartido.
13. Dominio y dirección remitente de los correos.
14. Script para crear la primera cuenta real (sección 5.1): todavía no existe.

## 12. Lista de espera

Estado: definida, todavía sin construir

### Objetivo

Que un cliente cuyo grupo no cabe en un horario pueda pedir que se le avise por correo si se liberan lugares, en vez de tener que volver a mirar el sitio. El personal ve quién espera y puede llamar o ampliar el cupo.

### Comportamiento

**Anotarse, en `/book`**

- La lista se ofrece en todo horario donde el grupo elegido no cabe: con «Lleno» y también cuando quedan menos lugares que personas.
- Cada inscripción es para un día y un horario exactos. Un cliente puede anotarse en varios por separado.
- Se piden nombre, correo y teléfono, los tres obligatorios. La cantidad de personas es la ya elegida.
- Al anotarse, el cliente recibe un correo que confirma la inscripción, aclara que no es una reserva y trae el enlace para salir de la lista.
- Si el mismo correo se anota otra vez en el mismo día y horario, queda una sola inscripción, con los datos más recientes.
- Límites: 3 inscripciones vigentes por correo y 10 por hora por dirección IP, contadas aparte de las reservas.

**Cuándo no se ofrece**

- Horario cerrado (cupo 0): no hay lista de espera. El texto que muestra el sitio no cambia.
- Grupo mayor que el cupo total del horario: se muestra el teléfono.
- Horario de hoy que ya pasó, según la hora de París. Es una excepción a la regla 3 de la sección 3, solo para la lista: esos horarios se siguen pudiendo reservar.

**El aviso**

- Lo dispara todo cambio que libera lugares: cancelación del cliente, cancelación del personal, aumento del cupo y borrado de una reserva. «No llegó» no libera lugares y no avisa.
- Se envía a la vez a todos los anotados en ese día y horario cuyo grupo cabe. La mesa es de quien reserve primero: el orden de inscripción no da prioridad y no se retienen lugares.
- El correo lo dice y lleva a `/book` con el día, las personas y el horario ya elegidos. Abrir el enlace no reserva nada. También trae el enlace para salir de la lista.
- Tras un aviso, el cliente sigue en la lista. Recibe otro cada vez que su grupo pasa de no caber a caber, pero no si se liberan más lugares cuando ya cabía.
- No se envían avisos después de la hora del horario.
- Si el envío falla, no se reintenta y la gestión muestra «Correo no enviado».

**Salir de la lista**

- Con el enlace de cada correo, que pide confirmar. Abrirlo no da de baja a nadie.
- Automáticamente, al reservar ese día y horario con el mismo correo.
- Si el personal cierra el horario (cupo 0), los anotados se conservan sin aviso. Si se reabre y su grupo cabe, reciben el aviso normal.
- Los datos se borran al salir de la lista o cuando pasa el día. Como no hay tareas programadas, los de días pasados se borran con la siguiente actividad de la lista, no a medianoche en punto.

**Gestión (`/dashboard`)**

- El personal ve, solo para consulta, cuántas personas esperan en cada horario del día y sus datos de contacto.

### Fuera de alcance

- Ofrecer la mesa por turnos con un plazo para aceptar, o reservarla automáticamente.
- Inscripciones a un servicio entero o a varios horarios a la vez.
- Que el personal anote clientes en la lista, por ejemplo por teléfono.
- Cambiar el texto «Lleno» de los horarios cerrados: es otra tarea.
- Reintentos de correos.

### Decisiones

| Decisión | Motivo |
|---|---|
| Avisar a todos; gana quien reserva primero | No retiene lugares, no necesita plazos y nadie recibe una reserva que ya no quiere |
| Un horario exacto por inscripción | El cupo ya se cuenta por horario |
| Solo se anota el cliente, en línea | En las reservas por teléfono el correo es opcional, y sin correo no hay aviso |
| El personal consulta la lista | Puede decidir si amplía el cupo o llama |
| Ofrecerla siempre que el grupo no cabe | Para ese cliente, el horario está igual de inaccesible que uno lleno |
| Sin lista en horarios cerrados | No se atiende en ese horario |
| Avisar por cualquier cambio que libere lugares | Al cliente le da igual la causa |
| Nombre, correo y teléfono obligatorios | Son los datos de la reserva, y el teléfono permite llamar |
| Correo al anotarse | Confirma la inscripción y da una forma de salir |
| Una inscripción por correo, día y horario | Permite corregir las personas y evita avisos dobles |
| Los mismos valores de límite que las reservas | Frenan el abuso |
| Sin lista si el grupo supera el cupo total | No cabría aunque se cancelara todo |
| Sin inscripciones ni avisos para una hora pasada | El aviso ya no serviría |
| Seguir en la lista tras un aviso | Da otra oportunidad a quien no llegó a reservar, sin correos repetidos |
| Correo fallido: sin reintento y visible en la gestión | Es lo que ya ocurre con las reservas |
| Salida automática al reservar | Quien ya tiene mesa no necesita avisos |
| Borrar los datos al salir o al pasar el día | Ya no tienen uso |

### Datos comprobados

- «Lleno» aparece solo con 0 lugares libres; si quedan menos que el grupo, dice «Queda 1» o «Quedan N»: `app/book/booking-flow.tsx:297-299`. En ambos casos el horario está deshabilitado: `app/book/booking-flow.tsx:351`.
- La disponibilidad pública devuelve solo `{ time, free }`: no distingue un horario cerrado de uno lleno ni informa el cupo total: `lib/reservations.ts:69-92`.
- `/book` ya acepta `date`, `party` y `time` en la dirección: `app/book/page.tsx:20-40`.
- Los lugares libres son el cupo menos las personas de las reservas no canceladas: `lib/booking-rule.ts:9-17`.
- Liberan lugares la cancelación del cliente (`lib/reservations.ts:217-229`), la del personal (`lib/reservations.ts:179-194`), el borrado de una reserva (`lib/reservations.ts:232-238`) y el aumento del cupo (`lib/slots.ts:36-66`).
- Límites actuales: 3 reservas próximas por correo (`lib/reservations.ts:29`) y 10 por hora por IP (`app/api/reservations/route.ts:16`).
- Los correos se envían después de responder, con `after()`: `app/api/reservations/route.ts:73`. Si fallan, se guarda `failed` y no se reintenta: `lib/mailer.ts:131-156`.
- No hay tareas programadas, colas ni procesos en segundo plano en el código, en `infra/` ni en `.github/workflows/`.
- No hay borrado automático de datos personales. El aviso del formulario dice «Usamos tus datos solo para gestionar esta reserva.»: `app/book/booking-flow.tsx:273-275`.

### Criterios de aceptación

- [ ] Un grupo de 4 puede anotarse con 0 y con 2 lugares libres; con 4 libres, no se ofrece la lista.
- [ ] No se ofrece ni se acepta una inscripción con cupo 0, con un grupo mayor que el cupo total o para una hora de hoy que ya pasó. El texto de los horarios cerrados sigue igual.
- [ ] Anotarse no cambia los lugares libres y envía el correo con el enlace para salir.
- [ ] Anotarse dos veces con el mismo correo, día y horario deja una sola inscripción, con los últimos datos.
- [ ] Se rechazan la cuarta inscripción vigente de un correo y la undécima en una hora desde una IP. Las reservas no cuentan para estos límites.
- [ ] Cada una de las cuatro formas de liberar lugares avisa a todos los anotados que caben y a ninguno que no cabe. «No llegó» no avisa.
- [ ] Un anotado que ya cabía no recibe otro aviso si se liberan más lugares; si deja de caber y vuelve a caber, sí.
- [ ] No sale ningún aviso después de la hora del horario.
- [ ] El enlace del aviso abre `/book` con día, personas y horario elegidos, y no reserva nada.
- [ ] Abrir el enlace para salir no da de baja; confirmar, sí, y borra los datos.
- [ ] Reservar el mismo día y horario con el mismo correo quita la inscripción.
- [ ] Cerrar un horario conserva a los anotados sin avisar; reabrirlo con lugares les avisa.
- [ ] Las inscripciones de días pasados se borran con la siguiente actividad de la lista.
- [ ] Si falla el SMTP, el cambio que liberó lugares se conserva y la gestión muestra «Correo no enviado».
- [ ] La gestión muestra las personas en espera y sus datos por horario, solo con sesión iniciada.
