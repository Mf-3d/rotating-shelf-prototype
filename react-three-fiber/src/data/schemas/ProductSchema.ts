import { z } from "zod";
import type { Product } from "../../domain/products/Product";

export const ProductSchema: z.ZodType<Product> = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  model: z.string().min(1),
});

export const ProductsSchema = z.array(ProductSchema);