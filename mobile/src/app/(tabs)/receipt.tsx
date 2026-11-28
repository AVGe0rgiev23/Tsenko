import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CenkoSays, type Mood } from '@/components/Cenko';
import { HeroNumber } from '@/components/HeroNumber';
import { LoadingState } from '@/components/LoadingState';
import { MockBanner } from '@/components/MockBanner';
import { Screen } from '@/components/Screen';
import { SourceNote } from '@/components/SourceNote';
import { STATUS_COLOR, STATUS_LABEL, StatusIcon, type ReceiptLineStatus } from '@/components/StatusIcon';
import { ApiError, api, USE_MOCKS } from '@/lib/api/client';
import type { ReceiptLine, ReceiptResponse } from '@/lib/api/types';
import { PRIVACY_NOTE, shareEvidence, ShareError } from '@/lib/evidence';
import { formatDate, formatEur, formatEurDiff } from '@/lib/format';
import { deleteReceiptPhoto, getReceiptPhoto, PhotoError, type PhotoSource } from '@/lib/receiptPhoto';
import { usePalette } from '@/theme/ThemeProvider';

/**
 * „Бележката не лъже“ (К1, #22): photo → POST /receipt → each line compared with the
 * price the same store reported to КЗП for that day. All numbers come from the backend.
 */

type Step =
  | { kind: 'start' }
  | { kind: 'checking' }
  | { kind: 'result'; data: ReceiptResponse }
  | { kind: 'review'; data: ReceiptResponse }
  | { kind: 'error'; message: string };

type ShareState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'failed'; message: string };

const LEGEND: ReceiptLineStatus[] = ['match', 'rounding', 'higher', 'lower', 'not_found'];

/** Lines that have an official row behind them (only these can go on the evidence card). */
const hasSource = (l: ReceiptLine) => l.status !== 'not_found' && l.reported_price !== null && l.source !== null;

const errorText = (e: unknown) =>
  e instanceof ApiError || e instanceof PhotoError || e instanceof ShareError
    ? e.message
    : 'Нещо се обърка. Опитай пак.';

/** The backend says this when the receipt is from a day whose prices come out tomorrow (D+1). */
const isNotPublishedYet = (data: ReceiptResponse) =>
  data.needs_review.some((r) => r.reason.includes('не са публикувани'));

/** What Ценко says about the result, and how he feels about it. */
function verdict({ checked, mismatched, total_difference }: ReceiptResponse['summary']): { mood: Mood; text: string } {
  if (total_difference > 0) return { mood: 'angry', text: `Надплатил си ${formatEur(total_difference)}. Ето къде.` };
  if (checked === 0) return { mood: 'neutral', text: 'Не намерих тези продукти сигурно в данните. Не гадая.' };
  if (mismatched === 0) return { mood: 'happy', text: 'Всичко съвпада. Браво на магазина.' };
  return { mood: 'happy', text: 'Платил си по-малко от обявеното. Не се оплаквам.' };
}

const productWord = (n: number) => (n === 1 ? 'продукт' : 'продукта');

function summarySentence({ checked, mismatched }: ReceiptResponse['summary']): string {
  if (checked === 0) return 'Нито един ред не беше намерен сигурно в официалните данни.';
  if (mismatched === 0) {
    return checked === 1
      ? 'Провереният продукт съвпада с обявената цена.'
      : `Всички ${checked} проверени продукта съвпадат с обявените цени.`;
  }
  return `${mismatched} от ${checked} ${productWord(checked)} ${mismatched === 1 ? 'не съвпада' : 'не съвпадат'}.`;
}

