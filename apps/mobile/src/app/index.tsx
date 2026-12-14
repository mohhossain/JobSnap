import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { productConfig } from '@jobsnap/core';
import { foundationTokens } from '@jobsnap/design-tokens';

export default function FoundationScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>PHASE 0 · TECHNICAL FOUNDATION</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {productConfig.name}
        </Text>
        <Text style={styles.body}>The mobile foundation is running.</Text>
        <Text style={styles.body}>
          This starter verifies Expo Router, React Native, TypeScript, and shared workspace
          packages. Product screens and visual identity begin in Phase 1.
        </Text>
        <Text style={styles.caption}>{productConfig.company}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f5f5f5' },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 20,
    minHeight: foundationTokens.minimumTouchTarget,
  },
  eyebrow: { fontSize: 12, fontWeight: '600', color: '#404040' },
  title: { fontSize: 36, fontWeight: '700', color: '#171717' },
  body: { fontSize: 18, lineHeight: 28, color: '#171717' },
  caption: { fontSize: 14, color: '#404040' },
});
