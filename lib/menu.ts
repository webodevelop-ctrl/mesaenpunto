export type Dish = { name: string; description: string; price: number };
export type MenuSection = { title: string; dishes: readonly Dish[] };

/** Menú de la sección 9 de SPEC.md. Precios en euros. */
export const STARTERS: MenuSection = {
  title: "Entradas",
  dishes: [
    {
      name: "Sopa de cebolla gratinada",
      description: "Caldo de res, pan tostado y queso comté",
      price: 11,
    },
    {
      name: "Huevos con mayonesa",
      description: "Huevos de campo, mayonesa de la casa y cebollín",
      price: 8,
    },
    {
      name: "Paté de campaña",
      description: "Cerdo, pepinillos y pan de masa madre",
      price: 12,
    },
    {
      name: "Puerros a la vinagreta",
      description: "Mostaza antigua y avellanas (vegetariano)",
      price: 10,
    },
  ],
};

export const MAINS: MenuSection = {
  title: "Platos principales",
  dishes: [
    {
      name: "Boeuf bourguignon",
      description: "Res al vino tinto, zanahorias, champiñones y tocino",
      price: 24,
    },
    {
      name: "Confit de pato",
      description: "Papas salteadas con ajo y perejil",
      price: 25,
    },
    {
      name: "Steak frites",
      description: "Entrecot, papas fritas y salsa a la pimienta",
      price: 27,
    },
    {
      name: "Pescado a la meunière",
      description: "Pescado del día, mantequilla, limón y papas al vapor",
      price: 26,
    },
    {
      name: "Ratatouille",
      description: "Verduras asadas, tomillo y polenta cremosa (vegetariano)",
      price: 19,
    },
  ],
};

export const DESSERTS: MenuSection = {
  title: "Postres",
  dishes: [
    {
      name: "Crème brûlée",
      description: "Vainilla y azúcar caramelizada",
      price: 9,
    },
    {
      name: "Tarta Tatin",
      description: "Manzana caramelizada y crema fresca",
      price: 10,
    },
    {
      name: "Mousse de chocolate",
      description: "Chocolate negro y flor de sal",
      price: 9,
    },
    {
      name: "Tabla de quesos",
      description: "Tres quesos franceses y pan",
      price: 13,
    },
  ],
};
