# MesaEnPunto

El sitio de Chez Lina, un restaurante, con reservas en línea. El producto está descrito en `SPEC.md`: páginas, datos, regla del cupo, correos, API. Léelo antes de empezar una tarea. Cuando cambie una decisión, actualízalo.

## Stack

Next.js (App Router, TypeScript, Tailwind, shadcn/ui), PostgreSQL con `pg` (un solo pool, en `lib/db.ts`, que lee `DATABASE_URL`), correo por SMTP con `nodemailer`, Vitest, Playwright.

## Comandos (se crean con la estructura inicial)

- `npm run dev`: el sitio, en el puerto 3000
- `npm run test`: los tests unitarios (Vitest)
- `npm run test:e2e`: los tests de extremo a extremo (Playwright)
- `npm run lint`, `npm run build`, `npm start`
- `npm run migrate`: aplica las migraciones. Lo ejecuta una persona, nunca Claude.
- `npm run seed`: restablece los datos de demo (cuenta de demo, horarios, reservas de demo). Lo ejecuta una persona, nunca Claude.
- En AWS, el servicio aplica las migraciones al iniciar y carga los datos de demo si la base está vacía. Los workflows **Desplegar** y **Destruir** se inician a mano; Destruir, solo una persona.

## Convenciones

- Código, nombres de archivos y commits en inglés. Interfaz, correos, comentarios y documentación en español.
- Tests unitarios junto al código, sin una base de datos real: un doble de prueba reemplaza a PostgreSQL.
- Tests de extremo a extremo en `e2e/`, solo Chromium, con la cuenta de demo `demo@example.com` / `demo1234`.
- Migraciones SQL en `migrations/`, con un bloque `-- up` y un bloque `-- down`.

## Errores comunes

- La carpeta no está vacía: escribe tú la estructura inicial, sin `create-next-app`. Incluye Prettier.
- Una sola zona horaria, Europe/Paris. Una reserva tiene un día (`YYYY-MM-DD`) y un horario (`20:00`), nunca un instante: no hay conversión de horas. “Hoy” se calcula en esa zona. Lee las columnas `date` de PostgreSQL como texto, nunca como un objeto `Date`.
- Los secretos están en `.env`, escrito a mano: nunca lo leas ni lo escribas. `.env.example`, sin secretos, queda en Git.
