import ChatSky from '../components/ChatSky';
import appI18n from '../../../i18n';
import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { launchImageLibrary } from 'react-native-image-picker';
import { pick, types as documentTypes } from '@react-native-documents/picker';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../common/auth/context/AuthContext';
import { useAppTheme } from '../../../theme/ThemeContext';
import {
  createChatPoll,
  deleteChatMessage,
  fetchConversations,
  fetchMessages,
  markConversationRead,
  sendFileMessage,
  sendImageMessage,
  sendTextMessage,
  uploadChatDocument,
  uploadChatImage,
  updateConversationTheme,
  voteChatPoll,
} from '../api/chatApi';
import ChatAvatar from '../components/ChatAvatar';
import {
  chatError,
  chatImageUrl,
  chatTime,
  conversationTitle,
  lastSeenLabel,
  otherMember,
} from '../utils';
import { chatSocket } from '../services/chatSocket';
import { useChatPresence } from '../hooks/useChatPresence';
import type { ChatMessage, ChatStackParamList, ChatThemeKey } from '../types';
import PollBubble from '../components/PollBubble';
import CreatePollModal from '../components/CreatePollModal';
import ChatAttachmentSheet from '../components/ChatAttachmentSheet';
import ChatSettingsSheet from '../components/ChatSettingsSheet';
import ChatEmojiPanel from '../components/ChatEmojiPanel';
import { useChatColors } from '../theme/useChatColors';
import { getChatTheme } from '../theme/chatThemes';

type Route = NativeStackScreenProps<
  ChatStackParamList,
  'ChatConversation'
