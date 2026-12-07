"use client";

import React from "react";
import {
  DISCOVER_MIN_DOWNLOAD_PRESETS,
  DISCOVER_RECENCY_PRESETS,
  DISCOVER_THRESHOLD_PRESETS,
  type DiscoverThresholdPresetId,
} from "./discoverConstants";
import type { ModHit } from "../../SpotlightMarquees";

interface DiscoverThresholdControlsProps {
  discoverMinDownloads: number;
  setDiscoverMinDownloads: (value: number) => void;
  discoverMaxDaysSinceUpdate: number;
  setDiscoverMaxDaysSinceUpdate: (value: number) => void;
  activePreset: DiscoverThresholdPresetId | null;
  onApplyPreset: (preset: DiscoverThresholdPresetId) => void;
  onResetThresholds: () => void;
  setDiscoverResults: (results: ModHit[]) => void;
  setDiscoverPage: (page: number) => void;
}

export function DiscoverThresholdControls({
  discoverMinDownloads,
  setDiscoverMinDownloads,
  discoverMaxDaysSinceUpdate,
  setDiscoverMaxDaysSinceUpdate,
  activePreset,
  onApplyPreset,
  onResetThresholds,
  setDiscoverResults,
  setDiscoverPage,
}: DiscoverThresholdControlsProps) {
  const [customDownloads, setCustomDownloads] = React.useState("");
  const presetEntries = Object.entries(DISCOVER_THRESHOLD_PRESETS) as Array<
    [DiscoverThresholdPresetId, (typeof DISCOVER_THRESHOLD_PRESETS)[DiscoverThresholdPresetId]]
  >;

  const bumpPage = () => {
    setDiscoverResults([]);
    setDiscoverPage(1);
  };

  const handleMinDownloadsSelect = (value: string) => {
    if (value === "custom") return;
    setDiscoverMinDownloads(Number(value));
    bumpPage();
  };

  const handleRecencySelect = (value: string) => {
    setDiscoverMaxDaysSinceUpdate(Number(value));
    bumpPage();
  };

  const commitCustomDownloads = () => {
    const parsed = Number(customDownloads.replace(/\s/g, ""));
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setDiscoverMinDownloads(Math.floor(parsed));
    bumpPage();
  };

  const minSelectValue = DISCOVER_MIN_DOWNLOAD_PRESETS.some(
    (opt) => opt.value === discoverMinDownloads,
  )
    ? String(discoverMinDownloads)
    : discoverMinDownloads > 0
      ? "custom"
      : "0";

  const recencyValue = DISCOVER_RECENCY_PRESETS.some(
    (opt) => opt.value === discoverMaxDaysSinceUpdate,
  )
    ? String(discoverMaxDaysSinceUpdate)
    : "0";

  return (
    <div className="mb-3 shrink-0 space-y-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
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

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-bold text-white/30 uppercase font-mono tracking-wider">
            Mín. descargas
          </label>
          <select
            value={minSelectValue}
            onChange={(e) => {
              handleMinDownloadsSelect(e.target.value);
            }}
            className="h-8 bg-surface/90 border border-border rounded-xl px-3 text-[11px] text-white/80 focus:border-amber-500/50 outline-none cursor-pointer"
          >
            {DISCOVER_MIN_DOWNLOAD_PRESETS.map((opt) => (
              <option key={opt.value} value={String(opt.value)} className="bg-surface text-white">
                {opt.label}
              </option>
            ))}
            <option value="custom" className="bg-surface text-white">
              Personalizado
            </option>
          </select>
          {minSelectValue === "custom" && (
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                step={100}
                value={customDownloads}
                onChange={(e) => {
                  setCustomDownloads(e.target.value);
                }}
                placeholder={discoverMinDownloads > 0 ? String(discoverMinDownloads) : "Ej. 25000"}
                className="flex-1 h-8 bg-white/5 border border-white/[0.08] rounded-lg px-2.5 text-[11px] text-white outline-none focus:border-amber-500/50"
              />
              <button
                type="button"
                onClick={commitCustomDownloads}
                className="h-8 px-2.5 rounded-lg bg-amber-600/90 text-[10px] font-semibold text-white active:scale-95"
              >
                OK
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[9px] font-bold text-white/30 uppercase font-mono tracking-wider">
            Actualizado últimos N días
          </label>
          <select
            value={recencyValue}
            onChange={(e) => {
              handleRecencySelect(e.target.value);
            }}
            className="h-8 bg-surface/90 border border-border rounded-xl px-3 text-[11px] text-white/80 focus:border-amber-500/50 outline-none cursor-pointer"
          >
            {DISCOVER_RECENCY_PRESETS.map((opt) => (
              <option key={opt.value} value={String(opt.value)} className="bg-surface text-white">
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}