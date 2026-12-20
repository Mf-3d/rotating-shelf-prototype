import {
  createPortal,
  useFrame,
  useLoader,
  useThree,
} from "@react-three/fiber";
import * as THREE from "three";

import { products } from "../data/products";
import { shelfSlots } from "../data/shelfSlots";
import { createShelfLayout } from "../domain/shelf/ShelfLayout";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import { gltfLoader } from "../infrastructure/models/createGLTFLoader";
import { useMemo, useRef } from "react";
import { clone as skeletonClone } from "three/addons/utils/SkeletonUtils.js";
import { useNavigate } from "react-router";

type ShelfProductsProps = {
  parent: THREE.Object3D;
  bone: THREE.Bone;
};

type ProductInstanceProps = {
  scene: THREE.Object3D;
  slot: ShelfSlot;
  bone: THREE.Bone;
  camera: THREE.Camera;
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

const FADE_SPEED = 8;
const FRONT_BRIGHTNESS = 1.0;
const BACK_BRIGHTNESS = 0.2;

function createOutlineMaterial() {
  return new THREE.MeshBasicMaterial({
    color: "#35D9FF",
    side: THREE.BackSide,
    depthWrite: false,
  });
}

function createOutlineMesh(mesh: THREE.Mesh) {
  const outline = mesh.clone();

  outline.material = createOutlineMaterial();
  outline.scale.multiplyScalar(1.03);

  return outline;
}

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

function cloneMaterials(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;

    if (Array.isArray(object.material)) {
      object.material = object.material.map((material) => material.clone());
    } else {
      object.material = object.material.clone();
    }
  });
}

function setProductBrightness(
  colors: Map<THREE.Material, THREE.Color>,
  brightness: number,
) {
  for (const [material, originalColor] of colors) {
    if (!("color" in material)) continue;

    (material as THREE.MeshStandardMaterial).color
      .copy(originalColor)
      .multiplyScalar(brightness);
  }
}

function getOriginalColors(root: THREE.Object3D) {
  const colors = new Map<THREE.Material, THREE.Color>();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;

    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];

    for (const material of materials) {
      if ("color" in material) {
        colors.set(
          material,
          (material as THREE.MeshStandardMaterial).color.clone(),
        );
      }
    }
  });

  return colors;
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
            bone={bone}
            camera={camera}
          />
        ) : (
          <RegularProduct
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
            bone={bone}
            camera={camera}
          />
        ),
      )}
    </>,
    parent,
  );
}

function RegularProduct({
  scene,
  slot,
  onPointerOver,
  onPointerOut,
  onClick,
  bone,
  camera,
}: ProductInstanceProps) {
  const { clonedScene, originalColors } = useMemo(() => {
    const cloned = scene.clone(true);
    cloneMaterials(cloned);

    return {
      clonedScene: cloned,
      originalColors: getOriginalColors(cloned),
    };
  }, [scene]);

  const brightness = useRef(FRONT_BRIGHTNESS);

  useFrame((_, delta) => {
    const targetBrightness = isInFront(bone, camera, slot.position)
      ? FRONT_BRIGHTNESS
      : BACK_BRIGHTNESS;

    brightness.current = THREE.MathUtils.damp(
      brightness.current,
      targetBrightness,
      FADE_SPEED,
      delta,
    );

    setProductBrightness(originalColors, brightness.current);
  });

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

function SkinnedProduct({
  scene,
  slot,
  onPointerOver,
  onPointerOut,
  onClick,
  bone,
  camera,
}: ProductInstanceProps) {
  const { clonedScene, originalColors } = useMemo(() => {
    const cloned = skeletonClone(scene);
    cloneMaterials(cloned);

    return {
      clonedScene: cloned,
      originalColors: getOriginalColors(cloned),
    };
  }, [scene]);

  const brightness = useRef(FRONT_BRIGHTNESS);

  useFrame((_, delta) => {
    const targetBrightness = isInFront(bone, camera, slot.position)
      ? FRONT_BRIGHTNESS
      : BACK_BRIGHTNESS;

    brightness.current = THREE.MathUtils.damp(
      brightness.current,
      targetBrightness,
      FADE_SPEED,
      delta,
    );

    setProductBrightness(originalColors, brightness.current);
  });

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

function ProductOutline({ scene }: { scene: THREE.Object3D }) {
  const outlineScene = useMemo(() => {
    const outline = new THREE.Group();

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      outline.add(createOutlineMesh(object));
    });

    return outline;
  }, [scene]);

  return <primitive object={outlineScene} />;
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
