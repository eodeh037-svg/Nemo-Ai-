import { useEffect, useId } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export type Mood =
  | 'happy'
  | 'thinking'
  | 'celebrating'
  | 'helping'
  | 'sleeping'
  | 'surprised'
  | 'concerned'
  | 'avatar';

export function Nemo({
  mood = 'happy',
  size = 192,
  animated = false,
  style,
}: {
  mood?: Mood;
  size?: number;
  animated?: boolean;
  style?: any;
}) {
  const reducedMotion = useReducedMotion();
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const closed = mood === 'sleeping' || mood === 'celebrating';

  const floatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || !animated) {
      cancelAnimation(floatY);
      floatY.value = withTiming(0, { duration: 120 });
      return;
    }

    // Gentle bob so Nemo feels alive while "thinking" (or any animated mood).
    floatY.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );

    return () => {
      cancelAnimation(floatY);
      floatY.value = 0;
    };
  }, [animated, floatY, reducedMotion]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View style={[{ width: size, height: (size * 225) / 240 }, style, floatStyle]}>
      <Svg
        viewBox="0 0 240 225"
        width={size}
        height={(size * 225) / 240}
        accessibilityRole="image"
        accessibilityLabel={mood === 'avatar' ? 'Nemo' : `${mood} Nemo`}
      >
      <Defs>
        <RadialGradient id={`${id}body`} cx="0.32" cy="0.23" r="0.82">
          <Stop stopColor="#dbfff1" />
          <Stop offset="0.36" stopColor="#9cf1db" />
          <Stop offset="0.73" stopColor="#62cfb6" />
          <Stop offset="1" stopColor="#28997e" />
        </RadialGradient>
        <RadialGradient id={`${id}limb`} cx="0.28" cy="0.22" r="0.82">
          <Stop stopColor="#b0f5df" />
          <Stop offset="0.55" stopColor="#69cfb5" />
          <Stop offset="1" stopColor="#278e77" />
        </RadialGradient>
        <RadialGradient id={`${id}cheek`}>
          <Stop stopColor="#f5a4a3" />
          <Stop offset="0.72" stopColor="#f4b2ab" />
          <Stop offset="1" stopColor="#f4b2ab" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id={`${id}eye`} cx="0.37" cy="0.24" r="0.8">
          <Stop stopColor="#455953" />
          <Stop offset="0.55" stopColor="#142723" />
          <Stop offset="1" stopColor="#0a1916" />
        </RadialGradient>
        <RadialGradient id={`${id}shadow`}>
          <Stop stopColor="#153b31" stopOpacity="0.26" />
          <Stop offset="1" stopColor="#153b31" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      <Ellipse cx="119" cy="202" rx="94" ry="17" fill={`url(#${id}shadow)`} />
      <G
        transform={
          mood === 'sleeping'
            ? 'rotate(-74 121 124) translate(-12 0)'
            : mood === 'celebrating'
              ? 'rotate(-8 120 114)'
              : ''
        }
      >
        <Ellipse
          cx="86"
          cy="185"
          rx="23"
          ry="17"
          transform="rotate(-20 86 185)"
          fill={`url(#${id}limb)`}
        />
        <Ellipse
          cx="151"
          cy="185"
          rx="23"
          ry="17"
          transform="rotate(20 151 185)"
          fill={`url(#${id}limb)`}
        />
        <Path
          d="M179 111c14-9 31-4 35 11 5 17-12 37-29 36-10-1-15-13-11-27Z"
          fill={`url(#${id}limb)`}
          transform={mood === 'helping' || mood === 'celebrating' ? 'rotate(-45 181 127)' : ''}
        />
        <Path
          d="M37 103C37 56 68 25 115 23c48-2 86 27 91 74 7 55-29 87-87 89-50 2-85-30-82-83Z"
          fill={`url(#${id}body)`}
        />
        <Ellipse cx="72" cy="124" rx="22" ry="14" fill={`url(#${id}cheek)`} />
        <Ellipse cx="170" cy="121" rx="21" ry="13" fill={`url(#${id}cheek)`} />
        <Path
          d={
            mood === 'concerned'
              ? 'M77 83q6-1 12-8m57 0q6 7 13 8'
              : 'M77 81q5-5 12-4m57-2q7-2 12 3'
          }
          fill="none"
          stroke="#377c68"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {closed ? (
          <Path
            d="M76 102q9 9 19-1m47 0q9 9 19-1"
            stroke="#203d34"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          [86, 151].map((x, i) => {
            const lookUp = mood === 'thinking' ? -4 : 0;
            return (
              <G key={x} transform={`rotate(${i ? 8 : -7} ${x} 102)`}>
                <Ellipse
                  cx={x}
                  cy="102"
                  rx="13.6"
                  ry={mood === 'surprised' ? 18 : 15.5}
                  fill={`url(#${id}eye)`}
                />
                <Ellipse cx={x - 4} cy={96 + lookUp} rx="4.3" ry="4.9" fill="#fff" />
                <Circle cx={x + 4} cy={108 + lookUp} r="2" fill="#a9dbcd" />
              </G>
            );
          })
        )}
        {mood === 'surprised' ? (
          <Ellipse cx="119" cy="124" rx="7" ry="9" fill="#223e35" />
        ) : (
          <Path
            d={mood === 'concerned' ? 'M111 126q8-6 16 0' : 'M108 121q11 11 22-1'}
            fill="none"
            stroke="#1b3b31"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        <Path
          d="M47 112c-15 0-24 14-17 27 6 11 23 14 37 7 12-6 10-17 2-23-7-5-14-6-22-11Z"
          fill={`url(#${id}limb)`}
          transform={
            mood === 'thinking'
              ? 'translate(46 -22) rotate(-38 55 130)'
              : mood === 'happy' || mood === 'celebrating'
                ? 'rotate(37 51 132) translate(-4 -14)'
                : ''
          }
        />
      </G>
      {(mood === 'celebrating' || mood === 'happy' || mood === 'helping') && (
        <G fill="#e9be57">
          <Path d="M209 35q1 11 11 13-10 2-11 12-2-10-12-12 10-2 12-13Z" />
          <Path d="M34 65q1 7 8 9-7 1-8 8-2-7-9-8 7-2 9-9Z" />
          <Circle cx="220" cy="82" r="3" />
          <Circle cx="21" cy="102" r="2" />
        </G>
      )}
      </Svg>
    </Animated.View>
  );
}
