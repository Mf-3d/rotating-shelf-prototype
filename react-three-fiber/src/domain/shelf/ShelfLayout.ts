import type { Product } from "../products/Product";
import type { ShelfSlot } from "./ShelfSlot";

export type ProductPlacement = {
  product: Product;
  slots: ShelfSlot[];
};

export function createShelfLayout(
  products: Product[],
  slots: ShelfSlot[],
): ProductPlacement[] {
  return products.map((product) => ({
    product,
    slots: slots.filter((slot) => slot.productId === product.id),
  }));
}