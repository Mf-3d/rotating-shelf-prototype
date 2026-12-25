import { describe, expect, it } from "vitest";
import { createShelfLayout } from "./ShelfLayout";
import type { ShelfSlot } from "./ShelfSlot";
import type { Exhibit } from "../../../../shared/domain/exhibits/Exhibit";

describe("createShelfLayout", () => {
  const exhibits: Exhibit[] = [
    {
      id: "product-a",
      title: "Product A",
      iconPath: "assets/images/product-a.png",
      models: { rotatingShelf: "/models/a.glb" },
    },
    {
      id: "product-b",
      title: "Product B",
      iconPath: "assets/images/product-b.png",
      models: { rotatingShelf: "/models/b.glb" },
    },
  ];

  const slots: ShelfSlot[] = [
    {
      id: "slot-01",
      productId: "product-a",
      position: [0.5, 0.5, 0],
    },
    {
      id: "slot-02",
      productId: "product-b",
      position: [-0.5, 0.5, 0],
    },
    {
      id: "slot-03",
      productId: "product-a",
      position: [0, 1.5, 0],
    },
  ];

  it("商品ごとに対応するスロットをまとめる", () => {
    const result = createShelfLayout(exhibits, slots);

    expect(result).toEqual([
      {
        exhibit: exhibits[0],
        slots: [slots[0], slots[2]],
      },
      {
        exhibit: exhibits[1],
        slots: [slots[1]],
      },
    ]);
  });

  it("対応するスロットがない商品も含める", () => {
    const result = createShelfLayout(
      [
        ...exhibits,
        {
          id: "product-c",
          title: "Product C",
          iconPath: "assets/images/product-c.png",
          models: { rotatingShelf: "/models/c.glb" },
        },
      ],
      slots,
    );

    expect(result[2]).toEqual({
      exhibit: {
        id: "product-c",
        title: "Product C",
        iconPath: "assets/images/product-c.png",
        models: { rotatingShelf: "/models/c.glb" },
      },
      slots: [],
    });
  });

  it("商品がない場合は空配列を返す", () => {
    expect(createShelfLayout([], slots)).toEqual([]);
  });

  it("スロットがない場合は各商品のスロットが空になる", () => {
    const result = createShelfLayout(exhibits, []);

    expect(result).toEqual([
      { exhibit: exhibits[0], slots: [] },
      { exhibit: exhibits[1], slots: [] },
    ]);
  });

  it("回転情報を含むスロットを保持する", () => {
    const rotatedSlots: ShelfSlot[] = [
      {
        id: "slot-rotated",
        productId: "product-a",
        position: [0, 0.5, 0],
        rotation: [0, Math.PI / 2, 0],
      },
    ];

    const result = createShelfLayout(exhibits, rotatedSlots);

    expect(result[0].slots).toEqual(rotatedSlots);
  });
});
