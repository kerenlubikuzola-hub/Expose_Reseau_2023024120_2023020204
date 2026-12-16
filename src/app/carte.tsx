import * as Location from 'expo-location';
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Button, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

type Equipement = {
  id: number;
  nom: string;
  localisation: string | null;
  latitude: number | null;
  longitude: number | null;
};

export default function Carte() {
  const db = useSQLiteContext();
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [selection, setSelection] = useState<Equipement | null>(null);
  const [position, setPosition] = useState<{ latitude: number; longitude: number } | null>(null);

  async function charger() {
    const liste = await db.getAllAsync<Equipement>(
      'SELECT id, nom, localisation, latitude, longitude FROM equipements ORDER BY nom'
    );
    setEquipements(liste);
    setSelection((s) => (s ? liste.find((e) => e.id === s.id) ?? null : null));
  }

  async function localiser() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', "Autorise l'accès à la position.");
      return;
    }
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setPosition({ latitude: p.coords.latitude, longitude: p.coords.longitude });
  }

  async function placerEquipement() {
    if (!selection) {
      Alert.alert('Erreur', 'Choisis un équipement dans la liste');
      return;
    }
    if (!position) {
      Alert.alert('Erreur', 'Position introuvable, appuie sur « Ma position »');
      return;
    }
    await db.runAsync(
      'UPDATE equipements SET latitude = ?, longitude = ? WHERE id = ?',
      position.latitude, position.longitude, selection.id
    );
    await charger();
  }

  function ouvrirGoogleMaps() {
    if (selection?.latitude == null || selection?.longitude == null) {
      Alert.alert('Erreur', "Cet équipement n'est pas encore géolocalisé");
      return;
    }
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${selection.latitude},${selection.longitude}`
    );
  }

  useEffect(() => {
    charger();
    localiser();
  }, []);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Carte' }} />
      <MapView
        key={position ? 'gps' : 'defaut'}
        style={styles.carte}
        showsUserLocation
        initialRegion={{
          latitude: position?.latitude ?? -11.6609,
          longitude: position?.longitude ?? 27.4794,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {equipements
          .filter((e) => e.latitude != null && e.longitude != null)
          .map((e) => (
            <Marker
              key={e.id}
              coordinate={{ latitude: e.latitude as number, longitude: e.longitude as number }}
              title={e.nom}
              description={e.localisation ?? ''}
            />
          ))}
      </MapView>
      <View style={styles.bas}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.rangee}>
            {equipements.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => setSelection(e)}
                style={[styles.puce, selection?.id === e.id && styles.puceActive]}
              >
                <Text>{e.nom}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <Button title="Ma position" onPress={localiser} />
        <Button title="Placer l'équipement choisi ici" onPress={placerEquipement} />
        <Button title="Ouvrir dans Google Maps" color="gray" onPress={ouvrirGoogleMaps} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  carte: { flex: 1 },
  bas: { padding: 12, gap: 8 },
  rangee: { flexDirection: 'row', gap: 10 },
  puce: { padding: 10, borderWidth: 1, borderColor: '#999', borderRadius: 8 },
  puceActive: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
});