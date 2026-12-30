import { BodoniModa_600SemiBold, useFonts } from '@expo-google-fonts/bodoni-moda';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Final } from './src/Final';
import { Home } from './src/Home';
import { Lobby } from './src/Lobby';
import { Notices } from './src/Presence';
import { Scene } from './src/Scene';
import { Table, ROUND_MS } from './src/Table';
import { colors, styles, Text } from './src/ui';
import { useRoom } from './src/useRoom';

export default function App() {
  const room = useRoom();
  const { view } = room;
  // Let everyone see the last trick before the final ranking appears.
  const over = view?.phase === 'over';
  const [showFinal, setShowFinal] = useState(false);
  useEffect(() => {
    if (!over) return setShowFinal(false);
    const timer = setTimeout(() => setShowFinal(true), ROUND_MS);
    return () => clearTimeout(timer);
  }, [over]);
  const [fonts, fontError] = useFonts({ BodoniModa_600SemiBold });
  if (!fonts && !fontError) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return (
    <SafeAreaProvider>
     <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Scene />
      <SafeAreaView style={{ flex: 1 }}>
        <StatusBar style="light" />
        {!room.online && <Text style={[styles.muted, { color: colors.accent }]}>{view ? 'You lost connection. Getting you back to your seat…' : 'Connecting…'}</Text>}
        {!!room.error && <Text style={{ backgroundColor: colors.red, color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center', padding: 10, marginHorizontal: 16, borderRadius: 12, overflow: 'hidden' }}>{room.error}</Text>}
        {view && <Notices view={view} />}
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
     </View>
    </SafeAreaProvider>
  );
}
