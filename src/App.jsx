import { useState, useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, Sparkles } from "@react-three/drei";
import * as THREE from "three";

import "./App.css";

/* =========================================================
   REALISTIC SHARED GEOMETRIES (Zero Lag, Original Look)
   ========================================================= */
const sharedBladeGeo = (() => {
  const geo = new THREE.PlaneGeometry(0.055, 1.05, 1, 6);
  geo.translate(0, 0.525, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / 1.05;
    pos.setX(i, pos.getX(i) * (1 - Math.pow(t, 1.4) * 0.92));
    pos.setZ(i, Math.pow(t, 2.3) * 0.52);
  }
  geo.computeVertexNormals();
  return geo;
})();

const sharedStemGeo = new THREE.CylinderGeometry(0.012, 0.022, 0.82, 5);
const sharedGrainGeo = new THREE.CapsuleGeometry(0.016, 0.032, 3, 5);
const sharedCoconutGeo = new THREE.SphereGeometry(0.135, 8, 8);
const sharedRingGeo = new THREE.TorusGeometry(0.16, 0.018, 5, 10);

const sharedFrondCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, 0.3, 0.75),
  new THREE.Vector3(0, 0.05, 1.65),
  new THREE.Vector3(0, -0.68, 2.4),
]);
const sharedFrondStemGeo = new THREE.TubeGeometry(
  sharedFrondCurve,
  9,
  0.025,
  5,
  false
);

const sharedLeafletGeo = (() => {
  const geo = new THREE.PlaneGeometry(0.09, 0.62, 1, 2);
  geo.translate(0, 0.31, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 0.62;
    pos.setX(i, pos.getX(i) * (1 - t * 0.85));
  }
  geo.computeVertexNormals();
  return geo;
})();

/* =========================================================
   ORIGINAL-LOOKING PADDY PLANT
   ========================================================= */
