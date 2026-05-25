import {
  ActivityIndicator,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useMachines } from '../hooks/useMachines';

function MachineListItem({ machine, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(machine)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{machine.name}</Text>
        <View
          style={[
            styles.statusPill,
            machine.is_online ? styles.statusOnline : styles.statusOffline,
          ]}
        >
          <Text style={styles.statusText}>{machine.is_online ? 'ออนไลน์' : 'ออฟไลน์'}</Text>
        </View>
      </View>
      <Text style={styles.cardLocation}>{machine.location}</Text>
      <Text style={styles.cardHint}>แตะเพื่อดูสินค้า 12 ช่อง</Text>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const { machines, loading, error, reload } = useMachines();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Smart Vending</Text>
          <Text style={styles.subtitle}>เลือกตู้ที่ต้องการใช้งาน</Text>
        </View>
        <Pressable style={styles.refreshButton} onPress={reload}>
          <Text style={styles.refreshText}>รีเฟรช</Text>
        </Pressable>
      </View>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#22d3ee" />
          <Text style={styles.hint}>กำลังโหลดรายการตู้...</Text>
        </View>
      )}

      {error && !loading && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={reload}>
            <Text style={styles.retryText}>ลองใหม่</Text>
          </Pressable>
        </View>
      )}

      {!loading && !error && (
        <FlatList
          data={machines}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.hint}>ไม่พบตู้ที่พร้อมใช้งาน</Text>
            </View>
          }
          renderItem={({ item }) => (
            <MachineListItem
              machine={item}
              onPress={(machine) =>
                navigation.navigate('MachineDetail', {
                  machineId: machine.id,
                  machineName: machine.name,
                  machineLocation: machine.location,
                })
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 15,
    marginTop: 4,
  },
  refreshButton: {
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  refreshText: {
    color: '#e2e8f0',
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 18,
    marginBottom: 12,
  },
  cardPressed: {
    borderColor: '#22d3ee',
    transform: [{ scale: 0.99 }],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    flex: 1,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusOnline: {
    backgroundColor: '#059669',
  },
  statusOffline: {
    backgroundColor: '#b91c1c',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  cardLocation: {
    color: '#cbd5e1',
    fontSize: 15,
    marginTop: 8,
  },
  cardHint: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 10,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  hint: {
    color: '#94a3b8',
    fontSize: 16,
  },
  error: {
    color: '#fca5a5',
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#0891b2',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  retryText: {
    color: '#fff',
    fontWeight: '700',
  },
});
