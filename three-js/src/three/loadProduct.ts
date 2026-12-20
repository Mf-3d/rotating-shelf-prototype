import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

type LoadProductOptions = {
  loader: GLTFLoader;
  parent: THREE.Object3D;
  position?: THREE.Vector3;
};

export function loadProduct({
  loader,
  parent,
  position = new THREE.Vector3(),
}: LoadProductOptions): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    loader.load(
      "/models/cardboard-box.glb",
      (gltf) => {
        const product = gltf.scene;
        product.position.copy(position);

        parent.add(product);
        resolve(product);
      },
      undefined,
      reject,
    );
  });
}