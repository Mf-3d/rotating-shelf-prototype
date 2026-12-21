import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

type ShelfAnimationProps = {
  bone: THREE.Bone;
};

const ROTATION_AMOUNT = Math.PI / 12;
const ROTATION_DURATION = 2.5;

export function ShelfAnimation({ bone }: ShelfAnimationProps) {
  const boneRef = useRef(bone);
  const elapsed = useRef(0);
  const startRotation = useRef(bone.rotation.y);

  useFrame((_, delta) => {
    if (elapsed.current >= ROTATION_DURATION) return;

    elapsed.current = Math.min(elapsed.current + delta, ROTATION_DURATION);

    const progress = elapsed.current / ROTATION_DURATION;
    const eased = 1 - Math.pow(1 - progress, 3);

    boneRef.current.rotation.y =
      startRotation.current + ROTATION_AMOUNT * eased;
  });

  return null;
}
