import { useStore } from '@/src/store';
import { COLORS, RADIUS, SPACING } from '@/src/theme';
import { Habit } from '@/src/types';
import { today } from '@/src/utils/date';
import * as Haptics from 'expo-haptics';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const EMOJIS = ['🏃', '📚', '💧', '🧘', '💪', '🥗', '😴', '🎯', '✍️', '🎵', '🌿', '🏋️', '🚴', '🧠', '🌅', '🙏'];

export default function NewHabitScreen() {
  const { dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏃');
  const [type, setType] = useState<'daily' | 'volume'>('daily');
  const [volumeTarget, setVolumeTarget] = useState('4');

  const save = () => {
    if (!name.trim()) return;
    const habit: Habit = {
      id: Date.now().toString(),
      name: name.trim(),
      emoji,
      type,
      volumeTarget: type === 'volume' ? Math.max(1, parseInt(volumeTarget) || 4) : 1,
      streak: 0,
      longestStreak: 0,
      createdAt: today(),
      logs: [],
    };
    dispatch({ type: 'ADD_HABIT', habit });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.handle} />

      <View style={styles.headerRow}>
        <Text style={styles.title}>New Habit</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.closeBtn}>✕</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>PICK AN EMOJI</Text>
        <View style={styles.emojiGrid}>
          {EMOJIS.map(e => (
            <Pressable
              key={e}
              style={[styles.emojiBtn, emoji === e && styles.emojiBtnSelected]}
              onPress={() => {
                setEmoji(e);
                Haptics.selectionAsync();
              }}
            >
              <Text style={styles.emojiText}>{e}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>HABIT NAME</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Morning run, Read 20 pages..."
          placeholderTextColor={COLORS.textMuted}
          value={name}
          onChangeText={setName}
          returnKeyType="done"
          autoFocus
        />

        <Text style={styles.label}>TYPE</Text>
        <View style={styles.typeRow}>
          {(['daily', 'volume'] as const).map(t => (
            <Pressable
              key={t}
              style={[styles.typeBtn, type === t && styles.typeBtnSelected]}
              onPress={() => {
                setType(t);
                Haptics.selectionAsync();
              }}
            >
              <Text style={[styles.typeBtnIcon, type === t && styles.typeBtnIconSelected]}>
                {t === 'daily' ? '✓' : '🔢'}
              </Text>
              <Text style={[styles.typeBtnLabel, type === t && styles.typeBtnLabelSelected]}>
                {t === 'daily' ? 'Once a day' : 'Volume goal'}
              </Text>
              <Text style={[styles.typeBtnSub, type === t && styles.typeBtnSubSelected]}>
                {t === 'daily' ? 'Single check-off' : 'Tap multiple times'}
              </Text>
            </Pressable>
          ))}
        </View>

        {type === 'volume' && (
          <>
            <Text style={styles.label}>DAILY TARGET (times per day)</Text>
            <TextInput
              style={[styles.input, { textAlign: 'center', fontSize: 22, fontWeight: '700' }]}
              value={volumeTarget}
              onChangeText={setVolumeTarget}
              keyboardType="numeric"
              maxLength={3}
            />
          </>
        )}

        <Pressable
          style={[styles.saveBtn, !name.trim() && styles.saveBtnDisabled]}
          onPress={save}
          disabled={!name.trim()}
        >
          <Text style={styles.saveBtnText}>Add Habit</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  closeBtn: { fontSize: 18, color: COLORS.textMuted, fontWeight: '600' },

  form: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: SPACING.xl },

  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
    marginBottom: -SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  emojiBtn: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  emojiBtnSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  emojiText: { fontSize: 26 },

  typeRow: { flexDirection: 'row', gap: SPACING.sm },
  typeBtn: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bg,
    borderWidth: 2,
    borderColor: COLORS.border,
    gap: 2,
    alignItems: 'center',
  },
  typeBtnSelected: { borderColor: COLORS.purple, backgroundColor: COLORS.purpleLight },
  typeBtnIcon: { fontSize: 22 },
  typeBtnIconSelected: {},
  typeBtnLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted, textAlign: 'center' },
  typeBtnLabelSelected: { color: COLORS.purple },
  typeBtnSub: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  typeBtnSubSelected: { color: COLORS.purpleMid },

  saveBtn: {
    backgroundColor: COLORS.purple,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  saveBtnDisabled: { opacity: 0.4 },
  saveBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 17 },
});
