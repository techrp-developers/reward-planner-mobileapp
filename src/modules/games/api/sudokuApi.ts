import api from '../../common/auth/api/axios';
import { API_V1_URL } from '../../../config/apiConfig';

export const levels = ['easy', 'medium', 'hard', 'expert'] as const;
export type Level = (typeof levels)[number];
export type Leader = {
  user_id: number;
  username: string;
  total_points: number;
  total_games: number;
} & Record<`${Level}_completed`, number>;

const url = API_V1_URL + '/sudoku';
const options = { timeout: 15000 };

export async function startSudoku(difficulty: Level) {
  const { data } = await api.post<{ game_id: number; board: number[][] }>(
    url + '/start',
    { difficulty },
    options,
  );
  return { id: data.game_id, puzzle: data.board.flat() };
}

export async function sudokuHint(game_id: number, index: number) {
  return (
    await api.post<{ digit: number }>(
      url + '/hint',
      { game_id, index },
      options,
    )
  ).data.digit;
}

export async function completeSudoku(
  game_id: number,
  board: number[],
  completion_time: number,
) {
  return (
    await api.post<{ points_earned: number }>(
      url + '/complete',
      { game_id, board, completion_time },
      options,
    )
  ).data.points_earned;
}

export async function sudokuLeaders() {
  return (
    await api.get<{ leaderboard: Leader[] }>(url + '/leaderboard', options)
  ).data.leaderboard;
}
