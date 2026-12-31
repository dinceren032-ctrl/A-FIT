import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[76px] left-4 z-40 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-[#1C160C] px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg md:bottom-6"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      <span>Çevrimdışı mod — Veriler cihazında kayıtlı</span>
    </div>
  );
}
