import { useMemo, useState } from 'react';
import { PlusCircle, Search, Trash2, ArrowUpRight, X } from 'lucide-react';
import { CATEGORIES, type Category, type Exercise, type WorkoutEntry } from '../types';
import { formatNumber } from '../utils/storage';

interface ExercisesViewProps {
  exercises: Exercise[];
  entries: WorkoutEntry[];
  onOpenAddExercise: (defaultCategory: Category) => void;
  onSelectForWorkout: (exercise: Exercise) => void;
  onRequestDeleteCustom: (exercise: Exercise) => void;
}

export function ExercisesView({
  exercises,
  entries,
  onOpenAddExercise,
  onSelectForWorkout,
  onRequestDeleteCustom,
}: ExercisesViewProps) {
  const [filterCategory, setFilterCategory] = useState<'Tümü' | Category>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  // Map exerciseId -> PR weight & total sets
  const exerciseStatsMap = useMemo(() => {
    const map = new Map<string, { prWeight: number; totalSets: number; sessions: number }>();
    for (const entry of entries) {
      const current = map.get(entry.exerciseId) ?? { prWeight: 0, totalSets: 0, sessions: 0 };
      map.set(entry.exerciseId, {
        prWeight: Math.max(current.prWeight, entry.weightKg),
        totalSets: current.totalSets + entry.sets,
        sessions: current.sessions + 1,
      });
    }
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return exercises.filter((ex) => {
      if (filterCategory !== 'Tümü' && ex.category !== filterCategory) return false;
      if (q && !ex.name.toLocaleLowerCase('tr-TR').includes(q)) return false;
      return true;
    });
  }, [exercises, filterCategory, searchQuery]);

  const grouped = useMemo(() => {
    const categoriesToShow = filterCategory === 'Tümü' ? CATEGORIES : [filterCategory];
    return categoriesToShow
      .map((category) => ({
        category,
        items: filtered.filter((ex) => ex.category === category),
      }))
      .filter((g) => g.items.length > 0);
  }, [filtered, filterCategory]);

  const customCount = exercises.filter((e) => e.isCustom).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#F3EFE6] sm:text-4xl">
            Hareketler
          </h1>
          <p className="mt-1 text-sm text-[#B2A898] tabular-nums">
            {exercises.length} hareket
            <span aria-hidden="true" className="mx-1.5 text-white/20">
              ·
            </span>
            {customCount} özel eklendi
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenAddExercise(filterCategory === 'Tümü' ? 'Göğüs' : filterCategory)
          }
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#C8AE7E] px-5 text-sm font-bold text-[#0B0A09] transition-colors hover:bg-[#D8C299] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Kendi Hareketini Ekle</span>
        </button>
      </div>

      {/* Category Filter + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['Tümü', ...CATEGORIES] as const).map((cat) => {
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C8AE7E] text-[#0B0A09]'
                    : 'bg-[#141210] border border-white/[0.08] text-[#B2A898] hover:text-[#F3EFE6]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#857C6E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Hareket ara..."
            aria-label="Hareket kütüphanesinde ara"
            className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#141210] pl-9 pr-8 text-sm text-[#F3EFE6] placeholder:text-[#857C6E] focus:border-[#C8AE7E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#857C6E] hover:text-[#F3EFE6] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grouped lists */}
      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#F3EFE6]">
            Eşleşen hareket bulunamadı
          </p>
          <p className="mt-1 text-xs text-[#B2A898]">
            Bu isimde yeni bir özel hareket ekleyebilirsin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {grouped.map((group) => (
            <section
              key={group.category}
              className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5"
            >
              <div className="flex items-baseline justify-between border-b border-white/[0.06] pb-3">
                <h2 className="font-display text-2xl font-bold tracking-wide text-[#F3EFE6]">
                  {group.category}
                </h2>
                <span className="text-xs text-[#B2A898] tabular-nums">
                  {group.items.length} hareket
                </span>
              </div>

              <ul className="divide-y divide-white/[0.05]">
                {group.items.map((ex) => {
                  const stat = exerciseStatsMap.get(ex.id);
                  return (
                    <li
                      key={ex.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectForWorkout(ex)}
                        className="group min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="truncate text-sm font-semibold text-[#F3EFE6] transition-colors group-hover:text-[#C8AE7E]">
                          {ex.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#B2A898] tabular-nums">
                          {ex.isCustom ? 'Özel hareket' : 'Hazır hareket'}
                          {stat && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 text-white/20">
                                ·
                              </span>
                              {stat.totalSets} set
                              {stat.prWeight > 0 && (
                                <>
                                  <span aria-hidden="true" className="mx-1.5 text-white/20">
                                    ·
                                  </span>
                                  <span className="text-[#C8AE7E] font-medium">
                                    PR {formatNumber(stat.prWeight)} kg
                                  </span>
                                </>
                              )}
                            </>
                          )}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        {ex.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRequestDeleteCustom(ex)}
                            aria-label={`${ex.name} hareketini sil`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#857C6E] transition-colors hover:bg-[#F87171]/15 hover:text-[#F87171] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectForWorkout(ex)}
                          className="flex min-h-[36px] items-center gap-1 rounded-lg bg-white/[0.05] px-2.5 text-xs font-semibold text-[#D6CFC2] transition-colors hover:bg-[#C8AE7E] hover:text-[#0B0A09] whitespace-nowrap cursor-pointer"
                        >
                          <span>Seç</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
