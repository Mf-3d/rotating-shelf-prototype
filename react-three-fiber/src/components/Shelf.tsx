import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { ShelfAnimation } from "./ShelfAnimation";
import { ShelfProducts } from "./ShelfProducts";
import { gltfLoader } from "../infrastructure/models/createGLTFLoader";

export function Shelf() {
  const gltf = useLoader(
    gltfLoader,
    `${import.meta.env.BASE_URL}models/shelf.glb`,
  );

  const shelvesBone = useMemo(() => {
    const bone = gltf.scene.getObjectByName("Shelves");

    if (!(bone instanceof THREE.Bone)) {
      throw new Error("Shelves bone not found");
    }

    return bone;
  }, [gltf.scene]);

  const pole = useMemo(() => {
    const mesh = gltf.scene.getObjectByName("pole");

    if (!(mesh instanceof THREE.Mesh)) {
      throw new Error("Shelf pole mesh not found");
    }

    return mesh;
  }, [gltf.scene]);

  return (
    <>
      <primitive
        object={gltf.scene}
        onClick={(event: {
          object: THREE.Mesh;
          stopPropagation: () => void;
          eventObject: { name: string };
        }) => {
          if (event.object === pole) {
            event.stopPropagation();
          }
        }}
      />

      <ShelfProducts parent={shelvesBone} bone={shelvesBone} />

      <ShelfAnimation bone={shelvesBone} />
    </>
  );
}
