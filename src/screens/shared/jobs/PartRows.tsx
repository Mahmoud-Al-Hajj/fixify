import type { RequestItem } from '@/api/requests';
import { formatPrice, isFree } from '@/lib/price';
import { DetailRow } from '@/screens/shared/pieces/DetailRow';

export interface PartRowsProps {
  items: RequestItem[];
}

// "Trap washer × 2 piece": the part and how many.
export function partLabel({ name, quantity, unit }: RequestItem): string {
  return `${name} × ${quantity}${unit ? ` ${unit}` : ''}`;
}

// A job's parts with their estimated unit prices, never added up.
export function PartRows({ items }: PartRowsProps) {
  return (
    <>
      {items.map((item) => (
        <DetailRow
          key={item.id}
          label={partLabel(item)}
          value={
            item.estimatedUnitPrice === null
              ? 'No estimate'
              : isFree(item.estimatedUnitPrice)
                ? 'No charge'
                : `${formatPrice(item.estimatedUnitPrice)} each`
          }
        />
      ))}
    </>
  );
}
