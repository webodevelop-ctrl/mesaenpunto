---
name: "MesaEnPunto"
description: "El sitio de Chez Lina: una foto de noche a pantalla completa, letra enorme y un solo azul intenso."
colors:
  primary: "#1b2eff"
  primary-deep: "#0f1ec2"
  white: "#ffffff"
  ink: "#0b0e1f"
  ink-soft: "#4b5068"
  mist: "#eff1f8"
  mist-strong: "#e1e5f3"
  destructive: "oklch(0.577 0.245 27.325)"
  border: "oklch(0.922 0 0)"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "min(11vw, 19svh)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.02em"
    fontVariation: "'opsz' 96, 'wdth' 82"
  headline:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "8rem"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.02em"
    fontVariation: "'opsz' 96, 'wdth' 82"
  subhead:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    letterSpacing: "-0.02em"
    fontVariation: "'opsz' 96, 'wdth' 82"
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  action:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  label:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
rounded:
  sm: "6px"
  lg: "10px"
  xl: "14px"
spacing:
  bar: "8px"
  gutter: "16px"
  gutter-wide: "32px"
  column-gap: "24px"
  section: "96px"
  section-wide: "144px"
components:
  button-reserve:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.lg}"
    padding: "0 32px"
    height: "64px"
  button-reserve-hover:
    backgroundColor: "{colors.primary-deep}"
  button-reserve-header:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.lg}"
    padding: "0 24px"
    height: "48px"
  button-reserve-mobile:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.lg}"
    height: "56px"
    width: "100%"
  booking-bar:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.xl}"
    padding: "8px"
  booking-field:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.lg}"
    padding: "24px 36px 0 16px"
    height: "64px"
  booking-field-hover:
    backgroundColor: "{colors.mist-strong}"
  header-solid:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    height: "80px"
  photo:
    rounded: "{rounded.xl}"
---

# Design System: MesaEnPunto

## Overview

**Creative North Star: "La mesa ya está puesta"**

La reserva es la portada. Una mesa de noche ocupa toda la pantalla, el titular blanco la cruza en letra enorme y los tres datos de la reserva esperan al pie, listos para enviar. Las fotos ponen la oscuridad y la calidez; la interfaz pone blanco pleno, tinta casi negra y un azul eléctrico que no se confunde con nada de la foto.

El carácter viene de la escala y del peso, no del adorno. Una sola familia, estrecha y muy pesada en los titulares, tranquila en el texto. Las superficies son planas y los bloques se separan por color y por espacio. En la página de inicio no hay marcos, líneas divisorias, sombras, degradados ni efecto de vidrio; tampoco nada retro.

El sistema nace de la página de inicio. `/login` y `/dashboard` usan los componentes de shadcn/ui, que heredan la tipografía y el azul por los tokens globales, pero conservan sus bordes y sus tamaños compactos.

**Key Characteristics:**

- Fotos nocturnas a sangre o en bloques grandes.
- Titulares blancos o de tinta, estrechos, de peso 800.
- Un solo azul intenso, en acciones y en regiones enteras.
- Superficies planas, sin sombra.
- "Reservar una mesa" siempre a mano, con el mismo texto en todas partes.
- Movimiento suave, una sola vez por elemento.

## Colors

Blanco pleno, tinta azulada casi negra y un único azul saturado; los demás colores de la página los traen las fotos.

### Primary

