import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';

/** Marks a design preview and says who builds the real screen. Remove with the preview. */
export function PreviewNote({ children }: { children: string }) {
  return (
    <Card>
      <AppText variant="label">{children}</AppText>
    </Card>
  );
}
