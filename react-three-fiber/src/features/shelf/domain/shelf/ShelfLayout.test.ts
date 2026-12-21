import { describe, expect, it } from "vitest";
import { createShelfLayout } from "./ShelfLayout";
import type { Product } from "../products/Product";
import type { ShelfSlot } from "./ShelfSlot";

describe("createShelfLayout", () => {
  const products: Product[] = [
    { id: "product-a", name: "Product A", model: "/models/a.glb" },
    { id: "product-b", name: "Product B", model: "/models/b.glb" },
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
    const result = createShelfLayout(products, slots);

    expect(result).toEqual([
      {
        product: products[0],
        slots: [slots[0], slots[2]],
      },
      {
        product: products[1],
        slots: [slots[1]],
      },
    ]);
  });

  it("対応するスロットがない商品も含める", () => {
    const result = createShelfLayout(
      [...products, { id: "product-c", name: "Product C", model: "/models/c.glb" }],
      slots,
    );

    expect(result[2]).toEqual({
      product: { id: "product-c", name: "Product C", model: "/models/c.glb" },
      slots: [],
    });
  });

  it("商品がない場合は空配列を返す", () => {
    expect(createShelfLayout([], slots)).toEqual([]);
  });

  it("スロットがない場合は各商品のスロットが空になる", () => {
    const result = createShelfLayout(products, []);

    expect(result).toEqual([
      { product: products[0], slots: [] },
      { product: products[1], slots: [] },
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

    const result = createShelfLayout(products, rotatedSlots);

    expect(result[0].slots).toEqual(rotatedSlots);
  });
});
