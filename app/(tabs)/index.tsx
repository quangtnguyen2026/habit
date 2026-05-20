import { useSound } from '@/src/hooks/useSound';
import { useStore } from '@/src/store';
import { COLORS, RADIUS, SPACING } from '@/src/theme';
import { Habit } from '@/src/types';
import { formatDateLong, today } from '@/src/utils/date';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ─── Habit Card ─────────────────────────────────────────────────────────────

type CardProps = {
  habit: Habit;
  done: boolean;
  count: number;
  onToggle: () => void;
  onVolumeChange: (delta: number) => void;
  onLongPress: () => void;
};

function HabitCard({ habit, done, count, onToggle, onVolumeChange, onLongPress }: CardProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const checkAnim = useRef(new Animated.Value(done ? 1 : 0)).current;
  const prevDone = useRef(done);

  useEffect(() => {
    if (done !== prevDone.current) {
      Animated.spring(checkAnim, {
        toValue: done ? 1 : 0,
        useNativeDriver: true,
        tension: 200,
        friction: 12,
      }).start();
      prevDone.current = done;
    }
  }, [done, checkAnim]);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 300 }),
    ]).start();
    onToggle();
  };

  const checkScale = checkAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.3, 1] });

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        style={styles.cardInner}
        onPress={habit.type === 'daily' ? handlePress : undefined}
        onLongPress={onLongPress}
        delayLongPress={600}
      >
        <Text style={styles.cardEmoji}>{habit.emoji}</Text>
        <View style={styles.cardBody}>
          <Text style={[styles.cardName, done && styles.cardNameDone]}>{habit.name}</Text>
          <Text style={styles.cardStreak}>🔥 {habit.streak} day streak</Text>
        </View>

        {habit.type === 'daily' ? (
          <Animated.View
            style={[
              styles.checkCircle,
              done && styles.checkCircleDone,
              { transform: [{ scale: checkScale }] },
            ]}
          >
            <Animated.Text
              style={[styles.checkMark, { opacity: checkAnim, transform: [{ scale: checkScale }] }]}
            >
              ✓
            </Animated.Text>
          </Animated.View>
        ) : (
          <View style={styles.volumeControl}>
            <Pressable
              style={styles.volBtn}
              onPress={() => onVolumeChange(-1)}
              hitSlop={8}
            >
              <Text style={styles.volBtnText}>−</Text>
            </Pressable>
            <View style={styles.volCountBox}>
              <Text style={[styles.volCount, done && { color: COLORS.green }]}>
                {count}/{habit.volumeTarget}
              </Text>
            </View>
            <Pressable
              style={[styles.volBtn, styles.volBtnAdd, done && styles.volBtnDone]}
              onPress={() => onVolumeChange(1)}
              hitSlop={8}
            >
              <Text style={[styles.volBtnText, { color: COLORS.white }]}>+</Text>
            </Pressable>
          </View>
        )}
      </Pressable>

      {habit.type === 'volume' && (
        <View style={styles.volumeBar}>
          <View
            style={[
              styles.volumeBarFill,
              {
                width: `${Math.min(100, (count / habit.volumeTarget) * 100)}%`,
                backgroundColor: done ? COLORS.green : COLORS.purple,
              },
            ]}
          />
        </View>
      )}
    </Animated.View>
  );
}

// ─── Celebration Overlay ────────────────────────────────────────────────────

function CelebrationOverlay({ visible }: { visible: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.sequence([
        Animated.spring(anim, { toValue: 1, useNativeDriver: true, tension: 120 }),
        Animated.delay(2200),
        Animated.timing(anim, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, anim]);

  if (!visible) return null;

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });

  return (
    <Animated.View
      style={[styles.celebration, { opacity: anim, transform: [{ scale }] }]}
      pointerEvents="none"
    >
      <Text style={styles.celebEmoji}>🎉</Text>
      <Text style={styles.celebTitle}>All done!</Text>
      <Text style={styles.celebSub}>You crushed it today</Text>
    </Animated.View>
  );
}

