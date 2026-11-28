import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { fontWeight } from '../theme/tokens';

function makeInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '?';
}

export function Avatar({ name = '', uri, size = 52, online = false, accessibilityLabel }) {
  const { colors } = useTheme();
  const imageStyle = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View accessibilityLabel={accessibilityLabel || `${name || 'User'} avatar`} style={{ width: size, height: size }}>
      <View style={[styles.avatar, imageStyle, { backgroundColor: colors.input }]}>
        {uri ? (
          <Image source={{ uri }} style={imageStyle} resizeMode="cover" />
        ) : (
          <Text style={{ color: colors.primary, fontSize: size * 0.32, fontWeight: fontWeight.bold }}>{makeInitials(name)}</Text>
        )}
      </View>
      {online ? <View style={[styles.onlineDot, { borderColor: colors.surface, backgroundColor: colors.online }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  onlineDot: { position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
});
