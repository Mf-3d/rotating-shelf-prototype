import { Route, Routes, useParams } from "react-router";
import { Canvas } from "@react-three/fiber";
import { Shelf } from "./components/Shelf";

function ProductDetail() {
  const { productId } = useParams();

  return <div>Product: {productId}</div>;
}

function Home() {
  return (
    <Canvas
      camera={{
        position: [0, 5.5, 10],
        fov: 45,
        near: 0.1,
        far: 1000,
      }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1.8, 0);
      }}
      style={{
        width: "100%",
        height: "100vh",
      }}
    >
      <color attach="background" args={["#f0f0f0"]} />
      <ambientLight intensity={2} />
      <directionalLight position={[5, 10, 7]} intensity={2} />
      <Shelf />
    </Canvas>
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
