import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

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
import { usePalette } from '@/theme/ThemeProvider';
import { minTarget, radius } from '@/theme/tokens';

const PREVIEW = 3; // items shown per kind before „Покажи всички“

const countText = (c: KindCount) => `${c.atLeast ? 'поне ' : ''}${formatInt(c.count)}`;

/**
 * „Одит на държавата“ (Л3): GET /audit. Problems in the official data, each
 * with the file and date it comes from. Data problems, not accusations.
 */
export default function AuditScreen() {
  const audit = useRequest(() => api.getAudit(), 'audit');
  const [filter, setFilter] = useState<AuditKind | 'all'>('all');
  const banner = USE_MOCKS ? <MockBanner /> : null;

  if (audit.status === 'loading') {
    return (
      <Screen banner={banner} scroll={false}>
        <LoadingState text="Зареждам находките…" />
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

  const shown = filter === 'all' ? counts : counts.filter((c) => c.kind === filter);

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

      <KindFilter counts={counts} value={filter} onChange={setFilter} />

      {shown.map((c) => (
        <KindSection key={c.kind} count={c} items={data.items.filter((i) => i.kind === c.kind)} />
      ))}

      <AppText variant="label">
        Това са грешки в данните, които веригите сами подават към КЗП. Показваме несъответствия, не обвинения.
      </AppText>
    </Screen>
  );
}

function KindFilter({
  counts,
  value,
  onChange,
}: {
  counts: KindCount[];
  value: AuditKind | 'all';
  onChange: (v: AuditKind | 'all') => void;
}) {
  const p = usePalette();
  const options: { value: AuditKind | 'all'; label: string }[] = [
    { value: 'all', label: 'Всички' },
    ...counts.map((c) => ({ value: c.kind, label: `${AUDIT_KIND[c.kind].title} · ${countText(c)}` })),
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      accessibilityRole="radiogroup"
      accessibilityLabel="Вид находка">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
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

function KindSection({ count, items }: { count: KindCount; items: AuditItem[] }) {
  const [all, setAll] = useState(false);
  const info = AUDIT_KIND[count.kind];
  const visible = all ? items : items.slice(0, PREVIEW);
  const more = items.length - visible.length;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <AppText variant="title" style={styles.flex}>
          {info.title}
        </AppText>
        <AppText variant="title" color="hot">
          {countText(count)}
        </AppText>
      </View>
      <AppText variant="body" color="muted">
        {info.explain}
      </AppText>
      {visible.map((item, i) => (
        <Animated.View
          key={`${item.source.file}-${item.source.row ?? i}-${i}`}
          entering={FadeInDown.delay(Math.min(i, 6) * 60).duration(320)}>
          <AuditCard item={item} />
        </Animated.View>
      ))}
      {more > 0 ? (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button" style={styles.more}>
          <AppText variant="strong" color="accent">
            Покажи още {more}
          </AppText>
        </Pressable>
      ) : null}
      {count.count > items.length ? (
        <AppText variant="label">
          Показани са {formatInt(items.length)} от {countText(count)}. Всички са в държавния архив.
        </AppText>
      ) : null}
    </View>
  );
}

function AuditCard({ item }: { item: AuditItem }) {
  const where = [item.chain, item.store_name].filter(Boolean).join(' · ');
  const source = [item.source.file, formatDate(item.source.date), item.source.row ? `ред ${item.source.row}` : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <Card>
      <View style={styles.cardText}>
        <AppText variant="strong">{item.product_name ?? item.chain}</AppText>
        {item.product_name ? <AppText variant="label">{where}</AppText> : null}
      </View>
      <AppText variant="body">{item.details}</AppText>
      <AppText variant="label" accessibilityLabel={`Източник: ${source}`}>
        Източник: {source}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { gap: 8, paddingVertical: 4 },
  chip: {
    minHeight: minTarget,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: 10, paddingTop: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  flex: { flex: 1 },
  cardText: { gap: 2 },
  more: { minHeight: minTarget, justifyContent: 'center' },
});