// ─── Home Screen ────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { state, dispatch, getTodayCount, isHabitDone, syncStatus } = useStore();
  const { playChime, playCelebrate } = useSound();
  const insets = useSafeAreaInsets();
  const [celebrating, setCelebrating] = useState(false);
  const prevAllDone = useRef(false);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const total = state.habits.length;
  const doneCount = state.habits.filter(h => isHabitDone(h.id)).length;
  const progress = total > 0 ? doneCount / total : 0;
  const allDone = total > 0 && doneCount === total;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    if (allDone && !prevAllDone.current && total > 0) {
      setCelebrating(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playCelebrate();
      setTimeout(() => setCelebrating(false), 3500);
    }
    prevAllDone.current = allDone;
  }, [allDone, total]);

  const handleToggle = (habitId: string) => {
    const isDone = isHabitDone(habitId);
    dispatch({ type: 'LOG_HABIT', id: habitId, count: isDone ? 0 : 1 });
    if (!isDone) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      playChime();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleVolumeChange = (habitId: string, delta: number) => {
    const habit = state.habits.find(h => h.id === habitId)!;
    const current = getTodayCount(habitId);
    const next = Math.max(0, current + delta);
    dispatch({ type: 'LOG_HABIT', id: habitId, count: next });
    if (delta > 0) {
      const wasNotDone = current < habit.volumeTarget;
      const isNowDone = next >= habit.volumeTarget;
      if (isNowDone && wasNotDone) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        playChime();
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[COLORS.purpleDark, COLORS.purple]}
        style={[styles.header, { paddingTop: insets.top + SPACING.md }]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>
              {greeting}, {state.userName} 👋
            </Text>
            <Text style={styles.dateText}>{formatDateLong(today())}</Text>
          </View>
          <Pressable
            style={styles.addHabitBtn}
            onPress={() => router.push('/habit/new')}
          >
            <Text style={styles.addHabitText}>+</Text>
          </Pressable>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              {doneCount}/{total} habits done
            </Text>
            <Text style={styles.progressPct}>
              {syncStatus === 'syncing' ? '☁' : syncStatus === 'error' ? '⚠' : ''}{' '}
              {Math.round(progress * 100)}%
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </View>
      </LinearGradient>

      <FlatList
        data={state.habits}
        keyExtractor={h => h.id}
        contentContainerStyle={[
          styles.list,
          state.habits.length === 0 && styles.listEmpty,
        ]}
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            done={isHabitDone(item.id)}
            count={getTodayCount(item.id)}
            onToggle={() => handleToggle(item.id)}
            onVolumeChange={delta => handleVolumeChange(item.id, delta)}
            onLongPress={() => router.push(`/habit/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyTitle}>No habits yet</Text>
            <Text style={styles.emptySub}>Tap + to add your first habit</Text>
            <Pressable style={styles.emptyBtn} onPress={() => router.push('/habit/new')}>
              <Text style={styles.emptyBtnText}>Add a Habit</Text>
            </Pressable>
          </View>
        }
      />

      <CelebrationOverlay visible={celebrating} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },

  // Header
  header: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  greeting: { fontSize: 22, fontWeight: '700', color: COLORS.white },
  dateText: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  addHabitBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addHabitText: { fontSize: 24, color: COLORS.white, lineHeight: 28 },

  // Progress
  progressSection: { gap: SPACING.sm },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 14, color: 'rgba(255,255,255,0.85)', fontWeight: '500' },
  progressPct: { fontSize: 14, color: COLORS.white, fontWeight: '700' },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: 8, backgroundColor: COLORS.white, borderRadius: 4 },

  // List
  list: { padding: SPACING.md, gap: SPACING.sm, paddingBottom: 80 },
  listEmpty: { flex: 1 },

  // Card
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  cardEmoji: { fontSize: 30 },
  cardBody: { flex: 1, gap: 2 },
  cardName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  cardNameDone: { color: COLORS.textMuted, textDecorationLine: 'line-through' },
  cardStreak: { fontSize: 12, color: COLORS.textMuted },

  // Check circle
  checkCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: COLORS.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
  checkMark: { color: COLORS.white, fontSize: 16, fontWeight: '800' },

  // Volume control
  volumeControl: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  volBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.purpleLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volBtnAdd: { backgroundColor: COLORS.purple },
  volBtnDone: { backgroundColor: COLORS.green },
  volBtnText: { fontSize: 20, color: COLORS.purple, lineHeight: 24, fontWeight: '600' },
  volCountBox: { minWidth: 40, alignItems: 'center' },
  volCount: { fontSize: 15, fontWeight: '700', color: COLORS.text },

  // Volume bar
  volumeBar: {
    height: 4,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: 2,
    overflow: 'hidden',
  },
  volumeBarFill: { height: 4, borderRadius: 2 },

  // Empty state
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, padding: SPACING.xl },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 15, color: COLORS.textMuted, textAlign: 'center' },
  emptyBtn: {
    backgroundColor: COLORS.purple,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  emptyBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },

  // Celebration
  celebration: {
    position: 'absolute',
    top: '35%',
    left: SPACING.xl,
    right: SPACING.xl,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
    shadowColor: COLORS.purple,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 24,
    elevation: 12,
  },
  celebEmoji: { fontSize: 56 },
  celebTitle: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  celebSub: { fontSize: 15, color: COLORS.textMuted },
});
