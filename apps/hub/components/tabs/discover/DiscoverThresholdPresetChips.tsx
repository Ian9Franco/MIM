"use client";

import {
  DISCOVER_THRESHOLD_PRESETS,
  type DiscoverThresholdPresetId,
} from "./discoverConstants";

interface DiscoverThresholdPresetChipsProps {
  activePreset: DiscoverThresholdPresetId | null;
  onApplyPreset: (preset: DiscoverThresholdPresetId) => void;
  onResetThresholds: () => void;
}

export function DiscoverThresholdPresetChips({
  activePreset,
  onApplyPreset,
  onResetThresholds,
}: DiscoverThresholdPresetChipsProps) {
  const presetEntries = Object.entries(DISCOVER_THRESHOLD_PRESETS) as Array<
    [DiscoverThresholdPresetId, (typeof DISCOVER_THRESHOLD_PRESETS)[DiscoverThresholdPresetId]]
  >;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[9px] font-bold uppercase tracking-wider text-white/35 font-mono mr-1">
        Sub-búsqueda
      </span>
      {presetEntries.map(([id, preset]) => {
        const selected = activePreset === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              onApplyPreset(id);
            }}
            className={`h-7 rounded-lg px-2.5 text-[10px] font-semibold transition-all active:scale-95 border ${
              selected
                ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                : "border-white/[0.06] bg-white/5 text-white/55 hover:bg-white/10"
            }`}
          >
            {preset.label}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onResetThresholds}
        className="h-7 rounded-lg px-2.5 text-[10px] font-semibold border border-white/[0.06] bg-white/5 text-white/45 hover:bg-white/10 active:scale-95"
      >
        Sin umbrales
      </button>
    </div>
  );
}