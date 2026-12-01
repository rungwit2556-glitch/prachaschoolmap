import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CampusLocation, OVERVIEW_VIEW } from '../data/campusLocations';
import { buildSchoolCampus, CampusWorld } from '../three/campusBuilder';

export interface CameraTargetCommand {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

interface SchoolMapCanvasProps {
  locations: CampusLocation[];
  selectedLocationId: string | null;
  timeOfDay: number; // 5.5 .. 23.5
  showLabels: boolean;
  cameraCommand: CameraTargetCommand;
  onSelectLocation: (id: string | null) => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _projVec = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _skyDay = new THREE.Color(0x7dd3fc);
const _skyDawn = new THREE.Color(0xfba97d);
const _skySunset = new THREE.Color(0xfb7185);
const _skyDusk = new THREE.Color(0x312e81);
const _skyNight = new THREE.Color(0x0b132b);
const _fogColor = new THREE.Color();
const _sunColorDay = new THREE.Color(0xfffbeb);
const _sunColorGolden = new THREE.Color(0xff9e5e);
const _moonColorNight = new THREE.Color(0x93c5fd);
const _hemiSkyDay = new THREE.Color(0xe0f2fe);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x4d7c0f);
const _hemiGroundNight = new THREE.Color(0x0f172a);
const _tempColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const SchoolMapCanvas: React.FC<SchoolMapCanvasProps> = ({
  locations,
  selectedLocationId,
  timeOfDay,
  showLabels,
  cameraCommand,
  onSelectLocation,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs for animation loop without tearing down WebGL
  const timeRef = useRef(timeOfDay);
  const showLabelsRef = useRef(showLabels);
  const selectedIdRef = useRef(selectedLocationId);
  const onSelectRef = useRef(onSelectLocation);
  const locationsRef = useRef(locations);
  const flightActiveRef = useRef(false);

  timeRef.current = timeOfDay;
  showLabelsRef.current = showLabels;
  selectedIdRef.current = selectedLocationId;
  onSelectRef.current = onSelectLocation;
  locationsRef.current = locations;

  // Trigger smooth camera flight whenever cameraCommand changes
  useEffect(() => {
    _desiredCamPos.set(...cameraCommand.position);
    _desiredTarget.set(...cameraCommand.target);
    flightActiveRef.current = true;
  }, [cameraCommand]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0032);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 480);
    camera.position.set(...OVERVIEW_VIEW.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Studio environment map for crisp PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmremGenerator.dispose();

    // Controls: 360 orbit, smooth zoom, smooth ground-plane pan
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_VIEW.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 12;
    controls.maxDistance = 148;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.update();

    const handleControlStart = () => {
      flightActiveRef.current = false;
    };
    controls.addEventListener('start', handleControlStart);

    // 3-Point / Outdoor Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x4d7c0f, 0.85);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
    keyLight.position.set(45, 70, 35);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 210;
    const d = 62;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
    rimLight.position.set(-45, 32, -45);
    scene.add(rimLight);

    // Build Campus World
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const world: CampusWorld = buildSchoolCampus(maxAnisotropy, isSoftwareGl);
    scene.add(world.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for clicking buildings directly
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit/pan drags

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(world.interactiveMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.locationId as string | undefined;
        if (hitId) {
          onSelectRef.current(hitId);
        }
      }
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(world.interactiveMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Day/Night lighting helper (smoothly transitions sky, sun/moon, windows, streetlamps)
    const applyTimeOfDay = (hour: number, elapsed: number) => {
      // Sun altitude from 6:00 (0 rad) -> 12:00 (pi/2 rad) -> 18:00 (pi rad)
      const sunAngle = ((hour - 6) / 12) * Math.PI;
      const sunY = Math.sin(sunAngle);
      const sunX = -Math.cos(sunAngle) * 105;
      const sunZ = 45;

      // Night factor: 0 in full day, ramps 0 -> 1 between 17:30 and 19:15 or before 06:45
      let nightFactor = 0;
      if (hour >= 17.5) {
        nightFactor = THREE.MathUtils.smoothstep(hour, 17.5, 19.3);
      } else if (hour <= 6.8) {
        nightFactor = 1 - THREE.MathUtils.smoothstep(hour, 5.5, 6.8);
      }

      // Sky & Fog colors
      if (hour < 6.8) {
        const t = THREE.MathUtils.clamp((hour - 5.5) / 1.3, 0, 1);
        _fogColor.copy(_skyNight).lerp(_skyDawn, t);
      } else if (hour < 9.0) {
        const t = THREE.MathUtils.clamp((hour - 6.8) / 2.2, 0, 1);
        _fogColor.copy(_skyDawn).lerp(_skyDay, t);
      } else if (hour < 16.5) {
        _fogColor.copy(_skyDay);
      } else if (hour < 18.2) {
        const t = THREE.MathUtils.clamp((hour - 16.5) / 1.7, 0, 1);
        _fogColor.copy(_skyDay).lerp(_skySunset, t);
      } else if (hour < 19.6) {
        const t = THREE.MathUtils.clamp((hour - 18.2) / 1.4, 0, 1);
        _fogColor.copy(_skySunset).lerp(_skyDusk, t * 0.85);
        _fogColor.lerp(_skyNight, Math.max(0, t - 0.35) * 1.5);
      } else {
        _fogColor.copy(_skyNight);
      }

      (scene.background as THREE.Color).copy(_fogColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_fogColor);
        scene.fog.density = THREE.MathUtils.lerp(0.0028, 0.0042, nightFactor);
      }

      // Sun & Moon positions
      world.sunDisc.position.set(sunX, sunY * 95 + 12, -85);
      world.sunDisc.visible = sunY > -0.18;

      const moonAngle = sunAngle + Math.PI;
      const moonY = Math.sin(moonAngle);
      world.moonGroup.position.set(-Math.cos(moonAngle) * 98, Math.max(-10, moonY * 88 + 18), -75);
      world.moonGroup.visible = nightFactor > 0.15;

      // Key light switches smoothly from warm sun to cool moonlight
      if (nightFactor < 0.75) {
        keyLight.position.set(sunX * 0.7, Math.max(18, sunY * 72 + 12), sunZ);
        const golden = Math.max(0, 1 - Math.abs(sunY) * 2.3);
        _tempColor.copy(_sunColorDay).lerp(_sunColorGolden, golden);
        keyLight.color.copy(_tempColor);
        keyLight.intensity = THREE.MathUtils.lerp(1.9, 0.3, nightFactor);
      } else {
        keyLight.position.set(-35, 58, -32);
        keyLight.color.copy(_moonColorNight);
        keyLight.intensity = 0.58;
      }

      hemiLight.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
      hemiLight.groundColor.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(0.88, 0.38, nightFactor);
      rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.25, nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.45, 0.16, nightFactor);

      // Stars fade in at night
      world.starMaterial.opacity = Math.max(0, nightFactor * (0.85 + Math.sin(elapsed * 1.4) * 0.1));
      world.starField.visible = nightFactor > 0.15;

      // Night Illumination: Classroom windows, Streetlamps, Signboard & PointLights
      const glowLevel = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.9);
      for (let i = 0; i < world.windowMaterials.length; i++) {
        world.windowMaterials[i].emissiveIntensity = glowLevel * 1.45;
      }
      world.lampBulbMaterial.emissiveIntensity = 0.05 + glowLevel * 2.2;
      world.headlightMaterial.emissiveIntensity = 0.25 + glowLevel * 2.4;
      world.taillightMaterial.emissiveIntensity = 0.35 + glowLevel * 1.9;
      world.signGlowMaterial.emissiveIntensity = 0.03 + glowLevel * 0.85;

      for (let i = 0; i < world.nightLights.length; i++) {
        const baseIntensity = i === 6 ? 26 : i === 3 ? 14 : 18;
        world.nightLights[i].intensity = glowLevel * baseIntensity;
      }
    };

    // Update DOM label positions cleanly without React re-renders
    const updateFloatingLabels = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const visible = showLabelsRef.current;

      const locs = locationsRef.current;
      for (let i = 0; i < locs.length; i++) {
        const loc = locs[i];
        const el = labelRefs.current.get(loc.id);
        if (!el) continue;

        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.set(loc.labelOffset[0], loc.labelOffset[1], loc.labelOffset[2]);
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;

        // Keep labels inside viewport bounds gracefully
        if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Smooth damped camera flight when selecting a building
      if (flightActiveRef.current) {
        const lambda = 5.0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, lambda, delta);

        if (
          camera.position.distanceTo(_desiredCamPos) < 0.08 &&
          controls.target.distanceTo(_desiredTarget) < 0.08
        ) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(_desiredTarget);
          flightActiveRef.current = false;
        }
      }

