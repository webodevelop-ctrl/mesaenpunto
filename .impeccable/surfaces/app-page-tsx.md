---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: []
---

# Inicio (/)

Modo: Persuade. Público: gente del barrio, desde el teléfono. Tarea: reservar una mesa.
Prueba: menú, horas, dirección y teléfono de SPEC.md. Fotos de banco (`public/photos/sources.md`): nunca presentadas como el local.
Pendiente: `/book` todavía no existe; el formulario le envía `party`, `date` y `time` por GET.

## Direction contract

- **THESIS:** La portada es la reserva: una mesa de noche con su letrero "Reserved" y los tres datos listos para enviar. Rechaza la portada de bistró con logo caligráfico y botón suelto.
- **OWN-WORLD:** Foto nocturna a sangre, blanco pleno, tinta azul casi negra y un solo azul intenso (#1B2EFF) que ocupa regiones enteras. Una sola familia, Bricolage Grotesque, estrecha y muy pesada en grande. Superficies planas, sin líneas, marcos, degradados, vidrio ni sombras.
- **STORY:** Entiende que es un bistró francés en París, ve qué se come y cuándo abre, y reserva con lo que eligió arriba desde cualquier punto de la página.
- **FIRST VIEWPORT:** Foto a pantalla completa. Titular blanco enorme arriba a la izquierda, sobre la cortina verde; el letrero queda libre debajo; barra blanca de reserva al pie con personas, día, horario y botón azul. En el teléfono, el botón es el fijo de abajo.
- **FORM:** seed: none (pinned). "la foto de noche de la mesa puesta, a pantalla completa, con «Reserva tu mesa en línea» enorme encima"; "un solo azul intenso"; "una barra de reserva sobre la foto (personas, día, horario)"; "nada retro, sin marcos, sin degradados, sin efecto de vidrio".
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Interacción propia: todos los botones "Reservar una mesa" envían el mismo formulario, con lo elegido en la barra. Movimiento: el titular sube al cargar; al bajar, las fotos se descubren y los textos suben una sola vez.
