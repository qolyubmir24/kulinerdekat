"use client";

// Slider radius 250 m – 5 km, langkah 250 m — DESIGN §4.3, PRD F2.
import { MAX_RADIUS_M, MIN_RADIUS_M } from "@/lib/config";
import { formatRadiusLabel } from "@/lib/geo/format";

export interface RadiusSliderProps {
  value: number;
  onChange: (value: number) => void;
}

export function RadiusSlider({ value, onChange }: RadiusSliderProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor="radius" className="text-xs font-semibold">
          Radius {formatRadiusLabel(value)}
        </label>
        <span className="text-xs text-muted">250 m – 5 km</span>
      </div>
      <input
        id="radius"
        type="range"
        min={MIN_RADIUS_M}
        max={MAX_RADIUS_M}
        step={250}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={formatRadiusLabel(value)}
        className="mt-1 h-11 w-full cursor-pointer accent-primary-500"
      />
    </div>
  );
}
