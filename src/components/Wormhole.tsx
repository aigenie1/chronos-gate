import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';

interface WormholeProps {
  isTraveling: boolean;
  speed?: number;
  dilationFactor?: number;
}

export const Wormhole: React.FC<WormholeProps> = ({ isTraveling, speed = 1, dilationFactor = 1 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [vrSupported, setVrSupported] = useState(false);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    tunnel: THREE.Mesh;
    particles: THREE.Points;
    clock: THREE.Clock;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.xr.enabled = true;
    renderer.setClearColor(0x000000, 1);
    containerRef.current.appendChild(renderer.domElement);

    const clock = new THREE.Clock();

    // Add VR Button
    const vrButton = VRButton.createButton(renderer);
    containerRef.current.appendChild(vrButton);
    setVrSupported(true);

    // --- Stargate Structure ---
    const gateGroup = new THREE.Group();
    scene.add(gateGroup);

    // Outer Ring
    const ringGeometry = new THREE.TorusGeometry(10, 0.8, 16, 100);
    const ringMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x333333, 
      metalness: 0.9, 
      roughness: 0.2,
      emissive: 0x111111
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    gateGroup.add(ring);

    // Inner Rotating Ring (with Glyphs)
    const innerRingGeometry = new THREE.TorusGeometry(9.2, 0.4, 16, 100);
    const innerRingMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x222222, 
      metalness: 1.0, 
      roughness: 0.1,
      emissive: 0x000000
    });
    const innerRing = new THREE.Mesh(innerRingGeometry, innerRingMaterial);
    gateGroup.add(innerRing);

    // Chevrons (9 points)
    const chevrons: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const chevronGeom = new THREE.BoxGeometry(1.2, 2, 1.5);
      const chevronMat = new THREE.MeshStandardMaterial({ 
        color: 0x444444,
        emissive: 0x000000
      });
      const chevron = new THREE.Mesh(chevronGeom, chevronMat);
      
      const angle = (i / 9) * Math.PI * 2;
      chevron.position.set(
        Math.cos(angle) * 10.5,
        Math.sin(angle) * 10.5,
        0
      );
      chevron.rotation.z = angle + Math.PI / 2;
      gateGroup.add(chevron);
      chevrons.push(chevron);
    }

    // Event Horizon (Shimmering Water Effect)
    const horizonGeometry = new THREE.CircleGeometry(9, 64);
    const horizonMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color: { value: new THREE.Color(0x00aaff) },
        isTraveling: { value: 0.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color;
        uniform float isTraveling;
        varying vec2 vUv;
        
        void main() {
          vec2 uv = vUv * 2.0 - 1.0;
          float dist = length(uv);
          
          if (dist > 1.0) discard;
          
          float wave = sin(dist * 20.0 - time * 5.0) * 0.5 + 0.5;
          float ripple = sin(uv.x * 10.0 + time) * cos(uv.y * 10.0 - time) * 0.2;
          
          vec3 finalColor = color;
          if (isTraveling > 0.5) {
            finalColor = mix(color, vec3(1.0, 0.0, 1.0), sin(time) * 0.5 + 0.5);
          }
          
          float alpha = mix(0.8, 0.2, dist) + wave * 0.1 + ripple;
          gl_FragColor = vec4(finalColor * (wave + 0.5), alpha * (1.0 - isTraveling * 0.8));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide
    });
    const eventHorizon = new THREE.Mesh(horizonGeometry, horizonMaterial);
    eventHorizon.position.z = 0.1;
    gateGroup.add(eventHorizon);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0x00aaff, 2, 50);
    pointLight.position.set(0, 0, 5);
    scene.add(pointLight);

    gateGroup.position.z = 100; // Start far away

    // Complex Tunnel Geometry (Spiral Path)
    const points = [];
    for (let i = 0; i < 100; i++) {
      const angle = i * 0.2;
      const radius = 2;
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius * 0.2,
        Math.sin(angle) * radius * 0.2,
        i * 5
      ));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geometry = new THREE.TubeGeometry(curve, 200, 4, 32, false);
    
    // Custom Shader Material for "Energy" Tunnel
    const tunnelMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color: { value: new THREE.Color(0x0066ff) },
        isTraveling: { value: 0.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vZ;
        void main() {
          vUv = uv;
          vZ = position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec3 color;
        uniform float isTraveling;
        varying vec2 vUv;
        varying float vZ;
        
        void main() {
          float pulse = sin(vUv.x * 50.0 + time * 10.0) * 0.5 + 0.5;
          float energy = sin(vUv.y * 20.0 - time * 5.0) * 0.5 + 0.5;
          
          vec3 baseColor = color;
          if (isTraveling > 0.5) {
            baseColor = mix(color, vec3(1.0, 0.0, 1.0), sin(time * 2.0) * 0.5 + 0.5);
          }
          
          float alpha = (pulse * energy * 0.3) + 0.1;
          gl_FragColor = vec4(baseColor * (energy + 0.5), alpha);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending
    });

    const tunnel = new THREE.Mesh(geometry, tunnelMaterial);
    scene.add(tunnel);

    // Spiraling Particles
    const particleCount = 6000;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const angles = new Float32Array(particleCount);
    const radii = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      angles[i] = Math.random() * Math.PI * 2;
      radii[i] = 1.5 + Math.random() * 3;
      const z = Math.random() * 500;
      
      positions[i * 3] = Math.cos(angles[i]) * radii[i];
      positions[i * 3 + 1] = Math.sin(angles[i]) * radii[i];
      positions[i * 3 + 2] = z;
      
      colors[i * 3] = 0.5 + Math.random() * 0.5;
      colors[i * 3 + 1] = 0.5 + Math.random() * 0.5;
      colors[i * 3 + 2] = 1;
      
      sizes[i] = Math.random() * 2.0;
    }
    
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const particleMaterial = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    camera.position.z = 0;
    camera.lookAt(0, 0, 100);

    sceneRef.current = { scene, camera, renderer, tunnel, particles, clock };

    renderer.setAnimationLoop(() => {
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();
      const currentSpeed = (isTraveling ? speed * 15 : speed) * dilationFactor;
      
      // Update Gate Components
      innerRing.rotation.z += 0.005 * dilationFactor;
      horizonMaterial.uniforms.time.value = time;
      horizonMaterial.uniforms.isTraveling.value = isTraveling ? 1.0 : 0.0;
      
      chevrons.forEach((c, i) => {
        const active = isTraveling || (Math.sin(time + i) > 0.8);
        (c.material as THREE.MeshStandardMaterial).emissive.setHex(active ? 0xff4400 : 0x000000);
        (c.material as THREE.MeshStandardMaterial).emissiveIntensity = active ? 2 : 0;
      });

      pointLight.intensity = (isTraveling ? 5 : 2) + Math.sin(time * 10) * 0.5;
      pointLight.color.setHex(isTraveling ? 0xff00ff : 0x00aaff);

      // Transition Gate vs Tunnel
      if (isTraveling) {
        gateGroup.position.z -= 5 * currentSpeed;
        if (gateGroup.position.z < -50) gateGroup.visible = false;
      } else {
        gateGroup.visible = true;
        gateGroup.position.z = Math.max(gateGroup.position.z - 1, 25);
        gateGroup.rotation.y = Math.sin(time * 0.2) * 0.1;
        gateGroup.rotation.x = Math.cos(time * 0.2) * 0.1;
      }

      // Update Tunnel Shader
      tunnelMaterial.uniforms.time.value = time * dilationFactor;
      tunnelMaterial.uniforms.isTraveling.value = isTraveling ? 1.0 : 0.0;
      
      // Tunnel rotation and slight wobble
      tunnel.rotation.z += 0.001 * currentSpeed;
      tunnel.position.x = Math.sin(time * 0.5) * 0.2;
      tunnel.position.y = Math.cos(time * 0.5) * 0.2;
      
      // Update Spiraling Particles
      const posAttr = particles.geometry.attributes.position;
      const posArray = posAttr.array as Float32Array;
      
      for (let i = 0; i < particleCount; i++) {
        // Spiral motion
        angles[i] += 0.02 * (isTraveling ? 2 : 1);
        const currentRadius = radii[i] + Math.sin(time + i) * 0.2;
        
        posArray[i * 3] = Math.cos(angles[i]) * currentRadius;
        posArray[i * 3 + 1] = Math.sin(angles[i]) * currentRadius;
        
        // Forward motion
        posArray[i * 3 + 2] -= 0.5 * currentSpeed;
        
        // Reset particles
        if (posArray[i * 3 + 2] < -10) {
          posArray[i * 3 + 2] = 500;
        }
      }
      posAttr.needsUpdate = true;

      // Camera dynamic FOV and slight shake
      if (isTraveling) {
        camera.fov = 75 + Math.sin(time * 20) * 2;
        camera.position.x = (Math.random() - 0.5) * 0.05;
        camera.position.y = (Math.random() - 0.5) * 0.05;
      } else {
        camera.fov = 75;
        camera.position.x = 0;
        camera.position.y = 0;
      }
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
    });

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.setAnimationLoop(null);
      renderer.dispose();
      if (containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
        const btn = containerRef.current.querySelector('button');
        if (btn) containerRef.current.removeChild(btn);
      }
    };
  }, []);

  useEffect(() => {
    if (sceneRef.current) {
      const mat = sceneRef.current.tunnel.material as THREE.ShaderMaterial;
      mat.uniforms.color.value.setHex(isTraveling ? 0xff00ff : 0x0066ff);
    }
  }, [isTraveling]);

  return (
    <div ref={containerRef} className="fixed inset-0 -z-10 bg-black">
      <style>{`
        #VRButton {
          position: fixed !important;
          bottom: 2rem !important;
          left: 50% !important;
          transform: translateX(-50%) !important;
          background: rgba(139, 92, 246, 0.2) !important;
          backdrop-filter: blur(12px) !important;
          border: 1px solid rgba(255, 255, 255, 0.2) !important;
          border-radius: 9999px !important;
          padding: 14px 28px !important;
          font-family: inherit !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.1em !important;
          color: white !important;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
          z-index: 100 !important;
          box-shadow: 0 0 20px rgba(139, 92, 246, 0.3) !important;
        }
        #VRButton:hover {
          background: rgba(139, 92, 246, 0.5) !important;
          border-color: rgba(255, 255, 255, 0.5) !important;
          box-shadow: 0 0 40px rgba(139, 92, 246, 0.5) !important;
          transform: translateX(-50%) scale(1.05) !important;
        }
      `}</style>
    </div>
  );
};
