import { useStore } from '@/src/store';
import { COLORS, RADIUS, SPACING } from '@/src/theme';
import { Challenge } from '@/src/types';
import { addDays, daysBetween, formatDateShort, today } from '@/src/utils/date';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DURATION_OPTIONS = [
  { days: 3, emoji: '⚡', label: '3-Day Sprint' },
  { days: 7, emoji: '🚀', label: '7-Day Week' },
  { days: 21, emoji: '🏆', label: '21-Day Habit' },
  { days: 30, emoji: '💎', label: '30-Day Month' },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

function getChallengeProgress(
  challenge: Challenge,
  habitLogs: { date: string; count: number }[],
  volumeTarget: number,
): { completed: number; total: number } {
  const t = today();
  let completed = 0;
  for (let i = 0; i < challenge.durationDays; i++) {
    const day = addDays(challenge.startDate, i);
    if (day > t) break;
    const log = habitLogs.find(l => l.date === day);
    if (log && log.count >= volumeTarget) completed++;
  }
  return { completed, total: challenge.durationDays };
}

// ─── Active Challenge Card ───────────────────────────────────────────────────

function ActiveChallengeCard({ challenge }: { challenge: Challenge }) {
  const { state } = useStore();
  const habit = state.habits.find(h => h.id === challenge.habitId);
  if (!habit) return null;

  const { completed, total } = getChallengeProgress(challenge, habit.logs, habit.volumeTarget);
  const progress = total > 0 ? completed / total : 0;
  const endDate = addDays(challenge.startDate, challenge.durationDays - 1);
  const daysLeft = Math.max(0, daysBetween(today(), endDate) + 1);
  const isComplete = challenge.status === 'completed';

  return (
    <View style={[styles.challengeCard, isComplete && styles.challengeCardDone]}>
      {isComplete && (
        <LinearGradient
          colors={[COLORS.gold, '#FFD06E']}
          style={styles.completedBanner}
        >
          <Text style={styles.completedBannerText}>🏆 Completed!</Text>
        </LinearGradient>
      )}

      <View style={styles.challengeCardHeader}>
        <Text style={styles.challengeHabitEmoji}>{habit.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.challengeName}>{challenge.name}</Text>
          <Text style={styles.challengeMeta}>
            Started {formatDateShort(challenge.startDate)} · Ends {formatDateShort(endDate)}
          </Text>
        </View>
        {!isComplete && (
          <View style={styles.daysLeftBadge}>
            <Text style={styles.daysLeftNum}>{daysLeft}</Text>
            <Text style={styles.daysLeftLabel}>left</Text>
          </View>
        )}
      </View>

      <View style={styles.challengeProgressRow}>
        <Text style={styles.challengeProgressText}>
          {completed}/{total} days
        </Text>
        <Text style={styles.challengeProgressPct}>{Math.round(progress * 100)}%</Text>
      </View>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${progress * 100}%`,
              backgroundColor: isComplete ? COLORS.gold : COLORS.purple,
            },
          ]}
        />
      </View>

      <View style={styles.dayDots}>
        {Array.from({ length: total }, (_, i) => {
          const day = addDays(challenge.startDate, i);
          const log = habit.logs.find(l => l.date === day);
          const done = !!(log && log.count >= habit.volumeTarget);
          const isToday = day === today();
          const future = day > today();
          return (
            <View
              key={i}
              style={[
                styles.dayDot,
                done && styles.dayDotDone,
                isToday && !done && styles.dayDotToday,
                future && styles.dayDotFuture,
                isComplete && styles.dayDotComplete,
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

// ─── Failed Challenge Card ───────────────────────────────────────────────────

function FailedChallengeCard({ challenge }: { challenge: Challenge }) {
  const { state } = useStore();
  const habit = state.habits.find(h => h.id === challenge.habitId);
  const name = habit ? `${habit.emoji} ${challenge.name}` : challenge.name;

  return (
    <View style={[styles.challengeCard, styles.challengeCardFailed]}>
      <Text style={styles.failedIcon}>💔</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.failedName}>{name}</Text>
        <Text style={styles.failedSub}>
          Started {formatDateShort(challenge.startDate)} · {challenge.durationDays} days
        </Text>
      </View>
    </View>
  );
}

// ─── New Challenge Form ──────────────────────────────────────────────────────

function NewChallengeForm({ onDismiss }: { onDismiss: () => void }) {
  const { state, dispatch } = useStore();
  const [selectedHabitId, setSelectedHabitId] = useState<string>(
    state.habits[0]?.id ?? '',
  );
  const [selectedDays, setSelectedDays] = useState(7);

  const canSave = !!selectedHabitId;

  const save = () => {
    if (!canSave) return;
    const habit = state.habits.find(h => h.id === selectedHabitId)!;
    const challenge: Challenge = {
      id: Date.now().toString(),
      name: `${selectedDays}-Day ${habit.name} Challenge`,
      habitId: selectedHabitId,
      durationDays: selectedDays,
      startDate: today(),
      status: 'active',
    };
    dispatch({ type: 'ADD_CHALLENGE', challenge });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDismiss();
  };

  return (
    <View style={styles.form}>
      <Text style={styles.formTitle}>New Challenge</Text>

      <Text style={styles.formLabel}>HABIT</Text>
      <View style={styles.habitPicker}>
        {state.habits.map(h => (
          <Pressable
            key={h.id}
            style={[styles.habitOption, selectedHabitId === h.id && styles.habitOptionSelected]}
            onPress={() => {
              setSelectedHabitId(h.id);
              Haptics.selectionAsync();
            }}
          >
            <Text style={styles.habitOptionEmoji}>{h.emoji}</Text>
            <Text
              style={[
                styles.habitOptionName,
                selectedHabitId === h.id && styles.habitOptionNameSelected,
              ]}
              numberOfLines={1}
            >
              {h.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.formLabel}>DURATION</Text>
      <View style={styles.durationPicker}>
        {DURATION_OPTIONS.map(opt => (
          <Pressable
            key={opt.days}
            style={[styles.durationOption, selectedDays === opt.days && styles.durationOptionSelected]}
            onPress={() => {
              setSelectedDays(opt.days);
              Haptics.selectionAsync();
            }}
          >
            <Text style={styles.durationEmoji}>{opt.emoji}</Text>
            <Text
              style={[
                styles.durationLabel,
                selectedDays === opt.days && styles.durationLabelSelected,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.formActions}>
        <Pressable style={styles.cancelBtn} onPress={onDismiss}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
          onPress={save}
          disabled={!canSave}
        >
          <Text style={styles.saveBtnText}>Start Challenge</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Challenges Screen ───────────────────────────────────────────────────────

export default function ChallengesScreen() {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const [showForm, setShowForm] = useState(false);

  const active = state.challenges.filter(c => c.status === 'active');
  const completed = state.challenges.filter(c => c.status === 'completed');
  const failed = state.challenges.filter(c => c.status === 'failed');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={[COLORS.purpleDark, COLORS.purple]}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Challenges</Text>
        <Text style={styles.headerSub}>
          {active.length} active · {completed.length} completed
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {showForm ? (
          state.habits.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🌱</Text>
              <Text style={styles.emptyText}>Add a habit first</Text>
              <Text style={styles.emptySub}>
                Create a habit on the Today tab before starting a challenge.
              </Text>
            </View>
          ) : (
            <NewChallengeForm onDismiss={() => setShowForm(false)} />
          )
        ) : (
          <>
            {active.length === 0 && completed.length === 0 && failed.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>🏆</Text>
                <Text style={styles.emptyText}>No challenges yet</Text>
                <Text style={styles.emptySub}>
                  Challenge yourself to build a new habit streak!
                </Text>
              </View>
            ) : (
              <>
                {active.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Active</Text>
                    {active.map(c => (
                      <ActiveChallengeCard key={c.id} challenge={c} />
                    ))}
                  </View>
                )}
                {completed.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Completed 🏆</Text>
                    {completed.map(c => (
                      <ActiveChallengeCard key={c.id} challenge={c} />
                    ))}
                  </View>
                )}
                {failed.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Ended</Text>
                    {failed.map(c => (
                      <FailedChallengeCard key={c.id} challenge={c} />
                    ))}
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>

      {!showForm && (
        <Pressable
          style={[styles.fab, { bottom: insets.bottom + 80 }]}
          onPress={() => {
            setShowForm(true);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Text style={styles.fabText}>+ New Challenge</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: { padding: SPACING.lg, paddingBottom: SPACING.lg, gap: 4 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: COLORS.white },
  headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.75)' },
  content: { padding: SPACING.md, paddingBottom: 120, gap: SPACING.md },

  section: { gap: SPACING.sm },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },

  // Challenge card
  challengeCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  challengeCardDone: { borderWidth: 1.5, borderColor: COLORS.gold },
  challengeCardFailed: {
    flexDirection: 'row',
    alignItems: 'center',
    opacity: 0.6,
  },
  completedBanner: {
    marginHorizontal: -SPACING.md,
    marginTop: -SPACING.md,
    padding: SPACING.sm,
    alignItems: 'center',
    marginBottom: 0,
  },
  completedBannerText: { color: COLORS.white, fontWeight: '800', fontSize: 14 },

  challengeCardHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  challengeHabitEmoji: { fontSize: 30 },
  challengeName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  challengeMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },

  daysLeftBadge: { alignItems: 'center', backgroundColor: COLORS.purpleLight, borderRadius: RADIUS.sm, paddingHorizontal: SPACING.sm, paddingVertical: 4 },
  daysLeftNum: { fontSize: 20, fontWeight: '800', color: COLORS.purple },
  daysLeftLabel: { fontSize: 10, color: COLORS.purple, fontWeight: '600' },

  challengeProgressRow: { flexDirection: 'row', justifyContent: 'space-between' },
  challengeProgressText: { fontSize: 13, color: COLORS.textMuted },
  challengeProgressPct: { fontSize: 13, fontWeight: '700', color: COLORS.text },

  progressTrack: { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },

  dayDots: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.border },
  dayDotDone: { backgroundColor: COLORS.purple },
  dayDotToday: { borderWidth: 2, borderColor: COLORS.purple },
  dayDotFuture: { backgroundColor: COLORS.border, opacity: 0.4 },
  dayDotComplete: { backgroundColor: COLORS.gold },

  failedIcon: { fontSize: 24 },
  failedName: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted, flex: 1 },
  failedSub: { fontSize: 12, color: COLORS.textMuted },

  // Form
  form: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  formTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  formLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
    marginBottom: -SPACING.xs,
  },
  habitPicker: { gap: SPACING.sm },
  habitOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  habitOptionSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  habitOptionEmoji: { fontSize: 22 },
  habitOptionName: { fontSize: 15, fontWeight: '600', color: COLORS.textMuted, flex: 1 },
  habitOptionNameSelected: { color: COLORS.purple },

  durationPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  durationOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  durationOptionSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  durationEmoji: { fontSize: 16 },
  durationLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  durationLabelSelected: { color: COLORS.purple },

  formActions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xs },
  cancelBtn: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  cancelBtnText: { fontWeight: '700', color: COLORS.textMuted },
  saveBtn: {
    flex: 2,
    backgroundColor: COLORS.purple,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },

  // FAB
  fab: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    backgroundColor: COLORS.purple,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    shadowColor: COLORS.purple,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 6,
  },
  fabText: { color: COLORS.white, fontWeight: '700', fontSize: 16 },

  // Empty state
  emptyState: { padding: SPACING.xl, alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.lg },
  emptyEmoji: { fontSize: 56 },
  emptyText: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  emptySub: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20 },
});
