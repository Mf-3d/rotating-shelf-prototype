import { Canvas } from "@react-three/fiber";

function App() {
  return (
    <Canvas
      camera={{
        position: [0, 3, 8],
        fov: 45,
      }}
      style={{
        width: "100%",
        height: "100vh",
      }}
    >
      <color attach="background" args={["#f0f0f0"]} />
      <ambientLight intensity={2} />
      <directionalLight
        position={[5, 10, 7]}
        intensity={2}
      />
    </Canvas>
  );
}

export default App;