import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  ScanLine,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  MEAL_CATEGORIES,
  type AnalyzedMealResult,
  type MealCategory,
  type MealEntry,
  type NutritionGoals,
} from '../types';
import {
  formatNumber,
  formatTimeShort,
  prepareMealPhoto,
} from '../utils/storage';

interface NutritionViewProps {
  todayMeals: MealEntry[];
  goals: NutritionGoals;
  onAddMeal: (
    result: AnalyzedMealResult,
    category: MealCategory,
    thumbnailDataUrl?: string | null
  ) => void;
  onDeleteMeal: (id: string) => void;
  onUpdateGoals: (next: NutritionGoals) => void;
}

interface SelectedPhoto {
  base64: string;
  mimeType: string;
  previewUrl: string;
  thumbnailDataUrl: string;
}

export function NutritionView({
  todayMeals,
  goals,
  onAddMeal,
  onDeleteMeal,
  onUpdateGoals,
}: NutritionViewProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  // Scanner state
  const [selectedPhoto, setSelectedPhoto] = useState<SelectedPhoto | null>(null);
  const [description, setDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analyzedResult, setAnalyzedResult] =
    useState<AnalyzedMealResult | null>(null);
  const [saveCategory, setSaveCategory] = useState<MealCategory>('Öğle');

  // Goal editor
  const [editingGoals, setEditingGoals] = useState(false);
  const [draftGoals, setDraftGoals] = useState<NutritionGoals>(goals);

  // Manual entry fallback (great when offline)
  const [showManual, setShowManual] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualCategory, setManualCategory] = useState<MealCategory>('Öğle');
  const [manualKcal, setManualKcal] = useState('450');
  const [manualProtein, setManualProtein] = useState('30');
  const [manualCarbs, setManualCarbs] = useState('45');
  const [manualFat, setManualFat] = useState('15');

  // Filter & expanded items
  const [filterCategory, setFilterCategory] = useState<'Tümü' | MealCategory>(
    'Tümü'
  );
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);

  const totals = useMemo(() => {
    return todayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.calories,
        protein: acc.protein + meal.protein,
        carbs: acc.carbs + meal.carbs,
        fat: acc.fat + meal.fat,
        fiber: acc.fiber + (meal.fiber || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );
  }, [todayMeals]);

  const filteredMeals = useMemo(() => {
    if (filterCategory === 'Tümü') return todayMeals;
    return todayMeals.filter((m) => m.category === filterCategory);
  }, [todayMeals, filterCategory]);

  const remainingCalories = goals.calories - Math.round(totals.calories);
  const calProgress =
    goals.calories > 0 ? Math.min(1, totals.calories / goals.calories) : 0;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - calProgress);

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setAnalyzedResult(null);
    try {
      const prepared = await prepareMealPhoto(file);
      setSelectedPhoto(prepared);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Fotoğraf hazırlanamadı.'
      );
    }
  };

  const handleClearScanner = () => {
    setSelectedPhoto(null);
    setDescription('');
    setAnalyzedResult(null);
    setErrorMsg(null);
  };

  const handleAnalyze = async () => {
    if (!selectedPhoto && !description.trim()) {
      setErrorMsg('Lütfen bir yemek fotoğrafı seç veya yemeği kısaca yaz.');
      return;
    }

    setErrorMsg(null);
    setAnalyzedResult(null);
    setIsAnalyzing(true);

    try {
      const res = await fetch('/api/nutrition/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: selectedPhoto?.base64,
          mimeType: selectedPhoto?.mimeType,
          description: description.trim() || undefined,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | (AnalyzedMealResult & { error?: string })
        | null;

      if (!res.ok || !data || typeof data.mealName !== 'string') {
        throw new Error(
          data?.error || 'Analiz tamamlanamadı. Lütfen tekrar dene.'
        );
      }

      setAnalyzedResult(data);
      setSaveCategory(data.suggestedCategory);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Bağlantı hatası. İnternet bağlantını kontrol edip tekrar dene.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveAnalyzed = () => {
    if (!analyzedResult) return;
    onAddMeal(
      analyzedResult,
      saveCategory,
      selectedPhoto?.thumbnailDataUrl ?? null
    );
    handleClearScanner();
  };

  const handleSaveManual = () => {
    const cleanName = manualName.trim();
    const kcal = Math.max(0, Math.round(Number(manualKcal) || 0));
    const protein = Math.max(0, Math.round((Number(manualProtein) || 0) * 10) / 10);
    const carbs = Math.max(0, Math.round((Number(manualCarbs) || 0) * 10) / 10);
    const fat = Math.max(0, Math.round((Number(manualFat) || 0) * 10) / 10);

    if (!cleanName) {
      setErrorMsg('Lütfen manuel öğün için bir isim gir.');
      return;
    }

    onAddMeal(
      {
        mealName: cleanName.slice(0, 100),
        suggestedCategory: manualCategory,
        calories: kcal,
        protein,
        carbs,
        fat,
        fiber: 0,
        confidenceNote: 'Manuel olarak eklendi.',
        items: [],
      },
      manualCategory,
      null
    );

    setManualName('');
    setShowManual(false);
    setErrorMsg(null);
  };

  const handleOpenGoalEditor = () => {
    setDraftGoals(goals);
    setEditingGoals(true);
  };

  const handleCommitGoals = () => {
    const clamp = (val: number, min: number, max: number, fallback: number) =>
      Number.isFinite(val) ? Math.max(min, Math.min(max, Math.round(val))) : fallback;

    onUpdateGoals({
      calories: clamp(draftGoals.calories, 800, 8000, goals.calories),
      protein: clamp(draftGoals.protein, 20, 500, goals.protein),
      carbs: clamp(draftGoals.carbs, 20, 1000, goals.carbs),
      fat: clamp(draftGoals.fat, 15, 300, goals.fat),
    });
    setEditingGoals(false);
  };

  const macroRows = [
    {
      label: 'Protein',
      value: totals.protein,
      goal: goals.protein,
      barColor: 'bg-[#C8AE7E]',
    },
    {
      label: 'Karbonhidrat',
      value: totals.carbs,
      goal: goals.carbs,
      barColor: 'bg-[#7FA38F]',
    },
    {
      label: 'Yağ',
      value: totals.fat,
      goal: goals.fat,
      barColor: 'bg-[#B2A898]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hidden native inputs for mobile camera & gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handlePhotoSelect}
        className="sr-only"
        aria-label="Kamera ile yemek fotoğrafı çek"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelect}
        className="sr-only"
        aria-label="Galeriden yemek fotoğrafı seç"
      />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wide text-[#F3EFE6] sm:text-4xl">
            Beslenme & Yemek Tarama
          </h1>
          <p className="mt-1 text-sm text-[#B2A898]">
            Fotoğraf yükle veya öğünü yaz; kalori ve makro değerlerini anında hesaplayıp kaydet.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            editingGoals ? setEditingGoals(false) : handleOpenGoalEditor()
          }
          className="flex min-h-[42px] items-center justify-center gap-1.5 self-start rounded-xl border border-[#7FA38F]/30 bg-[#1B2C24]/75 px-4 text-xs font-semibold text-[#F3EFE6] transition-colors hover:bg-[#233B30] whitespace-nowrap shrink-0 cursor-pointer sm:self-auto"
        >
          <Pencil className="h-3.5 w-3.5 text-[#C8AE7E]" />
          <span>Hedefleri Düzenle</span>
        </button>
      </div>

      {/* Daily Calorie & Macro Summary Card */}
      <section
        aria-label="Günlük Kalori Özeti"
        className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#141210] p-5 sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8AE7E]/35 to-transparent"
        />

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          {/* Calorie Ring */}
          <div className="flex items-center gap-5 shrink-0">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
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
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="6.5"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={remainingCalories < 0 ? '#E09F7D' : '#C8AE7E'}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-300 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-xl font-bold text-[#F3EFE6] tabular-nums">
                  {formatNumber(Math.round(totals.calories), 0)}
                </span>
                <span className="text-[10px] font-medium text-[#B2A898]">
                  / {formatNumber(goals.calories, 0)} kcal
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#B2A898]">
                {remainingCalories >= 0 ? 'Kalan Kalori' : 'Hedef Üstü'}
              </p>
              <p
                className={`mt-0.5 font-mono text-3xl font-bold tabular-nums ${
                  remainingCalories < 0 ? 'text-[#E09F7D]' : 'text-[#C8AE7E]'
                }`}
              >
                {formatNumber(Math.abs(remainingCalories), 0)}{' '}
                <span className="text-sm font-semibold text-[#B2A898]">
                  kcal
                </span>
              </p>
              <p className="mt-1 text-xs text-[#857C6E] tabular-nums">
                {todayMeals.length} öğün
                {totals.fiber > 0 && (
                  <>
                    <span aria-hidden="true" className="mx-1.5 text-white/20">
                      ·
                    </span>
                    {formatNumber(totals.fiber, 1)} g lif
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Macro Progress Bars */}
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
            {macroRows.map((macro) => {
              const pct =
                macro.goal > 0
                  ? Math.min(100, Math.round((macro.value / macro.goal) * 100))
                  : 0;
              return (
                <div key={macro.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#D6CFC2]">
                      {macro.label}
                    </span>
                    <span className="font-mono text-[#B2A898] tabular-nums">
                      <strong className="text-[#F3EFE6]">
                        {formatNumber(macro.value, 0)}
                      </strong>{' '}
                      / {macro.goal} g
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${macro.barColor}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inline Goal Editor */}
        {editingGoals && (
          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="block">
                <span className="text-[11px] font-medium text-[#B2A898]">
                  Günlük Kalori (kcal)
                </span>
                <input
                  type="number"
                  min={800}
                  max={8000}
                  value={draftGoals.calories}
                  onChange={(e) =>
                    setDraftGoals((p) => ({
                      ...p,
                      calories: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums focus:border-[#C8AE7E] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#B2A898]">
                  Protein (g)
                </span>
                <input
                  type="number"
                  min={20}
                  max={500}
                  value={draftGoals.protein}
                  onChange={(e) =>
                    setDraftGoals((p) => ({
                      ...p,
                      protein: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums focus:border-[#C8AE7E] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#B2A898]">
                  Karbonhidrat (g)
                </span>
                <input
                  type="number"
                  min={20}
                  max={1000}
                  value={draftGoals.carbs}
                  onChange={(e) =>
                    setDraftGoals((p) => ({
                      ...p,
                      carbs: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums focus:border-[#C8AE7E] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-[#B2A898]">
                  Yağ (g)
                </span>
                <input
                  type="number"
                  min={15}
                  max={300}
                  value={draftGoals.fat}
                  onChange={(e) =>
                    setDraftGoals((p) => ({
                      ...p,
                      fat: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums focus:border-[#C8AE7E] focus:outline-none"
                />
              </label>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingGoals(false)}
                className="flex min-h-[40px] items-center gap-1 rounded-xl bg-white/[0.06] px-4 text-xs font-semibold text-[#D6CFC2] hover:bg-white/[0.10] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleCommitGoals}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#C8AE7E] px-5 text-xs font-bold text-[#12100C] hover:bg-[#D8C299] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Hedefleri Kaydet
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Meal Scanner Panel */}
        <section className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#141210] p-5 sm:p-7 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#F3EFE6]">
              Yemek Tara
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowManual((v) => !v);
                setErrorMsg(null);
              }}
              className="flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[#8FB39E] transition-colors hover:text-[#B4D1BF] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showManual ? 'Taramaya Dön' : 'Manuel Ekle'}</span>
            </button>
          </div>

          {showManual ? (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-[#D6CFC2]">
                  Öğün Adı
                </span>
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Örn. Izgara tavuk ve bulgur pilavı"
                  maxLength={100}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3.5 text-sm text-[#F3EFE6] placeholder:text-[#857C6E] focus:border-[#C8AE7E] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Öğün kategorisi">
                {MEAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setManualCategory(cat)}
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      manualCategory === cat
                        ? 'bg-[#C8AE7E] text-[#12100C]'
                        : 'border border-white/[0.10] bg-[#1C1916] text-[#B2A898] hover:text-[#F3EFE6]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="block">
                  <span className="text-[11px] text-[#B2A898]">Kalori</span>
                  <input
                    type="number"
                    min={0}
                    value={manualKcal}
                    onChange={(e) => setManualKcal(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#B2A898]">Protein (g)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={manualProtein}
                    onChange={(e) => setManualProtein(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#B2A898]">Karb (g)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={manualCarbs}
                    onChange={(e) => setManualCarbs(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#B2A898]">Yağ (g)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={manualFat}
                    onChange={(e) => setManualFat(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#1C1916] px-3 font-mono text-sm text-[#F3EFE6] tabular-nums"
                  />
                </label>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-[#E09F7D]">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                onClick={handleSaveManual}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8AE7E] text-sm font-bold text-[#12100C] transition-colors hover:bg-[#D8C299] cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>Bugünkü Öğünlere Ekle</span>
              </button>
            </div>
          ) : (
            <>
              {/* Camera / Gallery Upload Zone */}
              {selectedPhoto ? (
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B0A09]">
                  <img
                    src={selectedPhoto.previewUrl}
                    alt="Seçilen yemek fotoğrafı"
                    className="max-h-72 w-full object-cover object-center"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPhoto(null);
                      setAnalyzedResult(null);
                    }}
                    aria-label="Fotoğrafı kaldır"
                    className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-[#F3EFE6] backdrop-blur-sm transition-colors hover:bg-black/90 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex min-h-[120px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#C8AE7E]/40 bg-[#1C1916]/60 px-4 py-6 text-center transition-colors hover:border-[#C8AE7E] hover:bg-[#1C1916] cursor-pointer"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C8AE7E]/15 text-[#C8AE7E]">
                      <Camera className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#F3EFE6]">
                        Kamera ile Tara
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#B2A898]">
                        Tabağının fotoğrafını çek
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex min-h-[120px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#7FA38F]/35 bg-[#1B2C24]/40 px-4 py-6 text-center transition-colors hover:border-[#7FA38F]/70 hover:bg-[#1B2C24]/70 cursor-pointer"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7FA38F]/15 text-[#8FB39E]">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#F3EFE6]">
                        Galeriden Seç
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#B2A898]">
                        Kayıtlı yemek görseli yükle
                      </p>
                    </div>
                  </button>
                </div>
              )}

              {/* Optional Text Note / Standalone Description */}
              <label className="block">
                <span className="text-xs font-medium text-[#D6CFC2]">
                  {selectedPhoto
                    ? 'Ek not (isteğe bağlı)'
                    : 'Veya yediğin öğünü yaz'}
                </span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  placeholder={
                    selectedPhoto
                      ? 'Örn. Porsiyon yaklaşık 200 g, zeytinyağsız'
                      : 'Örn. 3 haşlanmış yumurta, 1 dilim tam buğday ekmek, 40 g beyaz peynir'
                  }
                  className="mt-1.5 w-full resize-none rounded-xl border border-white/[0.12] bg-[#1C1916] px-3.5 py-2.5 text-sm text-[#F3EFE6] placeholder:text-[#857C6E] focus:border-[#C8AE7E] focus:outline-none"
                />
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#E09F7D]/35 bg-[#2A1D18] px-4 py-3 text-xs font-medium text-[#F2C6AE]"
                >
                  {errorMsg}
                </div>
              )}

              {!analyzedResult && (
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || (!selectedPhoto && !description.trim())}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C8AE7E] px-5 text-sm font-bold text-[#12100C] transition-colors hover:bg-[#D8C299] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Besin değerleri analiz ediliyor...</span>
                    </>
                  ) : (
                    <>
                      <ScanLine className="h-4 w-4" />
                      <span>Analiz Et & Hesapla</span>
                    </>
                  )}
                </button>
              )}

              {/* Analyzed Nutrition Result Preview */}
              {analyzedResult && (
                <div className="space-y-5 border-t border-white/[0.08] pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#8FB39E]">
                        Analiz Sonucu
                      </p>
                      <h3 className="mt-0.5 font-display text-2xl font-bold tracking-wide text-[#F3EFE6]">
                        {analyzedResult.mealName}
                      </h3>
                    </div>
                    <p className="font-mono text-2xl font-bold text-[#C8AE7E] tabular-nums">
                      {formatNumber(analyzedResult.calories, 0)}{' '}
                      <span className="text-xs font-semibold text-[#B2A898]">
                        kcal
                      </span>
                    </p>
                  </div>

                  {/* Compact Macro Readout Strip */}
                  <div className="grid grid-cols-4 divide-x divide-white/[0.07] border-y border-white/[0.07] py-3 text-center">
                    <div>
                      <p className="text-[11px] text-[#B2A898]">Protein</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#F3EFE6] tabular-nums">
                        {formatNumber(analyzedResult.protein, 1)} g
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#B2A898]">Karb</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#F3EFE6] tabular-nums">
                        {formatNumber(analyzedResult.carbs, 1)} g
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#B2A898]">Yağ</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#F3EFE6] tabular-nums">
                        {formatNumber(analyzedResult.fat, 1)} g
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#B2A898]">Lif</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#8FB39E] tabular-nums">
                        {formatNumber(analyzedResult.fiber, 1)} g
                      </p>
                    </div>
                  </div>

                  {analyzedResult.confidenceNote && (
                    <p className="text-xs leading-relaxed text-[#B2A898]">
                      {analyzedResult.confidenceNote}
                    </p>
                  )}

                  {/* Detected Foods Breakdown */}
                  {analyzedResult.items.length > 0 && (
                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                      {analyzedResult.items.map((item, idx) => (
                        <li
                          key={`${item.name}-${idx}`}
                          className="flex items-start justify-between gap-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#F3EFE6]">
                              {item.name}
                            </p>
                            <p className="mt-0.5 text-[#857C6E] tabular-nums">
                              {item.portion}
                              <span
                                aria-hidden="true"
                                className="mx-1.5 text-white/20"
                              >
                                ·
                              </span>
                              P {formatNumber(item.protein, 0)}g / K{' '}
                              {formatNumber(item.carbs, 0)}g / Y{' '}
                              {formatNumber(item.fat, 0)}g
                            </p>
                          </div>
                          <span className="shrink-0 font-mono font-semibold text-[#C8AE7E] tabular-nums">
                            {formatNumber(item.calories, 0)} kcal
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Save Category Selector */}
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-[#B2A898]">
                      Hangi öğüne kaydedilsin?
                    </p>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kaydedilecek öğün">
                      {MEAL_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSaveCategory(cat)}
                          className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            saveCategory === cat
                              ? 'bg-[#C8AE7E] text-[#12100C]'
                              : 'border border-white/[0.10] bg-[#1C1916] text-[#B2A898] hover:text-[#F3EFE6]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleClearScanner}
                        className="flex min-h-[46px] items-center justify-center rounded-xl border border-white/[0.12] bg-[#1C1916] px-4 text-xs font-semibold text-[#D6CFC2] transition-colors hover:bg-white/[0.08] cursor-pointer"
                      >
                        Vazgeç
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAnalyzed}
                        className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C8AE7E] px-5 text-sm font-bold text-[#12100C] transition-colors hover:bg-[#D8C299] cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>Bugüne Kaydet</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Right: Today's Logged Meals */}
        <aside className="rounded-3xl border border-white/[0.08] bg-[#141210] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#F3EFE6]">
              Bugünkü Öğünler
            </h2>
            <span className="font-mono text-xs font-medium text-[#B2A898] tabular-nums">
              {filteredMeals.length} kayıt
            </span>
          </div>

          {/* Category filter bar */}
          <div className="mt-4 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(['Tümü', ...MEAL_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-[#233B30] text-[#F3EFE6]'
                    : 'bg-white/[0.04] text-[#B2A898] hover:text-[#F3EFE6]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredMeals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-[#857C6E]">
                <Utensils className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#D6CFC2]">
                Henüz öğün kaydı yok
              </p>
              <p className="mt-1 max-w-[230px] text-xs text-[#857C6E]">
                Soldan bir yemek fotoğrafı taratarak veya yazarak bugünkü beslenme takibini başlat.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-white/[0.06]">
              {filteredMeals.map((meal) => {
                const isExpanded = expandedMealId === meal.id;
                const hasItems = meal.items.length > 0;

                return (
                  <li key={meal.id} className="py-3.5">
                    <div className="flex items-start gap-3">
                      {meal.thumbnailDataUrl ? (
                        <img
                          src={meal.thumbnailDataUrl}
                          alt={meal.mealName}
                          className="h-12 w-12 shrink-0 rounded-xl border border-white/[0.09] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-[#1C1916] text-[#C8AE7E]">
                          <Utensils className="h-4 w-4" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-[#F3EFE6]">
                            {meal.mealName}
                          </p>
                          <span className="shrink-0 font-mono text-sm font-bold text-[#C8AE7E] tabular-nums">
                            {formatNumber(meal.calories, 0)} kcal
                          </span>
                        </div>

                        <p className="mt-0.5 text-xs text-[#B2A898] tabular-nums">
                          {meal.category}
                          <span
                            aria-hidden="true"
                            className="mx-1.5 text-white/20"
                          >
                            ·
                          </span>
                          {formatTimeShort(meal.createdAt)}
                          <span
                            aria-hidden="true"
                            className="mx-1.5 text-white/20"
                          >
                            ·
                          </span>
                          P {formatNumber(meal.protein, 0)}g / K{' '}
                          {formatNumber(meal.carbs, 0)}g / Y{' '}
                          {formatNumber(meal.fat, 0)}g
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          {hasItems ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMealId(isExpanded ? null : meal.id)
                              }
                              className="flex items-center gap-1 text-[11px] font-semibold text-[#8FB39E] transition-colors hover:text-[#B4D1BF] cursor-pointer"
                            >
                              <span>
                                {isExpanded
                                  ? 'Detayı gizle'
                                  : `${meal.items.length} yiyecek detayı`}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <span />
                          )}

                          <button
                            type="button"
                            onClick={() => onDeleteMeal(meal.id)}
                            aria-label={`${meal.mealName} öğününü sil`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#857C6E] transition-colors hover:bg-[#E09F7D]/15 hover:text-[#E09F7D] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && hasItems && (
                      <ul className="mt-3 space-y-1.5 border-t border-white/[0.06] pl-15 pt-2.5 text-xs">
                        {meal.items.map((item, idx) => (
                          <li
                            key={`${meal.id}-item-${idx}`}
                            className="flex items-center justify-between gap-2 text-[#B2A898]"
                          >
                            <span className="truncate">
                              <strong className="font-medium text-[#E8E2D5]">
                                {item.name}
                              </strong>{' '}
                              <span className="text-[#857C6E]">
                                ({item.portion})
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[#C8AE7E] tabular-nums">
                              {formatNumber(item.calories, 0)} kcal
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