function RicePlant({ position, scale = 1, seed = 0 }) {
  const groupRef = useRef();

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z =
      Math.sin(t * 1.4 + position[0] * 0.55 + position[2] * 0.3) * 0.09;
    groupRef.current.rotation.x = Math.cos(t * 1.05 + seed) * 0.04;
  });

  const blades = useMemo(
    () => [
      { angle: 0.0, tilt: 0.18, h: 0.08, c: "#488f24" },
      { angle: 0.9, tilt: 0.28, h: 0.12, c: "#5ea331" },
      { angle: 1.85, tilt: 0.22, h: 0.06, c: "#4f9629" },
      { angle: 2.75, tilt: 0.32, h: 0.14, c: "#6db33b" },
      { angle: 3.65, tilt: 0.2, h: 0.09, c: "#4a9126" },
      { angle: 4.55, tilt: 0.3, h: 0.11, c: "#64a835" },
      { angle: 5.4, tilt: 0.24, h: 0.07, c: "#579c2d" },
    ],
    []
  );

  const panicleGrains = useMemo(
    () =>
      Array.from({ length: 9 }).map((_, i) => {
        const t = i / 8;
        return {
          pos: [Math.sin(i * 1.9) * 0.038, 0.02 - t * 0.32, t * 0.34],
          rot: [0.6 + t * 0.6, i * 0.8, 0.2],
          color: i < 2 ? "#c2ad4e" : i < 5 ? "#d9be57" : "#eccb59",
        };
      }),
    []
  );

  return (
    <group position={position} scale={scale}>
      <group ref={groupRef}>
        {[
          [0, 0],
          [0.04, 0.03],
          [-0.04, 0.02],
          [0.02, -0.04],
          [-0.03, -0.03],
        ].map(([ox, oz], idx) => (
          <mesh
            key={idx}
            geometry={sharedStemGeo}
            position={[ox, 0.41, oz]}
            rotation={[oz * 2.5, idx * 1.2, -ox * 2.5]}
          >
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#65912c" : "#77a338"}
              roughness={0.85}
            />
          </mesh>
        ))}

        {blades.map((b, i) => (
          <mesh
            key={i}
            geometry={sharedBladeGeo}
            position={[0, b.h, 0]}
            rotation={[b.tilt, b.angle + seed, 0]}
          >
            <meshStandardMaterial
              color={b.c}
              side={THREE.DoubleSide}
              roughness={0.76}
            />
          </mesh>
        ))}

        {[0, 2.6].map((pAngle, pIdx) => (
          <group
            key={pIdx}
            position={[0, 0.82, 0]}
            rotation={[0.25, pAngle + seed, 0]}
          >
            {panicleGrains.map((g, gIdx) => (
              <mesh
                key={gIdx}
                geometry={sharedGrainGeo}
                position={g.pos}
                rotation={g.rot}
              >
                <meshStandardMaterial color={g.color} roughness={0.62} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

/* =========================================================
   REALISTIC COCONUT TREE
   ========================================================= */
function CoconutTree({ position, scale = 1, lean = 0.65, rotY = 0 }) {
  const crownRef = useRef();

  const { trunkGeo, rings, leaflets } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.28, 1.4, 0.06),
      new THREE.Vector3(lean * 0.65, 2.9, -0.04),
      new THREE.Vector3(lean, 4.2, 0),
    ]);
    const tGeo = new THREE.TubeGeometry(curve, 12, 0.145, 8, false);

    const rList = Array.from({ length: 9 }).map((_, i) => {
      const t = (i + 1) / 10;
      const pt = curve.getPoint(t);
      return { pos: [pt.x, pt.y, pt.z], s: 1.08 - t * 0.25 };
    });

    const lList = Array.from({ length: 8 }).map((_, j) => {
      const t = (j + 1) / 9;
      const pt = sharedFrondCurve.getPoint(t);
      const len = Math.sin(t * Math.PI) * 1.15 + 0.35;
      return { pt, len, t };
    });

    return { trunkGeo: tGeo, rings: rList, leaflets: lList };
  }, [lean]);

  useFrame((state) => {
    if (!crownRef.current) return;
    const time = state.clock.elapsedTime;
    crownRef.current.rotation.z =
      Math.sin(time * 0.65 + position[0] * 0.35) * 0.045;
    crownRef.current.rotation.x =
      Math.cos(time * 0.5 + position[2] * 0.3) * 0.025;
  });

  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      <mesh geometry={trunkGeo}>
        <meshStandardMaterial color="#6e523a" roughness={0.94} />
      </mesh>

      {rings.map((r, i) => (
        <mesh
          key={i}
          geometry={sharedRingGeo}
          position={r.pos}
          scale={[r.s, r.s, r.s]}
          rotation={[Math.PI / 2, 0, -lean * 0.12]}
        >
          <meshStandardMaterial color="#4a3423" roughness={1} />
        </mesh>
      ))}

      <group ref={crownRef} position={[lean, 4.15, 0]}>
        {[0, 1.05, 2.1, 3.15, 4.2, 5.25].map((ang, i) => (
          <mesh
            key={i}
            geometry={sharedCoconutGeo}
            position={[
              Math.cos(ang) * 0.22,
              -0.16 - (i % 2) * 0.07,
              Math.sin(ang) * 0.22,
            ]}
            scale={[1, 1.2, 1]}
          >
            <meshStandardMaterial
              color={i % 2 === 0 ? "#4d7c2b" : "#708c32"}
              roughness={0.72}
            />
          </mesh>
        ))}

        {Array.from({ length: 8 }).map((_, i) => (
          <group
            key={i}
            rotation={[i % 2 === 0 ? -0.15 : 0.18, (i / 8) * Math.PI * 2, 0]}
          >
            <mesh geometry={sharedFrondStemGeo}>
              <meshStandardMaterial color="#8fa13b" roughness={0.8} />
            </mesh>

            {leaflets.map((lf, j) =>
              [-1, 1].map((side) => (
                <mesh
                  key={`${j}-${side}`}
                  geometry={sharedLeafletGeo}
                  position={[lf.pt.x, lf.pt.y - 0.04, lf.pt.z]}
                  rotation={[0.35 + lf.t * 0.55, 0, side * (0.95 + lf.t * 0.25)]}
                  scale={[1, lf.len, 1]}
                >
                  <meshStandardMaterial
                    color={j % 2 === 0 ? "#236b32" : "#358a40"}
                    side={THREE.DoubleSide}
                    roughness={0.75}
                  />
                </mesh>
              ))
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

/* =========================================================
   VILLAGE WELL (கிணறு) & ELECTRIC MOTOR PUMP SET
   ========================================================= */
function VillageWellAndMotor({ position, water }) {
  const waterStreamRef = useRef();

  useFrame((state) => {
    if (waterStreamRef.current && water) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 12) * 0.08;
      waterStreamRef.current.scale.set(pulse, 1, pulse);
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[2.2, 2.35, 0.16, 20]} />
        <meshStandardMaterial color="#8f897d" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[1.45, 1.5, 1.1, 20, 1, true]} />
        <meshStandardMaterial
          color="#9e7459"
          roughness={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.45, 0.16, 8, 24]} />
        <meshStandardMaterial color="#a8a196" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.38, 20]} />
        <meshStandardMaterial color="#1e6f8c" roughness={0.18} metalness={0.35} />
      </mesh>
      <mesh position={[-1.35, 2.0, 0]}>
        <boxGeometry args={[0.18, 1.65, 0.18]} />
        <meshStandardMaterial color="#70695e" roughness={0.9} />
      </mesh>
      <mesh position={[1.35, 2.0, 0]}>
        <boxGeometry args={[0.18, 1.65, 0.18]} />
        <meshStandardMaterial color="#70695e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.8, 0]}>
        <boxGeometry args={[3.1, 0.16, 0.2]} />
        <meshStandardMaterial color="#5e452f" roughness={0.92} />
      </mesh>
      <mesh position={[0, 2.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.2, 0.04, 6, 12]} />
        <meshStandardMaterial color="#3b3b3b" metalness={0.6} roughness={0.4} />
      </mesh>

      <group position={[1.95, 0.16, 0.4]}>
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.95, 0.2, 0.75]} />
          <meshStandardMaterial color="#7d7d7d" roughness={0.9} />
        </mesh>
        <mesh position={[-0.08, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.56, 12]} />
          <meshStandardMaterial color="#1d5f96" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0.28, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.17, 0.17, 0.2, 10]} />
          <meshStandardMaterial color="#2c3e50" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[-0.7, 0.95, -0.2]} rotation={[0, 0, 0.42]}>
          <cylinderGeometry args={[0.06, 0.06, 1.35, 8]} />
          <meshStandardMaterial color="#4a5568" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[1.05, 0.5, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.065, 0.065, 1.5, 8]} />
          <meshStandardMaterial color="#4a5568" metalness={0.5} roughness={0.4} />
        </mesh>

        {water && (
          <mesh
            ref={waterStreamRef}
            position={[2.0, 0.25, 0]}
            rotation={[0, 0, 0.95]}
          >
            <cylinderGeometry args={[0.055, 0.085, 0.72, 8]} />
            <meshStandardMaterial
              color="#7ee8fa"
              transparent
              opacity={0.85}
              roughness={0.1}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* =========================================================
   3D PADDY FARM SCENE
   ========================================================= */
function FarmScene({ sunset, water }) {
  const plantsGrid = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 7; j++) {
        arr.push({
          pos: [-4.6 + i * 1.15, 0.02, -3.4 + j * 1.12],
          scale: 0.9 + ((i + j) % 3) * 0.14,
          seed: i * 1.1 + j * 0.7,
        });
      }
    }
    return arr;
  }, []);

  const borderTrees = useMemo(
    () => [
      { pos: [-8.5, 0, -5.5], scale: 1.18, lean: 0.65, rotY: 0.3 },
      { pos: [-5.5, 0, -7.8], scale: 1.26, lean: -0.5, rotY: 1.4 },
      { pos: [-1.5, 0, -8.2], scale: 1.32, lean: 0.55, rotY: 2.2 },
      { pos: [2.8, 0, -7.8], scale: 1.22, lean: -0.6, rotY: 0.8 },
      { pos: [6.8, 0, -7.2], scale: 1.28, lean: 0.5, rotY: 1.9 },
      { pos: [10.5, 0, -5.2], scale: 1.15, lean: -0.55, rotY: 3.0 },
      { pos: [11.2, 0, -1.0], scale: 1.12, lean: -0.45, rotY: 0.5 },
      { pos: [10.8, 0, 3.2], scale: 1.2, lean: -0.6, rotY: 2.4 },
      { pos: [8.2, 0, 6.2], scale: 1.08, lean: -0.5, rotY: 1.1 },
      { pos: [-9.2, 0, -1.5], scale: 1.15, lean: 0.55, rotY: 2.7 },
      { pos: [-8.8, 0, 2.8], scale: 1.05, lean: 0.5, rotY: 0.9 },
      { pos: [-7.5, 0, 6.2], scale: 1.12, lean: 0.45, rotY: 1.6 },
      { pos: [-12.5, 0, -8.5], scale: 1.22, lean: 0.6, rotY: 0.4 },
      { pos: [-9.5, 0, -10.8], scale: 1.3, lean: -0.5, rotY: 2.0 },
      { pos: [-3.5, 0, -11.5], scale: 1.35, lean: 0.5, rotY: 1.2 },
      { pos: [1.5, 0, -11.8], scale: 1.28, lean: -0.55, rotY: 2.8 },
      { pos: [6.2, 0, -11.0], scale: 1.24, lean: 0.6, rotY: 0.6 },
      { pos: [11.8, 0, -9.2], scale: 1.18, lean: -0.5, rotY: 3.3 },
    ],
    []
  );

  return (
    <>
      <Sky
        distance={450000}
        sunPosition={sunset ? [12, 1.5, -15] : [12, 16, -8]}
        turbidity={sunset ? 9 : 4}
        rayleigh={sunset ? 2.5 : 1}
      />
      <fog attach="fog" args={[sunset ? "#f2ad7e" : "#cde6f5", 20, 52]} />
      <hemisphereLight
        skyColor={sunset ? "#ffc794" : "#b8e3ff"}
        groundColor="#3d5c28"
        intensity={sunset ? 0.9 : 1.15}
      />
      <directionalLight
        position={sunset ? [10, 6, -6] : [8, 14, 6]}
        intensity={sunset ? 1.85 : 2.15}
        color={sunset ? "#ffbf80" : "#ffffff"}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[95, 95]} />
        <meshStandardMaterial color="#466b2b" roughness={0.95} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[11.8, 8.8]} />
        <meshStandardMaterial
          color={water ? "#3aa5b8" : "#3b5426"}
          roughness={water ? 0.15 : 0.9}
          metalness={water ? 0.45 : 0}
        />
      </mesh>

      {[
        { pos: [0, 0.08, -4.6], args: [12.4, 0.24, 0.55] },
        { pos: [0, 0.08, 4.6], args: [12.4, 0.24, 0.55] },
        { pos: [-6.0, 0.08, 0], args: [0.55, 0.24, 9.6] },
        { pos: [6.0, 0.08, 0], args: [0.55, 0.24, 9.6] },
      ].map((b, i) => (
        <mesh key={i} position={b.pos}>
          <boxGeometry args={b.args} />
          <meshStandardMaterial color="#594a30" roughness={0.98} />
        </mesh>
      ))}

      <VillageWellAndMotor position={[-9.5, 0, 0.2]} water={water} />

      {plantsGrid.map((p, idx) => (
        <RicePlant key={idx} position={p.pos} scale={p.scale} seed={p.seed} />
      ))}

      {borderTrees.map((t, i) => (
        <CoconutTree
          key={i}
          position={t.pos}
          scale={t.scale}
          lean={t.lean}
          rotY={t.rotY}
        />
      ))}

      {water && (
        <Sparkles
          count={45}
          scale={[11, 0.3, 8]}
          position={[0, 0.2, 0]}
          size={2.5}
          speed={0.4}
          color="#ccf6ff"
        />
      )}
    </>
  );
}

