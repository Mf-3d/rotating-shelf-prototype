import * as THREE from "three";
import {
  useFrame,
  useLoader,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { ShelfAnimation } from "./ShelfAnimation";
import { ShelfProducts } from "./ShelfProducts";
import { gltfLoader } from "../infrastructure/models/createGLTFLoader";
import { ShelfSoundController } from "../infrastructure/audio/shelfSoundController";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import type { Product } from "../domain/products/Product";

type ShelfProps = {
  products: Product[];
  slots: ShelfSlot[];
  onProductSelect?: (productId: string) => void;
};

export function Shelf({
  products,
  slots,
  onProductSelect,
}: ShelfProps) {
  const dragState = useRef<{
    pointerId: number;
    previousX: number;
  } | null>(null);
  const angularVelocity = useRef(0);
  const soundController = useRef<ShelfSoundController | null>(null);

  useEffect(() => {
    const controller = new ShelfSoundController();
    soundController.current = controller;

    void controller
      .load(`${import.meta.env.BASE_URL}sounds/shelf-rotation.ogg`)
      .catch((error: unknown) => {
        console.error("Failed to load shelf sound:", error);
      });

    return () => {
      controller.dispose();
      soundController.current = null;
    };
  }, []);

  const gltf = useLoader(
    gltfLoader,
    `${import.meta.env.BASE_URL}models/shelf.glb`,
  );

  const gl = useThree((state) => state.gl);
  const canvas = gl.domElement;

  const shelvesBone = useMemo(() => {
    const bone = gltf.scene.getObjectByName("Shelves");

    if (!(bone instanceof THREE.Bone)) {
      throw new Error("Shelves bone not found");
    }

    return bone;
  }, [gltf.scene]);

  const shelvesBoneRef = useRef(shelvesBone);

  const pole = useMemo(() => {
    const mesh = gltf.scene.getObjectByName("pole");

    if (!(mesh instanceof THREE.Mesh)) {
      throw new Error("Shelf pole mesh not found");
    }

    return mesh;
  }, [gltf.scene]);

  const dragTargets = useMemo(() => {
    const names = ["pole", "shelves"];

    return names.map((name) => {
      const object = gltf.scene.getObjectByName(name);

      if (!(object instanceof THREE.Object3D)) {
        throw new Error(`Shelf object not found: ${name}`);
      }

      return object;
    });
  }, [gltf.scene]);

  const isDragTarget = (object: THREE.Object3D) => {
    let current: THREE.Object3D | null = object;

    while (current) {
      if (dragTargets.includes(current)) {
        return true;
      }

      current = current.parent;
    }

    return false;
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!isDragTarget(event.object)) return;

    event.stopPropagation();

    dragState.current = {
      pointerId: event.pointerId,
      previousX: event.clientX,
    };

    canvas.setPointerCapture(event.pointerId);

    void soundController.current?.play();
  };

  useFrame((_, delta) => {
    const velocity = angularVelocity.current;

    if (Math.abs(velocity) >= 0.0001) {
      void soundController.current?.play();
    }

    soundController.current?.setVolume(velocity);

    if (dragState.current !== null) return;

    if (Math.abs(velocity) < 0.0001) {
      angularVelocity.current = 0;
      soundController.current?.stop();
      return;
    }

    shelvesBoneRef.current.rotation.y += velocity;
    angularVelocity.current *= Math.exp(-3 * delta);
  });

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const state = dragState.current;

      if (state === null || state.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - state.previousX;
      state.previousX = event.clientX;

      const rotation = deltaX * 0.008;

      shelvesBoneRef.current.rotation.y += rotation;
      angularVelocity.current = rotation;
    };

    const finishDrag = (pointerId: number) => {
      if (dragState.current?.pointerId !== pointerId) return;

      dragState.current = null;

      if (canvas.hasPointerCapture(pointerId)) {
        canvas.releasePointerCapture(pointerId);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      finishDrag(event.pointerId);
    };

    const handlePointerCancel = (event: PointerEvent) => {
      finishDrag(event.pointerId);
    };

    const handleLostPointerCapture = (event: PointerEvent) => {
      if (dragState.current?.pointerId === event.pointerId) {
        dragState.current = null;
      }
    };

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerCancel);
    canvas.addEventListener("lostpointercapture", handleLostPointerCapture);

    return () => {
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerCancel);
      canvas.removeEventListener(
        "lostpointercapture",
        handleLostPointerCapture,
      );

      const state = dragState.current;

      if (state !== null) {
        if (canvas.hasPointerCapture(state.pointerId)) {
          canvas.releasePointerCapture(state.pointerId);
        }

        dragState.current = null;
      }
    };
  }, [canvas]);

  return (
    <>
      <primitive
        object={gltf.scene}
        onPointerDown={handlePointerDown}
        onClick={(event: {
          object: THREE.Mesh;
          stopPropagation: () => void;
        }) => {
          if (event.object === pole) {
            event.stopPropagation();
          }
        }}
      />

      <ShelfProducts
  parent={shelvesBone}
  bone={shelvesBone}
  products={products}
  slots={slots}
  onProductSelect={onProductSelect}
/>

      <ShelfAnimation bone={shelvesBone} />
    </>
  );
}
