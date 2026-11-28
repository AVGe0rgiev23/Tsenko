import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { usePalette } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

export type Mood = 'neutral' | 'happy' | 'angry';

const FACES = {
  neutral: require('../../assets/images/brand/mascot-face-neutral.png'),
  happy: require('../../assets/images/brand/mascot-face-happy.png'),
  angry: require('../../assets/images/brand/mascot-face-angry.png'),
} as const;

const MOOD_WORD: Record<Mood, string> = { neutral: 'спокоен', happy: 'доволен', angry: 'ядосан' };

type FaceProps = {
  mood?: Mood;
  size?: number;
  /** Change it (e.g. the basket count) to make Ценко hop once. */
  nudge?: unknown;
  /** Faster bobbing, for "I'm working on it". */
  busy?: boolean;
};

/**
 * Ценко's face. Floats gently, pops when his mood changes, shakes when angry,
 * hops on `nudge`. Everything stops when the phone asks for reduced motion.
 */
export function CenkoFace({ mood = 'neutral', size = 64, nudge, busy = false }: FaceProps) {
  const reduce = useReducedMotion();
  const float = useSharedValue(0);
  const hop = useSharedValue(0);
  const scale = useSharedValue(1);
  const tilt = useSharedValue(0);

  // Idle float: up and down forever.
  useEffect(() => {
    if (reduce) return;
    const period = busy ? 450 : 1600;
    float.set(withRepeat(withTiming(1, { duration: period, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [busy, reduce, float]);

  // A new mood: pop in; angry also shakes its head.
  const lastMood = useRef<Mood>('neutral');
  useEffect(() => {
    if (lastMood.current === mood) return;
    lastMood.current = mood;
    if (reduce) return;
    scale.set(withSequence(withTiming(0.82, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 260 })));
    if (mood === 'angry') {
      tilt.set(withSequence(
        withTiming(-9, { duration: 70 }),
        withTiming(9, { duration: 70 }),
        withTiming(-7, { duration: 70 }),
        withTiming(7, { duration: 70 }),
        withTiming(0, { duration: 70 }),
      ));
    }
  }, [mood, reduce, scale, tilt]);

  // Nudge: a small happy hop.
  const lastNudge = useRef(nudge);
  useEffect(() => {
    if (Object.is(lastNudge.current, nudge)) return;
    lastNudge.current = nudge;
    if (reduce) return;
    hop.set(withSequence(withTiming(-size * 0.22, { duration: 120 }), withSpring(0, { damping: 6, stiffness: 300 })));
  }, [nudge, reduce, size, hop]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: hop.get() - float.get() * size * (busy ? 0.08 : 0.06) },
      { rotate: `${tilt.get()}deg` },
      { scale: scale.get() },
    ],
  }));

  return (
    <Animated.Image
      source={FACES[mood]}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel={`Ценко, ${MOOD_WORD[mood]}`}
    />
  );
}

type SaysProps = FaceProps & {
  /** What Ценко says. A new text fades in. */
  text: string;
};

/** Ценко's face with a speech bubble beside him: the voice of every screen. */
export function CenkoSays({ text, mood = 'neutral', size = 64, nudge, busy }: SaysProps) {
  const p = usePalette();
  return (
    <View style={styles.row} accessible accessibilityLabel={`Ценко: ${text}`} accessibilityLiveRegion="polite">
      <CenkoFace mood={mood} size={size} nudge={nudge} busy={busy} />
      <View style={[styles.bubble, { backgroundColor: p.surface, borderColor: p.line }]}>
        <View style={[styles.tail, { backgroundColor: p.surface, borderColor: p.line }]} />
        <Animated.View key={text} entering={FadeIn.duration(260)}>
          <AppText variant="strong" style={styles.text}>
            {text}
          </AppText>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.lg + 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tail: {
    position: 'absolute',
    left: -7,
    top: '50%',
    marginTop: -6,
    width: 12,
    height: 12,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
  text: { lineHeight: 22 },
});
