import React, { useMemo } from "react";
import CartItemCard from "../../constants/itemcart/CartItemCard";
import { getProductImageUrl } from "../../api/ProductApi";

type Props = {
  item: any;
  onIncrease: () => void;
  onDecrease: () => void;
  onSetQuantity?: (quantity: number) => void;
  onRemove: () => void;
  onPress?: () => void;
};

const toNum = (v: any) => Number(String(v ?? "0").replace(/[^\d.]/g, "")) || 0;

const formatDeliveryDate = (dateStr: string | null | undefined): string => {
  const parsed = dateStr ? new Date(dateStr) : null;
  const date = parsed && !isNaN(parsed.getTime()) ? parsed : new Date(Date.now() + 5 * 86400000);
  return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
};

export default function CheckoutItemCart({
  item,
  onIncrease,
  onDecrease,
  onSetQuantity,
  onRemove,
  onPress,
}: Props) {
  const title =
    item?.product_name || item?.title || item?.name || item?.product?.name || item?.product?.title || "Product";

  const attributes = useMemo(() => {
    const attrs = item?.attributes || item?.variant_attributes;
    if (attrs && Object.keys(attrs).length > 0) return attrs as Record<string, string>;
    const name = item?.variant_name || item?.variant?.name;
    return name ? { variant: String(name) } : undefined;
  }, [item]);

  return (
    <CartItemCard
      offerLine={item}
      title={title}
      image={item?.image ? getProductImageUrl(item.image) : ""}
      deliveryText={`Delivery by ${formatDeliveryDate(item?.estimated_delivery_date)}`}
      mrp={toNum(item?.mrp)}
      price={toNum(item?.price ?? item?.sale_price)}
      quantity={Number(item?.quantity) || 1}
      attributes={attributes}
      onIncrease={onIncrease}
      onDecrease={onDecrease}
      onSetQuantity={onSetQuantity}
      onRemove={onRemove}
      onPress={onPress}
    />
  );
}
