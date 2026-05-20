import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Habit = {
  id: string;
  name: string;
  done: boolean;
  streak: number;
};

const SEED_HABITS: Habit[] = [
  { id: '1', name: 'Morning run', done: false, streak: 4 },
  { id: '2', name: 'Read 20 pages', done: false, streak: 7 },
  { id: '3', name: 'Drink 2L water', done: true, streak: 12 },
  { id: '4', name: 'Meditate 10 min', done: false, streak: 2 },
];

const TODAY = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

export default function App() {
  const [habits, setHabits] = useState<Habit[]>(SEED_HABITS);
  const [input, setInput] = useState('');

  const toggle = (id: string) =>
    setHabits(prev =>
      prev.map(h =>
        h.id === id
          ? { ...h, done: !h.done, streak: !h.done ? h.streak + 1 : Math.max(0, h.streak - 1) }
          : h
      )
    );

  const add = () => {
    const name = input.trim();
    if (!name) return;
    setHabits(prev => [
      ...prev,
      { id: Date.now().toString(), name, done: false, streak: 0 },
    ]);
    setInput('');
  };

  const remove = (id: string) =>
    setHabits(prev => prev.filter(h => h.id !== id));

  const done = habits.filter(h => h.done).length;
  const progress = habits.length ? done / habits.length : 0;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerDate}>{TODAY}</Text>
        <Text style={styles.headerTitle}>My Habits</Text>
        <Text style={styles.headerSub}>
          {done} / {habits.length} completed
        </Text>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </View>

      {/* List */}
      <FlatList
        data={habits}
        keyExtractor={h => h.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => toggle(item.id)}>
            <View style={[styles.check, item.done && styles.checkDone]}>
              {item.done && <Text style={styles.checkMark}>✓</Text>}
            </View>
            <Text style={[styles.habitName, item.done && styles.habitDone]}>
              {item.name}
            </Text>
            <View style={styles.right}>
              <Text style={styles.streak}>🔥 {item.streak}</Text>
              <Pressable onPress={() => remove(item.id)} hitSlop={12}>
                <Text style={styles.del}>✕</Text>
              </Pressable>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No habits yet — add one below!</Text>
        }
      />

      {/* Add input */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="New habit..."
          placeholderTextColor="#aaa"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={add}
          returnKeyType="done"
        />
        <Pressable style={styles.addBtn} onPress={add}>
          <Text style={styles.addBtnText}>Add</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const PURPLE = '#7C5CBF';
const PURPLE_LIGHT = '#EDE8F7';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F4F9' },

  // Header
  header: {
    backgroundColor: PURPLE,
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerDate: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginBottom: 4 },
  headerTitle: { color: '#fff', fontSize: 28, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 4 },
  progressTrack: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 3,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: '#fff',
    borderRadius: 3,
  },

  // List
  list: { padding: 16, gap: 10 },
  empty: { textAlign: 'center', color: '#aaa', marginTop: 40, fontSize: 15 },

  // Card
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: PURPLE, borderColor: PURPLE },
  checkMark: { color: '#fff', fontSize: 13, fontWeight: '700' },
  habitName: { flex: 1, fontSize: 16, color: '#222' },
  habitDone: { color: '#aaa', textDecorationLine: 'line-through' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streak: { fontSize: 13, color: '#666' },
  del: { fontSize: 14, color: '#ccc' },

  // Input row
  inputRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: PURPLE_LIGHT,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#222',
  },
  addBtn: {
    backgroundColor: PURPLE,
    borderRadius: 10,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
