import * as THREE from "three";
import { useEffect, useMemo } from "react";

export function CheckerboardGround() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;

    const context = canvas.getContext("2d");

    if (context === null) {
      throw new Error("Failed to create checkerboard texture");
    }

    context.fillStyle = "#e8e8e8";
    context.fillRect(0, 0, 64, 64);

    context.fillStyle = "#a0a0a0";
    context.fillRect(0, 0, 32, 32);
    context.fillRect(32, 32, 32, 32);

    const checkerTexture = new THREE.CanvasTexture(canvas);

    checkerTexture.colorSpace = THREE.SRGBColorSpace;
    checkerTexture.wrapS = THREE.RepeatWrapping;
    checkerTexture.wrapT = THREE.RepeatWrapping;
    checkerTexture.repeat.set(10, 10);

    return checkerTexture;
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial map={texture} />
    </mesh>
  );
}