import { useState } from 'react';
import { Trash2, Dumbbell, ArrowRight, Pencil, Check, X } from 'lucide-react';
import type { WorkoutEntry } from '../types';
import { calculateVolume, formatNumber, formatTimeShort } from '../utils/storage';

interface TodaySessionPanelProps {
  todayEntries: WorkoutEntry[];
  onDeleteEntry: (id: string) => void;
  onUpdateEntry: (id: string, sets: number, reps: number, weightKg: number) => void;
  onGoToHistory: () => void;
}

export function TodaySessionPanel({
  todayEntries,
  onDeleteEntry,
  onUpdateEntry,
  onGoToHistory,
}: TodaySessionPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSets, setEditSets] = useState(3);
  const [editReps, setEditReps] = useState(10);
  const [editWeight, setEditWeight] = useState('40');

  const totalSets = todayEntries.reduce((sum, e) => sum + e.sets, 0);
  const totalReps = todayEntries.reduce((sum, e) => sum + e.sets * e.reps, 0);
  const totalVolume = todayEntries.reduce((sum, e) => sum + calculateVolume(e), 0);

  const startEdit = (entry: WorkoutEntry) => {
    setEditingId(entry.id);
    setEditSets(entry.sets);
    setEditReps(entry.reps);
    setEditWeight(String(entry.weightKg));
  };

  const commitEdit = (id: string) => {
    const parsed = Number(editWeight.replace(',', '.'));
    if (editSets >= 1 && editReps >= 1 && Number.isFinite(parsed) && parsed >= 0) {
      onUpdateEntry(id, Math.round(editSets), Math.round(editReps), Math.round(parsed * 10) / 10);
    }
    setEditingId(null);
  };

  return (
    <aside className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold tracking-wide text-[#F4F4F5]">
          Bugünkü Antrenman
        </h2>
        <button
          type="button"
          onClick={onGoToHistory}
          className="flex items-center gap-1 text-xs font-semibold text-[#B4F430] transition-colors hover:text-[#C8FA55] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Geçmişim</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Compact numeric summary strip */}
      <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/[0.06] py-3.5">
        <div>
          <p className="text-[11px] font-medium text-[#A1A1AA]">Toplam Set</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-[#F4F4F5] tabular-nums">
            {totalSets}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#A1A1AA]">Tekrar</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-[#F4F4F5] tabular-nums">
            {totalReps}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#A1A1AA]">Hacim</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-[#B4F430] tabular-nums">
            {totalVolume >= 1000
              ? `${formatNumber(totalVolume / 1000, 1)} t`
              : `${formatNumber(totalVolume, 0)} kg`}
          </p>
        </div>
      </div>

      {/* Entries list or empty state */}
      {todayEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-[#71717A]">
            <Dumbbell className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#D4D4D8]">
            Bugün henüz kayıt yok
          </p>
          <p className="mt-1 max-w-[240px] text-xs text-[#A1A1AA]">
            Soldan bir hareket seçip set, tekrar ve ağırlık girerek antrenmanını başlat.
          </p>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-white/[0.06]">
          {todayEntries.map((entry) => {
            const isEditing = editingId === entry.id;
            const vol = calculateVolume(entry);

            if (isEditing) {
              return (
                <li key={entry.id} className="py-3.5">
                  <p className="text-sm font-semibold text-[#F4F4F5] mb-2.5">
                    {entry.exerciseName}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="block">
                      <span className="text-[10px] text-[#A1A1AA]">Set</span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={editSets}
                        onChange={(e) => setEditSets(parseInt(e.target.value, 10) || 1)}
                        className="mt-1 h-10 w-full rounded-lg border border-white/[0.12] bg-[#1A1A1F] px-2 text-center font-mono text-sm text-[#F4F4F5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-[#A1A1AA]">Tekrar</span>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={editReps}
                        onChange={(e) => setEditReps(parseInt(e.target.value, 10) || 1)}
                        className="mt-1 h-10 w-full rounded-lg border border-white/[0.12] bg-[#1A1A1F] px-2 text-center font-mono text-sm text-[#F4F4F5] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-[#A1A1AA]">kg</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={editWeight}
                        onChange={(e) => setEditWeight(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-white/[0.12] bg-[#1A1A1F] px-2 text-center font-mono text-sm text-[#F4F4F5] tabular-nums"
                      />
                    </label>
                  </div>
                  <div className="mt-2.5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="flex min-h-[36px] items-center gap-1 rounded-lg bg-white/[0.06] px-3 text-xs font-medium text-[#D4D4D8] hover:bg-white/[0.10] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={() => commitEdit(entry.id)}
                      className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[#B4F430] px-3 text-xs font-bold text-[#0A0A0B] hover:bg-[#C8FA55] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Güncelle
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-3 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#F4F4F5]">
                    {entry.exerciseName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#A1A1AA] tabular-nums">
                    {entry.category}
                    <span aria-hidden="true" className="mx-1.5 text-white/20">
                      ·
                    </span>
                    <span className="text-[#E4E4E7] font-medium">
                      {entry.sets}×{entry.reps}
                    </span>
                    <span aria-hidden="true" className="mx-1.5 text-white/20">
                      ·
                    </span>
                    <span className="text-[#B4F430] font-semibold">
                      {formatNumber(entry.weightKg)} kg
                    </span>
                    {vol > 0 && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-white/20">
                          ·
                        </span>
                        <span>{formatNumber(vol, 0)} kg</span>
                      </>
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#71717A] tabular-nums">
                    {formatTimeShort(entry.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(entry)}
                    aria-label={`${entry.exerciseName} kaydını düzenle`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-white/[0.06] hover:text-[#F4F4F5] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`${entry.exerciseName} kaydını sil`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-[#F87171]/15 hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
