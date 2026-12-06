import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

const UP = new THREE.Vector3(0, 1, 0);

/** A capsule stretched between two points. */
function Limb({ from, to, radius, material }) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const length = dir.length();
    return {
      position: a.clone().add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()),
      length,
    };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion} material={material}>
      <capsuleGeometry args={[radius, length, 8, 20]} />
    </mesh>
  );
}

// Joint positions (metres, feet at y = 0). The upper body hangs from the hips at y = 0.95.
const HIP_Y = 0.95;
const LEG = {
  hip: [0.095, 0.93, 0],
  knee: [0.1, 0.5, 0.018],
  ankle: [0.1, 0.1, 0],
};
const mirror = (p) => [-p[0], p[1], p[2]];
const ARM = {
  shoulder: [0, 0, 0],
  elbow: [0.03, -0.28, -0.012],
  wrist: [0.045, -0.54, 0.03],
  hand: [0.05, -0.645, 0.036],
};
const TORSO_PROFILE = [
  [0.0, 0.86],
  [0.125, 0.875],
  [0.158, 0.95],
  [0.146, 1.03],
  [0.134, 1.1],
  [0.148, 1.2],
  [0.172, 1.3],
  [0.178, 1.38],
  [0.163, 1.44],
  [0.118, 1.485],
  [0.055, 1.505],
  [0.0, 1.51],
].map(([x, y]) => new THREE.Vector2(x, y - HIP_Y));

function Arm({ side, material, armRef }) {
  const m = side < 0 ? mirror : (p) => p;
  return (
    <group ref={armRef} position={[0.205 * side, 1.43 - HIP_Y, 0]}>
      <mesh material={material}>
        <sphereGeometry args={[0.068, 24, 16]} />
      </mesh>
      <Limb from={m(ARM.shoulder)} to={m(ARM.elbow)} radius={0.052} material={material} />
      <Limb from={m(ARM.elbow)} to={m(ARM.wrist)} radius={0.043} material={material} />
      <Limb from={m([ARM.wrist[0], ARM.wrist[1] - 0.02, ARM.wrist[2]])} to={m(ARM.hand)} radius={0.036} material={material} />
    </group>
  );
}

/**
 * A stylised designer figure: smooth mannequin limbs, a glossy shell and a dark visor.
 * It breathes, sways a little, turns to face the camera and glances toward the pointer.
 */
export default function Avatar({ position = [0, 0, 0] }) {
  const root = useRef();
  const upper = useRef();
  const chest = useRef();
  const head = useRef();
  const armL = useRef();
  const armR = useRef();

  const { shell, visor, torso } = useMemo(() => {
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#e4eaff",
      roughness: 0.26,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.22,
      sheen: 0.6,
      sheenColor: new THREE.Color("#93c5fd"),
    });
    const visor = new THREE.MeshPhysicalMaterial({
      color: "#040a1f",
      roughness: 0.08,
      metalness: 0.7,
      clearcoat: 1,
      emissive: new THREE.Color("#60a5fa"),
      emissiveIntensity: 1.4,
      side: THREE.DoubleSide,
    });
    const torso = new THREE.LatheGeometry(TORSO_PROFILE, 40);
    torso.scale(1, 1, 0.64);
    return { shell, visor, torso };
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 2.5);
    const breath = Math.sin(t * 1.6);
    chest.current.scale.set(1 + 0.012 * breath, 1 + 0.008 * breath, 1 + 0.022 * breath);
    upper.current.rotation.z = 0.014 * Math.sin(t * 0.55);
    upper.current.rotation.x = 0.012 * breath;
    armL.current.rotation.z = -0.075 - 0.014 * breath;
    armR.current.rotation.z = 0.075 + 0.014 * breath;

    // the body turns slowly toward the camera, the head follows the pointer
    const cam = state.camera.position;
    const face = Math.atan2(cam.x, cam.z);
    let diff = face - root.current.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    root.current.rotation.y += diff * (1 - Math.exp(-Math.min(dt, 0.05) * 0.9));
    head.current.rotation.y += (state.pointer.x * 0.45 - head.current.rotation.y) * k;
    head.current.rotation.x += (-state.pointer.y * 0.16 - head.current.rotation.x) * k;
  });

  return (
    <group ref={root} position={position}>
      {/* legs */}
      {[1, -1].map((s) => {
        const m = s < 0 ? mirror : (p) => p;
        return (
          <group key={s}>
            <Limb from={m(LEG.hip)} to={m(LEG.knee)} radius={0.078} material={shell} />
            <Limb from={m(LEG.knee)} to={m(LEG.ankle)} radius={0.06} material={shell} />
            <RoundedBox args={[0.1, 0.075, 0.25]} radius={0.032} smoothness={3} position={[0.105 * s, 0.04, 0.045]} material={shell} />
          </group>
        );
      })}
      <mesh position={[0, 0.95, 0]} scale={[0.165, 0.12, 0.115]} material={shell}>
        <sphereGeometry args={[1, 32, 20]} />
      </mesh>

      {/* upper body */}
      <group ref={upper} position={[0, HIP_Y, 0]}>
        <group ref={chest}>
          <mesh geometry={torso} material={shell} />
        </group>
        <Arm side={1} material={shell} armRef={armR} />
        <Arm side={-1} material={shell} armRef={armL} />
        <Limb from={[0, 0.52, 0]} to={[0, 0.63, 0.005]} radius={0.048} material={shell} />
        <group ref={head} position={[0, 0.72, 0.01]}>
          <group scale={[0.1, 0.125, 0.106]}>
            <mesh material={shell}>
              <sphereGeometry args={[1, 40, 28]} />
            </mesh>
            <mesh material={visor} position={[0, 0.08, 0]}>
              <cylinderGeometry args={[1.035, 1.005, 0.34, 40, 1, true, -1.2, 2.4]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
