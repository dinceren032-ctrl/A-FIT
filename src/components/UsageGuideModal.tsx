import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  History,
  Home,
  ListChecks,
  Utensils,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../types';

interface UsageGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

interface GuideStep {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  tab: ActiveTab;
  actionLabel: string;
  icon: typeof Home;
  tips: { heading: string; detail: string }[];
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'home',
    number: '01',
    title: 'Profil & Anasayfa',
    subtitle: 'Kişisel alanını oluştur ve antrenman ritmini takip et.',
    tab: 'home',
    actionLabel: 'Anasayfaya Git',
    icon: Home,
    tips: [
      {
        heading: 'Profil fotoğrafı ekle',
        detail:
          'Anasayfadaki yuvarlak fotoğraf alanına veya kamera simgesine dokunarak cihazından fotoğraf seçebilirsin. Görsel otomatik kırpılır ve yalnızca cihazında saklanır.',
      },
      {
        heading: 'Adını ve hedefini düzenle',
        detail:
          'Profili Düzenle düğmesiyle ismini, haftalık hedefini veya kısa antrenman notunu istediğin an güncelleyebilirsin.',
      },
      {
        heading: 'Hızlı başlangıç',
        detail:
          'Alt bölümdeki kas grubu düğmelerine (Göğüs, Sırt, Bacak, Omuz, Kol) dokunarak doğrudan o bölge seçili halde antrenman kaydına geçebilirsin.',
      },
    ],
  },
  {
    id: 'workout',
    number: '02',
    title: 'Antrenman Kaydı & Sayaç',
    subtitle: 'Set, tekrar ve ağırlıklarını saniyeler içinde kaydet.',
    tab: 'workout',
    actionLabel: 'Antrenmana Git',
    icon: Dumbbell,
    tips: [
      {
        heading: 'Hareket seç ve değerleri gir',
        detail:
          'Önce kas grubunu, ardından hareketi seç. Artı/eksi düğmeleriyle set, tekrar ve kilogram bilgisini hızlıca ayarla ve kaydet.',
      },
      {
        heading: 'Otomatik dinlenme sayacı',
        detail:
          'Set kaydettiğinde sayaç otomatik başlar. 30, 60, 90 veya 120 sn seçebilir, süreye +15 sn ekleyebilir ve bitiş sesli uyarısını açıp kapatabilirsin.',
      },
      {
        heading: 'Anlık düzenleme ve silme',
        detail:
          'Bugünkü Antrenman listesinden girdiğin herhangi bir kaydı kalem simgesiyle hemen düzeltebilir veya çöp kutusuyla silebilirsin.',
      },
    ],
  },
  {
    id: 'nutrition',
    number: '03',
    title: 'Beslenme & Yemek Tarama',
    subtitle: 'Fotoğraf çek veya yemeği yaz; kcal ve makro değerlerini anında hesapla.',
    tab: 'nutrition',
    actionLabel: 'Beslenmeye Git',
    icon: Utensils,
    tips: [
      {
        heading: 'Kamera veya galeriyle tara',
        detail:
          'Beslenme sekmesinde Kamera ile Tara veya Galeriden Seç düğmesiyle yemeğini yükleyip Analiz Et diyerek tahmini kalori, protein, karbonhidrat, yağ ve lif değerlerini görebilirsin.',
      },
      {
        heading: 'Yazarak hesapla veya manuel ekle',
        detail:
          'Fotoğraf yoksa yediğin öğünü kısaca yazıp hesaplatabilir, internet bağlantın olmadığında Manuel Ekle seçeneğiyle değerleri kendin girebilirsin.',
      },
      {
        heading: 'Öğün kategorilerine ayır',
        detail:
          'Her öğünü Kahvaltı, Öğle, Akşam veya Ara Öğün altına kaydedip günlük kalori ve makro hedef halkasındaki kalan miktarı takip edebilirsin.',
      },
    ],
  },
  {
    id: 'exercises',
    number: '04',
    title: 'Hareket Listesi',
    subtitle: 'Hazır hareketleri incele veya kendi özel hareketini ekle.',
    tab: 'exercises',
    actionLabel: 'Hareketlere Git',
    icon: ListChecks,
    tips: [
      {
        heading: 'Özel hareket ekle',
        detail:
          'Listede olmayan bir makine veya serbest ağırlık hareketi için Yeni Hareket Ekle düğmesini kullanıp adını ve kas grubunu kaydet.',
      },
      {
        heading: 'Tek dokunuşla seç',
        detail:
          'Herhangi bir hareketin üzerine dokunduğunda o hareket otomatik seçilir ve doğrudan Antrenman sekmesi açılır.',
      },
      {
        heading: 'Güvenli silme',
        detail:
          'Yalnızca kendi eklediğin özel hareketleri silebilirsin; daha önce kaydedilmiş geçmiş antrenman verilerin asla kaybolmaz.',
      },
    ],
  },
  {
    id: 'history',
    number: '05',
    title: 'Geçmiş, Yedek & Çevrimdışı',
    subtitle: 'Tüm kayıtlarını tarih bazlı incele ve dışa aktar.',
    tab: 'history',
    actionLabel: 'Geçmişe Git',
    icon: History,
    tips: [
      {
        heading: 'Arama ve filtreleme',
        detail:
          'Geçmişim ekranında kas grubuna göre filtreleme yapabilir, arama kutusuyla belirli bir hareketin tüm eski kayıtlarına ulaşabilirsin.',
      },
      {
        heading: 'CSV olarak indir',
        detail:
          'CSV İndir düğmesiyle antrenman geçmişini Excel uyumlu tablo dosyası olarak telefonuna veya bilgisayarına yedekleyebilirsin.',
      },
      {
        heading: 'İnternetsiz çalışır',
        detail:
          'A+1 bir PWA uygulamasıdır. Ana ekrana yükledikten sonra internet olmasa bile salon içinde kesintisiz kullanabilirsin; tüm verilerin cihazında güvende kalır.',
      },
    ],
  },
];

