import type { Exhibit } from "../../../../shared/domain/exhibits/Exhibit";
import type { ShelfSlot } from "./ShelfSlot";

export type ExhibitPlacement = {
  exhibit: Exhibit;
  slots: ShelfSlot[];
};

export function createShelfLayout(
  exhibits: Exhibit[],
  slots: ShelfSlot[],
): ExhibitPlacement[] {
  return exhibits.map((exhibit) => ({
    exhibit,
    slots: slots.filter((slot) => slot.productId === exhibit.id),
  }));
}