import {
  createPortal,
  useFrame,
  useLoader,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import * as THREE from "three";

import { products } from "../data/products";
import { shelfSlots } from "../data/shelfSlots";
import { createShelfLayout } from "../domain/shelf/ShelfLayout";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import { gltfLoader } from "../infrastructure/models/createGLTFLoader";
import { useMemo, useRef, useState } from "react";
import { clone as skeletonClone } from "three/addons/utils/SkeletonUtils.js";
import { useNavigate } from "react-router";
import { ProductTooltip } from "./shelf/ProductTooltip";

type ShelfProductsProps = {
  parent: THREE.Object3D;
  bone: THREE.Bone;
};

type ProductInstanceProps = {
  scene: THREE.Object3D;
  slot: ShelfSlot;
  name: string;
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
  const material = new THREE.MeshBasicMaterial({
    color: "#35D9FF",
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
        #include <begin_vertex>
        transformed += normalize(normal) * 0.02;
      `,
    );
  };

  return material;
}

function createOutlineMesh(mesh: THREE.Mesh) {
  const outline = mesh.clone();

  outline.material = createOutlineMaterial();

  outline.raycast = () => {}; // レイキャスト対象から除外

  outline.renderOrder = 1;
  outline.frustumCulled = false;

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

  const product = products.find((item) => item.model === model);

  if (!product) {
    throw new Error(`Product not found: ${model}`);
  }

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
            name={product.name}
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
            name={product.name}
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
  name,
  onPointerOver,
  onPointerOut,
  onClick,
  bone,
  camera,
}: ProductInstanceProps) {
  const [isHovered, setIsHovered] = useState(false);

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

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setIsHovered(true);
    onPointerOver(event);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    const isStillOnProduct = event.intersections.some(
      (hit) => clonedScene.getObjectById(hit.object.id) !== undefined,
    );

    if (isStillOnProduct) return;

    setIsHovered(false);
    onPointerOut(event);
  };

  return (
    <>
      <primitive
        object={clonedScene}
        position={slot.position}
        rotation={slot.rotation ?? [0, 0, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={onClick}
      />

      {isHovered && isInFront(bone, camera, slot.position) && (
        <group position={slot.position} rotation={slot.rotation ?? [0, 0, 0]}>
          <ProductTooltip name={name} />
          <ProductOutline scene={clonedScene} />
        </group>
      )}
    </>
  );
}

function SkinnedProduct({
  scene,
  slot,
  name,
  onPointerOver,
  onPointerOut,
  onClick,
  bone,
  camera,
}: ProductInstanceProps) {
  const [isHovered, setIsHovered] = useState(false);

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

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    setIsHovered(true);
    onPointerOver(event);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    const isStillOnProduct = event.intersections.some(
      (hit) => clonedScene.getObjectById(hit.object.id) !== undefined,
    );

    if (isStillOnProduct) return;

    setIsHovered(false);
    onPointerOut(event);
  };

  return (
    <>
      <primitive
        object={clonedScene}
        position={slot.position}
        rotation={slot.rotation ?? [0, 0, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={onClick}
      />

      {isHovered && isInFront(bone, camera, slot.position) && (
        <group position={slot.position} rotation={slot.rotation ?? [0, 0, 0]}>
          <ProductTooltip name={name} />
          <ProductOutline scene={clonedScene} />
        </group>
      )}
    </>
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
