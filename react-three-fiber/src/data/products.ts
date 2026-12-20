import type { Product } from "../domain/products/Product";

export const products: Product[] = [
  {
    id: "cardboard-box",
    name: "Cardboard Box",
    model: `${import.meta.env.BASE_URL}models/cardboard-box.glb`,
  },
  {
    id: "cliibot",
    name: "Cliibot",
    model: `${import.meta.env.BASE_URL}models/blue-robot.glb`,
  },
];