"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useFrame, ThreeEvent, useThree } from "@react-three/fiber";
import { useSpring, animated } from "@react-spring/three";
import { Line } from "@react-three/drei";
import { useTheme } from "next-themes";
import * as THREE from "three";

function StringSwitch() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const hasToggledRef = useRef(false);
  const dragRef = useRef({ isDragging: false, startMouseY: 0, startMouseX: 0, startY: -2.5, startX: 0 });

  const ropeRef = useRef<any>(null); // Ref to the Line component's mesh
  const knobRef = useRef<THREE.Group>(null);

  // Use a longer rest length so the bulb hangs down elegantly
  const restY = -2.5;

  const [{ x, y }, api] = useSpring(() => ({
    x: 0,
    y: restY,
    config: { mass: 1.5, tension: 350, friction: 10 },
  }));

  const { viewport, size } = useThree();
  const pixelsToUnits = viewport.height / size.height;

  useEffect(() => {
    setMounted(true);

    const handlePointerMove = (e: PointerEvent) => {
      if (dragRef.current.isDragging) {
        // Compute delta in pixels -> exact 3D units using actual viewport ratio
        const dy = e.clientY - dragRef.current.startMouseY;
        const dx = e.clientX - dragRef.current.startMouseX;
        
        const dragDistanceY = dy * pixelsToUnits;
        const dragDistanceX = dx * pixelsToUnits;
        
        let newY = dragRef.current.startY - dragDistanceY;
        let newX = dragRef.current.startX + dragDistanceX;
        
        // Prevent pushing string through the ceiling
        if (newY > -0.5) newY = -0.5;

        // Hyperrealistic string length limit (Circular Clamping)
        // The toggle triggers at -3.8. We limit the absolute maximum stretch radius to 4.0
        // This ensures the string doesn't stretch infinitely like a rubber band and acts like a fixed cord switch.
        const MAX_RADIUS = 4.0;
        const currentDist = Math.sqrt(newX * newX + newY * newY);
        
        if (currentDist > MAX_RADIUS) {
            const clampScale = MAX_RADIUS / currentDist;
            newX *= clampScale;
            newY *= clampScale;
        }
        
        api.start({ x: newX, y: newY, immediate: true });
        
        // Toggle threshold
        if (newY < -3.8 && !hasToggledRef.current) {
          const isDark = document.documentElement.classList.contains("dark");
          setTheme(isDark ? "light" : "dark");
          hasToggledRef.current = true;
          
          if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
             window.navigator.vibrate(50);
          }
        }
      }
    };

    const handlePointerUp = () => {
      if (dragRef.current.isDragging) {
        dragRef.current.isDragging = false;
        
        // Snap back to equilibrium y = -2.5. Swing X back to 0.
        api.start({ x: 0, y: restY, immediate: false, config: { mass: 2, tension: 400, friction: 8 } });
        
        if (typeof document !== "undefined") {
          document.body.style.cursor = "auto";
          document.body.style.userSelect = "auto";
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [api, setTheme]);

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    dragRef.current = {
      isDragging: true,
      startMouseY: e.clientY,
      startMouseX: e.clientX,
      startY: y.get(),
      startX: x.get()
    };
    
    if (typeof document !== "undefined") {
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
    }
  };

  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()
  ), []);

  useFrame(() => {
    // Reset toggle lock when returned to normal
    if (y.get() > -3.0) {
      hasToggledRef.current = false;
    }
    
    // Hyperrealistic String Bezier Curve Simulation
    const cx = x.get();
    const cy = y.get();
    
    const target = new THREE.Vector3(cx, cy, 0);
    const L = 2.5; // Optimal Rest length
    const distance = target.length();
    
    // If pushed up (dist < L), we calculate slack to droop the mid point downward
    const slack = Math.max(0, L - distance);
    let midX = cx * 0.5;
    let midY = cy * 0.5;
    
    // The slack pushes the Y midpoint down drastically based on tension loss
    if (slack > 0) {
      midY -= slack * 1.5; 
      // Bulge sideways slightly depending on X swing for organics
      midX += (cx > 0 ? slack * 0.5 : -slack * 0.5); 
    }
    
    curve.v0.set(0, 0, 0); // Anchor
    curve.v1.set(midX, midY, 0); // Bezier Control point
    curve.v2.set(cx, cy, 0); // Knob position
    
    const points3D = curve.getPoints(20);
    const positions = new Float32Array(21 * 3);
    for(let i=0; i<21; i++) {
        positions[i*3] = points3D[i].x;
        positions[i*3+1] = points3D[i].y;
        positions[i*3+2] = points3D[i].z;
    }
    
    if (ropeRef.current && ropeRef.current.geometry) {
      ropeRef.current.geometry.setPositions(positions);
    }
    
    // Update Knob position
    if (knobRef.current) {
      knobRef.current.position.copy(target);
      
      // Calculate realistic angle: The knob shouldn't rigidly stick to the rope, 
      // it hangs naturally from the endpoint, but rotates slightly based on pull curve.
      // Easiest organic look: derive rotation from the last segment of the Bezier curve
      const tangent = curve.getTangent(1);
      const up = new THREE.Vector3(0, 1, 0);
      
      // Bulb orientation aligns with -tangent (downwards along rope)
      tangent.negate();
      knobRef.current.quaternion.setFromUnitVectors(up, tangent);
    }
  });

  const isOn = mounted && theme === "dark";

  return (
    <group position={[viewport.width / 2 - 1.5, viewport.height / 2, 0]}>
      {/* Wall/Ceiling Anchor */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={isOn ? "#f72585" : "#4361ee"} />
      </mesh>

      {/* Realistic Solid Line String */}
      <Line
        ref={ropeRef}
        points={[[0, 0, 0], [0, restY, 0]]} // Initial dummy points length 2
        color={isOn ? "#f8f9fa" : "#343a40"}
        lineWidth={6}
        dashed={true}
        dashScale={20}
        dashSize={1}
      />

      {/* The Working Dynamic Lightbulb Knob */}
      <group
        ref={knobRef}
        onPointerDown={onPointerDown}
        onPointerOver={() => {
          if (!dragRef.current.isDragging && typeof document !== "undefined") {
            document.body.style.cursor = "grab";
          }
        }}
      >
        {/* Metal Thread Base (top of bulb) */}
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.08, 0.15, 16]} />
          <meshStandardMaterial color="#888888" metalness={0.9} roughness={0.3} />
        </mesh>

        {/* The Glass Bulb */}
        <mesh position={[0, 0, 0]} castShadow>
          {/* Bulb shape: lower sphere, slightly pinched at the top. We can use a Sphere for now. */}
          <sphereGeometry args={[0.2, 32, 16]} />
          <meshStandardMaterial
            color={isOn ? "#ffffff" : "#adb5bd"}
            emissive={isOn ? "#ffea00" : "#000000"}
            emissiveIntensity={isOn ? 1.5 : 0}
            transparent={true}
            opacity={isOn ? 0.95 : 0.6}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
        
        {/* The Filament / Inner Glow source */}
        {isOn && (
            <mesh position={[0, 0, 0]}>
                <sphereGeometry args={[0.08, 16, 16]} />
                <meshBasicMaterial color="#ffffff" />
            </mesh>
        )}

        {/* Ambient Point Light emitted from the bulb in dark mode */}
        {isOn && (
          <pointLight color="#ffea00" intensity={4} distance={15} decay={2} position={[0, -0.2, 0]} />
        )}
      </group>
    </group>
  );
}

export default function StringToggle() {
  return (
    <div className="fixed inset-0 z-9999 pointer-events-none">
      <Canvas 
        camera={{ position: [0, 0, 10], fov: 50 }}
        style={{ pointerEvents: "none" }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} />
        <StringSwitch />
      </Canvas>
    </div>
  );
}
