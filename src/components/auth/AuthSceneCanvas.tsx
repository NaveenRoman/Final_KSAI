"use client";

import React, { useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Cpu,
  Code2,
  Users,
  Braces,
  Triangle,
  Coffee,
  Box,
  Terminal,
  Bot,
  Cloud,
  GitBranch,
  Layers,
} from "lucide-react";

const AUTH_TECH_STACK = [
  { name: "React", color: "#38BDF8", Icon: Layers },
  { name: "Next.js", color: "#F8FAFC", Icon: Triangle },
  { name: "Java", color: "#93C5FD", Icon: Coffee },
  { name: "Python", color: "#60A5FA", Icon: Braces },
  { name: "Docker", color: "#3B82F6", Icon: Box },
  { name: "Linux", color: "#38BDF8", Icon: Terminal },
  { name: "AI", color: "#818CF8", Icon: Bot },
  { name: "Cloud", color: "#60A5FA", Icon: Cloud },
  { name: "Git", color: "#F87171", Icon: GitBranch },
];

const HIGHLIGHTS = [
  { text: "AI Coding Mentor", icon: Code2, color: "#3B82F6" },
  { text: "Smart Learning", icon: Sparkles, color: "#38BDF8" },
  { text: "Workforce Management", icon: Cpu, color: "#818CF8" },
  { text: "Real-Time Collaboration", icon: Users, color: "#10B981" },
  { text: "Secure Authentication", icon: ShieldCheck, color: "#60A5FA" },
];

function CoreSphere({ paused }: { paused: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const outerRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (paused || (typeof document !== "undefined" && document.hidden)) return;
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5;
      meshRef.current.rotation.x += delta * 0.2;
    }
    if (outerRef.current) {
      outerRef.current.rotation.y -= delta * 0.3;
      outerRef.current.rotation.z += delta * 0.2;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.6;
      ring1Ref.current.rotation.x += delta * 0.4;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.5;
      ring2Ref.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <group scale={0.95}>
      <mesh ref={meshRef}>
        <icosahedronGeometry args={[1.2, 2]} />
        <meshStandardMaterial
          color="#3B82F6"
          emissive="#1E40AF"
          emissiveIntensity={2.0}
          wireframe
          transparent
          opacity={0.85}
        />
      </mesh>

      <mesh ref={outerRef}>
        <sphereGeometry args={[1.6, 16, 16]} />
        <meshStandardMaterial
          color="#60A5FA"
          emissive="#2563EB"
          emissiveIntensity={1.2}
          wireframe
          transparent
          opacity={0.4}
        />
      </mesh>

      <mesh ref={ring1Ref} rotation={[Math.PI / 4, 0, 0]}>
        <torusGeometry args={[2.0, 0.025, 16, 100]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={2.5} />
      </mesh>

      <mesh ref={ring2Ref} rotation={[-Math.PI / 3, Math.PI / 6, 0]}>
        <torusGeometry args={[2.4, 0.025, 16, 100]} />
        <meshStandardMaterial color="#818CF8" emissive="#4F46E5" emissiveIntensity={2.5} />
      </mesh>
    </group>
  );
}

const BADGE_HEIGHT_OFFSETS = [1.55, -1.45, 0.95, -0.85, 1.65, -1.6, 0.45, -1.2, 1.15];

function OrbitingBadgeItem({
  tech,
  index,
  total,
  paused,
}: {
  tech: (typeof AUTH_TECH_STACK)[number];
  index: number;
  total: number;
  paused: boolean;
}) {
  const itemRef = useRef<THREE.Group>(null);
  const badgeElRef = useRef<HTMLDivElement>(null);
  const worldPos = useRef(new THREE.Vector3());
  const lastUpdateRef = useRef<number>(0);
  const lastOpacityRef = useRef<number>(-1);
  const lastScaleRef = useRef<number>(-1);

  const angle = (index / total) * Math.PI * 2;
  const radius = 3.55;
  const height = BADGE_HEIGHT_OFFSETS[index % BADGE_HEIGHT_OFFSETS.length];
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  useFrame(({ clock }) => {
    if (!itemRef.current || !badgeElRef.current) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const elapsed = clock.elapsedTime;
    // Throttle depth DOM updates to ~8 Hz (or initial paint) to avoid 60 Hz style recalc churn
    if (lastOpacityRef.current !== -1 && (paused || elapsed - lastUpdateRef.current < 0.125)) {
      return;
    }
    lastUpdateRef.current = elapsed;

    itemRef.current.getWorldPosition(worldPos.current);
    const depthNorm = THREE.MathUtils.clamp((worldPos.current.z + radius) / (radius * 2), 0, 1);
    const scale = Math.round((0.72 + depthNorm * 0.28) * 50) / 50;
    const opacity = Math.round((0.26 + depthNorm * 0.74) * 50) / 50;

    if (Math.abs(opacity - lastOpacityRef.current) >= 0.02) {
      lastOpacityRef.current = opacity;
      badgeElRef.current.style.opacity = opacity.toFixed(2);
    }
    if (Math.abs(scale - lastScaleRef.current) >= 0.02) {
      lastScaleRef.current = scale;
      badgeElRef.current.style.transform = `scale(${scale.toFixed(2)})`;
    }
  });

  return (
    <group ref={itemRef} position={[x, height, z]}>
      <Float speed={paused ? 0 : 1.5} rotationIntensity={paused ? 0 : 0.08} floatIntensity={paused ? 0 : 0.22}>
        <Html center distanceFactor={8.2} zIndexRange={[20, 0]}>
          <div
            ref={badgeElRef}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B0F19]/92 backdrop-blur-md border text-[11px] font-semibold tracking-wide whitespace-nowrap shadow-xl select-none"
            style={{
              boxShadow: `0 0 14px ${tech.color}28, inset 0 1px 0 rgba(255,255,255,0.08)`,
              borderColor: `${tech.color}50`,
            }}
          >
            <tech.Icon size={11} style={{ color: tech.color }} aria-hidden="true" />
            <span style={{ color: tech.color }}>{tech.name}</span>
          </div>
        </Html>
      </Float>
    </group>
  );
}

