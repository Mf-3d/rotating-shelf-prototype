import { z } from "zod";
import type { Exhibit } from "./Exhibit";

export const ExhibitSchema: z.ZodType<Exhibit> = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(["application", "mmd", "game", "library"]).optional(),
  iconPath: z.string().min(1),
  models: z.object({
    rotatingShelf: z.string().min(1).optional(),
    gallery: z.string().min(1).optional(),
    detail: z.string().min(1).optional(),
  }),
});

export const ExhibitsSchema = z.array(ExhibitSchema);