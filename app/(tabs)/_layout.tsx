import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return <Tabs screenOptions={{ headerShown: false }}><Tabs.Screen name="index" options={{ title: 'Chats' }} /><Tabs.Screen name="search" options={{ title: 'Discover' }} /><Tabs.Screen name="profile" options={{ title: 'Profile' }} /></Tabs>;
}
