import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Button, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';

type Technicien = { id: number; nom: string; specialite: string };

export default function Techniciens() {
  const db = useSQLiteContext();
  const [nom, setNom] = useState('');
  const [specialite, setSpecialite] = useState('');
  const [liste, setListe] = useState<Technicien[]>([]);

  async function charger() {
    const resultat = await db.getAllAsync<Technicien>(
      'SELECT * FROM techniciens ORDER BY nom'
    );
    setListe(resultat);
  }

  async function ajouter() {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom est obligatoire');
      return;
    }
    await db.runAsync(
      'INSERT INTO techniciens (nom, specialite) VALUES (?, ?)',
      nom.trim(),
      specialite.trim()
    );
    setNom('');
    setSpecialite('');
    await charger();
  }

  useEffect(() => {
    charger();
  }, []);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Techniciens' }} />
      <TextInput style={styles.champ} placeholder="Nom" value={nom} onChangeText={setNom} />
      <TextInput
        style={styles.champ}
        placeholder="Spécialité (Réseau, Matériel)"
        value={specialite}
        onChangeText={setSpecialite}
      />
      <Button title="Ajouter" onPress={ajouter} />
      <FlatList
        data={liste}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Text style={styles.ligne}>
            {item.nom} - {item.specialite}
          </Text>
        )}
        ListEmptyComponent={<Text>Aucun technicien</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, gap: 10 },
  champ: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 10 },
  ligne: { paddingVertical: 12, fontSize: 16, borderBottomWidth: 1, borderColor: '#ddd' },
});