>['route'];
type Navigation = NativeStackNavigationProp<ChatStackParamList>;
const isEmojiModifier = (char?: string) => {
  const code = char?.codePointAt(0) ?? 0;
  return code === 0x200d || code === 0xfe0f || (code >= 0x1f3fb && code <= 0x1f3ff);
};
const clientId = (id?: number) =>
  `${id || 'user'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function ChatConversationScreen() {
  const { t: translateUi } = useTranslation(['common', 'chat']);
  const navigation = useNavigation<Navigation>();
  const { params } = useRoute<Route>();
  const conversation = params.conversation;
  const { user, accessToken } = useAuth();
  const { isDark } = useAppTheme();
  const theme = useChatColors();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [pollModal, setPollModal] = useState(false);
  const [attachmentMenu, setAttachmentMenu] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [groupImage, setGroupImage] = useState(conversation.image_url || null);
  const [keyboardUp, setKeyboardUp] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardUp(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const inputRef = useRef<TextInput>(null);
  const selection = useRef({ start: 0, end: 0 });
  const [themeSaving, setThemeSaving] = useState(false);
  const [chatThemeKey, setChatThemeKey] = useState<ChatThemeKey>(conversation.theme_key || 'default');
  const newestFirst = useMemo(() => [...messages].reverse(), [messages]);
  const title = conversationTitle(conversation, user?.user_id);
  const peer = otherMember(conversation, user?.user_id);
  const { online, lastSeenAt } = useChatPresence(conversation.type === 'direct' ? peer?.user_id : undefined);

  const markLatestRead = useCallback(
    (list: ChatMessage[]) => {
      const latest = [...list]
        .reverse()
        .find(item => Number(item.sender_id) !== Number(user?.user_id));
      if (latest)
        markConversationRead(
          conversation.conversation_id,
          latest.message_id,
        ).catch(() => {});
    },
    [conversation.conversation_id, user?.user_id],
  );

  useEffect(() => {
    let active = true;
    fetchMessages(conversation.conversation_id)
      .then(data => {
        if (active) {
          setMessages(data);
          markLatestRead(data);
        }
      })
      .catch(error =>
        Alert.alert(
          appI18n.t('chat:messagesUnavailable'),
          chatError(error, 'Unable to load messages.'),
        ),
      )
      .finally(() => active && setLoading(false));
    const refreshConversation = () =>
      fetchConversations()
        .then(items => {
          if (!active) return;
          const current = items.find(item => Number(item.conversation_id) === Number(conversation.conversation_id));
          if (current) {
            setChatThemeKey(current.theme_key || 'default');
            setGroupImage(current.image_url || null);
          }
        })
        .catch(() => {});
    refreshConversation();
    // Refresh shared settings as well as messages after missed socket events.
    const resync = () => {
      refreshConversation();
      fetchMessages(conversation.conversation_id)
        .then(latest => {
          if (!active) return;
          setMessages(current => {
            const byId = new Map(current.map(item => [item.message_id, item]));
            latest.forEach(item => byId.set(item.message_id, item));
            const next = [...byId.values()].sort((a, b) => a.message_id - b.message_id);
            markLatestRead(next);
            return next;
          });
        })
        .catch(() => {});
    };
    if (accessToken) chatSocket.connect(accessToken);
    const unsubscribe = chatSocket.subscribe(event => {
      if (event.type === 'resync') {
        resync();
        return;
      }
      if (
        Number(event.data?.conversation_id) !==
        Number(conversation.conversation_id)
      )
        return;
      if (event.type === 'message:new')
        setMessages(current => {
          if (current.some(item => item.message_id === event.data.message_id))
            return current;
          const next = [...current, event.data];
          markLatestRead(next);
          return next;
        });
      if (event.type === 'message:deleted')
        setMessages(current =>
          current.map(item =>
            item.message_id === Number(event.data?.message_id)
              ? { ...item, deleted_at: event.data.deleted_at, body: null, attachment_url: null, attachment_name: null, attachment_mime_type: null, poll: null }
              : item,
          ),
        );
      if (event.type === 'message:read' && Number(event.data?.user_id) !== Number(user?.user_id))
        setMessages(current =>
          current.map(item =>
            Number(item.sender_id) === Number(user?.user_id) &&
            item.message_id <= Number(event.data?.message_id)
              ? { ...item, is_read: true }
              : item,
          ),
        );
      if (event.type === 'conversation:updated' && 'image_url' in (event.data || {}))
        setGroupImage(event.data.image_url || null);
      if (event.type === 'conversation:theme')
        setChatThemeKey(event.data.theme_key || 'default');
      if (event.type === 'poll:updated')
        setMessages(current =>
          current.map(item =>
            item.message_id === Number(event.data?.message_id)
              ? {
                  ...item,
                  poll: {
                    ...event.data.poll,
                    options: event.data.poll.options.map((option: any) => ({
                      ...option,
                      selected_by_me:
                        Number(event.data?.voter_id) ===
                          Number(user?.user_id)
                          ? event.data.option_ids.map(Number).includes(Number(option.option_id))
                          : Boolean(item.poll?.options.find(previous => Number(previous.option_id) === Number(option.option_id))?.selected_by_me),
                    })),
                  },
                }
              : item,
          ),
        );
      if (
        (event.type === 'typing:start' || event.type === 'typing:stop') &&
        Number(event.data?.user_id) !== Number(user?.user_id)
      )
        setTyping(event.type === 'typing:start');
    });
    // Fallback while the socket is unavailable: poll for new messages.
    const poll = setInterval(() => {
      if (!chatSocket.isConnected()) resync();
    }, 4000);
    return () => {
      active = false;
      clearInterval(poll);
      unsubscribe();
      if (typingTimer.current) clearTimeout(typingTimer.current);
      chatSocket.send('typing:stop', conversation.conversation_id);
    };
  }, [
    accessToken,
    conversation.conversation_id,
    markLatestRead,
    peer?.user_id,
    user?.user_id,
  ]);

  const onChangeText = (value: string) => {
    setText(value);
    chatSocket.send('typing:start', conversation.conversation_id);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(
      () => chatSocket.send('typing:stop', conversation.conversation_id),
      1200,
    );
  };
  useEffect(() => {
    if (!emojiOpen) return;
    // Like the keyboard, Android back closes the emoji panel before leaving the chat.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setEmojiOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [emojiOpen]);
  const toggleEmojiPanel = () => {
    if (emojiOpen) {
      setEmojiOpen(false);
      inputRef.current?.focus();
    } else {
      Keyboard.dismiss();
      setEmojiOpen(true);
    }
  };
  const replaceSelection = (insert: string, deleteBefore = false) => {
    let { start, end } = selection.current;
    start = Math.min(start, text.length);
    end = Math.min(Math.max(end, start), text.length);
    if (deleteBefore && start === end) {
      const chars = Array.from(text.slice(0, start));
      let removed: string | undefined;
      // Remove a whole emoji: skin tones, variation selectors and ZWJ sequences.
      do {
        removed = chars.pop();
      } while (chars.length && (isEmojiModifier(removed) || chars[chars.length - 1] === '‍'));
      start = chars.join('').length;
    }
    if ((text.length - (end - start) + insert.length) > 5000) return;
    const next = text.slice(0, start) + insert + text.slice(end);
    selection.current = { start: start + insert.length, end: start + insert.length };
    onChangeText(next);
  };
  const insertEmoji = (emoji: string) => replaceSelection(emoji);
  const deleteBeforeCursor = () => replaceSelection('', true);
  const scrollToLatest = (animated = true) =>
    listRef.current?.scrollToOffset({ offset: 0, animated });
  const addMessage = (message: ChatMessage) => {
    setMessages(current =>
      current.some(item => item.message_id === message.message_id)
        ? current
        : [...current, message],
    );
    scrollToLatest();
  };
  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setText('');
    setSending(true);
    chatSocket.send('typing:stop', conversation.conversation_id);
    try {
      addMessage(
        await sendTextMessage(
          conversation.conversation_id,
          body,
          clientId(user?.user_id),
        ),
      );
    } catch (error) {
      setText(body);
      Alert.alert(translateUi('chat:messageNotSent'), chatError(error, 'Please try again.'));
    } finally {
      setSending(false);
    }
  };
  const pickAndSendImage = async () => {
    if (sending) return;
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.9,
    });
    const asset = result.assets?.[0];
    if (result.didCancel || !asset?.uri) return;
    setSending(true);
    try {
      const upload = await uploadChatImage({
        uri: asset.uri,
        type: asset.type,
        fileName: asset.fileName,
      });
      addMessage(
        await sendImageMessage(
          conversation.conversation_id,
          upload,
          clientId(user?.user_id),
        ),
      );
    } catch (error) {
      Alert.alert(translateUi('chat:imageNotSent'), chatError(error, 'Please try again.'));
    } finally {
      setSending(false);
    }
  };
  const pickAndSendDocument = async () => {
    if (sending) return;
    try {
      const [file] = await pick({
        type: [
          documentTypes.pdf,
          documentTypes.doc,
          documentTypes.docx,
          documentTypes.xls,
          documentTypes.xlsx,
          documentTypes.ppt,
          documentTypes.pptx,
          documentTypes.plainText,
          documentTypes.csv,
        ],
      });
      if (!file) return;
      setSending(true);
      const upload = await uploadChatDocument({
        uri: file.uri,
        type: file.type,
        name: file.name,
      });
      addMessage(
        await sendFileMessage(
          conversation.conversation_id,
          upload,
          clientId(user?.user_id),
        ),
      );
    } catch (error: any) {
      if (error?.code !== 'OPERATION_CANCELED')
        Alert.alert(translateUi('chat:documentNotSent'), chatError(error, 'Please try again.'));
    } finally {
      setSending(false);
    }
  };
  const showAttachmentMenu = () => setAttachmentMenu(true);
  const createPoll = async (question: string, options: string[]) => {
    addMessage(
      await createChatPoll(
        conversation.conversation_id,
        question,
        options,
        clientId(user?.user_id),
      ),
    );
  };
  const markDeleted = (messageId: number, deletedAt: string) =>
    setMessages(current =>
      current.map(item =>
        item.message_id === messageId
          ? { ...item, deleted_at: deletedAt, body: null, attachment_url: null, attachment_name: null, attachment_mime_type: null, poll: null }
          : item,
      ),
    );
  const confirmDelete = (message: ChatMessage) =>
    Alert.alert(translateUi('chat:deleteTitle'), translateUi('chat:deleteBody'), [
      { text: translateUi('common:cancel'), style: 'cancel' },
      {
        text: translateUi('common:delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            const deleted = await deleteChatMessage(conversation.conversation_id, message.message_id);
            markDeleted(message.message_id, deleted.deleted_at);
          } catch (error) {
            Alert.alert(translateUi('chat:deleteFailed'), chatError(error, 'Please try again.'));
          }
        },
      },
    ]);
  const votePoll = async (
    messageId: number,
    pollId: number,
    optionId: number,
  ) => {
    const poll = await voteChatPoll(pollId, [optionId]);
    setMessages(current =>
      current.map(item =>
        item.message_id === messageId ? { ...item, poll } : item,
      ),
    );
  };
  const peerOnline = conversation.type === 'direct' && online;
  const directStatus = peerOnline ? translateUi('chat:online') : lastSeenLabel(lastSeenAt);

  const selectedTheme = getChatTheme(chatThemeKey);
  const outgoing = isDark && selectedTheme.darkAccent ? selectedTheme.darkAccent : selectedTheme.accent;
  const canvas = isDark ? selectedTheme.darkBackground : selectedTheme.lightBackground;
  const incoming = isDark ? selectedTheme.darkOtherBubble : selectedTheme.lightOtherBubble;
  // Classic theme in light mode: navy canvas with light bubbles (lavender = mine).
  const classicLight = !isDark && selectedTheme.key === 'default';
  const onCanvas = isDark || classicLight ? '#FFFFFF' : theme.text;
  const onCanvasMuted = classicLight ? '#AEB9CC' : theme.secondaryText;
  const mineText = classicLight ? '#2A2150' : '#FFF';
  const mineMeta = classicLight ? 'rgba(42,33,80,.6)' : 'rgba(255,255,255,.72)';
  const changeTheme = async (nextTheme: ChatThemeKey) => {
    if (nextTheme === chatThemeKey || themeSaving) return;
    const previous = chatThemeKey;
    setChatThemeKey(nextTheme);
    setThemeSaving(true);
    try {
      await updateConversationTheme(conversation.conversation_id, nextTheme);
    } catch (error) {
      setChatThemeKey(previous);
      Alert.alert(translateUi('chat:themeFailed'), chatError(error, 'Please try again.'));
    } finally {
      setThemeSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {classicLight && <ChatSky />}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 7,
            borderBottomColor: theme.border,
            backgroundColor: classicLight ? 'transparent' : canvas,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.back}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={25}
            color={onCanvas}
          />
        </TouchableOpacity>
        <TouchableOpacity
          disabled={conversation.type === 'direct' && !peer}
          onPress={() =>
            conversation.type === 'group'
              ? navigation.navigate('GroupInfo', { conversation: { ...conversation, image_url: groupImage } })
              : peer && navigation.navigate('MemberProfile', { member: peer })
          }
          activeOpacity={0.72}
          style={styles.headerDetails}
        >
          <ChatAvatar
            name={title}
            uri={conversation.type === 'direct' ? peer?.user_image : groupImage}
            size={42}
            online={peerOnline}
          />
          <View style={styles.headerText}>
            <Text
              style={[styles.title, { color: onCanvas }]}
              numberOfLines={1}
            >
              {title}
            </Text>
            <View style={styles.statusRow}>
              {peerOnline && !typing ? (
                <View style={styles.onlineDot} />
              ) : null}
              <Text
                style={[
                  styles.status,
                  { color: typing || peerOnline ? '#22C55E' : onCanvasMuted },
                ]}
                numberOfLines={1}
              >
                {typing
                  ? 'typing…'
                  : conversation.type === 'group'
                  ? `${conversation.members.length} members · tap for info`
                  : directStatus}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('chat:settings')} onPress={() => setSettingsVisible(true)} style={[styles.settingsButton, { backgroundColor: incoming }]}>
          <MaterialCommunityIcons
            name="cog-outline"
            size={21}
            color={theme.text}
          />
        </TouchableOpacity>
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={onCanvas} />
        </View>
      ) : (
        // Inverted (newest first) so the chat always opens at, and stays on, the latest message.
        <FlatList
          ref={listRef}
          data={newestFirst}
          inverted
          keyExtractor={item =>
            String(item.message_id || item.client_message_id)
          }
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === 'ios' ? 'interactive' : 'on-drag'
          }
          renderItem={({ item, index }) => {
            const mine = Number(item.sender_id) === Number(user?.user_id);
            const showName =
              conversation.type === 'group' &&
              !mine &&
              newestFirst[index + 1]?.sender_id !== item.sender_id;
            const foreground = mine ? mineText : theme.text;
            const showSenderAvatar = conversation.type === 'group' && !mine;
            const lastOfRun = newestFirst[index - 1]?.sender_id !== item.sender_id;
            return (
              <View
                style={[
                  styles.messageRow,
                  mine ? styles.mineRow : styles.theirRow,
                ]}
              >
                {showSenderAvatar ? (
                  <View style={styles.senderAvatar}>
                    {lastOfRun ? (
                      <ChatAvatar name={item.sender_name} uri={item.sender_image} size={28} />
                    ) : null}
                  </View>
                ) : null}
                <View
                  style={[
                    styles.bubbleWrap,
                    mine ? styles.mineWrap : styles.theirWrap,
                  ]}
                >
                  {showName ? (
                    <Text style={[styles.sender, { color: classicLight ? onCanvasMuted : theme.avatarText }]}>
                      {item.sender_name}
                    </Text>
                  ) : null}
                  <Pressable
                    onLongPress={mine && !item.deleted_at ? () => confirmDelete(item) : undefined}
                    delayLongPress={350}
                    accessibilityHint={mine && !item.deleted_at ? 'Long press to delete' : undefined}
                    style={[
                      styles.bubble,
                      classicLight && (mine ? styles.sentCorner : styles.receivedCorner),
                      item.message_type === 'image' && !item.deleted_at && styles.imageBubble,
                      mine
                        ? [styles.mine, { backgroundColor: outgoing }]
                        : { backgroundColor: incoming },
                    ]}
                  >
                    {item.deleted_at ? (
                      <Text style={[styles.messageText, styles.deletedText, { color: foreground }]}>
                        {translateUi('chat:messageDeleted')}
                      </Text>
                    ) : item.message_type === 'image' && item.attachment_url ? (
                      <Image
                        source={{ uri: chatImageUrl(item.attachment_url) }}
                        style={styles.chatImage}
                        resizeMode="cover"
                      />
                    ) : item.message_type === 'file' && item.attachment_url ? (
                      <TouchableOpacity
                        accessibilityRole="link"
                        style={styles.fileRow}
                        onPress={() => Linking.openURL(item.attachment_url!)}
                        onLongPress={mine ? () => confirmDelete(item) : undefined}
                      >
                        <View style={[styles.fileIcon, { backgroundColor: mine ? (classicLight ? 'rgba(42,33,80,0.1)' : 'rgba(255,255,255,0.16)') : (classicLight ? '#EFF2F6' : canvas) }]}>
                          <MaterialCommunityIcons name="file-document-outline" size={22} color={foreground} />
                        </View>
                        <View style={styles.fileText}>
                          <Text
                            numberOfLines={2}
                            style={[styles.fileName, { color: foreground }]}
                          >
                            {item.attachment_name || 'Document'}
                          </Text>
                          <Text
                            style={[styles.fileType, { color: foreground }]}
                          >
                            {item.attachment_name?.match(/\.([a-z0-9]{1,8})$/i)?.[1]?.toUpperCase() || 'File'}
                          </Text>
                        </View>
                        <MaterialCommunityIcons
                          name="download"
                          size={21}
                          color={foreground}
                        />
                      </TouchableOpacity>
                    ) : item.message_type === 'poll' && item.poll ? (
                      <PollBubble
                        poll={item.poll}
                        mine={mine && !classicLight}
                        textColor={foreground}
                        onVote={optionId =>
                          votePoll(
                            item.message_id,
                            item.poll!.poll_id,
                            optionId,
                          )
                        }
                      />
                    ) : (
                      <Text style={[styles.messageText, { color: foreground }]}>
                        {item.body}
                      </Text>
                    )}
                    <View style={styles.metaRow}>
                      <Text
                        style={[
                          styles.messageTime,
                          {
                            color: mine
                              ? mineMeta
                              : theme.secondaryText,
                          },
                        ]}
                      >
                        {chatTime(item.created_at)}
                      </Text>
                      {mine ? (
                        <MaterialCommunityIcons
                          name={item.is_read ? 'check-all' : 'check'}
                          size={15}
                          color={
                            item.is_read ? (classicLight ? '#0E9FB8' : '#67E8F9') : mineMeta
                          }
                        />
                      ) : null}
                    </View>
                  </Pressable>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="hand-wave-outline"
                size={32}
                color={onCanvas}
              />
              <Text style={[styles.emptyText, { color: onCanvasMuted }]}>
                {translateUi('chat:sayHello')}
              </Text>
            </View>
          }
        />
      )}
      <View
        style={[
          styles.composerWrap,
          {
            paddingBottom: keyboardUp ? 8 : Math.max(insets.bottom, 8),
            backgroundColor: classicLight ? '#FFFFFF' : 'transparent',
          },
        ]}
      >
        <View
          style={[
            styles.composer,
            { backgroundColor: incoming, borderColor: incoming, borderWidth: 0 },
          ]}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={translateUi('chat:attachments')}
            onPress={showAttachmentMenu}
            disabled={sending}
            style={[styles.attach, { backgroundColor: 'transparent' }]}
          >
            <MaterialCommunityIcons name="paperclip" size={22} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={emojiOpen ? 'Show keyboard' : 'Show emojis'}
            onPress={toggleEmojiPanel}
            style={styles.emojiToggle}
          >
            <MaterialCommunityIcons
              name={emojiOpen ? 'keyboard-outline' : 'emoticon-happy-outline'}
              size={24}
              color={theme.secondaryText}
            />
          </TouchableOpacity>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={onChangeText}
            onSelectionChange={event => {
              selection.current = event.nativeEvent.selection;
            }}
            onFocus={() => {
              setEmojiOpen(false);
              setTimeout(() => scrollToLatest(), 250);
            }}
            placeholder={translateUi('chat:message')}
            placeholderTextColor={theme.secondaryText}
            style={[styles.input, { color: theme.text }]}
            multiline
            maxLength={5000}
          />
          <TouchableOpacity
            onPress={send}
            disabled={!text.trim() || sending}
            style={[
              styles.send,
              { backgroundColor: text.trim() ? (classicLight ? '#2BB3A8' : outgoing) : 'transparent' },
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <MaterialCommunityIcons name="send-outline" size={21} color={text.trim() ? '#FFF' : theme.secondaryText} />
            )}
          </TouchableOpacity>
        </View>
        {emojiOpen ? (
          <ChatEmojiPanel onSelect={insertEmoji} onBackspace={deleteBeforeCursor} />
        ) : null}
      </View>
      <ChatSettingsSheet
        visible={settingsVisible}
        value={chatThemeKey}
        saving={themeSaving}
        onClose={() => setSettingsVisible(false)}
        onChange={changeTheme}
      />
      <ChatAttachmentSheet
        visible={attachmentMenu}
        onClose={() => setAttachmentMenu(false)}
        onImage={() => {
          setAttachmentMenu(false);
          void pickAndSendImage();
        }}
        onDocument={() => {
          setAttachmentMenu(false);
          void pickAndSendDocument();
        }}
        onPoll={() => {
          setAttachmentMenu(false);
          setPollModal(true);
        }}
      />
      <CreatePollModal
        visible={pollModal}
        onClose={() => setPollModal(false)}
        onCreate={createPoll}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 10,
    borderBottomWidth: 0,
  },
  back: {
    width: 40,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerDetails: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  headerText: { flex: 1, marginLeft: 10 },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  title: { fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },
  status: { flexShrink: 1, fontSize: 12, fontWeight: '500' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  messages: {
    flexGrow: 1,
    // The list is inverted, so flex-start keeps short chats pinned to the bottom.
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  messageRow: { width: '100%', flexDirection: 'row', alignItems: 'flex-end' },
  senderAvatar: { width: 28, marginRight: 6, marginBottom: 3 },
  mineRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubbleWrap: { maxWidth: '82%', marginVertical: 4 },
  mineWrap: { alignItems: 'flex-end' },
  theirWrap: { alignItems: 'flex-start' },
  sender: { fontSize: 11, fontWeight: '700', marginLeft: 9, marginBottom: 2 },
  sentCorner: { borderTopRightRadius: 3 },
  receivedCorner: { borderTopLeftRadius: 3 },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingTop: 10,
    paddingBottom: 6,
  },
  imageBubble: { padding: 4 },
  chatImage: {
    width: 220,
    height: 220,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
  },
  fileRow: {
    width: 240,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 8,
  },
  fileIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  fileText: { flex: 1, minWidth: 0 },
  fileName: { fontSize: 14, fontWeight: '700' },
  fileType: { fontSize: 11, opacity: 0.85, marginTop: 3 },
  mine: { borderBottomRightRadius: 6 },
  messageText: { fontSize: 15.5, lineHeight: 21, letterSpacing: 0.1 },
  deletedText: { fontStyle: 'italic', opacity: 0.75 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    paddingHorizontal: 5,
  },
  messageTime: { fontSize: 10, marginTop: 3, fontWeight: '500' },
  empty: { alignItems: 'center', paddingBottom: 120 },
  emptyText: { marginTop: 10 },
  composerWrap: {
    borderTopWidth: 0,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  composer: {
    minHeight: 52,
    maxHeight: 120,
    borderWidth: 1,
    borderRadius: 27,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  attach: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  emojiToggle: {
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: { flex: 1, maxHeight: 105, paddingVertical: 8, fontSize: 15.5 },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
