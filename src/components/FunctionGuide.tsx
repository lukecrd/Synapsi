import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  FUNCTION_EXPLANATIONS,
  HELP_CATEGORIES,
  HelpCategory,
} from '../simulation/explanations';

interface FunctionGuideProps {
  open: boolean;
  onClose: () => void;
  initialFocusId?: string | null;
}

export function FunctionGuide({ open, onClose, initialFocusId }: FunctionGuideProps) {
  const [category, setCategory] = useState<'tutte' | HelpCategory>('tutte');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && initialFocusId) {
      const match = FUNCTION_EXPLANATIONS.find((item) => item.id === initialFocusId);
      if (match) {
        setCategory(match.category);
      }
    }
  }, [open, initialFocusId]);

  if (!open) return null;

  const visibleItems =
    category === 'tutte'
      ? FUNCTION_EXPLANATIONS
      : FUNCTION_EXPLANATIONS.filter((item) => item.category === category);

  const grouped = HELP_CATEGORIES.filter((c) => c.id !== 'tutte').map((c) => ({
    id: c.id as HelpCategory,
    label: c.label,
    items: visibleItems.filter((item) => item.category === c.id),
  })).filter((group) => group.items.length > 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#04060a]/72"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guida-funzioni-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[82vh] flex flex-col rounded-xl bg-[#0b0f17] border border-slate-700/65 text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 border-b border-slate-800/90">
          <div className="min-w-0">
            <h2
              id="guida-funzioni-title"
              className="font-display text-lg font-semibold text-white tracking-tight"
            >
              Guida semplice
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tutto quello che vedi sullo schermo spiegato in parole semplici, senza bisogno di conoscenze scientifiche.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Chiudi guida"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto px-5 py-2.5 border-b border-slate-800/80 bg-[#080c13]">
          {HELP_CATEGORIES.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <span className="ml-auto pl-3 text-[11px] font-mono-tech text-slate-500 whitespace-nowrap shrink-0">
            {visibleItems.length} voci
          </span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {grouped.map((group) => (
            <section key={group.id} className="space-y-2.5">
              <h3 className="font-display text-xs font-semibold tracking-wide text-amber-300/95 pb-1.5 border-b border-slate-800/80">
                {group.label}
              </h3>
              <div className="divide-y divide-slate-800/55">
                {group.items.map((item) => {
                  const isHighlighted = initialFocusId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`py-2.5 first:pt-1 transition-colors ${
                        isHighlighted ? 'text-white' : ''
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <span
                          className={`text-[13px] font-medium ${
                            isHighlighted ? 'text-amber-200' : 'text-slate-100'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300/95 mt-0.5 leading-relaxed max-w-[70ch]">
                        {item.detail}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-2.5 border-t border-slate-800/90 bg-[#080c13] text-[11px] text-slate-400">
          <span>
            Suggerimento: passa il mouse su qualsiasi comando nel menu a sinistra per leggere subito una spiegazione breve.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}
