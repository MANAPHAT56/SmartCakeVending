import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function CheckoutSheet({ visible, slot, paying, error, onClose, onPay }) {
  const product = slot?.product;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.title}>ยืนยันการซื้อ</Text>
          <Text style={styles.subtitle}>ช่อง {slot?.slot_number}</Text>

          {product?.image_url ? (
            <Image source={{ uri: product.image_url }} style={styles.preview} resizeMode="cover" />
          ) : null}

          <Text style={styles.productName}>{product?.name}</Text>
          <Text style={styles.price}>฿{product?.price?.toFixed(0)}</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            style={[styles.payButton, paying && styles.payButtonDisabled]}
            disabled={paying}
            onPress={onPay}
          >
            {paying ? (
              <ActivityIndicator color="#0f172a" />
            ) : (
              <Text style={styles.payButtonText}>Pay with PromptPay</Text>
            )}
          </Pressable>

          <Pressable style={styles.cancelButton} onPress={onClose} disabled={paying}>
            <Text style={styles.cancelButtonText}>ยกเลิก</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderColor: '#334155',
  },
  handle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#475569',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 16,
    marginTop: 4,
    marginBottom: 16,
  },
  preview: {
    width: '100%',
    height: 160,
    borderRadius: 16,
    marginBottom: 12,
    backgroundColor: '#020617',
  },
  productName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },
  price: {
    color: '#67e8f9',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 20,
  },
  error: {
    color: '#fca5a5',
    marginBottom: 12,
    fontSize: 15,
  },
  payButton: {
    backgroundColor: '#22d3ee',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  payButtonDisabled: {
    opacity: 0.7,
  },
  payButtonText: {
    color: '#0f172a',
    fontSize: 18,
    fontWeight: '800',
  },
  cancelButton: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#94a3b8',
    fontSize: 16,
    fontWeight: '600',
  },
});
