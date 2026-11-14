import { observer } from 'mobx-react-lite';

import { Sheet } from '@/components/ui/Sheet';
import { Typography } from '@/components/ui/Typography';
import { formatPrice } from '@/lib/price';
import { providerJobStore } from '@/stores/ProviderJobStore';

// The server took Mark as complete (approved 2026-11-14, step 5d): the sheet
// hands over the next step, the cash to collect, which stays the footer's
// Mark as paid, asked about first.
export const JobCompletedSheet = observer(function JobCompletedSheet() {
  const store = providerJobStore;
  const name = store.job?.otherPartyName ?? 'The customer';
  const price = store.job?.price ?? null;
  const amount = price === null ? '' : ` ${formatPrice(price)}`;
  return (
    <Sheet
      visible={store.completed}
      onClose={() => store.dismissCompleted()}
      title="Job complete"
      variant="success"
      closeLabel="Done">
      <Typography variant="body" color="text.heading" align="center">
        {name} can now review your work.
      </Typography>
      <Typography variant="body" color="textMuted.default" align="center">
        When {name} pays you{amount} in cash, mark it as paid.
      </Typography>
    </Sheet>
  );
});
