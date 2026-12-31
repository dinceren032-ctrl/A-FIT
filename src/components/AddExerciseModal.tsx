import { useEffect, useState } from 'react';
import { X, Plus } from 'lucide-react';
import { CATEGORIES, type Category, type Exercise } from '../types';

interface AddExerciseModalProps {
  isOpen: boolean;
  defaultCategory: Category;
  existingExercises: Exercise[];
  onClose: () => void;
  onAdd: (name: string, category: Category) => void;
}

export function AddExerciseModal({
  isOpen,
  defaultCategory,
  existingExercises,
  onClose,
  onAdd,
}: AddExerciseModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setCategory(defaultCategory);
      setError('');
    }
  }, [isOpen, defaultCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Lütfen en az 2 karakterlik bir hareket adı yazın.');
      return;
    }
    const duplicate = existingExercises.some(
      (ex) =>
        ex.category === category &&
        ex.name.toLocaleLowerCase('tr-TR') === trimmed.toLocaleLowerCase('tr-TR')
    );
    if (duplicate) {
      setError(`${category} kategorisinde bu hareket zaten mevcut.`);
      return;
    }
    onAdd(trimmed, category);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-exercise-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-white/[0.10] bg-[#121215] p-6 pb-8 sm:rounded-2xl sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="add-exercise-title"
            className="font-display text-2xl font-bold tracking-wide text-[#F4F4F5]"
          >
            Yeni Hareket Ekle
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#A1A1AA] hover:bg-white/[0.06] hover:text-[#F4F4F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="mb-2 block text-xs font-medium text-[#A1A1AA]">
              Kategori
            </span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {CATEGORIES.map((cat) => {
                const active = cat === category;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setError('');
                    }}
                    className={`min-h-[42px] rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#B4F430] text-[#0A0A0B]'
                        : 'bg-[#1A1A1F] text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-exercise-name"
              className="mb-2 block text-xs font-medium text-[#A1A1AA]"
            >
              Hareket Adı
            </label>
            <input
              id="custom-exercise-name"
              type="text"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Örn: Bulgarian Split Squat"
              className="h-12 w-full rounded-xl border border-white/[0.12] bg-[#1A1A1F] px-4 text-sm font-medium text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#B4F430] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#F87171]">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[46px] flex-1 items-center justify-center rounded-xl bg-white/[0.06] text-sm font-semibold text-[#D4D4D8] hover:bg-white/[0.10] cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#B4F430] text-sm font-bold text-[#0A0A0B] hover:bg-[#C8FA55] cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Hareketi Ekle</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
