import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { Link } from '@/components/ui/Link';
import { Notice } from '@/components/ui/Notice';
import { Screen } from '@/components/ui/Screen';
import { Spinner } from '@/components/ui/Spinner';
import { TextInput } from '@/components/ui/TextInput';
import { Typography } from '@/components/ui/Typography';
import {
  PARTS_MAX,
  partsFormStore,
  type PartRow,
  type PartRowErrors,
} from '@/stores/PartsFormStore';
import { providerJobStore, REQUEST_NOT_FOUND_MESSAGE } from '@/stores/ProviderJobStore';
import { theme } from '@/theme/theme';

export interface PartsFormScreenProps {
  // Null when the route's id isn't a request id.
  jobId: string | null;
}

// Back to the job once the server saved the list; it refetches on focus.
async function save(): Promise<void> {
  if (await partsFormStore.submit()) {
    router.back();
  }
}

interface PartRowCardProps {
  row: PartRow;
}

const PartRowCard = observer(function PartRowCard({ row }: PartRowCardProps) {
  const store = partsFormStore;
  const errors: PartRowErrors | undefined = store.rowErrors[row.key];
  const editable = !store.isSubmitting;
  return (
    <Card variant="flat">
      <View style={styles.card}>
        <TextInput
          label="Part"
          value={row.name}
          onChangeText={(text) => store.setField(row.key, 'name', text)}
          error={errors?.name}
          editable={editable}
        />
        <View style={styles.fields}>
          <View style={styles.grow}>
            <TextInput
              label="Quantity"
              value={row.quantity}
              onChangeText={(text) => store.setField(row.key, 'quantity', text)}
              error={errors?.quantity}
              helperText={row.unit ?? undefined}
              keyboardType="number-pad"
              editable={editable}
            />
          </View>
          <View style={styles.grow}>
            <TextInput
              label="Price"
              value={row.price}
              onChangeText={(text) => store.setField(row.key, 'price', text)}
              error={errors?.price}
              helperText="Optional, each"
              keyboardType="decimal-pad"
              editable={editable}
            />
          </View>
        </View>
        <Link
          label="Remove"
          accessibilityLabel={`Remove ${row.name.trim() || 'this part'}`}
          variant="destructive"
          disabled={store.isSubmitting}
          onPress={() => store.removeRow(row.key)}
        />
      </View>
    </Card>
  );
});

// The provider's parts list for one job, saved whole. No design exists; it
// borrows the form layout of the booking and quote forms, with a flat card per
// part as on the job screen.
export const PartsFormScreen = observer(function PartsFormScreen({ jobId }: PartsFormScreenProps) {
  // The job screen underneath holds this job and its parts while the form is open.
  const isHeld =
    jobId !== null && providerJobStore.jobId === jobId && providerJobStore.brief !== null;

  useFocusEffect(
    useCallback(() => {
      if (jobId !== null && isHeld) {
        partsFormStore.open(jobId, providerJobStore.parts);
      }
    }, [jobId, isHeld]),
  );

  const store = partsFormStore;

  if (!isHeld || store.jobId !== jobId) {
    return (
      <Screen edges={['right', 'bottom', 'left']} background="surface.background">
        <View style={styles.state}>
          {!isHeld ? (
            <EmptyState message={REQUEST_NOT_FOUND_MESSAGE} />
          ) : (
            <Spinner accessibilityLabel="Opening the parts list" />
          )}
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView>
        <View style={styles.content}>
          {store.rows.length === 0 ? (
            <EmptyState message="No parts yet. Add what this job needs." />
          ) : (
            store.rows.map((row) => <PartRowCard key={row.key} row={row} />)
          )}
          <Button
            label="Add a part"
            variant="outlinePrimary"
            fullWidth
            disabled={!store.canAddRow || store.isSubmitting}
            onPress={() => store.addRow()}
          />
          {!store.canAddRow ? (
            <Typography variant="bodyM" color="textMuted.default" align="center">
              A job can list up to {PARTS_MAX} parts.
            </Typography>
          ) : null}
          {store.error ? <Notice message={store.error} /> : null}
          <Button label="Save parts" fullWidth loading={store.isSubmitting} onPress={save} />
        </View>
      </FormScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  state: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  // FormScrollView has no vertical padding, and a long list would meet the header.
  content: {
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  card: {
    gap: theme.spacing.sm,
  },
  fields: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  grow: {
    flex: 1,
  },
});
