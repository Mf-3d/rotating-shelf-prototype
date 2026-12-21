import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadShelfData } from "./loadShelfData";

describe("loadShelfData", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("商品データと棚配置データを読み込める", async () => {
    const products = [
      {
        id: "cliibot",
        name: "Cliibot",
        model: "models/blue-robot.glb",
      },
    ];

    const shelfSlots = [
      {
        id: "slot-01",
        productId: "cliibot",
        position: [0, 0, 0],
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => products,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => shelfSlots,
        }),
    );

    const result = await loadShelfData();

    expect(result.products).toEqual([
      {
        ...products[0],
        model: `${import.meta.env.BASE_URL}models/blue-robot.glb`,
      },
    ]);

    expect(result.shelfSlots).toEqual(shelfSlots);
  });

  it("存在しない商品IDを参照する棚配置は拒否する", async () => {
    const products = [
      {
        id: "cliibot",
        name: "Cliibot",
        model: "models/blue-robot.glb",
      },
    ];

    const shelfSlots = [
      {
        id: "slot-01",
        productId: "unknown-product",
        position: [0, 0, 0],
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => products,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => shelfSlots,
        }),
    );

    await expect(loadShelfData()).rejects.toThrow(
      "Shelf slots reference unknown products: slot-01 -> unknown-product",
    );
  });

  it("棚配置データの取得に失敗した場合はエラーになる", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [],
        })
        .mockResolvedValueOnce({
          ok: false,
          json: async () => [],
        }),
    );

    await expect(loadShelfData()).rejects.toThrow("Failed to load shelf data");
  });
});
