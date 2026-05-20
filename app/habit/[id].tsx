import { useStore } from '@/src/store';
import { COLORS, RADIUS, SPACING } from '@/src/theme';
import { Challenge } from '@/src/types';
import { dayLabel, last7Days, today } from '@/src/utils/date';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const EMOJIS = ['🏃', '📚', '💧', '🧘', '💪', '🥗', '😴', '🎯', '✍️', '🎵', '🌿', '🏋️', '🚴', '🧠', '🌅', '🙏'];

const CHALLENGE_DURATIONS = [
  { days: 3, label: '3-Day Sprint' },
  { days: 7, label: '7-Day Week' },
  { days: 21, label: '21-Day Habit' },
  { days: 30, label: '30-Day Month' },
];

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();

  const habit = state.habits.find(h => h.id === id);

  const [name, setName] = useState(habit?.name ?? '');
  const [emoji, setEmoji] = useState(habit?.emoji ?? '🏃');
  const [type, setType] = useState<'daily' | 'volume'>(habit?.type ?? 'daily');
  const [volumeTarget, setVolumeTarget] = useState(String(habit?.volumeTarget ?? 4));
  const [showChallenge, setShowChallenge] = useState(false);
  const [selectedDays, setSelectedDays] = useState(7);
  const [editing, setEditing] = useState(false);

  if (!habit) {
    return (
      <View style={styles.root}>
        <Text style={styles.notFound}>Habit not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backLink}>← Go back</Text>
        </Pressable>
      </View>
    );
  }

  const save = () => {
    if (!name.trim()) return;
    dispatch({
      type: 'UPDATE_HABIT',
      habit: {
        ...habit,
        name: name.trim(),
        emoji,
        type,
        volumeTarget: type === 'volume' ? Math.max(1, parseInt(volumeTarget) || 4) : 1,
      },
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setEditing(false);
  };

  const handleDelete = () => {
    Alert.alert('Delete Habit', `Delete "${habit.name}"? This will also remove any associated challenges.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          dispatch({ type: 'DELETE_HABIT', id: habit.id });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          router.back();
        },
      },
    ]);
  };

  const startChallenge = () => {
    const challenge: Challenge = {
      id: Date.now().toString(),
      name: `${selectedDays}-Day ${habit.name} Challenge`,
      habitId: habit.id,
      durationDays: selectedDays,
      startDate: today(),
      status: 'active',
    };
    dispatch({ type: 'ADD_CHALLENGE', challenge });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowChallenge(false);
    router.back();
  };

  const days7 = last7Days();
  const t = today();

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.handle} />
      <View style={styles.headerRow}>
        <Text style={styles.headerEmoji}>{emoji}</Text>
        <Text style={styles.title} numberOfLines={1}>{habit.name}</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.closeBtn}>✕</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>🔥 {habit.streak}</Text>
            <Text style={styles.statLabel}>Current</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>⭐ {habit.longestStreak}</Text>
            <Text style={styles.statLabel}>Best</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>📅 {habit.logs.length}</Text>
            <Text style={styles.statLabel}>Total days</Text>
          </View>
        </View>

        {/* Last 7 days */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Last 7 Days</Text>
          <View style={styles.week7}>
            {days7.map(date => {
              const log = habit.logs.find(l => l.date === date);
              const done = !!(log && log.count >= habit.volumeTarget);
              const isToday = date === t;
              return (
                <View key={date} style={styles.dayCol}>
                  <View style={[styles.dayDot, done && styles.dayDotDone, isToday && !done && styles.dayDotToday]} />
                  <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>{dayLabel(date)}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Edit form */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Edit Habit</Text>
            {!editing && (
              <Pressable onPress={() => setEditing(true)}>
                <Text style={styles.editLink}>Edit</Text>
              </Pressable>
            )}
          </View>

          {editing ? (
            <>
              <View style={styles.emojiGrid}>
                {EMOJIS.map(e => (
                  <Pressable
                    key={e}
                    style={[styles.emojiBtn, emoji === e && styles.emojiBtnSelected]}
                    onPress={() => setEmoji(e)}
                  >
                    <Text style={styles.emojiText}>{e}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Habit name"
                placeholderTextColor={COLORS.textMuted}
              />
              <View style={styles.typeRow}>
                {(['daily', 'volume'] as const).map(t => (
                  <Pressable
                    key={t}
                    style={[styles.typeBtn, type === t && styles.typeBtnSelected]}
                    onPress={() => setType(t)}
                  >
                    <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextSelected]}>
                      {t === 'daily' ? '✓ Once/day' : '🔢 Volume'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {type === 'volume' && (
                <TextInput
                  style={[styles.input, { textAlign: 'center', fontWeight: '700' }]}
                  value={volumeTarget}
                  onChangeText={setVolumeTarget}
                  keyboardType="numeric"
                  maxLength={3}
                />
              )}
              <View style={styles.editActions}>
                <Pressable style={styles.cancelBtn} onPress={() => setEditing(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.saveBtn} onPress={save}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.readonlyRow}>
              <Text style={styles.readonlyEmoji}>{habit.emoji}</Text>
              <View>
                <Text style={styles.readonlyName}>{habit.name}</Text>
                <Text style={styles.readonlyType}>
                  {habit.type === 'daily'
                    ? 'Once a day'
                    : `Volume goal: ${habit.volumeTarget}×/day`}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Start challenge */}
        {!showChallenge ? (
          <Pressable
            style={styles.challengeBtn}
            onPress={() => {
              setShowChallenge(true);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Text style={styles.challengeBtnText}>🏆 Start a Challenge</Text>
          </Pressable>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Choose Duration</Text>
            <View style={styles.durationGrid}>
              {CHALLENGE_DURATIONS.map(opt => (
                <Pressable
                  key={opt.days}
                  style={[styles.durationBtn, selectedDays === opt.days && styles.durationBtnSelected]}
                  onPress={() => {
                    setSelectedDays(opt.days);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[styles.durationBtnText, selectedDays === opt.days && styles.durationBtnTextSelected]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.editActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setShowChallenge(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={startChallenge}>
                <Text style={styles.saveBtnText}>Start 🚀</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Delete */}
        <Pressable style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>Delete Habit</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.card },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  headerEmoji: { fontSize: 28 },
  title: { flex: 1, fontSize: 20, fontWeight: '800', color: COLORS.text },
  closeBtn: { fontSize: 18, color: COLORS.textMuted },

  content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: SPACING.xxl },

  // Stats
  statsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textMuted },
  statDivider: { width: 1, backgroundColor: COLORS.border },

  // Section
  section: { gap: SPACING.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  editLink: { fontSize: 14, color: COLORS.purple, fontWeight: '600' },

  // Last 7 days
  week7: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: 6 },
  dayDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.border },
  dayDotDone: { backgroundColor: COLORS.purple },
  dayDotToday: { borderWidth: 2, borderColor: COLORS.purple },
  dayLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600' },
  dayLabelToday: { color: COLORS.purple },

  // Readonly display
  readonlyRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  readonlyEmoji: { fontSize: 36 },
  readonlyName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  readonlyType: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },

  // Emoji grid
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emojiBtnSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  emojiText: { fontSize: 22 },

  // Input
  input: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },

  // Type
  typeRow: { flexDirection: 'row', gap: SPACING.sm },
  typeBtn: {
    flex: 1,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  typeBtnSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  typeBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  typeBtnTextSelected: { color: COLORS.purple },

  // Edit actions
  editActions: { flexDirection: 'row', gap: SPACING.sm },
  cancelBtn: {
    flex: 1,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  cancelBtnText: { color: COLORS.textMuted, fontWeight: '600' },
  saveBtn: {
    flex: 2,
    backgroundColor: COLORS.purple,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  saveBtnText: { color: COLORS.white, fontWeight: '700' },

  // Challenge
  challengeBtn: {
    borderWidth: 2,
    borderColor: COLORS.gold,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    backgroundColor: '#FFF9EE',
  },
  challengeBtnText: { fontSize: 16, fontWeight: '700', color: '#B8750A' },

  durationGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  durationBtn: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  durationBtnSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  durationBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  durationBtnTextSelected: { color: COLORS.purple },

  // Delete
  deleteBtn: {
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: '#FFD5D5',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    marginTop: SPACING.md,
  },
  deleteBtnText: { color: COLORS.red, fontWeight: '700' },

  // Not found
  notFound: { fontSize: 18, color: COLORS.textMuted, textAlign: 'center', marginTop: 100 },
  backLink: { fontSize: 15, color: COLORS.purple, textAlign: 'center', marginTop: 16 },
});
