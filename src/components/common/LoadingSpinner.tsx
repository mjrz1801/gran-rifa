import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Cargando...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-600">
      <Loader2 className="w-8 h-8 animate-spin text-[#0E2448]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function PublicBoardSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 animate-pulse">
      <div className="h-64 rounded-3xl bg-slate-200" />
      <div className="h-24 rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
        {Array.from({ length: 50 }).map((_, idx) => (
          <div key={idx} className="h-12 rounded-lg bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
