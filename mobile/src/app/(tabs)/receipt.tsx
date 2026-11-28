import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { HeroNumber } from '@/components/HeroNumber';
import { MockBanner } from '@/components/MockBanner';
import { PreviewNote } from '@/components/PreviewNote';
import { Screen } from '@/components/Screen';
import { STATUS_COLOR, STATUS_LABEL, StatusIcon, type ReceiptLineStatus } from '@/components/StatusIcon';
import { formatEur, formatEurDiff } from '@/lib/format';
import { usePalette } from '@/theme/ThemeProvider';

// DESIGN PREVIEW with example data (the mock receipt from frontend/src/lib/api/mocks.ts).
// Георги replaces this with the real receipt flow (Г4).
const LINES: { text: string; status: ReceiptLineStatus; paid: number; difference: number | null }[] = [
  { text: 'КР.МАСЛО ПРЕЗ.125Г', status: 'match', paid: 4.29, difference: 0 },
  { text: 'ПР.МЛЯКО 3% 1Л ×2', status: 'higher', paid: 2.19, difference: 0.2 },
  { text: 'ХЛЯБ БЯЛ 500Г', status: 'rounding', paid: 1.19, difference: 0.04 },
  { text: 'ТОРБИЧКА', status: 'not_found', paid: 0.15, difference: null },
];

export default function ReceiptScreen() {
  const p = usePalette();
  return (
    <Screen
      banner={<MockBanner />}
      footer={
        <>
          <Button title="Снимай бележката" />
          <Button title="Изтегли доказателство" variant="secondary" />
        </>
      }>
      <HeroNumber
        label="Над обявеното пред КЗП · Billa"
        value="+0,40 €"
        tone="hot"
        caption="1 от 3 продукта не съвпада."
      />
      <View>
        {LINES.map((l) => (
          <View key={l.text} style={[styles.line, { borderBottomColor: p.line }]}>
            <StatusIcon status={l.status} />
            <View style={styles.lineText}>
              <AppText variant="strong">{l.text}</AppText>
              <AppText variant="label" color={STATUS_COLOR[l.status]}>
                {STATUS_LABEL[l.status]}
              </AppText>
            </View>
            <View style={styles.amount}>
              <AppText variant="strong">{formatEur(l.paid)}</AppText>
              {l.difference ? (
                <AppText variant="label" color={STATUS_COLOR[l.status]}>
                  {formatEurDiff(l.difference)}
                </AppText>
              ) : null}
            </View>
          </View>
        ))}
      </View>
      <AppText variant="label">Снимката се изтрива след проверката.</AppText>
      <PreviewNote>Преглед на дизайна с примерни данни. Тук идва проверката на бележката (Г4).</PreviewNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lineText: { flex: 1, gap: 2 },
  amount: { alignItems: 'flex-end', gap: 2 },
});
