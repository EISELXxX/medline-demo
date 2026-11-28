import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Platform, Pressable, type PressableProps,
  type StyleProp, View, type ViewStyle, useAnimatedValue,
} from 'react-native';

export const transitionDuration = 170;
const pressDuration = 110;
const pressedOpacity = 0.84;
const easeOut = Easing.out(Easing.cubic);
const ReducedMotion = createContext(true);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window.matchMedia !== 'function') return;
      const media = window.matchMedia('(prefers-reduced-motion: no-preference)');
      const sync = () => setReduced(!media.matches);
      sync();
      if (typeof media.addEventListener === 'function') {
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
      }
      media.addListener(sync);
      return () => media.removeListener(sync);
    }

    let active = true;
    let receivedChange = false;
    const event = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      receivedChange = true;
      setReduced(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active && !receivedChange) setReduced(enabled);
    }).catch(() => undefined);
    return () => {
      active = false;
      event.remove();
    };
  }, []);

  return <ReducedMotion.Provider value={reduced}>{children}</ReducedMotion.Provider>;
}

export const useReducedMotion = () => useContext(ReducedMotion);

type RevealKind = 'screen' | 'content' | 'message';

export function webReveal(kind: RevealKind, enabled = true) {
  return Platform.OS === 'web' && enabled ? { dataSet: { medlineReveal: kind } } : {};
}

function timing(value: Animated.Value, toValue: number, duration: number) {
  return Animated.timing(value, { toValue, duration, easing: easeOut, useNativeDriver: true, isInteraction: false });
}

type FeedbackProps = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const webPress = { dataSet: { medlinePress: 'true' } };

export function MotionPressable(props: FeedbackProps) {
  if (Platform.OS === 'web') return <Pressable {...props} {...webPress} />;
  return <NativePressable {...props} />;
}

function NativePressable({ style, disabled, onPressIn, onPressOut, ...props }: FeedbackProps) {
  const reduced = useReducedMotion();
  const opacity = useAnimatedValue(1);

  useEffect(() => {
    if (reduced || disabled) opacity.setValue(1);
    return () => opacity.stopAnimation();
  }, [disabled, opacity, reduced]);

  function showFeedback(value: number) {
    if (reduced) opacity.setValue(value);
    else timing(opacity, value, pressDuration).start();
  }

  return (
    <AnimatedPressable {...props} disabled={disabled} style={[style, { opacity }]}
      onPressIn={(event) => { showFeedback(pressedOpacity); onPressIn?.(event); }}
      onPressOut={(event) => { showFeedback(1); onPressOut?.(event); }}
    />
  );
}

type RevealProps = {
  animate: boolean;
  kind: Exclude<RevealKind, 'screen'>;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function MotionReveal({ animate, kind, style, children }: RevealProps) {
  // A rendered item can appear once. Subsequent renders keep the same view and animation.
  const [enter] = useState(animate);
  if (enter && Platform.OS !== 'web') return <NativeReveal kind={kind} style={style}>{children}</NativeReveal>;
  return <View {...webReveal(kind, enter)} style={style}>{children}</View>;
}

function NativeReveal({ kind, style, children }: Omit<RevealProps, 'animate'>) {
  const reduced = useReducedMotion();
  const progress = useAnimatedValue(reduced ? 1 : 0);
  const animatedStyle = useMemo(() => ({
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }),
    transform: kind === 'message'
      ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [3, 0] }) }]
      : undefined,
  }), [kind, progress]);

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const fade = timing(progress, 1, transitionDuration);
    fade.start();
    return () => fade.stop();
  }, [progress, reduced]);

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
