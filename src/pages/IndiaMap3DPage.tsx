import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Box,
  CloudRain,
  Compass,
  Droplets,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  MapPin,
  Radio,
  RotateCcw,
  Search,
  Sun,
  Trees,
  Wind,
} from 'lucide-react';
import { useAquaCity } from '../context/AquaCityContext';
import { INDIA_WATER_HOTSPOTS, type IndiaWaterHotspot } from '../data/indiaGeo3d';
import indiaStatesRaw from '../data/indiaStatesGeo.json';
import { formatLiters } from '../lib/formatters';
import type { NavSection, ZoneStatus } from '../types/water';
import { DemoBadge, StatusPill, SurfaceCard } from '../components/ui/MotionPrimitives';

interface IndiaStateGeo {
  name: string;
  center: [number, number];
  rings: Array<Array<[number, number]>>;
}

const INDIA_STATES = indiaStatesRaw as IndiaStateGeo[];
const SKIP_STATE_LABELS = new Set([
  'Dadra and Nagar Haveli',
  'Daman and Diu',
  'Puducherry',
  'Delhi',
  'Chandigarh',
  'Andaman and Nicobar',
]);

const ZONE_COLOR_HEX: Record<ZoneStatus, number> = {
  healthy: 0x10b981,
  normal: 0x0ea5e9,
  low: 0xf97316,
  critical: 0xf43f5e,
};

interface IndiaMap3DPageProps {
  onNavigate: (section: NavSection) => void;
}

// Convert geo [lat, lng] near Butibori (center 20.922, 78.997) to 3D scene coords (X, Z)
function butiboriToXZ(lat: number, lng: number): [number, number] {
  const x = (lng - 78.997) * 520;
  const z = -(lat - 20.922) * 560;
  return [x, z];
}

// Convert India [lng, lat] (centered ~79.0E, 22.2N) to 3D scene coords (X, Z)
function indiaToXZ(lng: number, lat: number): [number, number] {
  const x = (lng - 79.0) * 1.15;
  const z = -(lat - 22.2) * 1.22;
  return [x, z];
}

