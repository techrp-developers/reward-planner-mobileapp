import { createBusStyles } from "../busTheme";
import { useTranslation } from 'react-i18next';
import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import BusBookingStatusPopup, {
  useBusBookingPopup,
} from "../BusBookingStatusPopup";
import type { BusBookingStackParamList } from "../../navigation/BusBookingStack";
import { blockSeatApi } from "../../services/busBookingApi";
import type { BlockPassenger } from "../../services/busBookingApi";
import {
  deletePassengerProfile,
  loadPassengerProfiles,
  upsertPassengerProfiles,
  type StoredPassengerProfile,
} from "../../utils/busBookingStorage";

// The provider only accepts male ("1") or female ("2").
type Gender = "M" | "F";

type PassengerForm = {
  sourceProfileId: string;
  title: string;
  firstName: string;
  lastName: string;
  age: string;
  gender: Gender;
  email: string;
  phone: string;
  idNumber: string;
  idType: string;
  address: string;
  whatsappUpdates: boolean;
};

const createPassengerForm = (): PassengerForm => ({
  sourceProfileId: "",
  title: "Mr",
  firstName: "",
  lastName: "",
  age: "",
  gender: "M",
  email: "",
  phone: "",
  idNumber: "",
  idType: "",
  address: "",
  whatsappUpdates: true,
});

const normalizePhoneNumber = (value: string) => value.replace(/\D/g, "").slice(0, 10);
const normalizeAge = (value: string) => value.replace(/\D/g, "").slice(0, 3);
const getFullName = (passenger: PassengerForm) =>
  `${passenger.firstName.trim()} ${passenger.lastName.trim()}`.trim();

const splitPassengerName = (fullName: string) => {
  const parts = String(fullName)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return {
      firstName: "",
      lastName: "",
    };
  }

  if (parts.length === 1) {
    return {
      firstName: parts[0],
      lastName: "",
    };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
};

const mapGenderToProvider = (gender: Gender): BlockPassenger["Gender"] =>
  gender === "F" ? "2" : "1";

const FEMALE_TITLES: BlockPassenger["Title"][] = ["Mrs", "Ms", "Miss"];

// The form has no title picker, so keep a saved female title when it still
// matches the gender and otherwise derive one from it.
const getProviderTitle = (passenger: PassengerForm): BlockPassenger["Title"] => {
  if (passenger.gender === "M") {
    return "Mr";
  }

  return FEMALE_TITLES.find((title) => title === passenger.title) || "Ms";
};

const getInitials = (fullName: string) =>
  String(fullName)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "P";

const mapProfileToForm = (profile: StoredPassengerProfile): PassengerForm => ({
  sourceProfileId: profile.id || "",
  title: profile.title || "Mr",
  firstName: profile.firstName ?? splitPassengerName(profile.fullName || "").firstName,
  lastName: profile.lastName ?? splitPassengerName(profile.fullName || "").lastName,
  age: profile.age || "",
  gender: profile.gender === "F" ? "F" : "M",
  email: profile.email || "",
  phone: profile.phone || "",
  idNumber: profile.idNumber || "",
  idType: profile.idType || "",
  address: profile.address || "",
  whatsappUpdates: true,
});

