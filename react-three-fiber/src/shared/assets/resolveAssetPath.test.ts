import { describe, expect, it } from "vitest";
import { resolveAssetPath } from "./resolveAssetPath";

describe("resolveAssetPath", () => {
  it("アセットの相対パスにBASE_URLを付与する", () => {
    expect(resolveAssetPath("assets/models/test.glb")).toBe(
      `${import.meta.env.BASE_URL}assets/models/test.glb`,
    );
  });

  it("先頭にスラッシュがあるパスも解決できる", () => {
    expect(resolveAssetPath("/assets/images/test.png")).toBe(
      `${import.meta.env.BASE_URL}assets/images/test.png`,
    );
  });

  it("音声ファイルのパスも解決できる", () => {
    expect(resolveAssetPath("assets/sounds/test.ogg")).toBe(
      `${import.meta.env.BASE_URL}assets/sounds/test.ogg`,
    );
  });
});