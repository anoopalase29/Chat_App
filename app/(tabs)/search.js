import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Search } from 'lucide-react-native';
import { Avatar, EmptyState, InputField, LoadingView, Screen } from '../../src/components';
import { useAuth } from '../../src/context/AuthContext';
import { getOrCreateConversation } from '../../src/services/chatService';
import { searchUsers } from '../../src/services/userService';
import { useTheme } from '../../src/theme';
import { fontWeight, radius, spacing, typography } from '../../src/theme/tokens';

function UserRow({ item, starting, disabled, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Start a conversation with ${item.name}`}
      accessibilityState={{ disabled, busy: starting }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.userRow, { backgroundColor: colors.surface, opacity: pressed ? 0.78 : disabled ? 0.56 : 1 }]}
    >
      <Avatar name={item.name} uri={item.photoURL} size={50} />
      <View style={styles.userInfo}>
        <Text numberOfLines={1} style={[styles.userName, { color: colors.text }]}>{item.name}</Text>
        <Text numberOfLines={1} style={[styles.userEmail, { color: colors.textSecondary }]}>{item.email}</Text>
      </View>
      <View style={[styles.startIcon, { backgroundColor: colors.input }]}>
        {starting ? <ActivityIndicator size="small" color={colors.primary} /> : <ArrowRight size={18} color={colors.primary} />}
      </View>
    </Pressable>
  );
}

export default function SearchScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [startingId, setStartingId] = useState('');
  const normalizedSearch = useMemo(() => searchTerm.trim().toLowerCase(), [searchTerm]);

  useEffect(() => {
    let active = true;
    setError('');
    if (normalizedSearch.length < 2) {
      setUsers([]);
      setSearching(false);
      return () => { active = false; };
    }

    setUsers([]);
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const matches = await searchUsers(normalizedSearch, user.uid);
        if (active) setUsers(matches);
      } catch (searchError) {
        if (active) setError(searchError?.message || 'Could not search for people. Check your connection and retry.');
      } finally {
        if (active) setSearching(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [normalizedSearch, retryCount, user.uid]);

  async function openConversation(person) {
    setStartingId(person.uid);
    try {
      const { chatId } = await getOrCreateConversation(user, person);
      router.push({ pathname: '/chat/[chatId]', params: { chatId } });
    } catch (startError) {
      Alert.alert('Could not start the conversation', startError?.message || 'Check your connection and try again.');
    } finally {
      setStartingId('');
    }
  }

  const listHeader = (
    <View>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>DISCOVER</Text>
      <Text style={[styles.heading, { color: colors.text }]}>Find your people</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>Search by name or email to start a private conversation.</Text>
      <InputField
        value={searchTerm}
        onChangeText={setSearchTerm}
        placeholder="Search people"
        leftIcon={Search}
        autoCapitalize="none"
        autoComplete="off"
        returnKeyType="search"
        style={styles.searchInput}
      />
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Type at least two characters. Your own profile is hidden from results.</Text>
      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.surface, borderColor: colors.error }]}>
          <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.error }]}>{error}</Text>
          <Pressable accessibilityRole="button" onPress={() => setRetryCount((count) => count + 1)} style={styles.retry}>
            <Text style={{ color: colors.primary, fontWeight: fontWeight.bold }}>Retry search</Text>
          </Pressable>
        </View>
      ) : null}
      {users.length > 0 ? <Text style={[styles.resultsLabel, { color: colors.textSecondary }]}>PEOPLE</Text> : null}
    </View>
  );

  let emptyContent = null;
  if (searching) emptyContent = <LoadingView label="Searching people…" fullScreen={false} />;
  else if (error) emptyContent = null;
  else if (normalizedSearch.length < 2) emptyContent = <EmptyState title="Meet someone new" description="Search for a friend by their name or email address." />;
  else if (users.length === 0) emptyContent = <EmptyState title="No people found" description="Try a different name or email. Check the spelling and search again." />;

  return (
    <Screen safe={false}>
      <FlatList
        data={users}
        keyExtractor={(item) => item.uid}
        renderItem={({ item }) => <UserRow item={item} starting={startingId === item.uid} disabled={Boolean(startingId)} onPress={() => openConversation(item)} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyContent}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        contentContainerStyle={[styles.listContent, users.length === 0 && styles.emptyContent]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
  emptyContent: { flexGrow: 1 },
  eyebrow: { fontSize: typography.caption, fontWeight: fontWeight.bold, letterSpacing: 1.3, marginBottom: spacing.xs },
  heading: { fontSize: typography.display, fontWeight: fontWeight.heavy, letterSpacing: -1 },
  description: { fontSize: typography.body, lineHeight: 22, marginTop: spacing.xs, marginBottom: spacing.lg },
  searchInput: { marginBottom: 0 },
  hint: { fontSize: typography.caption, marginTop: spacing.xs, marginBottom: spacing.xl },
  resultsLabel: { fontSize: typography.caption, fontWeight: fontWeight.bold, letterSpacing: 1.1, marginBottom: spacing.sm },
  userRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  userInfo: { flex: 1, minWidth: 0 },
  userName: { fontSize: typography.body, fontWeight: fontWeight.semibold },
  userEmail: { fontSize: typography.footnote, marginTop: spacing.xs },
  startIcon: { width: 36, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  errorBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  errorText: { fontSize: typography.footnote, lineHeight: 19 },
  retry: { alignSelf: 'flex-start', paddingTop: spacing.md },
});
