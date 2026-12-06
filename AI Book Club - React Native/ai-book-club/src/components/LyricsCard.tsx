import { StyleSheet, Text, View } from 'react-native';

import { DesignColors, Fonts } from '@/constants/theme';
import type { SpeechChunk } from '@/helpers/speech';

type Props = {
  chunks: SpeechChunk[];
  chunkIndex: number;
  title: string;
};

export function LyricsCard({ chunks, chunkIndex, title }: Props) {
  const chunk = chunks[chunkIndex];
  if (!chunk) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {title.toUpperCase()}
        </Text>
        <Text style={styles.chapter}>HAL {chunk.page}</Text>
      </View>
      <View style={styles.divider} />
      <Text style={styles.text}>{chunk.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: DesignColors.ink,
    overflow: 'hidden',
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: DesignColors.brown,
  },
  chapter: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: DesignColors.brown,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 18,
    backgroundColor: '#2A2A2A',
  },
  text: {
    fontFamily: Fonts.serif,
    fontSize: 16,
    lineHeight: 26,
    fontWeight: '700',
    color: DesignColors.white,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 22,
  },
});
