import type { Product } from "../domain/products/Product";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";

export async function loadShelfData() {
  const [productsResponse, shelfSlotsResponse] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/products.json`),
    fetch(`${import.meta.env.BASE_URL}data/shelf-slots.json`),
  ]);

  if (!productsResponse.ok || !shelfSlotsResponse.ok) {
    throw new Error("Failed to load shelf data");
  }

  const productsData: Product[] = await productsResponse.json();
  const shelfSlots: ShelfSlot[] = await shelfSlotsResponse.json();

  const products = productsData.map((product) => ({
    ...product,
    model: `${import.meta.env.BASE_URL}${product.model}`,
  }));

  return {
    products,
    shelfSlots,
  };
}
