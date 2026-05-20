import { useStore } from '@/src/store';
import { COLORS, RADIUS, SPACING } from '@/src/theme';
import { Challenge, Habit } from '@/src/types';
import { today } from '@/src/utils/date';
import {
  requestNotificationPermissions,
  scheduleDailyReminders,
} from '@/src/utils/notifications';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const HABIT_EMOJIS = ['🏃', '📚', '💧', '🧘', '💪', '🥗', '😴', '🎯', '✍️', '🎵', '🌿', '🏋️'];

const CHALLENGE_OPTIONS = [
  { days: 3, label: '3-Day Sprint', sub: 'Perfect for beginners', emoji: '⚡' },
  { days: 7, label: '7-Day Week', sub: 'Build real momentum', emoji: '🚀' },
  { days: 21, label: '21-Day Habit', sub: 'The science-backed benchmark', emoji: '🏆' },
];

export default function Onboarding() {
  const { dispatch } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [habitName, setHabitName] = useState('');
  const [habitEmoji, setHabitEmoji] = useState('🏃');
  const [habitType, setHabitType] = useState<'daily' | 'volume'>('daily');
  const [volumeTarget, setVolumeTarget] = useState('4');
  const [challengeDays, setChallengeDays] = useState(3);
  const [notifEnabled, setNotifEnabled] = useState(true);

  const advance = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep(s => s + 1);
  };

  const finish = async () => {
    const habit: Habit = {
      id: Date.now().toString(),
      name: habitName.trim(),
      emoji: habitEmoji,
      type: habitType,
      volumeTarget: habitType === 'volume' ? Math.max(1, parseInt(volumeTarget) || 4) : 1,
      streak: 0,
      longestStreak: 0,
      createdAt: today(),
      logs: [],
    };

    const challenge: Challenge = {
      id: (Date.now() + 1).toString(),
      name: `${challengeDays}-Day ${habit.name} Challenge`,
      habitId: habit.id,
      durationDays: challengeDays,
      startDate: today(),
      status: 'active',
    };

    dispatch({ type: 'ADD_HABIT', habit });
    dispatch({ type: 'ADD_CHALLENGE', challenge });
    dispatch({
      type: 'COMPLETE_ONBOARDING',
      userName: name.trim() || 'friend',
      notificationTime: '08:00',
    });

    if (notifEnabled) {
      const granted = await requestNotificationPermissions();
      if (granted) await scheduleDailyReminders('08:00');
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace('/(tabs)');
  };

  return (
    <LinearGradient colors={[COLORS.purpleDark, COLORS.purple, '#9B7ED4']} style={styles.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 0 && (
            <View style={styles.step}>
              <Text style={styles.bigEmoji}>🌟</Text>
              <Text style={styles.title}>Welcome to{'\n'}Habit</Text>
              <Text style={styles.subtitle}>
                Build streaks. Take on challenges.{'\n'}Become your best self.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="What's your name?"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={name}
                onChangeText={setName}
                autoFocus
                returnKeyType="next"
                onSubmitEditing={() => name.trim() && advance()}
              />
              <Pressable
                style={[styles.btn, !name.trim() && styles.btnDisabled]}
                onPress={advance}
                disabled={!name.trim()}
              >
                <Text style={styles.btnText}>Let's Go →</Text>
              </Pressable>
            </View>
          )}

          {step === 1 && (
            <View style={styles.step}>
              <Text style={styles.bigEmoji}>✨</Text>
              <Text style={styles.title}>Your First Habit</Text>
              <Text style={styles.subtitle}>What do you want to build,{'\n'}{name}?</Text>

              <View style={styles.emojiGrid}>
                {HABIT_EMOJIS.map(e => (
                  <Pressable
                    key={e}
                    style={[styles.emojiBtn, habitEmoji === e && styles.emojiBtnActive]}
                    onPress={() => {
                      setHabitEmoji(e);
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text style={styles.emojiText}>{e}</Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Habit name (e.g. Morning run)"
                placeholderTextColor="rgba(255,255,255,0.5)"
                value={habitName}
                onChangeText={setHabitName}
                returnKeyType="next"
              />

              <Text style={styles.sectionLabel}>HABIT TYPE</Text>
              <View style={styles.typeRow}>
                {(['daily', 'volume'] as const).map(t => (
                  <Pressable
                    key={t}
                    style={[styles.typeBtn, habitType === t && styles.typeBtnActive]}
                    onPress={() => {
                      setHabitType(t);
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text style={[styles.typeBtnText, habitType === t && styles.typeBtnTextActive]}>
                      {t === 'daily' ? '✓  Once a day' : '🔢  Volume goal'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {habitType === 'volume' && (
                <>
                  <Text style={styles.sectionLabel}>DAILY TARGET (times)</Text>
                  <TextInput
                    style={[styles.input, { textAlign: 'center' }]}
                    value={volumeTarget}
                    onChangeText={setVolumeTarget}
                    keyboardType="numeric"
                    maxLength={3}
                  />
                </>
              )}

              <Pressable
                style={[styles.btn, !habitName.trim() && styles.btnDisabled]}
                onPress={advance}
                disabled={!habitName.trim()}
              >
                <Text style={styles.btnText}>Next →</Text>
              </Pressable>
            </View>
          )}

          {step === 2 && (
            <View style={styles.step}>
              <Text style={styles.bigEmoji}>🏆</Text>
              <Text style={styles.title}>Start a Challenge</Text>
              <Text style={styles.subtitle}>
                Lock in your {habitEmoji} {habitName} habit{'\n'}with an instant challenge.
              </Text>

              {CHALLENGE_OPTIONS.map(opt => (
                <Pressable
                  key={opt.days}
                  style={[styles.challengeCard, challengeDays === opt.days && styles.challengeCardActive]}
                  onPress={() => {
                    setChallengeDays(opt.days);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={styles.challengeEmoji}>{opt.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.challengeLabel}>{opt.label}</Text>
                    <Text style={styles.challengeSub}>{opt.sub}</Text>
                  </View>
                  {challengeDays === opt.days && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </Pressable>
              ))}

              <Pressable
                style={[styles.notifRow]}
                onPress={() => {
                  setNotifEnabled(v => !v);
                  Haptics.selectionAsync();
                }}
              >
                <Text style={styles.notifText}>🔔  Daily reminders at 8:00 AM</Text>
                <View style={[styles.toggle, notifEnabled && styles.toggleOn]}>
                  <View style={[styles.toggleThumb, notifEnabled && styles.toggleThumbOn]} />
                </View>
              </Pressable>

              <Pressable style={styles.btn} onPress={finish}>
                <Text style={styles.btnText}>Start My Challenge 🚀</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.dots}>
        {[0, 1, 2].map(i => (
          <View key={i} style={[styles.dot, step === i && styles.dotActive]} />
        ))}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, padding: SPACING.lg, paddingTop: 80, paddingBottom: 100 },
  step: { gap: SPACING.md },
  bigEmoji: { fontSize: 72, textAlign: 'center' },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
    lineHeight: 44,
  },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 24 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 1,
    marginTop: SPACING.xs,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: 16,
    color: COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    justifyContent: 'center',
  },
  emojiBtn: {
    width: 54,
    height: 54,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emojiBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderColor: COLORS.white,
  },
  emojiText: { fontSize: 26 },
  typeRow: { flexDirection: 'row', gap: SPACING.sm },
  typeBtn: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  typeBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderColor: COLORS.white,
  },
  typeBtnText: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  typeBtnTextActive: { color: COLORS.white },
  challengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 2,
    borderColor: 'transparent',
    gap: SPACING.md,
  },
  challengeCardActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderColor: COLORS.white,
  },
  challengeEmoji: { fontSize: 28 },
  challengeLabel: { fontSize: 17, fontWeight: '700', color: COLORS.white },
  challengeSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  checkmark: { fontSize: 18, color: COLORS.white, fontWeight: '700' },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  notifText: { flex: 1, color: COLORS.white, fontSize: 15, fontWeight: '500' },
  toggle: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.3)',
    padding: 3,
    justifyContent: 'center',
  },
  toggleOn: { backgroundColor: COLORS.green },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    alignSelf: 'flex-start',
  },
  toggleThumbOn: { alignSelf: 'flex-end' },
  btn: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: COLORS.purple, fontSize: 17, fontWeight: '800' },
  dots: {
    position: 'absolute',
    bottom: 44,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)' },
  dotActive: { backgroundColor: COLORS.white, width: 24 },
});
