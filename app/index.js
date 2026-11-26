import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/theme';

export default function IndexScreen() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();

  if (loading) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} /></View>;
  }

  return <Redirect href={user ? '/(tabs)' : '/(auth)/login'} />;
}
