import * as THREE from 'three';
import {
  createContactShadowTexture,
  createCourtTexture,
  createFootballPitchTexture,
  createGrassTexture,
  createRoadTexture,
  createSchoolSignTexture,
  createThaiFlagTexture,
} from './textures';

export interface VehicleActor {
  group: THREE.Group;
  direction: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
}

export interface TrainActor {
  group: THREE.Group;
  direction: 1 | -1;
  speed: number;
  minZ: number;
  maxZ: number;
}

export interface CampusWorld {
  root: THREE.Group;
  buildingGroups: Map<string, THREE.Group>;
  interactiveMeshes: THREE.Object3D[];
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterial: THREE.MeshStandardMaterial;
  headlightMaterial: THREE.MeshStandardMaterial;
  taillightMaterial: THREE.MeshStandardMaterial;
  signGlowMaterial: THREE.MeshStandardMaterial;
  nightLights: THREE.PointLight[];
  clouds: THREE.Group[];
  flags: { mesh: THREE.Mesh; basePositions: Float32Array; phase: number }[];
  vehicles: VehicleActor[];
  trains: TrainActor[];
  starField: THREE.Points;
  starMaterial: THREE.PointsMaterial;
  sunDisc: THREE.Mesh;
  moonGroup: THREE.Group;
  selectionRing: THREE.Mesh;
  dispose: () => void;
}

interface BuildingBoxSpec {
  locationId: string;
  width: number;
  depth: number;
  floors: number;
  floorHeight: number;
  wallColor: number;
  roofColor: number;
  trimColor: number;
  accentColor?: number;
  hasPortico?: boolean;
  porticoColor?: number;
  hasBalcony?: boolean;
  windowsPerSide?: number;
  roofStyle?: 'hip' | 'gable' | 'double-gable';
}

