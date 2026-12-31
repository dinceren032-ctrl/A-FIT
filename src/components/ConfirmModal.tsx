import { useEffect } from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/[0.10] bg-[#121215] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-modal-title"
          className="font-display text-2xl font-bold tracking-wide text-[#F4F4F5]"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
          {description}
        </p>
        <div className="mt-6 flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-white/[0.06] text-sm font-semibold text-[#D4D4D8] hover:bg-white/[0.10] cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#F87171] text-sm font-bold text-[#0A0A0B] hover:bg-[#FCA5A5] cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
