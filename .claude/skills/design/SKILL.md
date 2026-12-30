---
name: design
description: Reglas visuales de MesaEnPunto, el sitio de Chez Lina - tokens, tipografía, fotos, distribución, componentes, estados y revisión con capturas. Úsalo siempre que se cree, cambie o revise una página, un componente o un estilo del sitio (inicio, /book, /reservation, /login, /dashboard), aunque el pedido no hable de diseño.
---

# Diseño de MesaEnPunto

Una foto de noche, letra enorme y un solo azul intenso. El carácter viene de la escala y del peso, no del adorno.

`DESIGN.md` explica la dirección visual; estas son las reglas para aplicarla. Si una decisión visual cambia, actualiza los dos archivos. La implementación de referencia es `app/page.tsx` con `components/home/`.

**Alcance**

- **Páginas públicas** (`/`, `/book`, `/reservation/[token]`): todas las reglas.
- **Gestión** (`/login`, `/dashboard`): los mismos tokens y la misma tipografía, con los componentes de `components/ui/`, sus bordes y tamaños cómodos para el dedo. Sin fotos ni titulares gigantes: ahí manda la claridad.

## 1. Tokens de diseño

Los tokens viven en `app/globals.css`. Usa sus clases; nunca escribas un color hexadecimal en un componente.

| Clase | Valor | Uso |
|---|---|---|
| `primary` | `#1b2eff` | Acción principal, regiones enteras, enlaces y subtítulos sobre blanco, foco |
| `primary-deep` | `#0f1ec2` | Solo el `hover` del botón de reserva |
| `white` | `#ffffff` | Fondo de página, barras, texto sobre foto o azul |
| `ink` | `#0b0e1f` | Texto principal, fondo y velo de las fotos a sangre |
| `ink-soft` | `#4b5068` | Descripciones, etiquetas, pie de página |
| `mist` / `mist-strong` | `#eff1f8` / `#e1e5f3` | Fondo de los campos públicos / su `hover` |
| `destructive` | rojo | Solo errores |
| `border` | gris | Solo la gestión |

- El azul es el único color de marca. Si algo necesita más presencia, crece u ocupa una región entera; no recibe otro color.
- Radios: `rounded-xl` (14 px) en la barra de reserva y las fotos en bloque; `rounded-lg` (10 px) en botones y campos; `rounded-sm` (6 px) en el foco de los enlaces. Fotos a sangre y regiones de color, con esquinas rectas.
- En las páginas públicas no hay sombras, degradados, efecto de vidrio, marcos ni líneas divisorias. Los bloques se separan con color y espacio.

## 2. Tipografía

Todo es Bricolage Grotesque, cargada en `app/layout.tsx`. No agregues otra familia ni nada retro o caligráfico.

| Nivel | Teléfono | Desde 768 px | Clases |
|---|---|---|---|
| Titular de portada | `min(17.5vw, 10.5svh)` | `min(11vw, 19svh)` | `hero-title font-display font-extrabold` |
| Título de sección | 3 a 4.5rem | 6 a 8rem | `font-display font-extrabold`, interlineado de 0.92 a 1 |
| Frase de presentación | 2.25rem | 4.5rem | `font-display font-bold leading-[1.05]` |
| Subtítulo | 2.25rem | 3rem | `font-display font-extrabold text-primary` |
| Plato y precio | 1.25rem | 1.5rem | `font-semibold leading-snug` |
| Acción y valor de un campo | 1.125rem | 1.125rem | `font-semibold` (botón del encabezado: 1rem) |
| Texto | 1rem | 1rem | Peso 400; sobre azul, 1.125rem o más |
| Etiqueta de un campo | 0.875rem | 0.875rem | `text-sm text-ink-soft` |

- `font-display` es solo para titulares, subtítulos, horarios grandes y el nombre "Chez Lina". El texto normal conserva su ancho.
- Precios, horarios y teléfonos llevan `tabular-nums`.
- Los titulares van alineados a la izquierda, con un ancho máximo en `ch` y `text-balance` si ocupan varias líneas.

## 3. Fotos

- Nocturnas y cálidas, a sangre o en bloques grandes; nunca en miniatura ni como adorno.
- Proporciones: 4:3, 3:2, 4:5 o 21:9, con `object-cover`. En el teléfono, el recorte debe conservar el motivo principal.
- Usa `next/image` con `sizes` real y un `alt` en español que describa la escena. Solo la foto de portada lleva `preload`.
- El texto sobre una foto se apoya en un velo **uniforme** de `ink`: 15 % en la portada, 42 % en la portada de teléfonos bajos, 45 % en el cierre. Con otra foto, ajusta la opacidad hasta cumplir el contraste AA.
- Ni el texto ni la barra de reserva tapan el motivo de la portada: la vela y el letrero.
- Las fotos son de Pexels y están en `public/photos/`. Si agregas una, anota su autor y su licencia en `public/photos/sources.md`.
- Nunca las presentes como el local, sus platos o su equipo. Toda página pública con fotos lo aclara en el pie; una foto de comida junto al menú lleva además "Foto de ambiente" debajo.

## 4. Distribución

**Pantalla grande (desde 768 px, `md:`)**

- Todo el ancho de la ventana con márgenes de 32 px, sin contenedor centrado.
- Rejilla de 12 columnas, 24 px de separación y repartos asimétricos: 8 y 4, 6 y 5, 5 y 7.
- 128 o 144 px entre secciones.
- Encabezado fijo de 80 px con dos enlaces, el resumen de la reserva (al bajar) y el botón.