export function UsageGuideModal({
  isOpen,
  onClose,
  onNavigateTab,
}: UsageGuideModalProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStepIndex((prev) => Math.min(GUIDE_STEPS.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const current = GUIDE_STEPS[stepIndex];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === GUIDE_STEPS.length - 1;

  const handleGoToSection = () => {
    onNavigateTab(current.tab);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="usage-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90svh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/[0.11] bg-[#141210] text-[#F3EFE6] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Whisper-thin champagne top highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8AE7E]/45 to-transparent"
        />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-medium text-[#C8AE7E]">
              A+1 Kullanım Rehberi
              <span aria-hidden="true" className="mx-2 text-white/25">
                ·
              </span>
              <span className="font-mono text-[#B2A898] tabular-nums">
                {current.number} / 05
              </span>
            </p>
            <h2
              id="usage-guide-title"
              className="mt-1 font-display text-3xl font-bold tracking-wide text-[#F3EFE6]"
            >
              {current.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Rehberi kapat"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#1C1916] text-[#B2A898] transition-colors hover:text-[#F3EFE6] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step selector tabs */}
        <div
          className="grid grid-cols-5 border-b border-white/[0.07] bg-[#0F0D0B]/70"
          role="tablist"
          aria-label="Rehber bölümleri"
        >
          {GUIDE_STEPS.map((step, idx) => {
            const active = idx === stepIndex;
            const TabIcon = step.icon;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStepIndex(idx)}
                className={`relative flex min-h-[48px] items-center justify-center gap-1.5 px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[#F3EFE6]'
                    : 'text-[#857C6E] hover:text-[#D6CFC2]'
                }`}
              >
                <TabIcon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-[#C8AE7E]' : ''
                  }`}
                />
                <span className="hidden sm:inline">{step.title.split(' ')[0]}</span>
                <span className="font-mono sm:hidden">{step.number}</span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#C8AE7E]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-6 py-6 sm:px-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#7FA38F]/25 bg-[#1B2C24] text-[#C8AE7E]">
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-sm leading-relaxed text-[#D6CFC2] sm:text-[15px]">
              {current.subtitle}
            </p>
          </div>

          <ol className="mt-6 divide-y divide-white/[0.07] border-t border-white/[0.07]">
            {current.tips.map((tip, idx) => (
              <li key={tip.heading} className="flex gap-4 py-4">
                <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-[#C8AE7E] tabular-nums">
                  0{idx + 1}.
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#F3EFE6]">
                    {tip.heading}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#B2A898] sm:text-[13px]">
                    {tip.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Footer navigation */}
        <div className="flex flex-col-reverse gap-3 border-t border-white/[0.08] bg-[#0F0D0B]/75 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <button
            type="button"
            onClick={handleGoToSection}
            className="flex min-h-[42px] items-center justify-center gap-1.5 text-xs font-semibold text-[#8FB39E] transition-colors hover:text-[#B4D1BF] whitespace-nowrap cursor-pointer sm:justify-start"
          >
            <span>{current.actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              disabled={isFirst}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/[0.12] bg-[#1C1916] px-4 text-xs font-semibold text-[#F3EFE6] transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Geri</span>
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#C8AE7E] px-5 text-xs font-bold text-[#12100C] transition-colors hover:bg-[#D8C299] whitespace-nowrap cursor-pointer"
              >
                <span>Anladım</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((prev) => Math.min(GUIDE_STEPS.length - 1, prev + 1))
                }
                className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-[#C8AE7E] px-5 text-xs font-bold text-[#12100C] transition-colors hover:bg-[#D8C299] whitespace-nowrap cursor-pointer"
              >
                <span>Sonraki</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
