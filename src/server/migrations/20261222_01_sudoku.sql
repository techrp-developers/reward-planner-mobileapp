CREATE TABLE IF NOT EXISTS sudoku_games (
  game_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  difficulty ENUM('easy','medium','hard','expert') NOT NULL,
  puzzle CHAR(81) NOT NULL,
  solution CHAR(81) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'playing',
  completion_time INT UNSIGNED,
  points_earned INT UNSIGNED DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sudoku_leaderboard (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  username VARCHAR(255) NOT NULL,
  total_points INT UNSIGNED NOT NULL DEFAULT 0,
  total_games INT UNSIGNED NOT NULL DEFAULT 0,
  easy_completed INT UNSIGNED NOT NULL DEFAULT 0,
  medium_completed INT UNSIGNED NOT NULL DEFAULT 0,
  hard_completed INT UNSIGNED NOT NULL DEFAULT 0,
  expert_completed INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;