**Teléfono (primero, desde 360 px)**

- Una sola columna, con márgenes de 16 px y 96 px entre secciones. Sin desplazamiento horizontal.
- Encabezado de 64 px: "Chez Lina", Menú, Horarios y Llamar.
- En la página de inicio, "Reservar una mesa" va en una barra blanca fija al pie, que respeta `env(safe-area-inset-bottom)`. La portada y el pie de página le reservan espacio, para que no tape nada.
- En teléfonos de hasta 700 px de alto, la portada encuadra de nuevo la foto, oscurece el velo y baja los campos a 56 px.

**En los dos**

- Todo se alinea a la izquierda.
- Entre un título y su contenido, de 56 a 96 px; entre platos, de 28 a 32 px.
- La portada ocupa al menos `100svh`; el cierre, `85svh`.

## 5. Componentes

Reutiliza lo que existe antes de crear una variante.

| Componente | Regla |
|---|---|
| `ReserveButton` | Siempre dice "Reservar una mesa" y envía el formulario de la barra. Alto: 48 px en el encabezado, 64 px en la barra y el cierre, 56 px a todo el ancho en el teléfono |
| `BookingForm` | Barra blanca con 8 px de margen interior. Pantalla grande: día, personas, horario y botón en una fila. Teléfono: día arriba, personas y horario debajo. El orden del HTML es el visual. Funciona sin JavaScript |
| `BookingSummary` | Lo elegido, junto al botón, solo cuando la barra no está a la vista. Lleva al campo Día |
| Campos públicos | `select` nativo sobre `mist`, sin borde, 64 px de alto; etiqueta siempre visible dentro del campo, arriba; flecha azul |
| `BookingInput` | Campo de texto público, igual a los `select` de la barra |
| Horarios de `/book` | Casillas `mist` de 80 px, cuatro por fila, con la hora en `font-display` y los lugares libres; la elegida, en `primary` con texto blanco |
| Confirmación de `/book` | La foto de la portada arriba, a sangre (42svh en el teléfono, 54svh desde 768 px), y todos los datos debajo, sobre blanco. Sobre la foto solo va el encabezado |
| `SiteHeader` | Transparente con texto blanco sobre la foto; blanco con texto `ink` después de 16 px de desplazamiento |
| `MenuList` | Lista abierta, sin líneas ni puntos: plato y descripción a la izquierda, precio a la derecha |
| `Reveal` | Una sola vez por elemento: `rise` para textos, `uncover` para fotos en bloque |
| Gestión | `components/ui/`: botones (`size="touch"`) y campos de 44 px de alto en teléfono y tableta, 36 px desde 1024 px; tarjeta blanca sin foto por horario (`SlotCard`); `/login` con una región azul y sin tarjeta |

- Las páginas públicas no usan tarjetas.
- Los enlaces dentro del contenido llevan un subrayado permanente de 2 px.

## 6. Estados

| Estado | Páginas públicas | Gestión |
|---|---|---|
| `hover` | Botón a `primary-deep` en 200 ms; campo a `mist-strong`; enlace de navegación subrayado | Botón principal al 80 % de opacidad |
| Foco con teclado | Anillo de 3 px: azul en campos y botones, con 2 px de separación blanca en los botones; del color del texto en los enlaces | Borde y anillo azules |
| Presionado | Sin cambio propio | Baja 1 px |
| Deshabilitado | Horario sin lugares: sin fondo, en `ink-soft`, hora tachada y "Lleno" o "Quedan 2". Botón: `mist` con texto `ink-soft` | 50 % de opacidad |
| Error | Mensaje en `destructive`, peso 600, junto a lo que hay que corregir | Mensaje, borde y anillo en `destructive` |

- **Estados sin definir:** cuando una página pública los necesite, resuélvelos con los tokens existentes y anota la decisión aquí y en `DESIGN.md`. El color nunca es la única señal: acompáñalo con texto.
- **Foco:** nunca quites `outline` sin poner el anillo.
- **Movimiento:** salida `cubic-bezier(0.16, 1, 0.3, 1)`; de 700 a 900 ms en textos y 1100 ms en fotos.
- Sin JavaScript o con movimiento reducido, todo el contenido está visible desde el principio.
- **Contraste:** WCAG AA en todos los estados, también sobre las fotos.

## 7. Revisión con capturas

**Cada página que cambie se revisa con una captura de pantalla, en pantalla grande y en teléfono, y se corrige lo que no cumpla.** Un cambio en un componente compartido, en `globals.css` o en `layout.tsx` cambia todas las páginas que lo usan.

1. Abre la página en `http://localhost:3000` con las herramientas de Playwright. Si el sitio no responde, inicia `npm run dev`.
2. Captura en **1440 × 900** y en **390 × 844**: la primera pantalla y la página completa. Si cambió la portada, agrega **360 × 640**.
3. Para la página completa, activa el movimiento reducido **antes** de cargarla; si no, lo que aparece con `Reveal` sale vacío.
4. Captura también los estados que cambiaron: foco, `hover`, error, deshabilitado, encabezado al bajar.
5. Mira cada captura y compárala con las secciones 1 a 6. Busca en especial texto cortado o encimado, desplazamiento horizontal, motivo de la foto tapado, contraste débil y contenido debajo de la barra fija.
6. Corrige lo que no cumpla y vuelve a capturar, hasta que las dos medidas cumplan.
7. No dejes las capturas en Git. Al terminar, di qué revisaste, en qué medidas y qué corregiste. Si no pudiste hacer una captura, dilo: la revisión queda pendiente.
