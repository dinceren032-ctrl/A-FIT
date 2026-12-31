import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Dumbbell,
  Pencil,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  type Category,
  type UserProfile,
  type WorkoutEntry,
} from '../types';
import {
  calculateVolume,
  compressProfileImage,
  formatNumber,
  formatTimeShort,
  getLocalDateKey,
} from '../utils/storage';

interface HomeViewProps {
  profile: UserProfile;
  entries: WorkoutEntry[];
  todayEntries: WorkoutEntry[];
  onUpdateProfile: (next: UserProfile, toastMessage?: string) => void;
  onStartWorkout: (category?: Category) => void;
  onGoToHistory: () => void;
  onGoToExercises: () => void;
  onGoToNutrition: () => void;
  onOpenGuide: () => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/luxury_gym_hero_1798691199371.jpg';
const PLATES_IMAGE_SRC = '/src/assets/images/luxury_steel_plates_1798691200034.jpg';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Günaydın';
  if (hour >= 12 && hour < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

function getTodayFormatted(): string {
  return new Intl.DateTimeFormat('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
}

export function HomeView({
  profile,
  entries,
  todayEntries,
  onUpdateProfile,
  onStartWorkout,
  onGoToHistory,
  onGoToExercises,
  onGoToNutrition,
  onOpenGuide,
}: HomeViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [platesImgError, setPlatesImgError] = useState(false);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftGoal, setDraftGoal] = useState(profile.goal);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const todayKey = getLocalDateKey();

  // Real computed workout metrics
  const metrics = useMemo(() => {
    const todaySets = todayEntries.reduce((sum, e) => sum + e.sets, 0);
    const todayVolume = todayEntries.reduce((sum, e) => sum + calculateVolume(e), 0);
    const uniqueDaysSet = new Set(entries.map((e) => e.dateKey));

    // Past 7 local calendar days (oldest -> today)
    const last7Days: { key: string; shortLabel: string; hasWorkout: boolean; sets: number; isToday: boolean }[] = [];
    let activeLast7Count = 0;
    const daySetsMap = new Map<string, number>();
    for (const e of entries) {
      daySetsMap.set(e.dateKey, (daySetsMap.get(e.dateKey) ?? 0) + e.sets);
    }

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const key = getLocalDateKey(d);
      const sets = daySetsMap.get(key) ?? 0;
      const hasWorkout = uniqueDaysSet.has(key);
      if (hasWorkout) activeLast7Count += 1;
      const shortLabel = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' })
        .format(d)
        .replace('.', '');
      last7Days.push({
        key,
        shortLabel,
        hasWorkout,
        sets,
        isToday: key === todayKey,
      });
    }

    const maxWeekSets = Math.max(1, ...last7Days.map((d) => d.sets));

    return {
      todaySets,
      todayVolume,
      totalDays: uniqueDaysSet.size,
      activeLast7Count,
      last7Days,
      maxWeekSets,
    };
  }, [entries, todayEntries, todayKey]);

  const latestEntry = entries[0] ?? null;
  const recentEntries = entries.slice(0, 4);

  const greeting = getGreeting();
  const displayName = profile.name.trim() || 'Sporcu';
  const todayFormatted = getTodayFormatted();

  const handleOpenFilePicker = () => {
    setUploadError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so choosing the same image twice still fires onChange
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const compressed = await compressProfileImage(file, 360);
      onUpdateProfile(
        { ...profile, photoDataUrl: compressed },
        'Profil fotoğrafı güncellendi'
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Fotoğraf yüklenemedi.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    setUploadError(null);
    onUpdateProfile(
      { ...profile, photoDataUrl: null },
      'Profil fotoğrafı kaldırıldı'
    );
  };

  const handleStartEditProfile = () => {
    setDraftName(profile.name);
    setDraftGoal(profile.goal);
    setUploadError(null);
    setIsEditingProfile(true);
  };

  const handleSaveProfile = () => {
    onUpdateProfile(
      {
        ...profile,
        name: draftName.trim().slice(0, 48),
        goal: draftGoal.trim().slice(0, 80),
      },
      'Profil bilgileri kaydedildi'
    );
    setIsEditingProfile(false);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hidden file input for profile photo upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Profil fotoğrafı seç"
      />

      {/* Luxury Architectural Hero & Profile Sanctuary */}
      <section
        aria-label="Atlet Profili ve Anasayfa"
        className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#141210]"
      >
        {!heroImgError && (
          <img
            src={HERO_IMAGE_SRC}
            alt="A+1 özel antrenman stüdyosu"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
        )}
        {/* Multi-layered measured scrims for luxury contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0A09]/96 via-[#0B0A09]/86 to-[#0B0A09]/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0A09]/95 via-transparent to-[#0B0A09]/45"
        />
        {/* Whisper-thin inner top light catch */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E6D5B8]/30 to-transparent"
        />

        <div className="relative z-10 p-6 sm:p-9 lg:p-11">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            {/* Left: Profile Avatar + Greeting + Identity */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
              {/* Interactive Profile Photo Slot */}
              <div className="relative shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleOpenFilePicker}
                  disabled={isUploading}
                  aria-label={
                    profile.photoDataUrl
                      ? 'Profil fotoğrafını değiştir'
                      : 'Profil fotoğrafı ekle'
                  }
                  className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#E6D5B8]/35 bg-[#1C1916]/90 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.85)] transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-[#C8AE7E] cursor-pointer sm:h-28 sm:w-28"
                >
                  {profile.photoDataUrl ? (
                    <img
                      src={profile.photoDataUrl}
                      alt={displayName}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#E6D5B8]/80">
                      <User className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={1.6} />
                      <span className="mt-1 text-[10px] font-medium tracking-wide text-[#D6CFC2]">
                        Fotoğraf
                      </span>
                    </div>
                  )}

                  {/* Subtle hover/focus camera veil */}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[#F3EFE6] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <Camera className="h-5 w-5" />
                  </span>
                </button>

                {/* Crisp floating camera affordance badge */}
                <button
                  type="button"
                  onClick={handleOpenFilePicker}
                  disabled={isUploading}
                  title={
                    profile.photoDataUrl
                      ? 'Fotoğrafı değiştir'
                      : 'Fotoğraf ekle'
                  }
                  aria-label={
                    profile.photoDataUrl
                      ? 'Profil fotoğrafını değiştir'
                      : 'Profil fotoğrafı ekle'
                  }
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border border-[#0B0A09] bg-[#E6D5B8] text-[#0B0A09] shadow-md transition-colors hover:bg-[#F3E6CE] cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>

              {/* Greeting & Unboxed Editorial Metadata */}
              <div className="min-w-0 max-w-xl">
                <p className="text-xs font-medium tracking-wide text-[#E6D5B8]">
                  {greeting}
                  <span aria-hidden="true" className="mx-2 text-white/25">
                    ·
                  </span>
                  <span className="text-[#D6CFC2]">{todayFormatted}</span>
                </p>

                <h1 className="mt-2 font-display text-4xl font-bold leading-[0.98] tracking-wide text-[#F3EFE6] sm:text-5xl lg:text-[54px] [text-wrap:balance]">
                  {displayName}
                </h1>

                <p className="mt-2.5 text-sm leading-relaxed text-[#C7BFAF] sm:text-[15px]">
                  {profile.goal.trim()
                    ? profile.goal
                    : 'Kişisel antrenman alanın hazır. Hedefini ve profil fotoğrafını dilediğin an düzenleyebilirsin.'}
                </p>

                {uploadError && (
                  <p role="alert" className="mt-2 text-xs font-medium text-[#F87171]">
                    {uploadError}
                  </p>
                )}
              </div>
            </div>

            {/* Right: Single Primary Action + Quiet Secondary */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onStartWorkout()}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#C8AE7E] px-6 text-sm font-bold text-[#0B0A09] transition-colors hover:bg-[#D8C299] active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Dumbbell className="h-4 w-4" />
                <span>Antrenmana Başla</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  isEditingProfile
                    ? setIsEditingProfile(false)
                    : handleStartEditProfile()
                }
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#7FA38F]/30 bg-[#1B2C24]/75 px-4 text-sm font-semibold text-[#F3EFE6] backdrop-blur-sm transition-colors hover:bg-[#233B30] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-[#E6D5B8]" />
                <span>Profili Düzenle</span>
              </button>
            </div>
          </div>

          {/* Expandable Inline Profile Editor */}
          {isEditingProfile && (
            <div className="mt-7 border-t border-white/[0.10] pt-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
                <label className="block md:col-span-4">
                  <span className="text-xs font-medium text-[#D6CFC2]">
                    Adın
                  </span>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Örn. Eren"
                    maxLength={48}
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.14] bg-[#0F0D0B]/90 px-3.5 text-sm text-[#F3EFE6] placeholder:text-[#857C6E] focus:border-[#E6D5B8] focus:outline-none"
                  />
                </label>

                <label className="block md:col-span-5">
                  <span className="text-xs font-medium text-[#D6CFC2]">
                    Hedefin veya Kısa Not
                  </span>
                  <input
                    type="text"
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(e.target.value)}
                    placeholder="Örn. Güç artışı · Haftada 4 gün"
                    maxLength={80}
                    className="mt-1.5 h-11 w-full rounded-xl border border-white/[0.14] bg-[#0F0D0B]/90 px-3.5 text-sm text-[#F3EFE6] placeholder:text-[#857C6E] focus:border-[#E6D5B8] focus:outline-none"
                  />
                </label>

                <div className="flex items-center gap-2 md:col-span-3 md:justify-end">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3.5 text-xs font-semibold text-[#D6CFC2] transition-colors hover:bg-white/[0.12] whitespace-nowrap cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Vazgeç</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E6D5B8] px-4 text-xs font-bold text-[#0B0A09] transition-colors hover:bg-[#F3E6CE] whitespace-nowrap cursor-pointer md:flex-none"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Kaydet</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <button
                  type="button"
                  onClick={handleOpenFilePicker}
                  disabled={isUploading}
                  className="flex min-h-[36px] items-center gap-1.5 font-semibold text-[#E6D5B8] transition-colors hover:text-[#F3E6CE] cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {profile.photoDataUrl
                      ? 'Yeni fotoğraf yükle'
                      : 'Cihazdan fotoğraf seç'}
                  </span>
                </button>

                {profile.photoDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="flex min-h-[36px] items-center gap-1.5 font-medium text-[#F87171]/90 transition-colors hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Fotoğrafı kaldır</span>
                  </button>
                )}

                <span className="text-[#857C6E]">
                  Fotoğraf ve bilgiler yalnızca bu cihazda saklanır.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Hairline 4-Metric Strip (integrated bottom band, zero nested cards) */}
        <div className="relative z-10 grid grid-cols-2 border-t border-white/[0.08] bg-[#0B0A09]/80 backdrop-blur-md sm:grid-cols-4 sm:divide-x sm:divide-white/[0.07]">
          <div className="px-5 py-4 sm:px-6 sm:py-5">
            <p className="text-[11px] font-medium text-[#B2A898]">Bugünkü Set</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#F3EFE6] tabular-nums">
              {metrics.todaySets}
            </p>
          </div>
          <div className="border-l border-white/[0.07] px-5 py-4 sm:border-l-0 sm:px-6 sm:py-5">
            <p className="text-[11px] font-medium text-[#B2A898]">Bugünkü Hacim</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#C8AE7E] tabular-nums">
              {metrics.todayVolume >= 1000
                ? `${formatNumber(metrics.todayVolume / 1000, 1)} t`
                : `${formatNumber(metrics.todayVolume, 0)} kg`}
            </p>
          </div>
          <div className="border-t border-white/[0.07] px-5 py-4 sm:border-t-0 sm:px-6 sm:py-5">
            <p className="text-[11px] font-medium text-[#B2A898]">Toplam Gün</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#F3EFE6] tabular-nums">
              {metrics.totalDays}
            </p>
          </div>
          <div className="border-l border-t border-white/[0.07] px-5 py-4 sm:border-l-0 sm:border-t-0 sm:px-6 sm:py-5">
            <p className="text-[11px] font-medium text-[#B2A898]">Son 7 Gün</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#8FB39E] tabular-nums">
              {metrics.activeLast7Count} / 7
            </p>
          </div>
        </div>
      </section>

      {/* Editorial 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Featured Studio Launch Card */}
        <section className="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141210] p-6 sm:p-8 lg:col-span-7">
          {!platesImgError && (
            <img
              src={PLATES_IMAGE_SRC}
              alt="Mat siyah olimpik ağırlık plakaları"
              referrerPolicy="no-referrer"
              onError={() => setPlatesImgError(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0A09]/96 via-[#0B0A09]/78 to-[#0B0A09]/52"
          />

          <div className="relative z-10">
            <p className="text-xs font-medium text-[#E6D5B8]">
              {latestEntry ? 'Son Seans' : 'Hızlı Başlangıç'}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold leading-tight tracking-wide text-[#F3EFE6] sm:text-4xl [text-wrap:balance]">
              {latestEntry ? latestEntry.exerciseName : 'Bugünün Bölgesini Seç'}
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#C7BFAF] tabular-nums">
              {latestEntry ? (
                <>
                  {latestEntry.category}
                  <span aria-hidden="true" className="mx-1.5 text-white/25">
                    ·
                  </span>
                  {latestEntry.sets}×{latestEntry.reps}
                  <span aria-hidden="true" className="mx-1.5 text-white/25">
                    ·
                  </span>
                  <span className="font-semibold text-[#F3EFE6]">
                    {formatNumber(latestEntry.weightKg)} kg
                  </span>
                </>
              ) : (
                'Bir kas grubu seçerek doğrudan antrenman kaydına geçebilir veya hareket listeni düzenleyebilirsin.'
              )}
            </p>
          </div>

          <div className="relative z-10 mt-8">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onStartWorkout(category)}
                  className="min-h-[42px] rounded-xl border border-white/[0.14] bg-[#0F0D0B]/75 px-4 text-xs font-semibold text-[#F3EFE6] backdrop-blur-sm transition-colors hover:border-[#C8AE7E]/55 hover:bg-[#C8AE7E] hover:text-[#0B0A09] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.08] pt-4 text-xs font-semibold">
              <button
                type="button"
                onClick={onGoToNutrition}
                className="flex items-center gap-1.5 text-[#8FB39E] transition-colors hover:text-[#B4D1BF] cursor-pointer"
              >
                <span>Yemek Tara (kcal)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <button
                type="button"
                onClick={onGoToExercises}
                className="flex items-center gap-1.5 text-[#D6CFC2] transition-colors hover:text-[#F3EFE6] cursor-pointer"
              >
                <span>Hareket Listesi</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <button
                type="button"
                onClick={() => onStartWorkout(latestEntry?.category)}
                className="flex items-center gap-1.5 text-[#C8AE7E] transition-colors hover:text-[#D8C299] cursor-pointer"
              >
                <span>
                  {latestEntry
                    ? `${latestEntry.category} ile devam et`
                    : 'Antrenman ekranına git'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Right: 7-Day Rhythm & Recent Activity */}
        <aside className="flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#141210] p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold tracking-wide text-[#F3EFE6]">
                Haftalık Ritim
              </h2>
              <span className="font-mono text-xs font-medium text-[#B2A898] tabular-nums">
                {metrics.activeLast7Count} gün aktif
              </span>
            </div>

            {/* Minimal 7-day architectural bar strip */}
            <div
              className="mt-5 grid grid-cols-7 gap-2 border-b border-white/[0.07] pb-6"
              aria-label="Son 7 gün antrenman yoğunluğu"
            >
              {metrics.last7Days.map((day) => {
                const heightPct = day.hasWorkout
                  ? Math.max(24, Math.round((day.sets / metrics.maxWeekSets) * 100))
                  : 8;
                return (
                  <div
                    key={day.key}
                    className="flex flex-col items-center gap-2"
                    title={`${day.shortLabel}: ${day.sets} set`}
                  >
                    <div className="flex h-16 w-full items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[26px] rounded-md transition-all duration-200 ${
                          day.hasWorkout
                            ? day.isToday
                              ? 'bg-[#C8AE7E]'
                              : 'bg-[#3B604E]'
                            : 'bg-white/[0.08]'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-medium capitalize ${
                        day.isToday ? 'text-[#F3EFE6]' : 'text-[#857C6E]'
                      }`}
                    >
                      {day.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Recent activity list */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#B2A898]">
                  Son Kayıtlar
                </h3>
                {entries.length > 0 && (
                  <button
                    type="button"
                    onClick={onGoToHistory}
                    className="flex items-center gap-1 text-xs font-semibold text-[#E6D5B8] transition-colors hover:text-[#F3E6CE] cursor-pointer"
                  >
                    <span>Tümü</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {recentEntries.length === 0 ? (
                <p className="py-6 text-sm text-[#857C6E]">
                  Henüz antrenman kaydın yok. İlk setini kaydettiğinde burada listelenecek.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-white/[0.06]">
                  {recentEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F3EFE6]">
                          {entry.exerciseName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#B2A898] tabular-nums">
                          {entry.category}
                          <span aria-hidden="true" className="mx-1.5 text-white/20">
                            ·
                          </span>
                          {entry.sets}×{entry.reps}
                          <span aria-hidden="true" className="mx-1.5 text-white/20">
                            ·
                          </span>
                          <span className="font-semibold text-[#C8AE7E]">
                            {formatNumber(entry.weightKg)} kg
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-[#857C6E] tabular-nums">
                        {formatTimeShort(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Refined Usage Guide / Onboarding Overview Band */}
      <section
        aria-label="Uygulama Kullanım Rehberi"
        className="rounded-3xl border border-white/[0.08] bg-[#141210] p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 border-b border-white/[0.07] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#C8AE7E]">
              Başlangıç Rehberi
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-[#F3EFE6] sm:text-3xl">
              A+1 Nasıl Kullanılır?
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#7FA38F]/30 bg-[#1B2C24]/75 px-4 text-xs font-semibold text-[#F3EFE6] transition-colors hover:bg-[#233B30] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#C8AE7E]" />
            <span>Detaylı Rehberi Aç</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="font-mono text-xs font-bold text-[#C8AE7E]">01</span>
            <h3 className="mt-1.5 text-sm font-semibold text-[#F3EFE6]">
              Profilini Oluştur
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#B2A898]">
              Fotoğraf alanına dokunarak görsel yükle, adını ve haftalık hedefini belirle.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-bold text-[#C8AE7E]">02</span>
            <h3 className="mt-1.5 text-sm font-semibold text-[#F3EFE6]">
              Setlerini Kaydet
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#B2A898]">
              Antrenman sekmesinde hareket seçip set, tekrar ve ağırlığını tek dokunuşla ekle.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-bold text-[#C8AE7E]">03</span>
            <h3 className="mt-1.5 text-sm font-semibold text-[#F3EFE6]">
              Dinlenme Sayacı
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#B2A898]">
              Her kayıtta otomatik başlayan sesli sayaçla set aralarını düzenli tut.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-bold text-[#C8AE7E]">04</span>
            <h3 className="mt-1.5 text-sm font-semibold text-[#F3EFE6]">
              İlerlemeni Yedekle
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#B2A898]">
              Geçmişim sekmesinden tüm kayıtlarını filtrele veya CSV dosyası olarak indir.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
