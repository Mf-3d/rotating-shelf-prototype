import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { useMemo } from "react";
import { ShelfAnimation } from "./ShelfAnimation";

export function Shelf() {
  const gltf = useLoader(GLTFLoader, "/models/shelf.glb", (loader) => {
    const dracoLoader = new DRACOLoader();

    dracoLoader.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
    );

    loader.setDRACOLoader(dracoLoader);
  });

  const shelvesBone = useMemo(() => {
    const bone = gltf.scene.getObjectByName("Shelves");

    if (!(bone instanceof THREE.Bone)) {
      throw new Error("Shelves bone not found");
    }

    return bone;
  }, [gltf.scene]);

  const productGltf = useLoader(
    GLTFLoader,
    "/models/cardboard-box.glb",
    (loader) => {
      const dracoLoader = new DRACOLoader();

      dracoLoader.setDecoderPath(
        "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
      );

      loader.setDRACOLoader(dracoLoader);
    },
  );

  shelvesBone!.add(productGltf.scene);
  productGltf.scene.position.set(0.5, 0.5, 0);

  return (
    <>
      <primitive object={gltf.scene} />
      <primitive object={productGltf.scene} />

      <ShelfAnimation bone={shelvesBone} />
    </>
  );
}
