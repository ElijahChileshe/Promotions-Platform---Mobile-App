import { API_ORIGIN } from '../api/apiClient';

const priceFormatter = new Intl.NumberFormat('en-ZM', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return '—';
  }

  return `K ${priceFormatter.format(amount)}`;
}

export const formatCurrency = formatPrice;

const dateFormatter = new Intl.DateTimeFormat('en-ZM', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatDate(value) {
  if (!value) {
    return '—';
  }

  return dateFormatter.format(new Date(value));
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-ZM', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function formatDateTime(value) {
  if (!value) {
    return '—';
  }

  return dateTimeFormatter.format(new Date(value));
}

/** Resolve a backend-relative upload URL to an absolute image URI. */
export function resolveImageUrl(value) {
  if (!value) {
    return null;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${API_ORIGIN}${value.startsWith('/') ? value : `/${value}`}`;
}

export function discountLabel(item) {
  if (!item) {
    return null;
  }

  if (item.discountType === 'bogo') {
    return 'BOGO';
  }

  if (item.discountPercent !== null && item.discountPercent !== undefined) {
    return `-${item.discountPercent}%`;
  }

  if (item.amountSaved && Number(item.amountSaved) > 0) {
    return `Save ${formatPrice(item.amountSaved)}`;
  }

  return null;
}

/** The cheapest eligible item in a promotion (for card price display). */
export function bestItem(promotion) {
  const items = promotion?.items ?? [];

  if (items.length === 0) {
    return null;
  }

  return items.reduce((best, item) =>
    Number(item.promotionalPrice) < Number(best.promotionalPrice) ? item : best,
  );
}

export function endsLabel(promotion) {
  if (!promotion?.endAt) {
    return null;
  }

  return `Ends ${formatDate(promotion.endAt)}`;
}
