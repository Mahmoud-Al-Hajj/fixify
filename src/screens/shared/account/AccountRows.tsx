import { router } from 'expo-router';

import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';

import { confirmLogout } from './confirmLogout';

// The rows both Accounts show. One component per row, because ListGroup draws
// a divider only between its direct children and a Fragment counts as one.
export function EmailRow({ email }: { email: string }) {
  return (
    <ListRow leadingIcon="mail-outline" title={email} accessibilityLabel={`Email: ${email}`} />
  );
}

export function PhoneRow({ phone }: { phone: string }) {
  return (
    <ListRow leadingIcon="call-outline" title={phone} accessibilityLabel={`Phone: ${phone}`} />
  );
}

export function EditDetailsRow({ href }: { href: '/edit-details' | '/edit-profile' }) {
  return (
    <ListRow
      leadingIcon="create-outline"
      title="Edit name and phone"
      accessibilityLabel="Edit name and phone"
      onPress={() => router.push(href)}
    />
  );
}

// Log out is reachable in every state, including a failed first load.
export function LogOutGroup() {
  return (
    <ListGroup>
      <ListRow
        leadingIcon="log-out-outline"
        title="Log out"
        tone="destructive"
        accessibilityLabel="Log out"
        onPress={confirmLogout}
      />
    </ListGroup>
  );
}
