import * as THREE from "three";
import { useEffect, useMemo } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";

type CheckerboardGroundProps = {
  size?: number;
};

export function CheckerboardGround({ size = 60 }: CheckerboardGroundProps): React.JSX.Element {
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
    checkerTexture.repeat.set(size / 3, size / 3);

    return checkerTexture;
  }, [size]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <MeshReflectorMaterial
        map={texture}
        mirror={0.5}
        mixStrength={0.8}
        blur={[300, 100]}
        resolution={512}
        mixBlur={1}
        roughness={0.8}
        depthScale={0}
      />
    </mesh>
  );
}
