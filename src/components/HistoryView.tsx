import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Trash2,
  ChevronDown,
  ChevronUp,
  History,
  X,
} from 'lucide-react';
import { CATEGORIES, type Category, type WorkoutEntry } from '../types';
import {
  calculateVolume,
  exportEntriesToCsv,
  formatNumber,
  formatTimeShort,
  formatTurkishDate,
} from '../utils/storage';

interface HistoryViewProps {
  entries: WorkoutEntry[];
  onDeleteEntry: (id: string) => void;
  onRequestDeleteDay: (dateKey: string, count: number) => void;
  onRequestClearAll: () => void;
  onGoToWorkout: () => void;
}

export function HistoryView({
  entries,
  onDeleteEntry,
  onRequestDeleteDay,
  onRequestClearAll,
  onGoToWorkout,
}: HistoryViewProps) {
  const [filterCategory, setFilterCategory] = useState<'Tümü' | Category>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({});

  // Global stats across all saved workouts
  const stats = useMemo(() => {
    const uniqueDays = new Set(entries.map((e) => e.dateKey)).size;
    const totalSets = entries.reduce((sum, e) => sum + e.sets, 0);
    const totalVolume = entries.reduce((sum, e) => sum + calculateVolume(e), 0);

    const catCounts: Record<string, number> = {};
    for (const e of entries) {
      catCounts[e.category] = (catCounts[e.category] ?? 0) + e.sets;
    }
    let topCategory = '—';
    let topCount = 0;
    for (const [cat, count] of Object.entries(catCounts)) {
      if (count > topCount) {
        topCount = count;
        topCategory = cat;
      }
    }

    return { uniqueDays, totalSets, totalVolume, topCategory };
  }, [entries]);

  // Filtered entries
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return entries.filter((entry) => {
      if (filterCategory !== 'Tümü' && entry.category !== filterCategory) return false;
      if (q && !entry.exerciseName.toLocaleLowerCase('tr-TR').includes(q)) return false;
      return true;
    });
  }, [entries, filterCategory, searchQuery]);

  // Group filtered entries by local date key descending
  const groupedDays = useMemo(() => {
    const map = new Map<string, WorkoutEntry[]>();
    for (const entry of filtered) {
      const list = map.get(entry.dateKey) ?? [];
      list.push(entry);
      map.set(entry.dateKey, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([dateKey, items]) => {
        const sortedItems = [...items].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        const daySets = sortedItems.reduce((sum, e) => sum + e.sets, 0);
        const dayVolume = sortedItems.reduce((sum, e) => sum + calculateVolume(e), 0);
        const categories = Array.from(new Set(sortedItems.map((e) => e.category)));
        return { dateKey, items: sortedItems, daySets, dayVolume, categories };
      });
  }, [filtered]);

  const toggleDay = (dateKey: string) => {
    setCollapsedDates((prev) => ({ ...prev, [dateKey]: !prev[dateKey] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#F3EFE6] sm:text-4xl">
            Geçmişim
          </h1>
          <p className="mt-1 text-sm text-[#B2A898]">
            Telefon hafızasında saklanan tüm antrenman kayıtların.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportEntriesToCsv(filtered)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#141210] px-3.5 text-xs font-semibold text-[#F3EFE6] transition-colors hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#C8AE7E]" />
              <span>CSV İndir</span>
            </button>
            <button
              type="button"
              onClick={onRequestClearAll}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/[0.10] bg-[#141210] px-3.5 text-xs font-semibold text-[#F87171] transition-colors hover:bg-[#F87171]/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Tümünü Temizle</span>
            </button>
          </div>
        )}
      </div>

      {/* Real Computed Summary Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-4">
          <p className="text-xs font-medium text-[#B2A898]">Antrenman Günü</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#F3EFE6] tabular-nums">
            {stats.uniqueDays}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-4">
          <p className="text-xs font-medium text-[#B2A898]">Toplam Set</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#F3EFE6] tabular-nums">
            {stats.totalSets}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-4">
          <p className="text-xs font-medium text-[#B2A898]">Toplam Hacim</p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#C8AE7E] tabular-nums">
            {stats.totalVolume >= 1000
              ? `${formatNumber(stats.totalVolume / 1000, 1)} t`
              : `${formatNumber(stats.totalVolume, 0)} kg`}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-4">
          <p className="text-xs font-medium text-[#B2A898]">En Çok Çalışılan</p>
          <p className="mt-1.5 font-display text-2xl font-bold tracking-wide text-[#F3EFE6]">
            {stats.topCategory}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      {entries.length > 0 && (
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
              aria-label="Geçmişte hareket ara"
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
      )}

      {/* Content states */}
      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#141210] px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-[#857C6E]">
            <History className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[#F3EFE6]">
            Henüz kayıtlı antrenman yok
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#B2A898]">
            Antrenman sekmesinden ilk setini kaydettiğinde burada tarih bazlı olarak otomatik görünecektir.
          </p>
          <button
            type="button"
            onClick={onGoToWorkout}
            className="mt-6 flex min-h-[44px] items-center justify-center rounded-xl bg-[#C8AE7E] px-5 text-sm font-bold text-[#0B0A09] transition-colors hover:bg-[#D8C299] cursor-pointer"
          >
            İlk Antrenmanı Kaydet
          </button>
        </div>
      ) : groupedDays.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#F3EFE6]">
            Aramana uygun kayıt bulunamadı
          </p>
          <p className="mt-1 text-xs text-[#B2A898]">
            Farklı bir kategori seçebilir veya arama terimini temizleyebilirsin.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedDays.map((day) => {
            const isCollapsed = Boolean(collapsedDates[day.dateKey]);
            return (
              <section
                key={day.dateKey}
                className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141210]"
              >
                <div className="flex items-center justify-between gap-3 px-5 py-4">
                  <button
                    type="button"
                    onClick={() => toggleDay(day.dateKey)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-[#F3EFE6]">
                        {formatTurkishDate(day.dateKey)}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#B2A898] tabular-nums">
                        {day.categories.join(', ')}
                        <span aria-hidden="true" className="mx-1.5 text-white/20">
                          ·
                        </span>
                        {day.daySets} set
                        {day.dayVolume > 0 && (
                          <>
                            <span aria-hidden="true" className="mx-1.5 text-white/20">
                              ·
                            </span>
                            <span className="text-[#C8AE7E] font-semibold">
                              {formatNumber(day.dayVolume, 0)} kg hacim
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-[#B2A898]">
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRequestDeleteDay(day.dateKey, day.items.length)}
                    aria-label="Bu günün kayıtlarını sil"
                    title="Günü sil"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#857C6E] transition-colors hover:bg-[#F87171]/15 hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {!isCollapsed && (
                  <div className="border-t border-white/[0.06] overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-white/[0.05] text-xs font-medium text-[#857C6E]">
                          <th className="py-2.5 pl-5 pr-3">Hareket</th>
                          <th className="py-2.5 px-3">Bölge</th>
                          <th className="py-2.5 px-3 text-right">Set × Tekrar</th>
                          <th className="py-2.5 px-3 text-right">Ağırlık</th>
                          <th className="py-2.5 px-3 text-right">Hacim</th>
                          <th className="py-2.5 pl-3 pr-5 text-right">Saat</th>
                          <th className="py-2.5 pr-4 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {day.items.map((item) => {
                          const vol = calculateVolume(item);
                          return (
                            <tr
                              key={item.id}
                              className="transition-colors hover:bg-white/[0.02]"
                            >
                              <td className="py-3 pl-5 pr-3 font-semibold text-[#F3EFE6]">
                                {item.exerciseName}
                              </td>
                              <td className="py-3 px-3 text-xs text-[#B2A898]">
                                {item.category}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-[#E8E2D5] tabular-nums">
                                {item.sets} × {item.reps}
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-semibold text-[#C8AE7E] tabular-nums">
                                {formatNumber(item.weightKg)} kg
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-[#B2A898] tabular-nums">
                                {vol > 0 ? `${formatNumber(vol, 0)} kg` : '—'}
                              </td>
                              <td className="py-3 pl-3 pr-5 text-right font-mono text-xs text-[#857C6E] tabular-nums">
                                {formatTimeShort(item.createdAt)}
                              </td>
                              <td className="py-3 pr-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => onDeleteEntry(item.id)}
                                  aria-label={`${item.exerciseName} kaydını sil`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#857C6E] transition-colors hover:bg-[#F87171]/15 hover:text-[#F87171] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
