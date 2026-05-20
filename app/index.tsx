import { useStore } from '@/src/store';
import { COLORS } from '@/src/theme';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  const { state } = useStore();

  if (!state.loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={COLORS.purple} size="large" />
      </View>
    );
  }

  return <Redirect href={state.onboardingDone ? '/(tabs)' : '/onboarding'} />;
}
