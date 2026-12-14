export const SERVICE_CART_QUERY_KEY = ['service-cart'] as const;
export const SERVICE_CHECKOUT_QUERY_KEY = ['service-checkout'] as const;

/**
 * Account-specific Service data (cart, checkout quotes, booking forms and
 * drafts, order documents, wallet capabilities). Removed when the session
 * ends so the next account never sees it. Public catalogue data is kept.
 */
export const SERVICE_PRIVATE_QUERY_ROOTS = [
  SERVICE_CART_QUERY_KEY,
  SERVICE_CHECKOUT_QUERY_KEY,
  ['service-booking'],
  ['service-order-documents'],
  ['service-wallet-capabilities'],
] as const;
