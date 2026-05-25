import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

export default function QrPaymentView({
  visible,
  checkout,
  loading,
  error,
  waitingForPayment,
  connectionError,
  onClose,
}) {
  const qrUrl =
    checkout?.promptpay?.image_url_png ?? checkout?.promptpay?.image_url_svg ?? null;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>สแกนจ่ายด้วย PromptPay</Text>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>ปิด</Text>
          </Pressable>
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#22d3ee" />
            <Text style={styles.hint}>กำลังสร้าง QR Code...</Text>
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!loading && !error && checkout && (
          <View style={styles.content}>
            {qrUrl ? (
              <Image source={{ uri: qrUrl }} style={styles.qr} contentFit="contain" />
            ) : (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  ไม่พบ QR image จาก Stripe — ตรวจสอบการตั้งค่า PromptPay
                </Text>
              </View>
            )}

            <Text style={styles.amount}>ยอดชำระ ฿{checkout.amount?.toFixed(0)}</Text>
            <Text style={styles.product}>{checkout.product?.name}</Text>

            {waitingForPayment && (
              <View style={styles.waitingRow}>
                <ActivityIndicator color="#67e8f9" />
                <Text style={styles.waitingText}>รอการชำระเงิน...</Text>
              </View>
            )}

            {connectionError ? (
              <Text style={styles.connectionError}>{connectionError}</Text>
            ) : null}

            <Text style={styles.instructions}>
              บันทึก QR หรือสลับไปแอปธนาคารเพื่อสแกนจ่าย ประตูจะเปิดอัตโนมัติเมื่อชำระสำเร็จ
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    flex: 1,
  },
  closeButton: {
    backgroundColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: '700',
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
  content: {
    flex: 1,
    alignItems: 'center',
    gap: 12,
  },
  qr: {
    width: 300,
    height: 300,
    borderRadius: 16,
    backgroundColor: '#fff',
    padding: 12,
  },
  amount: {
    color: '#67e8f9',
    fontSize: 28,
    fontWeight: '800',
  },
  product: {
    color: '#cbd5e1',
    fontSize: 18,
  },
  waitingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  waitingText: {
    color: '#67e8f9',
    fontSize: 16,
    fontWeight: '600',
  },
  connectionError: {
    color: '#fca5a5',
    fontSize: 14,
    textAlign: 'center',
  },
  instructions: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
  },
  errorBox: {
    backgroundColor: 'rgba(127,29,29,0.4)',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  errorText: {
    color: '#fecaca',
    fontSize: 16,
    textAlign: 'center',
  },
});
