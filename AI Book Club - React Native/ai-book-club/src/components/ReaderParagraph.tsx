import { memo, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { PressableScale } from '@/components/PressableScale';
import { DesignColors, Fonts, Type } from '@/constants/theme';
import type { ReaderLanguage } from '@/contexts/ReaderContext';
import type { Range, TextToken } from '@/helpers/reader';
import { segmentParagraph } from '@/helpers/translation';
import type { HighlightRange } from '@/helpers/translation';
import type { Highlight } from '@/services/highlights';

type ReaderParagraphProps = {
  page: number;
  index: number;
  language: ReaderLanguage;
  displayText: string;
  tokens: TextToken[];
  highlights: Highlight[];
  selection: Range | null;
  ranges: HighlightRange[];
  fontFamily: string;
  fontSize: number;
  highlightColor: string;
  onWordPress: (page: number, index: number, start: number, end: number, tapTime: number) => void;
  onOpenEditorById: (id: string) => void;
  onOpenNote: (highlight: Highlight) => void;
};

/*
  Di-memo supaya perubahan selection, modal, atau toast tidak me-render ulang
  semua kata di halaman.
*/
function ParagraphView({
  page,
  index,
  language,
  displayText,
  tokens,
  highlights,
  selection,
  ranges,
  fontFamily,
  fontSize,
  highlightColor,
  onWordPress,
  onOpenEditorById,
  onOpenNote,
}: ReaderParagraphProps) {
  const notes = useMemo(
    function selectNotes() {
      return highlights.filter((highlight) => highlight.note);
    },
    [highlights]
  );

  return (
    <View style={styles.paragraphBlock}>
      {language === 'or' ? (
        <Text
          style={[styles.p, { fontFamily, fontSize, lineHeight: Math.round(fontSize * 1.75) }]}
          accessibilityLabel={`Paragraf ${index + 1}. Dobel ketuk kata awal lalu dobel ketuk kata akhir untuk menandai kutipan`}
        >
          {tokens.map((token) => {
            const existing = highlights.find(
              (highlight) => token.start >= highlight.start && token.end <= highlight.end
            );
            const selected =
              selection !== null &&
              token.start >= selection.start &&
              token.end <= selection.end;
            const backgroundColor = selected ? highlightColor : existing?.color;
            return (
              <Text
                key={token.start}
                style={backgroundColor ? { backgroundColor } : undefined}
                onPress={(event) =>
                  onWordPress(page, index, token.start, token.end, event.nativeEvent.timestamp)
                }
              >
                {token.text}
              </Text>
            );
          })}
        </Text>
      ) : (
        <Text
          style={[styles.p, { fontFamily, fontSize, lineHeight: Math.round(fontSize * 1.75) }]}
          accessibilityLabel={`Paragraf ${index + 1} terjemahan`}
        >
          {segmentParagraph(displayText, ranges).map((segment, segmentIndex) => {
            const range = segment.range;
            if (!range) {
              return <Text key={segmentIndex}>{segment.text}</Text>;
            }
            return (
              <Text
                key={segmentIndex}
                style={{ backgroundColor: range.color }}
                onPress={() => onOpenEditorById(range.id)}
              >
                {segment.text}
              </Text>
            );
          })}
        </Text>
      )}
      {notes.map((highlight) => (
        <PressableScale
          key={highlight.id}
          onPress={() => onOpenNote(highlight)}
          accessibilityRole="button"
          accessibilityLabel={`Catatan kutipan: ${highlight.note}. Ketuk untuk ubah`}
        >
          <Text style={[styles.note, { borderLeftColor: highlight.color }]}>“{highlight.note}”</Text>
        </PressableScale>
      ))}
    </View>
  );
}

export const ReaderParagraph = memo(ParagraphView);

const styles = StyleSheet.create({
  p: {
    fontFamily: Fonts.serif,
    fontSize: 18,
    lineHeight: 32,
    color: '#252323',
    marginBottom: 14,
    textAlign: 'justify',
  },
  paragraphBlock: {
    marginBottom: 14,
  },
  note: {
    ...Type.muted,
    color: DesignColors.muted,
    fontStyle: 'italic',
    borderLeftWidth: 3,
    paddingLeft: 10,
    marginTop: 6,
  },
});
