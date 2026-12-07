"use client";

import React from "react";
import { DISCOVER_MIN_DOWNLOAD_PRESETS, DISCOVER_RECENCY_PRESETS } from "./discoverConstants";

interface DiscoverThresholdFieldsProps {
  discoverMinDownloads: number;
  onMinDownloadsChange: (value: number) => void;
  discoverMaxDaysSinceUpdate: number;
  onRecencyChange: (value: number) => void;
}

export function DiscoverThresholdFields({
  discoverMinDownloads,
  onMinDownloadsChange,
  discoverMaxDaysSinceUpdate,
  onRecencyChange,
}: DiscoverThresholdFieldsProps) {
  const [customDownloads, setCustomDownloads] = React.useState("");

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

  const commitCustomDownloads = () => {
    const parsed = Number(customDownloads.replace(/\s/g, ""));
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onMinDownloadsChange(Math.floor(parsed));
  };

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      <div className="flex flex-col gap-1">
        <label className="text-[9px] font-bold text-white/30 uppercase font-mono tracking-wider">
          Mín. descargas
        </label>
        <select
          value={minSelectValue}
          onChange={(e) => {
            if (e.target.value === "custom") return;
            onMinDownloadsChange(Number(e.target.value));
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
            onRecencyChange(Number(e.target.value));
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
  );
}