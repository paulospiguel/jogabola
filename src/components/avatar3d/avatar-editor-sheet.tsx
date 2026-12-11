"use client";

import { Check, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Avatar3D } from "./avatar-3d";
import {
  AVATAR_PRESETS,
  type AvatarConfig,
  HAIR_COLORS,
  HAIR_STYLES,
  HEIGHT_RANGE,
  KITS,
  MUSCLE_PRESETS,
  SKIN_TONES,
} from "./avatar-config";
import type { KitAppearance } from "./build-humanoid";

interface AvatarEditorSheetProps {
  initial: AvatarConfig;
  playerName?: string;
  shirtNumber?: number | null;
  goalkeeper?: boolean;
  onSave: (config: AvatarConfig) => void | Promise<void>;
  onClose: () => void;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[11px] font-bold uppercase tracking-wider text-arena-text-muted">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "press min-h-[40px] rounded-full border px-3.5 text-[13px] font-medium backdrop-blur transition-colors",
        active
          ? "border-arena-primary bg-arena-primary/10 text-arena-primary"
          : "border-arena-border bg-arena-surface-el text-arena-text-sec hover:text-arena-text",
      )}
    >
      {children}
    </button>
  );
}

function Swatch({
  active,
  label,
  background,
  onClick,
}: {
  active: boolean;
  label: string;
  background: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "press h-10 w-10 rounded-full border-2",
        active
          ? "border-arena-primary ring-2 ring-arena-primary/40 ring-offset-2 ring-offset-arena-bg"
          : "border-arena-border",
      )}
      style={{ background }}
    />
  );
}

function Slider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-[13px] text-arena-text-sec">
      <span className="flex justify-between">
        {label}
        <b className="tabular-nums text-arena-text">{display}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="h-7 w-full accent-arena-primary"
      />
    </label>
  );
}

