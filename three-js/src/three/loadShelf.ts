import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type LoadShelfOptions = {
  scene: THREE.Scene;
  loader: GLTFLoader;
};

export function loadShelf({
  scene,
  loader,
}: LoadShelfOptions): Promise<THREE.Bone> {
  return new Promise((resolve, reject) => {
    loader.load(
      "/models/shelf.glb",
      (gltf) => {
        const shelvesBone = gltf.scene.getObjectByName("Shelves");

        if (!(shelvesBone instanceof THREE.Bone)) {
          reject(new Error("Shelves bone not found"));
          return;
        }

        scene.add(gltf.scene);
        resolve(shelvesBone);
      },
      undefined,
      reject,
    );
  });
}