import * as Contacts from 'expo-contacts';
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Button, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type Technicien = { id: number; nom: string; specialite: string | null; telephone: string | null };
type Contact = { id?: string; name?: string; phoneNumbers?: { number?: string }[] };

export default function Techniciens() {
  const db = useSQLiteContext();
  const [nom, setNom] = useState('');
  const [specialite, setSpecialite] = useState('');
  const [telephone, setTelephone] = useState('');
  const [liste, setListe] = useState<Technicien[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [modal, setModal] = useState(false);

  async function charger() {
    setListe(await db.getAllAsync<Technicien>('SELECT * FROM techniciens ORDER BY nom'));
  }

  async function ajouter() {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom est obligatoire');
      return;
    }
    await db.runAsync(
      'INSERT INTO techniciens (nom, specialite, telephone) VALUES (?, ?, ?)',
      nom.trim(), specialite.trim(), telephone.trim()
    );
    setNom('');
    setSpecialite('');
    setTelephone('');
    await charger();
  }

  async function ouvrirContacts() {
    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', "Autorise l'accès aux contacts pour importer un technicien.");
      return;
    }
    const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.PhoneNumbers] });
    setContacts((data as Contact[]).filter((c) => c.name));
    setModal(true);
  }

  function choisir(c: Contact) {
    setNom(c.name ?? '');
    setTelephone(c.phoneNumbers?.[0]?.number ?? '');
    setModal(false);
  }

  useEffect(() => {
    charger();
  }, []);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Techniciens' }} />
      <Button title="Importer depuis mes contacts" onPress={ouvrirContacts} />
      <TextInput style={styles.champ} placeholder="Nom" value={nom} onChangeText={setNom} />
      <TextInput style={styles.champ} placeholder="Téléphone" value={telephone} onChangeText={setTelephone} />
      <TextInput style={styles.champ} placeholder="Spécialité (Réseau, Matériel)" value={specialite} onChangeText={setSpecialite} />
      <Button title="Ajouter" onPress={ajouter} />
      <FlatList
        data={liste}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Text style={styles.ligne}>
            {item.nom} - {item.specialite || '-'} - {item.telephone || '-'}
          </Text>
        )}
        ListEmptyComponent={<Text>Aucun technicien</Text>}
      />
      <Modal visible={modal} animationType="slide" onRequestClose={() => setModal(false)}>
        <View style={styles.page}>
          <Text style={styles.titre}>Choisis un contact</Text>
          <FlatList
            data={contacts}
            keyExtractor={(c, i) => c.id ?? String(i)}
            renderItem={({ item }) => (
              <Pressable onPress={() => choisir(item)}>
                <Text style={styles.ligne}>
                  {item.name} {item.phoneNumbers?.[0]?.number ? `(${item.phoneNumbers[0].number})` : ''}
                </Text>
              </Pressable>
            )}
          />
          <Button title="Fermer" color="gray" onPress={() => setModal(false)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, gap: 10 },
  titre: { fontSize: 18, fontWeight: 'bold' },
  champ: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 10 },
  ligne: { paddingVertical: 12, fontSize: 16, borderBottomWidth: 1, borderColor: '#ddd' },
});