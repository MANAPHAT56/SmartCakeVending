import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createCheckout } from '../api/client';
import CheckoutSheet from '../components/CheckoutSheet';
import PaymentSuccessOverlay from '../components/PaymentSuccessOverlay';
import QrPaymentView from '../components/QrPaymentView';
import SlotGrid from '../components/SlotGrid';
import { useMachineSlots } from '../hooks/useMachineSlots';
import { usePaymentWebSocket } from '../hooks/usePaymentWebSocket';

export default function MachineDetailScreen({ route, navigation }) {
  const { machineId, machineName, machineLocation } = route.params;
  const { data, loading, error, reload } = useMachineSlots(machineId);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [checkoutSheetVisible, setCheckoutSheetVisible] = useState(false);
  const [paying, setPaying] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  const [qrVisible, setQrVisible] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState(null);

  const [wsEnabled, setWsEnabled] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);

  const { paymentStatus, connectionError } = usePaymentWebSocket(
    checkout?.transaction_id,
    wsEnabled,
  );

  const resetCheckoutFlow = useCallback(() => {
    setSelectedSlot(null);
    setCheckoutSheetVisible(false);
    setPaying(false);
    setCheckoutError(null);
    setQrVisible(false);
    setCheckout(null);
    setQrLoading(false);
    setQrError(null);
    setWsEnabled(false);
    setSuccessVisible(false);
  }, []);

  const handleSelectSlot = useCallback((slot) => {
    setSelectedSlot(slot);
    setCheckoutError(null);
    setCheckoutSheetVisible(true);
  }, []);

  const handlePay = useCallback(async () => {
    if (!selectedSlot) {
      return;
    }

    try {
      setPaying(true);
      setCheckoutError(null);
      setCheckoutSheetVisible(false);
      setQrVisible(true);
      setQrLoading(true);
      setQrError(null);
      setCheckout(null);
      setWsEnabled(false);

      const result = await createCheckout(machineId, selectedSlot.slot_number);
      setCheckout(result);
      setWsEnabled(true);
    } catch (err) {
      setQrVisible(false);
      setCheckoutSheetVisible(true);
      setCheckoutError(err.message ?? 'Checkout failed');
    } finally {
      setQrLoading(false);
      setPaying(false);
    }
  }, [machineId, selectedSlot]);

  useEffect(() => {
    if (paymentStatus === 'SUCCEEDED') {
      setWsEnabled(false);
      setQrVisible(false);
      setSuccessVisible(true);
      reload();
    }

    if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED') {
      setWsEnabled(false);
      setQrError('การชำระเงินไม่สำเร็จ กรุณาลองใหม่');
    }
  }, [paymentStatus, reload]);

  const displayName = data?.machine?.name ?? machineName;
  const displayLocation = data?.machine?.location ?? machineLocation;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← กลับ</Text>
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>{displayName}</Text>
          <Text style={styles.location}>{displayLocation}</Text>
        </View>
        <View style={styles.headerActions}>
          {data?.machine && (
            <View
              style={[
                styles.statusPill,
                data.machine.is_online ? styles.online : styles.offline,
              ]}
            >
              <Text style={styles.statusText}>
                {data.machine.is_online ? 'ออนไลน์' : 'ออฟไลน์'}
              </Text>
            </View>
          )}
          <Pressable style={styles.refreshButton} onPress={reload}>
            <Text style={styles.refreshText}>รีเฟรช</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.main}>
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#22d3ee" />
            <Text style={styles.hint}>กำลังโหลดสินค้า...</Text>
          </View>
        )}

        {error && (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={reload}>
              <Text style={styles.retryText}>ลองใหม่</Text>
            </Pressable>
          </View>
        )}

        {!loading && !error && data?.slots && (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.gridLabel}>เลือกช่องสินค้า (12 ช่อง)</Text>
            <SlotGrid slots={data.slots} onSelectSlot={handleSelectSlot} scrollable />
          </ScrollView>
        )}
      </View>

      <CheckoutSheet
        visible={checkoutSheetVisible}
        slot={selectedSlot}
        paying={paying}
        error={checkoutError}
        onClose={() => {
          if (!paying) {
            setCheckoutSheetVisible(false);
            setSelectedSlot(null);
            setCheckoutError(null);
          }
        }}
        onPay={handlePay}
      />

      <QrPaymentView
        visible={qrVisible}
        checkout={checkout}
        loading={qrLoading}
        error={qrError}
        waitingForPayment={wsEnabled && !qrLoading && !qrError}
        connectionError={connectionError}
        onClose={() => {
          setWsEnabled(false);
          setQrVisible(false);
          setCheckoutSheetVisible(true);
        }}
      />

      <PaymentSuccessOverlay
        visible={successVisible}
        slotNumber={selectedSlot?.slot_number}
        onDone={resetCheckoutFlow}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: {
    color: '#67e8f9',
    fontSize: 16,
    fontWeight: '700',
  },
  headerText: {
    gap: 4,
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
  },
  location: {
    color: '#94a3b8',
    fontSize: 14,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  online: {
    backgroundColor: '#059669',
  },
  offline: {
    backgroundColor: '#b91c1c',
  },
  statusText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  refreshButton: {
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  refreshText: {
    color: '#e2e8f0',
    fontWeight: '600',
  },
  main: {
    flex: 1,
    paddingHorizontal: 12,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  gridLabel: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  hint: {
    color: '#94a3b8',
    fontSize: 18,
  },
  error: {
    color: '#fca5a5',
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 16,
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
