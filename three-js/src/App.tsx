import { useEffect, useRef } from "react";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { animate } from "./three/animate";
import { createScene } from "./three/createScene";
import { createLights } from "./three/createLights";
import { loadShelf } from "./three/loadShelf";
import * as THREE from "three";
import { loadProduct } from "./three/loadProduct";

function App() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const { scene, camera, renderer } = createScene({
      container,
    });

    createLights(scene);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
    );

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    async function initialize() {
      try {
        const shelvesBone = await loadShelf({
          scene,
          loader,
        });

        const productGroup = new THREE.Group();
        productGroup.position.set(0.5, 0.5, 0);
        shelvesBone.add(productGroup);

        await loadProduct({
          loader,
          parent: productGroup,
        });
      } catch (error) {
        console.error("Failed to initialize shelf:", error);
      }
    }

    initialize();

    const stopAnimation = animate({
      renderer,
      scene,
      camera,
    });

    return () => {
      stopAnimation();
      renderer.dispose();
      dracoLoader.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={containerRef} style={{ width: "100%", height: "100vh" }} />;
}

export default App;
