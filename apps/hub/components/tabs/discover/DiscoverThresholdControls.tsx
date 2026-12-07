"use client";

import type { ModHit } from "../../SpotlightMarquees";
import type { DiscoverThresholdPresetId } from "./discoverConstants";
import { DiscoverThresholdFields } from "./DiscoverThresholdFields";
import { DiscoverThresholdPresetChips } from "./DiscoverThresholdPresetChips";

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
  const bumpPage = () => {
    setDiscoverResults([]);
    setDiscoverPage(1);
  };

  return (
    <div className="mb-3 shrink-0 space-y-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
      <DiscoverThresholdPresetChips
        activePreset={activePreset}
        onApplyPreset={onApplyPreset}
        onResetThresholds={onResetThresholds}
      />
      <DiscoverThresholdFields
        discoverMinDownloads={discoverMinDownloads}
        discoverMaxDaysSinceUpdate={discoverMaxDaysSinceUpdate}
        onMinDownloadsChange={(value) => {
          setDiscoverMinDownloads(value);
          bumpPage();
        }}
        onRecencyChange={(value) => {
          setDiscoverMaxDaysSinceUpdate(value);
          bumpPage();
        }}
      />
    </div>
  );
}