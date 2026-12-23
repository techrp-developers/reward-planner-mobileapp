import React, { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { useTranslation } from 'react-i18next';
import api from '../../../common/auth/api/axios';
import { useAuth } from '../../../common/auth/context/AuthContext';
import AddressHeader from './AddressHeader';
import AddressDetailsSheet, { AddressFormPayload } from "./AddressFormPayload";
import { addAddress, AddToAddressPayload, updateAddress } from "../../api/AddressApi";
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../navigation/types';
import { useQueryClient } from '@tanstack/react-query';
import { addressesQueryKey } from '../../navigation/navigationPerformance';
import { useAlert } from '../alerts';
import { useAppTheme } from '../../../../theme/ThemeContext';

export default function AddressDetailsSheetWrapper() {
  const [open, setOpen] = useState(true);
  const { t } = useTranslation('common');
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const route = useRoute();
  const alert = useAlert();
  const { theme } = useAppTheme();
  const queryClient = useQueryClient();
  const params = (route.params || {}) as HomeStackParamList['AddressDetails'];
  const mode = params?.mode === 'edit' ? 'edit' : 'add';
  const title = t(mode === 'edit' ? 'addressUi.editTitle' : 'addressUi.addTitle');
  const [account, setAccount] = useState<{ name?: string; email?: string; phone?: string } | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(true);
  useEffect(() => {
    let active = true;
    api.get('/v1/auth/user-info').then(response => {
      if (active && response.data?.success) setAccount(response.data.data);
    }).catch(() => {}).finally(() => { if (active) setLoadingAccount(false); });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (payload: AddressFormPayload) => {
    try {
      const apiPayload: AddToAddressPayload = {
        address_type: payload.saveAs.toLowerCase() as 'home' | 'work' | 'other',
        address1: payload.flatHouseBuilding,
        address2: payload.areaLocality,
        city: payload.city,
        state_id: payload.state_id,
        zipcode: payload.pincode,
        is_default: payload.isDefault ? 1 : 0,
        landmark: payload.landmark,
        contact_name: payload.name,
        contact_phone: payload.phone,
      };
      if (mode === 'edit' && !params?.addressId) throw new Error(t('addressUi.saveFailed'));
      const result = mode === 'edit'
        ? await updateAddress(params!.addressId!, apiPayload)
        : await addAddress(apiPayload);
      if (result?.success === false) throw new Error(result.message || t('addressUi.saveFailed'));
      queryClient.invalidateQueries({ queryKey: addressesQueryKey }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['ecommerce', 'checkout-preview'] }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['service-checkout'] }).catch(() => {});
      alert.success(t('success'), t('addressUi.saved'));
      setOpen(false);
      navigation.goBack();
    } catch (error: any) {
      alert.error(t('failed'), error?.response?.data?.message || error?.message || t('addressUi.saveFailed'));
    }
  };
  if (loadingAccount) return <View style={[styles.container, { backgroundColor: theme.background }]}>
    <AddressHeader title={title} onBack={() => navigation.goBack()} />
    <View style={styles.loader}><ActivityIndicator color={theme.text} /></View>
  </View>;
  return <AddressDetailsSheet
    visible={open} title={title} fullAddress="" initialValues={params?.initialData}
    defaultName={account?.name ?? user?.name ?? ''}
    defaultPhone={account?.phone ?? user?.phone ?? ''}
    accountEmail={account?.email ?? user?.email ?? ''}
    submitLabel={t('addressUi.save')}
    onClose={() => { setOpen(false); navigation.goBack(); }} onSubmit={handleSubmit}
  />;
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
