import { useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, Plus } from 'lucide-react';
import { formatTimerClock } from '../utils/storage';
import type { TimerPreferences } from '../types';

interface RestTimerBannerProps {
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  isFinished: boolean;
  prefs: TimerPreferences;
  onToggleRun: () => void;
  onReset: () => void;
  onAddSeconds: (delta: number) => void;
  onSelectDuration: (seconds: number) => void;
  onToggleSound: () => void;
  onToggleAutoStart: () => void;
}

const PRESET_DURATIONS = [30, 60, 90, 120] as const;

export function RestTimerBanner({
  secondsLeft,
  totalSeconds,
  isRunning,
  isFinished,
  prefs,
  onToggleRun,
  onReset,
  onAddSeconds,
  onSelectDuration,
  onToggleSound,
  onToggleAutoStart,
}: RestTimerBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const statusText = isFinished
    ? 'Dinlenme tamamlandı · Yeni sete hazır'
    : isRunning
      ? 'Dinlenme sürüyor'
      : secondsLeft < totalSeconds
        ? 'Duraklatıldı'
        : `${totalSeconds} saniyelik sayaç hazır`;

  return (
    <section
      aria-label="Dinlenme Sayacı"
      className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#141210]"
    >
      {/* Luxury studio architectural backdrop with deep contrast scrim */}
      {!imgFailed && (
        <img
          src="/src/assets/images/luxury_gym_hero_1798691199371.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0A09]/95 via-[#0B0A09]/88 to-[#0B0A09]/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0A09]/92 via-transparent to-[#0B0A09]/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6D5B8]/25 to-transparent"
      />

      <div className="relative z-10 p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Ring + Big Tabular Countdown */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
              <svg
                viewBox="0 0 100 100"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.10)"
                  strokeWidth="6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={isFinished ? '#D8C299' : '#C8AE7E'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-150 ease-linear"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="font-mono text-2xl font-bold tracking-tight text-[#F3EFE6] tabular-nums sm:text-[26px]"
                  aria-live="polite"
                >
                  {formatTimerClock(secondsLeft)}
                </span>
                <span className="text-[10px] font-medium text-[#B2A898]">
                  sn / {totalSeconds}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <h1 className="font-display text-3xl font-bold leading-none tracking-wide text-[#F3EFE6] sm:text-4xl">
                Dinlenme Sayacı
              </h1>
              <p
                className={`mt-1.5 text-sm font-medium ${
                  isFinished
                    ? 'text-[#C8AE7E]'
                    : isRunning
                      ? 'text-[#D6CFC2]'
                      : 'text-[#B2A898]'
                }`}
              >
                {statusText}
              </p>

              {/* Preset duration selector */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Süre seçimi">
                {PRESET_DURATIONS.map((sec) => {
                  const active = totalSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onSelectDuration(sec)}
                      className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#C8AE7E] text-[#0B0A09]'
                          : 'bg-white/[0.06] text-[#D6CFC2] hover:bg-white/[0.12]'
                      }`}
                    >
                      {sec} sn
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex flex-col gap-3 sm:items-end">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleRun}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C8AE7E] px-5 text-sm font-bold text-[#0B0A09] transition-colors hover:bg-[#D8C299] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer sm:flex-none"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    Duraklat
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    {isFinished ? 'Tekrar Başlat' : secondsLeft < totalSeconds ? 'Devam Et' : 'Başlat'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onAddSeconds(15)}
                title="15 saniye ekle"
                aria-label="15 saniye ekle"
                className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3.5 text-xs font-semibold text-[#F3EFE6] tabular-nums transition-colors hover:bg-white/[0.10] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                15 sn
              </button>

              <button
                type="button"
                onClick={onReset}
                title="Sayacı sıfırla"
                aria-label="Sayacı sıfırla"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.05] text-[#D6CFC2] transition-colors hover:bg-white/[0.10] hover:text-[#F3EFE6] active:scale-[0.98] shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Quiet preference toggles */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#B2A898]">
              <button
                type="button"
                onClick={onToggleSound}
                className="flex min-h-[32px] items-center gap-1.5 transition-colors hover:text-[#F3EFE6] whitespace-nowrap cursor-pointer"
              >
                {prefs.soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#C8AE7E]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#857C6E]" />
                )}
                <span>{prefs.soundEnabled ? 'Ses açık' : 'Ses kapalı'}</span>
              </button>

              <span aria-hidden="true" className="text-white/15">
                ·
              </span>

              <button
                type="button"
                onClick={onToggleAutoStart}
                className="flex min-h-[32px] items-center gap-1.5 transition-colors hover:text-[#F3EFE6] whitespace-nowrap cursor-pointer"
              >
                <span
                  className={`inline-block h-2 w-2 rounded-[2px] transition-colors ${
                    prefs.autoStartOnSave ? 'bg-[#C8AE7E]' : 'bg-white/25'
                  }`}
                />
                <span>Kayıtta otomatik başlat</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
