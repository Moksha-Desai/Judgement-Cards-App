import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Final } from './src/Final';
import { Home } from './src/Home';
import { Lobby } from './src/Lobby';
import { Table, TRICK_MS } from './src/Table';
import { colors, styles } from './src/ui';
import { useRoom } from './src/useRoom';

export default function App() {
  const room = useRoom();
  const { view } = room;
  // Let everyone see the last trick before the final ranking appears.
  const over = view?.phase === 'over';
  const [showFinal, setShowFinal] = useState(false);
  useEffect(() => {
    if (!over) return setShowFinal(false);
    const timer = setTimeout(() => setShowFinal(true), TRICK_MS);
    return () => clearTimeout(timer);
  }, [over]);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.felt }}>
        <StatusBar style="light" />
        {!room.online && <Text style={[styles.muted, { color: colors.gold }]}>Connecting…</Text>}
        {!!room.error && <Text style={[styles.muted, { color: colors.gold }]}>{room.error}</Text>}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
            {!view ? (
              <Home room={room} />
            ) : view.phase === 'lobby' ? (
              <Lobby room={room} view={view} />
            ) : over && showFinal ? (
              <Final room={room} view={view} />
            ) : (
              <Table room={room} view={view} />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
