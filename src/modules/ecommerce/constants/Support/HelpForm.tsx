import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AddressHeader from '../../components/ItemCardAddress/AddressHeader';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { launchImageLibrary } from 'react-native-image-picker';

import {
  createSupportTicket,
  fetchSupportCategories,
  SupportCategory,
  supportSubjectNote,
} from '../../api/SupportApi';
import { fetchHistory } from '../../api/OrderApi';
import { getProductImageUrl } from '../../api/ProductApi';
import {
  getMyServiceOrders,
  type ServiceOrder,
} from '../../../services/api/OrderAPI';

import { useAlert } from '../../components/alerts';
import type { AppStackParamList } from '../../../../navigation/RootNavigator';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';

type HelpFormProps = NativeStackScreenProps<AppStackParamList, 'HelpForm'>;
type SupportContext = 'general' | 'ecommerce' | 'services' | 'bbps' | 'step_counter';
type SupportOrder = {
  id: string;
  reference: string;
  title: string;
  status: string;
  date: string;
  amount?: number;
  image?: string;
};
type TicketAttachment = {
  uri: string;
  name: string;
  type: string;
  size?: number;
};

const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024;
/** Recent orders offered under "View more" (one is shown until expanded). */
const RECENT_ORDER_LIMIT = 10;

const formatFileSize = (size?: number) => {
  if (!size) return '';
  if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const getDocumentMimeType = (name: string, reportedType: string | null) => {
  if (reportedType) return reportedType;
  const extension = name.split('.').pop()?.toLowerCase();
  const mimeTypes: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    txt: 'text/plain',
  };
  return mimeTypes[extension || ''] || 'application/pdf';
};

const formatOrderDate = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? ''
    : parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
};

