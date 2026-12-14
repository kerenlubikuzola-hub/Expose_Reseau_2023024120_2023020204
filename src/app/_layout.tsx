import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { initDatabase } from '../../database/db';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="maintenance.db" onInit={initDatabase}>
      <Stack />
    </SQLiteProvider>
  );
}