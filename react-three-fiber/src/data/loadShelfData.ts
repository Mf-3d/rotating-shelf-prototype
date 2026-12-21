import { ProductsSchema } from "./schemas/ProductSchema";
import { ShelfSlotsSchema } from "./schemas/ShelfSlotSchema";

export async function loadShelfData() {
  const [productsResponse, shelfSlotsResponse] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/products.json`),
    fetch(`${import.meta.env.BASE_URL}data/shelf-slots.json`),
  ]);

  if (!productsResponse.ok || !shelfSlotsResponse.ok) {
    throw new Error("Failed to load shelf data");
  }

  const productsJson: unknown = await productsResponse.json();
  const productsData = ProductsSchema.parse(productsJson);

  const shelfSlotsJson: unknown = await shelfSlotsResponse.json();
  const shelfSlots = ShelfSlotsSchema.parse(shelfSlotsJson);

  const productIds = new Set(productsData.map((product) => product.id));

  const invalidSlots = shelfSlots.filter(
    (slot) => !productIds.has(slot.productId),
  );

  if (invalidSlots.length > 0) {
    throw new Error(
      `Shelf slots reference unknown products: ${invalidSlots
        .map(({ id, productId }) => `${id} -> ${productId}`)
        .join(", ")}`,
    );
  }

  const products = productsData.map((product) => ({
    ...product,
    model: `${import.meta.env.BASE_URL}${product.model}`,
  }));

  return {
    products,
    shelfSlots,
  };
}
