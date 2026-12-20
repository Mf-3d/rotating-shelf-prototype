import { createPortal, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";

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
  bone: THREE.Bone;
};

type SkinnedProductProps = {
  scene: THREE.Object3D;
  slot: ShelfSlot;
  onPointerOver: (event: { stopPropagation: () => void }) => void;
  onPointerOut: (event: { stopPropagation: () => void }) => void;
  onClick: (event: { stopPropagation: () => void }) => void;
};

type ProductModelProps = {
  model: string;
  slots: ShelfSlot[];
  parent: THREE.Object3D;
  bone: THREE.Bone;
};

function isInFront(
  bone: THREE.Bone,
  camera: THREE.Camera,
  position: [number, number, number],
) {
  const center = bone.getWorldPosition(new THREE.Vector3());
  const product = bone.localToWorld(new THREE.Vector3(...position));
  const cameraPosition = camera.getWorldPosition(new THREE.Vector3());

  const toProduct = product.sub(center);
  const toCamera = cameraPosition.sub(center);

  // 高さの違いは判定から除外
  toProduct.y = 0;
  toCamera.y = 0;

  return toProduct.dot(toCamera) > 0;
}

function ProductModel({ model, slots, parent, bone }: ProductModelProps) {
  const gltf = useLoader(gltfLoader, model);
  const navigate = useNavigate();

  const camera = useThree((state) => state.camera);

  const handleClick = (
    event: { stopPropagation: () => void },
    slot: ShelfSlot,
  ) => {
    event.stopPropagation();

    if (!isInFront(bone, camera, slot.position)) {
      return;
    }

    navigate(`/products/${slot.productId}`);
  };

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
            onPointerOver={(event) => {
              event.stopPropagation();

              if (isInFront(parent as THREE.Bone, camera, slot.position)) {
                document.body.style.cursor = "pointer";
              } else {
                document.body.style.cursor = "auto";
              }
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
            onClick={(event) => handleClick(event, slot)}
          />
        ) : (
          <Clone
            key={slot.id}
            object={gltf.scene}
            position={slot.position}
            rotation={slot.rotation ?? [0, 0, 0]}
            onPointerOver={(event) => {
              event.stopPropagation();

              if (isInFront(parent as THREE.Bone, camera, slot.position)) {
                document.body.style.cursor = "pointer";
              } else {
                document.body.style.cursor = "auto";
              }
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
            onClick={(event) => handleClick(event, slot)}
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
  onPointerOver,
  onPointerOut,
  onClick,
}: SkinnedProductProps) {
  const clonedScene = useMemo(() => skeletonClone(scene), [scene]);

  return (
    <primitive
      object={clonedScene}
      position={slot.position}
      rotation={slot.rotation ?? [0, 0, 0]}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
    />
  );
}

export function ShelfProducts({ parent, bone }: ShelfProductsProps) {
  const layout = createShelfLayout(products, shelfSlots);

  return (
    <>
      {layout.map(({ product, slots }) => (
        <ProductModel
          key={product.id}
          model={product.model}
          slots={slots}
          parent={parent}
          bone={bone}
        />
      ))}
    </>
  );
}
