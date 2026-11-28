import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { CenkoSays } from '@/components/Cenko';
import { HeroNumber } from '@/components/HeroNumber';
import { ErrorState, LoadingState } from '@/components/LoadingState';
import { MockBanner } from '@/components/MockBanner';
import { Screen } from '@/components/Screen';
import { SourceNote } from '@/components/SourceNote';
import { api, USE_MOCKS } from '@/lib/api/client';
import type { AuditItem, AuditKind } from '@/lib/api/types';
import { AUDIT_KIND, countWord, heroKind, kindCounts, type KindCount } from '@/lib/audit';
import { formatDate, formatInt } from '@/lib/format';
import { useRequest } from '@/lib/useRequest';
import { font } from '@/theme/fonts';
import { usePalette } from '@/theme/ThemeProvider';
import { gutter, minTarget, radius } from '@/theme/tokens';

const PREVIEW = 3; // items shown per kind before „Покажи още“
const TOP_CHAINS = 6; // chain chips shown

const countText = (c: KindCount) => `${c.atLeast ? 'поне ' : ''}${formatInt(c.count)}`;

/**
 * „Одит на държавата“ (Л3): GET /audit. Problems in the official data, each
 * with the file and date it comes from. Data problems, not accusations.
 */
export default function AuditScreen() {
  const audit = useRequest(() => api.getAudit(), 'audit');
  const [kind, setKind] = useState<AuditKind | 'all'>('all');
  const [chain, setChain] = useState<string | null>(null);
  const banner = USE_MOCKS ? <MockBanner /> : null;

  const items = useMemo(() => (audit.status === 'ok' ? audit.data.items : []), [audit]);
  // The chains with the most findings (of the chosen kind), for the chips.
  const chains = useMemo(() => {
    const n = new Map<string, number>();
    for (const i of items) if (kind === 'all' || i.kind === kind) n.set(i.chain, (n.get(i.chain) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, TOP_CHAINS);
  }, [items, kind]);

  if (audit.status === 'loading') {
    return (
      <Screen banner={banner} scroll={false}>
        <LoadingState text="Ценко рови в държавните данни…" />
      </Screen>
    );
  }
  if (audit.status === 'error') {
    return (
      <Screen banner={banner} scroll={false}>
        <ErrorState message={audit.error} onRetry={audit.reload} />
      </Screen>
    );
  }

  const data = audit.data;
  const counts = kindCounts(data);
  const hero = heroKind(counts);
  const date = data.date ? formatDate(data.date) : null;

  if (!hero) {
    return (
      <Screen banner={banner}>
        <CenkoSays mood="happy" text="Днес данните са чисти. Рядко се случва." />
        <AppText variant="display">Няма находки{date ? ` за ${date}` : ''}.</AppText>
        <AppText variant="bodyLarge">Днес не открихме проблеми в държавните данни.</AppText>
      </Screen>
    );
  }

  const shownKinds = kind === 'all' ? counts : counts.filter((c) => c.kind === kind);
  // A chain chosen for another kind may not be in this kind's list: then show all chains.
  const activeChain = chain !== null && chains.some(([c]) => c === chain) ? chain : null;

  return (
    <Screen banner={banner}>
      <CenkoSays mood="angry" text="Проверих държавните данни. Не съм впечатлен." />

      <HeroNumber
        label={`В държавните данни${date ? ` · ${date}` : ''}`}
        value={`${formatInt(hero.count)}${hero.atLeast ? '+' : ''}`}
        tone="hot"
        caption={`${countWord(hero.kind, hero.count)}. ${AUDIT_KIND[hero.kind].explain}`}
        accessibilityLabel={`${countText(hero)} ${countWord(hero.kind, hero.count)} в държавните данни${
          date ? ` за ${date}` : ''
        }.`}
      />
      <SourceNote detail={date ? `архив ${date}` : 'отворени данни'} />

      <KindBars counts={counts} value={kind} onChange={(k) => setKind(k === kind ? 'all' : k)} />

      {chains.length > 1 ? <ChainChips chains={chains} value={activeChain} onChange={setChain} /> : null}

      {shownKinds.map((c) => (
        <KindSection
          key={`${c.kind}-${activeChain ?? ''}`}
          count={c}
          chain={activeChain}
          items={data.items.filter((i) => i.kind === c.kind && (!activeChain || i.chain === activeChain))}
        />
      ))}

      <Card style={styles.note}>
        <AppText variant="strong">Несъответствия, не обвинения</AppText>
        <AppText variant="body" color="muted">
          Това са грешки в данните, които веригите сами подават към КЗП. Всяка находка води до файла и реда, от който
          идва, така че всеки може да провери.
        </AppText>
      </Card>
    </Screen>
  );
}

/** „Какво намерихме“: every kind with a bar for its size. Tap one to show only it. */
function KindBars({
  counts,
  value,
  onChange,
}: {
  counts: KindCount[];
  value: AuditKind | 'all';
  onChange: (k: AuditKind) => void;
}) {
  const max = Math.max(...counts.map((c) => c.count));
  return (
    <View style={styles.block}>
      <AppText variant="title">Какво намерихме</AppText>
      <AppText variant="label">
        {value === 'all' ? 'Докосни ред, за да видиш само него.' : 'Докосни избрания ред пак, за да видиш всички.'}
      </AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel="Вид находка" style={styles.bars}>
        {[...counts]
          .sort((x, y) => y.count - x.count)
          .map((c, i) => (
            <KindBar
              key={c.kind}
              count={c}
              share={c.count / max}
              index={i}
              selected={value === c.kind}
              dimmed={value !== 'all' && value !== c.kind}
              onPress={() => onChange(c.kind)}
            />
          ))}
      </View>
    </View>
  );
}

function KindBar({
  count,
  share,
  index,
  selected,
  dimmed,
  onPress,
}: {
  count: KindCount;
  share: number;
  index: number;
  selected: boolean;
  dimmed: boolean;
  onPress: () => void;
}) {
  const p = usePalette();
  const reduce = useReducedMotion();
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.set(reduce ? share : withDelay(250 + index * 90, withTiming(share, { duration: 700 })));
  }, [share, index, reduce, grow]);
  const fill = useAnimatedStyle(() => ({
    width: `${Math.max(grow.get(), 0.02) * 100}%`,
  }));
  const title = AUDIT_KIND[count.kind].title;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}: ${countText(count)}`}
      style={[
        styles.bar,
        {
          borderColor: selected ? p.hot : 'transparent',
          backgroundColor: selected ? p.surface : 'transparent',
        },
        dimmed && styles.dimmed,
      ]}>
      <View style={styles.barHead}>
        <AppText variant="strong" style={styles.flex}>
          {title}
        </AppText>
        <AppText variant="strong" color="hot">
          {countText(count)}
        </AppText>
      </View>
      <View style={[styles.track, { backgroundColor: p.line }]}>
        <Animated.View style={[styles.fill, { backgroundColor: p.hot }, fill]} />
      </View>
    </Pressable>
  );
}

/** The chains with the most findings, to narrow the list down. */
function ChainChips({
  chains,
  value,
  onChange,
}: {
  chains: [string, number][];
  value: string | null;
  onChange: (c: string | null) => void;
}) {
  const p = usePalette();
  const options: { value: string | null; label: string }[] = [
    { value: null, label: 'Всички вериги' },
    ...chains.map(([c, n]) => ({ value: c, label: `${c} · ${formatInt(n)}` })),
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      style={styles.chipsRow}
      accessibilityRole="radiogroup"
      accessibilityLabel="Верига">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.label}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.chip, on ? { backgroundColor: p.fg, borderColor: p.fg } : { borderColor: p.line }]}>
            <AppText variant="label" style={{ color: on ? p.bg : p.fg }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function KindSection({ count, chain, items }: { count: KindCount; chain: string | null; items: AuditItem[] }) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  const info = AUDIT_KIND[count.kind];
  const visible = all ? items : items.slice(0, PREVIEW);
  const more = items.length - visible.length;

  return (
    <View style={styles.block}>
      <View style={styles.sectionHead}>
        <AppText variant="title" style={styles.flex}>
          {info.title}
        </AppText>
        <AppText variant="title" color="hot">
          {chain ? formatInt(items.length) : countText(count)}
        </AppText>
      </View>
      <AppText variant="body" color="muted">
        {chain ? `${chain}. ` : ''}
        {info.explain}
      </AppText>
      {visible.map((item, i) => (
        <Animated.View
          key={`${item.source.file}-${item.source.row ?? i}-${i}`}
          entering={FadeInDown.delay((i % PREVIEW) * 60).duration(320)}>
          <AuditCard item={item} />
        </Animated.View>
      ))}
      {more > 0 ? (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button" style={styles.more}>
          <AppText variant="strong" color="accent">
            Покажи още {formatInt(more)}
          </AppText>
        </Pressable>
      ) : null}
      {!chain && count.count > items.length ? (
        <AppText variant="label">
          Показани са {formatInt(items.length)} от {countText(count)}. Всички са в държавния архив.
        </AppText>
      ) : null}
    </View>
  );
}

const NUMBER = /(\d+(?:[.,]\d+)?)/;

/**
 * The backend keeps each value exactly as the chain's file has it: "3.2900", or even
 * "1.8900000000000001". Shown as a price, to the cent, with a decimal comma ("3,29", "1,89").
 * Whole numbers ("0", a product code) stay as they are.
 */
function asPrice(raw: string): string {
  const m = /^(\d+)[.,](\d+)$/.exec(raw);
  if (!m) return raw;
  return m[2].length <= 2 ? `${m[1]},${m[2]}` : Number(`${m[1]}.${m[2]}`).toFixed(2).replace('.', ',');
}

/** The backend's sentence with its numbers in bold, decimals with a comma as in Bulgarian. */
function Details({ text }: { text: string }) {
  return (
    <AppText variant="body">
      {text.split(NUMBER).map((part, i) =>
        i % 2 === 1 ? (
          <AppText key={i} variant="strong" color="hot">
            {asPrice(part)}
          </AppText>
        ) : (
          part
        ),
      )}
    </AppText>
  );
}

function AuditCard({ item }: { item: AuditItem }) {
  const p = usePalette();
  const source = [
    item.source.file,
    item.source.row ? `ред ${formatInt(item.source.row)}` : null,
    formatDate(item.source.date),
  ]
    .filter(Boolean)
    .join(' · ');
  const title = item.product_name ?? item.chain;
  return (
    <View
      style={[styles.card, { backgroundColor: p.surface }]}
      accessible
      accessibilityLabel={[title, item.chain, item.store_name, item.details, `Източник: ${source}`]
        .filter(Boolean)
        .join('. ')}>
      <View style={[styles.stripe, { backgroundColor: p.hot }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={[styles.badge, { borderColor: p.line, backgroundColor: p.bg }]}>
            <AppText variant="label" style={[styles.badgeText, { color: p.fg }]} numberOfLines={1}>
              {item.chain}
            </AppText>
          </View>
        </View>
        <AppText variant="strong">{title}</AppText>
        {item.product_name && item.store_name ? (
          <AppText variant="label" numberOfLines={2}>
            {item.store_name}
          </AppText>
        ) : null}
        <View style={[styles.quote, { backgroundColor: p.bg }]}>
          <Details text={item.details} />
        </View>
        <AppText variant="label" numberOfLines={1} ellipsizeMode="middle">
          Източник: {source}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { gap: 10, paddingTop: 8 },
  bars: { gap: 6, marginTop: 4 },
  bar: {
    borderWidth: 1.5,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    minHeight: minTarget,
    marginHorizontal: -12,
  },
  dimmed: { opacity: 0.45 },
  barHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  chipsRow: { marginHorizontal: -gutter, flexGrow: 0 },
  chips: { gap: 8, paddingVertical: 4, paddingHorizontal: gutter },
  chip: {
    minHeight: minTarget,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  more: { minHeight: minTarget, justifyContent: 'center' },
  card: { flexDirection: 'row', borderRadius: radius.lg, overflow: 'hidden' },
  stripe: { width: 4 },
  cardBody: { flex: 1, padding: 16, gap: 8 },
  cardTop: { flexDirection: 'row' },
  badge: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 2,
    maxWidth: '100%',
  },
  badgeText: { fontFamily: font.extrabold, letterSpacing: 0.3 },
  quote: {
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  note: { marginTop: 8, gap: 6 },
});
