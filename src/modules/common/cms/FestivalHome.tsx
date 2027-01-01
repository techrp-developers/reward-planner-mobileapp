import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { festivalHome, ink, type FestivalModule } from './festival';

export default function FestivalHome({ module }: { module: FestivalModule }) {
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const { data = [] } = useQuery({
    queryKey: ['festival-home', module],
    queryFn: () => festivalHome(module),
    enabled: focused,
    refetchInterval: focused ? 30000 : false,
    retry: 1,
  });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!focused || !data.length) return;
    const next = Math.min(...data.map(row => row.ends).filter(end => end > now));
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(2147483647, Math.max(0, next - Date.now() + 10)),
    );
    return () => clearTimeout(timer);
  }, [focused, data, now]);
  const active = data.filter(row => row.ends > Math.max(now, Date.now()));
  if (!active.length) return null;
  const size = width - (active.length > 1 ? 52 : 28);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={size + 12}
      decelerationRate="fast"
      contentContainerStyle={styles.row}
    >
      {active.map(row => {
        const color = ink(row.background);
        return (
          <View key={row.id} style={[styles.tile, { width: size, backgroundColor: row.background }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Explore ' + row.title}
              onPress={() => navigation.navigate('FestivalCollection', { module, id: row.id })}
            >
              {row.image ? <Image source={{ uri: row.image }} style={styles.image} /> : null}
              <View style={styles.copy}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color }]}>✦ {row.pageType === 'promotion' ? 'SPECIAL OFFERS' : 'FESTIVAL COLLECTION'}</Text>
                  <Text numberOfLines={2} style={[styles.title, { color }]}>
                    {row.title}
                  </Text>
                  {!!row.subtitle && (
                    <Text numberOfLines={2} style={{ color }}>
                      {row.subtitle}
                    </Text>
                  )}
                </View>
                <Text style={[styles.arrow, { backgroundColor: row.accent, color: ink(row.accent) }]}>→</Text>
              </View>
            </Pressable>
            {!!row.sections.length && (
              <View style={styles.tags}>
                {row.sections.map((s, i) => (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    style={[styles.tag, { borderColor: color + '55' }]}
                    onPress={() => {
                      if (s.layout === 'category')
                        navigation.navigate(
                          module === 'product' ? 'Category' : 'Government_Document_Screen',
                          { categoryId: s.ids[0], title: s.title },
                        );
                      else if (module === 'product')
                        navigation.navigate('ProductOffer', { productIds: s.ids, title: s.title });
                      else navigation.navigate('ServiceHomeSection', { serviceIds: s.ids, title: s.title });
                    }}
                  >
                    {!!s.image && (
                      <Image
                        source={{ uri: s.image }}
                        style={{
                          width: '100%',
                          aspectRatio: s.layout === 'category' ? 1.5 : 2.5,
                          borderRadius: 8,
                        }}
                        resizeMode="contain"
                      />
                    )}
                    <Text
                      numberOfLines={2}
                      style={{ color, textAlign: 'center', fontWeight: '600', fontSize: 12 }}
                    >
                      {s.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  row: { paddingHorizontal: 14, paddingVertical: 10, gap: 12 },
  tile: { borderRadius: 22, overflow: 'hidden', justifyContent: 'center' },
  image: { width: '100%', aspectRatio: 2.5 },
  copy: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 10 },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  title: { fontWeight: '800', fontSize: 23, marginVertical: 4 },
  arrow: {
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
    width: 40,
    lineHeight: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  tags: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingBottom: 14 },
  tag: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    padding: 7,
  },
});