export default function HelpForm({ navigation, route }: HelpFormProps) {
  const { t: translateUi } = useTranslation('common');
  const alert = useAlert();
  const tabBarInset = useBottomTabsInset();
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const foreground = isDark ? '#F4F4F5' : '#292929';

  const [categories, setCategories] = useState<SupportCategory[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState<SupportCategory | null>(null);
  const [isSuccessVisible, setIsSuccessVisible] = useState(false);

  const successOpacity = useRef(new Animated.Value(0)).current;
  const successTranslateY = useRef(new Animated.Value(60)).current;
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showDropdown, setShowDropdown] = useState(false);

  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<TicketAttachment | null>(null);
  const initialContext = route.params?.context;
  const supportContext: SupportContext =
    initialContext && initialContext !== 'dashboard' ? initialContext : 'general';
  // The service the customer opened help from (Service Details), if any.
  const subject = route.params?.subject ?? null;
  const [subjectImageFailed, setSubjectImageFailed] = useState(false);
  const [recentOrders, setRecentOrders] = useState<SupportOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<SupportOrder | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  // One order by default so the ticket form stays in view; "View more" lists the rest.
  const [ordersExpanded, setOrdersExpanded] = useState(false);
  const collapsedOrder = selectedOrder ?? recentOrders[0];
  const visibleOrders = ordersExpanded || !collapsedOrder ? recentOrders : [collapsedOrder];
  const hiddenOrderCount = ordersExpanded ? 0 : recentOrders.length - visibleOrders.length;

  const [loading, setLoading] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(false);

  const handleHistoryPress = useCallback(() => {
    navigation.navigate('MyTickets');
  }, [navigation]);

  // ============================ LOAD CATEGORIES ============================

  const loadCategories = useCallback(async () => {
    try {
      setCategoryLoading(true);

      const res = await fetchSupportCategories();

      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (error) {
      __DEV__ && console.log('Category load failed', error);
    } finally {
      setCategoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    let mounted = true;

    const loadRecentOrders = async () => {
      setSelectedOrder(null);

      if (supportContext !== 'ecommerce' && supportContext !== 'services') {
        setRecentOrders([]);
        return;
      }

      try {
        setOrdersLoading(true);

        if (supportContext === 'ecommerce') {
          const response = await fetchHistory(1);
          const orders = Array.isArray(response?.orders) ? response.orders : [];
          if (mounted) {
            setRecentOrders(
              orders.slice(0, RECENT_ORDER_LIMIT).map((order: any) => ({
                id: String(order.order_id),
                reference: String(order.order_ref || order.order_id),
                title: String(order.title || 'Shopping order'),
                status: String(order.status || 'placed'),
                date: String(order.created_at || ''),
                amount: Number(order.price || order.total_amount || 0),
                image: getProductImageUrl(order.image),
              })),
            );
          }
          return;
        }

        const response = await getMyServiceOrders({ page: 1, limit: RECENT_ORDER_LIMIT });
        if (mounted) {
          setRecentOrders(
            (response?.orders || []).slice(0, RECENT_ORDER_LIMIT).map((order: ServiceOrder) => ({
              id: String(order.parent_order_id),
              reference: String(order.parent_order_id),
              title: String(order.preview?.[0]?.name || 'Service order'),
              status: String(order.status || 'placed'),
              date: String(order.created_at || ''),
              amount: Number(order.total_amount || 0),
              image: getProductImageUrl(
                order.items?.[0]?.image_url ||
                  order.bundles?.[0]?.items?.[0]?.image_url,
              ),
            })),
          );
        }
      } catch {
        if (mounted) setRecentOrders([]);
      } finally {
        if (mounted) setOrdersLoading(false);
      }
    };

    loadRecentOrders();
    return () => {
      mounted = false;
    };
  }, [supportContext]);

  const hideSuccessCard = useCallback(() => {
    Animated.parallel([
      Animated.timing(successOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(successTranslateY, {
        toValue: 60,
        duration: 240,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsSuccessVisible(false);
      navigation.goBack();
    });
  }, [navigation, successOpacity, successTranslateY]);

  const showSuccessCard = useCallback(() => {
    setIsSuccessVisible(true);
    successOpacity.setValue(0);
    successTranslateY.setValue(60);

    Animated.parallel([
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(successTranslateY, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
      successTimerRef.current = setTimeout(() => {
        hideSuccessCard();
      }, 2600);
    });
  }, [hideSuccessCard, successOpacity, successTranslateY]);

  // ============================ SUBMIT ============================

  const setValidatedAttachment = useCallback((file: TicketAttachment) => {
    if (file.size && file.size > MAX_ATTACHMENT_SIZE) {
      alert.error('File too large', 'Please select a file smaller than 25 MB.');
      return;
    }
    setAttachment(file);
  }, [alert]);

  const handlePickMedia = useCallback(async () => {
    const result = await launchImageLibrary({
      mediaType: 'mixed',
      selectionLimit: 1,
      quality: 0.8,
    });
    if (result.didCancel) return;
    if (result.errorCode) {
      alert.error('Attachment Error', result.errorMessage || 'Unable to select this file.');
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setValidatedAttachment({
      uri: asset.uri,
      name: asset.fileName || `attachment-${Date.now()}`,
      type: asset.type || (asset.duration ? 'video/mp4' : 'image/jpeg'),
      size: asset.fileSize,
    });
  }, [alert, setValidatedAttachment]);

  const handlePickDocument = useCallback(async () => {
    try {
      const {
        pick,
        types,
      } = require('@react-native-documents/picker');
      const result = await pick({
        type: [types.pdf, types.doc, types.docx, types.xls, types.xlsx, types.plainText],
        allowMultiSelection: false,
        mode: 'import',
      });
      const file = result[0];
      if (!file) return;
      const fileName = file.name || `document-${Date.now()}.pdf`;
      setValidatedAttachment({
        uri: file.uri,
        name: fileName,
        type: getDocumentMimeType(fileName, file.type),
        size: file.size || undefined,
      });
    } catch (error: any) {
      if (error?.code === 'OPERATION_CANCELED') return;
      alert.error('Attachment Error', 'Unable to select this document.');
    }
  }, [alert, setValidatedAttachment]);

  const handleCreateTicket = useCallback(async () => {
    try {
      if (!selectedCategory?.category_id) {
        alert.error('Validation Error', 'Please select category');
        return;
      }

      if (description.trim().length < 10) {
        alert.error(
          'Validation Error',
          'Description must be minimum 10 characters',
        );
        return;
      }

      setLoading(true);

      const res = await createSupportTicket({
        // The service asked about travels in the ticket text, so support sees it.
        description: subject
          ? `${description.trim()}\n\n${supportSubjectNote(subject)}`
          : description.trim(),
        category_id: selectedCategory.category_id,
        support_module: supportContext,
        reference_type: selectedOrder ? 'order' : undefined,
        reference_id: selectedOrder?.id,
        reference_label: selectedOrder?.reference,
        attachment: attachment
          ? { uri: attachment.uri, name: attachment.name, type: attachment.type }
          : undefined,
      });

      if (res.success) {
        alert.success(
          'Ticket Created',
          res.message || 'Support ticket created successfully',
        );

        setDescription('');
        setSelectedCategory(null);
        setAttachment(null);

        showSuccessCard();
        return;
      }

      alert.error('Ticket Error', res.message);
    } catch (error: any) {
      alert.error(
        'Ticket Error',
        error?.message || 'Failed to create support ticket',
      );
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, description, alert, showSuccessCard, supportContext, selectedOrder, attachment, subject]);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  return (
    <View
      style={[styles.screen, isDark && darkStyles.screen]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#09090B' : '#F5F5F5'}
      />
      <AddressHeader title={translateUi('common:helpAndSupport')} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 + Math.max(tabBarInset, insets.bottom) }]}
          showsVerticalScrollIndicator={false}
        >
          {/* HEADER */}

          <View style={styles.headerWrap}>
            <View style={styles.headerRow}>
              <Text
                style={[styles.headerTitle, isDark && darkStyles.primaryText]}
              >
                Support Ticket
              </Text>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.historyBtn, isDark && darkStyles.historyBtn]}
                onPress={handleHistoryPress}
              >
                <Text
                  style={[
                    styles.historyBtnText,
                    isDark && darkStyles.historyBtnText,
                  ]}
                >
                  {translateUi('common:history')}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.headerSub, isDark && darkStyles.mutedText]}>
              Tell us what happened. We’ll attach the right account context so
              our team can help faster.
            </Text>
          </View>

          {/* CARD */}

          <View style={[styles.card, isDark && darkStyles.card]}>
            {subject ? (
              <View
                style={[styles.subjectCard, isDark && darkStyles.subjectCard]}
                accessible
                accessibilityLabel={`Your question is about ${subject.name}${subject.option ? `, ${subject.option}` : ''}`}
              >
                <Text style={[styles.subjectEyebrow, isDark && darkStyles.mutedText]}>Your question is about</Text>
                <View style={styles.subjectRow}>
                  <View style={[styles.subjectImageWrap, isDark && darkStyles.subjectImageWrap]}>
                    {subject.image && !subjectImageFailed ? (
                      <Image
                        source={{ uri: subject.image }}
                        style={styles.subjectImage}
                        resizeMode="contain"
                        onError={() => setSubjectImageFailed(true)}
                      />
                    ) : (
                      <MaterialCommunityIcons name="briefcase-check-outline" size={24} color={foreground} />
                    )}
                  </View>
                  <View style={styles.subjectCopy}>
                    <Text numberOfLines={2} style={[styles.subjectTitle, isDark && darkStyles.inputText]}>
                      {subject.name}
                    </Text>
                    {subject.option ? (
                      <Text numberOfLines={1} style={[styles.subjectMeta, isDark && darkStyles.mutedText]}>
                        {subject.option}
                      </Text>
                    ) : null}
                    {subject.category ? (
                      <Text numberOfLines={1} style={[styles.subjectMeta, isDark && darkStyles.mutedText]}>
                        {subject.category}
                      </Text>
                    ) : null}
                  </View>
                  {subject.enquiryOnly ? (
                    <Text style={[styles.subjectPrice, styles.subjectEnquiry]}>Price on enquiry</Text>
                  ) : subject.price ? (
                    <Text style={[styles.subjectPrice, isDark && darkStyles.inputText]}>{subject.price}</Text>
                  ) : null}
                </View>
                <View style={styles.subjectNote}>
                  <MaterialCommunityIcons name="paperclip" size={14} color={foreground} />
                  <Text style={[styles.subjectNoteText, isDark && darkStyles.mutedText]}>
                    These service details are added to your ticket.
                  </Text>
                </View>
              </View>
            ) : null}

            {supportContext === 'ecommerce' || supportContext === 'services' ? (
              <View style={styles.orderSection}>
                <View style={styles.orderSectionHeader}>
                  <View>
                    <Text style={[styles.label, styles.orderSectionTitle, isDark && darkStyles.primaryText]}>
                      {subject
                        ? <>Related order <Text style={styles.optionalLabel}>(optional)</Text></>
                        : `Recent ${supportContext === 'services' ? 'service' : 'shopping'} orders`}
                    </Text>
                    <Text style={[styles.orderHint, isDark && darkStyles.mutedText]}>
                      {subject
                        ? 'Already booked this service? Select the order.'
                        : 'Select an order if your issue is related to one.'}
                    </Text>
                  </View>
                  {ordersLoading ? <ActivityIndicator size="small" color={foreground} /> : null}
                </View>

                {!ordersLoading && recentOrders.length === 0 && !subject ? (
                  <View style={[styles.contextNotice, isDark && darkStyles.contextNotice]}>
                    <MaterialCommunityIcons name="package-variant" size={20} color={foreground} />
                    <Text style={[styles.contextNoticeText, isDark && darkStyles.mutedText]}>
                      No recent orders found. You can still create a general ticket.
                    </Text>
                  </View>
                ) : null}

                {visibleOrders.map(order => {
                  const active = selectedOrder?.id === order.id;
                  return (
                    <TouchableOpacity
                      key={order.id}
                      activeOpacity={0.82}
                      style={[
                        styles.orderCard,
                        isDark && darkStyles.orderCard,
                        active && styles.orderCardActive,
                        active && isDark && { backgroundColor: '#303030', borderColor: '#E5E5E5' },
                      ]}
                      onPress={() => {
                        setSelectedOrder(active ? null : order);
                        // Picked one: fold the list so the ticket form is back in view.
                        if (!active) setOrdersExpanded(false);
                      }}
                    >
                      <View style={[styles.orderIcon, active && styles.orderIconActive]}>
                        {order.image ? (
                          <Image
                            source={{ uri: order.image }}
                            style={styles.orderImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <MaterialCommunityIcons
                            name={supportContext === 'services' ? 'briefcase-check-outline' : 'package-variant-closed'}
                            size={22}
                            color={active ? '#FFFFFF' : '#292929'}
                          />
                        )}
                      </View>
                      <View style={styles.orderCopy}>
                        <Text numberOfLines={1} style={[styles.orderTitle, isDark && darkStyles.primaryText]}>
                          {order.title}
                        </Text>
                        <Text style={[styles.orderMeta, isDark && darkStyles.mutedText]}>
                          #{order.reference} · {formatOrderDate(order.date)}
                        </Text>
                        <Text style={[styles.orderStatus, isDark && darkStyles.mutedText]}>{order.status.replace(/_/g, ' ')}</Text>
                      </View>
                      {order.amount ? (
                        <Text style={[styles.orderAmount, isDark && darkStyles.primaryText]}>
                          ₹{order.amount.toLocaleString('en-IN')}
                        </Text>
                      ) : null}
                      <MaterialCommunityIcons
                        name={active ? 'check-circle' : 'circle-outline'}
                        size={22}
                        color={active ? foreground : isDark ? '#52525B' : '#CBD5E1'}
                      />
                    </TouchableOpacity>
                  );
                })}

                {hiddenOrderCount > 0 || ordersExpanded ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.viewMoreBtn}
                    onPress={() => setOrdersExpanded(expanded => !expanded)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: ordersExpanded }}
                    accessibilityLabel={ordersExpanded ? 'Show fewer orders' : `View ${hiddenOrderCount} more orders`}
                  >
                    <Text style={[styles.viewMoreText, { color: foreground }]}>
                      {ordersExpanded ? 'Show less' : `View more (${hiddenOrderCount})`}
                    </Text>
                    <MaterialCommunityIcons
                      name={ordersExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={foreground}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <View style={[styles.contextNotice, styles.standaloneNotice, isDark && darkStyles.contextNotice]}>
                <MaterialCommunityIcons
                  name={supportContext === 'bbps' ? 'receipt-text-check-outline' : supportContext === 'step_counter' ? 'shoe-print' : 'account-heart-outline'}
                  size={22}
                  color={foreground}
                />
                <Text style={[styles.contextNoticeText, isDark && darkStyles.mutedText]}>
                  {supportContext === 'bbps'
                    ? 'Include the biller, transaction reference and payment date in your description.'
                    : supportContext === 'step_counter'
                      ? 'Include your device model, step date and Health Connect status.'
                      : 'Choose a category and describe the issue. We’ll route it to the right team.'}
                </Text>
              </View>
            )}

            {/* CATEGORY */}

            <Text style={[styles.label, isDark && darkStyles.primaryText]}>
              {translateUi('common:category')}
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.inputWrap, isDark && darkStyles.inputWrap]}
              onPress={() => setShowDropdown(prev => !prev)}
            >
              <Text
                style={[
                  styles.dropdownText,
                  isDark && darkStyles.inputText,
                  !selectedCategory && styles.placeholderText,
                  !selectedCategory && isDark && darkStyles.placeholderText,
                ]}
              >
                {selectedCategory?.name || 'Select Category'}
              </Text>

              <MaterialCommunityIcons
                name={showDropdown ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={foreground}
              />
            </TouchableOpacity>

            {showDropdown && (
              <View style={[styles.dropdown, isDark && darkStyles.dropdown]}>
                {categoryLoading ? (
                  <ActivityIndicator color={foreground} />
                ) : (
                  categories.map(item => (
                    <TouchableOpacity
                      key={item.category_id}
                      style={[
                        styles.dropdownItem,
                        isDark && darkStyles.dropdownItem,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedCategory(item);
                        setShowDropdown(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          isDark && darkStyles.inputText,
                        ]}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {/* DESCRIPTION */}

            <Text style={[styles.label, isDark && darkStyles.primaryText]}>
              Description
            </Text>

            <View style={[styles.textAreaWrap, isDark && darkStyles.inputWrap]}>
              <TextInput
                placeholder="Describe your issue..."
                placeholderTextColor={isDark ? '#71717A' : '#999'}
                selectionColor={foreground}
                multiline
                textAlignVertical="top"
                style={[styles.textArea, isDark && darkStyles.inputText]}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <Text style={[styles.label, isDark && darkStyles.primaryText]}>
              Attachment <Text style={styles.optionalLabel}>(optional)</Text>
            </Text>
            <Text style={[styles.attachmentHint, isDark && darkStyles.mutedText]}>
              Add an image, video, PDF, Word, Excel or text file. Maximum 25 MB.
            </Text>

            <View style={styles.attachmentActions}>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.attachmentButton, isDark && darkStyles.attachmentButton]}
                onPress={handlePickMedia}
              >
                <MaterialCommunityIcons name="image-multiple-outline" size={20} color={foreground} />
                <Text style={[styles.attachmentButtonText, isDark && darkStyles.primaryText]}>Photo / Video</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.attachmentButton, isDark && darkStyles.attachmentButton]}
                onPress={handlePickDocument}
              >
                <MaterialCommunityIcons name="file-document-outline" size={20} color={foreground} />
                <Text style={[styles.attachmentButtonText, isDark && darkStyles.primaryText]}>{translateUi('common:document')}</Text>
              </TouchableOpacity>
            </View>

            {attachment ? (
              <View style={[styles.selectedAttachment, isDark && darkStyles.selectedAttachment]}>
                {attachment.type.startsWith('image/') ? (
                  <Image source={{ uri: attachment.uri }} style={styles.attachmentPreview} resizeMode="cover" />
                ) : (
                  <View style={[styles.attachmentFileIcon, isDark && { backgroundColor: '#303030' }]}>
                    <MaterialCommunityIcons
                      name={attachment.type.startsWith('video/') ? 'play-circle-outline' : 'file-check-outline'}
                      size={24}
                      color={foreground}
                    />
                  </View>
                )}
                <View style={styles.attachmentCopy}>
                  <Text numberOfLines={1} style={[styles.attachmentName, isDark && darkStyles.primaryText]}>
                    {attachment.name}
                  </Text>
                  <Text style={[styles.attachmentSize, isDark && darkStyles.mutedText]}>
                    {formatFileSize(attachment.size) || 'Ready to upload'}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityLabel="Remove attachment"
                  style={styles.removeAttachment}
                  onPress={() => setAttachment(null)}
                >
                  <MaterialCommunityIcons name="close" size={20} color={isDark ? '#D4D4D8' : '#737373'} />
                </TouchableOpacity>
              </View>
            ) : null}

            {/* BUTTON */}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleCreateTicket}
              disabled={loading}
            >
              <View style={[styles.submitBtn, isDark && { backgroundColor: '#F4F4F5' }]}>
                {loading ? (
                  <ActivityIndicator color={isDark ? '#18181B' : '#FFFFFF'} />
                ) : (
                  <Text style={[styles.submitText, isDark && { color: '#18181B' }]}>Create Ticket</Text>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {isSuccessVisible ? (
          <View style={styles.successWrapper} pointerEvents="none">
            <Animated.View
              style={[
                styles.successCard,
                isDark && darkStyles.successCard,
                {
                  opacity: successOpacity,
                  transform: [{ translateY: successTranslateY }],
                },
              ]}
            >
              <View style={styles.successIconWrap}>
                <View style={styles.successIconBackground}>
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={48}
                    color="#FFFFFF"
                  />
                </View>
              </View>
              <Text
                style={[styles.successTitle, isDark && darkStyles.successTitle]}
              >
                Thank You{' '}
              </Text>
              <Text
                style={[
                  styles.successDescription,
                  isDark && darkStyles.mutedText,
                ]}
              >
                Our support team received your request and will get back to you
                shortly.
              </Text>
            </Animated.View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },

  keyboardWrap: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  headerWrap: {
    paddingHorizontal: 16,
    paddingTop: 18,
    marginBottom: 18,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },

  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#292929',
    flex: 1,
  },

  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D4D4D4',
    backgroundColor: '#FFFFFF',
  },

  historyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#292929',
  },

  headerSub: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },

  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    marginHorizontal: 16,
    padding: 16,
  },

  subjectCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    backgroundColor: '#FAFAFA',
    padding: 12,
    marginBottom: 20,
  },
  subjectEyebrow: { color: '#737373', fontSize: 11.5, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 8 },
  subjectRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  subjectImageWrap: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  subjectImage: { width: '86%', height: '86%' },
  subjectCopy: { flex: 1, minWidth: 0 },
  subjectTitle: { color: '#292929', fontSize: 15, fontWeight: '800' },
  subjectMeta: { color: '#737373', fontSize: 12, marginTop: 2 },
  subjectPrice: { color: '#292929', fontSize: 14, fontWeight: '800', maxWidth: '32%', textAlign: 'right' },
  subjectEnquiry: { color: '#737373', fontSize: 12 },
  subjectNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  subjectNoteText: { flex: 1, color: '#737373', fontSize: 12 },

  orderSection: { marginBottom: 24 },
  viewMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 2,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  viewMoreText: { fontSize: 13, fontWeight: '700' },

  orderSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  orderSectionTitle: { marginBottom: 3 },
  orderHint: { color: '#737373', fontSize: 12, lineHeight: 18 },

  orderCard: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },

  orderCardActive: {
    borderColor: '#292929',
    backgroundColor: '#F0F0F0',
  },

  orderIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  orderIconActive: { backgroundColor: '#292929' },
  orderImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  orderCopy: { flex: 1, minWidth: 0 },
  orderTitle: { color: '#292929', fontSize: 14, fontWeight: '800' },
  orderMeta: { color: '#737373', fontSize: 11, marginTop: 3 },
  orderStatus: {
    color: '#737373',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
    textTransform: 'capitalize',
  },
  orderAmount: { color: '#292929', fontSize: 12, fontWeight: '800' },

  contextNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#DDDDDD',
  },
  standaloneNotice: { marginBottom: 24 },
  contextNoticeText: { flex: 1, color: '#737373', fontSize: 12, lineHeight: 18 },

  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#292929',
    marginBottom: 10,
  },

  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderWidth: 1,
    borderColor: '#BDBDBD',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 18,
    height: 52,
  },

  dropdownText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },

  placeholderText: {
    color: '#999',
  },

  dropdown: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EEE',
    marginTop: -10,
    marginBottom: 18,
    overflow: 'hidden',
  },

  dropdownItem: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F1',
  },

  dropdownItemText: {
    fontSize: 14,
    color: '#333',
  },

  textAreaWrap: {
    backgroundColor: '#F8F8F8',
    borderWidth: 1,
    borderColor: '#EEE',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingTop: 14,
    marginBottom: 24,
    minHeight: 140,
  },

  textArea: {
    fontSize: 14,
    color: '#333',
    minHeight: 120,
  },

  optionalLabel: { color: '#94A3B8', fontWeight: '500' },
  attachmentHint: { color: '#737373', fontSize: 12, lineHeight: 18, marginTop: -5, marginBottom: 12 },
  attachmentActions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  attachmentButton: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    backgroundColor: '#FAFAFA',
  },
  attachmentButtonText: { color: '#595959', fontSize: 12, fontWeight: '700' },
  selectedAttachment: {
    flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10,
    borderRadius: 13, borderWidth: 1, borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF', marginBottom: 18,
  },
  attachmentPreview: { width: 46, height: 46, borderRadius: 10 },
  attachmentFileIcon: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#E5E5E5', alignItems: 'center', justifyContent: 'center' },
  attachmentCopy: { flex: 1, minWidth: 0 },
  attachmentName: { color: '#292929', fontSize: 13, fontWeight: '700' },
  attachmentSize: { color: '#737373', fontSize: 11, marginTop: 4 },
  removeAttachment: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },

  submitBtn: {
    height: 50,
    backgroundColor: '#292929',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },

  submitText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },

  successWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
  },

  successCard: {
    width: '92%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 18,
  },

  successIconWrap: {
    marginBottom: 18,
  },

  successIconBackground: {
    backgroundColor: '#292929',
    width: 90,
    height: 90,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },

  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#292929',
    textAlign: 'center',
    marginBottom: 10,
  },

  successDescription: {
    fontSize: 15,
    color: '#595959',
    textAlign: 'center',
    lineHeight: 22,
  },
});

