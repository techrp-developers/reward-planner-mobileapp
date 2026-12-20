import LinearGradient from 'react-native-linear-gradient';
import ChatSky from '../components/ChatSky';
import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../common/auth/context/AuthContext';
import { fetchConversations } from '../api/chatApi';
import ChatAvatar from '../components/ChatAvatar';
import { chatError, chatTime, conversationTitle, otherMember } from '../utils';
import type { ChatConversation, ChatStackParamList } from '../types';
import { chatSocket } from '../services/chatSocket';
import { useChatColors } from '../theme/useChatColors';
import { useAppTheme } from '../../../theme/ThemeContext';

type Navigation = NativeStackNavigationProp<ChatStackParamList>;

export default function ChatInboxScreen() {
  const { t: translateUi, i18n } = useTranslation(['common', 'chat']);
  const language = i18n.language;
  const navigation = useNavigation<Navigation>();
  const { user, accessToken } = useAuth();
  const colors = useChatColors();
  const { isDark } = useAppTheme();
  // Light mode: navy header area with a light rounded list sheet; dark mode keeps its own colours.
  const theme = useMemo(() => (isDark ? colors : { ...colors, background: '#1C303B', text: '#FFFFFF', secondaryText: '#AEB9CC' }), [isDark, colors]);
  const sheet = isDark ? { ...colors, card: '#1F1F1F' } : { ...colors, text: '#18202C', secondaryText: '#586577' };
  const [searching, setSearching] = useState(false);
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  // Bumped on presence changes so rows re-read chatSocket.isUserOnline().
  const [presenceVersion, setPresenceVersion] = useState(0);
  const appNavigation = navigation.getParent<any>();
  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    try { setItems(await fetchConversations()); setError(''); }
    catch (e) { setError(chatError(e, 'Unable to load conversations.')); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    // Fallback while the socket is unavailable: poll the list while it is on screen.
    const poll = setInterval(() => {
      if (!chatSocket.isConnected()) load(true);
    }, 10000);
    return () => clearInterval(poll);
  }, [load]));
  useEffect(() => {
    if (accessToken) chatSocket.connect(accessToken);
    return chatSocket.subscribe(event => {
      if (event.type === 'connected' || event.type === 'presence' || event.type === 'disconnected') {
        setPresenceVersion(version => version + 1);
        return;
      }
      if (event.type === 'conversation:theme') {
        setItems(current => current.map(item => Number(item.conversation_id) === Number(event.data?.conversation_id) ? { ...item, theme_key: event.data.theme_key } : item));
        return;
      }
      if (event.type === 'conversation:updated') {
        setItems(current => current.map(item => Number(item.conversation_id) === Number(event.data?.conversation_id) ? { ...item, image_url: event.data.image_url } : item));
        return;
      }
      if (event.type === 'message:new' || event.type === 'message:deleted' || event.type === 'conversation:available' || event.type === 'resync') load(true);
    });
  }, [accessToken, load]);

  const [filter, setFilter] = useState<'all' | ChatConversation['type']>('all');
  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter(conversation => {
      if (!isDark && filter !== 'all' && conversation.type !== filter) return false;
      if (!normalized) return true;
      const title = conversationTitle(conversation, user?.user_id, language);
      const memberNames = conversation.members.map(member => member.name).join(' ');
      return `${title} ${memberNames} ${conversation.description || ''}`.toLowerCase().includes(normalized);
    });
  }, [items, query, user?.user_id, language, filter, isDark]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      {!isDark && <ChatSky />}
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={translateUi('common:dashboard')}
          onPress={() => appNavigation?.navigate('Dashboard')}
          style={[styles.action, { backgroundColor: isDark ? theme.card : 'rgba(255,255,255,0.12)' }]}
        >
          <MaterialCommunityIcons name="home-outline" size={23} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {isDark ? translateUi('chat:chats') : translateUi('chat:messagesHeading', { count: items.length })}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={translateUi(searching ? 'common:clearSearch' : 'common:searchConversations')}
          accessibilityState={{ expanded: searching }}
          onPress={() => { setSearching(!searching); setQuery(''); }}
          style={styles.action}
        >
          <MaterialCommunityIcons name={searching ? 'close' : 'magnify'} size={25} color={theme.text} />
        </TouchableOpacity>
      </View>
      {!isDark && (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {(['all', 'direct', 'group'] as const).map(key => (
              <TouchableOpacity key={key} accessibilityRole="tab" accessibilityState={{ selected: filter === key }}
                style={[styles.filter, filter === key && styles.activeFilter]} onPress={() => setFilter(key)}>
                <Text style={[styles.filterText, filter === key && styles.activeText]}>
                  {key === 'all' ? translateUi('common:all') : key === 'group' ? translateUi('common:groups') : translateUi('chat:directChats')}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.filter} accessibilityRole="button" onPress={() => navigation.navigate('NewChat')}>
              <Text style={styles.filterText}>+ {translateUi('chat:composeChat')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
      {searching && (
      <View style={[styles.search, { backgroundColor: sheet.card, borderColor: sheet.border }]}>
        <MaterialCommunityIcons name="magnify" size={22} color={sheet.secondaryText} />
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder={translateUi('chat:searchPeople')}
          placeholderTextColor={sheet.secondaryText}
          style={[styles.searchInput, { color: sheet.text }]}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:clearSearch')} onPress={() => setQuery('')} style={styles.clearSearch}><MaterialCommunityIcons name="close-circle" size={20} color={theme.secondaryText} /></TouchableOpacity> : null}
      </View>
      )}
      {loading && !items.length ? <View style={styles.center}><ActivityIndicator color={theme.avatarText} size="large" /></View> : null}
      {!loading && error && !items.length ? <View style={styles.center}><MaterialCommunityIcons name="message-alert-outline" size={42} color={theme.secondaryText} /><Text style={[styles.emptyTitle, { color: theme.text }]}>{translateUi('chat:loadFailed')}</Text><Text style={[styles.emptyText, { color: theme.secondaryText }]}>{error}</Text><TouchableOpacity onPress={() => load()} style={[styles.retry, { backgroundColor: isDark ? theme.primary : '#7C5CE0' }]}><Text style={styles.retryText}>{translateUi('common:tryAgainSentence')}</Text></TouchableOpacity></View> : null}
      {!loading && !error && !items.length ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="message-text-outline" size={42} color={theme.secondaryText} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{translateUi('chat:startConversation')}</Text>
          <Text style={[styles.emptyText, { color: theme.secondaryText }]}>{translateUi('chat:chatPrivately')}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => navigation.navigate('NewChat')}
            style={[styles.retry, { backgroundColor: isDark ? theme.primary : '#7C5CE0' }]}>
            <Text style={styles.retryText}>{translateUi('chat:startChat')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {items.length > 0 && (
      <View style={[styles.scroll, !isDark && styles.lightList]}>
      {!isDark && <LinearGradient pointerEvents="none" colors={['#E1EBEE', '#E7EBF4', '#F8E9EF', '#F1EFF2']} style={StyleSheet.absoluteFill} />}
      <FlatList
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={isDark && !searching ? (
          <View style={styles.recent}>
            <Text style={[styles.recentTitle, { color: theme.secondaryText }]}>{translateUi('common:recent')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentStrip}>
              {items.slice(0, 10).map(item => {
                const name = conversationTitle(item, user?.user_id, language);
                const member = otherMember(item, user?.user_id);
                return (
                  <TouchableOpacity key={item.conversation_id} style={styles.shortcut}
                    accessibilityRole="button" accessibilityLabel={name}
                    onPress={() => navigation.navigate('ChatConversation', { conversation: item })}>
                    <ChatAvatar name={name} size={54}
                      uri={item.type === 'direct' ? member?.user_image : item.image_url}
                      online={item.type === 'direct' && chatSocket.isUserOnline(member?.user_id)} />
                    <Text numberOfLines={1} style={[styles.shortcutName, { color: theme.text }]}>
                      {item.type === 'direct' ? name.trim().split(/\s+/)[0] : name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
        data={filteredItems}
        scrollEnabled
        showsVerticalScrollIndicator={false}
        initialNumToRender={15}
        maxToRenderPerBatch={15}
        windowSize={9}
        removeClippedSubviews
        keyExtractor={item => String(item.conversation_id)}
        extraData={`${presenceVersion}:${language}`}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={theme.avatarText} />}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const title = conversationTitle(item, user?.user_id, language);
          const member = otherMember(item, user?.user_id);
          const preview = item.last_message_type === 'image' ? translateUi('chat:photoPreview') : item.last_message_type === 'file' ? translateUi('chat:filePreview') : item.last_message || translateUi('common:noMessages');
          return <TouchableOpacity accessibilityRole="button" style={[styles.row, { backgroundColor: isDark ? sheet.card : 'transparent' }, index === 0 && styles.firstRow]} onPress={() => navigation.navigate('ChatConversation', { conversation: item })}>
            <ChatAvatar name={title} uri={item.type === 'direct' ? member?.user_image : item.image_url} online={item.type === 'direct' && chatSocket.isUserOnline(member?.user_id)} />
            <View style={[styles.rowBody, !isDark && index < filteredItems.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: sheet.border, paddingBottom: 12, marginBottom: -12 }]}><View style={styles.rowTop}><Text numberOfLines={1} style={[styles.name, { color: sheet.text }]}>{title}</Text><Text style={[styles.time, { color: item.unread_count ? sheet.text : sheet.secondaryText }]}>{chatTime(item.last_message_at || item.updated_at)}</Text></View><View style={styles.rowBottom}><Text numberOfLines={1} style={[styles.preview, { color: sheet.secondaryText }, item.unread_count > 0 && { color: sheet.text, fontWeight: '700' }]}>{preview}</Text>{item.unread_count > 0 ? <View style={[styles.badge, { backgroundColor: isDark ? theme.primary : '#7C5CE0' }]}><Text style={styles.badgeText}>{item.unread_count > 99 ? '99+' : item.unread_count}</Text></View> : null}</View></View>
          </TouchableOpacity>;
        }}
        ListEmptyComponent={!loading && !error && items.length > 0 ? <View style={styles.searchEmpty}><MaterialCommunityIcons name="account-search-outline" size={38} color={sheet.secondaryText} /><Text style={[styles.searchEmptyTitle, { color: sheet.text }]}>{translateUi('chat:noChats')}</Text><Text style={[styles.searchEmptyText, { color: sheet.secondaryText }]}>{query.trim() ? translateUi('chat:searchAnother') : ''}</Text></View> : null}
        ListFooterComponent={filteredItems.length ? (
          <View style={{ backgroundColor: isDark ? sheet.card : 'transparent', height: insets.bottom + (isDark ? 96 : 24) }} />
        ) : null}
        ListFooterComponentStyle={isDark && filteredItems.length ? [styles.tail, { backgroundColor: sheet.card }] : undefined}
      />
      </View>
      )}
      {isDark && <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={translateUi('chat:startChat')}
        onPress={() => navigation.navigate('NewChat')}
        activeOpacity={0.85}
        style={[styles.fab, { bottom: insets.bottom + 20, backgroundColor: '#000000', borderWidth: 1.5, borderColor: '#FFFFFF' }]}
      >
        <MaterialCommunityIcons name="message-plus-outline" size={26} color="#FFFFFF" />
      </TouchableOpacity>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  filters: { paddingHorizontal: 14, paddingBottom: 16, gap: 4, flexGrow: 1, justifyContent: 'space-between' },
  filter: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 20 },
  filterText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  activeFilter: { backgroundColor: '#FFFFFF' },
  activeText: { color: '#42578C' },
  lightList: { borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  header: { paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 26, fontWeight: '700', marginLeft: 4, letterSpacing: 0.3 },
  scroll: { flex: 1 },
  fab: { position: 'absolute', right: 20, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  tail: { flexGrow: 1 },
  recent: { paddingTop: 8, paddingBottom: 20 },
  recentTitle: { marginHorizontal: 20, marginBottom: 14, fontSize: 11, letterSpacing: 2, fontWeight: '700', textTransform: 'uppercase' },
  recentStrip: { paddingHorizontal: 12, gap: 8 },
  shortcut: { width: 68, alignItems: 'center', gap: 7 },
  shortcutName: { fontSize: 12.5, fontWeight: '500', letterSpacing: 0.1 },
  firstRow: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 22 },
  search: { marginHorizontal: 18, marginBottom: 8, height: 48, borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, height: 46, paddingVertical: 0, fontSize: 15 },
  clearSearch: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  searchEmpty: { alignItems: 'center', paddingTop: 70 }, searchEmptyTitle: { marginTop: 12, fontSize: 17, fontWeight: '800' }, searchEmptyText: { marginTop: 5, fontSize: 13 },
  list: { flexGrow: 1 }, row: { flexDirection: 'row', gap: 13, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 18 }, rowBody: { flex: 1 }, rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 }, rowBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 }, name: { flex: 1, fontSize: 16, fontWeight: '600', letterSpacing: 0.1 }, time: { fontSize: 11.5, fontWeight: '500' }, preview: { flex: 1, fontSize: 13.5 }, badge: { minWidth: 21, height: 21, borderRadius: 11, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' }, badgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 38 }, emptyTitle: { marginTop: 14, fontSize: 19, fontWeight: '800' }, emptyText: { marginTop: 7, textAlign: 'center', lineHeight: 20 }, retry: { marginTop: 18, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 10 }, retryText: { color: '#FFF', fontWeight: '700' },
});
