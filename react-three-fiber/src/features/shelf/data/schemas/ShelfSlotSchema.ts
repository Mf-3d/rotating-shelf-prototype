import { z } from "zod";
import type { ShelfSlot } from "../../domain/shelf/ShelfSlot";

export const ShelfSlotSchema: z.ZodType<ShelfSlot> = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  position: z.tuple([z.number(), z.number(), z.number()]),
  rotation: z.tuple([z.number(), z.number(), z.number()]).optional(),
});

export const ShelfSlotsSchema = z.array(ShelfSlotSchema);
