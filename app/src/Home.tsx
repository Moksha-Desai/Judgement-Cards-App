import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button, colors, styles } from './ui';
import type { Room } from './useRoom';

export function Home({ room }: { room: Room }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const ready = room.online && name.trim().length > 0;
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>The Judgement Table</Text>
      <Text style={styles.muted}>Bid your tricks. Win exactly that many.</Text>
      <TextInput style={styles.input} placeholder="Your name" placeholderTextColor="#777" maxLength={14} value={name} onChangeText={setName} />
      <Button title="Create room" disabled={!ready} onPress={() => room.send({ t: 'create', name })} />
      <Text style={[styles.muted, { color: colors.gold }]}>or join a friend</Text>
      <TextInput style={styles.input} placeholder="6-digit room code" placeholderTextColor="#777" keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} />
      <Button title="Join room" disabled={!ready || code.length !== 6} onPress={() => room.send({ t: 'join', name, code })} />
    </View>
  );
}
