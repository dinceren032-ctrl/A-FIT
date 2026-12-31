import { useState, useEffect, useMemo } from 'react';
import { Minus, Plus, Check, PlusCircle } from 'lucide-react';
import { CATEGORIES, type Category, type Exercise, type WorkoutEntry } from '../types';
import { formatNumber } from '../utils/storage';

interface WorkoutLoggerProps {
  exercises: Exercise[];
  selectedCategory: Category;
  selectedExerciseId: string;
  entries: WorkoutEntry[];
  onSelectCategory: (category: Category) => void;
  onSelectExercise: (exerciseId: string) => void;
  onOpenAddExercise: (defaultCategory: Category) => void;
  onSaveEntry: (payload: {
    exercise: Exercise;
    sets: number;
    reps: number;
    weightKg: number;
  }) => void;
}

export function WorkoutLogger({
  exercises,
  selectedCategory,
  selectedExerciseId,
  entries,
  onSelectCategory,
  onSelectExercise,
  onOpenAddExercise,
  onSaveEntry,
}: WorkoutLoggerProps) {
  const [sets, setSets] = useState<number>(3);
  const [reps, setReps] = useState<number>(10);
  const [weightInput, setWeightInput] = useState<string>('40');
  const [weightStep, setWeightStep] = useState<number>(2.5);
  const [error, setError] = useState<string>('');

  const categoryExercises = useMemo(
    () => exercises.filter((ex) => ex.category === selectedCategory),
    [exercises, selectedCategory]
  );

  const selectedExercise = useMemo(
    () =>
      categoryExercises.find((ex) => ex.id === selectedExerciseId) ??
      categoryExercises[0] ??
      null,
    [categoryExercises, selectedExerciseId]
  );

  // Look up the most recent entry & personal best for progressive overload reference
  const exerciseStats = useMemo(() => {
    if (!selectedExercise) return null;
    const matching = entries.filter((e) => e.exerciseId === selectedExercise.id);
    if (matching.length === 0) return null;
    const last = matching[0];
    const maxWeight = Math.max(...matching.map((e) => e.weightKg));
    return { last, maxWeight, count: matching.length };
  }, [entries, selectedExercise]);

  // Pre-fill last used sets/reps/weight whenever user switches exercise
  useEffect(() => {
    if (!selectedExercise) return;
    const last = entries.find((e) => e.exerciseId === selectedExercise.id);
    if (last) {
      setSets(last.sets);
      setReps(last.reps);
      setWeightInput(String(last.weightKg));
    }
    setError('');
    // Only run when selectedExercise changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExercise?.id]);

  const parsedWeight = Number(weightInput.replace(',', '.'));
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight >= 0 ? parsedWeight : 0;
  const previewVolume = Math.round(sets * reps * validWeight * 10) / 10;

  const adjustWeight = (delta: number) => {
    const next = Math.max(0, Math.round((validWeight + delta) * 10) / 10);
    setWeightInput(String(next));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExercise) {
      setError('Lütfen önce bir hareket seçin veya yeni hareket ekleyin.');
      return;
    }
    if (!Number.isInteger(sets) || sets < 1 || sets > 50) {
      setError('Set sayısı 1 ile 50 arasında olmalıdır.');
      return;
    }
    if (!Number.isInteger(reps) || reps < 1 || reps > 200) {
      setError('Tekrar sayısı 1 ile 200 arasında olmalıdır.');
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight < 0 || parsedWeight > 1000) {
      setError('Lütfen 0 ile 1000 kg arasında geçerli bir ağırlık girin.');
      return;
    }
    setError('');
    onSaveEntry({
      exercise: selectedExercise,
      sets,
      reps,
      weightKg: Math.round(parsedWeight * 10) / 10,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-[#F4F4F5]">
            Hareket Kaydet
          </h2>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Kategori seçin, değerleri girip telefon hafızasına kaydedin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAddExercise(selectedCategory)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 text-xs font-semibold text-[#B4F430] transition-colors hover:bg-[#B4F430]/10 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Yeni Hareket</span>
        </button>
      </div>

      {/* Category segmented filter bar */}
      <div className="mt-5">
        <span className="block text-xs font-medium text-[#A1A1AA] mb-2">
          Kas Grubu
        </span>
        <div
          className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Kas grubu kategorileri"
        >
          {CATEGORIES.map((category) => {
            const active = category === selectedCategory;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(category)}
                className={`min-h-[44px] flex-1 rounded-xl px-3.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#B4F430] text-[#0A0A0B]'
                    : 'bg-[#1A1A1F] text-[#A1A1AA] hover:bg-[#23232A] hover:text-[#F4F4F5]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exercise selection */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <label htmlFor="exercise-select" className="text-xs font-medium text-[#A1A1AA]">
            Hareket ({categoryExercises.length})
          </label>
          {exerciseStats && (
            <div className="text-xs text-[#A1A1AA] tabular-nums">
              Son: <span className="text-[#F4F4F5] font-medium">{exerciseStats.last.sets}×{exerciseStats.last.reps}</span>
              <span aria-hidden="true" className="mx-1.5 text-white/20">·</span>
              <span className="text-[#B4F430] font-medium">{formatNumber(exerciseStats.last.weightKg)} kg</span>
              {exerciseStats.maxWeight > 0 && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-white/20">·</span>
                  <span>PR: {formatNumber(exerciseStats.maxWeight)} kg</span>
                </>
              )}
            </div>
          )}
        </div>

        <select
          id="exercise-select"
          value={selectedExercise?.id ?? ''}
          onChange={(e) => onSelectExercise(e.target.value)}
          className="h-12 w-full rounded-xl border border-white/[0.10] bg-[#1A1A1F] px-3.5 text-sm font-semibold text-[#F4F4F5] transition-colors hover:border-white/[0.20] focus:border-[#B4F430] focus:outline-none cursor-pointer"
        >
          {categoryExercises.map((ex) => (
            <option key={ex.id} value={ex.id} className="bg-[#121215] text-[#F4F4F5]">
              {ex.name}
              {ex.isCustom ? ' (Özel)' : ''}
            </option>
          ))}
        </select>

        {/* Quick pick horizontal buttons for common movements */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categoryExercises.map((ex) => {
            const active = selectedExercise?.id === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExercise(ex.id)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#B4F430]/15 text-[#B4F430] border border-[#B4F430]/40'
                    : 'bg-white/[0.03] text-[#A1A1AA] border border-white/[0.06] hover:text-[#F4F4F5] hover:bg-white/[0.07]'
                }`}
              >
                {ex.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Numeric Steppers: Set, Tekrar, Ağırlık (kg) */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Sets */}
        <div className="rounded-xl bg-[#1A1A1F] p-3.5 border border-white/[0.06]">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="input-sets" className="text-xs font-medium text-[#A1A1AA]">
              Set Sayısı
            </label>
            <span className="text-[11px] text-[#71717A]">adet</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSets((v) => Math.max(1, v - 1))}
              aria-label="Set azalt"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#24242B] text-[#F4F4F5] transition-colors hover:bg-[#2F2F38] active:scale-[0.95] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="input-sets"
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              value={sets}
              onChange={(e) => setSets(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="h-11 w-full min-w-0 bg-transparent text-center font-mono text-2xl font-bold text-[#F4F4F5] tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSets((v) => Math.min(50, v + 1))}
              aria-label="Set artır"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#24242B] text-[#F4F4F5] transition-colors hover:bg-[#2F2F38] active:scale-[0.95] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Reps */}
        <div className="rounded-xl bg-[#1A1A1F] p-3.5 border border-white/[0.06]">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="input-reps" className="text-xs font-medium text-[#A1A1AA]">
              Tekrar
            </label>
            <span className="text-[11px] text-[#71717A]">tekrar / set</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReps((v) => Math.max(1, v - 1))}
              aria-label="Tekrar azalt"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#24242B] text-[#F4F4F5] transition-colors hover:bg-[#2F2F38] active:scale-[0.95] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="input-reps"
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              value={reps}
              onChange={(e) => setReps(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="h-11 w-full min-w-0 bg-transparent text-center font-mono text-2xl font-bold text-[#F4F4F5] tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setReps((v) => Math.min(200, v + 1))}
              aria-label="Tekrar artır"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#24242B] text-[#F4F4F5] transition-colors hover:bg-[#2F2F38] active:scale-[0.95] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weight (kg) */}
        <div className="rounded-xl bg-[#1A1A1F] p-3.5 border border-white/[0.06]">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="input-weight" className="text-xs font-medium text-[#A1A1AA]">
              Ağırlık (kg)
            </label>
            <div className="flex items-center gap-1" role="group" aria-label="Artış miktarı">
              {[2.5, 5, 10].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setWeightStep(step)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono tabular-nums transition-colors cursor-pointer ${
                    weightStep === step
                      ? 'bg-[#B4F430]/20 text-[#B4F430]'
                      : 'text-[#71717A] hover:text-[#D4D4D8]'
                  }`}
                >
                  ±{formatNumber(step)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustWeight(-weightStep)}
              aria-label="Ağırlık azalt"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#24242B] text-[#F4F4F5] transition-colors hover:bg-[#2F2F38] active:scale-[0.95] cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="input-weight"
              type="number"
              inputMode="decimal"
              step="0.5"
              min={0}
              max={1000}
              value={weightInput}
              onChange={(e) => {
                setWeightInput(e.target.value);
                setError('');
              }}
              className="h-11 w-full min-w-0 bg-transparent text-center font-mono text-2xl font-bold text-[#F4F4F5] tabular-nums focus:outline-none"
            />
            <button
              type="button"
              onClick={() => adjustWeight(weightStep)}
              aria-label="Ağırlık artır"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#24242B] text-[#F4F4F5] transition-colors hover:bg-[#2F2F38] active:scale-[0.95] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-[#F87171]">
          {error}
        </p>
      )}

      {/* Volume preview & Primary Save Action */}
      <div className="mt-6 flex flex-col gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-[#A1A1AA] tabular-nums">
          <span>
            {sets} set · {reps} tekrar · {formatNumber(validWeight)} kg
          </span>
          <span aria-hidden="true" className="mx-2 text-white/20">
            ·
          </span>
          <span className="font-semibold text-[#F4F4F5]">
            {validWeight > 0 ? `${formatNumber(previewVolume)} kg hacim` : 'Vücut ağırlığı'}
          </span>
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#B4F430] px-6 text-sm font-bold text-[#0A0A0B] transition-colors hover:bg-[#C8FA55] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer sm:w-auto"
        >
          <Check className="h-4 w-4 stroke-[2.75]" />
          <span>Antrenmanı Kaydet</span>
        </button>
      </div>
    </form>
  );
}
