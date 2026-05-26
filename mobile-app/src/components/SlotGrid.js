import { StyleSheet, View } from 'react-native';
import SlotCard from './SlotCard';

export default function SlotGrid({ slots, onSelectSlot, scrollable = false }) {
  const rows = [];
  for (let i = 0; i < slots.length; i += 3) {
    rows.push(slots.slice(i, i + 3));
  }

  return (
    <View style={scrollable ? styles.gridScrollable : styles.grid}>
      {rows.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={scrollable ? styles.rowScrollable : styles.row}>
          {row.map((slot) => (
            <View key={slot.slot_number} style={scrollable ? styles.cellScrollable : styles.cell}>
              <SlotCard slot={slot} onPress={onSelectSlot} />
            </View>
          ))}
        </View>
        
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flex: 1,
    gap: 10,
  },
  gridScrollable: {
    gap: 10,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: 10,
  },
  rowScrollable: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  cell: {
    flex: 1,
  },
  cellScrollable: {
    flex: 1,
    height: 168,
  },
});