export function buildSchoolCampus(maxAnisotropy: number, isSoftwareGl: boolean): CampusWorld {
  const root = new THREE.Group();
  const buildingGroups = new Map<string, THREE.Group>();
  const interactiveMeshes: THREE.Object3D[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const nightLights: THREE.PointLight[] = [];
  const clouds: THREE.Group[] = [];
  const flags: { mesh: THREE.Mesh; basePositions: Float32Array; phase: number }[] = [];
  const vehicles: VehicleActor[] = [];
  const trains: TrainActor[] = [];

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };

  // Shared materials
  const grassTex = trackTex(createGrassTexture(maxAnisotropy));
  const pitchTex = trackTex(createFootballPitchTexture(maxAnisotropy));
  const courtTex = trackTex(createCourtTexture(maxAnisotropy));
  const roadHTex = trackTex(createRoadTexture(maxAnisotropy, 'horizontal'));
  const roadVTex = trackTex(createRoadTexture(maxAnisotropy, 'vertical'));
  const signTex = trackTex(createSchoolSignTexture(maxAnisotropy));
  const flagTex = trackTex(createThaiFlagTexture(maxAnisotropy));
  const shadowTex = trackTex(createContactShadowTexture());

  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const stdMat = (
    color: number,
    roughness = 0.78,
    metalness = 0.04,
    flatShading = true
  ): THREE.MeshStandardMaterial => {
    const key = `${color}-${roughness}-${metalness}-${flatShading}`;
    if (matCache.has(key)) return matCache.get(key)!;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        flatShading,
      })
    );
    matCache.set(key, mat);
    return mat;
  };

  const createWindowMaterial = (tint = 0xbae6fd): THREE.MeshStandardMaterial => {
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        color: tint,
        roughness: 0.18,
        metalness: 0.25,
        emissive: new THREE.Color(0xffcf6e),
        emissiveIntensity: 0,
      })
    );
    windowMaterials.push(m);
    return m;
  };

  const windowMat = createWindowMaterial(0x93c5fd);
  const darkWindowMat = createWindowMaterial(0x7dd3fc);
  const lampBulbMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.3,
      metalness: 0.0,
      emissive: new THREE.Color(0xffd166),
      emissiveIntensity: 0.05,
    })
  );
  const headlightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.2,
      metalness: 0.1,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.35,
    })
  );
  const taillightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.25,
      metalness: 0.1,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.35,
    })
  );
  const signGlowMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.45,
      metalness: 0.05,
      emissive: new THREE.Color(0xfef08a),
      emissiveMap: signTex,
      emissiveIntensity: 0.02,
    })
  );

  const shadowPlaneMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );

  const registerBuilding = (id: string, group: THREE.Group) => {
    group.userData.locationId = id;
    group.traverse((obj) => {
      obj.userData.locationId = id;
      if ((obj as THREE.Mesh).isMesh) {
        interactiveMeshes.push(obj);
      }
    });
    buildingGroups.set(id, group);
    root.add(group);
  };

  const addShadowPad = (parent: THREE.Group, w: number, d: number) => {
    const pad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w * 1.25, d * 1.25)), shadowPlaneMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.025;
    parent.add(pad);
  };

  // 1. Extended Ground & Campus Platform (No void!)
  const outerMeadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(280, 48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x86d963,
        roughness: 0.92,
        metalness: 0.0,
      })
    )
  );
  outerMeadow.rotation.x = -Math.PI / 2;
  outerMeadow.position.y = -0.15;
  outerMeadow.receiveShadow = true;
  root.add(outerMeadow);

  // Rolling distant low-poly hills around outer horizon
  const hillMat = stdMat(0x5eb846, 0.9, 0.0, true);
  const hillPositions: [number, number, number, number][] = [
    [-115, -95, 36, 12],
    [-40, -120, 44, 15],
    [88, -115, 42, 14],
    [125, -75, 38, 13],
    [-130, 10, 34, 11],
    [130, 15, 35, 11],
    [-10, -145, 55, 18],
  ];
  hillPositions.forEach(([hx, hz, r, h]) => {
    const hill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 7)), hillMat);
    hill.position.set(hx, h * 0.45 - 0.2, hz);
    hill.rotation.y = hx * 0.1;
    root.add(hill);
  });

  // Campus main lawn platform
  const campusGround = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(86, 0.3, 76)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.88,
        metalness: 0.02,
      })
    )
  );
  campusGround.position.set(-3, -0.15, -1);
  campusGround.receiveShadow = true;
  root.add(campusGround);

  // 2. Main Front Street (+Z) & Internal Campus Roads
  const roadMatH = trackMat(
    new THREE.MeshStandardMaterial({ map: roadHTex, roughness: 0.85, metalness: 0.05 })
  );
  const roadMatV = trackMat(
    new THREE.MeshStandardMaterial({ map: roadVTex, roughness: 0.85, metalness: 0.05 })
  );

  // Front municipal road
  const frontRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(196, 0.12, 9.5)), roadMatH);
  frontRoad.position.set(4, 0.02, 43.5);
  frontRoad.receiveShadow = true;
  root.add(frontRoad);

  // Sidewalk strip along front fence
  const sidewalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(88, 0.14, 2.4)),
    stdMat(0xe2e8f0, 0.85, 0.02, false)
  );
  sidewalk.position.set(-3, 0.03, 37.8);
  sidewalk.receiveShadow = true;
  root.add(sidewalk);

  // Internal campus road from main gate north to football field
  const internalRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.08, 32)), roadMatV);
  internalRoad.position.set(14, 0.03, 21.5);
  internalRoad.receiveShadow = true;
  root.add(internalRoad);

  // Pedestrian crosswalk on front road at main gate
  const stripeMat = stdMat(0xf8fafc, 0.8, 0.0, false);
  for (let i = -2; i <= 2; i++) {
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.03, 4.4)), stripeMat);
    stripe.position.set(14 + i * 1.4, 0.085, 43.5);
    root.add(stripe);
  }

  // Internal paved footpaths connecting buildings cleanly
  const pathMat = stdMat(0xe7e5e4, 0.85, 0.02, false);
  const addPath = (x: number, z: number, w: number, d: number) => {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, d)), pathMat);
    p.position.set(x, 0.025, z);
    p.receiveShadow = true;
    root.add(p);
  };
  addPath(-8, 20, 24, 2.5); // between Chalerm Phrakiat & Bldg 1
  addPath(2, 16, 18, 2.2); // walkway past Buddha shrine to road
  addPath(-9, 8.5, 22, 2.2); // walkway behind Bldg 1
  addPath(14, 5.5, 18, 2.2); // cross path south of football field

  // 3. White Perimeter Fence (InstancedMesh for >20 fence posts/rails)
  const fencePosts: [number, number][] = [];
  // Front fence (-45 to +39, skipping main gate opening x=10..18 and sign x=20..32)
  for (let x = -45; x <= 39; x += 2.5) {
    if ((x >= 9.5 && x <= 18.5) || (x >= 20 && x <= 32)) continue;
    fencePosts.push([x, 36.2]);
  }
  // Back fence
  for (let x = -45; x <= 39; x += 3) {
    fencePosts.push([x, -38.5]);
  }
  // West & East fences
  for (let z = -36; z <= 34; z += 3) {
    fencePosts.push([-45.5, z]);
    fencePosts.push([39.5, z]);
  }

  const postGeo = trackGeo(new THREE.BoxGeometry(0.32, 1.5, 0.32));
  const fenceWhiteMat = stdMat(0xf8fafc, 0.65, 0.05, true);
  const postInst = new THREE.InstancedMesh(postGeo, fenceWhiteMat, fencePosts.length);
  postInst.castShadow = !isSoftwareGl;
  postInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  fencePosts.forEach(([fx, fz], idx) => {
    dummy.position.set(fx, 0.75, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.computeBoundingSphere();
  root.add(postInst);

  // Fence horizontal rails
  const addFenceRail = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.16, 0.14)), fenceWhiteMat);
    rail.position.set((x1 + x2) / 2, 0.95, (z1 + z2) / 2);
    rail.rotation.y = -Math.atan2(dz, dx);
    root.add(rail);
  };
  addFenceRail(-45, 36.2, 9.5, 36.2);
  addFenceRail(32, 36.2, 39, 36.2);
  addFenceRail(-45, -38.5, 39, -38.5);
  addFenceRail(-45.5, -38.5, -45.5, 36.2);
  addFenceRail(39.5, -38.5, 39.5, 36.2);

  // 4. Helper for Multi-Part Low-Poly School Buildings (3-12+ distinct parts)
  const createClassroomBuilding = (spec: BuildingBoxSpec): THREE.Group => {
    const group = new THREE.Group();
    const totalH = spec.floors * spec.floorHeight;
    addShadowPad(group, spec.width, spec.depth);

    // 1. Ground concrete plinth
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width + 0.8, 0.45, spec.depth + 0.8)),
      stdMat(0xcbd5e1, 0.85, 0.02, false)
    );
    plinth.position.y = 0.225;
    plinth.castShadow = !isSoftwareGl;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. Main building body
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width, totalH, spec.depth)),
      stdMat(spec.wallColor, 0.75, 0.03, false)
    );
    body.position.y = 0.45 + totalH / 2;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = true;
    group.add(body);

    // 3. Floor divider trim & roof fascia trim
    for (let f = 1; f <= spec.floors; f++) {
      const band = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width + 0.28, 0.26, spec.depth + 0.28)),
        stdMat(spec.trimColor, 0.6, 0.05, false)
      );
      band.position.y = 0.45 + f * spec.floorHeight - 0.1;
      group.add(band);
    }

    // 4. Optional front balcony corridor & railing for 2-story buildings
    if (spec.hasBalcony && spec.floors >= 2) {
      const walkway = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width + 0.1, 0.2, 1.15)),
        stdMat(0xe2e8f0, 0.8, 0.03, false)
      );
      walkway.position.set(0, 0.45 + spec.floorHeight, spec.depth / 2 + 0.55);
      group.add(walkway);

      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width + 0.1, 0.72, 0.12)),
        stdMat(spec.trimColor, 0.55, 0.08, false)
      );
      rail.position.set(0, 0.45 + spec.floorHeight + 0.42, spec.depth / 2 + 1.06);
      group.add(rail);
    }

    // 5. Gable Roof helper (ทรงจั่ว) for any building
    // Built with triangular gable end walls, overhanging roof slopes, and ridge cap
    const addGableRoof = (
      targetGroup: THREE.Group,
      baseY: number,
      ridgeLength: number,
      gableSpan: number,
      roofHeight: number,
      roofCol: number,
      gableWallCol: number,
      ridgeCol: number,
      ridgeAxis: 'x' | 'z' = 'x'
    ) => {
      const roofGroup = new THREE.Group();
      roofGroup.position.y = baseY;
      if (ridgeAxis === 'z') {
        roofGroup.rotation.y = Math.PI / 2;
      }

      // Triangular gable wall prism filling the ends
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-gableSpan / 2, 0);
      gableShape.lineTo(gableSpan / 2, 0);
      gableShape.lineTo(0, roofHeight);
      gableShape.closePath();

      const gableGeo = trackGeo(
        new THREE.ExtrudeGeometry(gableShape, {
          depth: ridgeLength,
          bevelEnabled: false,
        })
      );
      gableGeo.rotateY(Math.PI / 2);
      gableGeo.translate(-ridgeLength / 2, 0, 0);

      const gableMesh = new THREE.Mesh(
        gableGeo,
        stdMat(gableWallCol, 0.75, 0.03, true)
      );
      gableMesh.castShadow = !isSoftwareGl;
      gableMesh.receiveShadow = true;
      roofGroup.add(gableMesh);

      // Overhanging sloped roof planes
      const eaveOverhang = 0.65;
      const gableOverhang = 0.55;
      const fullSpan = gableSpan + eaveOverhang * 2;
      const fullLength = ridgeLength + gableOverhang * 2;
      const halfSpan = fullSpan / 2;
      const theta = Math.atan2(roofHeight, halfSpan);
      const slopeLen = Math.hypot(halfSpan, roofHeight) + 0.16;
      const roofMat = stdMat(roofCol, 0.56, 0.08, true);

      const slopeGeo = trackGeo(new THREE.BoxGeometry(fullLength, 0.22, slopeLen));

      const slopeFront = new THREE.Mesh(slopeGeo, roofMat);
      slopeFront.position.set(0, roofHeight / 2 + 0.05, halfSpan / 2);
      slopeFront.rotation.x = theta;
      slopeFront.castShadow = !isSoftwareGl;
      slopeFront.receiveShadow = true;
      roofGroup.add(slopeFront);

      const slopeBack = new THREE.Mesh(slopeGeo, roofMat);
      slopeBack.position.set(0, roofHeight / 2 + 0.05, -halfSpan / 2);
      slopeBack.rotation.x = -theta;
      slopeBack.castShadow = !isSoftwareGl;
      slopeBack.receiveShadow = true;
      roofGroup.add(slopeBack);

      // Ridge cap along the peak
      const ridge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(fullLength + 0.14, 0.24, 0.34)),
        stdMat(ridgeCol, 0.5, 0.12, false)
      );
      ridge.position.set(0, roofHeight + 0.1, 0);
      roofGroup.add(ridge);

      targetGroup.add(roofGroup);
    };

    // 5. Roof assembly (ทรงจั่วทั้งหมด)
    const roofY = 0.45 + totalH;
    const roofH = Math.min(2.7, spec.depth * 0.34 + 0.85);
    if (spec.roofStyle === 'double-gable') {
      const halfD = spec.depth * 0.5;
      [-spec.depth * 0.25, spec.depth * 0.25].forEach((rz) => {
        const subRoof = new THREE.Group();
        subRoof.position.z = rz;
        addGableRoof(
          subRoof,
          roofY,
          spec.width,
          halfD,
          roofH * 0.78,
          spec.roofColor,
          spec.wallColor,
          spec.accentColor ?? spec.trimColor,
          'x'
        );
        group.add(subRoof);
      });
    } else {
      addGableRoof(
        group,
        roofY,
        spec.width,
        spec.depth,
        roofH,
        spec.roofColor,
        spec.wallColor,
        spec.accentColor ?? spec.trimColor,
        'x'
      );
    }

    // 6. Central Entrance Portico (if enabled)
    if (spec.hasPortico) {
      const portW = Math.min(4.8, spec.width * 0.28);
      const portD = 2.0;
      const portBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(portW, 0.5, portD)),
        stdMat(0xe2e8f0, 0.82, 0.02, false)
      );
      portBase.position.set(0, 0.25, spec.depth / 2 + portD * 0.45);
      group.add(portBase);

      // Columns
      const colH = totalH;
      [-portW * 0.4, portW * 0.4].forEach((cx) => {
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.2, colH, 8)),
          stdMat(0xf8fafc, 0.55, 0.05, true)
        );
        col.position.set(cx, 0.45 + colH / 2, spec.depth / 2 + portD * 0.78);
        group.add(col);
      });

      // Portico pitched gable roof (มุขจั่วหน้าอาคาร)
      const portRoofPivot = new THREE.Group();
      portRoofPivot.position.set(0, roofY - 0.1, spec.depth / 2 + portD * 0.42);
      portRoofPivot.rotation.y = Math.PI / 2;

      const portShape = new THREE.Shape();
      portShape.moveTo(-portW / 2, 0);
      portShape.lineTo(portW / 2, 0);
      portShape.lineTo(0, 1.55);
      portShape.closePath();

      const portGableGeo = trackGeo(
        new THREE.ExtrudeGeometry(portShape, {
          depth: portD + 0.6,
          bevelEnabled: false,
        })
      );
      portGableGeo.rotateY(Math.PI / 2);
      portGableGeo.translate(-(portD + 0.6) / 2, 0, 0);
      portRoofPivot.add(
        new THREE.Mesh(
          portGableGeo,
          stdMat(spec.porticoColor ?? spec.wallColor, 0.65, 0.08, true)
        )
      );

      const pHalfSpan = (portW + 0.9) / 2;
      const pTheta = Math.atan2(1.55, pHalfSpan);
      const pSlopeLen = Math.hypot(pHalfSpan, 1.55) + 0.12;
      const pSlopeGeo = trackGeo(new THREE.BoxGeometry(portD + 1.2, 0.18, pSlopeLen));
      const pRoofMat = stdMat(spec.roofColor, 0.54, 0.08, true);

      const pSlope1 = new THREE.Mesh(pSlopeGeo, pRoofMat);
      pSlope1.position.set(0, 1.55 / 2 + 0.04, pHalfSpan / 2);
      pSlope1.rotation.x = pTheta;
      portRoofPivot.add(pSlope1);

      const pSlope2 = new THREE.Mesh(pSlopeGeo, pRoofMat);
      pSlope2.position.set(0, 1.55 / 2 + 0.04, -pHalfSpan / 2);
      pSlope2.rotation.x = -pTheta;
      portRoofPivot.add(pSlope2);

      group.add(portRoofPivot);
    }

    // 7. Classroom Windows (Front & Back rows that glow warmly at night)
    const count = spec.windowsPerSide ?? Math.max(4, Math.floor(spec.width / 1.9));
    const span = spec.width - 2.2;
    const step = count > 1 ? span / (count - 1) : 0;

    for (let f = 0; f < spec.floors; f++) {
      const wy = 0.45 + f * spec.floorHeight + spec.floorHeight * 0.52;
      for (let i = 0; i < count; i++) {
        const wx = -span / 2 + i * step;
        // Skip center ground-floor door slot
        if (f === 0 && Math.abs(wx) < 1.1) continue;

        // Window frame + glowing pane on front & back
        [1, -1].forEach((dir) => {
          const frame = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.05, 1.15, 0.1)),
            stdMat(spec.trimColor, 0.65, 0.05, false)
          );
          frame.position.set(wx, wy, dir * (spec.depth / 2 + 0.02));
          group.add(frame);

          const pane = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.82, 0.92, 0.12)),
            f % 2 === 0 ? windowMat : darkWindowMat
          );
          pane.position.set(wx, wy, dir * (spec.depth / 2 + 0.04));
          group.add(pane);
        });
      }
    }

    // 8. Front Double Door
    const door = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 1.9, 0.15)),
      stdMat(0x78350f, 0.65, 0.08, false)
    );
    door.position.set(0, 0.45 + 0.95, spec.depth / 2 + 0.05);
    group.add(door);

    return group;
  };

  // Standalone Gable Roof helper for custom buildings (Canteen, Gym, Shrine, K3, Annex, Stage)
  const addStandaloneGableRoof = (
    targetGroup: THREE.Group,
    baseY: number,
    ridgeLength: number,
    gableSpan: number,
    roofHeight: number,
    roofCol: number,
    gableWallCol: number,
    ridgeCol: number,
    ridgeAxis: 'x' | 'z' = 'x',
    eaveOverhang = 0.65,
    gableOverhang = 0.55
  ) => {
    const roofGroup = new THREE.Group();
    roofGroup.position.y = baseY;
    if (ridgeAxis === 'z') {
      roofGroup.rotation.y = Math.PI / 2;
    }

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-gableSpan / 2, 0);
    gableShape.lineTo(gableSpan / 2, 0);
    gableShape.lineTo(0, roofHeight);
    gableShape.closePath();

    const gableGeo = trackGeo(
      new THREE.ExtrudeGeometry(gableShape, {
        depth: ridgeLength,
        bevelEnabled: false,
      })
    );
    gableGeo.rotateY(Math.PI / 2);
    gableGeo.translate(-ridgeLength / 2, 0, 0);

    const gableMesh = new THREE.Mesh(
      gableGeo,
      stdMat(gableWallCol, 0.75, 0.03, true)
    );
    gableMesh.castShadow = !isSoftwareGl;
    gableMesh.receiveShadow = true;
    roofGroup.add(gableMesh);

    const fullSpan = gableSpan + eaveOverhang * 2;
    const fullLength = ridgeLength + gableOverhang * 2;
    const halfSpan = fullSpan / 2;
    const theta = Math.atan2(roofHeight, halfSpan);
    const slopeLen = Math.hypot(halfSpan, roofHeight) + 0.16;
    const roofMat = stdMat(roofCol, 0.56, 0.08, true);

    const slopeGeo = trackGeo(new THREE.BoxGeometry(fullLength, 0.22, slopeLen));

    const slopeFront = new THREE.Mesh(slopeGeo, roofMat);
    slopeFront.position.set(0, roofHeight / 2 + 0.05, halfSpan / 2);
    slopeFront.rotation.x = theta;
    slopeFront.castShadow = !isSoftwareGl;
    slopeFront.receiveShadow = true;
    roofGroup.add(slopeFront);

    const slopeBack = new THREE.Mesh(slopeGeo, roofMat);
    slopeBack.position.set(0, roofHeight / 2 + 0.05, -halfSpan / 2);
    slopeBack.rotation.x = -theta;
    slopeBack.castShadow = !isSoftwareGl;
    slopeBack.receiveShadow = true;
    roofGroup.add(slopeBack);

    const ridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(fullLength + 0.14, 0.24, 0.34)),
      stdMat(ridgeCol, 0.5, 0.12, false)
    );
    ridge.position.set(0, roofHeight + 0.1, 0);
    roofGroup.add(ridge);

    targetGroup.add(roofGroup);
  };

  // --- BUILD ALL LANDMARKS MATCHING MAP POSITIONS ---

  // A. อาคารเฉลิมพระเกียรติ (Front Center-West hero 2-story building)
  const chalermGroup = createClassroomBuilding({
    locationId: 'chalerm-phrakiat',
    width: 21,
    depth: 6.8,
    floors: 2,
    floorHeight: 2.55,
    wallColor: 0xfef08a,
    roofColor: 0xe11d48,
    trimColor: 0xf8fafc,
    accentColor: 0xfacc15,
    hasPortico: true,
    porticoColor: 0xfacc15,
    windowsPerSide: 10,
  });
  chalermGroup.position.set(-8, 0, 26);
  registerBuilding('chalerm-phrakiat', chalermGroup);

  // B. โรงอาหาร (Canteen, SW corner)
  const canteenGroup = new THREE.Group();
  addShadowPad(canteenGroup, 10, 6.5);
  const cPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.4, 0.35, 6.8)),
    stdMat(0xd6d3d1, 0.85, 0.02, false)
  );
  cPlinth.position.y = 0.175;
  cPlinth.receiveShadow = true;
  canteenGroup.add(cPlinth);

  const cBackWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.6, 2.7, 1.2)),
    stdMat(0xfef3c7, 0.78, 0.02, false)
  );
  cBackWall.position.set(0, 1.7, -2.3);
  cBackWall.castShadow = !isSoftwareGl;
  canteenGroup.add(cBackWall);

  // Open-air canteen pillars
  [-4.4, -1.5, 1.5, 4.4].forEach((px) => {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 2.7, 0.32)),
      stdMat(0xffffff, 0.65, 0.04, false)
    );
    pillar.position.set(px, 1.7, 2.7);
    pillar.castShadow = !isSoftwareGl;
    canteenGroup.add(pillar);
  });

  // Canteen cute colorful dining tables & warm interior light strip
  [-2.6, 0, 2.6].forEach((tx) => {
    const table = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.7, 0.55, 1.1)),
      stdMat(0xfb923c, 0.65, 0.04, false)
    );
    table.position.set(tx, 0.62, 0.5);
    canteenGroup.add(table);
  });
  const cLightPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.15, 0.45)),
    windowMat
  );
  cLightPanel.position.set(0, 2.85, 0.5);
  canteenGroup.add(cLightPanel);

  addStandaloneGableRoof(
    canteenGroup,
    3.05,
    9.6,
    6.2,
    2.2,
    0xef4444,
    0xfef3c7,
    0xfca5a5,
    'x'
  );

  canteenGroup.position.set(-32, 0, 28);
  registerBuilding('canteen', canteenGroup);

  // C. 1. อาคารฟ้า ป.4-ป.6 (Directly behind อาคารเฉลิมพระเกียรติ)
  const bldg1Group = createClassroomBuilding({
    locationId: 'building-1-blue',
    width: 21,
    depth: 5.8,
    floors: 2,
    floorHeight: 2.4,
    wallColor: 0xf0f9ff,
    roofColor: 0x0284c7,
    trimColor: 0x38bdf8,
    accentColor: 0x0369a1,
    hasBalcony: true,
    windowsPerSide: 10,
  });
  bldg1Group.position.set(-9, 0, 14);
  registerBuilding('building-1-blue', bldg1Group);

  // D. องค์พระ / ศาลาพระพุทธรูป (East of Building 1, golden Thai pavilion + Buddha)
  const shrineGroup = new THREE.Group();
  addShadowPad(shrineGroup, 5, 5);
  const sBase1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.45, 4.4)),
    stdMat(0xf8fafc, 0.72, 0.05, false)
  );
  sBase1.position.y = 0.225;
  sBase1.receiveShadow = true;
  shrineGroup.add(sBase1);

  const sBase2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.45, 3.4)),
    stdMat(0xfef08a, 0.55, 0.15, false)
  );
  sBase2.position.y = 0.675;
  shrineGroup.add(sBase2);

  // 4 Gold-white pillars
  [
    [-1.3, -1.3],
    [1.3, -1.3],
    [-1.3, 1.3],
    [1.3, 1.3],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.5, 8)),
      stdMat(0xfde047, 0.35, 0.65, true)
    );
    col.position.set(px, 2.1, pz);
    col.castShadow = !isSoftwareGl;
    shrineGroup.add(col);
  });

  // Golden Buddha Statue (sculpted multi-part low-poly)
  const goldMat = stdMat(0xfacc15, 0.25, 0.85, true);
  const buddhaPedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.65, 0.85, 0.55, 8)),
    goldMat
  );
  buddhaPedestal.position.y = 1.15;
  shrineGroup.add(buddhaPedestal);

  const buddhaTorso = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.62, 1.05, 7)),
    goldMat
  );
  buddhaTorso.position.y = 1.85;
  shrineGroup.add(buddhaTorso);

  const buddhaHead = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(0.32, 0)),
    goldMat
  );
  buddhaHead.position.y = 2.52;
  shrineGroup.add(buddhaHead);

  const buddhaCrown = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.12, 0.32, 6)),
    goldMat
  );
  buddhaCrown.position.y = 2.92;
  shrineGroup.add(buddhaCrown);

  // Tiered Thai gable roof (หลังคาทรงจั่วซ้อน 2 ชั้น)
  addStandaloneGableRoof(
    shrineGroup,
    3.3,
    3.2,
    3.2,
    1.15,
    0xeab308,
    0xfef08a,
    0xfacc15,
    'z',
    0.5,
    0.45
  );
  addStandaloneGableRoof(
    shrineGroup,
    4.1,
    2.1,
    2.1,
    1.05,
    0xf59e0b,
    0xfef08a,
    0xfde047,
    'z',
    0.4,
    0.35
  );

  const sSpire = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.22, 0.85, 6)),
    goldMat
  );
  sSpire.position.y = 5.55;
  shrineGroup.add(sSpire);

  shrineGroup.position.set(7.5, 0, 15);
  registerBuilding('buddha-shrine', shrineGroup);

  // E. โรงยิม (Gymnasium + adjacent Flagpole)
  const gymGroup = new THREE.Group();
  addShadowPad(gymGroup, 13.5, 8.5);
  const gymPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.6, 0.4, 8.6)),
    stdMat(0xcbd5e1, 0.85, 0.02, false)
  );
  gymPlinth.position.y = 0.2;
  gymPlinth.receiveShadow = true;
  gymGroup.add(gymPlinth);

  const gymBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.8, 3.8, 7.8)),
    stdMat(0xe2e8f0, 0.72, 0.04, false)
  );
  gymBody.position.y = 2.3;
  gymBody.castShadow = !isSoftwareGl;
  gymBody.receiveShadow = true;
  gymGroup.add(gymBody);

  // High clerestory windows on gym
  for (let i = -2; i <= 2; i++) {
    const gw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.85, 7.95)), windowMat);
    gw.position.set(i * 2.2, 3.4, 0);
    gymGroup.add(gw);
  }
  const gymDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 2.2, 0.2)),
    stdMat(0x2563eb, 0.55, 0.1, false)
  );
  gymDoor.position.set(0, 1.5, 3.92);
  gymGroup.add(gymDoor);

  addStandaloneGableRoof(
    gymGroup,
    4.2,
    12.8,
    7.8,
    2.6,
    0x64748b,
    0xe2e8f0,
    0x3b82f6,
    'x'
  );

  gymGroup.position.set(1, 0, 3);
  registerBuilding('gymnasium', gymGroup);

  // F. 4. อาคารอนุบาล 1-2 (Coral/Red double-ridge kindergarten)
  const bldg4Group = createClassroomBuilding({
    locationId: 'building-4-k12',
    width: 14,
    depth: 9.2,
    floors: 1,
    floorHeight: 2.75,
    wallColor: 0xfffbeb,
    roofColor: 0xf43f5e,
    trimColor: 0xfda4af,
    accentColor: 0xfb7185,
    roofStyle: 'double-gable',
    windowsPerSide: 6,
  });
  bldg4Group.position.set(-18, 0, 2);
  registerBuilding('building-4-k12', bldg4Group);

  // G. 2. อาคารอนุบาล 3 (Twin purple-roofed buildings + white courtyard wall + slide)
  const bldg2Group = new THREE.Group();
  addShadowPad(bldg2Group, 14, 15);

  // Low courtyard wall around K3
  const k3Floor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14.5, 0.12, 16)),
    stdMat(0xd9f99d, 0.9, 0.0, false)
  );
  k3Floor.position.y = 0.06;
  k3Floor.receiveShadow = true;
  bldg2Group.add(k3Floor);

  const createPurpleWing = (offsetX: number, offsetZ: number) => {
    const wing = new THREE.Group();
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.6, 0.35, 11.4)),
      stdMat(0xe2e8f0, 0.85, 0.02, false)
    );
    plinth.position.y = 0.175;
    wing.add(plinth);

    const wall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 2.5, 10.8)),
      stdMat(0xfef9c3, 0.78, 0.03, false)
    );
    wall.position.y = 1.6;
    wall.castShadow = !isSoftwareGl;
    wall.receiveShadow = true;
    wing.add(wall);

    // Side windows
    for (let i = -2; i <= 2; i++) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.32, 0.95, 1.15)), windowMat);
      win.position.set(0, 1.75, i * 2.0);
      wing.add(win);
    }

    addStandaloneGableRoof(
      wing,
      2.85,
      10.8,
      4.2,
      2.0,
      0x9333ea,
      0xfef9c3,
      0xc084fc,
      'z'
    );

    wing.position.set(offsetX, 0, offsetZ);
    wing.rotation.y = 0.18;
    return wing;
  };
  bldg2Group.add(createPurpleWing(-3.4, 0));
  bldg2Group.add(createPurpleWing(3.2, -0.5));

  // Cute playground slide in front of K3
  const slideStairs = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 1.3, 0.8)),
    stdMat(0xf59e0b, 0.6, 0.05, true)
  );
  slideStairs.position.set(0, 0.7, 6.4);
  bldg2Group.add(slideStairs);
  const slideChute = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.65, 0.15, 2.0)),
    stdMat(0x38bdf8, 0.4, 0.1, false)
  );
  slideChute.position.set(0, 0.72, 7.5);
  slideChute.rotation.x = 0.52;
  bldg2Group.add(slideChute);

  bldg2Group.position.set(-34, 0, 3);
  registerBuilding('building-2-k3', bldg2Group);

  // H. 3. อาคารสีเหลือง ป.1-ป.3 (2-story sunny yellow building in NW)
  const bldg3Group = createClassroomBuilding({
    locationId: 'building-3-yellow',
    width: 15,
    depth: 5.8,
    floors: 2,
    floorHeight: 2.35,
    wallColor: 0xfde047,
    roofColor: 0xfacc15,
    trimColor: 0xffffff,
    accentColor: 0xeab308,
    hasPortico: true,
    porticoColor: 0xf97316,
    windowsPerSide: 7,
  });
  bldg3Group.position.set(-18, 0, -14);
  registerBuilding('building-3-yellow', bldg3Group);

  // I. อาคารสีเขียวมัธยม ม.1-ม.3 (Angled 2-story teal/green building NW of football field)
  const greenSecGroup = createClassroomBuilding({
    locationId: 'green-secondary',
    width: 13.5,
    depth: 5.5,
    floors: 2,
    floorHeight: 2.3,
    wallColor: 0xf0fdf4,
    roofColor: 0x0f766e,
    trimColor: 0x16a34a,
    accentColor: 0x15803d,
    windowsPerSide: 6,
  });
  greenSecGroup.position.set(-7, 0, -25);
  greenSecGroup.rotation.y = 0.36;
  registerBuilding('green-secondary', greenSecGroup);

  // J. 8. อาคารสีชมพู (North 2-story pink building + cute orange annex pavilion)
  const bldg8Group = createClassroomBuilding({
    locationId: 'building-8-pink',
    width: 22,
    depth: 5.8,
    floors: 2,
    floorHeight: 2.35,
    wallColor: 0xfbcfe8,
    roofColor: 0x4f46e5,
    trimColor: 0xf472b6,
    accentColor: 0xec4899,
    hasPortico: true,
    porticoColor: 0xf472b6,
    windowsPerSide: 10,
  });
  bldg8Group.position.set(14, 0, -31);
  registerBuilding('building-8-pink', bldg8Group);

  // Cute small orange-roofed pavilion beside Building 8 (top-right on reference map)
  const annexGroup = new THREE.Group();
  const annexWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.5, 2.3, 4.2)),
    stdMat(0xfef3c7, 0.78, 0.02, false)
  );
  annexWall.position.y = 1.15;
  annexWall.castShadow = !isSoftwareGl;
  annexGroup.add(annexWall);
  const annexWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.9, 4.32)), windowMat);
  annexWin.position.y = 1.3;
  annexGroup.add(annexWin);
  addStandaloneGableRoof(
    annexGroup,
    2.3,
    4.5,
    4.2,
    1.7,
    0xf97316,
    0xfef3c7,
    0xfdba74,
    'x'
  );
  annexGroup.position.set(30.5, 0, -30.5);
  root.add(annexGroup);

  // K. 9. สนามกีฬา (สนามฟุตบอล) (Large sports pitch with track border, goals & floodlights)
  const fieldGroup = new THREE.Group();
  // Terracotta track perimeter
  const trackBorder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(29.5, 0.07, 19.5)),
    stdMat(0xea580c, 0.85, 0.02, false)
  );
  trackBorder.position.y = 0.035;
  trackBorder.receiveShadow = true;
  fieldGroup.add(trackBorder);

  const pitchMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(26.5, 0.09, 17)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: pitchTex,
        roughness: 0.82,
        metalness: 0.02,
      })
    )
  );
  pitchMesh.position.y = 0.05;
  pitchMesh.receiveShadow = true;
  fieldGroup.add(pitchMesh);

  // Two white football goals at West & East ends
  const goalPostMat = stdMat(0xffffff, 0.35, 0.3, false);
  const goalNetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.45,
      wireframe: true,
    })
  );
  [-11.8, 11.8].forEach((gx) => {
    const goal = new THREE.Group();
    const barTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8)), goalPostMat);
    barTop.rotation.x = Math.PI / 2;
    barTop.position.set(0, 1.65, 0);
    goal.add(barTop);

    [-1.7, 1.7].forEach((gz) => {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 8)), goalPostMat);
      post.position.set(0, 0.85, gz);
      goal.add(post);
    });

    const net = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.6, 3.3)), goalNetMat);
    net.position.set(gx < 0 ? -0.48 : 0.48, 0.82, 0);
    goal.add(net);

    goal.position.set(gx, 0.08, 0);
    fieldGroup.add(goal);
  });

  // 4 Stadium corner floodlights
  [
    [-14.2, -9.2],
    [14.2, -9.2],
    [-14.2, 9.2],
    [14.2, 9.2],
  ].forEach(([fx, fz]) => {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 6.2, 8)),
      stdMat(0x94a3b8, 0.4, 0.65, true)
    );
    pole.position.set(fx, 3.1, fz);
    fieldGroup.add(pole);

    const head = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.1, 0.45, 0.4)),
      lampBulbMaterial
    );
    head.position.set(fx, 6.2, fz);
    head.lookAt(0, 0, 0);
    fieldGroup.add(head);
  });

  fieldGroup.position.set(14, 0, -9);
  registerBuilding('football-field', fieldGroup);

  // L. 5. ลานปูน (ลานกิจกรรมเอนกประสงค์)
  const plazaGroup = new THREE.Group();
  const courtSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.5, 0.1, 13.5)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: courtTex,
        roughness: 0.82,
        metalness: 0.02,
      })
    )
  );
  courtSlab.position.y = 0.05;
  courtSlab.receiveShadow = true;
  plazaGroup.add(courtSlab);

  // Small covered activity stage at east edge
  const stageBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.55, 6.2)),
    stdMat(0xfbbf24, 0.7, 0.05, false)
  );
  stageBase.position.set(5.2, 0.3, 0);
  plazaGroup.add(stageBase);

  const stageRoofPivot = new THREE.Group();
  stageRoofPivot.position.set(5.2, 0, 0);
  addStandaloneGableRoof(
    stageRoofPivot,
    2.75,
    6.2,
    2.6,
    1.05,
    0x3b82f6,
    0xe0f2fe,
    0xfacc15,
    'z',
    0.35,
    0.35
  );
  plazaGroup.add(stageRoofPivot);

  [-2.6, 2.6].forEach((sz) => {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 8)),
      stdMat(0xf8fafc, 0.5, 0.1, true)
    );
    col.position.set(4.1, 1.65, sz);
    plazaGroup.add(col);
  });

  plazaGroup.position.set(27, 0, 8);
  registerBuilding('activity-plaza', plazaGroup);

  // M. สวนหย่อม (Garden with winding stone path, colorful flower shrubs & benches)
  const gardenGroup = new THREE.Group();
  const gardenLawn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(6.8, 6.8, 0.1, 16)),
    stdMat(0x4ade80, 0.88, 0.0, true)
  );
  gardenLawn.position.y = 0.05;
  gardenLawn.receiveShadow = true;
  gardenGroup.add(gardenLawn);

  // Stepping stones path
  for (let i = 0; i < 7; i++) {
    const stone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 7)),
      stdMat(0xe2e8f0, 0.85, 0.0, true)
    );
    stone.position.set(Math.sin(i * 0.7) * 1.6, 0.1, -4 + i * 1.35);
    gardenGroup.add(stone);
  }

  // Cute garden benches
  [-2.8, 2.8].forEach((bx) => {
    const bench = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 0.42, 0.65)),
      stdMat(0xd97706, 0.7, 0.05, false)
    );
    bench.position.set(bx, 0.35, bx > 0 ? 1.5 : -1.5);
    bench.rotation.y = bx > 0 ? -0.4 : 0.4;
    gardenGroup.add(bench);
  });

  // Pink & magenta low-poly flower clusters
  const flowerColors = [0xec4899, 0xf43f5e, 0xfacc15, 0xd946ef];
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const rad = 2.6 + (i % 3) * 1.1;
    const flower = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(0.52 + (i % 2) * 0.18, 0)),
      stdMat(flowerColors[i % flowerColors.length], 0.72, 0.02, true)
    );
    flower.position.set(Math.cos(ang) * rad, 0.45, Math.sin(ang) * rad);
    flower.castShadow = !isSoftwareGl;
    gardenGroup.add(flower);
  }

  gardenGroup.position.set(27, 0, 21);
  registerBuilding('garden', gardenGroup);

  // N. ประตูทางเข้าหลักและป้ายชื่อโรงเรียน (Main Gate + School Entrance Sign)
  const gateGroup = new THREE.Group();

  // Twin gate pillars & Thai arch
  [-4.2, 4.2].forEach((px) => {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.0, 3.6, 1.0)),
      stdMat(0xfef08a, 0.65, 0.05, false)
    );
    pillar.position.set(px - 5, 1.8, 0);
    pillar.castShadow = !isSoftwareGl;
    gateGroup.add(pillar);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.9, 0.9, 4)),
      stdMat(0x2563eb, 0.5, 0.1, true)
    );
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px - 5, 4.0, 0);
    gateGroup.add(cap);
  });

  const gateArch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 0.65, 0.85)),
    stdMat(0x1d4ed8, 0.45, 0.15, false)
  );
  gateArch.position.set(-5, 3.75, 0);
  gateGroup.add(gateArch);

  const gatePeak = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.4, 1.3, 3)),
    stdMat(0xfacc15, 0.35, 0.4, true)
  );
  gatePeak.rotation.x = Math.PI / 2;
  gatePeak.rotation.z = Math.PI;
  gatePeak.scale.set(1.3, 0.4, 0.8);
  gatePeak.position.set(-5, 4.45, 0);
  gateGroup.add(gatePeak);

  // Open iron gate wings
  [-7.5, -2.5].forEach((gx) => {
    const wing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 1.9, 0.16)),
      stdMat(0x334155, 0.4, 0.7, false)
    );
    wing.position.set(gx, 1.0, 0.1);
    gateGroup.add(wing);
  });

  // Ornate School Sign Board to the right of the gate
  const signPedestal = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, 0.75, 1.4)),
    stdMat(0xfef9c3, 0.72, 0.04, false)
  );
  signPedestal.position.set(6.8, 0.375, 0.3);
  gateGroup.add(signPedestal);

  [-4.6, 4.6].forEach((sx) => {
    const sp = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 4.1, 0.95)),
      stdMat(0xfef08a, 0.65, 0.05, false)
    );
    sp.position.set(6.8 + sx, 2.05, 0.3);
    gateGroup.add(sp);

    const sCap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.85, 0.8, 4)),
      stdMat(0xfacc15, 0.35, 0.5, true)
    );
    sCap.rotation.y = Math.PI / 4;
    sCap.position.set(6.8 + sx, 4.45, 0.3);
    gateGroup.add(sCap);
  });

  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 3.0, 0.45)),
    signGlowMaterial
  );
  signBoard.position.set(6.8, 2.35, 0.3);
  signBoard.castShadow = !isSoftwareGl;
  gateGroup.add(signBoard);

  gateGroup.position.set(19, 0, 36.2);
  registerBuilding('main-gate', gateGroup);

  // 5. Two Animated Thai Flagpoles (1. Courtyard near Gym, 2. North Podium in front of Bldg 8)
  const addFlagpole = (x: number, z: number, height: number, phase: number) => {
    const fg = new THREE.Group();
    const base1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.6, 1.9, 0.45, 12)),
      stdMat(0xf8fafc, 0.7, 0.05, true)
    );
    base1.position.y = 0.225;
    fg.add(base1);
    const base2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.0, 1.25, 0.45, 12)),
      stdMat(0xfde047, 0.45, 0.25, true)
    );
    base2.position.y = 0.675;
    fg.add(base2);

    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.13, height, 8)),
      stdMat(0xf1f5f9, 0.25, 0.85, false)
    );
    pole.position.y = 0.8 + height / 2;
    pole.castShadow = !isSoftwareGl;
    fg.add(pole);

    const finial = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 8, 8)),
      stdMat(0xfacc15, 0.25, 0.85, false)
    );
    finial.position.y = 0.8 + height + 0.1;
    fg.add(finial);

    const flagGeo = trackGeo(new THREE.PlaneGeometry(2.2, 1.4, 10, 4));
    flagGeo.translate(1.1, 0, 0); // pivot at left edge on pole
    const basePositions = new Float32Array(flagGeo.attributes.position.array);
    const flagMesh = new THREE.Mesh(
      flagGeo,
      trackMat(
        new THREE.MeshStandardMaterial({
          map: flagTex,
          side: THREE.DoubleSide,
          roughness: 0.75,
          metalness: 0.02,
        })
      )
    );
    flagMesh.position.set(0.08, 0.8 + height - 0.85, 0);
    fg.add(flagMesh);

    flags.push({ mesh: flagMesh, basePositions, phase });
    fg.position.set(x, 0, z);
    root.add(fg);
  };
  addFlagpole(-0.5, 7.8, 7.6, 0);
  addFlagpole(14, -22.5, 8.8, 1.7);

  // 6. Campus Streetlamps & Night PointLights
  const lampPositions: [number, number][] = [
    [10.2, 34.5],
    [17.8, 34.5],
    [10.2, 26],
    [17.8, 26],
    [10.2, 17.5],
    [17.8, 17.5],
    [10.2, 9],
    [17.8, 9],
    [-22, 35],
    [-8, 35],
    [4, 35],
    [26, 34],
    [34, 24],
    [34, 10],
    [-28, 16],
    [-26, -6],
    [-12, -20],
    [14, -20],
  ];

  const lampPostMat = stdMat(0x1e293b, 0.45, 0.65, true);
  lampPositions.forEach(([lx, lz]) => {
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 0.4, 6)),
      lampPostMat
    );
    base.position.y = 0.2;
    lamp.add(base);

    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 6)),
      lampPostMat
    );
    pole.position.y = 2.0;
    lamp.add(pole);

    const bulb = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(0.32, 0)),
      lampBulbMaterial
    );
    bulb.position.y = 3.95;
    lamp.add(bulb);

    const hat = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.45, 0.35, 6)),
      lampPostMat
    );
    hat.position.y = 4.25;
    lamp.add(hat);

    lamp.position.set(lx, 0, lz);
    root.add(lamp);
  });

  // Selective warm PointLights for night ambiance (high visual impact, low shader cost)
  const nightLightZones: [number, number, number, number, number][] = [
    [14, 5.5, 32, 0xffd166, 26], // Main gate & school sign
    [-8, 5.5, 30, 0xffcf6e, 28], // Front of Chalerm Phrakiat
    [-10, 5.5, 16, 0xffcf6e, 26], // Building 1 & courtyard
    [7.5, 4.5, 16, 0xfbbf24, 16], // Golden Buddha shrine glow
    [-28, 5.0, 12, 0xffcf6e, 26], // West kindergarten wing & canteen
    [-16, 5.5, -14, 0xffcf6e, 26], // Building 3 & green secondary
    [14, 8.5, -9, 0xfff3c4, 38], // Football field floodlight glow
    [27, 5.0, 14, 0xffd166, 24], // Activity plaza & garden
  ];
  nightLightZones.forEach(([x, y, z, color, dist]) => {
    const pl = new THREE.PointLight(color, 0, dist, 1.5);
    pl.position.set(x, y, z);
    nightLights.push(pl);
    root.add(pl);
  });

  // 7. Instanced Low-Poly Trees (>130 trees matching perimeter & courtyard groves on map)
  const treeCoords: [number, number, number][] = [];
  // Perimeter trees along back, left, right, front
  for (let x = -43; x <= 37; x += 5.2) {
    treeCoords.push([x + (x % 3) * 0.4, -36.5, 1.0 + Math.abs(Math.sin(x)) * 0.35]);
    if (x < 6 || x > 34) {
      treeCoords.push([x, 34.5, 0.9 + Math.abs(Math.cos(x)) * 0.3]);
    }
  }
  for (let z = -33; z <= 32; z += 5.4) {
    treeCoords.push([-43, z, 1.05 + Math.abs(Math.sin(z)) * 0.3]);
    treeCoords.push([37.2, z, 1.0 + Math.abs(Math.cos(z)) * 0.3]);
  }
  // Campus interior accent trees matching map illustration
  const interiorTrees: [number, number, number][] = [
    [-23, 28, 1.05],
    [-25, 23, 0.95],
    [-39, 24, 1.1],
    [-39, 17, 1.0],
    [-26, 15, 0.95],
    [-25, -4, 1.05],
    [-34, -12, 1.15],
    [-29, -18, 1.1],
    [-27, -25, 1.0],
    [-19, -24, 1.1],
    [-13, -32, 1.05],
    [-2, -33, 1.1],
    [28, -22, 1.05],
    [34, -16, 1.1],
    [34, -4, 1.0],
    [35, 15, 0.95],
    [20, 17, 0.9],
    [20, 26, 0.9],
    [34, 28, 1.0],
    [4, 25, 0.95],
    [-21, 33, 0.9],
    // Outer street trees along front avenue
    [-36, 51, 1.15],
    [-22, 51, 1.05],
    [-8, 51, 1.1],
    [6, 51, 1.05],
    [26, 51, 1.15],
    [40, 51, 1.05],
  ];
  treeCoords.push(...interiorTrees);

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.7, 6));
  trunkGeo.translate(0, 0.85, 0);
  const trunkMat = stdMat(0x92400e, 0.88, 0.0, true);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunkInst.castShadow = !isSoftwareGl;

  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.45, 0));
  crownGeo.translate(0, 2.55, 0);
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  crownInst.castShadow = !isSoftwareGl;
  crownInst.receiveShadow = true;

  const crownTopGeo = trackGeo(new THREE.IcosahedronGeometry(1.02, 0));
  crownTopGeo.translate(0.25, 3.65, 0.15);
  const crownTopInst = new THREE.InstancedMesh(crownTopGeo, crownMat, treeCoords.length);
  crownTopInst.castShadow = !isSoftwareGl;

  const greenPalette = [
    new THREE.Color(0x22c55e),
    new THREE.Color(0x4ade80),
    new THREE.Color(0x84cc16),
    new THREE.Color(0x16a34a),
    new THREE.Color(0x65a30d),
  ];

  treeCoords.forEach(([tx, tz, sc], idx) => {
    const rot = (idx * 1.37) % (Math.PI * 2);
    dummy.position.set(tx, 0, tz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(sc, sc * (0.92 + (idx % 3) * 0.08), sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setMatrixAt(idx, dummy.matrix);
    crownTopInst.setMatrixAt(idx, dummy.matrix);

    const col = greenPalette[idx % greenPalette.length];
    crownInst.setColorAt(idx, col);
    crownTopInst.setColorAt(idx, greenPalette[(idx + 1) % greenPalette.length]);
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  crownTopInst.computeBoundingSphere();
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  if (crownTopInst.instanceColor) crownTopInst.instanceColor.needsUpdate = true;
  root.add(trunkInst, crownInst, crownTopInst);

  // 8. Low-Poly Fluffy Clouds
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
    })
  );
  const cloudPositions: [number, number, number, number][] = [
    [-48, 36, -32, 1.3],
    [-12, 41, -48, 1.5],
    [34, 38, -36, 1.2],
    [54, 35, 10, 1.15],
    [-55, 37, 16, 1.25],
    [8, 43, 38, 1.1],
  ];
  cloudPositions.forEach(([cx, cy, cz, sc]) => {
    const cg = new THREE.Group();
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 2.4],
      [-2.1, -0.35, 0.2, 1.8],
      [2.1, -0.3, -0.2, 1.9],
      [0.4, 0.8, 0.3, 1.6],
    ];
    puffs.forEach(([px, py, pz, r]) => {
      const puff = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(r, 1)), cloudMat);
      puff.position.set(px, py, pz);
      cg.add(puff);
    });
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    clouds.push(cg);
    root.add(cg);
  });

  // 9. Sun Disc, Moon & Twinkling Stars for Day/Night Cycle
  const sunDisc = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(4.8, 16, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }))
  );
  root.add(sunDisc);

  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.5, 16, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }))
  );
  moonGroup.add(moonMesh);
  root.add(moonGroup);

  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 175;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMaterial = trackMat(
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.5,
      transparent: true,
      opacity: 0,
      sizeAttenuation: true,
    })
  );
  const starField = new THREE.Points(starGeo, starMaterial);
  root.add(starField);

  // 10. Ground Selection Ring (highlights active building cleanly)
  const selectionRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.6, 5.4, 36)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    )
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.14;
  selectionRing.visible = false;
  root.add(selectionRing);

  // 11. Front Road Traffic (รถวิ่งไปมาหน้าโรงเรียน 2 เลน)
  const tireMat = stdMat(0x1e293b, 0.85, 0.1, true);
  const hubMat = stdMat(0xe2e8f0, 0.3, 0.7, true);
  const carGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.35,
    })
  );

  const createCuteVehicle = (
    kind: 'sedan' | 'van' | 'pickup',
    bodyColor: number,
    stripeColor?: number
  ): THREE.Group => {
    const vg = new THREE.Group();
    const len = kind === 'van' ? 4.2 : kind === 'pickup' ? 3.8 : 3.3;
    const width = 1.65;

    // Lower body
    const bodyH = kind === 'van' ? 1.15 : 0.72;
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, bodyH, width)),
      stdMat(bodyColor, 0.45, 0.18, false)
    );
    body.position.y = 0.35 + bodyH / 2;
    body.castShadow = !isSoftwareGl;
    vg.add(body);

    if (stripeColor !== undefined) {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(len + 0.03, 0.22, width + 0.03)),
        stdMat(stripeColor, 0.5, 0.1, false)
      );
      stripe.position.y = 0.75;
      vg.add(stripe);
    }

    // Upper cabin
    if (kind === 'van') {
      const cab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(len - 0.35, 0.75, width - 0.14)),
        stdMat(bodyColor, 0.45, 0.15, false)
      );
      cab.position.set(-0.08, 1.5, 0);
      cab.castShadow = !isSoftwareGl;
      vg.add(cab);

      const sideWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(len - 0.75, 0.5, width - 0.08)),
        carGlassMat
      );
      sideWin.position.set(-0.08, 1.48, 0);
      vg.add(sideWin);

      const frontWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.12, 0.5, width - 0.3)),
        carGlassMat
      );
      frontWin.position.set(len / 2 - 0.16, 1.45, 0);
      vg.add(frontWin);
    } else if (kind === 'pickup') {
      const cab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.45, 0.72, width - 0.14)),
        stdMat(bodyColor, 0.45, 0.18, false)
      );
      cab.position.set(0.45, 1.38, 0);
      cab.castShadow = !isSoftwareGl;
      vg.add(cab);

      const cabWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.1, 0.48, width - 0.08)),
        carGlassMat
      );
      cabWin.position.set(0.48, 1.38, 0);
      vg.add(cabWin);

      const cargo = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.45, 0.25, width - 0.28)),
        stdMat(0x334155, 0.85, 0.1, false)
      );
      cargo.position.set(-1.05, 1.0, 0);
      vg.add(cargo);
    } else {
      const cab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.75, 0.62, width - 0.18)),
        stdMat(bodyColor, 0.45, 0.18, false)
      );
      cab.position.set(-0.12, 1.32, 0);
      cab.castShadow = !isSoftwareGl;
      vg.add(cab);

      const win = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.48, 0.44, width - 0.12)),
        carGlassMat
      );
      win.position.set(-0.12, 1.32, 0);
      vg.add(win);
    }

    // 4 Wheels + Hubcaps
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12));
    wheelGeo.rotateX(Math.PI / 2);
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 8));
    hubGeo.rotateX(Math.PI / 2);
    const wx = len * 0.3;
    const wz = width * 0.48;
    [
      [wx, wz],
      [wx, -wz],
      [-wx, wz],
      [-wx, -wz],
    ].forEach(([px, pz]) => {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(px, 0.36, pz);
      vg.add(tire);
      const hub = new THREE.Mesh(hubGeo, hubMat);
      hub.position.set(px, 0.36, pz);
      vg.add(hub);
    });

    // Headlights (+X front) & Taillights (-X back)
    [-0.5, 0.5].forEach((lz) => {
      const hl = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.12, 0.22, 0.3)),
        headlightMaterial
      );
      hl.position.set(len / 2 + 0.01, 0.68, lz);
      vg.add(hl);

      const tl = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.12, 0.2, 0.28)),
        taillightMaterial
      );
      tl.position.set(-len / 2 - 0.01, 0.68, lz);
      vg.add(tl);
    });

    return vg;
  };

  const vehicleSpecs: {
    kind: 'sedan' | 'van' | 'pickup';
    color: number;
    stripe?: number;
    x: number;
    z: number;
    dir: 1 | -1;
    speed: number;
  }[] = [
    // Eastbound (+X, south lane Z = 45.7)
    { kind: 'van', color: 0xfacc15, stripe: 0x2563eb, x: -58, z: 45.7, dir: 1, speed: 7.2 },
    { kind: 'sedan', color: 0xef4444, x: -8, z: 45.7, dir: 1, speed: 9.0 },
    { kind: 'pickup', color: 0x10b981, x: 42, z: 45.7, dir: 1, speed: 8.1 },
    // Westbound (-X, north lane Z = 41.3)
    { kind: 'sedan', color: 0x3b82f6, x: 64, z: 41.3, dir: -1, speed: 8.6 },
    { kind: 'van', color: 0xf8fafc, stripe: 0xf97316, x: 12, z: 41.3, dir: -1, speed: 7.4 },
    { kind: 'sedan', color: 0xec4899, x: -42, z: 41.3, dir: -1, speed: 9.4 },
  ];

  vehicleSpecs.forEach((vs) => {
    const car = createCuteVehicle(vs.kind, vs.color, vs.stripe);
    car.position.set(vs.x, 0.08, vs.z);
    car.rotation.y = vs.dir === 1 ? 0 : Math.PI;
    root.add(car);
    vehicles.push({
      group: car,
      direction: vs.dir,
      speed: vs.speed,
      minX: -90,
      maxX: 98,
    });
  });

  // 12. Double-Track Railway & Moving Trains on the Right Side (ทางรถไฟ 2 รางด้านขวาของโรงเรียน)
  const railCenterX1 = 46.5;
  const railCenterX2 = 51.5;
  const railStartZ = -115;
  const railEndZ = 105;
  const railLen = railEndZ - railStartZ;
  const railMidZ = (railStartZ + railEndZ) / 2;

  // Gravel ballast bed under both tracks
  const ballast = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.8, 0.16, railLen)),
    stdMat(0x9ca3af, 0.94, 0.02, true)
  );
  ballast.position.set(49, -0.02, railMidZ);
  ballast.receiveShadow = true;
  root.add(ballast);

  // Wooden sleepers (InstancedMesh) for both tracks
  const sleeperSpacing = 1.45;
  const sleeperZs: number[] = [];
  for (let z = railStartZ + 1; z <= railEndZ - 1; z += sleeperSpacing) {
    // Skip sleeper protrusion inside asphalt road crossing
    if (z > 39.2 && z < 47.8) continue;
    sleeperZs.push(z);
  }
  const sleeperGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.1, 0.34));
  const sleeperMat = stdMat(0x78350f, 0.88, 0.02, true);
  const sleeperInst = new THREE.InstancedMesh(
    sleeperGeo,
    sleeperMat,
    sleeperZs.length * 2
  );
  sleeperInst.receiveShadow = true;
  let sIdx = 0;
  sleeperZs.forEach((sz) => {
    [railCenterX1, railCenterX2].forEach((rx) => {
      dummy.position.set(rx, 0.09, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(sIdx++, dummy.matrix);
    });
  });
  sleeperInst.computeBoundingSphere();
  root.add(sleeperInst);

  // 4 Metallic steel rails (2 per track)
  const steelRailMat = stdMat(0xcbd5e1, 0.28, 0.85, false);
  const railGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, railLen));
  [railCenterX1 - 0.72, railCenterX1 + 0.72, railCenterX2 - 0.72, railCenterX2 + 0.72].forEach(
    (rx) => {
      const rMesh = new THREE.Mesh(railGeo, steelRailMat);
      rMesh.position.set(rx, 0.19, railMidZ);
      root.add(rMesh);
    }
  );

  // Railway Level Crossing deck & Thai crossbuck warning signs at frontRoad (Z = 43.5)
  const crossingDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, 0.16, 9.6)),
    stdMat(0x64748b, 0.85, 0.05, false)
  );
  crossingDeck.position.set(49, 0.04, 43.5);
  crossingDeck.receiveShadow = true;
  root.add(crossingDeck);

  [
    [43.2, 38.2],
    [54.8, 48.8],
  ].forEach(([cx, cz]) => {
    const signGroup = new THREE.Group();
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8)),
      stdMat(0xf8fafc, 0.5, 0.2, true)
    );
    pole.position.y = 1.6;
    signGroup.add(pole);

    // X Crossbuck blades
    [-0.75, 0.75].forEach((rot) => {
      const blade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.4, 0.24, 0.08)),
        stdMat(0xfacc15, 0.45, 0.1, false)
      );
      blade.position.y = 2.75;
      blade.rotation.z = rot;
      signGroup.add(blade);
    });

    const warnLamp = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 8, 8)),
      taillightMaterial
    );
    warnLamp.position.y = 3.25;
    signGroup.add(warnLamp);

    signGroup.position.set(cx, 0.08, cz);
    root.add(signGroup);
  });

  // Helper to build a Multi-Car Low-Poly Train (Locomotive + 3 Passenger Carriages)
  const createTrain = (
    locoPrimary: number,
    locoSecondary: number,
    coachBody: number,
    coachStripe: number,
    roofColor: number
  ): THREE.Group => {
    const trainGroup = new THREE.Group();
    const trainWheelMat = stdMat(0x1e293b, 0.4, 0.75, true);

    const addBogies = (parent: THREE.Group, spanZ: number) => {
      const wGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 1.56, 10));
      wGeo.rotateZ(Math.PI / 2);
      [-spanZ, -spanZ + 1.0, spanZ - 1.0, spanZ].forEach((wz) => {
        const axle = new THREE.Mesh(wGeo, trainWheelMat);
        axle.position.set(0, 0.34, wz);
        parent.add(axle);
      });
    };

    // 1. Locomotive (Front faces +Z in local space)
    const loco = new THREE.Group();
    const locoLen = 7.4;
    const locoW = 2.1;

    const chassis = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(locoW + 0.1, 0.45, locoLen + 0.2)),
      stdMat(0x1e293b, 0.6, 0.4, false)
    );
    chassis.position.y = 0.65;
    loco.add(chassis);

    const locoBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(locoW, 1.85, locoLen - 0.6)),
      stdMat(locoPrimary, 0.45, 0.15, false)
    );
    locoBody.position.set(0, 1.8, -0.2);
    locoBody.castShadow = !isSoftwareGl;
    loco.add(locoBody);

    // Rounded/sloped locomotive nose facing +Z
    const locoNose = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(locoW - 0.08, 1.35, 1.0)),
      stdMat(locoSecondary, 0.45, 0.15, false)
    );
    locoNose.position.set(0, 1.55, locoLen / 2 - 0.35);
    locoNose.castShadow = !isSoftwareGl;
    loco.add(locoNose);

    // Side stripe on locomotive
    const locoStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(locoW + 0.06, 0.36, locoLen - 0.55)),
      stdMat(locoSecondary, 0.45, 0.15, false)
    );
    locoStripe.position.set(0, 1.45, -0.2);
    loco.add(locoStripe);

    // Cab windshield & side windows (glow at night)
    const cabWindshield = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(locoW - 0.35, 0.55, 0.12)),
      windowMat
    );
    cabWindshield.position.set(0, 2.38, locoLen / 2 - 0.52);
    loco.add(cabWindshield);

    const locoRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(locoW - 0.2, 0.28, locoLen - 1.0)),
      stdMat(roofColor, 0.55, 0.2, false)
    );
    locoRoof.position.set(0, 2.86, -0.2);
    loco.add(locoRoof);

    // Locomotive Headlight & Cowcatcher bumper
    const frontLamp = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 10)),
      headlightMaterial
    );
    frontLamp.rotation.x = Math.PI / 2;
    frontLamp.position.set(0, 1.65, locoLen / 2 + 0.16);
    loco.add(frontLamp);

    addBogies(loco, 2.2);
    loco.position.set(0, 0.22, 12.6);
    trainGroup.add(loco);

    // 2. Three Passenger Carriages behind Locomotive
    const coachLen = 7.4;
    const coachW = 2.08;
    const coachOffsets = [4.4, -3.8, -12.0];
    coachOffsets.forEach((cz) => {
      const coach = new THREE.Group();

      const cChassis = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(coachW + 0.06, 0.38, coachLen)),
        stdMat(0x334155, 0.65, 0.35, false)
      );
      cChassis.position.y = 0.62;
      coach.add(cChassis);

      const cBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(coachW, 1.85, coachLen)),
        stdMat(coachBody, 0.55, 0.1, false)
      );
      cBody.position.y = 1.72;
      cBody.castShadow = !isSoftwareGl;
      coach.add(cBody);

      const cStripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(coachW + 0.04, 0.35, coachLen + 0.02)),
        stdMat(coachStripe, 0.5, 0.12, false)
      );
      cStripe.position.y = 1.25;
      coach.add(cStripe);

      // Passenger windows along both sides (glow warm at night!)
      for (let wi = -2; wi <= 2; wi++) {
        const pWin = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(coachW + 0.08, 0.56, 0.85)),
          windowMat
        );
        pWin.position.set(0, 1.95, wi * 1.32);
        coach.add(pWin);
      }

      const cRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(coachW - 0.16, 0.3, coachLen - 0.15)),
        stdMat(roofColor, 0.55, 0.2, false)
      );
      cRoof.position.y = 2.78;
      coach.add(cRoof);

      // Roof AC pods
      [-1.8, 1.8].forEach((az) => {
        const ac = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.1, 0.22, 1.4)),
          stdMat(0xe2e8f0, 0.5, 0.2, false)
        );
        ac.position.set(0, 3.02, az);
        coach.add(ac);
      });

      addBogies(coach, 2.3);
      coach.position.set(0, 0.22, cz);
      trainGroup.add(coach);
    });

    return trainGroup;
  };

  // Train 1: Southbound (+Z) on Track 1 (X = 46.5) — SRT Yellow & Crimson Livery
  const train1 = createTrain(0xfacc15, 0xdc2626, 0xfef3c7, 0xdc2626, 0x64748b);
  train1.position.set(railCenterX1, 0, -35);
  root.add(train1);
  trains.push({
    group: train1,
    direction: 1,
    speed: 14.5,
    minZ: -115,
    maxZ: 105,
  });

  // Train 2: Northbound (-Z) on Track 2 (X = 51.5) — Sky-Blue & White Express Livery
  const train2 = createTrain(0x0284c7, 0xf8fafc, 0xf1f5f9, 0x0284c7, 0x475569);
  train2.position.set(railCenterX2, 0, 55);
  train2.rotation.y = Math.PI; // face -Z
  root.add(train2);
  trains.push({
    group: train2,
    direction: -1,
    speed: 13.0,
    minZ: -115,
    maxZ: 105,
  });

  return {
    root,
    buildingGroups,
    interactiveMeshes,
    windowMaterials,
    lampBulbMaterial,
    headlightMaterial,
    taillightMaterial,
    signGlowMaterial,
    nightLights,
    clouds,
    flags,
    vehicles,
    trains,
    starField,
    starMaterial,
    sunDisc,
    moonGroup,
    selectionRing,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