const crops = [
  {
    name: "Paddy / நெல்",
    season: "Paddy Cultivation",
    desc: "Explore our beautiful green paddy fields. Paddy cultivation depends on soil, water, climate and proper crop management.",
    image:
      "https://images.pexels.com/photos/2589457/pexels-photo-2589457.jpeg?auto=compress&cs=tinysrgb&w=1000",
  },
  {
    name: "Coconut / தென்னை",
    season: "Coconut Farming",
    desc: "Discover coconut trees, their natural beauty, coconut fruits and traditional farming practices.",
    image:
      "https://images.pexels.com/photos/1450360/pexels-photo-1450360.jpeg?auto=compress&cs=tinysrgb&w=1000",
  },
  {
    name: "Mango / மாமரம்",
    season: "Mango Cultivation",
    desc: "Explore mango trees, green leaves, mango fruits and the beautiful village mango farm.",
    image:
      "https://images.pexels.com/photos/918643/pexels-photo-918643.jpeg?auto=compress&cs=tinysrgb&w=1000",
  },
];

function App() {
  const [sunset, setSunset] = useState(true);
  const [water, setWater] = useState(true);
  const [selected, setSelected] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    
    <div className="agri">
    {/* RESPONSIVE NAVBAR */}
      <nav className="navbar">
        <a
          className="brand"
          href="#home"
          onClick={() => setMenuOpen(false)}
          style={{ display: "flex", alignItems: "center", gap: "8px" }}
        >
          <img
            src="/logo.svg"
            alt="AgriVerse Logo"
            style={{ width: "32px", height: "32px", borderRadius: "8px" }}
          />
          <span>
            Agri<span style={{ color: "#49a85c", fontStyle: "italic" }}>Verse</span>
          </span>
        </a>

        {/* Mobile Hamburger Toggle */}
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <div className={`navlinks ${menuOpen ? "open" : ""}`}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Sowing</a>
          <a href="#growth" onClick={() => setMenuOpen(false)}>Growth</a>
          <a href="#harvest" onClick={() => setMenuOpen(false)}>Harvest</a>
          <a href="#packing" onClick={() => setMenuOpen(false)}>Serve & Sales</a>
          <a href="#farm" onClick={() => setMenuOpen(false)}>3D Farm</a>
          <a href="#crops" onClick={() => setMenuOpen(false)}>Crops</a>
          <a href="#gallery" onClick={() => setMenuOpen(false)}>Gallery</a>
        </div>

        <a href="#farm" className="nav-btn">
          Explore 3D ↗
        </a>
      </nav>

      {/* STAGE 1: HOME PAGE — ANIMATED PADDY SEEDS SOWING BACKGROUND */}
      <section className="hero" id="home">
        <div className="hero-bg">
  <img
    src="https://images.pexels.com/photos/2132180/pexels-photo-2132180.jpeg?auto=compress&cs=tinysrgb&w=1600"
    alt="Village agriculture landscape"
  />
</div>
        <div className="hero-overlay"></div>

        <div className="seed-rain" aria-hidden="true">
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="paddy-seed"
              style={{
                left: `${(i * 4.3 + 2) % 98}%`,
                animationDelay: `${(i * 0.45) % 6}s`,
                animationDuration: `${4.5 + (i % 4) * 1.1}s`,
                transform: `rotate(${(i * 35) % 360}deg)`,
              }}
            />
          ))}
        </div>

        <div className="hero-content">
          <p className="tag">STAGE 01 • விதைப்பு · SOWING THE SEEDS</p>
          <h1>
            From a Single Seed
            <br />
            <span>To Golden Harvest.</span>
          </h1>
          <p className="hero-desc">
            Follow the complete journey of our paddy—from sowing golden seeds in
            rich village soil to lush growth, harvest, packing, and serving fresh
            on your plate.
          </p>

          <div className="hero-actions">
            <a href="#growth" className="primary-btn">
              Start the Journey ↓
            </a>
            <a href="#farm" className="secondary-btn">
              Jump to 3D Farm 🌾
            </a>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <strong>01</strong>
              <span>Seed Sowing</span>
            </div>
            <div className="stat-card">
              <strong>02</strong>
              <span>Growth & Care</span>
            </div>
            <div className="stat-card">
              <strong>03</strong>
              <span>Harvest & Serve</span>
            </div>
          </div>
        </div>

        <div className="hero-caption">
          Golden paddy seeds falling smoothly into fertile soil
        </div>
      </section>

      {/* STAGE 2: GROWTH ANIMATION */}
      <section className="story-section growth-bg" id="growth">
        <div className="bg-anim-layer growth-layer" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="growing-stalk"
              style={{
                left: `${6 + i * 8}%`,
                animationDelay: `${(i % 4) * 0.6}s`,
                height: `${130 + (i % 3) * 55}px`,
              }}
            >
              <span className="stalk-leaf left"></span>
              <span className="stalk-leaf right"></span>
              <span className="stalk-head"></span>
            </div>
          ))}
        </div>

        <div className="story-content">
          <p className="tag">STAGE 02 • வளர்ச்சி · HOW PADDY GROWS</p>
          <h2>
            Water, Sun & <span>Steady Growth</span> 🌱
          </h2>
          <p className="story-lead">
            Once seeds touch irrigated soil, tender green sprouts rise into tall
            swaying stalks over 110–130 days.
          </p>

          <div className="story-cards">
            <div className="story-card">
              <div className="stage-icon">🌰</div>
              <h3>Germination</h3>
              <p>
                Golden seeds soak in clean well water and crack open into white
                sprouts.
              </p>
            </div>
            <div className="story-card">
              <div className="stage-icon">🌿</div>
              <h3>Tillering</h3>
              <p>
                Multiple green stems branch out from the base, forming a thick
                paddy bunch.
              </p>
            </div>
            <div className="story-card">
              <div className="stage-icon">🌾</div>
              <h3>Golden Ripening</h3>
              <p>
                Green grains fill with starch and bend gently under the weight
                of harvest gold.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 3: HARVESTING ANIMATION */}
      <section className="story-section harvest-bg" id="harvest">
        <div className="bg-anim-layer harvest-layer" aria-hidden="true">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className="harvest-grain"
              style={{
                left: `${(i * 7.5 + 3) % 95}%`,
                animationDelay: `${(i * 0.35) % 4}s`,
              }}
            >
              🌾
            </span>
          ))}
          <div className="sickle-sweep"></div>
        </div>

        <div className="story-content">
          <p className="tag">STAGE 03 • அறுவடை · HARVEST SEASON</p>
          <h2>
            Reaping the <span>Golden Crop</span>
          </h2>
          <p className="story-lead">
            When the entire vayal glows golden under the morning sun, farmers
            harvest, thresh, and sun-dry every grain with care.
          </p>

          <div className="story-cards">
            <div className="story-card harvest-card">
              <div className="stage-icon">🪓</div>
              <h3>Hand Harvesting</h3>
              <p>
                Ripe stalks are carefully cut and bundled straight from the
                bunds.
              </p>
            </div>
            <div className="story-card harvest-card">
              <div className="stage-icon">☀️</div>
              <h3>Sun Drying</h3>
              <p>
                Grains are spread across clean floors to remove moisture
                naturally.
              </p>
            </div>
            <div className="story-card harvest-card">
              <div className="stage-icon">🧺</div>
              <h3>Winnowing</h3>
              <p>
                Village breeze separates pure golden paddy from light empty
                husks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STAGE 4: PACKING, SALES & SERVING ANIMATION */}
      <section className="story-section serve-bg" id="packing">
        <div className="bg-anim-layer serve-layer" aria-hidden="true">
          <div className="float-badge" style={{ left: "4%", top: "7%" }}>
            📦 Eco Pack
          </div>
          <div
            className="float-badge"
            style={{ right: "4%", top: "7%", animationDelay: "1.2s" }}
          >
            🛍️ Direct Sales
          </div>
          <div
            className="float-badge"
            style={{ left: "6%", bottom: "7%", animationDelay: "2s" }}
          >
            🚚 Farm Fresh
          </div>
          <div
            className="float-badge"
            style={{ right: "6%", bottom: "7%", animationDelay: "0.7s" }}
          >
            🍚 Hot & Served
          </div>
          <div className="steam-wrap">
            <span className="steam s1"></span>
            <span className="steam s2"></span>
            <span className="steam s3"></span>
          </div>
        </div>

        <div className="story-content">
          <p className="tag">
            STAGE 04 • விற்பனை & பரிமாறுதல் · PACKING, SALES & SERVING
          </p>
          <h2>
            Packed Fresh, <span>Served With Pride</span> 🍚
          </h2>
          <p className="story-lead">
            Milled cleanly, packed in breathable sacks, delivered directly to
            families, and served steaming hot.
          </p>

         <div className="story-cards">
  <div className="story-card serve-card">
    <img
      className="story-card-img"
      src="https://images.pexels.com/photos/4110251/pexels-photo-4110251.jpeg?auto=compress&cs=tinysrgb&w=800"
      alt="Hygienic rice packing"
    />
    <h3>Hygienic Packing</h3>
    <p>
      Sealed in clean 5 kg, 10 kg, and 25 kg bags to lock in natural aroma.
    </p>
  </div>
  <div className="story-card serve-card">
    <img
      className="story-card-img"
      src="https://images.pexels.com/photos/1300975/pexels-photo-1300975.jpeg?auto=compress&cs=tinysrgb&w=800"
      alt="Direct farm sales"
    />
    <h3>Direct Farm Sales</h3>
    <p>Fair farmer-to-home pricing with zero unnecessary middlemen.</p>
  </div>
  <div className="story-card serve-card">
    <img
      className="story-card-img"
      src="https://images.pexels.com/photos/723198/pexels-photo-723198.jpeg?auto=compress&cs=tinysrgb&w=800"
      alt="Served fresh rice"
    />
    <h3>Served Fresh</h3>
    <p>
      Soft, fluffy, nutritious rice—ready for every traditional family meal.
    </p>
  </div>
