import { useEffect, useState } from "react";
import type { Product } from "../domain/products/Product";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import { loadShelfData } from "../data/loadShelfData";

export function useShelfData() {
  const [products, setProducts] = useState<Product[]>([]);
  const [shelfSlots, setShelfSlots] = useState<ShelfSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await loadShelfData();

        setProducts(data.products);
        setShelfSlots(data.shelfSlots);
      } catch (error) {
        console.error(error);
        setError("棚データの読み込みに失敗しました。");
      } finally {
        setIsLoading(false);
      }
    }

    void loadData();
  }, []);

  return {
  products,
  shelfSlots,
  isLoading,
  error,
};
}
