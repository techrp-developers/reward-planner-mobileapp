import { useTranslation } from 'react-i18next';
import React, { useRef, useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import AddressHeader from './AddressHeader';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { HomeStackParamList } from "../../navigation/types";
import { deleteAddress, fetchAddressByID, fetchAllAddress, updateAddress } from "../../api/AddressApi";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQueryClient } from "@tanstack/react-query";
import { addressesQueryKey } from "../../navigation/navigationPerformance";
import { useAlert } from "../alerts";
import StickyBottomCTA from "../../../../bottombar/StickyBottomCTA";
import { useStickyBottomCTA } from "../../../../bottombar/hooks/useStickyBottomCTA";
import { useAppTheme } from "../../../../theme/ThemeContext";

type Nav = NativeStackNavigationProp<HomeStackParamList>;
type Route = RouteProp<HomeStackParamList, 'AddressSelect'>;

type AddressItem = {
  id: string;
  title: string;
  isDefault?: boolean;
  address: string;
  name: string;
  phone: string;
};
type ApiAddress = {
  address_id: number;
  address_type: string;
  is_default: number;
  address1: string;
  address2?: string | null;
  landmark?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  city: string;
  state?: string | null;
  state_id?: number | null;
  zipcode: string;
};

export default function AddressSelectScreen() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const insets = useSafeAreaInsets();
  const alert = useAlert();
  const { isDark } = useAppTheme();
  const queryClient = useQueryClient();
  const manageOnly = route.params?.manageOnly === true;
  // Checkout keeps its selection action above the system safe area.
  const stickyCTA = useStickyBottomCTA({
    keyboardAware: false,
    tabBarAware: false,
    extraSpacing: 0,
  });
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const rawAddressesRef = useRef<Map<string, ApiAddress>>(new Map());

  const loadAddresses = useCallback(async () => {
    try {
      setLoading(true);

      const res = await fetchAllAddress();
      const list = Array.isArray(res.data) ? res.data : [];

      rawAddressesRef.current = new Map(
        list.map((a: ApiAddress) => [String(a.address_id), a])
      );

      const mapped: AddressItem[] = list.map((a: ApiAddress) => ({
        id: String(a.address_id),
        title: String(a.address_type || "other").toLowerCase(),
        name: a.contact_name || "",
        phone: a.contact_phone || "",
        isDefault: Number(a.is_default) === 1,
        address: [a.address1, a.address2, a.landmark, a.city, a.state, a.zipcode].filter(Boolean).join(", "),
      }));

      setAddresses(mapped);

      setSelectedId(prev =>
        mapped.find(x => x.id === prev)?.id ??
        mapped.find(x => x.isDefault)?.id ??
        mapped[0]?.id ??
        ""
      );
    } catch {
      alert.error(translateUi('failed'), translateUi('addressUi.loadFailed'));
    } finally {
      setLoading(false);
      setIsInitialLoad(false);
    }
  }, [alert, translateUi]);

  // `useFocusEffect` already fires once when the screen is first focused
  // (i.e. as soon as it's opened) and again every time it regains focus —
  // which covers "on open" and "after Add/Edit/Delete navigates back" in a
  // single place. A separate mount `useEffect` here used to double-fetch on
  // open, and combined with `alert`/`loadAddresses` not being referentially
  // stable, it turned into a continuous fetch loop.
  useFocusEffect(
    React.useCallback(() => {
      loadAddresses();
    }, [loadAddresses])
  );


  const deleteSelectedAddress = async (deletedId: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const previousAddresses = addresses;
    const previousSelectedId = selectedId;
    setAddresses(prev => prev.filter(a => a.id !== deletedId));
    setSelectedId(prev => prev === deletedId ? '' : prev);
    try {
      await deleteAddress(Number(deletedId));
      rawAddressesRef.current.delete(deletedId);
      await queryClient.invalidateQueries({ queryKey: addressesQueryKey });
      await loadAddresses();
    } catch {
      setAddresses(previousAddresses);
      setSelectedId(previousSelectedId);
      alert.error(translateUi('failed'), translateUi('addressUi.deleteFailed'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const confirmDelete = (id: string) => Alert.alert(translateUi('addressUi.delete'), translateUi('addressUi.confirmDelete'), [
    { text: translateUi('cancel'), style: 'cancel' },
    { text: translateUi('addressUi.delete'), style: 'destructive', onPress: () => { deleteSelectedAddress(id); } },
  ]);

  const applyDefaultToQueryCache = (targetId: string) => {
    queryClient.setQueryData(addressesQueryKey, (old: any) => {
      if (!old || !Array.isArray(old.data)) return old;
      return {
        ...old,
        data: old.data.map((a: ApiAddress) => ({
          ...a,
          is_default: String(a.address_id) === targetId ? 1 : 0,
        })),
      };
    });
  };

  const setAddressAsDefault = async (targetId: string): Promise<boolean> => {
    const previousAddresses = addresses;

    setAddresses(prev =>
      prev.map(a => ({ ...a, isDefault: a.id === targetId }))
    );
    // Write straight into the shared query cache so the cart/checkout/navbar
    // update instantly, instead of waiting on a background refetch round-trip.
    applyDefaultToQueryCache(targetId);

    try {
      await updateAddress(Number(targetId), { is_default: 1 });

      const cached = rawAddressesRef.current.get(targetId);
      if (cached) rawAddressesRef.current.set(targetId, { ...cached, is_default: 1 });
      rawAddressesRef.current.forEach((value, key) => {
        if (key !== targetId && value.is_default === 1) {
          rawAddressesRef.current.set(key, { ...value, is_default: 0 });
        }
      });

      // Quietly re-sync with the server in the background for eventual consistency.
      queryClient.invalidateQueries({ queryKey: addressesQueryKey }).catch(() => {});
      return true;
    } catch {
      setAddresses(previousAddresses);
      queryClient.invalidateQueries({ queryKey: addressesQueryKey }).catch(() => {});
      return false;
    }
  };

  const canSubmit = addresses.some(item => item.id === selectedId);

  const submitSelected = async () => {
    if (!selectedId) return;

    const selected = addresses.find(a => a.id === selectedId);

    // Make the chosen address the default so the cart/checkout actually uses
    // it for the order, instead of always falling back to whichever address
    // was previously default. Apply locally + to the shared cache right away
    // only after the server has accepted the new default. Otherwise checkout
    // can refetch too early and cache an addressless preview with zero shipping.
    if (selected && !selected.isDefault) {
      const success = await setAddressAsDefault(selectedId);
      if (!success) {
        alert.error(translateUi('failed'), translateUi('addressUi.selectionFailed'));
        return;
      }
    }

    // Refresh both reward modes and cart/buy-now previews after the address is
    // committed so shipping charges and EDD use the newly selected pincode.
    await queryClient.invalidateQueries({
      queryKey: ["ecommerce", "checkout-preview"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["service-checkout"],
    });

    // Go back to whichever screen pushed this one (cart, checkout, service
    // checkout, etc.) instead of hardcoding an ecommerce-only destination -
    // this screen is shared across the ecommerce and services stacks.
    navigation.goBack();
  };


  const onEditAddress = async (sheetItemId: string) => {

    try {
      // Use the already-fetched address data instead of hitting the network again,
      // which was causing a noticeable delay before the edit screen opened.
      const cached = rawAddressesRef.current.get(sheetItemId);
      const apiAddress = cached ?? (await fetchAddressByID(sheetItemId));

      const normalizedType = String(apiAddress?.address_type || "other").toLowerCase();
      const saveAs =
        normalizedType === "home"
          ? "Home"
          : normalizedType === "work"
          ? "Work"
          : "Other";

      navigation.navigate("AddressDetails", {
        mode: "edit",
        addressId: Number(sheetItemId),
        manageOnly,
        initialData: {
          saveAs,
          flatHouseBuilding: apiAddress?.address1 || "",
          areaLocality: apiAddress?.address2 || "",
          landmark: apiAddress?.landmark || "",
          name: apiAddress?.contact_name || "",
          phone: apiAddress?.contact_phone || "",
          pincode: String(apiAddress?.zipcode || ""),
          city: apiAddress?.city || "",
          state: apiAddress?.state || "",
          state_id: Number(apiAddress?.state_id) || undefined,
          isDefault: Number(apiAddress?.is_default) === 1,
        },
      });
    } catch {
      alert.error(translateUi('failed'), translateUi('addressUi.editFailed'));
    }
  };

  // -------------------- Header actions (UI only) --------------------

  const handleAddNewAddress = () => {
    navigation.navigate("AddressDetails", { manageOnly });
  };
  const handleSubmit = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try { await submitSelected(); }
    catch { alert.error(translateUi('failed'), translateUi('addressUi.saveFailed')); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const colors = { background: isDark ? '#141414' : '#F5F5F5', card: isDark ? '#242424' : '#FFFFFF', text: isDark ? '#FFFFFF' : '#292929', muted: isDark ? '#B0B0B0' : '#858585' };
  const groups = [
    { key: 'defaultAddress', items: addresses.filter(item => item.isDefault) },
    { key: 'otherAddresses', items: addresses.filter(item => !item.isDefault) },
  ];
  return (
    <View style={[styles.safe, { backgroundColor: colors.background }]}>
      <AddressHeader title={translateUi(manageOnly ? 'addressUi.myAddresses' : 'selectAddress')} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: !manageOnly && canSubmit ? stickyCTA.scrollContentPaddingBottom : insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={handleAddNewAddress} style={[styles.addButton, { backgroundColor: colors.text }]}>
          <MaterialCommunityIcons name="plus" size={22} color={colors.background} />
          <Text style={[styles.buttonText, { color: colors.background }]}>{translateUi('addNewAddress')}</Text>
        </TouchableOpacity>
        {isInitialLoad && loading ? <ActivityIndicator color={colors.text} style={styles.loading} /> : !addresses.length ? <Text style={[styles.emptyText, { color: colors.muted }]}>{translateUi('addressUi.empty')}</Text> : null}
        {groups.map(group => group.items.length ? <View key={group.key}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{translateUi('addressUi.' + group.key)}</Text>
          {group.items.map(item => <View key={item.id} style={[styles.addressCard, { backgroundColor: colors.card }]}>
            <TouchableOpacity accessibilityRole={manageOnly ? undefined : 'radio'} accessibilityState={manageOnly ? undefined : { checked: selectedId === item.id }} disabled={manageOnly || busy} onPress={() => setSelectedId(item.id)}>
              <View style={styles.titleRow}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{translateUi('addressUi.' + (['home', 'work', 'other'].includes(item.title) ? item.title : 'other'))}{item.name ? ': ' + item.name : ''}</Text>
                {!manageOnly && <MaterialCommunityIcons name={selectedId === item.id ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={colors.text} />}
              </View>
              <Text style={[styles.addressText, { color: colors.muted }]}>{item.address}</Text>
              {!!item.phone && <Text style={[styles.phoneText, { color: colors.muted }]}>{translateUi('addressUi.phoneNumber')}: {item.phone}</Text>}
            </TouchableOpacity>
            <View style={styles.actions}>
              <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => onEditAddress(item.id)} style={styles.action}>
                <MaterialCommunityIcons name="pencil-outline" size={21} color={colors.text} /><Text style={[styles.buttonText, { color: colors.text }]}>{translateUi('edit')}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => confirmDelete(item.id)} style={styles.action}>
                <MaterialCommunityIcons name="trash-can-outline" size={21} color={colors.text} /><Text style={[styles.buttonText, { color: colors.text }]}>{translateUi('addressUi.delete')}</Text>
              </TouchableOpacity>
            </View>
          </View>)}
        </View> : null)}
      </ScrollView>
      {!manageOnly && canSubmit && <StickyBottomCTA bottomOffset={stickyCTA.bottomOffset} onLayout={stickyCTA.onCtaLayout} style={[styles.footer, { backgroundColor: colors.background }]}>
        <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={handleSubmit} style={[styles.addButton, styles.selectButton, { backgroundColor: colors.text }]}>
          {busy ? <ActivityIndicator color={colors.background} /> : <Text style={[styles.buttonText, { color: colors.background }]}>{translateUi('selectAddress')}</Text>}
        </TouchableOpacity>
      </StickyBottomCTA>}
    </View>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16 },
  addButton: { minHeight: 50, borderRadius: 999, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 16 },
  addressCard: { borderRadius: 16, padding: 18, marginBottom: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: '700' },
  addressText: { fontSize: 14, fontWeight: '600', lineHeight: 22, marginTop: 14 },
  phoneText: { fontSize: 13, lineHeight: 20, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 16, marginTop: 12 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  loading: { marginTop: 24 },
  emptyText: { fontSize: 14, textAlign: 'center', padding: 24 },
  footer: { paddingHorizontal: 16, paddingVertical: 10 },
  selectButton: { marginBottom: 0 },
});
