import type { MenuSection } from "@/lib/menu";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function MenuList({
  section,
  split = false,
  className,
}: {
  section: MenuSection;
  /** Título a la izquierda y platos a la derecha, en pantallas anchas. */
  split?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(split && "md:grid md:grid-cols-12 md:gap-x-6", className)}
    >
      <Reveal className={cn(split && "md:col-span-5")}>
        <h3 className="font-display text-4xl font-extrabold text-primary md:text-5xl">
          {section.title}
        </h3>
      </Reveal>
      <ul
        className={cn(
          "mt-8 space-y-7 md:space-y-8",
          split ? "md:col-span-7 md:mt-2" : "md:mt-10",
        )}
      >
        {section.dishes.map((dish) => (
          <Reveal as="li" key={dish.name} className="flex gap-6">
            <div className="flex-1">
              <h4 className="text-xl leading-snug font-semibold md:text-2xl">
                {dish.name}
              </h4>
              <p className="mt-1 text-pretty text-ink-soft">
                {dish.description}
              </p>
            </div>
            <p className="text-xl leading-snug font-semibold whitespace-nowrap tabular-nums md:text-2xl">
              {dish.price} €
            </p>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}
