import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Button, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type Equipement = {
  id: number;
  nom: string;
  type: string;
  localisation: string | null;
  adresse_ip: string | null;
  date_installation: string | null;
};

const TYPES = ['Routeur', 'Switch', 'PC'];

export default function Equipements() {
  const db = useSQLiteContext();
  const [liste, setListe] = useState<Equipement[]>([]);
  const [editId, setEditId] = useState<number | null>(null);
  const [nom, setNom] = useState('');
  const [type, setType] = useState('Routeur');
  const [localisation, setLocalisation] = useState('');
  const [ip, setIp] = useState('');
  const [date, setDate] = useState('');

  async function charger() {
    setListe(await db.getAllAsync<Equipement>('SELECT * FROM equipements ORDER BY nom'));
  }

  function vider() {
    setEditId(null);
    setNom('');
    setType('Routeur');
    setLocalisation('');
    setIp('');
    setDate('');
  }

  async function enregistrer() {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom est obligatoire');
      return;
    }
    const dateInstall = date.trim() || new Date().toISOString().slice(0, 10);
    if (editId === null) {
      await db.runAsync(
        'INSERT INTO equipements (nom, type, localisation, adresse_ip, date_installation) VALUES (?, ?, ?, ?, ?)',
        nom.trim(), type, localisation.trim(), ip.trim(), dateInstall
      );
    } else {
      await db.runAsync(
        'UPDATE equipements SET nom = ?, type = ?, localisation = ?, adresse_ip = ?, date_installation = ? WHERE id = ?',
        nom.trim(), type, localisation.trim(), ip.trim(), dateInstall, editId
      );
    }
    vider();
    await charger();
  }

  function modifier(e: Equipement) {
    setEditId(e.id);
    setNom(e.nom);
    setType(e.type);
    setLocalisation(e.localisation ?? '');
    setIp(e.adresse_ip ?? '');
    setDate(e.date_installation ?? '');
  }

  function supprimer(e: Equipement) {
    Alert.alert('Supprimer', `Supprimer ${e.nom} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await db.runAsync('DELETE FROM equipements WHERE id = ?', e.id);
          if (editId === e.id) vider();
          await charger();
        },
      },
    ]);
  }

  useEffect(() => {
    charger();
  }, []);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Équipements' }} />
      <FlatList
        data={liste}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.formulaire}>
            <Text style={styles.titre}>
              {editId === null ? 'Nouvel équipement' : 'Modifier l\'équipement'}
            </Text>
            <TextInput style={styles.champ} placeholder="Nom (ex: Cisco-R01)" value={nom} onChangeText={setNom} />
            <View style={styles.types}>
              {TYPES.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[styles.type, type === t && styles.typeActif]}
                >
                  <Text>{t}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={styles.champ} placeholder="Localisation (ex: Salle Serveur A)" value={localisation} onChangeText={setLocalisation} />
            <TextInput style={styles.champ} placeholder="Adresse IP (ex: 192.168.1.1)" value={ip} onChangeText={setIp} />
            <TextInput style={styles.champ} placeholder="Date d'installation (AAAA-MM-JJ)" value={date} onChangeText={setDate} />
            <Button title={editId === null ? 'Ajouter' : 'Enregistrer les modifications'} onPress={enregistrer} />
            {editId !== null && <Button title="Annuler" color="gray" onPress={vider} />}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.carte}>
            <Text style={styles.nom}>{item.nom} ({item.type})</Text>
            <Text>Lieu : {item.localisation || '-'}</Text>
            <Text>IP : {item.adresse_ip || '-'}</Text>
            <Text>Installé le : {item.date_installation || '-'}</Text>
            <View style={styles.actions}>
              <Button title="Modifier" onPress={() => modifier(item)} />
              <Button title="Supprimer" color="red" onPress={() => supprimer(item)} />
            </View>
          </View>
        )}
        ListEmptyComponent={<Text>Aucun équipement</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20 },
  formulaire: { gap: 10, marginBottom: 20 },
  titre: { fontSize: 18, fontWeight: 'bold' },
  champ: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 10 },
  types: { flexDirection: 'row', gap: 10 },
  type: { padding: 10, borderWidth: 1, borderColor: '#999', borderRadius: 8 },
  typeActif: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
  carte: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, marginBottom: 10, gap: 4 },
  nom: { fontSize: 16, fontWeight: 'bold' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});