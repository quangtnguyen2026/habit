import { useStore } from '@/src/store';
import { COLORS, RADIUS, SPACING } from '@/src/theme';
import { Habit } from '@/src/types';
import { dayLabel, last30Days, last7Days, today } from '@/src/utils/date';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ─── Helpers ────────────────────────────────────────────────────────────────

function getCompletionRate(habits: Habit[], date: string): number {
  if (!habits.length) return 0;
  const done = habits.filter(h => {
    const log = h.logs.find(l => l.date === date);
    return log && log.count >= h.volumeTarget;
  }).length;
  return done / habits.length;
}

function wasHabitDone(habit: Habit, date: string): boolean {
  const log = habit.logs.find(l => l.date === date);
  return !!(log && log.count >= habit.volumeTarget);
}

// ─── Weekly Bar Chart ────────────────────────────────────────────────────────

function WeeklyChart({ habits }: { habits: Habit[] }) {
  const days = last7Days();
  const t = today();

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>This Week</Text>
      <View style={styles.barChart}>
        {days.map(date => {
          const rate = getCompletionRate(habits, date);
          const isToday = date === t;
          const isFuture = date > t;
          return (
            <View key={date} style={styles.barCol}>
              <View style={styles.barWrapper}>
                {!isFuture && (
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${Math.max(4, rate * 100)}%`,
                        backgroundColor: isToday ? COLORS.purple : COLORS.purpleMid,
                        opacity: rate === 0 ? 0.2 : 1,
                      },
                    ]}
                  />
                )}
              </View>
              <Text style={[styles.barLabel, isToday && styles.barLabelToday]}>
                {dayLabel(date)}
              </Text>
              <Text style={styles.barPct}>
                {isFuture ? '' : `${Math.round(rate * 100)}%`}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── 30-Day Heatmap ──────────────────────────────────────────────────────────

function HeatmapCalendar({ habits }: { habits: Habit[] }) {
  const days = last30Days();
  const t = today();

  const getCellColor = (date: string): string => {
    if (date > t) return COLORS.border;
    const rate = getCompletionRate(habits, date);
    if (rate === 0) return '#E8E5F0';
    if (rate < 0.4) return COLORS.purpleLight;
    if (rate < 0.7) return COLORS.purpleMid;
    return COLORS.purple;
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Last 30 Days</Text>
      <View style={styles.heatmap}>
        {days.map(date => (
          <View
            key={date}
            style={[styles.heatCell, { backgroundColor: getCellColor(date) }]}
          />
        ))}
      </View>
      <View style={styles.heatLegend}>
        <Text style={styles.heatLegendLabel}>Less</Text>
        {['#E8E5F0', COLORS.purpleLight, COLORS.purpleMid, COLORS.purple].map(c => (
          <View key={c} style={[styles.heatLegendCell, { backgroundColor: c }]} />
        ))}
        <Text style={styles.heatLegendLabel}>More</Text>
      </View>
    </View>
  );
}

// ─── Per-Habit Stats ─────────────────────────────────────────────────────────

function HabitStatRow({ habit }: { habit: Habit }) {
  const days = last7Days();
  const t = today();

  return (
    <View style={styles.habitStatRow}>
      <Text style={styles.habitStatEmoji}>{habit.emoji}</Text>
      <View style={styles.habitStatBody}>
        <Text style={styles.habitStatName}>{habit.name}</Text>
        <View style={styles.miniDots}>
          {days.map(date => {
            const done = wasHabitDone(habit, date);
            const isToday = date === t;
            return (
              <View
                key={date}
                style={[
                  styles.miniDot,
                  done ? styles.miniDotDone : styles.miniDotMiss,
                  isToday && styles.miniDotToday,
                ]}
              />
            );
          })}
        </View>
      </View>
      <View style={styles.habitStatRight}>
        <Text style={styles.streakBig}>🔥 {habit.streak}</Text>
        <Text style={styles.streakSub}>streak</Text>
      </View>
    </View>
  );
}

// ─── Stats Screen ────────────────────────────────────────────────────────────

export default function StatsScreen() {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const habits = state.habits;

  const totalCompletions = habits.reduce((sum, h) => sum + h.logs.length, 0);
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.longestStreak), 0);
  const activeStreaks = habits.filter(h => h.streak > 0).length;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top }]}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[COLORS.purpleDark, COLORS.purple]}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Your Progress</Text>

        <View style={styles.statSummary}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{totalCompletions}</Text>
            <Text style={styles.statLabel}>Total{'\n'}Check-ins</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{bestStreak}</Text>
            <Text style={styles.statLabel}>Best{'\n'}Streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{activeStreaks}</Text>
            <Text style={styles.statLabel}>Active{'\n'}Streaks</Text>
          </View>
        </View>
      </LinearGradient>

      {habits.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📊</Text>
          <Text style={styles.emptyText}>No data yet</Text>
          <Text style={styles.emptySub}>Start tracking habits to see your stats</Text>
        </View>
      ) : (
        <>
          <WeeklyChart habits={habits} />
          <HeatmapCalendar habits={habits} />

          <View style={[styles.card, { gap: SPACING.sm }]}>
            <Text style={styles.cardTitle}>Habit Breakdown</Text>
            {habits.map(h => (
              <HabitStatRow key={h.id} habit={h} />
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingBottom: 80 },

  header: { padding: SPACING.lg, paddingBottom: SPACING.xl, gap: SPACING.lg },
  headerTitle: { fontSize: 26, fontWeight: '800', color: COLORS.white },

  statSummary: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { fontSize: 28, fontWeight: '800', color: COLORS.white },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.75)', textAlign: 'center', lineHeight: 15 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 4 },

  // Cards
  card: {
    margin: SPACING.md,
    marginBottom: 0,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },

  // Bar chart
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barWrapper: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 4, minHeight: 4 },
  barLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600' },
  barLabelToday: { color: COLORS.purple },
  barPct: { fontSize: 9, color: COLORS.textMuted },

  // Heatmap
  heatmap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  heatCell: { width: 28, height: 28, borderRadius: 6 },
  heatLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: SPACING.sm,
    justifyContent: 'flex-end',
  },
  heatLegendLabel: { fontSize: 10, color: COLORS.textMuted },
  heatLegendCell: { width: 14, height: 14, borderRadius: 3 },

  // Habit stat row
  habitStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  habitStatEmoji: { fontSize: 24 },
  habitStatBody: { flex: 1, gap: 6 },
  habitStatName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  miniDots: { flexDirection: 'row', gap: 4 },
  miniDot: { width: 10, height: 10, borderRadius: 5 },
  miniDotDone: { backgroundColor: COLORS.purple },
  miniDotMiss: { backgroundColor: COLORS.border },
  miniDotToday: { borderWidth: 1.5, borderColor: COLORS.purpleDark },
  habitStatRight: { alignItems: 'center' },
  streakBig: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  streakSub: { fontSize: 10, color: COLORS.textMuted },

  // Empty
  emptyState: {
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  emptyEmoji: { fontSize: 56 },
  emptyText: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },
});
