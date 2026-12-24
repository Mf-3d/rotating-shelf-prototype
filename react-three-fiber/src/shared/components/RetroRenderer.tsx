import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

export function RetroRenderer(): React.JSX.Element | null {
  const { size, gl, scene, camera } = useThree();

  const frameInterval = 1 / 30;
  const elapsedTime = useRef(0);
  const renderTarget = useRef<THREE.WebGLRenderTarget | null>(null);
  const outputScene = useRef(new THREE.Scene());
  const outputCamera = useRef(new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));

  // RenderTargetと出力用Planeの生成・破棄
  useEffect(() => {
    const scene = outputScene.current;

    const target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.MeshBasicMaterial({
      map: target.texture,
    });

    const plane = new THREE.Mesh(geometry, material);

    renderTarget.current = target;
    scene.add(plane);

    return () => {
      scene.remove(plane);

      geometry.dispose();
      material.dispose();
      target.dispose();

      renderTarget.current = null;
    };
  }, []);

  // サイズ変更時はRenderTargetを再利用
  useEffect(() => {
    renderTarget.current?.setSize(
      Math.max(1, Math.floor(size.width * 0.85)),
      Math.max(1, Math.floor(size.height * 0.85)),
    );
  }, [size.width, size.height]);

  // 低解像度描画と画面への出力
  useFrame((_, delta) => {
    elapsedTime.current += delta;

    if (elapsedTime.current < frameInterval) {
      return;
    }

    elapsedTime.current %= frameInterval;

    const target = renderTarget.current;

    if (target === null) return;

    gl.setRenderTarget(target);

    try {
      gl.render(scene, camera);
    } finally {
      gl.setRenderTarget(null);
    }

    gl.render(outputScene.current, outputCamera.current);
  }, 1);

  return null;
}