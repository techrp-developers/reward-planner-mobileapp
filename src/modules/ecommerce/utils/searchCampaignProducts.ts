type Product = { title?: string; product_name?: string; brand?: string; brand_name?: string };

export function searchCampaignProducts<T extends Product>(products: T[], search: string): T[] {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return products;
  return products.filter(product => {
    const text = [product.title, product.product_name, product.brand, product.brand_name].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