- **Azul Intenso** (`primary`, #1b2eff): fondo de los botones de reserva y de la sección de horarios y dirección, títulos de cada parte del menú, enlaces sobre blanco, flechas de los campos y anillo de foco.
- **Azul Profundo** (`primary-deep`, #0f1ec2): solo el estado `hover` del botón de reserva.

### Neutral

- **Blanco Pleno** (`white`, #ffffff): fondo de la página, barra de reserva, encabezado al bajar, barra fija del teléfono y texto sobre foto o azul.
- **Tinta** (`ink`, #0b0e1f): texto principal, fondo detrás de las fotos a sangre y velo plano sobre ellas.
- **Tinta Suave** (`ink-soft`, #4b5068): descripciones de los platos, etiquetas de los campos y pie de página.
- **Bruma** (`mist`, #eff1f8): fondo de los campos de la barra de reserva.
- **Bruma Firme** (`mist-strong`, #e1e5f3): esos mismos campos en `hover`.
- **Gris de Borde** (`border`, oklch(0.922 0 0)): borde heredado de shadcn/ui en la gestión, por ejemplo en el botón secundario. No se usa en la página de inicio.

### Semantic

- **Rojo de Error** (`destructive`, oklch(0.577 0.245 27.325)): mensajes de error de `/login` y `/dashboard`. Es un color de estado, no de marca.

### Named Rules

**The Un Solo Azul Rule.** El azul es el único color de marca. No se agrega un segundo acento: si algo necesita más presencia, crece o pasa a ocupar una región entera.

**The Velo Plano Rule.** El texto sobre una foto se apoya en un velo uniforme de tinta, nunca en un degradado: 15 % en la portada, 42 % en la portada de teléfonos bajos y 45 % en el cierre. La opacidad se elige según la foto y el contraste AA.

## Typography

**Display Font:** Bricolage Grotesque (sans-serif de respaldo)
**Body Font:** Bricolage Grotesque

Una sola familia variable con dos voces. En titulares usa el corte óptico más grande y un ancho reducido (`opsz` 96, `wdth` 82): estrecha, densa, con carácter. En el texto conserva su ancho normal y se lee sin esfuerzo.

### Hierarchy

- **Display** (800, `min(11vw, 19svh)`, 0.88): el titular de la portada. En el teléfono, `min(17.5vw, 10.5svh)`. Se mide con el ancho y con el alto para dejar libre la foto.
- **Headline** (800, de 6rem a 8rem desde 768 px y de 3rem a 4.5rem en el teléfono, 0.92 a 1): título de cada sección. La frase de presentación usa la misma letra en peso 700 (2.25rem a 4.5rem, 1.05).
- **Subhead** (800, 2.25rem a 3rem): Entradas, Platos principales y Postres, en azul. Los horarios usan la misma letra, a 3rem y 3.75rem (1.1).
- **Title** (600, 1.25rem a 1.5rem, 1.375): platos y precios. Los rótulos Almuerzo, Cena, Dirección y Teléfono se quedan en 1.25rem.
- **Body** (400, 1rem, 1.5): descripciones y pie de página. Sobre el azul sube a 1.125rem o más.
- **Action** (600, 1.125rem): botones de reserva y valor elegido en cada campo. El botón del encabezado usa 1rem.
- **Label** (400, 0.875rem): etiqueta dentro de cada campo de la barra.

### Named Rules

**The Una Familia Rule.** Todo es Bricolage Grotesque. El contraste sale del ancho, del peso y del tamaño, nunca de una segunda tipografía.

**The Cifras Alineadas Rule.** Precios, horarios y teléfono usan cifras tabulares.

## Layout

El contenido ocupa el ancho de la ventana, con márgenes de 16 px en el teléfono y de 32 px desde 768 px, sin contenedor centrado. Todo se alinea a la izquierda. Desde 768 px hay una rejilla de 12 columnas con 24 px de separación y repartos asimétricos: 8 y 4, 6 y 5, 5 y 7. En el teléfono, una sola columna.

El ritmo vertical es amplio: las secciones se separan 96 px en el teléfono y 128 o 144 px en pantallas anchas. Entre un título y su contenido hay de 56 a 96 px; entre platos, 28 a 32 px. La portada ocupa al menos toda la altura de la ventana (`100svh`) y el cierre, el 85 %.

El corte principal es 768 px. Hay un ajuste para teléfonos de hasta 700 px de alto, donde la foto se encuadra de nuevo, el velo se oscurece y los campos bajan a 56 px.

En el teléfono, el botón de reserva vive en una barra blanca fija al pie, que respeta el área segura. La portada y el pie de página le reservan espacio.

## Elevation & Depth

Sin sombras. La profundidad es de color: blanco sobre foto, bruma sobre blanco, blanco sobre azul. Los elementos fijos se vuelven opacos en lugar de flotar: el encabezado pasa de transparente a blanco después de 16 px de desplazamiento.

### Named Rules

**The Todo Plano Rule.** Una superficie se distingue por su color o por el espacio que la rodea. Sin sombra, sin desenfoque de fondo, sin borde decorativo.

## Shapes

Esquinas suaves y contenidas. La barra de reserva y las fotos en bloque usan 14 px; los botones y los campos, 10 px; la zona de foco de los enlaces, 6 px. Dentro de la barra, el radio menor queda anidado en el mayor con 8 px de margen.

Las fotos a sangre y las regiones de color tienen esquinas rectas y llegan a los bordes de la ventana. Las fotos se recortan para llenar su bloque, en proporciones 4:3, 3:2, 4:5 y 21:9.

## Components

### Buttons

Compactos en palabras, generosos en tamaño.

- **Reservar una mesa:** azul con texto blanco, peso 600, radio de 10 px, sin borde. Mide 48 px de alto en el encabezado, 64 px en la barra y en el cierre, y 56 px a todo el ancho en el teléfono.
- **Hover:** pasa a Azul Profundo en 200 ms.
- **Focus:** anillo azul de 3 px, separado 2 px por una línea blanca.
- **Comportamiento:** todos envían el mismo formulario, con lo elegido en la barra. Cuando la barra no está a la vista, el resumen de lo elegido aparece junto al botón.
- **Botones de la gestión:** el botón de shadcn/ui en su tamaño `touch`: 44 px de alto y texto de 16 px en teléfono y tableta; 36 px y 14 px desde 1024 px. El principal es azul y en `hover` baja al 80 % de opacidad; el secundario es blanco con borde. Al presionarlos bajan 1 px y deshabilitados quedan al 50 %.

### Inputs / Fields

- **Campos de reserva:** `select` nativo sobre bruma, sin borde, de 64 px de alto y radio de 10 px. La etiqueta va siempre visible dentro del campo, arriba; el valor, debajo en peso 600; la flecha, azul, a la derecha.
- **Estados:** bruma firme en `hover`; anillo azul de 3 px en el foco.
- **Campos de la gestión:** el `input` de shadcn/ui, con borde de 1 px y radio de 10 px, de 44 px de alto en teléfono y tableta y 36 px desde 1024 px (48 px en `/login` y 44 px siempre en la tabla de cupos); el borde es gris medio (`input`), con contraste de 3:1; borde y anillo azules en el foco, rojos si el valor no es válido.

### Cards / Containers

La página de inicio no usa tarjetas. En `/dashboard`, cada horario es una tarjeta de shadcn/ui: blanca, con radio de 14 px, 16 px de margen interior y una línea exterior de 1 px al 10 % de tinta. `/login` no usa tarjeta: una región azul entera con "Chez Lina" y, al lado o debajo, el formulario sobre blanco.

### Gestión

- **Encabezado:** blanco, fijo, de 64 px, con una línea inferior; "Chez Lina", Servicio y Cupos. La página actual va en azul y subrayada.
- **Titulares:** `font-display` en el título de cada página (1.875 a 3rem), los turnos (azul) y los horarios (1.875rem). Los datos y los botones usan el ancho normal.
- **Estado de una reserva:** "Llegó" y "No llegó" son interruptores: marcados, van rellenos de azul y de tinta. El estado también se lee en el texto.
- **Acción principal:** "Agregar reserva" y "Guardar"; hasta 1024 px, "Agregar reserva" va fija abajo.
- **Diálogos:** blancos, sobre un velo de tinta al 45 %, sin desenfoque.

### Navigation

- **Encabezado:** fijo, de 64 px en el teléfono y 80 px desde 768 px. Transparente con texto blanco sobre la foto; blanco con texto de tinta al bajar, en 300 ms.
- **Contenido:** "Chez Lina" en letra de titular a la izquierda. A la derecha, dos enlaces, el resumen de la reserva (al bajar) y el botón; en el teléfono, Menú, Horarios y Llamar.
- **Enlaces:** peso 500, subrayado en `hover` y anillo del color del texto en el foco. Los enlaces dentro del contenido llevan un subrayado permanente de 2 px.

### Booking Bar

La pieza propia del sitio: una barra blanca sobre la foto, con radio de 14 px y 8 px de margen interior. Arriba lleva "Bistró francés en París" y, desde 768 px, el teléfono para grupos de más de 8; en el teléfono, ese aviso cierra la lista de personas. En pantallas anchas alinea día, personas, horario y botón. En el teléfono, el día ocupa la primera fila y personas y horario comparten la segunda; el botón es el fijo de abajo. El orden del HTML es el visual. Es un formulario GET que funciona sin JavaScript.

Al salir de la vista deja un resumen de lo elegido, que lleva de vuelta al campo Día: una línea con "Cambiar" sobre el botón fijo del teléfono y dos líneas junto al botón del encabezado. El cierre repite el campo Día, siempre igual al de la barra.

### Reserva (`/book`)

Fondo blanco, sin foto mientras se elige. Desde 768 px, 7 columnas para día, personas y horarios y 4 para los datos y el botón; en el teléfono, una sola columna en ese orden.

- **Horarios:** casillas de bruma de 80 px, cuatro por fila, con la hora en letra de titular y los lugares libres debajo. La elegida es azul con texto blanco.
- **Sin lugares:** la casilla pierde el fondo, la hora va tachada en tinta suave y el texto dice "Lleno" o "Quedan 2".
- **Errores:** en rojo y peso 600, junto a lo que hay que corregir. Si el horario se llenó, el mensaje va sobre los horarios y recibe el foco.
- **Botón deshabilitado:** bruma con texto en tinta suave.
- **Confirmación:** la foto de la portada arriba, a sangre, con el velo del 15 % y el encabezado en blanco. Debajo, sobre blanco, "Tu mesa está reservada." y los datos en letra de titular.

### Ver y cancelar (`/reservation/[token]`)

Misma distribución que la confirmación, sin foto: el estado de la reserva es el titular y los datos van en letra de titular. "Cancelar reserva" es azul, como toda acción principal, y se reemplaza por la pregunta con "Sí, cancelar" (azul) y "Conservar la reserva" (bruma).

### Menu List

Una lista abierta, sin líneas ni puntos: plato y descripción a la izquierda, precio a la derecha en cifras tabulares. El espacio separa los platos. Cada parte lleva su título en azul.

### Reveal

Los textos suben 32 px mientras aparecen (700 a 900 ms) y las fotos en bloque se descubren desde abajo (1100 ms), una sola vez, con salida suave `cubic-bezier(0.16, 1, 0.3, 1)`. Al cargar, el titular se descubre en 1 s y la foto de portada se asienta desde una escala de 1.06 en 1.8 s. Lo que ya está a la vista no se oculta. Sin JavaScript o con movimiento reducido, todo está visible desde el principio.

## Do's and Don'ts

### Do:

- **Do** mantener "Reservar una mesa" a la vista: en el encabezado desde 768 px y en la barra fija de abajo en el teléfono.
- **Do** usar #1b2eff para la acción principal y, cuando una sección pida peso, para la región entera.
- **Do** escribir los titulares con `font-display`, en peso 700 u 800 e interlineado de 0.88 a 1.05.
- **Do** separar los bloques con espacio y color.
- **Do** aclarar que las fotos son de ambiente y no muestran el restaurante; junto a un plato del menú, con "Foto de ambiente" bajo la foto.
- **Do** dejar visible el contenido sin JavaScript y con movimiento reducido.

### Don't:

- **Don't** usar degradados, efecto de vidrio, marcos ni sombras.
- **Don't** agregar un segundo color de marca ni una segunda tipografía.
- **Don't** caer en lo retro: nada de letra caligráfica en la interfaz ni adornos de bistró antiguo. El letrero "Reserved" pertenece a la foto.
- **Don't** tapar con texto o con la barra el motivo principal de la foto de portada.
- **Don't** repetir la animación de un elemento cada vez que vuelve a la vista.