const getQuickSelectKey = (
  profile: Pick<StoredPassengerProfile, "id" | "fullName" | "phone" | "email">
) => {
  const normalizedId = String(profile.id || "").trim();
  if (normalizedId) {
    return `id:${normalizedId}`;
  }

  const normalizedPhone = String(profile.phone || "").replace(/\D/g, "");
  if (normalizedPhone) {
    return `phone:${normalizedPhone}`;
  }

  const normalizedName = String(profile.fullName || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const normalizedEmail = String(profile.email || "").trim().toLowerCase();

  if (normalizedName || normalizedEmail) {
    return `profile:${normalizedName}:${normalizedEmail}`;
  }

  return "";
};

// The provider's Block call takes our own reference for the hold. It must be
// unique per attempt, so it is generated here rather than fixed.
const createBlockRefId = () =>
  `${Date.now()}${Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0")}`;

export default function PassengerDetailsScreen() {
  const { styles, palette } = useStyles();
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<NativeStackNavigationProp<BusBookingStackParamList>>();
  const route = useRoute<RouteProp<BusBookingStackParamList, "PassengerDetailsScreen">>();
  const { popup, showPopup, hidePopup } = useBusBookingPopup();
  const {
    bus,
    selectedSeats,
    totalFare,
    boardingPoint,
    droppingPoint,
    traceId,
    resultIndex,
    isWomenBooking,
  } = route.params;

  const [passengers, setPassengers] = React.useState<PassengerForm[]>(
    () => selectedSeats.map(() => ({
      ...createPassengerForm(),
      gender: isWomenBooking ? "F" : "M",
      title: isWomenBooking ? "Miss" : "Mr"
    }))
  );
  const [savedProfiles, setSavedProfiles] = React.useState<StoredPassengerProfile[]>([]);
  const [activePassengerIndex, setActivePassengerIndex] = React.useState(0);
  const [blockingSeat, setBlockingSeat] = React.useState(false);
  const [selectedQuickSelectId, setSelectedQuickSelectId] = React.useState("");
  const [deletedQuickSelectIds, setDeletedQuickSelectIds] = React.useState<string[]>([]);

  const idProofRequired =
    String(bus?.raw?.IdProofRequired ?? bus?.IdProofRequired ?? "").toLowerCase() === "true";

  const quickSelectProfiles = React.useMemo(() => {
    const liveProfiles: StoredPassengerProfile[] = passengers
      .map((passenger, index) => ({
        id: passenger.sourceProfileId || `live-passenger-${index}`,
        title: passenger.title,
        fullName: getFullName(passenger),
        firstName: passenger.firstName.trim(),
        lastName: passenger.lastName.trim(),
        age: passenger.age.trim(),
        gender: passenger.gender,
        email: passenger.email.trim(),
        phone: passenger.phone.trim(),
        idNumber: passenger.idNumber.trim(),
        idType: passenger.idType.trim(),
        address: passenger.address.trim(),
        updatedAt: new Date().toISOString(),
      }))
      .filter((profile) => profile.fullName || profile.phone || profile.email);

    const mergedProfiles: StoredPassengerProfile[] = [];
    const seenKeys = new Set<string>();

    [...liveProfiles, ...savedProfiles].forEach((profile, index) => {
      if (profile.id && deletedQuickSelectIds.includes(profile.id)) {
        return;
      }

      const dedupeKey = getQuickSelectKey(profile) || `fallback:${profile.id}:${index}`;
      if (seenKeys.has(dedupeKey)) {
        return;
      }

      seenKeys.add(dedupeKey);
      mergedProfiles.push(profile);
    });

    return mergedProfiles;
  }, [deletedQuickSelectIds, passengers, savedProfiles]);

  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;

      const hydrateProfiles = async () => {
        try {
          const profiles = await loadPassengerProfiles();
          if (mounted) {
            setSavedProfiles(profiles);
          }
        } catch (error) {
          console.log("[BusBooking][PassengerDetails] Failed to load saved profiles", error);
        }
      };

      hydrateProfiles();

      return () => {
        mounted = false;
      };
    }, [])
  );

  const updatePassenger = React.useCallback(
    (index: number, key: keyof PassengerForm, value: string | boolean) => {
      setPassengers((current) =>
        current.map((item, itemIndex) =>
          itemIndex === index ? { ...item, [key]: value } : item
        )
      );
    },
    []
  );

  const applyQuickSelect = React.useCallback(
    (profile: StoredPassengerProfile) => {
      setSelectedQuickSelectId(profile.id || "");
      setPassengers((current) =>
        current.map((item, itemIndex) =>
          itemIndex === activePassengerIndex
            ? {
                ...item,
                ...mapProfileToForm(profile),
              }
            : item
        )
      );
    },
    [activePassengerIndex]
  );

  const removeQuickSelect = React.useCallback(
    async (profile: StoredPassengerProfile) => {
      if (!profile.id) {
        return;
      }

      try {
        setDeletedQuickSelectIds((current) =>
          current.includes(profile.id) ? current : [...current, profile.id]
        );
        setSelectedQuickSelectId((current) => (current === profile.id ? "" : current));
        setSavedProfiles((current) => current.filter((item) => item.id !== profile.id));
        await deletePassengerProfile(profile.id);
        showPopup({
          title: "Quick Select",
          message: "Passenger removed from quick select.",
          variant: "success",
        });
      } catch {
        setDeletedQuickSelectIds((current) => current.filter((id) => id !== profile.id));
        showPopup({
          title: "Quick Select",
          message: "Unable to delete this passenger right now.",
          variant: "error",
        });
      }
    },
    [showPopup]
  );

  const validatePassengers = React.useCallback(() => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    for (let index = 0; index < passengers.length; index++) {
      const passenger = passengers[index];

      if (isWomenBooking && passenger.gender !== "F") {
        showPopup({
          title: "Ladies Booking Preference",
          message: `Passenger ${index + 1} must be Female when Ladies Booking is active.`,
          variant: "warning",
        });
        return false;
      }

      if (!passenger.firstName.trim()) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter first name for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!passenger.lastName.trim()) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter last name for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!passenger.age.trim()) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter age for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      const ageValue = Number(passenger.age.trim());
      if (!Number.isFinite(ageValue) || ageValue < 1 || ageValue > 120) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter a valid age for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!passenger.email.trim()) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter email address for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!emailPattern.test(passenger.email.trim())) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter a valid email address for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!passenger.phone.trim()) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter phone number for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!/^\d{10}$/.test(passenger.phone.trim())) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter a valid 10 digit phone number for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (!passenger.address.trim()) {
        showPopup({
          title: "Passenger Details",
          message: `Please enter address for Passenger ${index + 1}.`,
          variant: "warning",
        });
        return false;
      }

      if (idProofRequired) {
        if (!passenger.idType.trim()) {
          showPopup({
            title: "Passenger Details",
            message: `Please enter ID type for Passenger ${index + 1}.`,
            variant: "warning",
          });
          return false;
        }

        if (!passenger.idNumber.trim()) {
          showPopup({
            title: "Passenger Details",
            message: `Please enter ID number for Passenger ${index + 1}.`,
            variant: "warning",
          });
          return false;
        }
      }
    }

    return true;
  }, [idProofRequired, passengers, isWomenBooking, showPopup]);

  const buildBlockPassengers = React.useCallback((): BlockPassenger[] => {
    return selectedSeats.map((seat, index) => {
      const passenger = passengers[index];

      return {
        Title: getProviderTitle(passenger),
        FirstName: passenger?.firstName.trim() || "",
        LastName: passenger?.lastName.trim() || "",
        Gender: mapGenderToProvider(passenger?.gender || "M"),
        Age: Number(passenger?.age || 0),
        Email: String(passenger?.email || "").trim(),
        PhoneNo: String(passenger?.phone || ""),
        LeadPassenger: index === 0,
        IdNumber: String(passenger?.idNumber || "").trim(),
        IdType: String(passenger?.idType || "").trim(),
        Address: String(passenger?.address || "").trim(),
        SeatName: String(seat),
      };
    });
  }, [passengers, selectedSeats]);

  const handleContinueToSummary = React.useCallback(async () => {
    if (blockingSeat) {
      return;
    }

    if (!validatePassengers()) {
      return;
    }

    if (!traceId || !resultIndex) {
      showPopup({
        title: "Booking Error",
        message: "Booking information is missing. Please search for the bus again.",
        variant: "error",
      });
      return;
    }

    if (!boardingPoint?.Id) {
      showPopup({
        title: "Booking Error",
        message: "Please select a boarding point.",
        variant: "warning",
      });
      return;
    }

    if (!droppingPoint?.Id) {
      showPopup({
        title: "Booking Error",
        message: "Please select a dropping point.",
        variant: "warning",
      });
      return;
    }

    const blockPassengers = buildBlockPassengers();
    const sourceCity = String(bus?.from || "").split(",")[0].trim();
    const destinationCity = String(bus?.to || "").split(",")[0].trim();

    const payload = {
      traceId: String(traceId),
      resultIndex: String(resultIndex),
      boardingPointId: String(boardingPoint.Id),
      droppingPointId: String(droppingPoint.Id),
      refId: createBlockRefId(),
      passengers: blockPassengers,
      sourceCity,
      destinationCity,
    };

    try {
      setBlockingSeat(true);

      const blockResponse = await blockSeatApi(payload);

      const mappedPassengers = selectedSeats.map((seat, index) => ({
        seat: String(seat),
        fullName: getFullName(passengers[index]) || `Passenger ${index + 1}`,
        age: passengers[index]?.age || "",
        gender: passengers[index]?.gender || "M",
        email: passengers[index]?.email || "",
        phone: passengers[index]?.phone || "",
      }));

      const profilesToSave: StoredPassengerProfile[] = passengers.map((passenger, index) => ({
        id: passenger.phone.trim() || `${getFullName(passenger).toLowerCase()}-${index}`,
        title: passenger.title,
        fullName: getFullName(passenger),
        firstName: passenger.firstName.trim(),
        lastName: passenger.lastName.trim(),
        age: passenger.age.trim(),
        gender: passenger.gender,
        email: passenger.email.trim(),
        phone: passenger.phone.trim(),
        idNumber: passenger.idNumber.trim(),
        idType: passenger.idType.trim(),
        address: passenger.address.trim(),
        updatedAt: new Date().toISOString(),
      }));

      await upsertPassengerProfiles(profilesToSave);
      setSavedProfiles(await loadPassengerProfiles());

      navigation.navigate("BusSummaryScreen", {
        bus,
        selectedSeats,
        passengers: mappedPassengers,
        boardingPoint,
        droppingPoint,
        blockResponse,
      });
    } catch (error: any) {
      const message = String(error?.message || "");
      showPopup({
        title: message.toLowerCase().includes("token") ? "Session Expired" : "Unable to Continue",
        message: message || "Unable to block selected seat.",
        variant: "error",
      });
    } finally {
      setBlockingSeat(false);
    }
  }, [
    blockingSeat,
    boardingPoint,
    buildBlockPassengers,
    bus,
    droppingPoint,
    navigation,
    passengers,
    resultIndex,
    selectedSeats,
    showPopup,
    traceId,
    validatePassengers,
  ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={palette.secondary} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{translateUi('common:passengerDetails')}</Text>

        <View style={styles.headerActions} />
      </View>

      <KeyboardAwareScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        enableOnAndroid
        extraScrollHeight={120}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.quickHeaderRow}>
          <Text style={styles.quickHeaderTitle}>Quick Select</Text>
          <Text style={styles.quickHeaderMeta}>Recent travellers</Text>
        </View>

        {quickSelectProfiles.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickSelectRow}
          >
            {quickSelectProfiles.map((item, index) => (
              <View key={`${item.id}-${index}`} style={styles.quickSelectItem}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => applyQuickSelect(item)}
                  style={[
                    styles.quickSelectChip,
                    selectedQuickSelectId === item.id ? styles.quickSelectChipActive : null,
                  ]}
                >
                  <View style={styles.quickAvatar}>
                    <Text style={styles.quickAvatarText}>{getInitials(item.fullName)}</Text>
                  </View>
                  <View style={styles.quickSelectBody}>
                    <Text style={styles.quickSelectText} numberOfLines={1}>
                      {item.fullName}
                    </Text>
                    <Text style={styles.quickSelectMeta} numberOfLines={1}>
                      {[item.phone, item.email].filter(Boolean).join(" | ")}
                    </Text>
                  </View>
                </TouchableOpacity>
                {selectedQuickSelectId === item.id ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => removeQuickSelect(item)}
                    style={styles.quickSelectDeleteButton}
                  >
                    <MaterialCommunityIcons name="delete-outline" size={14} color={palette.action} />
                    <Text style={styles.quickSelectDeleteText}>{translateUi('common:delete')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.quickSelectEmptyCard}>
            <MaterialCommunityIcons name="account-clock-outline" size={18} color={palette.action} />
            <Text style={styles.quickSelectEmptyText}>
              Travellers you enter in this booking will appear here for quick reuse.
            </Text>
          </View>
        )}

        {selectedSeats.map((seat, index) => {
          const passenger = passengers[index];
          const isActivePassenger = activePassengerIndex === index;

          return (
            <TouchableOpacity
              key={seat}
              activeOpacity={1}
              onPress={() => setActivePassengerIndex(index)}
              style={styles.passengerBlock}
            >
              <View style={styles.passengerHeaderRow}>
                <Text style={styles.passengerTitle}>Passenger {index + 1}</Text>
                <View style={styles.passengerSeatWrap}>
                  <Text style={styles.passengerSeatText}>Seat {seat}</Text>
                </View>
              </View>

              <View style={[styles.formCard, isActivePassenger ? styles.formCardActive : null]}>
                <View style={styles.formSectionHeader}>
                  <View style={styles.formSectionTextWrap}>
                    <Text style={styles.formSectionTitle}>
                      {index === 0 ? "Lead passenger" : "Passenger information"}
                    </Text>
                    <Text style={styles.formSectionSubtitle}>
                      {isActivePassenger
                        ? "Quick Select will update this traveller."
                        : "Tap this card to use Quick Select here."}
                    </Text>
                  </View>
                  {isActivePassenger ? (
                    <View style={styles.activeFormBadge}>
                      <Text style={styles.activeFormBadgeText}>{translateUi('common:active')}</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.fieldLabel}>*First Name</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={passenger.firstName}
                    onChangeText={(value) => updatePassenger(index, "firstName", value)}
                    placeholder="Enter first name"
                    autoCapitalize="words"
                    autoCorrect={false}
                    placeholderTextColor={palette.muted}
                    style={styles.input}
                  />
                  <MaterialCommunityIcons name="account-outline" size={18} color={palette.muted} />
                </View>

                <Text style={styles.fieldLabel}>*Last Name</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={passenger.lastName}
                    onChangeText={(value) => updatePassenger(index, "lastName", value)}
                    placeholder="Enter last name"
                    autoCapitalize="words"
                    autoCorrect={false}
                    placeholderTextColor={palette.muted}
                    style={styles.input}
                  />
                  <MaterialCommunityIcons name="account-outline" size={18} color={palette.muted} />
                </View>

                <View style={styles.rowFields}>
                  <View style={styles.ageField}>
                    <Text style={styles.fieldLabel}>*Age</Text>
                    <TextInput
                      value={passenger.age}
                      onChangeText={(value) => updatePassenger(index, "age", normalizeAge(value))}
                      placeholder="Enter your age"
                      placeholderTextColor={palette.muted}
                      keyboardType="number-pad"
                      maxLength={3}
                      style={styles.inputSolo}
                    />
                  </View>

                  <View style={styles.genderField}>
                    <Text style={styles.fieldLabel}>*Gender</Text>
                    <View style={styles.genderRow}>
                      {(["M", "F"] as Gender[]).map((gender) => {
                        const isActive = passenger.gender === gender;

                        return (
                          <TouchableOpacity
                            key={gender}
                            activeOpacity={0.88}
                            onPress={() => updatePassenger(index, "gender", gender)}
                            style={[styles.genderChip, isActive ? styles.genderChipActive : null]}
                          >
                            <Text
                              style={[
                                styles.genderChipText,
                                isActive ? styles.genderChipTextActive : null,
                              ]}
                            >
                              {gender}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>

                <Text style={styles.fieldLabel}>*Email ID</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={passenger.email}
                    onChangeText={(value) => updatePassenger(index, "email", value)}
                    placeholder="Enter your Email ID here"
                    placeholderTextColor={palette.muted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                  />
                  <MaterialCommunityIcons name="email-outline" size={18} color={palette.muted} />
                </View>

                <Text style={styles.fieldLabel}>*Phone number</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    value={passenger.phone}
                    onChangeText={(value) =>
                      updatePassenger(index, "phone", normalizePhoneNumber(value))
                    }
                    placeholder="Enter your phone number"
                    placeholderTextColor={palette.muted}
                    keyboardType="phone-pad"
                    maxLength={10}
                    style={styles.input}
                  />

                  <MaterialCommunityIcons name="phone-outline" size={18} color={palette.muted} />
                </View>

                <Text style={styles.fieldLabel}>*Address</Text>
                <View style={[styles.inputWrap, styles.inputWrapMultiline]}>
                  <TextInput
                    value={passenger.address}
                    onChangeText={(value) => updatePassenger(index, "address", value)}
                    placeholder="Enter your address"
                    placeholderTextColor={palette.muted}
                    multiline
                    style={[styles.input, styles.inputMultiline]}
                  />

                  <MaterialCommunityIcons name="map-marker-outline" size={18} color={palette.muted} />
                </View>

                {idProofRequired ? (
                  <>
                    <Text style={styles.fieldLabel}>*ID Type</Text>
                    <View style={styles.inputWrap}>
                      <TextInput
                        value={passenger.idType}
                        onChangeText={(value) => updatePassenger(index, "idType", value)}
                        placeholder="Enter ID type"
                        placeholderTextColor={palette.muted}
                        style={styles.input}
                      />

                      <MaterialCommunityIcons
                        name="card-account-details-outline"
                        size={18}
                        color={palette.muted}
                      />
                    </View>

                    <Text style={styles.fieldLabel}>*ID Number</Text>
                    <View style={styles.inputWrap}>
                      <TextInput
                        value={passenger.idNumber}
                        onChangeText={(value) => updatePassenger(index, "idNumber", value)}
                        placeholder="Enter ID number"
                        placeholderTextColor={palette.muted}
                        style={styles.input}
                      />

                      <MaterialCommunityIcons name="identifier" size={18} color={palette.muted} />
                    </View>
                  </>
                ) : null}

                <View style={styles.checkboxRow}>
                  <Switch
                    value={passenger.whatsappUpdates}
                    onValueChange={(value) => updatePassenger(index, "whatsappUpdates", value)}
                    trackColor={{ false: palette.line, true: palette.soft }}
                    thumbColor={passenger.whatsappUpdates ? palette.action : palette.onAction}
                    ios_backgroundColor={palette.line}
                  />
                  <Text style={styles.checkboxText}>
                    Send booking confirmation and trip updates via WhatsApp and Email.
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </KeyboardAwareScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomSummaryRow}>
          <Text style={styles.bottomSeatCount}>
            {selectedSeats.length} seat{selectedSeats.length > 1 ? "s" : ""} selected
          </Text>

          <View style={styles.bottomFareWrap}>
            <Text style={styles.bottomFare}>Rs {totalFare.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</Text>
            <View style={styles.addIconBox}>
              <MaterialCommunityIcons name="plus" size={14} color={palette.secondary} />
            </View>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={blockingSeat ? 1 : 0.9}
          disabled={blockingSeat}
          onPress={handleContinueToSummary}
          style={[styles.continueButtonWrap, blockingSeat ? { opacity: 0.7 } : null]}
        >
          <View style={styles.continueButton}>
            {blockingSeat ? (
              <>
                <ActivityIndicator size="small" color={palette.onAction} />
                <Text style={[styles.continueButtonText, { marginLeft: 8 }]}>Blocking seat...</Text>
              </>
            ) : (
              <Text style={styles.continueButtonText}>{translateUi('common:continue')}</Text>
            )}
          </View>
        </TouchableOpacity>
      </View>
      <BusBookingStatusPopup
        visible={popup.visible}
        title={popup.title}
        message={popup.message}
        variant={popup.variant}
        buttonText={popup.buttonText}
        onClose={hidePopup}
      />
    </SafeAreaView>
  );
}

const useStyles = createBusStyles(palette => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  alertButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.actionFill,
    alignItems: "center",
    justifyContent: "center",
  },
  pageIntroCard: {
    marginTop: 16,
    marginHorizontal: 12,
    backgroundColor: palette.soft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 14,
  },
  pageIntroHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  pageIntroTextWrap: {
    flex: 1,
  },
  pageIntroTitle: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  pageIntroSubtitle: {
    marginTop: 4,
    color: palette.secondary,
    fontSize: 13,
    lineHeight: 19,
  },
  pageIntroHint: {
    marginTop: 12,
    color: palette.action,
    fontSize: 12,
    fontWeight: "600",
  },
  seatBadge: {
    borderRadius: 999,
    backgroundColor: palette.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  seatBadgeText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  quickHeaderRow: {
    marginTop: 16,
    marginHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quickHeaderTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  quickHeaderMeta: {
    color: palette.secondary,
    fontSize: 13,
    fontWeight: "600",
  },
  quickSelectRow: {
    paddingHorizontal: 12,
    paddingTop: 14,
    gap: 12,
  },
  quickSelectItem: {
    gap: 8,
  },
  quickSelectChip: {
    minWidth: 188,
    minHeight: 58,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: palette.soft,
    borderWidth: 1,
    borderColor: palette.line,
    flexDirection: "row",
    alignItems: "center",
  },
  quickSelectChipActive: {
    borderColor: palette.action,
    backgroundColor: palette.soft,
  },
  quickAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.actionFill,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  quickAvatarText: {
    color: palette.onAction,
    fontSize: 12,
    fontWeight: "700",
  },
  quickSelectBody: {
    flex: 1,
  },
  quickSelectText: {
    color: palette.action,
    fontSize: 14,
    fontWeight: "700",
  },
  quickSelectMeta: {
    marginTop: 2,
    color: palette.secondary,
    fontSize: 12,
    fontWeight: "500",
  },
  quickSelectDeleteButton: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: palette.soft,
    borderWidth: 1,
    borderColor: palette.line,
  },
  quickSelectDeleteText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  quickSelectEmptyCard: {
    marginHorizontal: 12,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    flexDirection: "row",
    alignItems: "center",
  },
  quickSelectEmptyText: {
    flex: 1,
    marginLeft: 10,
    color: palette.secondary,
    fontSize: 12,
    lineHeight: 18,
  },
  passengerBlock: {
    marginTop: 22,
    marginHorizontal: 12,
  },
  passengerHeaderRow: {
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  passengerTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  passengerSeatWrap: {
    borderRadius: 999,
    backgroundColor: palette.soft,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  passengerSeatText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  formCard: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 14,
    padding: 12,
    shadowColor: "#000000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  formCardActive: {
    borderColor: palette.action,
    shadowOpacity: 0.09,
  },
  formSectionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 12,
  },
  formSectionTextWrap: {
    flex: 1,
  },
  formSectionTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  formSectionSubtitle: {
    marginTop: 2,
    color: palette.secondary,
    fontSize: 12,
    lineHeight: 17,
  },
  activeFormBadge: {
    borderRadius: 999,
    backgroundColor: palette.soft,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  activeFormBadgeText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  fieldLabel: {
    color: palette.secondary,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  inputWrap: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 8,
    backgroundColor: palette.surface,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  inputWrapMultiline: {
    alignItems: "flex-start",
    paddingTop: 10,
    paddingBottom: 10,
  },
  input: {
    flex: 1,
    color: palette.ink,
    fontSize: 13,
    paddingVertical: 0,
  },
  inputMultiline: {
    minHeight: 58,
    textAlignVertical: "top",
    paddingTop: 0,
  },
  rowFields: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  ageField: {
    flex: 1,
    marginRight: 10,
  },
  genderField: {
    flex: 1,
  },
  inputSolo: {
    height: 42,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 8,
    backgroundColor: palette.surface,
    paddingHorizontal: 10,
    color: palette.ink,
    fontSize: 13,
  },
  genderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  genderChip: {
    width: 42,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  genderChipActive: {
    backgroundColor: palette.actionFill,
    borderColor: palette.action,
  },
  genderChipText: {
    color: palette.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  genderChipTextActive: {
    color: palette.onAction,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  checkboxText: {
    flex: 1,
    marginLeft: 8,
    color: palette.muted,
    fontSize: 12,
    lineHeight: 14,
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: palette.line,
    backgroundColor: palette.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
  },
  bottomSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  bottomSeatCount: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "500",
  },
  bottomFareWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  bottomFare: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  addIconBox: {
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: palette.muted,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  continueButtonWrap: {
    width: "100%",
  },
  continueButton: {
    backgroundColor: palette.actionFill,
    height: 42,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  continueButtonText: {
    color: palette.onAction,
    fontSize: 15,
    fontWeight: "700",
  },
}));
