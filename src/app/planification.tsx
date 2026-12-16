import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Button, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { programmerRappel, testerRappel } from '../../database/rappels';
type Equipement = { id: number; nom: string };
type Maintenance = {
  id: number;
  equipement_id: number;
  equipement_nom: string;
  date: string;
  type: string;
  commentaire: string | null;
};

const TYPES = ['Préventive', 'Curative'];

export default function Planification() {
  const db = useSQLiteContext();
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [liste, setListe] = useState<Maintenance[]>([]);
  const [editId, setEditId] = useState<number | null>(null);
  const [equipementId, setEquipementId] = useState<number | null>(null);
  const [date, setDate] = useState('');
  const [type, setType] = useState('Préventive');
  const [commentaire, setCommentaire] = useState('');

  const aujourdhui = new Date().toISOString().slice(0, 10);

  async function charger() {
    setEquipements(await db.getAllAsync<Equipement>('SELECT id, nom FROM equipements ORDER BY nom'));
    setListe(
      await db.getAllAsync<Maintenance>(
        `SELECT m.*, e.nom AS equipement_nom
         FROM maintenance_planifiee m
         JOIN equipements e ON e.id = m.equipement_id
         ORDER BY m.date`
      )
    );
  }

  function vider() {
    setEditId(null);
    setEquipementId(null);
    setDate('');
    setType('Préventive');
    setCommentaire('');
  }

  async function enregistrer() {
    if (equipementId === null) {
      Alert.alert('Erreur', 'Choisissez un équipement');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      Alert.alert('Erreur', 'Date invalide. Format : AAAA-MM-JJ (ex: 2026-12-20)');
      return;
    }
        const nomEquipement = equipements.find((e) => e.id === equipementId)?.nom ?? '';
    await programmerRappel(nomEquipement, type, date.trim());
    if (editId === null) {
      await db.runAsync(
        'INSERT INTO maintenance_planifiee (equipement_id, date, type, commentaire) VALUES (?, ?, ?, ?)',
        equipementId, date.trim(), type, commentaire.trim()
      );
    } else {
      await db.runAsync(
        'UPDATE maintenance_planifiee SET equipement_id = ?, date = ?, type = ?, commentaire = ? WHERE id = ?',
        equipementId, date.trim(), type, commentaire.trim(), editId
      );
    }
    vider();
    await charger();
  }

  function modifier(m: Maintenance) {
    setEditId(m.id);
    setEquipementId(m.equipement_id);
    setDate(m.date);
    setType(m.type);
    setCommentaire(m.commentaire ?? '');
  }

  function supprimer(m: Maintenance) {
    Alert.alert('Supprimer', 'Supprimer cette planification ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await db.runAsync('DELETE FROM maintenance_planifiee WHERE id = ?', m.id);
          if (editId === m.id) vider();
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
      <Stack.Screen options={{ title: 'Planification' }} />
      <FlatList
        data={liste}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.formulaire}>
            <Text style={styles.titre}>
              {editId === null ? 'Nouvelle maintenance' : 'Modifier la maintenance'}
            </Text>
            <Text>Équipement :</Text>
            {equipements.length === 0 && (
              <Text style={styles.alerte}>Ajoutez d'abord un équipement.</Text>
            )}
            <View style={styles.choix}>
              {equipements.map((e) => (
                <Pressable
                  key={e.id}
                  onPress={() => setEquipementId(e.id)}
                  style={[styles.puce, equipementId === e.id && styles.puceActive]}
                >
                  <Text>{e.nom}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={styles.champ} placeholder="Date prévue (AAAA-MM-JJ)" value={date} onChangeText={setDate} />
            <View style={styles.choix}>
              {TYPES.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[styles.puce, type === t && styles.puceActive]}
                >
                  <Text>{t}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={styles.champ} placeholder="Commentaire" value={commentaire} onChangeText={setCommentaire} />
            <Button title={editId === null ? 'Planifier' : 'Enregistrer les modifications'} onPress={enregistrer} />
            {editId !== null && <Button title="Annuler" color="gray" onPress={vider} />}
                        <Button title="Tester une notification (5 s)" color="gray" onPress={testerRappel} />
            <Text style={styles.titre}>Calendrier des maintenances</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.carte, item.date < aujourdhui && styles.passee]}>
            <Text style={styles.nom}>
              {item.date} - {item.equipement_nom}
            </Text>
            <Text>
              {item.type}
              {item.date < aujourdhui ? ' (date dépassée)' : ''}
            </Text>
            {!!item.commentaire && <Text>{item.commentaire}</Text>}
            <View style={styles.actions}>
              <Button title="Modifier" onPress={() => modifier(item)} />
              <Button title="Supprimer" color="red" onPress={() => supprimer(item)} />
            </View>
          </View>
        )}
        ListEmptyComponent={<Text>Aucune maintenance planifiée</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20 },
  formulaire: { gap: 10, marginBottom: 20 },
  titre: { fontSize: 18, fontWeight: 'bold' },
  alerte: { color: 'red' },
  champ: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 10 },
  choix: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  puce: { padding: 10, borderWidth: 1, borderColor: '#999', borderRadius: 8 },
  puceActive: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
  carte: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, marginBottom: 10, gap: 4 },
  passee: { backgroundColor: '#fef2f2' },
  nom: { fontSize: 16, fontWeight: 'bold' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});