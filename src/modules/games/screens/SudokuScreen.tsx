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
type Page = 'home' | 'play' | 'pause' | 'result' | 'leaders';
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
  function help() {
    Alert.alert(
      'How to play',
      'Use 1–9 once in each row, column and 3 × 3 box. Red numbers mark repeats.\n\nNumpad: select a cell, then tap a digit. Single Num: choose a digit, then tap cells to place it. Use the pencil for notes, × to erase, and the bulb for a hint.\n\nEasy, Medium, Hard and Expert earn 1, 2, 4 and 7 base points. Finish in under 2, 5 or 10 minutes for 5, 3 or 2 extra points. Later finishes earn 1 extra point.',
    );
  }
  const heading = playing
    ? time(game?.seconds || 0)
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
              <View style={[center, { gap: 9 }]}>
                <View
                  style={{
                    width: 150,
                    padding: 9,
                    borderRadius: 31,
                    backgroundColor: c.peer,
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                  }}
                >
                  {[3, 7, 5, 1, 0, 0, 0, 1, 2].map((n, i) => (
                    <View
                      key={i}
                      style={[
                        center,
                        {
                          width: 44,
                          height: 44,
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
                            width: 36,
                            height: 36,
                            borderRadius: 18,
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
                            fontSize: 22,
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
                    fontSize: 44,
                    fontWeight: '700',
                    letterSpacing: -1.4,
                  }}
                >
                  Sudoku
                </Text>
                <Text style={label}>Classic Puzzle Game</Text>
              </View>
              <View style={{ gap: 14 }}>
                <Text style={[label, { textAlign: 'center' }]}>
                  Choose difficulty
                </Text>
                <View style={row}>
                  {levels.map(l => (
                    <React.Fragment key={l}>
                      {button(
                        l[0].toUpperCase() + l.slice(1),
                        () => choose(l),
                        level === l,
                        true,
                      )}
                    </React.Fragment>
                  ))}
                </View>
                <View style={{ height: 4 }} />
                {game &&
                  button(
                    'Resume  ·  ' + game.level + '  ' + time(game.seconds),
                    () => show('play'),
                  )}
                {button('New Game', start)}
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
            <View style={{ gap: 16, flex: 1, paddingHorizontal: 6 }}>
              <Text style={label}>Top 10 · All time</Text>
              {!busy && !leaders.length && !error && (
                <Text style={label}>
                  Finish a puzzle to claim the first spot.
                </Text>
              )}
              {leaders.map((l, i) => (
                <View
                  key={l.user_id}
                  style={[
                    row,
                    {
                      borderBottomWidth: 1,
                      borderBottomColor: c.grid,
                      paddingBottom: 14,
                    },
                  ]}
                >
                  <Text style={{ color: c.blue, fontSize: 18, width: 42 }}>
                    #{i + 1}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 17, color: c.text }}
                    >
                      {l.username}
                      {String(l.user_id) === String(user?.user_id)
                        ? ' (you)'
                        : ''}
                    </Text>
                    <Text style={label}>{l.total_games} solved</Text>
                  </View>
                  <Text style={{ fontSize: 17, color: c.blue }}>
                    {l.total_points} pts
                  </Text>
                </View>
              ))}
              {button(error ? 'Retry' : 'Refresh', leaderboard)}
            </View>
          )}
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
