import { useNetworkState } from 'expo-network';
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

const MENU = [
  { route: '/equipements', label: 'Équipements' },
  { route: '/techniciens', label: 'Techniciens' },
  { route: '/planification', label: 'Planification' },
  { route: '/interventions', label: 'Interventions (photos et voix)' },
  { route: '/carte', label: 'Carte et géolocalisation' },
];

export default function Accueil() {
  const reseau = useNetworkState();
  const enLigne = reseau.isConnected === true && reseau.isInternetReachable !== false;

  return (
    <View style={styles.page}>
      <Stack.Screen options={{ title: 'Maintenance du parc' }} />
      <View style={[styles.etat, { backgroundColor: enLigne ? '#dcfce7' : '#fee2e2' }]}>
        <Text style={styles.etatTexte}>
          {enLigne ? 'En ligne : synchronisation possible' : 'Hors ligne : synchronisation impossible'}
        </Text>
        <Text>Type de connexion : {String(reseau.type ?? 'inconnu')}</Text>
      </View>
      {MENU.map((m) => (
        <Link key={m.route} href={m.route as any} style={styles.bouton}>
          {m.label}
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, gap: 12 },
  etat: { padding: 14, borderRadius: 10, gap: 4 },
  etatTexte: { fontWeight: 'bold', fontSize: 16 },
  bouton: {
    padding: 18,
    backgroundColor: '#dbeafe',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 17,
  },
});