const darkStyles = StyleSheet.create({
  screen: { backgroundColor: '#09090B' },
  card: { backgroundColor: '#18181B' },
  primaryText: { color: '#E5E5E5' },
  mutedText: { color: '#A1A1AA' },
  inputWrap: {
    backgroundColor: '#27272A',
    borderColor: 'rgba(255,255,255,0.20)',
  },
  inputText: { color: '#F4F4F5' },
  placeholderText: { color: '#71717A' },
  dropdown: {
    backgroundColor: '#27272A',
    borderColor: 'rgba(255,255,255,0.20)',
  },
  dropdownItem: { borderBottomColor: 'rgba(255,255,255,0.12)' },
  historyBtn: {
    backgroundColor: '#27272A',
    borderColor: 'rgba(255,255,255,0.20)',
  },

  historyBtnText: { color: '#E5E5E5' },
  successCard: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
  },
  successTitle: { color: '#FFFFFF' },
  orderCard: {
    backgroundColor: '#202023',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  contextNotice: {
    backgroundColor: '#27272A',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  attachmentButton: { backgroundColor: '#27272A', borderColor: 'rgba(255,255,255,0.14)' },
  subjectCard: { backgroundColor: '#202023', borderColor: 'rgba(255,255,255,0.12)' },
  subjectImageWrap: { backgroundColor: '#27272A' },
  selectedAttachment: { backgroundColor: '#202023', borderColor: 'rgba(255,255,255,0.12)' },
});
