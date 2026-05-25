import { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';

export default function PaymentSuccessOverlay({ visible, slotNumber, onDone }) {
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const doorPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    scale.setValue(0.6);
    opacity.setValue(0);
    doorPulse.setValue(1);

    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(doorPulse, {
          toValue: 1.08,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(doorPulse, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();

    const timer = setTimeout(() => {
      onDone?.();
    }, 4500);

    return () => {
      pulse.stop();
      clearTimeout(timer);
    };
  }, [visible, scale, opacity, doorPulse, onDone]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity,
              transform: [{ scale }],
            },
          ]}
        >
          <Animated.Text
            style={[styles.icon, { transform: [{ scale: doorPulse }] }]}
          >
            🚪
          </Animated.Text>
          <Text style={styles.title}>Success!</Text>
          <Text style={styles.subtitle}>Door is opening</Text>
          <Text style={styles.detail}>ช่อง {slotNumber} · รับสินค้าได้เลย</Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#14532d',
    borderRadius: 28,
    paddingVertical: 40,
    paddingHorizontal: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    borderWidth: 2,
    borderColor: '#4ade80',
  },
  icon: {
    fontSize: 72,
    marginBottom: 16,
  },
  title: {
    color: '#ecfccb',
    fontSize: 34,
    fontWeight: '900',
  },
  subtitle: {
    color: '#86efac',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 8,
  },
  detail: {
    color: '#bbf7d0',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
});
