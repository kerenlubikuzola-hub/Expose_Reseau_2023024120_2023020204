import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function Accueil() {
  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Maintenance du parc' }} />
      <Link href="/equipements" style={styles.bouton}>
        <Text>Équipements</Text>
      </Link>
      <Link href="/techniciens" style={styles.bouton}>
        <Text>Techniciens</Text>
      </Link>
      <Link href="/planification" style={styles.bouton}>
        <Text>Planification</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, gap: 15 },
  bouton: {
    padding: 20,
    backgroundColor: '#dbeafe',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 18,
  },
});