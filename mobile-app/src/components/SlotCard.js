import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

export default function SlotCard({ slot, onPress }) {
  const product = slot.product;
  const outOfStock = slot.stock_quantity === 0;
  const available = Boolean(product && !outOfStock);
  return (
    <Pressable
      disabled={!available}
      onPress={() => available && onPress(slot)}
      style={({ pressed }) => [
        styles.card,
        available ? styles.cardAvailable : styles.cardDisabled,
        pressed && available && styles.cardPressed,
      ]}
    >
      <View style={styles.imageWrap}>
        {product?.image_url ? (
          <Image source={{ uri: product.image_url }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>{available ? '📦' : '—'}</Text>
          </View>
        )}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>#{slot.slot_number}</Text>
        </View>
      </View>

      <View style={styles.meta}>
        <Text style={styles.name} numberOfLines={1}>
          {product?.name ?? 'ว่าง'}
        </Text>
        <View style={styles.row}>
          <Text style={styles.price}>{product ? `฿${product.price.toFixed(0)}` : '—'}</Text>
          <Text style={[styles.stock, outOfStock && styles.stockEmpty]}>
            {outOfStock ? 'หมด' : `คงเหลือ ${slot.stock_quantity}`}
          </Text>        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    overflow: 'hidden',
    minHeight: 140,
  },
  cardAvailable: {
    borderColor: '#475569',
    backgroundColor: '#1e293b',
  },
  cardDisabled: {
    borderColor: '#1e293b',
    backgroundColor: '#0f172a',
    opacity: 0.45,
  },  cardPressed: {
    transform: [{ scale: 0.98 }],
    borderColor: '#22d3ee',
  },
  imageWrap: {
    flex: 1,
    minHeight: 72,
    backgroundColor: '#020617',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 28,
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  meta: {
    padding: 10,
    gap: 4,
  },
  name: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    color: '#67e8f9',
    fontWeight: '700',
    fontSize: 15,
  },
  stock: {
    color: '#94a3b8',
    fontSize: 12,
  },
  stockEmpty: {
    color: '#64748b',
    fontWeight: '700',
  },
});