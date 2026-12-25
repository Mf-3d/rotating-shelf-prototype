import { useEffect, useState } from "react";
import type { Exhibit } from "../../../shared/domain/exhibits/Exhibit";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import { loadShelfData } from "../data/loadShelfData";

export function useShelfData() {
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const [shelfSlots, setShelfSlots] = useState<ShelfSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await loadShelfData();

        setExhibits(data.exhibits);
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
    exhibits,
    shelfSlots,
    isLoading,
    error,
  };
}
