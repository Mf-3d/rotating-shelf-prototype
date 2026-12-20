import type { Product } from "../domain/products/Product";

export const products: Product[] = [
  {
    id: "cardboard-box",
    model: `${import.meta.env.BASE_URL}models/cardboard-box.glb`,
  },
  {
    id: "blue-robot",
    model: `${import.meta.env.BASE_URL}models/blue-robot.glb`,
  },
];