---
name: verify
description: Receta para comprobar un cambio de MesaEnPunto en la app en marcha (API y gestión), sin ejecutar tests.
---

# Verificar MesaEnPunto

## Iniciar y detener

- Comprueba que el puerto 3000 esté libre. Inicia `node_modules/.bin/next dev --port 3000` en segundo plano y guarda su pid: así se detiene con `kill <pid>`. La base local debe estar en marcha, con los datos de demo.
- Está lista cuando responde `GET /api/availability` (400 sin fecha).

## Usar

- **Sesión en la API:** `POST /api/auth` con la cuenta de demo de `CLAUDE.md` responde 204; reenvía su cookie.
- **Pantalla:** un script fuera del proyecto puede cargar Playwright con `createRequire("<raíz>/package.json")("@playwright/test")`. Entra por `/login` y abre `/dashboard?date=AAAA-MM-DD`.
- **Cupo:** busca un día futuro sin reservas, llénalo por la API y con "Agregar reserva", cancela en la pantalla y mira `GET /api/availability?date=` después de cada paso.
- **Formulario desactualizado:** la pantalla vuelve a leer los lugares antes de enviar. Para ver el 409 del servidor, ocupa el horario al interceptar el `POST`.

## Limpiar

- Escribe en la base local. Usa un nombre reconocible y correos `@example.com`, y cancela en un `finally`.
- Solo se cancela una reserva `booked`: devuelve antes a ese estado las `arrived` y `no_show`.
- Las canceladas siguen visibles en el servicio de ese día.
