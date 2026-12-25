import { ExhibitsSchema } from "../../../shared/domain/exhibits/ExhibitSchema";
import { ShelfSlotsSchema } from "./schemas/ShelfSlotSchema";
import exhibitsData from "../../../shared/data/exhibits.json";

export async function loadShelfData() {
  const shelfSlotsResponse = await fetch(
    `${import.meta.env.BASE_URL}data/shelf-slots.json`,
  );

  if (!shelfSlotsResponse.ok) {
    throw new Error("Failed to load shelf data");
  }

  const allExhibits = ExhibitsSchema.parse(exhibitsData);

const exhibits = allExhibits.filter(
  (exhibit) => exhibit.models.rotatingShelf,
);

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
