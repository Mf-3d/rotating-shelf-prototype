import * as THREE from "three";

type AnimateOptions = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
};

export function animate({
  renderer,
  scene,
  camera,
}: AnimateOptions): () => void {
  let animationId = 0;

  const loop = () => {
    renderer.render(scene, camera);
    animationId = requestAnimationFrame(loop);
  };

  animationId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(animationId);
  };
}