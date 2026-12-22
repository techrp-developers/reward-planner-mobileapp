const test = require('node:test');
const assert = require('node:assert/strict');

test('Sudoku uses the player account, validates answers and credits a game once', async t => {
  const dbPath = require.resolve('../../../../config/database');
  const notificationPath = require.resolve(
    '../../../common/utils/notification',
  );
  const controllerPath = require.resolve('../controller/sudokuController');
  const paths = [dbPath, notificationPath, controllerPath];
  const saved = paths.map(p => require.cache[p]);
  t.after(() =>
    paths.forEach((p, i) => {
      if (saved[i]) require.cache[p] = saved[i];
      else delete require.cache[p];
    }),
  );
  let game,
    credits = 0,
    notifications = 0;
  const db = {
    getConnection: async () => db,
    beginTransaction() {},
    commit() {},
    rollback() {},
    release() {},
    async execute(sql, args) {
      if (sql.includes('INSERT INTO sudoku_games')) {
        const [user_id, difficulty, puzzle, solution] = args;
        game = { user_id, difficulty, puzzle, solution };
        return [{ insertId: 42 }];
      }
      if (sql.includes('FROM sudoku_games')) {
        assert.match(sql, /user_id\s*=\s*\?/);
        return [args[1] === game.user_id ? [game] : []];
      }
      if (sql.includes('UPDATE sudoku_games'))
        Object.assign(game, { status: 'completed', points_earned: args[1] });
      if (sql.includes('UPDATE sudoku_leaderboard')) credits++;
      return [{}];
    },
  };
  require.cache[dbPath] = { loaded: true, exports: db };
  require.cache[notificationPath] = {
    loaded: true,
    exports: {
      notifyUser() {
        notifications++;
      },
    },
  };
  const controller = require(controllerPath);
  async function call(action, body, user_id = 9) {
    const res = {
      code: 200,
      status(code) {
        this.code = code;
        return this;
      },
      json(data) {
        this.data = data;
      },
    };
    await controller[action]({ user: { user_id, name: 'Player' }, body }, res);
    return res;
  }
  assert.equal((await call('startGame', { difficulty: 'bad' })).code, 400);
  for (const difficulty of ['easy', 'medium', 'hard', 'expert']) {
    const { data } = await call('startGame', { difficulty });
    assert.equal(game.user_id, 9);
    assert.equal(data.solution, undefined);
    assert.equal(data.board.flat().length, 81);
    const index = data.board.flat().indexOf(0);
    assert.equal(
      (await call('hint', { game_id: 42, index })).data.digit,
      Number(game.solution[index]),
    );
  }
  const body = {
    game_id: 42,
    completion_time: 119,
    board: Array.from(game.solution, Number),
  };
  assert.equal((await call('completeGame', body, 10)).code, 404);
  assert.equal(
    (await call('completeGame', { ...body, board: Array(81).fill(1) })).code,
    422,
  );
  assert.equal(credits, 0);
  for (let i = 0; i < 2; i++)
    assert.equal((await call('completeGame', body)).data.points_earned, 12);
  assert.equal(credits, 1);
  assert.equal(notifications, 1);
});
