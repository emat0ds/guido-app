import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, withTiming, useAnimatedStyle } from 'react-native-reanimated';
import { SIGN, DISPLAY_FONT } from '@/constants/theme';
import { useTheme } from '@/contexts/ThemeContext';

interface GuidoBubbleProps {
  text: string;
  variant?: 'default' | 'success' | 'error';
  size?: 'normal' | 'small';
}

// Guido parla: avatar tondo blu (come un segnale d'obbligo) + fumetto.
export function GuidoAvatar({ size = 40 }: { size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(2, size * 0.075) }]}>
      <Text style={[styles.letter, { fontSize: size * 0.46 }]}>G</Text>
    </View>
  );
}

export function GuidoBubble({ text, variant = 'default', size = 'normal' }: GuidoBubbleProps) {
  const { colors } = useTheme();
  const opacityValue = useSharedValue(0);
  const translateYValue = useSharedValue(10);

  useEffect(() => {
    opacityValue.value = withTiming(1, { duration: 400 });
    translateYValue.value = withTiming(0, { duration: 400 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacityValue.value,
    transform: [{ translateY: translateYValue.value }],
  }));

  let bgColor = colors.surface;
  let borderColor = 'transparent';
  if (variant === 'success') {
    bgColor = colors.successDim;
    borderColor = colors.successBorder;
  } else if (variant === 'error') {
    bgColor = colors.errorDim;
    borderColor = colors.errorBorder;
  }
  const small = size === 'small';

  return (
    <Animated.View style={[animatedStyle, styles.wrapper]}>
      <View style={styles.container}>
        <GuidoAvatar size={small ? 36 : 40} />
        <View style={[styles.bubble, { backgroundColor: bgColor, borderColor }]}>
          <Text style={[styles.text, { color: colors.textPrimary, fontSize: small ? 14 : 15 }]}>{text}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignSelf: 'stretch' },
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  avatar: {
    backgroundColor: SIGN.blue,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    shadowColor: SIGN.blue,
    shadowOpacity: 1,
    shadowRadius: 0.5,
    shadowOffset: { width: 0, height: 0 },
  },
  letter: { fontFamily: DISPLAY_FONT, color: '#FFFFFF' },
  bubble: {
    flex: 1,
    borderWidth: 1,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: '#14171F',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  text: { lineHeight: 21 },
});
