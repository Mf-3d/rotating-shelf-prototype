import { Route, Routes, useParams } from "react-router";
import { Canvas } from "@react-three/fiber";
import { Shelf } from "./components/Shelf";
import { useState } from "react";
import { useShelfData } from "./hooks/useShelfData";
import { RetroRenderer } from "./components/RetroRenderer";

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
    <>
      <Canvas
        dpr={0.9}
        gl={{
          antialias: false,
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
        <ambientLight intensity={2} />
        <directionalLight position={[5, 10, 7]} intensity={2} />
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
    </>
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
