import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, typography, spacing, radii, fontFamily, animation } from '../theme/designSystem';
import { AnimatedPressable } from '../theme/animations';
import { COPY } from '../theme/copy';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const HERO_LINES = COPY.welcome.lines.map((text, i) => ({
  text,
  accent: i === COPY.welcome.lines.length - 1,
}));

// Render visual shapes from system colors and standard elements

function useSpringEntrance(delay: number) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, delay, ...animation.spring.soft, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
    ]).start();
  }, []);
  return { scale, opacity };
}

function HeroLine({ line, index }: { line: (typeof HERO_LINES)[number]; index: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        delay: 400 + index * 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay: 400 + index * 80,
        ...animation.spring.medium,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.Text
      style={[
        line.accent ? styles.heroAccent : styles.heroLine,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      {line.text}
    </Animated.Text>
  );
}

export default function WelcomeScreen({ navigation }: any) {
  const ctaOpacity = useRef(new Animated.Value(0)).current;
  const ctaSlide = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    // Footer entrance
    Animated.parallel([
      Animated.timing(ctaOpacity, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
      Animated.spring(ctaSlide, { toValue: 0, delay: 300, ...animation.spring.soft, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Top decorative layer — matching the layout in mockups (Static elements) */}
        <View style={styles.artboard} pointerEvents="none">
          {/* Lime Asterisk (Angle: 0deg, Static) */}
          <View style={styles.starWrap}>
            <Text style={styles.starIcon}>✱</Text>
          </View>

          {/* Blue Diagonal Bar (Static 45deg tilt on the bar inside) */}
          <View style={[styles.blueBarWrap, { transform: [{ rotate: '-35deg' }] }]}>
            <View style={styles.blueBar} />
          </View>

          {/* Peach Circle (Angle: 0deg, Static) */}
          <View style={styles.peachWrap}>
            <View style={styles.peachCircle} />
          </View>

          {/* Lavender Flower (Angle: 0deg base, Static) */}
          <View style={styles.flowerWrap}>
            <MaterialCommunityIcons name="flower" size={140} color={colors.lavender} />
          </View>

          {/* White Sparkle (Static) */}
          <Text style={styles.sparkleWhite}>✦</Text>
          
          {/* Lime Sparkle (Static) */}
          <Text style={styles.sparkleLime}>✦</Text>
        </View>

        {/* Hero copy — lower half, left aligned */}
        <View style={styles.heroBlock}>
          {HERO_LINES.map((line, i) => (
            <HeroLine key={line.text} line={line} index={i} />
          ))}
        </View>

        {/* CTA */}
        <View style={styles.footer}>
          <Animated.View style={{ opacity: ctaOpacity, transform: [{ translateY: ctaSlide }] }}>
            <AnimatedPressable
              style={styles.ctaBtn}
              onPress={() => navigation.navigate('SignUp')}
              scaleTo={animation.pressScale}
            >
              <Text style={styles.ctaText}>{COPY.welcome.cta}</Text>
            </AnimatedPressable>
          </Animated.View>

          <AnimatedPressable
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login')}
            scaleTo={animation.pressScale}
          >
            <Text style={styles.loginText}>
              {COPY.welcome.login}{' '}
              <Text style={styles.loginHighlight}>{COPY.welcome.loginLink}</Text>
            </Text>
          </AnimatedPressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing[6],
  },
  artboard: {
    height: SCREEN_H * 0.46,
    width: '100%',
    position: 'relative',
    marginBottom: spacing[2],
  },
  starWrap: {
    position: 'absolute',
    top: SCREEN_H * 0.06,
    left: SCREEN_W * 0.05,
    zIndex: 3,
  },
  starIcon: {
    fontSize: 48,
    fontWeight: typography.weight.black,
    color: colors.lime,
    lineHeight: 48,
  },
  blueBarWrap: {
    position: 'absolute',
    top: SCREEN_H * 0.08,
    left: SCREEN_W * 0.46,
    zIndex: 2,
  },
  blueBar: {
    width: 90,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.blue,
  },
  peachWrap: {
    position: 'absolute',
    top: SCREEN_H * 0.11,
    right: SCREEN_W * 0.08,
    zIndex: 2,
  },
  peachCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.peach,
  },
  flowerWrap: {
    position: 'absolute',
    top: SCREEN_H * 0.20,
    left: SCREEN_W * 0.10,
    zIndex: 1,
  },
  sparkleWhite: {
    position: 'absolute',
    top: SCREEN_H * 0.21,
    left: SCREEN_W * 0.03,
    fontSize: 26,
    color: colors.white,
    zIndex: 4,
  },
  sparkleLime: {
    position: 'absolute',
    top: SCREEN_H * 0.31,
    right: SCREEN_W * 0.12,
    fontSize: 26,
    color: colors.lime,
    zIndex: 4,
  },
  heroBlock: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: spacing[6],
    zIndex: 2,
    maxWidth: SCREEN_W - spacing[12],
  },
  heroLine: {
    fontFamily,
    fontSize: Math.min(typography.size['4xl'], 40),
    fontWeight: typography.weight.black,
    color: colors.white,
    lineHeight: 46,
    letterSpacing: typography.tracking.tight,
  },
  heroAccent: {
    fontFamily,
    fontSize: Math.min(typography.size['4xl'], 40),
    fontWeight: typography.weight.black,
    color: colors.lime,
    lineHeight: 46,
    letterSpacing: typography.tracking.tight,
  },
  footer: {
    paddingBottom: spacing[6],
    gap: spacing[4],
    zIndex: 2,
  },
  ctaBtn: {
    height: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.lime,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaText: {
    fontFamily,
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.black,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  loginText: {
    fontFamily,
    color: 'rgba(255,255,255,0.75)',
    fontSize: typography.size.sm,
  },
  loginHighlight: {
    fontFamily,
    fontWeight: typography.weight.bold,
    color: colors.lime,
  },
});
