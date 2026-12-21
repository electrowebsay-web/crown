/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  Columns2,
  Eye,
  Moon,
  PictureInPicture2,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  X,
} from 'lucide-react';
import { FloorPlanModal } from './components/FloorPlanModal';
import type { FloorInfo, TowerId } from './scene/floorData';
import {
  CAMERA_PRESETS,
  LIGHTING_TIME_VALUES,
  TwinTowersEngine,
  type CameraPresetId,
  type LightingPresetId,
} from './scene/TwinTowersEngine';

const CAMERA_LIST: CameraPresetId[] = ['aerial', 'hero', 'low', 'pool', 'bridges'];

const LIGHTING_OPTIONS: Array<{
  id: LightingPresetId;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'golden', label: 'Golden', Icon: Sunrise },
  { id: 'day', label: 'Day', Icon: Sun },
  { id: 'twilight', label: 'Twilight', Icon: Sunset },
  { id: 'night', label: 'Night', Icon: Moon },
];

interface ReferenceShot {
  id: string;
  label: string;
  src: string;
  camera: CameraPresetId;
  lighting: LightingPresetId;
}

const REFERENCE_SHOTS: ReferenceShot[] = [
  {
    id: 'golden-aerial',
    label: 'Golden Aerial',
    src: '/assets/aistudio/Screenshot_20261221_124342.jpg_ace479e1.jpeg',
    camera: 'aerial',
    lighting: 'golden',
  },
  {
    id: 'twilight-elevation',
    label: 'Elevation',
    src: '/assets/aistudio/Screenshot_20261221_124358.jpg_7354a1e1.jpeg',
    camera: 'hero',
    lighting: 'twilight',
  },
  {
    id: 'day-corner',
    label: 'Low Corner',
    src: '/assets/aistudio/Screenshot_20261221_124415.jpg_7b9d1749.jpeg',
    camera: 'low',
    lighting: 'day',
  },
  {
    id: 'twilight-pool',
    label: 'Pool Deck',
    src: '/assets/aistudio/Screenshot_20261221_124426.jpg_554285f0.jpeg',
    camera: 'pool',
    lighting: 'twilight',
  },
  {
    id: 'day-bridges',
    label: 'Sky Bridges',
    src: '/assets/aistudio/Screenshot_20261221_124407.jpg_680e7d12.jpeg',
    camera: 'bridges',
    lighting: 'day',
  },
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TwinTowersEngine | null>(null);

  const [contextLost, setContextLost] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [timeOfDay, setTimeOfDay] = useState<number>(LIGHTING_TIME_VALUES.golden);
  const [activeLight, setActiveLight] = useState<LightingPresetId>('golden');
  const [activeCam, setActiveCam] = useState<CameraPresetId>('hero');
  const [treesOn, setTreesOn] = useState(true);
  const [trafficOn, setTrafficOn] = useState(true);

  // Reference photo comparison overlay state
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareMode, setCompareMode] = useState<'pin' | 'split'>('pin');
  const [selectedShotId, setSelectedShotId] = useState<string>('golden-aerial');
  const [splitPct, setSplitPct] = useState<number>(48);

  // Interactive per-floor hover tooltip & selected 3D flat floor-plan modal state
  const [hoveredFloor, setHoveredFloor] = useState<{
    info: FloorInfo;
    x: number;
    y: number;
  } | null>(null);
  const [selectedFloor, setSelectedFloor] = useState<FloorInfo | null>(null);

  const activeShot =
    REFERENCE_SHOTS.find((s) => s.id === selectedShotId) ?? REFERENCE_SHOTS[0];

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new TwinTowersEngine(el, {
      onContextLost: (lost) => setContextLost(lost),
      onFloorHover: (info, x, y) => {
        if (info) setHoveredFloor({ info, x, y });
        else setHoveredFloor(null);
      },
      onFloorSelect: (info) => {
        setSelectedFloor(info);
        setHoveredFloor(null);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') setDockOpen((prev) => !prev);
      if (e.key === 'c' || e.key === 'C') setCompareOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleSelectFloorFromModal = (tower: TowerId, floorNumber: number) => {
    const info = engineRef.current?.getFloorInfo(tower, floorNumber);
    if (info) {
      setSelectedFloor(info);
      engineRef.current?.highlightFloor(tower, floorNumber);
    }
  };

  const handleCloseFloorModal = () => {
    setSelectedFloor(null);
    engineRef.current?.highlightFloor('A', null);
  };

  const handleLightingPreset = (preset: LightingPresetId) => {
    const val = LIGHTING_TIME_VALUES[preset];
    setActiveLight(preset);
    setTimeOfDay(val);
    engineRef.current?.setTimeOfDay(val);
  };

  const handleTimeSlider = (val: number) => {
    setTimeOfDay(val);
    engineRef.current?.setTimeOfDay(val);
    if (val < 0.34) setActiveLight('golden');
    else if (val < 0.62) setActiveLight('day');
    else if (val < 0.85) setActiveLight('twilight');
    else setActiveLight('night');
  };

  const handleCameraPreset = (id: CameraPresetId) => {
    setActiveCam(id);
    engineRef.current?.goToPreset(id);
  };

  const handleMatchShot = (shot: ReferenceShot) => {
    setSelectedShotId(shot.id);
    handleCameraPreset(shot.camera);
    handleLightingPreset(shot.lighting);
  };

  const toggleTrees = () => {
    const next = !treesOn;
    setTreesOn(next);
    engineRef.current?.setTreesVisible(next);
  };

  const toggleTraffic = () => {
    const next = !trafficOn;
    setTrafficOn(next);
    engineRef.current?.setTrafficEnabled(next);
  };

  const handleReset = () => {
    handleCameraPreset('hero');
    handleLightingPreset('golden');
    setTreesOn(true);
    setTrafficOn(true);
    engineRef.current?.setTreesVisible(true);
    engineRef.current?.setTrafficEnabled(true);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a101d]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Full-Canvas Reference Split-Wipe Overlay */}
      {compareOpen && compareMode === 'split' && (
        <div
          className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <img
              src={activeShot.src}
              alt={activeShot.label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-[#070b14]/90"
            />
          </div>
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-amber-400 shadow-lg"
            style={{ left: `${splitPct}%` }}
          />
          <div
            className="absolute top-20 px-2.5 py-1 rounded-md bg-[rgba(9,14,26,0.88)] border border-white/15 text-[11px] font-medium text-amber-200 whitespace-nowrap"
            style={{ left: `max(16px, calc(${splitPct}% - 108px))` }}
          >
            Photo · {activeShot.label}
          </div>
          <div
            className="absolute top-20 px-2.5 py-1 rounded-md bg-[rgba(9,14,26,0.88)] border border-white/15 text-[11px] font-medium text-sky-200 whitespace-nowrap"
            style={{ left: `min(calc(100% - 88px), calc(${splitPct}% + 10px))` }}
          >
            3D Model
          </div>
        </div>
      )}

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1222] text-slate-200">
          <div className="text-center px-6">
            <p className="font-display text-lg font-medium mb-1">Graphics context paused</p>
            <p className="text-sm text-slate-400">
              Your browser interrupted WebGL rendering. Reload the page to restore the 3D scene.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Architectural Title */}
      <header className="pointer-events-none absolute top-5 left-6 z-20 max-w-xs">
        <div className="bg-[rgba(9,14,26,0.8)] border border-white/12 rounded-lg px-4 py-2.5 shadow-lg">
          <h1 className="font-display text-lg font-semibold tracking-tight text-slate-50 leading-tight">
            The Crown
          </h1>
          <p className="text-xs text-slate-300/90 mt-0.5 flex items-center gap-1.5">
            <span>Twin Towers</span>
            <span aria-hidden="true">·</span>
            <span>Hover any floor to inspect</span>
          </p>
        </div>
      </header>

      {/* Floating Cursor Tooltip When Hovering a Floor */}
      {hoveredFloor && !selectedFloor && (
        <div
          className="pointer-events-none fixed z-30 px-3 py-1.5 rounded-lg bg-[rgba(18,8,12,0.92)] border border-red-400/50 shadow-xl text-xs text-slate-100 whitespace-nowrap"
          style={{
            left: `min(calc(100vw - 240px), ${hoveredFloor.x + 16}px)`,
            top: `max(12px, ${hoveredFloor.y - 44}px)`,
          }}
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold text-red-300 tabular-nums">
              {hoveredFloor.info.code}
            </span>
            <span className="text-slate-200 font-medium">
              {hoveredFloor.info.towerLabel} · Floor {hoveredFloor.info.floorNumber}
            </span>
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5">
            {hoveredFloor.info.unitType} · Click for 3D Flat Plan
          </div>
        </div>
      )}

      {/* Interactive 3D Apartment Cutaway Floor Plan Modal */}
      {selectedFloor && (
        <FloorPlanModal
          floor={selectedFloor}
          onSelectFloor={handleSelectFloorFromModal}
          onClose={handleCloseFloorModal}
        />
      )}

      {/* Top-Right Reference Photo Comparison Panel (only shown when toggled) */}
      {compareOpen && (
        <aside className="fixed top-5 right-5 z-20 w-[264px] rounded-xl bg-[rgba(9,14,26,0.9)] border border-white/14 shadow-2xl p-3">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold text-slate-100 whitespace-nowrap">
              Reference Photos
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCompareMode('pin')}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  compareMode === 'pin'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
                title="Corner Preview"
                aria-label="Corner Preview"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('split')}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  compareMode === 'split'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
                title="Split Wipe Overlay"
                aria-label="Split Wipe Overlay"
              >
                <Columns2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Close Compare"
                aria-label="Close Compare"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {compareMode === 'pin' && (
            <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden border border-white/10 bg-[#050912] mb-2.5">
              <img
                src={activeShot.src}
                alt={activeShot.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {compareMode === 'split' && (
            <div className="mb-2.5 px-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span>Split Position</span>
                <span className="tabular-nums text-slate-200">{splitPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={splitPct}
                onChange={(e) => setSplitPct(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
                aria-label="Split wipe position"
              />
            </div>
          )}

          <div className="grid grid-cols-5 gap-1.5 mb-2.5">
            {REFERENCE_SHOTS.map((shot) => {
              const selected = shot.id === activeShot.id;
              return (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => handleMatchShot(shot)}
                  className={`relative aspect-square rounded overflow-hidden border transition-all cursor-pointer ${
                    selected
                      ? 'border-amber-400 ring-1 ring-amber-400'
                      : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                  title={`Match ${shot.label}`}
                >
                  <img
                    src={shot.src}
                    alt={shot.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleMatchShot(activeShot)}
            className="w-full py-1.5 px-3 rounded-md bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            Match Angle &amp; Sky ({activeShot.label})
          </button>
        </aside>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(1040px,96vw)] pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto mb-1.5 flex items-center gap-1.5 px-3 py-1 rounded-md bg-[rgba(9,14,26,0.88)] hover:bg-[rgba(15,23,42,0.96)] border border-white/12 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-expanded={dockOpen}
          title="Toggle Controls (H)"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        <div
          className={`pointer-events-auto w-full rounded-xl bg-[rgba(9,14,26,0.9)] border border-white/12 shadow-2xl px-3.5 py-2.5 transition-all duration-200 ${
            dockOpen
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-6 pointer-events-none hidden'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
            {/* Lighting Presets & Continuous Sky Slider */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/8">
                {LIGHTING_OPTIONS.map(({ id, label, Icon }) => {
                  const active = activeLight === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleLightingPreset(id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white hover:bg-white/8'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                  Sky
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={timeOfDay}
                  onChange={(e) => handleTimeSlider(parseFloat(e.target.value))}
                  className="arch-slider w-20 sm:w-24"
                  aria-label="Time of day"
                />
              </div>
            </div>

            {/* Camera Presets */}
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/8">
              <Camera className="w-3.5 h-3.5 text-slate-400 ml-1 mr-0.5 shrink-0" />
              {CAMERA_LIST.map((id) => {
                const active = activeCam === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleCameraPreset(id)}
                    className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    {CAMERA_PRESETS[id].label}
                  </button>
                );
              })}
            </div>

            {/* Toggles & Reference Compare */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTrees}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  treesOn
                    ? 'bg-emerald-400/15 border-emerald-400/40 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
                title="Toggle Trees & Foliage"
              >
                <Trees className="w-3.5 h-3.5" />
                <span>Trees</span>
              </button>

              <button
                type="button"
                onClick={toggleTraffic}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  trafficOn
                    ? 'bg-sky-400/15 border-sky-400/40 text-sky-200'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
                title="Pause or Resume Avenue Traffic"
              >
                <Car className="w-3.5 h-3.5" />
                <span>Traffic</span>
              </button>

              <button
                type="button"
                onClick={() => setCompareOpen((v) => !v)}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  compareOpen
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/12'
                }`}
                title="Compare Reference Photos (C)"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Compare</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="flex items-center justify-center p-1.5 rounded-md bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/12 transition-colors shrink-0 cursor-pointer"
                title="Reset View"
                aria-label="Reset View"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