      controls.update();

      // Gentle ambient animations: drifting clouds & waving Thai flags
      for (let i = 0; i < world.clouds.length; i++) {
        const c = world.clouds[i];
        c.position.x += delta * (0.65 + (i % 3) * 0.22);
        if (c.position.x > 75) c.position.x = -75;
      }

      // Move road vehicles along front street (2 lanes)
      for (let i = 0; i < world.vehicles.length; i++) {
        const v = world.vehicles[i];
        v.group.position.x += v.direction * v.speed * delta;
        if (v.direction === 1 && v.group.position.x > v.maxX) {
          v.group.position.x = v.minX;
        } else if (v.direction === -1 && v.group.position.x < v.minX) {
          v.group.position.x = v.maxX;
        }
      }

      // Move trains along the 2-track railway on the right side
      for (let i = 0; i < world.trains.length; i++) {
        const tr = world.trains[i];
        tr.group.position.z += tr.direction * tr.speed * delta;
        if (tr.direction === 1 && tr.group.position.z > tr.maxZ) {
          tr.group.position.z = tr.minZ;
        } else if (tr.direction === -1 && tr.group.position.z < tr.minZ) {
          tr.group.position.z = tr.maxZ;
        }
      }

      for (let i = 0; i < world.flags.length; i++) {
        const f = world.flags[i];
        const pos = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
        const arr = pos.array as Float32Array;
        for (let v = 0; v < pos.count; v++) {
          const bx = f.basePositions[v * 3];
          const by = f.basePositions[v * 3 + 1];
          const wave = Math.sin(bx * 2.8 - elapsed * 4.8 + f.phase) * (bx / 2.2) * 0.2;
          arr[v * 3 + 2] = wave;
          arr[v * 3 + 1] = by + Math.cos(bx * 2.0 - elapsed * 3.5 + f.phase) * (bx / 2.2) * 0.05;
        }
        pos.needsUpdate = true;
      }

