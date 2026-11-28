import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export function Screen({ children, safe = true, style, contentStyle }) {
  const { colors } = useTheme();
  const Container = safe ? SafeAreaView : View;
  return (
    <Container style={[styles.container, { backgroundColor: colors.background }, style]}>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </Container>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 }, content: { flex: 1 }});
