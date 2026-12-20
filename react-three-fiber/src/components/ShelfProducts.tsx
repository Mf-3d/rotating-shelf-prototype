import { Clone } from "@react-three/drei";
import { createPortal, useLoader } from "@react-three/fiber";
import type * as THREE from "three";

import { products } from "../data/products";
import { shelfSlots } from "../data/shelfSlots";
import { createShelfLayout } from "../domain/shelf/ShelfLayout";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import { gltfLoader } from "../infrastructure/models/createGLTFLoader";
import { useEffect, useRef } from "react";
import { clone as skeletonClone } from "three/addons/utils/SkeletonUtils.js";

type ShelfProductsProps = {
  parent: THREE.Object3D;
};

type ProductModelProps = {
  model: string;
  slots: ShelfSlot[];
  parent: THREE.Object3D;
};

function ProductModel({ model, slots, parent }: ProductModelProps) {
  const gltf = useLoader(gltfLoader, model);

  const cloneRefs = useRef<(THREE.Object3D | null)[]>([]);

  useEffect(() => {
    gltf.scene.traverse((object) => {
      console.log({
        name: object.name,
        type: object.type,
        isMesh: (object as THREE.Mesh).isMesh,
        isSkinnedMesh: (object as THREE.SkinnedMesh).isSkinnedMesh,
      });
    });
  }, [gltf.scene]);
  return createPortal(
    <>
      {slots.map((slot, index) => (
        <Clone
          ref={(object) => {
            cloneRefs.current[index] = object;
          }}
          key={slot.id}
          object={gltf.scene}
          position={slot.position}
          rotation={slot.rotation ?? [0, 0, 0]}
        />
      ))}
    </>,
    parent,
  );
}

export function ShelfProducts({ parent }: ShelfProductsProps) {
  const layout = createShelfLayout(products, shelfSlots);

  return (
    <>
      {layout.map(({ product, slots }) => (
        <ProductModel
          key={product.id}
          model={product.model}
          slots={slots}
          parent={parent}
        />
      ))}
    </>
  );
}
