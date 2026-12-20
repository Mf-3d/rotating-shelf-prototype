import { createPortal, useLoader } from "@react-three/fiber";
import type * as THREE from "three";

import { products } from "../data/products";
import { shelfSlots } from "../data/shelfSlots";
import { createShelfLayout } from "../domain/shelf/ShelfLayout";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import { gltfLoader } from "../infrastructure/models/createGLTFLoader";
import { useMemo } from "react";
import { clone as skeletonClone } from "three/addons/utils/SkeletonUtils.js";
import { Clone } from "@react-three/drei";
import { useNavigate } from "react-router";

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
  const navigate = useNavigate();

  const isSkinned = useMemo(() => {
    let result = false;

    gltf.scene.traverse((object) => {
      if ((object as THREE.SkinnedMesh).isSkinnedMesh) {
        result = true;
      }
    });

    return result;
  }, [gltf.scene]);

  return createPortal(
    <>
      {slots.map((slot) =>
        isSkinned ? (
          <SkinnedProduct
            key={slot.id}
            scene={gltf.scene}
            slot={slot}
            onClick={() => navigate(`/products/${slot.productId}`)}
          />
        ) : (
          <Clone
            key={slot.id}
            object={gltf.scene}
            position={slot.position}
            rotation={slot.rotation ?? [0, 0, 0]}
            onPointerOver={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
            onClick={(event) => {
              event.stopPropagation();
              navigate(`/products/${slot.productId}`);
            }}
          />
        ),
      )}
    </>,
    parent,
  );
}

function SkinnedProduct({
  scene,
  slot,
  onClick,
}: {
  scene: THREE.Object3D;
  slot: ShelfSlot;
  onClick: () => void;
}) {
  const clonedScene = useMemo(() => skeletonClone(scene), [scene]);

  return (
    <primitive
      object={clonedScene}
      position={slot.position}
      rotation={slot.rotation ?? [0, 0, 0]}
      onClick={(event: { stopPropagation: () => void }) => {
        event.stopPropagation();
        onClick();
      }}
      onPointerOver={(event: { stopPropagation: () => void; }) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    />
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
