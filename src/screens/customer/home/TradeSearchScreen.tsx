import { router, useFocusEffect } from 'expo-router';
import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormScrollView } from '@/components/ui/FormScrollView';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { SearchField } from '@/components/ui/SearchField';
import { Spinner } from '@/components/ui/Spinner';
import { LOAD_STATE } from '@/lib/loadState';
import { tradeIcon } from '@/lib/tradeIcons';
import { openIntake } from '@/screens/customer/intake/openIntake';
import { categoriesStore } from '@/stores/app/CategoriesStore';
import { tradeSearchStore } from '@/stores/booking/TradeSearchStore';

function openTrade(categoryId: number): void {
  router.push({ pathname: '/providers', params: { categoryId: String(categoryId) } });
}

// Home's field opens this: every trade until something is typed, then
// those that fit it by name or an everyday word. No match leads to the AI,
// which can tell from a description. No Figma frame: the field is the hero
// field's pill (node 32:5579), the list the district picker's ListGroup.
export const TradeSearchScreen = observer(function TradeSearchScreen() {
  useFocusEffect(
    useCallback(() => {
      void categoriesStore.load();
    }, []),
  );

  const search = tradeSearchStore;
  const { loadState } = categoriesStore;
  const { results } = search;

  return (
    <Screen edges={['right', 'bottom', 'left']} background="surface.background">
      <FormScrollView align="top">
        <SearchField
          value={search.query}
          onChangeText={(text) => search.setQuery(text)}
          placeholder="Search trades, e.g. plumber"
          accessibilityLabel="Search trades"
          onClear={() => search.clear()}
        />
        {loadState === LOAD_STATE.ERROR && categoriesStore.error !== null ? (
          <ErrorState
            message={categoriesStore.error}
            onRetry={() => categoriesStore.load()}
            retrying={categoriesStore.isLoading}
          />
        ) : loadState === LOAD_STATE.LOADING ? (
          <Spinner accessibilityLabel="Loading trades" />
        ) : loadState === LOAD_STATE.EMPTY ? (
          <EmptyState message="No trades are available right now." />
        ) : results.length === 0 ? (
          <EmptyState
            icon="search-outline"
            message={`No trade matches "${search.query.trim()}".`}
            action={{ label: 'Ask Fixify AI', onPress: openIntake }}
          />
        ) : (
          <ListGroup>
            {results.map((trade) => (
              <ListRow
                key={trade.id}
                title={trade.name}
                leadingIcon={tradeIcon(trade.name)}
                onPress={() => openTrade(trade.id)}
                accessibilityLabel={`${trade.name} providers`}
              />
            ))}
          </ListGroup>
        )}
      </FormScrollView>
    </Screen>
  );
});
