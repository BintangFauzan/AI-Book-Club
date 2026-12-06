import { Animated, Text, type ViewStyle } from 'react-native';
import { Tabs } from 'expo-router';
import { DesignColors } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const PAGE_TURN_MS = 320;

const TABS = [
  { name: 'index', label: 'Home', icon: '⌂' },
  { name: 'library', label: 'Library', icon: '▤' },
  { name: 'reader', label: 'Read', icon: '▣' },
  { name: 'audio', label: 'Listen', icon: '♫' },
  // { name: 'club', label: 'Club', icon: '◉' },
] as const;

// Transisi membalik halaman: scene lama dan baru berputar tipis di sumbu Y.
// progress: -1 = tab di kiri, 0 = aktif, 1 = tab di kanan.
function pageTurnStyle(progress: Animated.Value): Animated.WithAnimatedValue<ViewStyle> {
  return {
    opacity: progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
    transform: [
      { perspective: 900 },
      {
        rotateY: progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: ['18deg', '0deg', '-18deg'],
        }),
      },
      {
        translateX: progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [-28, 0, 28],
        }),
      },
    ],
  };
}

export default function AppTabs() {
  const reduceMotion = useReduceMotion();

  const pageTurn = reduceMotion
    ? undefined
    : {
        transitionSpec: { animation: 'timing' as const, config: { duration: PAGE_TURN_MS } },
        sceneStyleInterpolator: ({ current }: { current: { progress: Animated.Value } }) => ({
          sceneStyle: pageTurnStyle(current.progress),
        }),
      };

  return (
    <Tabs
      screenOptions={{
        ...pageTurn,
        headerShown: false,
        sceneStyle: { backgroundColor: DesignColors.paper },
        tabBarActiveTintColor: DesignColors.brown,
        tabBarInactiveTintColor: DesignColors.muted,
        tabBarStyle: {
          backgroundColor: 'rgba(230,231,230,0.95)',
          borderTopColor: 'rgba(7,7,7,0.07)',
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ color }) => (
              <Text style={{ color, fontSize: 18, lineHeight: 20 }}>{tab.icon}</Text>
            ),
            tabBarLabel: ({ color, focused }) => (
              <Text
                style={{
                  color,
                  fontSize: 10,
                  lineHeight: 12,
                  fontWeight: focused ? '800' : '600',
                }}
              >
                {tab.label}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
