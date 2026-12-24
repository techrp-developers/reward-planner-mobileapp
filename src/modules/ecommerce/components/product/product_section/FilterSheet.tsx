import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useAppTheme } from "../../../../../theme/ThemeContext";

type Option = { id: string; label: string; min?: number; max?: number };
type Section = { key: "price" | "rating" | "sort"; title: string; options: Option[] };

const SECTIONS: Section[] = [
  {
    key: "price",
    title: "Price",
    options: [
      { id: "p0", label: "₹499 and below", max: 499 },
      { id: "p1", label: "₹500 - ₹1,000", min: 500, max: 1000 },
      { id: "p2", label: "₹1,001 - ₹1,500", min: 1001, max: 1500 },
      { id: "p3", label: "₹1,501 - ₹2,000", min: 1501, max: 2000 },
      { id: "p4", label: "₹2,001 - ₹3,000", min: 2001, max: 3000 },
      { id: "p5", label: "₹3,001 and above", min: 3001 },
    ],
  },
  {
    key: "rating",
    title: "Ratings",
    options: [
      { id: "r4", label: "4★ & above", min: 4 },
      { id: "r3", label: "3★ & above", min: 3 },
      { id: "r2", label: "2★ & above", min: 2 },
    ],
  },
  {
    key: "sort",
    title: "Sort By",
    options: [{ id: "s_new", label: "New Arrivals" }],
  },
];

type Selected = Record<string, boolean>;

export const buildFilterQuery = (selected: Selected): string => {
  const parts: string[] = [];

  const prices = SECTIONS[0].options.filter((o) => selected[o.id]);
  if (prices.length > 0) {
    const mins = prices.map((o) => o.min ?? 0);
    parts.push(`priceMin=${Math.min(...mins)}`);
    if (prices.every((o) => o.max !== undefined)) {
      parts.push(`priceMax=${Math.max(...prices.map((o) => o.max as number))}`);
    }
  }

  const ratings = SECTIONS[1].options.filter((o) => selected[o.id]);
  if (ratings.length > 0) parts.push(`ratingMin=${Math.min(...ratings.map((o) => o.min as number))}`);

  if (selected.s_new) parts.push("sortBy=created_at&sortOrder=DESC");

  return parts.join("&");
};

export default function FilterSheet({
  visible,
  onClose,
  onApply,
}: {
  visible: boolean;
  onClose: () => void;
  onApply: (query: string) => void;
}) {
  const [selected, setSelected] = useState<Selected>({});
  return (
    <FilterSidebar
      visible={visible}
      onClose={onClose}
      onClear={() => { setSelected({}); onApply(""); }}
      onApply={() => onApply(buildFilterQuery(selected))}
      sections={SECTIONS.map(section => ({
        ...section,
        options: section.options.map(option => ({
          ...option,
          checked: !!selected[option.id],
          onPress: () => setSelected(prev => ({ ...prev, [option.id]: !prev[option.id] })),
        })),
      }))}
    />
  );
}

type SidebarSection = {
  key: string;
  title: string;
  hint?: string;
  options: { id: string; label: string; checked: boolean; onPress: () => void }[];
};

export function FilterSidebar({ visible, sections, initialKey, onClose, onClear, onApply }: {
  visible: boolean;
  sections: SidebarSection[];
  initialKey?: string;
  onClose: () => void;
  onClear: () => void;
  onApply: () => void;
}) {
  const { isDark, theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [activeKey, setActiveKey] = useState(initialKey ?? sections[0].key);
  const section = sections.find(entry => entry.key === activeKey) ?? sections[0];
  const buttonColor = isDark ? "#FFFFFF" : "#111111";
  const buttonText = isDark ? "#111111" : "#FFFFFF";
  const asideBg = isDark ? "#1C1C1F" : "#F7F7F7";

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Filters</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close filters" onPress={onClose} hitSlop={10}>
            <MaterialCommunityIcons name="close-circle-outline" size={30} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <ScrollView style={[styles.left, { borderRightColor: theme.border }]}>
            {sections.map((s) => {
              const active = s.key === activeKey;
              const count = s.options.filter(option => option.checked).length;
              return (
                <TouchableOpacity
                  key={s.key} accessibilityRole="tab" accessibilityState={{ selected: active }}
                  activeOpacity={0.8}
                  onPress={() => setActiveKey(s.key)}
                  style={[styles.tab, !active && { backgroundColor: asideBg }]}
                >
                  {active && <View style={[styles.tabBar, { backgroundColor: theme.text }]} />}
                  <Text style={[styles.tabText, { color: theme.text }]}>
                    {s.title}{count > 0 ? ` (${count})` : ""}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView key={section.key} style={[styles.right, { backgroundColor: asideBg }]} contentContainerStyle={styles.rightContent}>
            {!!section.hint && <Text style={[styles.hint, { color: theme.secondaryText }]}>{section.hint}</Text>}
            {section.options.map((o) => {
              const checked = o.checked;
              return (
                <TouchableOpacity key={o.id} activeOpacity={0.8} style={styles.optionRow} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={o.onPress}>
                  <View
                    style={[
                      styles.checkbox,
                      { borderColor: checked ? theme.text : theme.secondaryText },
                      checked && { backgroundColor: theme.text },
                    ]}
                  >
                    {checked && <MaterialCommunityIcons name="check" size={16} color={theme.background} />}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      { color: checked ? theme.text : theme.secondaryText },
                      checked && styles.checkedText,
                    ]}
                  >
                    {o.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: theme.background }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.footerBtn, styles.clearBtn, { borderColor: theme.secondaryText }]}
            onPress={() => {
              onClear();
              onClose();
            }}
          >
            <Text style={[styles.footerText, { color: theme.text }]}>CLEAR ALL</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.footerBtn, { backgroundColor: buttonColor }]}
            onPress={() => {
              onApply();
              onClose();
            }}
          >
            <Text style={[styles.footerText, { color: buttonText }]}>APPLY</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { fontSize: 16, fontWeight: "700" },
  body: { flex: 1, flexDirection: "row" },
  hint: { padding: 16, fontSize: 13, lineHeight: 19 },
  left: { flexGrow: 0, width: "40%", borderRightWidth: StyleSheet.hairlineWidth },
  tab: { minHeight: 64, justifyContent: "center", paddingHorizontal: 16, marginBottom: 6 },
  tabBar: { position: "absolute", left: 0, top: 6, bottom: 6, width: 5, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  tabText: { fontSize: 13, fontWeight: "600" },
  right: { flex: 1 },
  rightContent: { paddingVertical: 8 },
  optionRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 16 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.8,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: { flex: 1, fontSize: 13, fontWeight: "500" },
  checkedText: { fontWeight: "700" },
  footer: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  footerBtn: { flex: 1, height: 50, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  clearBtn: { borderWidth: 1.5 },
  footerText: { fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
});
