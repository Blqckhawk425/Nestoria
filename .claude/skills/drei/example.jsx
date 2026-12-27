import { createRoot } from "react-dom/client";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, MeshReflectorMaterial, OrbitControls, PerspectiveCamera } from "@react-three/drei";

function Scene() {
  return (
    <Canvas dpr={[1, 2]} onCreated={() => setTimeout(() => (window.ready = true), 3000)}>
      <color attach="background" args={["#101318"]} />
      <PerspectiveCamera makeDefault position={[0, 1.6, 6]} fov={40} />
      {/* Own lights, because preset="city" and friends download an HDR from another site */}
      <Environment resolution={128}>
        <Lightformer intensity={4} position={[0, 4, 3]} scale={[6, 2, 1]} />
        <Lightformer intensity={2} color="#6ea8ff" position={[-4, 1, 0]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <Float speed={2}><mesh position={[0, 1.2, 0]}><torusKnotGeometry args={[0.6, 0.2, 160, 24]} /><meshStandardMaterial color="#ff8a3d" metalness={0.6} roughness={0.2} /></mesh></Float>
      <mesh rotation-x={-Math.PI / 2}><planeGeometry args={[20, 20]} /><MeshReflectorMaterial resolution={512} mirror={0.6} blur={[200, 60]} mixStrength={3} color="#20242c" metalness={0.5} roughness={0.8} /></mesh>
      <ContactShadows opacity={0.5} blur={2} /><OrbitControls />
    </Canvas>
  );
}
createRoot(document.getElementById("root")).render(<Scene />);
