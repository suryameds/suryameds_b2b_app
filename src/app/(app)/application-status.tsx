import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { Logo } from '@/components/logo';
import { AppText, Button, Card, Field, Fields, Notice, Row, Screen, StatusBadge } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useMe } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { colors, maxFormWidth, space } from '@/theme';

type Icon = ComponentProps<typeof Ionicons>['name'];
const REVIEW = { icon: 'time-outline' as Icon, title: 'Registration received', text: "Your business account is being reviewed. We'll notify you when there's an update." };
const CFG: Record<string, { icon: Icon; title: string; text: string }> = {
  SUBMITTED: REVIEW,
  UNDER_REVIEW: REVIEW,
  ACTION_REQUIRED: { icon: 'alert-circle-outline', title: 'Action required', text: 'Our reviewer needs a few changes before your account can be approved.' },
  REJECTED: { icon: 'close-circle-outline', title: 'Application not approved', text: 'Your application could not be approved.' },
  SUSPENDED: { icon: 'ban-outline', title: 'Account suspended', text: 'Portal access is temporarily suspended. Please contact your account manager.' },
  BLOCKED: { icon: 'ban-outline', title: 'Account blocked', text: 'Portal access for this business is blocked.' },
};

export default function ApplicationStatus() {
  const router = useRouter();
  const me = useMe();
  const { signOut } = useSession();
  const data = me.data;
  const refresh = () => me.refetch();

  const shell = (children: React.ReactNode) => (
    <Screen edges={['top', 'bottom']} maxWidth={maxFormWidth + 160} onRefresh={refresh} refreshing={me.isRefetching} contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <Logo height={40} />
      {children}
    </Screen>
  );

  if (!data) return shell(null);

  if (data.membership?.status === 'DISABLED')
    return shell(
      <Card style={{ gap: space.md }}>
        <AppText size="xl" weight="bold">
          Access disabled
        </AppText>
        <AppText>Your access to this business account has been disabled by its administrator.</AppText>
        <Button title="Sign out" variant="outline" onPress={signOut} />
      </Card>,
    );

  const org = data.org;
  if (!org)
    return shell(
      <Card style={{ gap: space.md }}>
        <AppText size="xl" weight="bold">
          Application status
        </AppText>
        <AppText tone="muted">We could not find a business application for this account yet.</AppText>
        <Button title="Have an invitation? Join a business" variant="outline" onPress={() => router.push('/invite')} />
        <Button title="Sign out" variant="ghost" onPress={signOut} />
      </Card>,
    );

  const cfg = CFG[org.status] ?? { icon: 'time-outline' as Icon, title: 'Application status', text: '' };
  const comment = org.status === 'REJECTED' ? org.rejection_reason : org.action_required_comment;
  return shell(
    <Card style={{ gap: space.lg }}>
      <Row style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <Ionicons name={cfg.icon} size={32} color={colors.primary} />
        <View style={{ flex: 1, gap: space.xs }}>
          <AppText size="xl" weight="bold" accessibilityRole="header">
            {cfg.title}
          </AppText>
          <AppText tone="muted">{cfg.text}</AppText>
        </View>
      </Row>
      <Fields>
        <Field label="Business" value={org.business_name} />
        <Field label="Reference" value={org.application_ref} mono />
        <Field label="Submitted" value={formatDate(org.submitted_at)} />
        <Field label="Status" value={<StatusBadge status={org.status} />} />
      </Fields>
      {comment ? (
        <Notice tone="warning">
          {`Reviewer comment: ${comment}`}
          {org.status === 'ACTION_REQUIRED' && org.action_required_areas?.length ? `\nNeeds attention: ${org.action_required_areas.join(', ')}` : ''}
        </Notice>
      ) : null}
      {org.status === 'ACTION_REQUIRED' && data.membership?.role === 'BUSINESS_ADMIN' && <Button title="Update application" onPress={() => router.push('/onboarding')} />}
      <Button title="Check again" variant="outline" loading={me.isRefetching} onPress={refresh} />
      <Button title="Sign out" variant="ghost" onPress={signOut} />
    </Card>,
  );
}