export default function ReceiptScreen() {
  const [step, setStep] = useState<Step>({ kind: 'start' });
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [picking, setPicking] = useState<PhotoSource | null>(null);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);
  const [share, setShare] = useState<ShareState>({ kind: 'idle' });

  const check = async (uri: string) => {
    setStep({ kind: 'checking' });
    setShare({ kind: 'idle' });
    try {
      const data = await api.postReceipt(uri);
      setStep(data.needs_review.length > 0 ? { kind: 'review', data } : { kind: 'result', data });
    } catch (e) {
      setStep({ kind: 'error', message: errorText(e) });
    }
  };

  const takePhoto = async (source: PhotoSource) => {
    setPhotoProblem(null);
    setPicking(source);
    try {
      const uri = await getReceiptPhoto(source);
      if (!uri) return; // cancelled: stay where we are
      deleteReceiptPhoto(photoUri);
      setPhotoUri(uri);
      await check(uri);
    } catch (e) {
      setPhotoProblem(errorText(e));
      setStep({ kind: 'start' });
    } finally {
      setPicking(null);
    }
  };

  const startOver = () => {
    deleteReceiptPhoto(photoUri);
    setPhotoUri(null);
    setPhotoProblem(null);
    setShare({ kind: 'idle' });
    setStep({ kind: 'start' });
  };

  const onShare = async () => {
    if (!photoUri) return;
    setShare({ kind: 'busy' });
    try {
      await shareEvidence(photoUri);
      setShare({ kind: 'idle' });
    } catch (e) {
      setShare({ kind: 'failed', message: errorText(e) });
    }
  };

  const banner = USE_MOCKS ? <MockBanner /> : null;
  const photoButtons = (primaryTitle: string) => (
    <>
      <Button
        title={primaryTitle}
        onPress={() => takePhoto('camera')}
        loading={picking === 'camera'}
        disabled={picking !== null}
        accessibilityHint="Отваря камерата"
      />
      <Button
        title="Избери от галерията"
        variant="secondary"
        onPress={() => takePhoto('library')}
        loading={picking === 'library'}
        disabled={picking !== null}
        accessibilityHint="Отваря снимките на телефона"
      />
    </>
  );

  switch (step.kind) {
    case 'checking':
      return (
        <Screen banner={banner} scroll={false}>
          <LoadingState text="Ценко чете бележката… Това може да отнеме до минута." />
        </Screen>
      );

    case 'error':
      return (
        <Screen
          banner={banner}
          footer={
            <>
              {photoUri ? <Button title="Опитай пак" onPress={() => check(photoUri)} /> : null}
              <Button
                title="Снимай отново"
                variant={photoUri ? 'secondary' : 'primary'}
                onPress={() => takePhoto('camera')}
                loading={picking === 'camera'}
                disabled={picking !== null}
              />
            </>
          }>
          <View accessibilityLiveRegion="assertive" style={styles.block}>
            <CenkoSays text="Не успях да проверя бележката." />
            <AppText variant="bodyLarge">{step.message}</AppText>
          </View>
        </Screen>
      );

    case 'review':
      return (
        <ReviewView
          data={step.data}
          banner={banner}
          footer={photoButtons(isNotPublishedYet(step.data) ? 'Снимай друга бележка' : 'Снимай отново')}
        />
      );

    case 'result':
      return (
        <ResultView
          data={step.data}
          banner={banner}
          share={share}
          canShare={!!photoUri && step.data.lines.some(hasSource)}
          onShare={onShare}
          onStartOver={startOver}
        />
      );

    default:
      return (
        <Screen banner={banner} footer={photoButtons('Снимай бележката')}>
          <CenkoSays text="Снимай бележката. Ще проверя всеки ред." />
          <HeroNumber
            label="Над обявеното пред КЗП"
            value="–,–– €"
            caption="Снимай касовата бележка. Ценко сравнява всеки ред с цената, която магазинът е обявил пред държавата за същия ден."
            accessibilityLabel="Още няма проверена бележка. Снимай касовата бележка. Ценко сравнява всеки ред с цената, която магазинът е обявил пред държавата за същия ден."
          />
          {photoProblem ? (
            <Card>
              <AppText variant="body" color="hot" accessibilityLiveRegion="polite">
                {photoProblem}
              </AppText>
            </Card>
          ) : null}
          <Legend />
          <AppText variant="label">
            Цените за деня се публикуват на следващия ден: днешна бележка може да се провери утре.
          </AppText>
          <AppText variant="label">Снимката се изтрива след проверката.</AppText>
        </Screen>
      );
  }
}

