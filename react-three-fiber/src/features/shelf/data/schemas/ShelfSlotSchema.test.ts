import { describe, expect, it } from "vitest";
import { ShelfSlotSchema } from "./ShelfSlotSchema";

describe("ShelfSlotSchema", () => {
  it("正しい棚配置データを受け入れる", () => {
    const slot = {
      id: "slot-01",
      productId: "cliibot",
      position: [0.5, 0.5, 0],
      rotation: [0, 1, 0],
    };

    expect(ShelfSlotSchema.parse(slot)).toEqual(slot);
  });

  it("rotationが省略されていても受け入れる", () => {
    const slot = {
      id: "slot-02",
      productId: "cliibot",
      position: [0, 1.75, 0.5],
    };

    expect(ShelfSlotSchema.parse(slot)).toEqual(slot);
  });

  it("positionの要素数が3でない場合は拒否する", () => {
    const slot = {
      id: "slot-03",
      productId: "cliibot",
      position: [0.5, 0.5],
    };

    expect(() => ShelfSlotSchema.parse(slot)).toThrow();
  });
});