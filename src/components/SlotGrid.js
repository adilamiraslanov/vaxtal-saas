'use client';

import React from 'react';

// Boş saatlar seçilə bilir, dolu və keçmiş saatlar boz və üstüxətli görünür.
export default function SlotGrid({ slots, value, onChange, accentBg, emptyText }) {
  if (!slots.some((s) => s.state === 'free')) {
    return <div className="text-xs text-slate-400 text-center py-2">{emptyText}</div>;
  }
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {slots.map(({ time, state }) => {
        const disabled = state !== 'free';
        const sel = value === time && !disabled;
        return (
          <button
            key={time}
            type="button"
            disabled={disabled}
            onClick={() => onChange(time)}
            className={`py-2 rounded-xl text-xs font-semibold border ${
              disabled
                ? 'bg-slate-100 text-slate-300 border-slate-100 line-through cursor-not-allowed'
                : sel
                  ? `${accentBg} text-white border-transparent`
                  : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {time}
          </button>
        );
      })}
    </div>
  );
}