      // Highlight ring on active building
      const selId = selectedIdRef.current;
      if (selId) {
        const loc = locationsRef.current.find((l) => l.id === selId);
        if (loc) {
          world.selectionRing.visible = true;
          world.selectionRing.position.set(loc.position[0], 0.14, loc.position[2]);
          const s = 1 + Math.sin(elapsed * 3.2) * 0.05;
          world.selectionRing.scale.set(s, s, 1);
        } else {
          world.selectionRing.visible = false;
        }
      } else {
        world.selectionRing.visible = false;
      }

      applyTimeOfDay(timeRef.current, elapsed);
      renderer.render(scene, camera);
      updateFloatingLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      world.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Floating 3D Thai Building Name Badges */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {locations.map((loc) => {
          const isSelected = selectedLocationId === loc.id;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                if (el) labelRefs.current.set(loc.id, el);
                else labelRefs.current.delete(loc.id);
              }}
              type="button"
              onClick={() => onSelectLocation(loc.id)}
              style={{
                opacity: 0,
                willChange: 'transform, opacity',
              }}
              className={`absolute top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium shadow-md border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-amber-400 text-slate-950 border-amber-200 ring-2 ring-amber-300/70 z-30 font-semibold'
                  : 'bg-white/95 text-slate-800 border-slate-200 hover:bg-amber-50 hover:border-amber-300 z-20'
              }`}
            >
              {loc.mapNumber ? (
                <span
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold text-white shrink-0"
                  style={{ backgroundColor: loc.badgeColor }}
                >
                  {loc.mapNumber}
                </span>
              ) : (
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: loc.badgeColor }}
                />
              )}
              <span className="font-display tracking-tight">{loc.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Graceful WebGL context loss fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/90 text-white p-6 text-center">
          <p className="font-display text-lg font-semibold mb-2">
            การแสดงผล 3 มิติถูกพักชั่วคราว
          </p>
          <p className="text-sm text-slate-300">
            กำลังกู้คืนระบบกราฟิก WebGL สำหรับแผนที่โรงเรียนเทศบาลท่าเรือประชานุกูล
          </p>
        </div>
      )}
    </div>
  );
};
