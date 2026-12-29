import EmployeeAds from '../../../ads/EmployeeAds';
import { useBottomTabsInset } from "../../../../bottombar/BottomTabsInsetContext";
import { createBusStyles } from "../busTheme";
import { useTranslation } from 'react-i18next';
import i18n from '../../../../i18n';
import { getAppLocale } from '../../../../i18n/format';
import React from "react";

import {
  ActivityIndicator,
  DeviceEventEmitter,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BusBookingStatusPopup, {
  useBusBookingPopup,
} from "../BusBookingStatusPopup";
import type { BusBookingStackParamList } from "../../navigation/BusBookingStack";

import {
  getBusOrdersApi,
  getPopularBusRoutesApi,
  searchCitiesApi,
  searchBusesApi,
  type BusOrderSummary,
  type BusPopularRoute,
  type City,
} from "../../services/busBookingApi";
import {
  findNextBusJourney,
  formatBusAmount,
  formatBusTime,
  getBusJourneyDayLabel,
  parseBusDateTime,
} from "../../utils/busOrderFormat";
import {
  loadRecentSearches,
  saveRecentSearch,
  type StoredRecentSearch,
} from "../../utils/busBookingStorage";

type DateChip = {
  id: string;
  day: string;
  date: string;
  active?: boolean;
  fullLabel?: string;
  isPlaceholder?: boolean;
  isDisabled?: boolean;
  isWeekend?: boolean;
};

type CalendarMonth = {
  key: string;
  title: string;
  chips: DateChip[];
};

const buildCalendarMonths = (locale: string): CalendarMonth[] => {
  const now = new Date();
  const baseYear = now.getFullYear();
  const baseMonth = now.getMonth();
  const todayId = `${baseYear}-${String(baseMonth + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return Array.from({ length: 2 }, (_, offset) => {
    const currentMonthDate = new Date(baseYear, baseMonth + offset, 1);
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const monthTitle = currentMonthDate.toLocaleString(locale, {
      month: "long",
      year: "numeric",
    });
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const jsWeekday = new Date(year, month, 1).getDay();
    const mondayFirstIndex = (jsWeekday + 6) % 7;

    const placeholders: DateChip[] = Array.from({ length: mondayFirstIndex }, (_, index) => ({
      id: `placeholder-${year}-${month}-${index}`,
      day: "",
      date: "",
      isPlaceholder: true,
    }));

    const monthDays: DateChip[] = Array.from({ length: daysInMonth }, (_, index) => {
      const dayNumber = index + 1;
      const currentDate = new Date(year, month, dayNumber);
      const dateId = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;
      const dayOfWeek = currentDate.getDay();

      return {
        id: dateId,
        day: currentDate.toLocaleString(locale, { weekday: "short" }),
        date: String(dayNumber),
        active: dateId === todayId,
        fullLabel: currentDate.toLocaleDateString(locale, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        isDisabled: offset === 0 && currentDate < new Date(baseYear, baseMonth, now.getDate()),
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      };
    });

    return {
      key: `${year}-${month}`,
      title: monthTitle,
      chips: [...placeholders, ...monthDays],
    };
  });
};

const formatRecentSearchTime = (updatedAt: string) => {
  const timestamp = new Date(updatedAt).getTime();
  if (Number.isNaN(timestamp)) {
    return i18n.t('busBooking:recentlySearched');
  }

  const diffMs = Date.now() - timestamp;
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < hour) {
    const minutes = Math.max(1, Math.floor(diffMs / minute));
    return i18n.t('busBooking:minutesAgo', { count: minutes });
  }

  if (diffMs < day) {
    const hours = Math.max(1, Math.floor(diffMs / hour));
    return i18n.t('busBooking:hoursAgo', { count: hours });
  }

  const days = Math.max(1, Math.floor(diffMs / day));
  return i18n.t('busBooking:daysAgo', { count: days });
};

const formatJourneyDateLabel = (journeyDate: string) => {
  const parsed = new Date(journeyDate);

  if (Number.isNaN(parsed.getTime())) {
    return journeyDate;
  }

  return parsed.toLocaleDateString(getAppLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function BookingHomeScreen() {
  const { styles, palette } = useStyles();
  const tabsInset = useBottomTabsInset();
  const { t: translateUi } = useTranslation('common');
  const locale = getAppLocale();
  const weekdays = React.useMemo(
    () => Array.from({ length: 7 }, (_, index) =>
      new Date(2024, 0, 1 + index).toLocaleDateString(locale, { weekday: 'short' }),
    ),
    [locale],
  );
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<BusBookingStackParamList>>();
  const { popup, showPopup, hidePopup } = useBusBookingPopup();
  const calendarMonths = React.useMemo(
    () => buildCalendarMonths(locale),
    [locale]
  );
  const dateChips = React.useMemo(
    () => calendarMonths.flatMap((month) => month.chips),
    [calendarMonths]
  );

  const defaultSelectedDateId =
    dateChips.find((chip) => chip.active)?.id ??
    dateChips.find((chip) => !chip.isPlaceholder && !chip.isDisabled)?.id ??
    "";
  const [selectedDateId, setSelectedDateId] = React.useState(defaultSelectedDateId);

  // sakshi edits
const [fromCity, setFromCity] =
  React.useState<City | null>(null);

const [toCity, setToCity] =
  React.useState<City | null>(null);


/*
|--------------------------------------------------------------------------
| City Modal
|--------------------------------------------------------------------------
*/

const [cityModalVisible, setCityModalVisible] =
  React.useState(false);

const [cityPickerType, setCityPickerType] =
  React.useState<"from" | "to">("from");

const [citySearchText, setCitySearchText] =
  React.useState("");

const [cityResults, setCityResults] =
  React.useState<City[]>([]);

const [cityLoading, setCityLoading] =
  React.useState(false);
const citySearchRequest = React.useRef(0);
const citySearchInputRef = React.useRef<TextInput>(null);
const bookingScrollRef = React.useRef<ScrollView>(null);


/*
|--------------------------------------------------------------------------
| Journey Time
|--------------------------------------------------------------------------
*/


const [dateModalVisible, setDateModalVisible] =
  React.useState(false);


/*
|--------------------------------------------------------------------------
| Bus Search Loading
|--------------------------------------------------------------------------
*/

const [searchingBuses, setSearchingBuses] =
  React.useState(false);
const [isWomenBooking, setIsWomenBooking] =
  React.useState(false);
const [recentSearches, setRecentSearches] =
  React.useState<StoredRecentSearch[]>([]);
const [nextJourney, setNextJourney] =
  React.useState<BusOrderSummary | null>(null);
const [loadingBookings, setLoadingBookings] =
  React.useState(true);
const [popularRoutes, setPopularRoutes] =
  React.useState<BusPopularRoute[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      let mounted = true;

      const hydrateRecentSearches = async () => {
        try {
          const searches = await loadRecentSearches();

          if (mounted) {
            setRecentSearches(searches);
          }
        } catch (error) {
          console.log("[BusBooking][Home] Failed to load recent searches", error);
        }
      };

      hydrateRecentSearches();

      // The customer's real upcoming trip. Refreshed on focus so a ticket
      // booked or cancelled a moment ago is reflected here.
      getBusOrdersApi(1, 50)
        .then((result) => {
          if (mounted) {
            setNextJourney(findNextBusJourney(result.data));
          }
        })
        .catch((error) => {
          console.log("[BusBooking][Home] Failed to load bookings", error?.message);
        })
        .finally(() => {
          if (mounted) {
            setLoadingBookings(false);
          }
        });

      // Routes customers are actually booking; the section stays hidden
      // until there is data for it.
      getPopularBusRoutesApi()
        .then((routes) => {
          if (mounted) {
            setPopularRoutes(routes);
          }
        })
        .catch((error) => {
          console.log("[BusBooking][Home] Failed to load popular routes", error?.message);
        });

      return () => {
        mounted = false;
      };
    }, [])
  );

  const selectedChip = React.useMemo(
    () =>
      dateChips.find((chip) => chip.id === selectedDateId) ??
      dateChips.find((chip) => !chip.isPlaceholder && !chip.isDisabled),
    [dateChips, selectedDateId]
  );

  const todayChip = React.useMemo(
    () => dateChips.find((chip) => chip.active),
    [dateChips]
  );

  const tomorrowChip = React.useMemo(() => {
    const todayIndex = dateChips.findIndex((chip) => chip.id === todayChip?.id);
    if (todayIndex < 0) {
      return dateChips.find((chip) => !chip.isPlaceholder && !chip.isDisabled && chip.id !== todayChip?.id);
    }
    return dateChips
      .slice(todayIndex + 1)
      .find((chip) => !chip.isPlaceholder && !chip.isDisabled);
  }, [dateChips, todayChip]);

  const journeyDateText = React.useMemo(() => {
    if (!selectedChip) {
      return "";
    }

    const selectedDate = new Date(selectedChip.id);
    return selectedDate.toLocaleDateString(locale, {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });
  }, [selectedChip, locale]);

  const applyPopularRoute = (item: BusPopularRoute) => {
    setFromCity({
      id: item.sourceCityCode,
      city_name: item.sourceCity,
      city_type: "CITY",
    });

    setToCity({
      id: item.destinationCityCode,
      city_name: item.destinationCity,
      city_type: "CITY",
    });
  };

const openCityPicker = React.useCallback((
  type: "from" | "to"
) => {
  console.log("[BusBooking][Home] Open city picker", {
    type,
  });

  setCityPickerType(type);
  citySearchRequest.current += 1;
  setCityLoading(false);

  setCitySearchText("");

  setCityResults([]);

  setCityModalVisible(true);
}, []);

const route = useRoute<RouteProp<BusBookingStackParamList, "DineOutModule">>();
const searchRequest = route.params?.searchRequest;
const lastSearchRequest = React.useRef<number | undefined>(undefined);
const openRouteSearch = React.useCallback(() => {
  bookingScrollRef.current?.scrollTo({ y: 0, animated: false });
  openCityPicker(fromCity && !toCity ? "to" : "from");
}, [fromCity, toCity, openCityPicker]);

useFocusEffect(
  React.useCallback(() => {
    if (searchRequest && lastSearchRequest.current !== searchRequest) {
      lastSearchRequest.current = searchRequest;
      openRouteSearch();
    }
    const subscription = DeviceEventEmitter.addListener("busBooking:openCitySearch", openRouteSearch);
    return () => subscription.remove();
  }, [openRouteSearch, searchRequest])
);

const handleCitySearch = async (
  text: string
) => {
  console.log("[BusBooking][Home] City search input", {
    cityPickerType,
    text,
  });

  setCitySearchText(text);
  const requestId = ++citySearchRequest.current;

  if (text.trim().length < 2) {
    console.log("[BusBooking][Home] City search skipped", {
      reason: "less_than_2_characters",
      text,
    });

    setCityResults([]);
    setCityLoading(false);

    return;
  }


  try {

    setCityLoading(true);

    const cities =
      await searchCitiesApi(
        text.trim()
      );

    console.log("[BusBooking][Home] City search success", {
      cityPickerType,
      query: text.trim(),
      resultCount: cities.length,
      cities,
    });

    if (requestId === citySearchRequest.current) {
      setCityResults(cities);
    }

  } catch (error: any) {
    if (requestId !== citySearchRequest.current) return;
    console.log("[BusBooking][Home] City search failed", {
      cityPickerType,
      query: text.trim(),
      error: error?.message || error,
    });

    showPopup({
      title: "City Search",
      message: error.message || "Unable to search cities",
      variant: "error",
    });

  } finally {

    if (requestId === citySearchRequest.current) {
      setCityLoading(false);
    }
  }
};

const handleSelectCity = (city: City) => {

  if (
    city.city_type?.toUpperCase() !== "CITY"
  ) {

    showPopup({
      title: "Select City",
      message: "Please select a city, not a local area.",
      variant: "warning",
    });

    return;
  }


  if (cityPickerType === "from") {

    setFromCity(city);

  } else {

    setToCity(city);
  }


  citySearchRequest.current += 1;
  citySearchInputRef.current?.blur();
  Keyboard.dismiss();
  setCityModalVisible(false);
};

const applyRecentSearch = React.useCallback(
  (item: StoredRecentSearch) => {
    setFromCity({
      id: item.fromCityCode,
      city_name: item.fromCityName,
      state_name: item.fromStateName,
      city_type: "CITY",
    });

    setToCity({
      id: item.toCityCode,
      city_name: item.toCityName,
      state_name: item.toStateName,
      city_type: "CITY",
    });

    const matchingChip = dateChips.find(
      (chip) =>
        chip.id === item.journeyDate &&
        !chip.isPlaceholder &&
        !chip.isDisabled
    );

    if (matchingChip) {
      setSelectedDateId(matchingChip.id);
    }
    bookingScrollRef.current?.scrollTo({ y: 0, animated: true });
  },
  [dateChips]
);

const handleSearchBuses = async () => {
  const now = new Date();
  const todayId = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // Search is by date only, so for today drop buses that have already left.
  const isUpcomingBus = (bus: any) => {
    if (selectedDateId !== todayId) {
      return true;
    }

    // Hermes cannot parse "YYYY-MM-DD HH:mm:ss", so use the shared parser.
    const departure = parseBusDateTime(bus?.DepartureTime);
    return !departure || departure >= now;
  };

  console.log("[BusBooking][Home] Search button pressed", {
    fromCity,
    toCity,
    selectedDateId,
  });

  /*
  |--------------------------------------------------------------------------
  | Validation
  |--------------------------------------------------------------------------
  */

  if (!fromCity) {

    showPopup({
      title: "Select Source",
      message: "Please select From city.",
      variant: "warning",
    });

    return;
  }


  if (!toCity) {

    showPopup({
      title: "Select Destination",
      message: "Please select To city.",
      variant: "warning",
    });

    return;
  }


  if (
    String(fromCity.id) ===
    String(toCity.id)
  ) {

    showPopup({
      title: "Invalid Route",
      message: "From and To city cannot be same.",
      variant: "warning",
    });

    return;
  }


  if (!selectedDateId) {

    showPopup({
      title: "Select Date",
      message: "Please select journey date.",
      variant: "warning",
    });

    return;
  }


  /*
  |--------------------------------------------------------------------------
  | DEBUG FRONTEND VALUES
  |--------------------------------------------------------------------------
  */

  console.log("==================================");
  console.log("BUS SEARCH FRONTEND PAYLOAD");
  console.log("From city object:", fromCity);
  console.log("To city object:", toCity);
  console.log("From code:", fromCity?.id);
  console.log("To code:", toCity?.id);
  console.log("Journey Date:", selectedDateId);
  console.log("==================================");
  try {

    setSearchingBuses(true);


    /*
    |--------------------------------------------------------------------------
    | Request Payload
    |--------------------------------------------------------------------------
    */

    const payload = {

      sourceCityCode:
        String(fromCity.id),

      destinationCityCode:
        String(toCity.id),

      journeyDate:
        selectedDateId,
    };


    console.log(
      "[BusBooking][Home] Bus Search Payload",
      payload
    );


    /*
    |--------------------------------------------------------------------------
    | Call Backend
    |--------------------------------------------------------------------------
    */

    const response =
      await searchBusesApi(
        payload
      );

    const recentSearchPayload: StoredRecentSearch = {
      id: `${String(fromCity.id)}-${String(toCity.id)}`,
      fromCityCode: String(fromCity.id),
      fromCityName: fromCity.city_name,
      fromStateName: fromCity.state_name || "",
      toCityCode: String(toCity.id),
      toCityName: toCity.city_name,
      toStateName: toCity.state_name || "",
      journeyDate: selectedDateId,
      updatedAt: new Date().toISOString(),
    };

    await saveRecentSearch(recentSearchPayload);
    setRecentSearches(await loadRecentSearches());


    console.log(
      "[BusBooking][Home] Bus Search Response",
      response
    );


    /*
    |--------------------------------------------------------------------------
    | No buses
    |--------------------------------------------------------------------------
    */

    const upcomingBuses = Array.isArray(response.buses)
      ? response.buses.filter(isUpcomingBus)
      : [];

    if (upcomingBuses.length === 0) {
      console.log("[BusBooking][Home] No buses found", {
        payload,
        response,
      });

      navigation.navigate(
        "BusListingScreen",
        {
          buses: [],
          emptyStateMessage:
            response.buses?.length
              ? "All buses for today have already departed."
              : response.message ||
                "Buses not found for this route.",
          traceId:
            response.traceId,
          sourceCity:
            fromCity.city_name,
          destinationCity:
            toCity.city_name,
          sourceCityCode:
            String(fromCity.id),
          destinationCityCode:
            String(toCity.id),
          journeyDate:
            selectedDateId,
          isWomenBooking:
            isWomenBooking,
        }
      );

      return;
    }


    /*
    |--------------------------------------------------------------------------
    | Go to listing
    |--------------------------------------------------------------------------
    */

    navigation.navigate(
      "BusListingScreen",
      {

        buses:
          upcomingBuses,

        traceId:
          response.traceId,

        sourceCity:
          fromCity.city_name,

        destinationCity:
          toCity.city_name,

        sourceCityCode:
          String(fromCity.id),

        destinationCityCode:
          String(toCity.id),

        journeyDate:
          selectedDateId,

        isWomenBooking:
          isWomenBooking,
      }
    );

    console.log("[BusBooking][Home] Navigate to listing", {
      busCount: upcomingBuses.length,
      traceId: response.traceId,
      sourceCity: fromCity.city_name,
      destinationCity: toCity.city_name,
      journeyDate: selectedDateId,
    });


  } catch (error: any) {
    const errorMessage =
      String(
        error?.message || ""
      ).trim();

    const normalizedErrorMessage =
      errorMessage.toLowerCase();

    console.log(
      "[BusBooking][Home] Search Buses Error",
      {
        message: errorMessage,
        error,
      }
    );

    if (
      // The provider words this differently across versions, e.g.
      // "No data found for this route." or "No bus found for this route."
      /no (data|bus|buses) found/.test(normalizedErrorMessage)
    ) {
      navigation.navigate(
        "BusListingScreen",
        {
          buses: [],
          emptyStateMessage:
            errorMessage ||
            "Buses not found for this route.",
          traceId:
            null,
          sourceCity:
            fromCity?.city_name || "",
          destinationCity:
            toCity?.city_name || "",
          sourceCityCode:
            String(fromCity?.id || ""),
          destinationCityCode:
            String(toCity?.id || ""),
          journeyDate:
            selectedDateId,
          isWomenBooking:
            isWomenBooking,
        }
      );

      return;
    }


    showPopup({
      title: "Search Failed",
      message: errorMessage || "Unable to search buses.",
      variant: "error",
    });


  } finally {

    setSearchingBuses(false);
  }
};

  return (
    <>
    <ScrollView
      ref={bookingScrollRef}
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(tabsInset, insets.bottom, 16) + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.searchCard}>
        <View style={styles.inputStack}>
          <View style={styles.routeSection}>
<TouchableOpacity
  activeOpacity={0.85}
  style={styles.routeRow}
  onPress={() =>
    openCityPicker("from")
  }
>

  <MaterialCommunityIcons
    name="map-marker-radius-outline"
    size={20}
    color={palette.ink}
  />

  <View style={styles.routeTextWrap}>

    <Text style={styles.routeLabel}>
      {translateUi('common:from')}
    </Text>

    <Text
      style={[
        styles.routeValue,

        !fromCity &&
          styles.routeValuePlaceholder,
      ]}
    >
      {
        fromCity
          ? fromCity.city_name
          : "Select source city"
      }
    </Text>

    {fromCity?.state_name ? (
      <Text style={styles.routeState}>
        {fromCity.state_name}
      </Text>
    ) : null}

  </View>

</TouchableOpacity>

            <View
              pointerEvents="box-none"
              style={styles.swapButtonWrap}
            >
<TouchableOpacity
  activeOpacity={0.85}
  style={styles.swapButton}
  onPress={() => {

    const oldFrom =
      fromCity;

    setFromCity(toCity);

    setToCity(oldFrom);
  }}
>

  <MaterialCommunityIcons
    name="swap-vertical"
    size={20}
    color={palette.onAction}
  />

</TouchableOpacity>
            </View>

            <View style={styles.routeDivider} />

<TouchableOpacity
  activeOpacity={0.85}
  style={styles.routeRow}
  onPress={() =>
    openCityPicker("to")
  }
>

  <MaterialCommunityIcons
    name="map-marker-check-outline"
    size={20}
    color={palette.ink}
  />

  <View style={styles.routeTextWrap}>

    <Text style={styles.routeLabel}>
      {translateUi('busBooking:to')}
    </Text>

    <Text
      style={[
        styles.routeValue,

        !toCity &&
          styles.routeValuePlaceholder,
      ]}
    >
      {
        toCity
          ? toCity.city_name
          : "Select destination city"
      }
    </Text>

    {toCity?.state_name ? (
      <Text style={styles.routeState}>
        {toCity.state_name}
      </Text>
    ) : null}

  </View>

</TouchableOpacity>
          </View>

        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.dateJourneyRow}
          onPress={() => setDateModalVisible(true)}
        >
          <View style={styles.dateJourneyInfo}>
            <MaterialCommunityIcons
              name="calendar-month-outline"
              size={18}
              color={palette.ink}
            />
            <View style={styles.dateJourneyTextWrap}>
              <Text style={styles.dateJourneyLabel}>{translateUi('busBooking:journeyDate')}</Text>
              <Text style={styles.dateJourneyValue}>{journeyDateText}</Text>
              <Text style={styles.dateJourneyHint}>{translateUi('busBooking:chooseDate')}</Text>
            </View>
          </View>

          <View style={styles.dateJourneyAction}>
            <View style={styles.dateBadge}>
              <Text style={styles.dateBadgeText}>
                {selectedDateId === todayChip?.id
                  ? "Today"
                  : selectedDateId === tomorrowChip?.id
                    ? "Tomorrow"
                    : selectedChip?.fullLabel?.split(",").slice(1).join(",").trim() || "Upcoming"}
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={palette.secondary}
            />
          </View>
        </TouchableOpacity>
      </View>
      </View>

      <View style={styles.womenBookingRow}>
        <View style={styles.womenBookingLeft}>
          <MaterialCommunityIcons
            name="face-woman"
            size={24}
            color={palette.action}
          />
          <View style={styles.womenBookingText}>
            <Text style={styles.womenBookingTitle}>{translateUi('busBooking:women')}</Text>
          </View>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setIsWomenBooking(!isWomenBooking)}
          style={[
            styles.customSwitchTrack,
            isWomenBooking ? styles.customSwitchTrackActive : styles.customSwitchTrackInactive
          ]}
        >
          <View
            style={[
              styles.customSwitchThumb,
              isWomenBooking ? styles.customSwitchThumbActive : styles.customSwitchThumbInactive
            ]}
          />
        </TouchableOpacity>
      </View>

<TouchableOpacity
  activeOpacity={0.92}
  style={styles.searchButton}
  onPress={handleSearchBuses}
  disabled={searchingBuses}
>

  <View style={styles.searchButtonContent}>

    {
      searchingBuses ? (

        <ActivityIndicator
          size="small"
          color={palette.onAction}
        />

      ) : (

        <MaterialCommunityIcons
          name="magnify"
          size={18}
          color={palette.onAction}
        />
      )
    }


    <Text style={styles.searchButtonText}>

      {
        searchingBuses
          ? "Searching..."
          : "Search buses"
      }

    </Text>

  </View>

</TouchableOpacity>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {nextJourney ? "Your Next Journey" : "My Bookings"}
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate("BusOrdersScreen")}
        >
          <Text style={styles.viewAllText}>{translateUi('common:viewAll')}</Text>
        </TouchableOpacity>
      </View>

      {nextJourney ? (
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.journeyCard}
          onPress={() =>
            navigation.navigate("BusOrderDetailScreen", {
              orderRef: nextJourney.orderRef,
            })
          }
        >
          <View style={styles.journeyTopRow}>
            <View style={styles.tonightBadge}>
              <Text style={styles.tonightBadgeText}>
                {getBusJourneyDayLabel(nextJourney.departureTime || nextJourney.journeyDate)}
              </Text>
            </View>
            <View style={styles.departureWrap}>
              <Text style={styles.departureTime}>
                {formatBusTime(nextJourney.departureTime)}
              </Text>
              <Text style={styles.departureLabel}>{translateUi('busBooking:departureUpper')}</Text>
            </View>
          </View>

          <Text style={styles.journeyRoute}>
            {nextJourney.sourceCity} to {nextJourney.destinationCity}
          </Text>

          <View style={styles.journeyDivider} />

          <View style={styles.journeyBottomRow}>
            <View style={styles.ticketWrap}>
              <MaterialCommunityIcons
                name="ticket-confirmation-outline"
                size={14}
                color={palette.muted}
              />
              <Text style={styles.ticketText}>
                {nextJourney.ticketNo
                  ? `Ticket: ${nextJourney.ticketNo}`
                  : `Ref: ${nextJourney.orderRef}`}
              </Text>
            </View>
            <Text style={styles.viewDetailsText}>{translateUi('common:viewDetailsUpper')}</Text>
          </View>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.historyCard}
          onPress={() => navigation.navigate("BusOrdersScreen")}
        >
          <View style={styles.historyIconBox}>
            <MaterialCommunityIcons
              name="ticket-confirmation-outline"
              size={20}
              color={palette.action}
            />
          </View>
          <View style={styles.historyTextWrap}>
            <Text style={styles.historyRoute}>{translateUi('busBooking:yourBookings')}</Text>
            <Text style={styles.historyMeta}>
              {loadingBookings
                ? "Checking for upcoming trips..."
                : "No upcoming trips right now"}
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={palette.ink} />
        </TouchableOpacity>
      )}

      {!cityModalVisible && !dateModalVisible && !popup.visible && (
        <EmployeeAds placement="travel" viewportRef={bookingScrollRef} />
      )}

            <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{translateUi('busBooking:recentSearches')}</Text>
      </View>

      <View style={styles.historyList}>
        {recentSearches.length > 0 ? (
          recentSearches.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.88}
              style={styles.historyCard}
              onPress={() => applyRecentSearch(item)}
            >
              <View style={styles.historyIconBox}>
                <MaterialCommunityIcons name="history" size={20} color={palette.action} />
              </View>
              <View style={styles.historyTextWrap}>
                <Text style={styles.historyRoute}>
                  {translateUi('busBooking:route', { from: item.fromCityName, to: item.toCityName })}
                </Text>
                <Text style={styles.historyMeta}>
                  {formatRecentSearchTime(item.updatedAt)} • {formatJourneyDateLabel(item.journeyDate)}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.historyEmptyCard}>
            <MaterialCommunityIcons name="clock-outline" size={18} color={palette.action} />
            <Text style={styles.historyEmptyText}>
              {translateUi('busBooking:recentSearchesEmpty')}
            </Text>
          </View>
        )}
      </View>

      {popularRoutes.length > 0 ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{translateUi('busBooking:popularRoutes')}</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.routesRow}
          >
            {popularRoutes.map((item) => (
              <TouchableOpacity
                key={`${item.sourceCityCode}-${item.destinationCityCode}`}
                activeOpacity={0.88}
                style={styles.routeCard}
                onPress={() => applyPopularRoute(item)}
              >
                <MaterialCommunityIcons name="bus" size={20} color={palette.action} />
                <Text style={styles.popularRouteCity} numberOfLines={1}>
                  {item.sourceCity}
                </Text>
                <Text style={styles.popularRouteTo}>to</Text>
                <Text style={styles.popularRouteCity} numberOfLines={1}>
                  {item.destinationCity}
                </Text>
                {item.startingFare > 0 ? (
                  <Text style={styles.popularRouteFare}>
                    From {formatBusAmount(item.startingFare)}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      ) : null}
      </ScrollView>
<Modal
  visible={cityModalVisible}
  animationType="slide"
  transparent
  onRequestClose={() =>
    setCityModalVisible(false)
  }
>

  <KeyboardAvoidingView
    style={styles.modalOverlay}
    behavior={Platform.OS === "ios" ? "padding" : "height"}
  >

    <View style={styles.cityModal}>

      <View style={styles.modalHeader}>

        <Text style={styles.modalTitle}>
          {
            cityPickerType === "from"
              ? "Select From City"
              : "Select To City"
          }
        </Text>

        <TouchableOpacity
          onPress={() =>
            setCityModalVisible(false)
          }
        >

          <MaterialCommunityIcons
            name="close"
            size={25}
            color={palette.ink}
          />

        </TouchableOpacity>

      </View>


      <View style={styles.citySearchBox}>

        <MaterialCommunityIcons
          name="magnify"
          size={21}
          color={palette.secondary}
        />

        <TextInput
          ref={citySearchInputRef}
          value={citySearchText}
          onChangeText={
            handleCitySearch
          }
          placeholder={translateUi('busBooking:searchCity')}
          placeholderTextColor={palette.muted}
          style={styles.citySearchInput}
          autoFocus
        />



      </View>
      <View style={styles.citySearchProgress}>
        {cityLoading ? <ActivityIndicator size="small" color={palette.action} /> : null}
      </View>

      {
        citySearchText.length < 2 ? (

          <Text style={styles.cityHelpText}>
            {translateUi('busBooking:searchCityHint')}
          </Text>

        ) : null
      }


      <FlatList
        data={cityResults}
        keyExtractor={(item) =>
          String(item.id)
        }
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"

        renderItem={({ item }) => (

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.cityResultRow}
            onPress={() =>
              handleSelectCity(item)
            }
          >

            <MaterialCommunityIcons
              name="map-marker-outline"
              size={21}
              color={palette.action}
            />

            <View style={styles.cityResultText}>

              <Text style={styles.cityResultName}>
                {item.city_name}
              </Text>

              {
                item.state_name ? (

                  <Text
                    style={
                      styles.cityResultState
                    }
                  >
                    {item.state_name}
                  </Text>

                ) : null
              }

            </View>

          </TouchableOpacity>

        )}

        ListEmptyComponent={
          citySearchText.length >= 2 &&
          !cityLoading
            ? (
              <Text
                style={
                  styles.cityEmptyText
                }
              >
                {translateUi('busBooking:noCities')}
              </Text>
            )
            : null
        }
      />

    </View>

  </KeyboardAvoidingView>

</Modal>
<Modal
  visible={dateModalVisible}
  transparent
  animationType="slide"
  onRequestClose={() =>
    setDateModalVisible(false)
  }
>

  <View style={styles.modalOverlay}>

    <View style={styles.dateModal}>

      <View style={styles.modalHeader}>

        <Text style={styles.modalTitle}>
          {translateUi('common:selectDate')}
        </Text>

        <TouchableOpacity
          onPress={() =>
            setDateModalVisible(false)
          }
        >

          <MaterialCommunityIcons
            name="close"
            size={25}
            color={palette.ink}
          />

        </TouchableOpacity>

      </View>


      <View style={styles.calendarHeaderRow}>
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.calendarTodayButton}
          onPress={() => {
            if (todayChip) {
              setSelectedDateId(todayChip.id);
            }
          }}
        >
          <Text style={styles.calendarTodayButtonText}>{translateUi('common:today')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.calendarWeekRow}>
        {weekdays.map((weekday) => (
          <View key={weekday} style={styles.calendarWeekCell}>
            <Text style={styles.calendarWeekText}>{weekday}</Text>
          </View>
        ))}
      </View>

      <ScrollView
        style={styles.calendarScroll}
        showsVerticalScrollIndicator={false}
      >
        {calendarMonths.map((month) => (
          <View key={month.key} style={styles.calendarMonthSection}>
            <Text style={styles.calendarMonthTitle}>{month.title}</Text>

            <View style={styles.calendarGrid}>
              {month.chips.map((item) => {
                const selected = selectedDateId === item.id;

                return (
                  <TouchableOpacity
                    key={item.id}
                    disabled={
                      item.isPlaceholder ||
                      item.isDisabled
                    }
                    style={[
                      styles.calendarDateChip,
                      item.isPlaceholder &&
                        styles.calendarDateChipPlaceholder,
                      selected &&
                        styles.calendarDateChipSelected,
                    ]}
                    onPress={() => {
                      setSelectedDateId(item.id);
                      setDateModalVisible(false);
                    }}
                  >
                    {item.isPlaceholder ? null : (
                      <Text
                        style={[
                          styles.calendarDateChipDate,
                          item.isDisabled &&
                            styles.calendarDateChipDateDisabled,
                          item.isWeekend &&
                            styles.calendarDateChipDateWeekend,
                          selected &&
                            styles.calendarDateChipDateSelected,
                        ]}
                      >
                        {item.date}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>

    </View>

  </View>

</Modal>
<BusBookingStatusPopup
  visible={popup.visible}
  title={popup.title}
  message={popup.message}
  variant={popup.variant}
  buttonText={popup.buttonText}
  onClose={hidePopup}
/>
    </>
  );
}
const useStyles = createBusStyles(palette => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.canvas,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  searchCard: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 0,
    borderWidth: 1.2,
    borderColor: palette.line,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
    marginTop: 14,
  },
  inputStack: {
    position: "relative",
  },
  routeSection: {
    position: "relative",
    overflow: "visible",
  },
  routeRow: {
    minHeight: 66,
    paddingHorizontal: 18,
    paddingRight: 74,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 1,
  },
  routePlaceholder: {
    marginLeft: 14,
    color: palette.secondary,
    fontSize: 16,
    fontWeight: "500",
  },
  routeDivider: {
    height: 1,
    backgroundColor: palette.line,
    marginLeft: 56,
    marginRight: 56,
  },
  swapButtonWrap: {
    position: "absolute",
    right: 16,
    top: 45,
    zIndex: 3,
  },
  swapButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: palette.actionFill,
    borderWidth: 3,
    borderColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  dateJourneyRow: {
    minHeight: 80,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  womenBookingRow: {
    minHeight: 56,
    backgroundColor: palette.surface,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: palette.line,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  customSwitchTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: "center",
  },
  customSwitchTrackActive: {
    backgroundColor: palette.actionFill,
  },
  customSwitchTrackInactive: {
    backgroundColor: palette.line,
  },
  customSwitchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.surface,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1.5,
  },
  customSwitchThumbActive: {
    alignSelf: "flex-end",
  },
  customSwitchThumbInactive: {
    alignSelf: "flex-start",
  },
  womenBookingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  womenBookingText: {
    marginLeft: 12,
    flex: 1,
  },
  womenBookingTitle: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  womenBookingSub: {
    marginTop: 2,
    color: palette.secondary,
    fontSize: 12,
    fontWeight: "500",
  },
  dateJourneyInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateJourneyTextWrap: {
    marginLeft: 12,
  },
  dateJourneyLabel: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "500",
  },
  dateJourneyValue: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 3,
  },
  dateJourneyHint: {
    marginTop: 4,
    color: palette.muted,
    fontSize: 12,
    fontWeight: "500",
  },
  dateJourneyAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateBadge: {
    minWidth: 96,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.soft,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  dateBadgeText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  datePillsWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dateActionPill: {
    minWidth: 82,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.soft,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  dateActionPillText: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "600",
  },
  dateActionPillActive: {
    backgroundColor: palette.actionFill,
  },
  dateActionPillTextActive: {
    color: palette.onAction,
  },
  searchButton: {
    marginTop: 18,
    marginHorizontal: 0,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
  },
  searchButtonContent: {
    backgroundColor: palette.actionFill,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderRadius: 28,
  },
  searchButtonText: {
    color: palette.onAction,
    fontSize: 17,
    fontWeight: "700",
  },
  sectionHeader: {
    marginTop: 20,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  sectionAction: {
    color: palette.action,
    fontSize: 14,
    fontWeight: "700",
  },
  dateRow: {
    gap: 12,
    paddingRight: 6,
  },
  dateChip: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: palette.line,
    alignItems: "center",
    justifyContent: "center",
  },
  dateChipActive: {
    backgroundColor: palette.actionFill,
  },
  dateChipDay: {
    fontSize: 12,
    color: palette.secondary,
    fontWeight: "700",
  },
  dateChipDayActive: {
    color: palette.onAction,
  },
  dateChipDate: {
    marginTop: 4,
    fontSize: 20,
    color: palette.ink,
    fontWeight: "700",
    lineHeight: 26,
  },
  dateChipDateActive: {
    color: palette.onAction,
  },
  journeyCard: {
    backgroundColor: palette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 14,
  },
  journeyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  tonightBadge: {
    backgroundColor: palette.soft,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tonightBadgeText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  departureWrap: {
    alignItems: "flex-end",
  },
  departureTime: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  departureLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  journeyRoute: {
    marginTop: 8,
    color: palette.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  journeyDivider: {
    height: 1,
    backgroundColor: palette.line,
    marginVertical: 14,
  },
  journeyBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ticketWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  ticketText: {
    marginLeft: 6,
    color: palette.secondary,
    fontSize: 12,
    fontWeight: "500",
  },
  viewDetailsText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  historyList: {
    gap: 12,
  },
  historyCard: {
    backgroundColor: palette.soft,
    borderRadius: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  historyIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: palette.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  historyTextWrap: {
    flex: 1,
    marginLeft: 12,
  },
  historyRoute: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  historyMeta: {
    marginTop: 2,
    color: palette.muted,
    fontSize: 12,
    fontWeight: "500",
  },
  historyEmptyCard: {
    backgroundColor: palette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  historyEmptyText: {
    flex: 1,
    marginLeft: 10,
    color: palette.secondary,
    fontSize: 12,
    lineHeight: 18,
  },
  viewAllText: {
    color: palette.action,
    fontSize: 14,
    fontWeight: "700",
  },
  routesRow: {
    gap: 12,
    paddingRight: 2,
    paddingBottom: 16,
  },
  routeCard: {
    width: 150,
    backgroundColor: palette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 14,
  },
  popularRouteCity: {
    marginTop: 6,
    color: palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  popularRouteTo: {
    marginTop: 4,
    color: palette.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  popularRouteFare: {
    marginTop: 10,
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  routeTextWrap: {
  marginLeft: 14,
  flex: 1,
},

routeLabel: {
  fontSize: 12,
  color: palette.secondary,
  fontWeight: "500",
},

routeValue: {
  marginTop: 3,
  fontSize: 18,
  color: palette.ink,
  fontWeight: "700",
},

routeValuePlaceholder: {
  color: palette.secondary,
  fontWeight: "500",
},

routeState: {
  marginTop: 3,
  fontSize: 12,
  color: palette.secondary,
},


/*
|--------------------------------------------------------------------------
| Journey Time
|--------------------------------------------------------------------------
*/

timeJourneyRow: {
  minHeight: 64,
  borderTopWidth: 1.5,
  borderTopColor: palette.line,
  paddingHorizontal: 16,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
},

timeJourneyInfo: {
  flexDirection: "row",
  alignItems: "center",
},

timeJourneyTextWrap: {
  marginLeft: 12,
},

timeJourneyLabel: {
  color: palette.secondary,
  fontSize: 12,
  fontWeight: "500",
},

timeJourneyValue: {
  marginTop: 2,
  color: palette.ink,
  fontSize: 16,
  fontWeight: "700",
},


/*
|--------------------------------------------------------------------------
| Modal
|--------------------------------------------------------------------------
*/

modalOverlay: {
  flex: 1,
  backgroundColor: "rgba(0,0,0,0.35)",
  justifyContent: "flex-end",
},

  cityModal: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    height: "72%",
  },

  dateModal: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 14,
    paddingBottom: 8,
    maxHeight: "86%",
  },

modalHeader: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingHorizontal: 20,
  paddingBottom: 18,
  paddingTop: 8,
  borderBottomWidth: 1,
  borderBottomColor: palette.line,
  marginBottom: 0,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: palette.ink,
  },
  calendarHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
  },
  calendarMonthTitle: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 18,
  },
  calendarMonthSubtitle: {
    marginTop: 4,
    color: palette.secondary,
    fontSize: 12,
    fontWeight: "500",
  },
  calendarTodayButton: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 14,
    backgroundColor: palette.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarTodayButtonText: {
    color: palette.action,
    fontSize: 12,
    fontWeight: "700",
  },
  calendarWeekRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  calendarWeekCell: {
    width: "14.285%",
    alignItems: "center",
  },
  calendarWeekText: {
    color: palette.secondary,
    fontSize: 12,
    fontWeight: "500",
  },
  calendarScroll: {
    flexGrow: 0,
  },
  calendarMonthSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingBottom: 0,
  },
  calendarDateChip: {
    width: "14.285%",
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 0,
  },
  calendarDateChipPlaceholder: {
    backgroundColor: "transparent",
  },
  calendarDateChipSelected: {
    backgroundColor: palette.actionFill,
  },
  calendarDateChipDate: {
    fontSize: 16,
    color: palette.ink,
    fontWeight: "500",
    lineHeight: 20,
  },
  calendarDateChipDateDisabled: {
    color: palette.line,
  },
  calendarDateChipDateWeekend: {
    color: palette.action,
  },
  calendarDateChipDateSelected: {
    color: palette.onAction,
  },

citySearchProgress: {
  height: 28,
  justifyContent: "center",
},
citySearchBox: {
  height: 48,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: palette.line,
  paddingHorizontal: 14,
  flexDirection: "row",
  alignItems: "center",
},

citySearchInput: {
  flex: 1,
  marginLeft: 8,
  fontSize: 15,
  color: palette.ink,
},

cityHelpText: {
  textAlign: "center",
  marginTop: 30,
  color: palette.muted,
},

cityResultRow: {
  minHeight: 60,
  flexDirection: "row",
  alignItems: "center",
  borderBottomWidth: 1,
  borderBottomColor: palette.line,
},

cityResultText: {
  marginLeft: 12,
},

cityResultName: {
  fontSize: 15,
  fontWeight: "700",
  color: palette.ink,
},

cityResultState: {
  fontSize: 12,
  color: palette.secondary,
  marginTop: 2,
},

cityEmptyText: {
  textAlign: "center",
  marginTop: 40,
  color: palette.secondary,
},

timeGrid: {
  paddingBottom: 30,
},

timeChip: {
  flex: 1,
  margin: 5,
  minHeight: 44,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: palette.line,
  alignItems: "center",
  justifyContent: "center",
},

timeChipSelected: {
  backgroundColor: palette.actionFill,
  borderColor: palette.action,
},

timeChipText: {
  color: palette.ink,
  fontSize: 13,
  fontWeight: "600",
},

timeChipTextSelected: {
  color: palette.onAction,
},
}));
