import React from 'react';
import { SIGN } from '@/constants/theme';
import { SquareSign, TriangleSign, NoEntrySign } from '@/components/Sign';

// Ogni macro-area ha il suo segnale e il colore della barra di avanzamento.
export const MACRO_SIGN: Record<string, { kind: 'square' | 'round' | 'triangle' | 'noentry'; glyph?: any; color: string }> = {
  'la-strada': { kind: 'square', glyph: 'road', color: SIGN.blue },
  'segnali-stradali': { kind: 'triangle', color: SIGN.red },
  'segnaletica-avanzata': { kind: 'noentry', color: SIGN.red },
  'manovre': { kind: 'round', glyph: 'arrow', color: SIGN.blue },
  'il-veicolo': { kind: 'square', glyph: 'car', color: SIGN.blue },
  'documenti-responsabilita': { kind: 'square', glyph: 'doc', color: SIGN.green },
  'salute-ambiente': { kind: 'square', glyph: 'heart', color: SIGN.green },
};

export function MacroSign({ id, size = 38 }: { id: string; size?: number }) {
  const s = MACRO_SIGN[id] ?? { kind: 'square', glyph: 'road', color: SIGN.blue };
  if (s.kind === 'triangle') return <TriangleSign size={size} />;
  if (s.kind === 'noentry') return <NoEntrySign size={size} />;
  return <SquareSign size={size} color={s.color} glyph={s.glyph} round={s.kind === 'round'} />;
}

export function macroBarColor(id: string): string {
  return MACRO_SIGN[id]?.color ?? SIGN.blue;
}
