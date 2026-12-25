import { ExhibitsSchema } from "../../../shared/domain/exhibits/ExhibitSchema";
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
  const exhibits = ExhibitsSchema.parse(productsJson);

  const shelfSlotsJson: unknown = await shelfSlotsResponse.json();
  const shelfSlots = ShelfSlotsSchema.parse(shelfSlotsJson);

  const exhibitIds = new Set(exhibits.map((exhibit) => exhibit.id));

  const invalidSlots = shelfSlots.filter(
    (slot) => !exhibitIds.has(slot.productId),
  );

  if (invalidSlots.length > 0) {
    throw new Error(
      `Shelf slots reference unknown exhibits: ${invalidSlots
        .map(({ id, productId }) => `${id} -> ${productId}`)
        .join(", ")}`,
    );
  }

  return {
    exhibits,
    shelfSlots,
  };
}
