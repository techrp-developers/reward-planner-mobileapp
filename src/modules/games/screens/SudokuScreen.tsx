import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StatusBar,
  Alert,
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../../theme/ThemeContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../common/auth/context/AuthContext';
import {
  levels,
  startSudoku,
  sudokuHint,
  completeSudoku,
  sudokuLeaders,
  type Level,
  type Leader,
} from '../api/sudokuApi';

type Move = { cells: number[]; notes: number[] };
type Game = Move & {
  id: number;
  level: Level;
  puzzle: number[];
  history: Move[];
  seconds: number;
  hints: number;
};
type Page = 'home' | 'play' | 'pause' | 'result' | 'leaders' | 'help';
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const time = (s: number) =>
  [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
const row = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 6,
} as const;
export default function SudokuScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const key = 'sudoku:v1:' + user?.user_id;
  const [page, show] = useState<Page>('home');
  const [game, set] = useState<Game | null>(null);
  const [level, choose] = useState<Level>('easy');
  const [selected, select] = useState(0);
  const [pencil, toggle] = useState(false);
  const [busy, wait] = useState(false);
  const [loadedKey, loaded] = useState('');
  const ready = loadedKey === key;
  const [error, warn] = useState('');
  const [leaders, rank] = useState<Leader[]>([]);
  const [points, score] = useState(0);
  useEffect(() => {
    let live = true;
    loaded('');
    show('home');
    set(null);
    AsyncStorage.getItem(key)
      .then(value => {
        if (!live) return;
        const saved = value ? JSON.parse(value) : null;
        set(saved);
        select(saved ? Math.max(0, saved.cells.indexOf(0)) : 0);
      })
      .catch(() => warn('Could not restore your game.'))
      .finally(() => {
        if (live) loaded(key);
      });
    return () => {
      live = false;
    };
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    const task = game
      ? AsyncStorage.setItem(key, JSON.stringify(game))
      : AsyncStorage.removeItem(key);
    task.catch(() => warn('Progress could not be saved on this device.'));
  }, [game, key, ready]);
  useEffect(() => {
    if (page !== 'play' || busy) return;
    const timer = setInterval(
      () => set(g => g && { ...g, seconds: g.seconds + 1 }),
      1000,
    );
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') show('pause');
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [page, busy]);
  function back() {
    if (busy) return;
    warn('');
    if (page === 'home') navigation.goBack();
    else if (page === 'help') show(helpFrom);
    else show(page === 'play' ? 'pause' : 'home');
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  async function request(task: () => Promise<void>) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      await task();
    } catch (e: any) {
      warn(e.response?.data?.message || 'Connection failed. Please try again.');
    } finally {
      wait(false);
    }
  }
  function start() {
    const create = () =>
      request(async () => {
        const data = await startSudoku(level);
        if (data.puzzle.length !== 81 || !data.puzzle.includes(0))
          throw Error();
        set({
          ...data,
          level,
          cells: data.puzzle,
          notes: Array(81).fill(0),
          history: [],
          seconds: 0,
          hints: 0,
        });
        select(data.puzzle.indexOf(0));
        toggle(false);
        mode(false);
        pick(1);
        show('play');
      });
    if (game)
      Alert.alert(
        'Replace your saved puzzle?',
        'Starting a new game clears this progress.',
        [{ text: 'Cancel' }, { text: 'New game', onPress: create }],
      );
    else create();
  }
  function leaderboard() {
    show('leaders');
    rank([]);
    request(async () => rank(await sudokuLeaders()));
  }
  function enter(digit: number, hint = false, index = selected) {
    if (!game || game.puzzle[index]) return;
    const cells = game.cells.slice(),
      notes = game.notes.slice();
    if (pencil && digit && !hint) {
      if (cells[index]) return;
      notes[index] ^= 1 << digit;
    } else {
      cells[index] = digit;
      notes[index] = 0;
      if (digit)
        notes.forEach((v, i) => {
          if (peer(i, index)) notes[i] = v & ~(1 << digit);
        });
    }
    set({
      ...game,
      cells,
      notes,
      hints: game.hints + Number(hint),
      history: [
        ...game.history.slice(-49),
        { cells: game.cells, notes: game.notes },
      ],
    });
    warn('');
  }
  const conflicts =
    game?.cells.map(
      (v, i) =>
        !!v && game.cells.some((n, j) => j !== i && peer(i, j) && v === n),
    ) || [];
  const full = game && !game.cells.includes(0);
  const invalid = conflicts.some(Boolean);
  const locked = !!game?.puzzle[selected];
  const { isDark, toggleTheme } = useAppTheme();
  const c = isDark
    ? {
        bg: '#292729',
        text: '#FAF9FA',
        muted: '#C0BDC2',
        line: '#716D74',
        grid: '#535055',
        dot: '#393739',
        peer: '#333236',
        accent: '#48AED6',
        on: '#102832',
        blue: '#78D7FA',
        bad: '#FF929D',
      }
    : {
        bg: '#FFFFFF',
        text: '#22272D',
        muted: '#56616D',
        line: '#ABB5BD',
        grid: '#D8DEE3',
        dot: '#F0F3F6',
        peer: '#F3FAFD',
        accent: '#087FA9',
        on: '#FFFFFF',
        blue: '#006F9F',
        bad: '#BF283D',
      };
  const [single, mode] = useState(false);
  const [digit, pick] = useState(1);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const size = Math.floor(
    Math.min(
      width - 28,
      450,
      Math.max(288, height - insets.top - insets.bottom - 332),
    ) / 9,
  );
  const keySize = Math.min(56, Math.max(42, size + 7));
  const playing = page === 'play';
  const label = { color: c.muted, fontSize: 14, lineHeight: 21 } as const;
  const center = { alignItems: 'center', justifyContent: 'center' } as const;
  const title = { fontSize: 26, fontWeight: '600', color: c.text } as const;
  const themeLabel = isDark ? 'Light mode' : 'Dark mode';
  function tool(
    icon: string,
    name: string,
    run: () => void,
    active = false,
    disabled = false,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        disabled={disabled}
        onPress={run}
        style={({ pressed }) => [
          center,
          {
            height: 42,
            width: 42,
            borderRadius: 11,
            borderWidth: 1,
            borderColor: active ? c.accent : c.line,
            backgroundColor: active ? c.accent : 'transparent',
            opacity: disabled ? 0.36 : pressed ? 0.55 : 1,
          },
        ]}
      >
        <Icon name={icon} color={active ? c.on : c.text} size={21} />
      </Pressable>
    );
  }
  function button(name: string, run: () => void, active = false, tab = false) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={run}
        style={({ pressed }) => [
          center,
          {
            borderRadius: tab ? 9 : 27,
            borderWidth: 1,
            borderColor: active ? c.accent : c.line,
            backgroundColor: active ? (tab ? c.peer : c.accent) : 'transparent',
            height: tab ? 40 : 52,
            opacity: pressed ? 0.55 : 1,
          },
          tab ? { flex: 1 } : { width: '86%', alignSelf: 'center' },
        ]}
      >
        <Text
          style={{
            color: active ? (tab ? c.blue : c.on) : c.text,
            fontSize: tab ? 14 : 18,
            fontWeight: active ? '600' : '400',
          }}
        >
          {name}
        </Text>
      </Pressable>
    );
  }
  function restart() {
    if (!game) return;
    Alert.alert(
      'Clear your entries?',
      'Your elapsed time will stay the same.',
      [
        { text: 'Cancel' },
        {
          text: 'Restart',
          onPress: () => {
            set(
              g =>
                g && {
                  ...g,
                  cells: g.puzzle,
                  notes: Array(81).fill(0),
                  history: [],
                },
            );
            select(game.puzzle.indexOf(0));
            toggle(false);
            warn('');
            show('play');
          },
        },
      ],
    );
  }
  const [helpFrom, setHelpFrom] = useState<'play' | 'home'>('home');
  function help() {
    setHelpFrom(playing ? 'play' : 'home');
    show('help');
  }
  const section = {gap:14,flexGrow:1,paddingHorizontal:4,paddingBottom:12};
  const panel = {gap:16,padding:16,backgroundColor:c.peer,borderRadius:20};
  const headline = {color:c.text,fontSize:31,fontWeight:'800',letterSpacing:-1} as const;
  const caption = {color:c.blue,fontSize:11,fontWeight:'700',letterSpacing:1.6} as const;
  const subtitle = {color:c.text,fontSize:16,fontWeight:'700',letterSpacing:-0.3} as const;
  const heading = playing
    ? time(game?.seconds || 0)
    : page === 'help'
    ? 'How to play'
    : page === 'leaders'
    ? 'Leaderboard'
    : page === 'pause'
    ? 'Paused'
    : page === 'result'
    ? 'Results'
    : '';
  const themeTool = tool(
    isDark ? 'white-balance-sunny' : 'weather-night',
    themeLabel,
    toggleTheme,
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={c.bg}
      />
      <ScrollView
        key={page}
        contentContainerStyle={{
          flexGrow: 1,
          width: '100%',
          maxWidth: 490,
          paddingHorizontal: 14,
          paddingTop: 6,
          paddingBottom: 16,
          alignSelf: 'center',
          gap: 12,
        }}
      >
        <View style={row}>
          <Pressable
            accessibilityLabel="Back"
            accessibilityRole="button"
            onPress={back}
            style={[center, { width: 42, height: 42 }]}
          >
            <Icon name="arrow-left" color={c.text} size={25} />
          </Pressable>
          <Text
            style={{
              fontSize: 19,
              fontWeight: '500',
              fontVariant: ['tabular-nums'],
              color: c.text,
            }}
          >
            {heading}
          </Text>
          {playing ? (
            <Pressable
              accessibilityLabel="Pause"
              accessibilityRole="button"
              disabled={busy}
              onPress={back}
              style={[center, { width: 42, height: 42 }]}
            >
              <Icon name="pause-circle-outline" size={26} color={c.text} />
            </Pressable>
          ) : (
            themeTool
          )}
        </View>
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ color: c.bad, textAlign: 'center' }}
          >
            {error}
          </Text>
        )}
        {(busy || !ready) && <ActivityIndicator color={c.accent} />}
        <View
          pointerEvents={busy || !ready ? 'none' : 'auto'}
          style={{ flexGrow: 1, justifyContent: 'space-evenly', gap: 14 }}
        >
          {page === 'home' && (
            <>
              <View style={[center, { gap: 6 }]}>
                <View
                  style={{
                    width: 126,
                    padding: 9,
                    marginBottom: 12,
                    borderRadius: 27,
                    backgroundColor: c.peer,
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                  }}
                >
                  {[3, 7, 5, 4, 0, 0, 0, 1, 2].map((n, i) => (
                    <View
                      key={i}
                      style={[
                        center,
                        {
                          width: 36,
                          height: 36,
                          borderColor: c.line,
                          borderBottomWidth: i < 6 ? 1 : 0,
                          borderRightWidth: i % 3 !== 2 ? 1 : 0,
                        },
                      ]}
                    >
                      <View
                        style={[
                          center,
                          {
                            width: 30,
                            height: 30,
                            borderRadius: 15,
                            backgroundColor:
                              i === 6 || i === 7
                                ? c.accent
                                : n
                                ? c.dot
                                : 'transparent',
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 18,
                            fontWeight: '600',
                            color: i === 7 ? c.on : c.text,
                          }}
                        >
                          {n || ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
                <Text
                  style={{
                    color: c.text,
                    fontSize: 48,
                    fontWeight: '800',
                    letterSpacing: -2,
                    includeFontPadding: false,
                  }}
                >
                  Sudoku
                </Text>
                <Text
                  style={{
                    color: c.blue,
                    fontSize: 12,
                    fontWeight: '600',
                    letterSpacing: 2.2,
                  }}
                >
                  CLASSIC PUZZLE
                </Text>
              </View>
              <View style={{ gap: 12, width: '94%', alignSelf: 'center' }}>
                <Text
                  style={{
                    color: c.muted,
                    fontWeight: '500',
                    fontSize: 15,
                    textAlign: 'center',
                  }}
                >
                  Choose difficulty
                </Text>
                <View
                  style={[
                    row,
                    {
                      gap: 2,
                      backgroundColor: c.peer,
                      padding: 4,
                      borderRadius: 15,
                    },
                  ]}
                >
                  {levels.map(l => (
                    <Pressable
                      key={l}
                      accessibilityRole="button"
                      accessibilityState={{ selected: level === l }}
                      onPress={() => choose(l)}
                      style={[
                        center,
                        {
                          flex: 1,
                          minHeight: 42,
                          borderRadius: 11,
                          backgroundColor:
                            level === l ? c.accent : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: level === l ? c.on : c.muted,
                          fontSize: 14,
                          fontWeight: level === l ? '700' : '500',
                          textTransform: 'capitalize',
                        }}
                      >
                        {l}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {game && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => show('play')}
                    style={({ pressed }) => [
                      row,
                      {
                        paddingHorizontal: 18,
                        minHeight: 54,
                        borderRadius: 17,
                        borderWidth: 1,
                        borderColor: c.line,
                        opacity: pressed ? 0.65 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={{ fontSize: 17, fontWeight: '600', color: c.text }}
                    >
                      Resume
                    </Text>
                    <Text
                      style={{
                        color: c.muted,
                        fontSize: 14,
                        textTransform: 'capitalize',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {game.level} · {time(game.seconds)}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={start}
                  style={({ pressed }) => [
                    row,
                    {
                      justifyContent: 'center',
                      gap: 10,
                      minHeight: 56,
                      backgroundColor: c.accent,
                      borderRadius: 17,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{ fontSize: 18, fontWeight: '700', color: c.on }}
                  >
                    New Game
                  </Text>
                  <Icon name="arrow-right" size={20} color={c.on} />
                </Pressable>
              </View>
              <View style={[row, { justifyContent: 'space-evenly' }]}>
                {tool('trophy-outline', 'Leaderboard', leaderboard)}
                {tool('information-outline', 'How to play', help)}
              </View>
            </>
          )}
          {playing && game && (
            <>
              <View
                style={{
                  width: size * 9,
                  alignSelf: 'center',
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                }}
              >
                {game.cells.map((n, i) => {
                  const fixed = !!game.puzzle[i],
                    active = selected === i;
                  const same =
                    n && n === (single ? digit : game.cells[selected]);
                  const fill = active || same;
                  const col = i % 9,
                    r = Math.floor(i / 9);
                  const diameter = size - 6;
                  const color = conflicts[i]
                    ? c.bad
                    : fill
                    ? c.on
                    : fixed
                    ? c.text
                    : c.blue;
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={
                        'Row ' +
                        (r + 1) +
                        ', column ' +
                        (col + 1) +
                        ', ' +
                        (n || 'empty') +
                        (fixed ? ', given' : '') +
                        (conflicts[i] ? ', duplicate' : '')
                      }
                      onPress={() => {
                        select(i);
                        if (single) enter(digit, false, i);
                      }}
                      style={[
                        center,
                        {
                          width: size,
                          height: size,
                          backgroundColor: peer(i, selected) ? c.peer : c.bg,
                          borderRightWidth:
                            col === 8 ? 0 : col % 3 === 2 ? 1.5 : 0.6,
                          borderBottomWidth:
                            r === 8 ? 0 : r % 3 === 2 ? 1.5 : 0.6,
                          borderRightColor: col % 3 === 2 ? c.accent : c.grid,
                          borderBottomColor: r % 3 === 2 ? c.accent : c.grid,
                        },
                      ]}
                    >
                      <View
                        style={[
                          center,
                          {
                            height: diameter,
                            width: diameter,
                            borderRadius: diameter / 2,
                            backgroundColor: conflicts[i]
                              ? c.dot
                              : fill
                              ? c.accent
                              : n
                              ? c.dot
                              : 'transparent',
                            borderWidth: active ? 1.5 : 0,
                            borderColor: conflicts[i] ? c.bad : c.blue,
                          },
                        ]}
                      >
                        {n ? (
                          <Text
                            allowFontScaling={false}
                            style={{
                              color,
                              fontSize: size * 0.51,
                              fontWeight: fixed ? '500' : '600',
                            }}
                          >
                            {n}
                          </Text>
                        ) : (
                          !!game.notes[i] && (
                            <View
                              style={{
                                width: diameter,
                                flexDirection: 'row',
                                flexWrap: 'wrap',
                              }}
                            >
                              {digits.map(d => (
                                <Text
                                  key={d}
                                  allowFontScaling={false}
                                  style={{
                                    width: '33.33%',
                                    fontSize: size * 0.23,
                                    lineHeight: Math.floor(diameter / 3),
                                    textAlign: 'center',
                                    color: active ? c.on : c.text,
                                  }}
                                >
                                  {game.notes[i] & (1 << d) ? d : ''}
                                </Text>
                              ))}
                            </View>
                          )
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ gap: 10 }}>
                <Text
                  style={[
                    label,
                    { textAlign: 'center', color: invalid ? c.bad : c.muted },
                  ]}
                >
                  {invalid
                    ? 'Repeated digits in red'
                    : (pencil ? 'Notes on  ·  ' : '') +
                      game.level.toUpperCase() +
                      '  ·  ' +
                      game.cells.filter(Boolean).length +
                      ' / 81 filled'}
                </Text>
                <View style={[row, { gap: 12 }]}>
                  {button('Numpad', () => mode(false), !single, true)}
                  {button('Single Num', () => mode(true), single, true)}
                </View>
              </View>
              <View style={{ gap: 9, width: '94%', alignSelf: 'center' }}>
                {[digits.slice(0, 5), [6, 7, 8, 9, 0]].map((nums, r) => (
                  <View key={r} style={row}>
                    {nums.map(n => {
                      const active = single
                        ? digit === n
                        : n !== 0 && game.cells[selected] === n;
                      return (
                        <Pressable
                          key={n}
                          accessibilityRole="button"
                          accessibilityLabel={n ? String(n) : 'Erase'}
                          onPress={() => (single ? pick(n) : enter(n))}
                          style={({ pressed }) => [
                            center,
                            {
                              width: keySize,
                              height: keySize,
                              borderRadius: keySize / 2,
                              borderWidth: 1,
                              borderColor: active ? c.accent : c.line,
                              backgroundColor: active
                                ? c.accent
                                : 'transparent',
                              opacity: pressed ? 0.55 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 23,
                              fontWeight: '600',
                              color: active ? c.on : c.text,
                            }}
                          >
                            {n || '×'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
              {full &&
                !invalid &&
                button(
                  'Finish puzzle',
                  () =>
                    request(async () => {
                      score(
                        await completeSudoku(
                          game.id,
                          game.cells,
                          Math.max(1, game.seconds),
                        ),
                      );
                      show('result');
                      set(null);
                    }),
                  true,
                )}
              <View style={row}>
                {themeTool}
                {tool('restart', 'Restart puzzle', restart)}
                {tool('information-outline', 'How to play', help)}
                {tool('pencil-outline', 'Notes', () => toggle(!pencil), pencil)}
                {tool(
                  'undo',
                  'Undo',
                  () => {
                    const history = game.history.slice();
                    set({ ...game, ...history.pop()!, history });
                    warn('');
                  },
                  false,
                  !game.history.length,
                )}
                {tool(
                  'lightbulb-outline',
                  'Hint',
                  () =>
                    request(async () =>
                      enter(await sudokuHint(game.id, selected), true),
                    ),
                  false,
                  locked,
                )}
              </View>
            </>
          )}

          {page === 'pause' && game && (
            <View style={[center, { gap: 18 }]}>
              <Icon name="pause-circle-outline" size={72} color={c.accent} />
              <Text style={title}>{time(game.seconds)}</Text>
              <Text style={label}>
                {game.level} · {game.hints} hints used
              </Text>
              {button('Resume', () => show('play'), true)}
              {button('Restart puzzle', restart)}
              {button('Return to menu', () => show('home'))}
            </View>
          )}
          {page === 'result' && (
            <View style={[center, { gap: 18 }]}>
              <Icon name="trophy-outline" size={80} color={c.accent} />
              <Text style={title}>Puzzle solved!</Text>
              <Text style={{ color: c.blue, fontSize: 32 }}>
                +{points} points
              </Text>
              {button('Play again', () => show('home'), true)}
              {button('Leaderboard', leaderboard)}
            </View>
          )}
          {page === 'leaders' && (
            <View style={section}>
              <View style={[center, { gap: 6, paddingVertical: 12 }]}>
                <Icon name="trophy-outline" color={c.blue} size={46} />
                <Text style={headline}>Top 10</Text>
                <Text style={caption}>ALL TIME · SUDOKU</Text>
              </View>
              {!busy && !error && !leaders.length && (
                <View style={[panel, center]}>
                  <Text style={subtitle}>No scores yet</Text>
                  <Text style={label}>
                    Solve a puzzle to take the first spot.
                  </Text>
                  {button('Choose a puzzle', back, true)}
                </View>
              )}
              {leaders.map((player, i) => {
                const mine = String(player.user_id) === String(user?.user_id);
                const medal = (
                  isDark
                    ? ['#F3CA69', '#D5DCEA', '#E5AC88']
                    : ['#925E00', '#536477', '#9E532B']
                )[i];
                return (
                  <View
                    key={player.user_id}
                    style={[
                      row,
                      {
                        padding: 14,
                        borderRadius: 18,
                        backgroundColor: mine || !i ? c.peer : c.bg,
                        borderWidth: 1,
                        borderColor: mine ? c.accent : c.grid,
                        gap: 10,
                      },
                    ]}
                  >
                    <View style={[center, { width: 34 }]}>
                      {i < 3 && (
                        <Icon name="medal-outline" size={22} color={medal} />
                      )}
                      <Text
                        style={{ fontWeight: '700', color: medal || c.muted }}
                      >
                        #{i + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={[row, { justifyContent: 'flex-start' }]}>
                        <Text
                          numberOfLines={1}
                          style={[subtitle, { flexShrink: 1 }]}
                        >
                          {player.username}
                        </Text>
                        {mine && <Text style={caption}>YOU</Text>}
                      </View>
                      <Text style={label}>
                        {player.total_games}{' '}
                        {Number(player.total_games) === 1
                          ? 'puzzle'
                          : 'puzzles'}{' '}
                        solved
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text
                        style={{
                          color: c.text,
                          fontSize: 22,
                          fontWeight: '800',
                        }}
                      >
                        {player.total_points}
                      </Text>
                      <Text style={caption}>PTS</Text>
                    </View>
                  </View>
                );
              })}
              {!busy && button(error ? 'Retry' : 'Refresh', leaderboard)}
            </View>
          )}
          {page === 'help' && (
            <View style={section}>
              <View style={[center, { gap: 7, paddingVertical: 10 }]}>
                <Text style={caption}>THE BASICS</Text>
                <Text style={headline}>One of each digit</Text>
                <Text style={[label, { textAlign: 'center', maxWidth: 320 }]}>
                  Fill the grid so every row, column and 3 × 3 box contains 1
                  through 9 exactly once.
                </Text>
              </View>
              <View style={[row, { justifyContent: 'space-around' }]}>
                {['Row', 'Column', 'Box'].map((name, index) => (
                  <View
                    key={name}
                    accessible
                    accessibilityLabel={name}
                    style={[center, { gap: 8 }]}
                  >
                    <View
                      style={{
                        width: 81,
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                      }}
                    >
                      {Array.from({ length: 81 }, (_, i) => {
                        const r = Math.floor(i / 9),
                          col = i % 9;
                        const highlight =
                          index === 0
                            ? r === 4
                            : index === 1
                            ? col === 4
                            : Math.abs(r - 4) <= 1 && Math.abs(col - 4) <= 1;
                        return (
                          <View
                            key={i}
                            style={{ width: 9, height: 9, padding: 0.8 }}
                          >
                            <View
                              style={{
                                flex: 1,
                                borderRadius: 1.5,
                                backgroundColor: highlight ? c.accent : c.grid,
                              }}
                            />
                          </View>
                        );
                      })}
                    </View>
                    <Text style={subtitle}>{name}</Text>
                  </View>
                ))}
              </View>
              <View style={panel}>
                <Text style={caption}>PLAYING THE GRID</Text>
                {[
                  [
                    'dialpad',
                    'Numpad',
                    'Tap an empty cell, then a digit. Starting numbers stay fixed. Red digits mark repeats.',
                  ],
                  [
                    'numeric-1-circle-outline',
                    'Single Num',
                    'Pick a digit first, then tap each cell where it belongs.',
                  ],
                  [
                    'pencil-outline',
                    'Notes',
                    'Turn on the pencil to mark possible digits. Tap a candidate again to remove it.',
                  ],
                  [
                    'undo',
                    'Erase and undo',
                    'Use × to clear a cell or the curved arrow to undo your last move.',
                  ],
                  [
                    'lightbulb-outline',
                    'Hint',
                    'Select an editable cell and tap the bulb to reveal its answer.',
                  ],
                  [
                    'pause-circle-outline',
                    'Pause and resume',
                    'Pause to stop the clock. Resume your saved puzzle on this device.',
                  ],
                ].map(([icon, name, detail]) => (
                  <View
                    key={name}
                    style={[row, { alignItems: 'flex-start', gap: 12 }]}
                  >
                    <Icon name={icon} size={22} color={c.blue} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={subtitle}>{name}</Text>
                      <Text style={label}>{detail}</Text>
                    </View>
                  </View>
                ))}
              </View>
              <View style={panel}>
                <Text style={caption}>SCORING</Text>
                <Text style={subtitle}>Base points + speed bonus</Text>
                <Text style={label}>
                  When the grid is full and has no repeats, tap Finish puzzle to
                  check your solution.
                </Text>
                <View style={row}>
                  {levels.map((l, i) => (
                    <View key={l} style={[center, { flex: 1, gap: 3 }]}>
                      <Text
                        style={{
                          fontWeight: '800',
                          fontSize: 22,
                          color: c.blue,
                        }}
                      >
                        {[1, 2, 4, 7][i]}
                      </Text>
                      <Text
                        style={[
                          label,
                          { textTransform: 'capitalize', fontSize: 13 },
                        ]}
                      >
                        {l}
                      </Text>
                    </View>
                  ))}
                </View>
                {[
                  'Under 2 minutes',
                  '2 to under 5 minutes',
                  '5 to under 10 minutes',
                  '10 minutes or more',
                ].map((text, i) => (
                  <View
                    key={text}
                    style={[
                      row,
                      {
                        borderTopWidth: 1,
                        borderColor: c.grid,
                        paddingTop: 10,
                      },
                    ]}
                  >
                    <Text style={label}>{text}</Text>
                    <Text style={subtitle}>+{[5, 3, 2, 1][i]}</Text>
                  </View>
                ))}
              </View>
              {button(
                helpFrom === 'play' ? 'Back to puzzle' : 'Back to menu',
                back,
                true,
              )}
            </View>
          )}{' '}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
function peer(a: number, b: number) {
  return (
    Math.floor(a / 9) === Math.floor(b / 9) ||
    a % 9 === b % 9 ||
    (Math.floor(a / 27) === Math.floor(b / 27) &&
      Math.floor((a % 9) / 3) === Math.floor((b % 9) / 3))
  );
}