</div>
        </div>
      </section>

      {/* STAGE 5: 3D PADDY FARM SECTION */}
      <section className="farm-section" id="farm">
        <div className="bg-anim-layer farm-bg-anim" aria-hidden="true">
          <span className="breeze-orb orb-1"></span>
          <span className="breeze-orb orb-2"></span>
          <span className="wind-ribbon r1"></span>
          <span className="wind-ribbon r2"></span>
        </div>

        <div className="section-inner">
          <div className="section-heading">
            <p className="tag">INTERACTIVE 3D EXPERIENCE</p>
            <h2>
              Explore Our <span>3D Paddy Farm</span> 🌾
            </h2>
            <p>
              Experience swaying paddy fields, 18 realistic coconut trees, and a
              village well with a live electric motor pump.
            </p>
          </div>

          <div className="farm-controls">
            <button onClick={() => setSunset(!sunset)}>
              {sunset ? "☀️ Day Mode" : "🌅 Sunset Mode"}
            </button>
            <button onClick={() => setWater(!water)}>
              {water ? "💧 Motor OFF" : "💧 Motor ON (Irrigate)"}
            </button>
          </div>

          <div className="farm-canvas">
            <Canvas
              dpr={[1, 1.5]}
              gl={{
                antialias: true,
                powerPreference: "high-performance",
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.1,
              }}
              camera={{ position: [-3, 6.2, 17.5], fov: 45 }}
            >
              <FarmScene sunset={sunset} water={water} />

              <OrbitControls
                enableDamping
                dampingFactor={0.07}
                rotateSpeed={0.65}
                zoomSpeed={0.8}
                enablePan={false}
                minDistance={7}
                maxDistance={28}
                maxPolarAngle={Math.PI / 2.1}
              />
            </Canvas>

            <div className="canvas-badge">
              <span className="live-dot"></span>
              PADDY FIELD · 18 TREES · WELL & MOTOR
            </div>
          </div>

          <p className="farm-hint">
            🖱️ Smooth Drag / Touch to rotate · Scroll / Pinch to zoom
          </p>
        </div>
      </section>

      {/* STAGE 6: CROP CARDS */}
      <section className="crop-section" id="crops">
        <div className="bg-anim-layer crop-bg-anim" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="floating-leaf"
              style={{
                left: `${(i * 8.5 + 3) % 96}%`,
                animationDelay: `${(i * 0.7) % 6}s`,
                animationDuration: `${7 + (i % 4) * 1.5}s`,
              }}
            >
              🍃
            </span>
          ))}
        </div>

        <div className="section-inner">
          <div className="section-heading">
            <p className="tag">OUR AGRICULTURE</p>
            <h2>
              Explore the <span>Green World</span>
            </h2>
            <p>Discover crops and our village landscape.</p>
          </div>

          <div className="crop-grid">
            {crops.map((crop) => (
              <article className="crop-card" key={crop.name}>
                <img src={crop.image} alt={crop.name} />
                <div className="crop-card-content">
                  <span>{crop.season}</span>
                  <h3>{crop.name}</h3>
                  <button onClick={() => setSelected(crop)}>
                    Explore Crop ↗
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {selected && (
          <div className="crop-modal" onClick={() => setSelected(null)}>
            <div
              className="modal-content"
              onClick={(e) => e.stopPropagation()}
            >
              <button className="close-btn" onClick={() => setSelected(null)}>
                ✕
              </button>
              <img src={selected.image} alt={selected.name} />
              <h2>{selected.name}</h2>
              <p>{selected.desc}</p>
              <p className="note">
                Local cultivation details can be added after confirming actual
                farming practices.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* STAGE 7: VILLAGE GALLERY (3×2 Balanced Grid) */}
      <section className="gallery-section" id="gallery">
        <div className="bg-anim-layer gallery-bg-anim" aria-hidden="true">
          <span className="sun-bokeh b1"></span>
          <span className="sun-bokeh b2"></span>
          <span className="sun-bokeh b3"></span>
        </div>

        <div className="section-inner">
          <div className="section-heading">
            <p className="tag">OUR LAND • OUR MEMORIES</p>
            <h2>
              Village <span>Gallery</span>
            </h2>
          </div>

<div className="gallery-grid">
  <figure className="gallery-item">
    <img
      src="https://images.pexels.com/photos/2132180/pexels-photo-2132180.jpeg?auto=compress&cs=tinysrgb&w=900"
      alt="Village landscape"
    />
    <figcaption>Village Landscape / கிராமிய இயற்கை</figcaption>
  </figure>

  <figure className="gallery-item">
    <img
      src="https://images.pexels.com/photos/2589457/pexels-photo-2589457.jpeg?auto=compress&cs=tinysrgb&w=900"
      alt="Paddy field"
    />
    <figcaption>Paddy Field / பசுமை நெல் வயல்</figcaption>
  </figure>

  <figure className="gallery-item">
    <img
      src="https://images.pexels.com/photos/1450360/pexels-photo-1450360.jpeg?auto=compress&cs=tinysrgb&w=900"
      alt="Coconut trees"
    />
    <figcaption>Coconut Trees / தென்னை மரங்கள்</figcaption>
  </figure>
<figure className="gallery-item">
    <img
      src="https://images.pexels.com/photos/2382904/pexels-photo-2382904.jpeg?auto=compress&cs=tinysrgb&w=900"
      alt="Farmer working in paddy field"
    />
    <figcaption>Applying Fertilizer / வயலில் உரம் போடுதல்</figcaption>
  </figure>

  <figure className="gallery-item">
    <img
      src="https://images.pexels.com/photos/296230/pexels-photo-296230.jpeg?auto=compress&cs=tinysrgb&w=900"
      alt="Village sky"
    />
    <figcaption>Village Sky / கிராமத்து வானம்</figcaption>
  </figure>

  <figure className="gallery-item">
    <img
      src="https://images.pexels.com/photos/2804327/pexels-photo-2804327.jpeg?auto=compress&cs=tinysrgb&w=900"
      alt="Farm harvest"
    />
    <figcaption>Farm Harvest / அறுவடை காலம்</figcaption>
  </figure>
</div>
        </div>
      </section>

      {/* STAGE 8: FOOTER WITH FIREFLIES */}
      <footer className="agri-footer">
        <div className="bg-anim-layer footer-fireflies" aria-hidden="true">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className="firefly"
              style={{
                left: `${(i * 7.2 + 4) % 94}%`,
                top: `${15 + (i * 23) % 72}%`,
                animationDelay: `${(i * 0.4) % 4}s`,
                animationDuration: `${3.5 + (i % 3) * 1.2}s`,
              }}
            />
          ))}
        </div>

        <div className="section-inner">
          <h2>
            Agri<span>Verse</span> 🌱
          </h2>
          <p>Celebrating Our Land. Supporting Our Agriculture.</p>
          <span>Interactive 3D Agriculture Project</span>
        </div>
      </footer>
    </div>
  );
}

export default App;