function OrbitingBadges({ paused }: { paused: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (paused || (typeof document !== "undefined" && document.hidden)) return;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
    }
  });

  return (
    <group ref={groupRef}>
      {AUTH_TECH_STACK.map((tech, index) => (
        <OrbitingBadgeItem
          key={tech.name}
          tech={tech}
          index={index}
          total={AUTH_TECH_STACK.length}
          paused={paused}
        />
      ))}
    </group>
  );
}

export function AuthSceneCanvas() {
  const [activeHighlightIndex, setActiveHighlightIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      setActiveHighlightIndex((prev) => (prev + 1) % HIGHLIGHTS.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const activeHighlight = HIGHLIGHTS[activeHighlightIndex];
  const Icon = activeHighlight.icon;

  return (
    <div
      className="w-full h-full relative flex flex-col justify-between p-4 sm:p-6 lg:p-10 pt-16 z-10 overflow-hidden"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 48%, rgba(56,189,248,0.10) 0%, rgba(15,23,42,0.0) 62%), linear-gradient(rgba(148,163,184,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.04) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 40px 40px, 40px 40px",
      }}
    >
      {/* Ambient Radial Lighting (locally scoped to login hero) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] bg-blue-600/15 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute top-1/4 left-1/3 w-[360px] h-[360px] bg-cyan-500/12 rounded-full blur-[130px] pointer-events-none" />

      {/* Top Header Logo */}
      <div className="flex items-center justify-between gap-3 z-20 pt-6 pl-1 sm:pl-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-blue-400 p-[1px] shadow-lg shadow-blue-500/30 flex items-center justify-center overflow-hidden">
            <img src="/logo.png" alt="KnowledgeStream AI Logo" className="w-full h-full object-cover rounded-[10px]" />
          </div>
          <div>
            <span className="font-extrabold text-lg tracking-tight text-white flex items-center gap-1.5">
              Knowledge<span className="text-blue-400">Stream</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-blue-500/15 text-cyan-300 font-mono border border-cyan-500/30">
                AI OS
              </span>
            </span>
            <p className="text-[11px] text-slate-400 font-medium tracking-wide">
              Enterprise Learning Intelligence
            </p>
          </div>
        </div>
      </div>

      {/* Center 3D Three.js AI Core Canvas */}
      <div className="w-full h-[360px] sm:h-[450px] relative my-auto overflow-visible">
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 8.5], fov: 46 }}
          gl={{ alpha: true, antialias: true, powerPreference: "default" }}
        >
          <ambientLight intensity={0.8} />
          <directionalLight position={[10, 10, 5]} intensity={1.5} color="#3B82F6" />
          <pointLight position={[-8, -5, -5]} intensity={1.5} color="#06B6D4" />

          <CoreSphere paused={reducedMotion} />
          <OrbitingBadges paused={reducedMotion} />

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate={false}
            maxPolarAngle={Math.PI / 1.6}
            minPolarAngle={Math.PI / 2.4}
          />
        </Canvas>
      </div>

      {/* Bottom Text & Auto-Rotating Feature Checklist */}
      <div className="space-y-3.5 z-20 max-w-xl pb-2 pl-1 sm:pl-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/75 border border-cyan-400/25 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 backdrop-blur-md">
          <Sparkles size={12} className="text-cyan-400" aria-hidden="true" />
          <span>Adaptive AI Coding Platform</span>
        </div>

        <h1 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white tracking-tight leading-[1.12]">
          Where Learning Meets{" "}
          <span className="gradient-text-hero">Intelligence.</span>
        </h1>

        <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-md">
          Master C, C++, Java, and Python with structured curricula, live AI guidance, and real-time coding sandboxes.
        </p>

        <div className="h-9 flex items-center pt-0.5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeHighlight.text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/15 text-xs sm:text-sm font-semibold text-white shadow-lg"
            >
              <CheckCircle2 size={16} className="text-emerald-400" aria-hidden="true" />
              <Icon size={16} style={{ color: activeHighlight.color }} aria-hidden="true" />
              <span>{activeHighlight.text}</span>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
