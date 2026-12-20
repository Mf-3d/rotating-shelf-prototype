import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

type ShelfAnimationProps = {
  bone: THREE.Bone;
};

export function ShelfAnimation({ bone }: ShelfAnimationProps) {
  const boneRef = useRef(bone);

  useFrame((_, delta) => {
    boneRef.current.rotation.y += delta * 0.3;
  });

  return null;
}
