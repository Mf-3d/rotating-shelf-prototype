import { describe, expect, it } from "vitest";
import { ProductSchema } from "./ProductSchema";

describe("ProductSchema", () => {
  it("正しい商品データを受け入れる", () => {
    const product = {
      id: "cliibot",
      name: "Cliibot",
      model: "models/blue-robot.glb",
    };

    expect(ProductSchema.parse(product)).toEqual(product);
  });

  it("idが空文字列の場合は拒否する", () => {
    const product = {
      id: "",
      name: "Cliibot",
      model: "models/blue-robot.glb",
    };

    expect(() => ProductSchema.parse(product)).toThrow();
  });

  it("必須項目が欠けている場合は拒否する", () => {
    const product = {
      id: "cliibot",
      name: "Cliibot",
    };

    expect(() => ProductSchema.parse(product)).toThrow();
  });
});