function createLabelSprite(
  text: string,
  options: { primary?: boolean; darkTheme?: boolean } = {}
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const fontSize = options.primary ? 28 : 23;
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
  const textWidth = ctx.measureText(text).width;
  const padX = 18;
  const w = Math.ceil(textWidth + padX * 2);
  const h = options.primary ? 46 : 38;
  canvas.width = w * 2;
  canvas.height = h * 2;
  ctx.scale(2, 2);

  // Pill background
  const r = 10;
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, r);
  if (options.primary) {
    ctx.fillStyle = 'rgba(2, 132, 199, 0.94)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
  } else if (options.darkTheme !== false) {
    ctx.fillStyle = 'rgba(7, 22, 44, 0.88)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = 'rgba(11, 29, 57, 0.35)';
  }
  ctx.lineWidth = 1.5;
  ctx.fill();
  ctx.stroke();

  // Text
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle =
    options.primary || options.darkTheme !== false ? '#f8fafc' : '#0b1d39';
  ctx.fillText(text, w / 2, h / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(w * 0.022, h * 0.022, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function createStateLabelSprite(text: string, darkTheme: boolean): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  const label = text.toUpperCase();
  const w = Math.ceil(ctx.measureText(label).width + 16);
  const h = 28;
  canvas.width = w * 2;
  canvas.height = h * 2;
  ctx.scale(2, 2);

  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = darkTheme ? 'rgba(7, 18, 36, 0.88)' : 'rgba(255, 255, 255, 0.9)';
  ctx.strokeText(label, w / 2, h / 2);
  ctx.fillStyle = darkTheme ? 'rgba(186, 230, 253, 0.88)' : 'rgba(11, 29, 57, 0.82)';
  ctx.fillText(label, w / 2, h / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  );
  sprite.scale.set(w * 0.017, h * 0.017, 1);
  sprite.renderOrder = 12;
  return sprite;
}

export const IndiaMap3DPage: React.FC<IndiaMap3DPageProps> = ({ onNavigate }) => {
  const {
    state,
    liveWeather,
    weatherLoading,
    weatherError,
    nearbyVillages,
    nearbyReservoirs,
    villagesLoading,
    t,
    searchAndSetWeatherLocation,
    selectWeatherCoords,
  } = useAquaCity();

  const [showVillagesLayer, setShowVillagesLayer] = useState<boolean>(true);

  const [mapLocationQuery, setMapLocationQuery] = useState<string>(
    liveWeather?.locationName ?? 'Butibori'
  );

  useEffect(() => {
    if (liveWeather?.locationName) {
      setMapLocationQuery(liveWeather.locationName);
    }
  }, [liveWeather?.locationName]);

  const handleMapLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapLocationQuery.trim()) return;
    await searchAndSetWeatherLocation(mapLocationQuery.trim());
    setScope('india');
  };

  const threeContainerRef = useRef<HTMLDivElement | null>(null);
  const googleContainerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const spin360RemainingRef = useRef<number>(0);
  const savedCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(15, 25, 27));
  const savedTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  const [engine, setEngine] = useState<'three_3d' | 'google_3d'>(() =>
    localStorage.getItem('aquacity_3d_engine') === 'google_3d' ? 'google_3d' : 'three_3d'
  );
  const [scope, setScope] = useState<'india' | 'butibori'>('india');
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [zoneOpacity, setZoneOpacity] = useState<number>(85);
  const [showPipelines, setShowPipelines] = useState<boolean>(true);
  const [showSensors, setShowSensors] = useState<boolean>(true);
  const [showCityLabels, setShowCityLabels] = useState<boolean>(true);
  const [showStateNames, setShowStateNames] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [selectedStateName, setSelectedStateName] = useState<string>('Maharashtra');

  const [selectedZoneId, setSelectedZoneId] = useState<string>('SEC-GUMGAON');
  const [selectedHotspot, setSelectedHotspot] = useState<IndiaWaterHotspot>(
    INDIA_WATER_HOTSPOTS[0]
  );

  const [googleKey, setGoogleKey] = useState<string>(
    () => localStorage.getItem('aquacity_google_maps_key') ?? ''
  );
  const [googleKeyInput, setGoogleKeyInput] = useState<string>(
    () => localStorage.getItem('aquacity_google_maps_key') ?? ''
  );
  const [googleNotice, setGoogleNotice] = useState<string>('');

  const selectedZone =
    state.zones.find((z) => z.id === selectedZoneId) ?? state.zones[0];
  const zoneSensors = state.sensors.filter((s) => s.zoneId === selectedZone.id);
  const gapLiters = selectedZone.currentSupplyLiters - selectedZone.currentDemandLiters;

  const setCameraPreset = (preset: 'iso' | 'top' | 'horizon') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    ctrl.target.set(0, 0, 0);
    if (preset === 'top') cam.position.set(0, 44, 2);
    else if (preset === 'horizon') cam.position.set(0, 11, 34);
    else cam.position.set(16, 26, 28);
    ctrl.update();
  };

  // ---------------- THREE.JS 3D INDIAN ATLAS & BUTIBORI ENGINE ----------------
  useEffect(() => {
    if (engine !== 'three_3d' || !threeContainerRef.current) return;
    const container = threeContainerRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeMode === 'dark' ? 0x071224 : 0xe9f2fb);
    scene.fog = new THREE.FogExp2(themeMode === 'dark' ? 0x071224 : 0xe9f2fb, 0.0085);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 400);
    camera.position.copy(savedCamPosRef.current);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(savedTargetRef.current);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 3.0;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.minDistance = 12;
    controls.maxDistance = 68;
    controlsRef.current = controls;

    // Lighting (top + rim + subtle underside fill for full 360° orbit)
    const ambient = new THREE.AmbientLight(0xdbeafe, themeMode === 'dark' ? 0.78 : 1.05);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    dirLight.position.set(22, 38, 18);
    dirLight.castShadow = true;
    scene.add(dirLight);
    const underLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    underLight.position.set(-12, -25, -14);
    scene.add(underLight);
    const aquaRim = new THREE.PointLight(0x06b6d4, 1.1, 90);
    aquaRim.position.set(-18, 12, -14);
    scene.add(aquaRim);

    // Reference Grid
    const gridHelper = new THREE.GridHelper(
      70,
      36,
      themeMode === 'dark' ? 0x1e3a5f : 0x94a3b8,
      themeMode === 'dark' ? 0x0f2542 : 0xcbd5e1
    );
    gridHelper.position.y = -0.15;
    scene.add(gridHelper);

    const clickableMeshes: THREE.Object3D[] = [];
    const flowParticles: Array<{
      mesh: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      t: number;
      speed: number;
    }> = [];
    const pulseRings: THREE.Mesh[] = [];

    if (scope === 'india') {
      // 1. Realistic Extruded 3D Indian State Polygons & Boundaries
      const statePaletteDark = [0x143159, 0x183966, 0x1b4070, 0x132c4f];
      const statePaletteLight = [0x3b82f6, 0x2563eb, 0x0284c7, 0x60a5fa];

      INDIA_STATES.forEach((st, sIdx) => {
        const isSelectedState = st.name === selectedStateName;
        const isMaharashtra = st.name === 'Maharashtra';
        const isHimalayan =
          st.name === 'Jammu and Kashmir' ||
          st.name === 'Himachal Pradesh' ||
          st.name === 'Uttarakhand' ||
          st.name === 'Arunachal Pradesh' ||
          st.name === 'Sikkim';

        const stateDepth = isSelectedState
          ? 1.72
          : isHimalayan
          ? 1.65
          : isMaharashtra
          ? 1.48
          : 1.2 + (sIdx % 3) * 0.08;

        const baseColor = isSelectedState
          ? 0x0284c7
          : isMaharashtra
          ? themeMode === 'dark'
            ? 0x0e4f7a
            : 0x0ea5e9
          : themeMode === 'dark'
          ? statePaletteDark[sIdx % statePaletteDark.length]
          : statePaletteLight[sIdx % statePaletteLight.length];

        st.rings.forEach((ring) => {
          if (ring.length < 4) return;
          const shape = new THREE.Shape();
          ring.forEach(([lng, lat], idx) => {
            const [x, z] = indiaToXZ(lng, lat);
            if (idx === 0) shape.moveTo(x, -z);
            else shape.lineTo(x, -z);
          });
          shape.closePath();

          const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
            depth: stateDepth,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.04,
            bevelSegments: 2,
          });
          extrudeGeo.rotateX(-Math.PI / 2);

          const stMat = new THREE.MeshStandardMaterial({
            color: baseColor,
            emissive: isSelectedState ? 0x0284c7 : isMaharashtra ? 0x0369a1 : 0x000000,
            emissiveIntensity: isSelectedState ? 0.35 : isMaharashtra ? 0.16 : 0,
            roughness: 0.52,
            metalness: 0.16,
            transparent: true,
            opacity: zoneOpacity / 100,
          });
          const stMesh = new THREE.Mesh(extrudeGeo, stMat);
          stMesh.receiveShadow = true;
          stMesh.userData = { kind: 'state', stateName: st.name };
          scene.add(stMesh);
          clickableMeshes.push(stMesh);

          // Crisp Realistic State Boundary Line
          const borderPts = ring.map(([lng, lat]) => {
            const [x, z] = indiaToXZ(lng, lat);
            return new THREE.Vector3(x, stateDepth + 0.11, z);
          });
          borderPts.push(borderPts[0].clone());
          const borderLine = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(borderPts),
            new THREE.LineBasicMaterial({
              color: isSelectedState ? 0xffffff : themeMode === 'dark' ? 0x7dd3fc : 0x0b1d39,
              transparent: true,
              opacity: isSelectedState ? 0.95 : 0.62,
            })
          );
          scene.add(borderLine);
        });

        // State Name Label
        if (showStateNames && !SKIP_STATE_LABELS.has(st.name)) {
          const [sx, sz] = indiaToXZ(st.center[0], st.center[1]);
          const stLabel = createStateLabelSprite(st.name, themeMode === 'dark');
          stLabel.position.set(sx, stateDepth + 0.42, sz);
          scene.add(stLabel);
        }
      });

      // 2. Urban Water Telemetry Hotspot Pillars across India
      INDIA_WATER_HOTSPOTS.forEach((spot) => {
        const [x, z] = indiaToXZ(spot.lng, spot.lat);
        const h = spot.isPrimaryDemo ? 4.2 : 1.5 + (spot.stressIndex / 100) * 2.6;
        const color = spot.isPrimaryDemo
          ? state.simulationActive
            ? 0xf43f5e
            : 0x06b6d4
          : spot.stressIndex >= 85
          ? 0xf97316
          : 0x38bdf8;

        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(spot.isPrimaryDemo ? 0.46 : 0.3, 0.38, h, 20),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: spot.isPrimaryDemo ? 0.55 : 0.25,
            roughness: 0.25,
          })
        );
        pillar.position.set(x, 1.55 + h / 2, z);
        pillar.userData = { kind: 'hotspot', hotspot: spot };
        scene.add(pillar);
        clickableMeshes.push(pillar);

        // Pulsing ring at base
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.82, 32),
          new THREE.MeshBasicMaterial({
            color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 1.72, z);
        scene.add(ring);
        if (spot.isPrimaryDemo) pulseRings.push(ring);

        // Floating 3D City Name Label
        if (showCityLabels) {
          const labelSprite = createLabelSprite(spot.name, {
            primary: spot.isPrimaryDemo,
            darkTheme: themeMode === 'dark',
          });
          labelSprite.position.set(x, 2.3 + h, z);
          labelSprite.userData = { kind: 'hotspot', hotspot: spot };
          scene.add(labelSprite);
          clickableMeshes.push(labelSprite);
        }
      });

      // 3. User-Entered Live Weather Location Beacon & Label
      if (liveWeather) {
        const clampedLng = Math.min(97.5, Math.max(67.5, liveWeather.lng));
        const clampedLat = Math.min(37.5, Math.max(6.5, liveWeather.lat));
        const [wx, wz] = indiaToXZ(clampedLng, clampedLat);
        const regimeColor =
          liveWeather.backgroundRegime === 'high'
            ? 0x06b6d4
            : liveWeather.backgroundRegime === 'low'
            ? 0xf59e0b
            : 0x10b981;

        const pinStem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.24, 5.2, 16),
          new THREE.MeshStandardMaterial({
            color: regimeColor,
            emissive: regimeColor,
            emissiveIntensity: 0.7,
            roughness: 0.2,
          })
        );
        pinStem.position.set(wx, 1.55 + 2.6, wz);
        scene.add(pinStem);

        const diamondHead = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.68, 0),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: regimeColor,
            emissiveIntensity: 0.85,
            roughness: 0.15,
          })
        );
        diamondHead.position.set(wx, 1.55 + 5.6, wz);
        scene.add(diamondHead);

        const wxRing = new THREE.Mesh(
          new THREE.RingGeometry(0.75, 1.15, 36),
          new THREE.MeshBasicMaterial({
            color: regimeColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9,
          })
        );
        wxRing.rotation.x = -Math.PI / 2;
        wxRing.position.set(wx, 1.78, wz);
        scene.add(wxRing);
        pulseRings.push(wxRing);

        const wxLabel = createLabelSprite(
          `${liveWeather.locationName} • ${liveWeather.temperatureC}°C • ${liveWeather.riverDischargeM3s} m³/s`,
          { primary: true, darkTheme: themeMode === 'dark' }
        );
        wxLabel.position.set(wx, 8.35, wz);
        scene.add(wxLabel);
      }

      // 4. Surrounding Villages (live Overpass or curated baseline) & Nearby Real Dams/Reservoirs
      if (showVillagesLayer) {
        const villagesToDraw =
          nearbyVillages.length > 0
            ? nearbyVillages
            : selectedHotspot.villages.map((v) => ({
                ...v,
                type: 'village',
                distanceKm: 0,
                source: 'curated_baseline' as const,
              }));

        villagesToDraw.slice(0, 14).forEach((v) => {
          const [vx, vz] = indiaToXZ(
            Math.min(97.5, Math.max(67.5, v.lng)),
            Math.min(37.5, Math.max(6.5, v.lat))
          );
          const vPin = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.9, 10),
            new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: 0x059669,
              emissiveIntensity: 0.45,
            })
          );
          vPin.position.set(vx, 2.0, vz);
          vPin.userData = { kind: 'village', village: v };
          scene.add(vPin);
          clickableMeshes.push(vPin);

          if (showCityLabels) {
            const vLbl = createStateLabelSprite(v.name, themeMode === 'dark');
            vLbl.position.set(vx, 2.85, vz);
            scene.add(vLbl);
          }
        });

        nearbyReservoirs.slice(0, 8).forEach((r) => {
          const [rx, rz] = indiaToXZ(
            Math.min(97.5, Math.max(67.5, r.lng)),
            Math.min(37.5, Math.max(6.5, r.lat))
          );
          const damBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.85, 0.28),
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0284c7,
              emissiveIntensity: 0.65,
            })
          );
          damBox.position.set(rx, 2.0, rz);
          scene.add(damBox);
        });
      }
    } else {
      // ---------------- BUTIBORI 3D MUNICIPAL GRID ----------------
      // Base terrain pad
      const basePad = new THREE.Mesh(
        new THREE.BoxGeometry(34, 0.8, 28),
        new THREE.MeshStandardMaterial({
          color: themeMode === 'dark' ? 0x0f2544 : 0xdbeafe,
          roughness: 0.7,
        })
      );
      basePad.position.y = -0.4;
      scene.add(basePad);

      // 1. Extruded Supply Zones (Height reflects demand volume, color reflects supply health)
      state.zones.forEach((zone) => {
        const shape = new THREE.Shape();
        zone.polygon.forEach(([lat, lng], idx) => {
          const [x, z] = butiboriToXZ(lat, lng);
          if (idx === 0) shape.moveTo(x, -z);
          else shape.lineTo(x, -z);
        });
        shape.closePath();

        const heightScale = 1.2 + (zone.currentDemandLiters / 3_500_000) * 3.4;
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: heightScale,
          bevelEnabled: true,
          bevelThickness: 0.14,
          bevelSize: 0.12,
          bevelSegments: 2,
        });
        geo.rotateX(-Math.PI / 2);

        const isSel = zone.id === selectedZoneId;
        const hex = ZONE_COLOR_HEX[zone.status];
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: isSel ? 0.42 : 0.14,
          roughness: 0.35,
          transparent: true,
          opacity: Math.max(0.25, zoneOpacity / 100),
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.userData = { kind: 'zone', zoneId: zone.id };
        scene.add(mesh);
        clickableMeshes.push(mesh);

        const [cx, cz] = butiboriToXZ(zone.center[0], zone.center[1]);
        if (showCityLabels) {
          const zLabel = createLabelSprite(zone.code, {
            primary: isSel,
            darkTheme: themeMode === 'dark',
          });
          zLabel.position.set(cx, heightScale + 1.05, cz);
          zLabel.userData = { kind: 'zone', zoneId: zone.id };
          scene.add(zLabel);
          clickableMeshes.push(zLabel);
        }

        if (isSel) {
          const selRing = new THREE.Mesh(
            new THREE.RingGeometry(1.4, 1.85, 32),
            new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
          );
          selRing.rotation.x = -Math.PI / 2;
          selRing.position.set(cx, heightScale + 0.25, cz);
          scene.add(selRing);
          pulseRings.push(selRing);
        }
      });

      // 2. 3D Reservoir Towers (fill height matches live %!)
      state.reservoirs.forEach((res) => {
        const [x, z] = butiboriToXZ(res.coordinates[0], res.coordinates[1]);
        const pct = Math.max(0.1, res.currentLevelLiters / res.totalCapacityLiters);
        const maxH = 4.2;

        // Outer glass shell
        const shell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, maxH, 24),
          new THREE.MeshStandardMaterial({
            color: 0xbae6fd,
            transparent: true,
            opacity: 0.28,
            roughness: 0.15,
          })
        );
        shell.position.set(x, maxH / 2, z);
        scene.add(shell);

        // Inner water column
        const waterH = maxH * pct;
        const waterColor =
          pct * 100 <= state.thresholds.lowReservoirPct ? 0xf43f5e : 0x06b6d4;
        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(0.84, 0.84, waterH, 24),
          new THREE.MeshStandardMaterial({
            color: waterColor,
            emissive: waterColor,
            emissiveIntensity: 0.35,
          })
        );
        water.position.set(x, waterH / 2, z);
        scene.add(water);
      });

      // 3. 3D Pipelines + Animated Water Flow Particles
      if (showPipelines) {
        state.pipelines.forEach((pipe) => {
          const pts = pipe.path.map(([lat, lng]) => {
            const [x, z] = butiboriToXZ(lat, lng);
            return new THREE.Vector3(x, 0.45, z);
          });
          const curve = new THREE.CatmullRomCurve3(pts);
          const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.14, 8, false);
          const tubeColor =
            pipe.status === 'critical'
              ? 0xf43f5e
              : pipe.status === 'low'
              ? 0xf97316
              : 0x38bdf8;
          const tube = new THREE.Mesh(
            tubeGeo,
            new THREE.MeshStandardMaterial({
              color: tubeColor,
              emissive: tubeColor,
              emissiveIntensity: 0.4,
            })
          );
          scene.add(tube);

          // Animated flow bead
          const bead = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          scene.add(bead);
          flowParticles.push({ mesh: bead, curve, t: Math.random(), speed: 0.0055 });
        });
      }

      // 4. 3D Flow Sensors
      if (showSensors) {
        state.sensors.forEach((s) => {
          const [x, z] = butiboriToXZ(s.coordinates[0], s.coordinates[1]);
          const isOff = s.connectionStatus === 'disconnected';
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 16, 16),
            new THREE.MeshStandardMaterial({
              color: isOff ? 0x64748b : 0x22d3ee,
              emissive: isOff ? 0x000000 : 0x06b6d4,
              emissiveIntensity: 0.6,
            })
          );
          orb.position.set(x, 1.0, z);
          orb.userData = { kind: 'zone', zoneId: s.zoneId };
          scene.add(orb);
          clickableMeshes.push(orb);
        });
      }
    }

    // Raycaster for 3D click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // Ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (data.kind === 'zone' && data.zoneId) {
          setSelectedZoneId(data.zoneId);
        } else if (data.kind === 'hotspot' && data.hotspot) {
          setSelectedHotspot(data.hotspot);
          void selectWeatherCoords({
            locationName: data.hotspot.name.split('(')[0].trim(),
            adminRegion: data.hotspot.state,
            country: 'India',
            lat: data.hotspot.lat,
            lng: data.hotspot.lng,
          });
          if (data.hotspot.isPrimaryDemo) {
            setScope('butibori');
          }
        } else if (data.kind === 'village' && data.village) {
          void selectWeatherCoords({
            locationName: data.village.name,
            adminRegion: liveWeather?.adminRegion || selectedStateName,
            country: 'India',
            lat: data.village.lat,
            lng: data.village.lng,
          });
        } else if (data.kind === 'state' && data.stateName) {
          setSelectedStateName(data.stateName);
          const matchingCity = INDIA_WATER_HOTSPOTS.find((h) =>
            h.state.toLowerCase().includes(data.stateName.toLowerCase())
          );
          if (matchingCity) {
            setSelectedHotspot(matchingCity);
            void selectWeatherCoords({
              locationName: matchingCity.name.split('(')[0].trim(),
              adminRegion: matchingCity.state,
              country: 'India',
              lat: matchingCity.lat,
              lng: matchingCity.lng,
            });
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let tick = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      tick += 0.04;
      flowParticles.forEach((fp) => {
        fp.t = (fp.t + fp.speed) % 1;
        fp.mesh.position.copy(fp.curve.getPointAt(fp.t));
      });
      pulseRings.forEach((ring, i) => {
        const s = 1 + Math.sin(tick + i) * 0.14;
        ring.scale.set(s, s, 1);
      });
      if (spin360RemainingRef.current > 0) {
        const step = Math.min(spin360RemainingRef.current, 0.045);
        spin360RemainingRef.current -= step;
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), step);
        camera.position.copy(controls.target).add(offset);
        camera.lookAt(controls.target);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      savedCamPosRef.current.copy(camera.position);
      savedTargetRef.current.copy(controls.target);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, [
    engine,
    scope,
    themeMode,
    zoneOpacity,
    showPipelines,
    showSensors,
    showCityLabels,
    showStateNames,
    showVillagesLayer,
    selectedStateName,
    selectedZoneId,
    selectedHotspot.id,
    nearbyVillages,
    nearbyReservoirs,
    state.simulationActive,
    liveWeather?.locationName,
    liveWeather?.lat,
    liveWeather?.lng,
    liveWeather?.temperatureC,
    liveWeather?.conditionLabel,
    liveWeather?.backgroundRegime,
    scope === 'butibori' ? state.tickCount : 0,
  ]);

  // ---------------- GOOGLE MAPS PLATFORM 3D (<gmp-map-3d>) ----------------
  useEffect(() => {
    if (engine !== 'google_3d' || !googleContainerRef.current) return;
    if (!googleKey.trim()) return;

    let cancelled = false;
    const container = googleContainerRef.current;

    const loadGoogleMaps3D = () =>
      new Promise<void>((resolve, reject) => {
        const g = (window as unknown as { google?: { maps?: { importLibrary?: (lib: string) => Promise<unknown> } } }).google;
        if (g?.maps?.importLibrary) {
          g.maps.importLibrary('maps3d').then(() => resolve()).catch(reject);
          return;
        }
        const existing = document.getElementById('google-maps-3d-sdk');
        if (existing) existing.remove();
        const s = document.createElement('script');
        s.id = 'google-maps-3d-sdk';
        s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
          googleKey.trim()
        )}&libraries=maps3d&loading=async`;
        s.async = true;
        s.onload = () => {
          const gw = (window as unknown as { google?: { maps?: { importLibrary?: (lib: string) => Promise<unknown> } } }).google;
          if (gw?.maps?.importLibrary) {
            gw.maps.importLibrary('maps3d').then(() => resolve()).catch(reject);
          } else {
            reject(new Error('Google Maps JS API failed to initialize maps3d.'));
          }
        };
        s.onerror = () =>
          reject(new Error('Failed to load Google Maps 3D script. Verify your Google Maps Demo Key.'));
        document.head.appendChild(s);
      });

    loadGoogleMaps3D()
      .then(() => {
        if (cancelled || !container) return;
        setGoogleNotice('');
        container.innerHTML = '';

        const mapEl = document.createElement('gmp-map-3d');
        if (scope === 'india') {
          if (liveWeather) {
            mapEl.setAttribute('center', `${liveWeather.lat},${liveWeather.lng},80000`);
            mapEl.setAttribute('range', '1100000');
            mapEl.setAttribute('tilt', '42');
          } else {
            mapEl.setAttribute('center', '22.5,79.0,150000');
            mapEl.setAttribute('range', '2600000');
            mapEl.setAttribute('tilt', '32');
          }
        } else {
          mapEl.setAttribute('center', '20.922,78.997,290');
          mapEl.setAttribute('range', '3800');
          mapEl.setAttribute('tilt', '58');
        }
        mapEl.setAttribute('heading', '335');
        mapEl.setAttribute('mode', 'SATELLITE');
        mapEl.style.width = '100%';
        mapEl.style.height = '100%';
        mapEl.style.display = 'block';

        // Add Butibori 3D zone polygons
        state.zones.forEach((z) => {
          const poly = document.createElement('gmp-polygon-3d');
          const fillHex =
            z.status === 'critical'
              ? '#f43f5e99'
              : z.status === 'low'
              ? '#f9731699'
              : z.status === 'healthy'
              ? '#10b98199'
              : '#0ea5e999';
          poly.setAttribute('stroke-color', '#ffffff');
          poly.setAttribute('stroke-width', z.id === selectedZoneId ? '4' : '2');
          poly.setAttribute('fill-color', fillHex);
          poly.setAttribute('extruded', 'true');
          poly.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');

          z.polygon.forEach(([lat, lng]) => {
            const pt = document.createElement('gmp-lat-lng-altitude');
            pt.setAttribute('lat', String(lat));
            pt.setAttribute('lng', String(lng));
            pt.setAttribute('altitude', String(z.id === selectedZoneId ? 120 : 75));
            poly.appendChild(pt);
          });
          mapEl.appendChild(poly);
        });

        // Add major Indian city markers & user's live weather marker when in India Atlas scope
        if (scope === 'india') {
          if (liveWeather) {
            const liveMk = document.createElement('gmp-marker');
            liveMk.setAttribute('position', `${liveWeather.lat},${liveWeather.lng}`);
            liveMk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
            liveMk.setAttribute(
              'title',
              `${liveWeather.locationName} (Live Weather): ${liveWeather.temperatureC}°C • ${liveWeather.conditionLabel}`
            );
            mapEl.appendChild(liveMk);
          }
          INDIA_WATER_HOTSPOTS.forEach((spot) => {
            const mk = document.createElement('gmp-marker');
            mk.setAttribute('position', `${spot.lat},${spot.lng}`);
            mk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
            mk.setAttribute('title', `${spot.name} (${spot.state}) — Stress ${spot.stressIndex}/100`);
            mapEl.appendChild(mk);
          });
          nearbyVillages.slice(0, 12).forEach((v) => {
            const vmk = document.createElement('gmp-marker');
            vmk.setAttribute('position', `${v.lat},${v.lng}`);
            vmk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
            vmk.setAttribute('title', `Village: ${v.name} (${v.distanceKm} km)`);
            mapEl.appendChild(vmk);
          });
          nearbyReservoirs.slice(0, 8).forEach((r) => {
            const rmk = document.createElement('gmp-marker');
            rmk.setAttribute('position', `${r.lat},${r.lng}`);
            rmk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
            rmk.setAttribute('title', `${r.kind.toUpperCase()}: ${r.name} (${r.distanceKm} km)`);
            mapEl.appendChild(rmk);
          });
        }

        // Add reservoir markers
        state.reservoirs.forEach((r) => {
          const mk = document.createElement('gmp-marker');
          mk.setAttribute('position', `${r.coordinates[0]},${r.coordinates[1]}`);
          mk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
          mk.setAttribute('title', r.name);
          mapEl.appendChild(mk);
        });

        container.appendChild(mapEl);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setGoogleNotice(`${err.message} Switched back to built-in 3D India Atlas.`);
        setEngine('three_3d');
        localStorage.setItem('aquacity_3d_engine', 'three_3d');
      });

    return () => {
      cancelled = true;
    };
  }, [
    engine,
    googleKey,
    scope,
    selectedZoneId,
    state.zones,
    state.reservoirs,
    liveWeather?.lat,
    liveWeather?.lng,
    liveWeather?.locationName,
    liveWeather?.temperatureC,
    liveWeather?.conditionLabel,
    nearbyVillages,
    nearbyReservoirs,
  ]);

  return (
    <div className="space-y-5">
      {/* Top 3D Control & Google Maps Demo Key Connector */}
      <SurfaceCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <DemoBadge label="3D INDIAN WATER ATLAS" />
            <span className="text-xs text-slate-600">
              Interactive 3D extruded India relief &amp; Butibori 6-zone municipal telemetry grid.
              Drag to orbit, scroll to zoom, click any 3D pillar or zone block.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setScope('india')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition ${
                scope === 'india'
                  ? 'border-[#0B1D39] bg-[#0B1D39] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              3D India Atlas
            </button>
            <button
              onClick={() => setScope('butibori')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition ${
                scope === 'butibori'
                  ? 'border-[#0284C7] bg-[#0284C7] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              Butibori 3D Grid
            </button>
          </div>
        </div>

        {/* Google Maps Demo Key Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0B1D39]">3D Render Engine:</span>
            <button
              onClick={() => {
                setGoogleNotice('');
                setEngine('three_3d');
                localStorage.setItem('aquacity_3d_engine', 'three_3d');
              }}
              className={`rounded-lg border px-2.5 py-1 font-medium ${
                engine === 'three_3d'
                  ? 'border-[#0B1D39] bg-[#0B1D39] text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              Built-in 3D WebGL (No Key)
            </button>
            <button
              onClick={() => {
                if (!googleKey.trim()) {
                  setGoogleNotice(
                    'Paste your Google Maps Demo Key from mapsplatform.google.com/intl/en_in/maps-demo-key/ and click Activate Google 3D.'
                  );
                  return;
                }
                setGoogleNotice('');
                setEngine('google_3d');
                localStorage.setItem('aquacity_3d_engine', 'google_3d');
              }}
              className={`rounded-lg border px-2.5 py-1 font-medium ${
                engine === 'google_3d'
                  ? 'border-[#0284C7] bg-[#0284C7] text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              Google Maps 3D (Photorealistic)
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = googleKeyInput.trim();
              if (!trimmed) {
                setGoogleNotice('Enter a Google Maps Demo Key first.');
                return;
              }
              setGoogleKey(trimmed);
              localStorage.setItem('aquacity_google_maps_key', trimmed);
              setGoogleNotice('');
              setEngine('google_3d');
              localStorage.setItem('aquacity_3d_engine', 'google_3d');
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="password"
                value={googleKeyInput}
                onChange={(e) => setGoogleKeyInput(e.target.value)}
                placeholder="Paste Google Maps Demo Key..."
                className="w-60 rounded-lg border border-slate-200 bg-white py-1 pr-2.5 pl-8 font-mono-data text-xs outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#0284C7] px-3 py-1 font-semibold text-white hover:bg-sky-700"
            >
              Activate Google 3D
            </button>
            <a
              href="https://mapsplatform.google.com/intl/en_in/maps-demo-key/?utm_experiment=13103295"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
            >
              Get Demo Key <ExternalLink className="h-3 w-3" />
            </a>
          </form>
        </div>

        {googleNotice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
            {googleNotice}
          </div>
        )}

        {/* Live Location Weather Pin Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 text-xs">
          <form onSubmit={handleMapLocationSearch} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-sky-600" />
              <input
                type="text"
                value={mapLocationQuery}
                onChange={(e) => setMapLocationQuery(e.target.value)}
                placeholder="Enter city or town (e.g. Nagpur, Mumbai, Jaipur)..."
                aria-label="Enter location to plot live weather on 3D map"
                className="w-64 rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#0B1D39] outline-none focus:border-sky-400 sm:w-72"
              />
            </div>
            <button
              type="submit"
              disabled={weatherLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1D39] px-3 py-1.5 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              {weatherLoading ? 'Fetching...' : 'Pin Location & Sync Weather'}
            </button>
          </form>

          {liveWeather && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 font-medium text-[#0B1D39]">
                <MapPin className="h-3 w-3 text-sky-600" />
                {liveWeather.locationName}
                {liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''} •{' '}
                <strong>{liveWeather.temperatureC}°C</strong> • {liveWeather.conditionLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${
                  liveWeather.backgroundRegime === 'high'
                    ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
                    : liveWeather.backgroundRegime === 'low'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {liveWeather.backgroundRegime === 'high' ? (
                  <CloudRain className="h-3 w-3" />
                ) : liveWeather.backgroundRegime === 'low' ? (
                  <Sun className="h-3 w-3" />
                ) : (
                  <Trees className="h-3 w-3" />
                )}
                Backdrop:{' '}
                {liveWeather.backgroundRegime === 'high'
                  ? 'Flooded Rain'
                  : liveWeather.backgroundRegime === 'low'
                  ? 'Disaster / Heat'
                  : 'Greenery'}
              </span>
            </div>
          )}
          {weatherError && (
            <span className="text-xs font-medium text-rose-600">{weatherError}</span>
          )}
        </div>
      </SurfaceCard>

      {/* Main 3D Split Viewport */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* 3D Canvas Container */}
        <SurfaceCard className="relative overflow-hidden p-3 xl:col-span-8">
          {/* Quick Hotspot / Zone Pill Bar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {scope === 'india'
                ? INDIA_WATER_HOTSPOTS.map((spot) => (
                    <button
                      key={spot.id}
                      onClick={() => {
                        setSelectedHotspot(spot);
                        void selectWeatherCoords({
                          locationName: spot.name.split('(')[0].trim(),
                          adminRegion: spot.state,
                          country: 'India',
                          lat: spot.lat,
                          lng: spot.lng,
                        });
                        if (spot.isPrimaryDemo) setScope('butibori');
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        selectedHotspot.id === spot.id
                          ? 'border-[#0B1D39] bg-[#0B1D39] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          spot.isPrimaryDemo
                            ? 'bg-cyan-400'
                            : spot.stressIndex >= 85
                            ? 'bg-amber-500'
                            : 'bg-sky-500'
                        }`}
                      />
                      {spot.name.split('(')[0].trim()}
                    </button>
                  ))
                : state.zones.map((z) => (
                    <button
                      key={z.id}
                      onClick={() => setSelectedZoneId(z.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        z.id === selectedZoneId
                          ? 'border-[#0B1D39] bg-[#0B1D39] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: `#${ZONE_COLOR_HEX[z.status]
                            .toString(16)
                            .padStart(6, '0')}`,
                        }}
                      />
                      {z.code}
                    </button>
                  ))}
            </div>

            {engine === 'three_3d' && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  onClick={() => {
                    spin360RemainingRef.current = Math.PI * 2;
                  }}
                  className="rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 font-semibold text-sky-900 hover:bg-cyan-100"
                >
                  Spin 360°
                </button>
                <button
                  onClick={() => {
                    const next = !autoRotate;
                    setAutoRotate(next);
                    if (controlsRef.current) controlsRef.current.autoRotate = next;
                  }}
                  className={`rounded-lg border px-2 py-1 font-medium ${
                    autoRotate
                      ? 'border-sky-300 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {autoRotate ? 'Rotating 3D' : 'Paused Spin'}
                </button>
                <button
                  onClick={() => setCameraPreset('iso')}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-sky-300"
                >
                  3D Iso
                </button>
                <button
                  onClick={() => setCameraPreset('horizon')}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-sky-300"
                >
                  Low Tilt
                </button>
                <button
                  onClick={() => setCameraPreset('top')}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-sky-300"
                >
                  Top View
                </button>
              </div>
            )}
          </div>

          {/* 3D Viewport */}
          <div className="relative h-[500px] w-full overflow-hidden rounded-xl border border-slate-200 sm:h-[560px]">
            {engine === 'three_3d' ? (
              <div ref={threeContainerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
            ) : (
              <div ref={googleContainerRef} className="h-full w-full bg-[#071224]" />
            )}

            {/* Floating Atlas Controls Overlay (Bottom Left) */}
            {engine === 'three_3d' && (
              <div className="pointer-events-auto absolute bottom-3 left-3 z-10 w-64 rounded-xl border border-sky-400/20 bg-[#07162C]/88 p-3 text-xs text-slate-100 shadow-lg backdrop-blur-md">
                <div className="mb-2 flex items-center justify-between font-semibold text-sky-300">
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" /> 3D Atlas Controls
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setThemeMode('dark')}
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        themeMode === 'dark' ? 'bg-sky-500 text-white' : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      Dark
                    </button>
                    <button
                      onClick={() => setThemeMode('light')}
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        themeMode === 'light' ? 'bg-sky-500 text-white' : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      Light
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Relief / Zone Opacity</span>
                      <span className="font-mono-data">{zoneOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={100}
                      value={zoneOpacity}
                      onChange={(e) => setZoneOpacity(Number(e.target.value))}
                      className="mt-1 w-full accent-cyan-400"
                    />
                  </div>
                  <div className="flex gap-2 pt-1 text-[11px]">
                    <button
                      onClick={() => setShowCityLabels((v) => !v)}
                      className={`flex-1 rounded-lg py-1 font-medium ${
                        showCityLabels
                          ? 'border border-cyan-400/40 bg-sky-500/30 text-cyan-200'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {scope === 'india' ? 'City Names' : 'Zone Labels'}
                    </button>
                    {scope === 'india' && (
                      <>
                        <button
                          onClick={() => setShowStateNames((v) => !v)}
                          className={`flex-1 rounded-lg py-1 font-medium ${
                            showStateNames
                              ? 'border border-cyan-400/40 bg-sky-500/30 text-cyan-200'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          State Names
                        </button>
                        <button
                          onClick={() => setShowVillagesLayer((v) => !v)}
                          className={`flex-1 rounded-lg py-1 font-medium ${
                            showVillagesLayer
                              ? 'border border-emerald-400/40 bg-emerald-500/30 text-emerald-200'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          Villages
                        </button>
                      </>
                    )}
                  </div>
                  {scope === 'butibori' && (
                    <div className="flex gap-2 pt-1 text-[11px]">
                      <button
                        onClick={() => setShowPipelines((v) => !v)}
                        className={`flex-1 rounded-lg py-1 font-medium ${
                          showPipelines ? 'bg-sky-500/30 text-cyan-200 border border-cyan-400/40' : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        3D Pipes
                      </button>
                      <button
                        onClick={() => setShowSensors((v) => !v)}
                        className={`flex-1 rounded-lg py-1 font-medium ${
                          showSensors ? 'bg-sky-500/30 text-cyan-200 border border-cyan-400/40' : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        Sensors
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Floating Compass / Status Legend (Top Right inside viewport) */}
            <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-xl border border-white/20 bg-[#07162C]/82 px-3 py-2 text-[11px] text-slate-100 backdrop-blur-md">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <Compass className="h-3.5 w-3.5" />
                {scope === 'india' ? 'India Relief (68°E–97°E)' : 'Butibori Grid (20.92°N, 79.00°E)'}
              </div>
              <div className="mt-1 flex items-center gap-2.5 text-[10px] text-slate-300">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />Healthy</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-400" />Normal</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" />Low</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />Critical</span>
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* Right Telemetry Inspector Panel */}
        <SurfaceCard className="flex flex-col justify-between gap-4 p-5 xl:col-span-4">
          {liveWeather && (
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                liveWeather.backgroundRegime === 'high'
                  ? 'border-cyan-200 bg-cyan-50/75 text-cyan-950'
                  : liveWeather.backgroundRegime === 'low'
                  ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                  : 'border-emerald-200 bg-emerald-50/75 text-emerald-950'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold tracking-wider uppercase opacity-75">
                    Pinned Real-Time Location Weather
                  </div>
                  <div className="mt-0.5 font-display text-sm font-bold text-[#0B1D39]">
                    {liveWeather.locationName}
                    {liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''}
                  </div>
                  <div className="font-mono-data text-[10px] text-slate-600">
                    {liveWeather.lat.toFixed(3)}°N, {liveWeather.lng.toFixed(3)}°E •{' '}
                    {liveWeather.conditionLabel}
                  </div>
                </div>
                <span className="rounded-full bg-white/90 px-2 py-0.5 font-mono-data text-xs font-bold text-[#0B1D39] shadow-2xs">
                  {liveWeather.temperatureC}°C
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg bg-white/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-500">Rain / ET₀</div>
                  <div className="font-mono-data font-bold text-[#0B1D39]">
                    {liveWeather.rainMm} mm
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 px-2 py-1.5">
                  <div className="text-[10px] text-slate-500">River Flow</div>
                  <div className="font-mono-data font-bold text-[#0284C7]">
                    {liveWeather.riverDischargeM3s} m³/s
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 px-2 py-1.5">
                  <div className="flex items-center gap-1 text-[10px] text-slate-500">
                    <Wind className="h-2.5 w-2.5" /> Soil / Wind
                  </div>
                  <div className="font-mono-data font-bold text-[#0B1D39]">
                    {liveWeather.soilMoisturePct}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Surrounding Villages & Real OSM Dams */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#0B1D39]">{t('map.villagesTitle')}</span>
              <span className="font-mono-data text-[10px] text-emerald-700">
                {villagesLoading ? 'Scanning OSM...' : `${nearbyVillages.length} villages • ${nearbyReservoirs.length} dams`}
              </span>
            </div>
            <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
              {(nearbyVillages.length > 0
                ? nearbyVillages
                : selectedHotspot.villages.map((v) => ({
                    ...v,
                    type: 'village',
                    distanceKm: 0,
                    source: 'curated_baseline' as const,
                  }))
              ).map((v) => (
                <button
                  key={`${v.name}-${v.lat}`}
                  onClick={() =>
                    void selectWeatherCoords({
                      locationName: v.name,
                      adminRegion: liveWeather?.adminRegion || selectedHotspot.state,
                      country: 'India',
                      lat: v.lat,
                      lng: v.lng,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-medium text-emerald-950 hover:bg-emerald-50"
                >
                  <span>{v.name}</span>
                  {v.distanceKm > 0 && (
                    <span className="font-mono-data text-[9px] text-emerald-700">{v.distanceKm}km</span>
                  )}
                </button>
              ))}
            </div>
            {nearbyReservoirs.length > 0 && (
              <div className="mt-2 border-t border-slate-200/80 pt-2 text-[11px] text-slate-600">
                <strong className="text-[#0B1D39]">Nearby Dams/Reservoirs:</strong>{' '}
                {nearbyReservoirs.slice(0, 4).map((r) => `${r.name} (${r.distanceKm}km)`).join(', ')}
              </div>
            )}
          </div>

          {scope === 'india' ? (
            <div className="space-y-4">
              <div className="border-b border-slate-200/80 pb-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-data text-xs font-bold text-sky-700">
                    INDIA ATLAS • {selectedStateName.toUpperCase()}
                  </span>
                  <DemoBadge label="DEMO CONTEXT" />
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-[#0B1D39]">
                  {selectedHotspot.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedHotspot.state} • {selectedHotspot.lat.toFixed(3)}°N,{' '}
                  {selectedHotspot.lng.toFixed(3)}°E
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] text-slate-500">Water Stress Index</div>
                  <div
                    className={`mt-1 font-display text-2xl font-bold ${
                      selectedHotspot.stressIndex >= 85 ? 'text-rose-600' : 'text-[#0284C7]'
                    }`}
                  >
                    {selectedHotspot.stressIndex} / 100
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] text-slate-500">Est. Municipal Demand</div>
                  <div className="mt-1 font-display text-xl font-bold text-[#0B1D39]">
                    {selectedHotspot.demandMld} MLD
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5 text-xs text-slate-700">
                <strong className="text-[#0B1D39]">Regional Profile:</strong>{' '}
                {selectedHotspot.summary}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600">
                <div className="font-semibold text-[#0B1D39]">Active Pilot: Butibori Nagar Parishad</div>
                <p className="mt-1 leading-relaxed">
                  Click <strong>Butibori 3D Grid</strong> to zoom into Butibori&apos;s 6 extruded
                  distribution zones, live 3D reservoir storage towers, and animated pipeline flows.
                </p>
              </div>

              <button
                onClick={() => setScope('butibori')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0B1D39] to-[#0284C7] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
              >
                <Box className="h-4 w-4" />
                Fly Into Butibori 3D Municipal Grid
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div>
                  <span className="font-mono-data text-xs font-bold text-sky-700">
                    {selectedZone.code} • {selectedZone.wardRange}
                  </span>
                  <h2 className="mt-1 font-display text-base font-bold text-[#0B1D39]">
                    {selectedZone.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedZone.dominantCategory} • Pop:{' '}
                    {selectedZone.population.toLocaleString('en-IN')}
                  </p>
                </div>
                <StatusPill status={selectedZone.status} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] text-slate-500">Current Supply</div>
                  <div className="mt-1 font-mono-data text-base font-bold text-[#0284C7]">
                    {formatLiters(selectedZone.currentSupplyLiters, true)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] text-slate-500">Estimated Demand</div>
                  <div className="mt-1 font-mono-data text-base font-bold text-[#0B1D39]">
                    {formatLiters(selectedZone.currentDemandLiters, true)}
                  </div>
                </div>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  gapLiters >= 0
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                    : 'border-rose-200 bg-rose-50/80 text-rose-900'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    {gapLiters >= 0 ? (
                      <Droplets className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                    )}
                    Supply-Demand Gap
                  </span>
                  <span className="font-mono-data text-sm">
                    {gapLiters >= 0 ? '+' : '-'}
                    {formatLiters(Math.abs(gapLiters), true)}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#0B1D39]">
                  <Radio className="h-3.5 w-3.5 text-sky-600" />
                  Zone Flow Sensors ({zoneSensors.length})
                </h3>
                <div className="space-y-2">
                  {zoneSensors.map((s) => (
                    <div
                      key={s.sensorId}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-data font-bold text-sky-700">{s.sensorId}</span>
                        <StatusPill status={s.connectionStatus} />
                      </div>
                      <div className="mt-0.5 font-medium text-slate-800">{s.label}</div>
                      <div className="mt-1.5 flex justify-between font-mono-data text-[11px] text-slate-600">
                        <span className="flex items-center gap-1">
                          <Activity className="h-3 w-3 text-sky-600" />
                          {s.flowRateLpm} L/min
                        </span>
                        <span>{s.pressureBar} bar</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="mt-4 flex gap-2 border-t border-slate-200 pt-3">
            <button
              onClick={() => onNavigate('allocation')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B1D39] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132c52]"
            >
              Adjust Allocation <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setScope(scope === 'india' ? 'butibori' : 'india')}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300"
              title="Switch 3D View"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {scope === 'india' ? 'Butibori' : 'India'}
            </button>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
};
