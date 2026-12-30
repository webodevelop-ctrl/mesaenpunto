"use client";

import { useEffect, useRef } from "react";

/**
 * Hace aparecer su contenido una vez, al bajar. Sin JavaScript o con
 * movimiento reducido, el contenido está siempre visible.
 */
export function Reveal({
  as: Tag = "div",
  effect = "rise",
  ...props
}: React.ComponentProps<"div"> & {
  as?: "div" | "li";
  effect?: "rise" | "uncover";
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (
      !element ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      // Lo que ya está a la vista no se vuelve a ocultar.
      element.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }
    element.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Un salto por enlace puede dejar atrás el elemento sin mostrarlo.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        element.dataset.reveal = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement & HTMLLIElement>}
      data-effect={effect}
      {...(props as object)}
    />
  );
}
