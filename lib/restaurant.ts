export const RESTAURANT_PHONE = "01 99 00 12 34";
export const RESTAURANT_PHONE_LINK = "tel:+33199001234";
export const RESTAURANT_ADDRESS = {
  street: "12 rue de l’Exemple",
  city: "75000 Paris",
};
/** Búsqueda de la dirección en un mapa: cambia sola con la dirección. */
export const RESTAURANT_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Chez Lina, ${RESTAURANT_ADDRESS.street}, ${RESTAURANT_ADDRESS.city}`,
)}`;
