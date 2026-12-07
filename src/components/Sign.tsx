// Elementi grafici "segnaletica" della 3.0: icone, segnali e card a cartello.
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle, StyleProp } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { SIGN, DISPLAY_FONT } from '@/constants/theme';

type IconProps = { size?: number; color?: string; strokeWidth?: number };

export function IconChecklist({ size = 22, color = '#000', strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Rect x="4" y="3" width="16" height="18" rx="2.5" />
      <Path d="m8 8.5 1.5 1.5L12 7.5M8 14.5l1.5 1.5L12 13.5M14.5 9h2M14.5 15h2" />
    </Svg>
  );
}
export function IconWheel({ size = 22, color = '#000', strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
      <Circle cx="12" cy="12" r="9" />
      <Circle cx="12" cy="12" r="2" />
      <Path d="M12 14v7M10 12H3.5M14 12h6.5" />
    </Svg>
  );
}
export function IconChart({ size = 22, color = '#000', strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
      <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </Svg>
  );
}
export function IconUser({ size = 22, color = '#000', strokeWidth = 2 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round">
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </Svg>
  );
}
export function IconArrow({ size = 22, color = '#000', strokeWidth = 2.4 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12h14M13 6l6 6-6 6" />
    </Svg>
  );
}
export function IconBack({ size = 18, color = '#000', strokeWidth = 2.4 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M19 12H5M11 6l-6 6 6 6" />
    </Svg>
  );
}
export function IconFlame({ size = 14, color = '#000', strokeWidth = 2.4 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z" />
    </Svg>
  );
}
export function IconCheck({ size = 14, color = '#fff', strokeWidth = 3.5 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="m5 12 5 5L20 7" />
    </Svg>
  );
}

// Segnali in miniatura
export function TriangleSign({ size = 38, mark = 'exclamation' }: { size?: number; mark?: 'exclamation' | 'cross' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M20 4 37 34H3z" fill="#FFFFFF" stroke={SIGN.red} strokeWidth={5} strokeLinejoin="round" />
      {mark === 'exclamation' ? (
        <>
          <Path d="M20 15v9" stroke={SIGN.ink} strokeWidth={3} strokeLinecap="round" />
          <Circle cx="20" cy="28.5" r="1.8" fill={SIGN.ink} />
        </>
      ) : (
        <Path d="M20 14v15M13 22h14" stroke={SIGN.ink} strokeWidth={3} strokeLinecap="round" />
      )}
    </Svg>
  );
}
export function NoEntrySign({ size = 38 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx="20" cy="20" r="17.5" fill="#FFFFFF" stroke={SIGN.red} strokeWidth={5} />
      <Path d="M12 20h16" stroke={SIGN.ink} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}
type Glyph = 'road' | 'car' | 'arrow' | 'doc' | 'heart' | 'route' | 'P';
function GlyphPath({ glyph }: { glyph: Glyph }) {
  const p = { fill: 'none', stroke: '#FFFFFF', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (glyph) {
    case 'road': return <Path d="M8 3 5 21M16 3l3 18M12 5v3M12 11v3M12 17v2" {...p} />;
    case 'car': return <Path d="M5 16v-4l2-5h10l2 5v4M4 16h16M7 19v-3M17 19v-3M7.5 12h9" {...p} />;
    case 'arrow': return <Path d="M12 20V6M7 11l5-5 5 5" {...p} />;
    case 'doc': return <Path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" {...p} />;
    case 'heart': return <Path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" {...p} />;
    case 'route': return <Path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5M6 18h.01M18 6h.01" {...p} />;
    default: return null;
  }
}
export function SquareSign({ size = 38, color = SIGN.blue, glyph = 'road', round = false }: { size?: number; color?: string; glyph?: Glyph; round?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.21, backgroundColor: color, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: color, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 0, height: 0 } }}>
      {glyph === 'P' ? (
        <Text style={{ color: '#FFFFFF', fontFamily: DISPLAY_FONT, fontSize: size * 0.58, lineHeight: size * 0.72 }}>P</Text>
      ) : (
        <Svg width={size * 0.53} height={size * 0.53} viewBox="0 0 24 24"><GlyphPath glyph={glyph} /></Svg>
      )}
    </View>
  );
}

// Card "a cartello": fondo colorato con bordo interno (bianco, o nero sul giallo).
export type SignTone = 'blue' | 'green' | 'yellow' | 'red' | 'white';
export function SignCard({
  tone,
  onPress,
  children,
  style,
  innerStyle,
  accessibilityLabel,
}: {
  tone: SignTone;
  onPress?: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const bg = tone === 'blue' ? SIGN.blue : tone === 'green' ? SIGN.green : tone === 'yellow' ? SIGN.yellow : tone === 'red' ? SIGN.red : '#FFFFFF';
  const border = tone === 'yellow' ? SIGN.ink : tone === 'white' ? SIGN.red : '#FFFFFF';
  const content = (
    <View style={[styles.inner, { borderColor: border }, innerStyle]}>{children}</View>
  );
  const outer = [styles.outer, { backgroundColor: bg }, tone === 'white' && styles.shadow, style];
  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={outer} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        {content}
      </TouchableOpacity>
    );
  }
  return <View style={outer}>{content}</View>;
}

const styles = StyleSheet.create({
  outer: { borderRadius: 14, padding: 4 },
  inner: { borderWidth: 2, borderRadius: 11, padding: 14 },
  shadow: { shadowColor: '#14171F', shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
});