/** What the result will show: each status with its icon and words. */
function Legend() {
  return (
    <Card>
      <AppText variant="strong" accessibilityRole="header">
        Какво ще видиш за всеки ред
      </AppText>
      {LEGEND.map((s) => (
        <View key={s} style={styles.legendRow} accessible accessibilityLabel={STATUS_LABEL[s]}>
          <StatusIcon status={s} />
          <AppText variant="body" color={STATUS_COLOR[s]}>
            {STATUS_LABEL[s]}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

function ResultView({
  data,
  banner,
  share,
  canShare,
  onShare,
  onStartOver,
}: {
  data: ReceiptResponse;
  banner: ReactNode;
  share: ShareState;
  canShare: boolean;
  onShare: () => void;
  onStartOver: () => void;
}) {
  const { summary, store, date } = data;
  const overpaid = summary.total_difference > 0;
  const notFound = data.lines.filter((l) => l.status === 'not_found').length;
  const says = verdict(summary);

  return (
    <Screen
      banner={banner}
      footer={
        <>
          {canShare ? (
            <>
              {/* Next to the button, so it is seen where the user tapped. */}
              {share.kind === 'failed' ? (
                <AppText variant="body" color="hot" accessibilityLiveRegion="polite">
                  {share.message}
                </AppText>
              ) : (
                <AppText variant="label">{PRIVACY_NOTE}</AppText>
              )}
              <Button
                title="Сподели доказателство"
                onPress={onShare}
                loading={share.kind === 'busy'}
                accessibilityHint="Прави картинка с бележката и официалните цени и отваря споделянето"
              />
            </>
          ) : null}
          <Button
            title="Провери друга бележка"
            variant={canShare ? 'secondary' : 'primary'}
            onPress={onStartOver}
          />
        </>
      }>
      <CenkoSays mood={says.mood} text={says.text} />
      <HeroNumber
        label={store ? `Над обявеното пред КЗП · ${store.chain}` : 'Над обявеното пред КЗП'}
        value={overpaid ? formatEurDiff(summary.total_difference) : formatEur(0)}
        tone={overpaid ? 'hot' : 'accent'}
        caption={summarySentence(summary)}
      />
      {date || store ? (
        <AppText variant="label">
          {[date ? `Бележка от ${formatDate(date)}` : null, store?.name].filter(Boolean).join(' · ')}
        </AppText>
      ) : null}
      <View>
        {data.lines.map((line, i) => (
          <Animated.View key={`${i}-${line.text}`} entering={FadeInDown.delay(300 + Math.min(i, 10) * 70).duration(320)}>
            <LineRow line={line} />
          </Animated.View>
        ))}
      </View>

      {notFound > 0 ? (
        <AppText variant="label">
          {notFound === 1
            ? '1 ред не е намерен сигурно в данните. Показан е, но не се брои в разликата.'
            : `${notFound} реда не са намерени сигурно в данните. Показани са, но не се броят в разликата.`}
        </AppText>
      ) : null}
      <AppText variant="label">
        Една бележка показва една покупка: Ценко посочва несъответствието и източника, всеки може да провери.
        Снимката се изтрива след проверката.
      </AppText>
    </Screen>
  );
}

const qtyText = (q: number) => String(q).replace('.', ',');

function LineRow({ line }: { line: ReceiptLine }) {
  const p = usePalette();
  const color = STATUS_COLOR[line.status];
  const counted = line.status !== 'not_found' && line.reported_price !== null;
  const showDiff = counted && line.difference !== null && line.difference !== 0;

  const spoken = [
    line.text,
    STATUS_LABEL[line.status],
    `Платено ${formatEur(line.paid_unit_price)}${line.quantity !== 1 ? ` за брой, количество ${qtyText(line.quantity)}` : ''}`,
    counted && line.reported_price !== null ? `Обявено ${formatEur(line.reported_price)}` : null,
    showDiff && line.difference !== null ? `Разлика ${formatEurDiff(line.difference)}` : null,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View style={[styles.line, { borderBottomColor: p.line }]}>
      <View style={styles.lineMain} accessible accessibilityLabel={spoken}>
        <StatusIcon status={line.status} />
        <View style={styles.lineText}>
          <AppText variant="strong">{line.text}</AppText>
          <AppText variant="label" color={color}>
            {STATUS_LABEL[line.status]}
          </AppText>
          {counted && line.reported_price !== null ? (
            <AppText variant="label">Обявено: {formatEur(line.reported_price)}</AppText>
          ) : null}
        </View>
        <View style={styles.amount}>
          <AppText variant="strong">{formatEur(line.paid_unit_price)}</AppText>
          {line.quantity !== 1 ? <AppText variant="label">× {qtyText(line.quantity)}</AppText> : null}
          {showDiff && line.difference !== null ? (
            <AppText variant="label" color={color}>
              {formatEurDiff(line.difference)}
            </AppText>
          ) : null}
        </View>
      </View>
      {counted && line.source ? (
        <View style={styles.source}>
          <SourceNote
            detail={`архив ${formatDate(line.source.date)} · ${line.source.file}${line.source.row ? `, ред ${line.source.row}` : ''}`}
          />
        </View>
      ) : null}
    </View>
  );
}

/** The backend could not read everything, so nothing was compared: show why, ask for a new photo. */
function ReviewView({
  data,
  banner,
  footer,
}: {
  data: ReceiptResponse;
  banner: ReactNode;
  footer: ReactNode;
}) {
  const late = isNotPublishedYet(data);
  return (
    <Screen banner={banner} footer={footer}>
      <View style={styles.block} accessibilityLiveRegion="polite">
        <CenkoSays text={late ? 'Цените за този ден още не са публикувани.' : 'Бележката не се прочете докрай.'} />
        <AppText variant="bodyLarge">
          {late
            ? `Магазините подават цените си пред КЗП на следващия ден. Провери бележката${data.date ? ` от ${formatDate(data.date)}` : ''} утре.`
            : 'За да не сгреши, Ценко не сравнява нищо, докато не прочете бележката сигурно. Снимай я отново на светло, изправена и цялата в кадър.'}
        </AppText>
      </View>
      <Card>
        <AppText variant="strong" accessibilityRole="header">
          {late ? 'Какво каза сървърът' : 'Какво не се прочете'}
        </AppText>
        {data.needs_review.map((r, i) => (
          <AppText key={i} variant="body">
            {r.line_no !== null ? `Ред ${r.line_no}: ` : '• '}
            {r.reason}
          </AppText>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 32 },
  line: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  lineMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lineText: { flex: 1, gap: 2 },
  amount: { alignItems: 'flex-end', gap: 2 },
  source: { paddingLeft: 34 },
});
