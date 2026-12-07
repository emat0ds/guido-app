// Badge disegnati come segnali stradali (al posto delle emoji).
import React from 'react';
import Svg, { Path, Circle, Rect, Text as SvgText, G } from 'react-native-svg';
import { SIGN } from '@/constants/theme';

const GREY = { fill: '#E3E7EE', stroke: '#B8C0CC', ink: '#8A93A3' };

export function BadgeSign({ id, size = 52, locked = false }: { id: string; size?: number; locked?: boolean }) {
  const c = (color: string) => (locked ? GREY.fill : color);
  const ink = locked ? GREY.ink : SIGN.ink;
  const white = locked ? '#FFFFFF' : '#FFFFFF';
  const red = locked ? GREY.stroke : SIGN.red;
  const glyph = locked ? GREY.ink : '#FFFFFF';
  const font = 'TitilliumWeb_700Bold';

  // Cerchio pieno con bordo bianco (obbligo / indicazione)
  const Round = ({ color, children }: { color: string; children: React.ReactNode }) => (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx="20" cy="20" r="19" fill={c(color)} />
      <Circle cx="20" cy="20" r="16.5" fill="none" stroke={white} strokeWidth={1.6} />
      {children}
    </Svg>
  );
  const Num = ({ n, color }: { n: string; color: string }) => (
    <SvgText x="20" y={n.length > 1 ? 26.5 : 27} textAnchor="middle" fontFamily={font} fontWeight="700" fontSize={n.length > 1 ? 17 : 19} fill={color}>{n}</SvgText>
  );

  switch (id) {
    case 'prima-curva':
      return (
        <Round color={SIGN.green}>
          <Path d="M14 30c0-9 9-9 9-17M23 13l-4 1.5M23 13l1.5 4" fill="none" stroke={glyph} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </Round>
      );
    case 'in-forma':
      return <Round color={SIGN.blue}><Num n="5" color={glyph} /></Round>;
    case 'ottimo':
      return <Round color={SIGN.blue}><Num n="10" color={glyph} /></Round>;
    case 'inarrestabile':
      return <Round color={SIGN.blue}><Num n="20" color={glyph} /></Round>;
    case 'pronto-partire':
      return (
        <Round color={SIGN.blue}>
          <G fill="none" stroke={glyph} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx="14.5" cy="24" r="5" />
            <Path d="m18 20.5 9-9M24 14.5l2.5 2.5M21.5 17l2 2" />
          </G>
        </Round>
      );
    case 'pronto-esame':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Circle cx="20" cy="20" r="17" fill="#FFFFFF" stroke={red} strokeWidth={5} />
          <Num n="40" color={ink} />
        </Svg>
      );
    case 'semaforo-verde':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Path d="M20 3.5 37 34H3z" fill="#FFFFFF" stroke={red} strokeWidth={4} strokeLinejoin="round" />
          <Rect x="16" y="14" width="8" height="16" rx="3" fill={ink} />
          <Circle cx="20" cy="18" r="1.8" fill={locked ? GREY.stroke : SIGN.red} />
          <Circle cx="20" cy="22" r="1.8" fill={locked ? GREY.stroke : SIGN.yellow} />
          <Circle cx="20" cy="26" r="1.8" fill={locked ? GREY.stroke : '#00A35A'} />
        </Svg>
      );
    case 'senza-graffi':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect x="1.5" y="1.5" width="37" height="37" rx="8" fill={c(SIGN.green)} />
          <Rect x="4" y="4" width="32" height="32" rx="6" fill="none" stroke={white} strokeWidth={1.6} />
          <Path d="m12 20.5 5.5 5.5L28.5 15" fill="none" stroke={glyph} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'istruttore-soddisfatto':
      return (
        <Svg width={size} height={size} viewBox="0 0 40 40">
          <Rect x="7" y="7" width="26" height="26" rx="3" transform="rotate(45 20 20)" fill="#FFFFFF" stroke={locked ? GREY.stroke : SIGN.ink} strokeWidth={1.2} />
          <Rect x="11" y="11" width="18" height="18" rx="2" transform="rotate(45 20 20)" fill={c(SIGN.yellow)} />
          <Path d="m20 13.5 1.9 4 4.3.5-3.2 2.9.9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.2-2.9 4.3-.5z" fill={ink} />
        </Svg>
      );
    default:
      return (
        <Round color={SIGN.blue}><Num n="?" color={glyph} /></Round>
      );
  }
}
