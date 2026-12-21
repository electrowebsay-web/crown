import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Columns,
  Layers,
  Maximize2,
  X,
} from 'lucide-react';
import {
  MAX_FLOOR_NUMBER,
  MIN_FLOOR_NUMBER,
  type FloorInfo,
  type TowerId,
} from '../scene/floorData';
import { FloorPlanViewer, type FloorViewMode } from '../scene/floorPlanViewer';

interface FloorPlanModalProps {
  floor: FloorInfo;
  onSelectFloor: (tower: TowerId, floorNumber: number) => void;
  onClose: () => void;
}

export function FloorPlanModal({ floor, onSelectFloor, onClose }: FloorPlanModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<FloorPlanViewer | null>(null);
  const [viewMode, setViewMode] = useState<FloorViewMode>('iso');

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const viewer = new FloorPlanViewer(el, floor);
    viewerRef.current = viewer;
    return () => {
      viewer.dispose();
      viewerRef.current = null;
    };
    // Create viewer once on modal open; floor updates flow through setFloor below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewerRef.current?.setFloor(floor);
  }, [floor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        if (floor.floorNumber < MAX_FLOOR_NUMBER) {
          onSelectFloor(floor.tower, floor.floorNumber + 1);
        }
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        if (floor.floorNumber > MIN_FLOOR_NUMBER) {
          onSelectFloor(floor.tower, floor.floorNumber - 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [floor, onClose, onSelectFloor]);

  const switchView = (mode: FloorViewMode) => {
    setViewMode(mode);
    viewerRef.current?.setViewMode(mode);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050912]/80"
      role="dialog"
      aria-modal="true"
      aria-label={`3D Floor Plan for ${floor.towerLabel} Floor ${floor.floorNumber}`}
    >
      <div className="relative flex flex-col w-[min(980px,95vw)] h-[min(680px,90vh)] rounded-2xl bg-[#0c1322] border border-white/14 shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-[#0a101d]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="px-2.5 py-1 rounded-md bg-red-500/20 border border-red-400/40 text-xs font-semibold text-red-200 tabular-nums whitespace-nowrap">
              {floor.code}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-50 leading-tight truncate">
                {floor.towerLabel} · Floor {floor.floorNumber}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {floor.unitType} · 3D Cutaway Residence Plan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Switch Tower A / Tower B */}
            <button
              type="button"
              onClick={() => onSelectFloor(floor.tower === 'A' ? 'B' : 'A', floor.floorNumber)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              title="Switch between Tower A and Tower B"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Tower {floor.tower === 'A' ? 'B' : 'A'}</span>
            </button>

            {/* Prev / Next Floor */}
            <div className="flex items-center rounded-lg bg-white/6 border border-white/12 overflow-hidden">
              <button
                type="button"
                disabled={floor.floorNumber <= MIN_FLOOR_NUMBER}
                onClick={() => onSelectFloor(floor.tower, floor.floorNumber - 1)}
                className="p-1.5 text-slate-200 hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                aria-label="Previous floor"
                title="Previous Floor"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-semibold text-slate-100 tabular-nums border-x border-white/10">
                L{floor.floorNumber}
              </span>
              <button
                type="button"
                disabled={floor.floorNumber >= MAX_FLOOR_NUMBER}
                onClick={() => onSelectFloor(floor.tower, floor.floorNumber + 1)}
                className="p-1.5 text-slate-200 hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                aria-label="Next floor"
                title="Next Floor"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="ml-1 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close floor plan"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dedicated 3D Cutaway Apartment Canvas */}
        <div className="relative flex-1 min-h-0 bg-[#0f172a]">
          <div ref={mountRef} className="w-full h-full" />

          {/* View Mode Toggle (3D Cutaway / Top-Down Plan) */}
          <div className="absolute top-3.5 left-3.5 flex items-center gap-1 p-1 rounded-lg bg-[#090e1a]/90 border border-white/12 shadow-lg">
            <button
              type="button"
              onClick={() => switchView('iso')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'iso'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              3D Cutaway
            </button>
            <button
              type="button"
              onClick={() => switchView('top')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'top'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              Top-Down Plan
            </button>
          </div>

          <div className="pointer-events-none absolute top-3.5 right-3.5 px-2.5 py-1 rounded-md bg-[#090e1a]/85 border border-white/12 text-[11px] text-slate-300">
            Drag to orbit · Scroll to zoom
          </div>
        </div>

        {/* Bottom Architectural Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-white/10 bg-[#0a101d] text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 tabular-nums">
              <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
              <strong className="text-slate-100">{floor.areaSqFt.toLocaleString()}</strong> sq ft
            </span>
            {floor.bedrooms > 0 && (
              <span className="flex items-center gap-1.5">
                <BedDouble className="w-3.5 h-3.5 text-sky-300" />
                <strong className="text-slate-100">{floor.bedrooms}</strong> Bedrooms
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Bath className="w-3.5 h-3.5 text-cyan-300" />
              <strong className="text-slate-100">{floor.bathrooms}</strong> Baths
            </span>
            <span className="flex items-center gap-1.5">
              <Columns className="w-3.5 h-3.5 text-emerald-300" />
              <strong className="text-slate-100">{floor.balconies}</strong>{' '}
              {floor.tier === 'clubhouse' ? 'Sky Decks' : 'Balconies'}
            </span>
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-red-300" />
              Elevation {Math.round(floor.yBottom)}m – {Math.round(floor.yTop)}m
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Use arrow keys to step through floors
          </span>
        </div>
      </div>
    </div>
  );
}
