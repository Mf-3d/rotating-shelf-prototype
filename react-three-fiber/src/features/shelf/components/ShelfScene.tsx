import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Shelf } from "./Shelf";
import { RetroRenderer } from "../../../shared/components/RetroRenderer";
import { CheckerboardGround } from "../../../shared/components/CheckerboardGround";
import { useState } from "react";
import type { ShelfSlot } from "../domain/shelf/ShelfSlot";
import type { Exhibit } from "../../../shared/domain/exhibits/Exhibit";

type ShelfSceneProps = {
  exhibits: Exhibit[];
  shelfSlots: ShelfSlot[];
};

export function ShelfScene({
  exhibits,
  shelfSlots,
}: ShelfSceneProps): React.JSX.Element {
  const [tappedProductId, setTappedProductId] = useState<string | null>(null);

  return (
    <Canvas
      shadows
      dpr={0.9}
      gl={{
        antialias: false,
        toneMapping: THREE.NoToneMapping,
      }}
      camera={{
        position: [0, 4.8, 6],
        fov: 45,
        near: 0.1,
        far: 1000,
      }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 2.8, 0);
      }}
      onPointerMissed={() => {
        setTappedProductId(null);
      }}
      style={{
        width: "100%",
        height: "95vh",
        touchAction: "none",
      }}
    >
      <color attach="background" args={["#f0f0f0"]} />
      <fog attach="fog" args={["#f0f0f0", 7, 18]} />

      <ambientLight intensity={1.2} />
      <directionalLight
        position={[5, 10, 7]}
        intensity={1.5}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />

      <CheckerboardGround />

      <Shelf
        exhibits={exhibits}
        slots={shelfSlots}
        tappedProductId={tappedProductId}
        onProductTap={setTappedProductId}
        onProductSelect={(productId) => {
          console.log("Selected:", productId);
        }}
      />

      <RetroRenderer />
    </Canvas>
  );
}
