import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadShelfData } from "./loadShelfData";
import type { Exhibit } from "../../../shared/domain/exhibits/Exhibit";

describe("loadShelfData", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("商品データと棚配置データを読み込める", async () => {
    const exhibits = [
      {
        id: "cliibot",
        title: "Cliibot",
        iconPath: "assets/images/cliibot.png",
        models: {
          rotatingShelf: "assets/models/blue-robot.glb",
        },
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
          json: async () => exhibits,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => shelfSlots,
        }),
    );

    const result = await loadShelfData();

    expect(result.exhibits).toEqual(exhibits);

    expect(result.shelfSlots).toEqual(shelfSlots);
  });

  it("存在しない商品IDを参照する棚配置は拒否する", async () => {
    const exhibits: Exhibit[] = [
      {
        id: "cliibot",
        title: "Cliibot",
        iconPath: "assets/images/cliibot.png",
        models: { rotatingShelf: "models/blue-robot.glb" },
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
          json: async () => exhibits,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => shelfSlots,
        }),
    );

    await expect(loadShelfData()).rejects.toThrow(
      "Shelf slots reference unknown exhibits: slot-01 -> unknown-product",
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
