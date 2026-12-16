import {
    AudioModule,
    RecordingPresets,
    setAudioModeAsync,
    useAudioPlayer,
    useAudioRecorder,
    useAudioRecorderState,
} from 'expo-audio';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { File, Paths } from 'expo-file-system';
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

type Choix = { id: number; nom: string };
type Intervention = {
  id: number;
  date: string;
  description: string | null;
  photo_avant: string | null;
  photo_apres: string | null;
  note_vocale: string | null;
  equipement_nom: string;
  technicien_nom: string | null;
};

// Copie un fichier dans le stockage permanent de l'application
async function sauvegarder(uri: string, extension: string) {
  try {
    const copie = new File(Paths.document, `media_${Date.now()}.${extension}`);
    await new File(uri).copy(copie);
    return copie.uri;
  } catch {
    return uri;
  }
}

function LecteurAudio({ uri }: { uri: string }) {
  const lecteur = useAudioPlayer(uri);
  return (
    <Button
      title="Écouter la note vocale"
      onPress={() => {
        lecteur.seekTo(0);
        lecteur.play();
      }}
    />
  );
}

function Puces({ items, valeur, onChoix }: { items: Choix[]; valeur: number | null; onChoix: (id: number) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.rangee}>
        {items.map((i) => (
          <Pressable key={i.id} onPress={() => onChoix(i.id)} style={[styles.puce, valeur === i.id && styles.puceActive]}>
            <Text>{i.nom}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

export default function Interventions() {
  const db = useSQLiteContext();
  const [equipements, setEquipements] = useState<Choix[]>([]);
  const [techniciens, setTechniciens] = useState<Choix[]>([]);
  const [liste, setListe] = useState<Intervention[]>([]);
  const [equipementId, setEquipementId] = useState<number | null>(null);
  const [technicienId, setTechnicienId] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [photoAvant, setPhotoAvant] = useState<string | null>(null);
  const [photoApres, setPhotoApres] = useState<string | null>(null);
  const [noteVocale, setNoteVocale] = useState<string | null>(null);
  const [cameraPour, setCameraPour] = useState<'avant' | 'apres' | null>(null);

  const [permission, demanderPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const enregistreur = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const etat = useAudioRecorderState(enregistreur);

  async function charger() {
    setEquipements(await db.getAllAsync<Choix>('SELECT id, nom FROM equipements ORDER BY nom'));
    setTechniciens(await db.getAllAsync<Choix>('SELECT id, nom FROM techniciens ORDER BY nom'));
    setListe(
      await db.getAllAsync<Intervention>(
        `SELECT i.*, e.nom AS equipement_nom, t.nom AS technicien_nom
         FROM interventions i
         JOIN equipements e ON e.id = i.equipement_id
         LEFT JOIN techniciens t ON t.id = i.technicien_id
         ORDER BY i.date DESC, i.id DESC`
      )
    );
  }

  async function ouvrirCamera(pour: 'avant' | 'apres') {
    if (!permission?.granted) {
      const reponse = await demanderPermission();
      if (!reponse.granted) {
        Alert.alert('Permission refusée', "Autorise l'accès à la caméra.");
        return;
      }
    }
    setCameraPour(pour);
  }

  async function prendrePhoto() {
    const photo = await cameraRef.current?.takePictureAsync();
    if (!photo) return;
    const uri = await sauvegarder(photo.uri, 'jpg');
    if (cameraPour === 'avant') setPhotoAvant(uri);
    else setPhotoApres(uri);
    setCameraPour(null);
  }

  async function demarrerEnregistrement() {
    const permissionMicro = await AudioModule.requestRecordingPermissionsAsync();
    if (!permissionMicro.granted) {
      Alert.alert('Permission refusée', "Autorise l'accès au micro.");
      return;
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    await enregistreur.prepareToRecordAsync();
    enregistreur.record();
  }

  async function arreterEnregistrement() {
    await enregistreur.stop();
    await setAudioModeAsync({ allowsRecording: false });
    if (enregistreur.uri) setNoteVocale(await sauvegarder(enregistreur.uri, 'm4a'));
  }

  async function enregistrer() {
    if (equipementId === null) {
      Alert.alert('Erreur', 'Choisis un équipement');
      return;
    }
    const aujourdhui = new Date().toISOString().slice(0, 10);
    await db.runAsync(
      `INSERT INTO interventions (equipement_id, date, description, technicien_id, photo_avant, photo_apres, note_vocale)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      equipementId, aujourdhui, description.trim(), technicienId, photoAvant, photoApres, noteVocale
    );
    setDescription('');
    setPhotoAvant(null);
    setPhotoApres(null);
    setNoteVocale(null);
    await charger();
  }

  useEffect(() => {
    charger();
  }, []);

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Interventions' }} />
      <FlatList
        data={liste}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.formulaire}>
            <Text style={styles.titre}>Nouvelle intervention</Text>
            <Text>Équipement :</Text>
            <Puces items={equipements} valeur={equipementId} onChoix={setEquipementId} />
            <Text>Technicien :</Text>
            <Puces items={techniciens} valeur={technicienId} onChoix={setTechnicienId} />
            <TextInput style={styles.champ} placeholder="Description" value={description} onChangeText={setDescription} />
            <View style={styles.rangee}>
              <Button title="Photo AVANT" onPress={() => ouvrirCamera('avant')} />
              <Button title="Photo APRÈS" onPress={() => ouvrirCamera('apres')} />
            </View>
            <View style={styles.rangee}>
              {photoAvant && <Image source={{ uri: photoAvant }} style={styles.image} />}
              {photoApres && <Image source={{ uri: photoApres }} style={styles.image} />}
            </View>
            <Button
              title={etat.isRecording ? 'Arrêter l\'enregistrement' : 'Enregistrer une note vocale'}
              color={etat.isRecording ? 'red' : undefined}
              onPress={etat.isRecording ? arreterEnregistrement : demarrerEnregistrement}
            />
            {noteVocale && <Text>Note vocale enregistrée ✓</Text>}
            <Button title="Sauvegarder l'intervention" onPress={enregistrer} />
            <Text style={styles.titre}>Historique</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.carte}>
            <Text style={styles.nom}>
              {item.date} - {item.equipement_nom}
            </Text>
            <Text>Technicien : {item.technicien_nom || '-'}</Text>
            {!!item.description && <Text>{item.description}</Text>}
            <View style={styles.rangee}>
              {item.photo_avant && <Image source={{ uri: item.photo_avant }} style={styles.image} />}
              {item.photo_apres && <Image source={{ uri: item.photo_apres }} style={styles.image} />}
            </View>
            {item.note_vocale && <LecteurAudio uri={item.note_vocale} />}
          </View>
        )}
        ListEmptyComponent={<Text>Aucune intervention</Text>}
      />
      <Modal visible={cameraPour !== null} animationType="slide" onRequestClose={() => setCameraPour(null)}>
        <View style={{ flex: 1 }}>
          <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" />
          <View style={[styles.rangee, { padding: 16, justifyContent: 'center' }]}>
            <Button title="Prendre la photo" onPress={prendrePhoto} />
            <Button title="Fermer" color="gray" onPress={() => setCameraPour(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20 },
  formulaire: { gap: 10, marginBottom: 20 },
  titre: { fontSize: 18, fontWeight: 'bold' },
  champ: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 10 },
  rangee: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  puce: { padding: 10, borderWidth: 1, borderColor: '#999', borderRadius: 8 },
  puceActive: { backgroundColor: '#dbeafe', borderColor: '#2563eb' },
  image: { width: 100, height: 100, borderRadius: 8 },
  carte: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, marginBottom: 10, gap: 6 },
  nom: { fontSize: 16, fontWeight: 'bold' },
});