export function AvatarEditorSheet({
  initial,
  playerName,
  shirtNumber,
  goalkeeper = false,
  onSave,
  onClose,
}: AvatarEditorSheetProps) {
  const t = useTranslations("avatar3d");
  const [cfg, setCfg] = useState<AvatarConfig>(initial);
  const [view, setView] = useState<"full" | "face">("full");
  const [unsupported, setUnsupported] = useState(false);
  const [saving, setSaving] = useState(false);

  const patch = (p: Partial<AvatarConfig>) => setCfg(c => ({ ...c, ...p }));

  const setGender = (gender: AvatarConfig["gender"]) => {
    if (gender === cfg.gender) return;
    patch({ gender, hair: HAIR_STYLES[gender][0], beard: false });
  };

  const previewKit = useMemo<KitAppearance | undefined>(() => {
    if (!playerName && shirtNumber == null && !goalkeeper) return undefined;
    const base = KITS.find(k => k.id === cfg.kit) ?? KITS[0];
    return {
      shirt: base.shirt,
      shorts: base.shorts,
      socks: base.socks,
      goalkeeper,
      name: playerName,
      number: shirtNumber ?? null,
    };
  }, [cfg.kit, goalkeeper, playerName, shirtNumber]);

  const activeMusclePreset = useMemo(() => {
    let best: (typeof MUSCLE_PRESETS)[number] = MUSCLE_PRESETS[0];
    let bestDist = Infinity;
    for (const preset of MUSCLE_PRESETS) {
      const dist = Math.abs(preset.value - cfg.muscle);
      if (dist < bestDist) {
        best = preset;
        bestDist = dist;
      }
    }
    return bestDist <= 0.14 ? best.id : null;
  }, [cfg.muscle]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSave(cfg);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet title={t("title")} onClose={onClose} noPad>
      <div className="flex max-h-[82vh] flex-col gap-5 overflow-y-auto px-5 py-4">
        <div className="relative h-[300px] w-full shrink-0 overflow-hidden rounded-2xl border border-arena-border bg-[radial-gradient(120%_90%_at_50%_20%,#14233a_0%,#0B0F14_70%)]">
          {unsupported ? (
            <p className="flex h-full items-center justify-center px-6 text-center text-sm text-arena-text-sec">
              {t("unsupported")}
            </p>
          ) : (
            <Avatar3D
              config={cfg}
              kitOverride={previewKit}
              view={view}
              autoRotate={view === "full"}
              className="h-full w-full"
              onUnsupported={() => setUnsupported(true)}
            />
          )}
          <div className="absolute bottom-2 left-2 flex gap-1.5">
            <Chip active={view === "full"} onClick={() => setView("full")}>
              {t("viewFull")}
            </Chip>
            <Chip active={view === "face"} onClick={() => setView("face")}>
              {t("viewFace")}
            </Chip>
          </div>
        </div>

        <Section title={t("genderLabel")}>
          <div className="flex flex-wrap gap-2">
            {(["male", "female"] as const).map(g => (
              <Chip
                key={g}
                active={cfg.gender === g}
                onClick={() => setGender(g)}
              >
                {t(`gender.${g}`)}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title={t("skinLabel")}>
          <div className="flex flex-wrap gap-2">
            {SKIN_TONES.map(s => (
              <Swatch
                key={s.id}
                active={cfg.skin === s.id}
                label={t(`skin.${s.id}`)}
                background={s.hex}
                onClick={() => patch({ skin: s.id })}
              />
            ))}
          </div>
        </Section>

        <Section title={t("muscleLabel")}>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_PRESETS.map(preset => (
              <Chip
                key={preset.id}
                active={activeMusclePreset === preset.id}
                onClick={() => patch({ muscle: preset.value })}
              >
                {t(`musclePresets.${preset.id}`)}
              </Chip>
            ))}
          </div>
          <Slider
            label={t("muscle")}
            value={cfg.muscle}
            display={`${Math.round(cfg.muscle * 100)}%`}
            min={0}
            max={1}
            step={0.01}
            onChange={muscle => patch({ muscle })}
          />
        </Section>

        <Section title={t("hairLabel")}>
          <div className="flex flex-wrap gap-2">
            <Chip
              active={cfg.hair === "none"}
              onClick={() => patch({ hair: "none" })}
            >
              {t("hair.none")}
            </Chip>
            {HAIR_STYLES[cfg.gender].map(h => (
              <Chip
                key={h}
                active={cfg.hair === h}
                onClick={() => patch({ hair: h })}
              >
                {t(`hair.${h}`)}
              </Chip>
            ))}
            {cfg.gender === "male" && (
              <Chip
                active={cfg.beard}
                onClick={() => patch({ beard: !cfg.beard })}
              >
                {t("beard")}
              </Chip>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {HAIR_COLORS.map(c => (
              <Swatch
                key={c.id}
                active={cfg.hairColor === c.id}
                label={t(`hairColor.${c.id}`)}
                background={c.hex}
                onClick={() => patch({ hairColor: c.id })}
              />
            ))}
          </div>
        </Section>

        <Section title={t("bodyLabel")}>
          <Slider
            label={t("height")}
            value={cfg.height}
            display={`${Math.round(cfg.height * HEIGHT_RANGE.base)} cm`}
            min={HEIGHT_RANGE.min}
            max={HEIGHT_RANGE.max}
            step={0.005}
            onChange={height => patch({ height })}
          />
          <Slider
            label={t("belly")}
            value={cfg.belly}
            display={`${Math.round(cfg.belly * 100)}%`}
            min={0}
            max={1}
            step={0.01}
            onChange={belly => patch({ belly })}
          />
          <Slider
            label={t("bulk")}
            value={cfg.bulk}
            display={`${Math.round(cfg.bulk * 100)}%`}
            min={0}
            max={1}
            step={0.01}
            onChange={bulk => patch({ bulk })}
          />
        </Section>

        <Section title={t("kitLabel")}>
          <div className="flex flex-wrap items-center gap-2">
            {KITS.map(k => (
              <Swatch
                key={k.id}
                active={cfg.kit === k.id}
                label={t(`kit.${k.id}`)}
                background={`linear-gradient(135deg, ${k.shirt} 60%, ${k.shorts} 60%)`}
                onClick={() => patch({ kit: k.id })}
              />
            ))}
            <Chip
              active={cfg.kitOn}
              onClick={() => patch({ kitOn: !cfg.kitOn })}
            >
              {t("kitShow")}
            </Chip>
          </div>
        </Section>

        <Section title={t("presets")}>
          <div className="grid grid-cols-2 gap-2">
            {AVATAR_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => setCfg(p.config)}
                className="press rounded-xl border border-arena-border bg-arena-surface-el p-2.5 text-left transition-colors hover:border-arena-primary/40"
              >
                <b className="block text-[13px] text-arena-text">
                  {t(`presetNames.${p.id}`)}
                </b>
                <span className="text-[11px] text-arena-text-sec">
                  {t(`gender.${p.config.gender}`)} ·{" "}
                  {t(`skin.${p.config.skin}`)}
                </span>
              </button>
            ))}
          </div>
        </Section>

        <Button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="press h-11 w-full gap-1.5 rounded-xl bg-arena-primary text-sm font-bold text-arena-bg hover:bg-arena-primary/90"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" strokeWidth={2.5} />
          )}
          {t("save")}
        </Button>
      </div>
    </BottomSheet>
  );
}
