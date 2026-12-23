import { DocumentList } from '@/components/org-sections';
import { AppText, Card, ErrorState, LoadingState, Screen } from '@/components/ui';
import { useOrg } from '@/lib/queries';
import { space } from '@/theme';

export default function Documents() {
  const q = useOrg();
  return (
    <Screen title="Business documents" back onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      {q.isLoading ? (
        <LoadingState label="Loading documents…" count={3} />
      ) : q.isError || !q.data ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <Card style={{ gap: space.md }}>
          <AppText size="sm" tone="muted">
            Uploading a new file of the same type replaces the previous one and is sent for review.
          </AppText>
          <DocumentList documents={q.data.documents} editable={q.data.role === 'BUSINESS_ADMIN'} />
        </Card>
      )}
    </Screen>
  );
}
