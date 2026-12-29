'use client';

import { useEffect, useRef, useState } from 'react';

interface ModelViewerProps {
  /** Public path of a .glb file that faces the front (+Z). */
  src: string;
  /** Flat picture shown while loading, and instead of the model if WebGL or the file fails. */
  poster: string;
  alt: string;
  className?: string;
}

/** A model that sways gently and can be turned by dragging. three.js is loaded on demand. */
export function ModelViewer({ src, poster, alt, className = '' }: ModelViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let cancelled = false;
    let dispose = () => {};

    const start = async () => {
      const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        import('three/examples/jsm/controls/OrbitControls.js'),
      ]);
      const { scene: model } = await new GLTFLoader().loadAsync(src);
      if (cancelled) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      mount.appendChild(renderer.domElement);

      // Centre the model and step back until its bounding sphere fits the view
      const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
      model.position.sub(sphere.center);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.z = (sphere.radius * 0.85) / Math.sin((camera.fov * Math.PI) / 360);
      const light = new THREE.DirectionalLight(0xffffff, 1.4);
      light.position.set(2, 3, 4);
      scene.add(model, light, new THREE.AmbientLight(0xffffff, 1.9));

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = true;
      renderer.domElement.style.touchAction = 'pan-y'; // a vertical swipe still scrolls the page

      const observer = new ResizeObserver(() => {
        renderer.setSize(mount.clientWidth, mount.clientHeight, false);
        camera.aspect = mount.clientWidth / (mount.clientHeight || 1);
        camera.updateProjectionMatrix();
      });
      observer.observe(mount);
      renderer.domElement.className = 'h-full w-full';

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      renderer.setAnimationLoop((time) => {
        if (!still) model.rotation.y = Math.sin(time / 1600) * 0.45;
        controls.update();
        renderer.render(scene, camera);
      });
      setReady(true);

      dispose = () => {
        renderer.setAnimationLoop(null);
        observer.disconnect();
        controls.dispose();
        model.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.geometry.dispose();
            node.material.dispose();
          }
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    };
    start().catch(() => {}); // the poster stays

    return () => {
      cancelled = true;
      dispose();
    };
  }, [src]);

  return (
    <div ref={mountRef} role="img" aria-label={alt} className={`relative aspect-square select-none cursor-grab active:cursor-grabbing ${className}`}>
      {/* Static export serves the poster from public/, so a plain img is used */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!ready && <img src={poster} alt="" className="absolute inset-0 h-full w-full p-4" />}
    </div>
  );
}
