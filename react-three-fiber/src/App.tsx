import * as THREE from "three";
import { Route, Routes, useParams } from "react-router";
import { Canvas } from "@react-three/fiber";
import { useState } from "react";
import { Shelf } from "./features/shelf";
import { useShelfData } from "./features/shelf";
import { RetroRenderer } from "./features/shelf/components/RetroRenderer";
import { CheckerboardGround } from "./features/shelf/components/CheckerboardGround";
import { AudioProvider } from "./shared/audio/AudioProvider";

function ProductDetail() {
  const { productId } = useParams();

  return <div>Product: {productId}</div>;
}

function Home() {
  const [tappedProductId, setTappedProductId] = useState<string | null>(null);

  const { products, shelfSlots, isLoading, error } = useShelfData();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  return (
    <AudioProvider>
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
          products={products}
          slots={shelfSlots}
          tappedProductId={tappedProductId}
          onProductTap={setTappedProductId}
          onProductSelect={(productId) => {
            console.log("Selected:", productId);
          }}
        />

        <RetroRenderer />
      </Canvas>
    </AudioProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/products/:productId" element={<ProductDetail />} />
      <Route path="*" element={<div>Not Found</div>} />
    </Routes>
  );
}
