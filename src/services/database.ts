import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { Question, mockQuestions } from '../data/questions';

export interface DashboardStats {
  total: number;
  correct: number;
  accuracy: number;
  notes: number;
  favorites: number;
  exams: any[];
  xp: number;
  streak: number;
  dailyGoal: number;
  todayQuestions: number;
  notificationsEnabled: boolean;
}

export interface TopicPerformance {
  topic: string;
  score: number;
}

export interface ExamEvolution {
  label: string;
  score: number;
  title: string;
}

export interface DashboardAnalytics {
  totalCorrect: number;
  totalWrong: number;
  examEvolution: ExamEvolution[];
  topicPerformance: TopicPerformance[];
}

export interface EvolutionPeriod {
  total: number;
  accuracy: number;
}

export interface EvolutionStats {
  last7Days: EvolutionPeriod;
  last30Days: EvolutionPeriod;
  allTime: EvolutionPeriod;
}

export interface ErrorAnalysisItem {
  error_reason: string;
  count: number;
}


let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDB = async () => {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('poscomp_v7.db', { useNewConnection: true });
  }
  return dbPromise;
};

const resetDBConnection = async () => {
  try {
    if (dbPromise) {
      const db = await dbPromise;
      await db.closeAsync();
    }
  } catch (e) {}
  dbPromise = null;
};

let dbOperationQueue = Promise.resolve();

export function queueDBTask<T>(task: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    dbOperationQueue = dbOperationQueue.then(async () => {
      try {
        resolve(await task());
      } catch (error: any) {
        if (error?.message?.includes('prepareAsync') || error?.message?.includes('NullPointer')) {
          await resetDBConnection();
        }
        reject(error);
      }
    });
  });
}

const getLocalDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const STUDY_DAYS_MAP: Record<number, number[]> = {
  3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6]
};

const ALLOWED_TABLES = [
  'users', 'questions', 'history', 'favorites', 'exams', 'notes',
  'review_queue', 'notebooks', 'notebook_questions',
  'study_plan_preferences', 'study_plan_tasks'
];

export const calculateLevel = (xp: number) => {
  const level = Math.floor(xp / 100) + 1;
  const xpInCurrentLevel = xp % 100;
  return { level, xpInCurrentLevel, xpToNextLevel: 100 };
};

export const hashPassword = async (password: string) => {
  return await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    password
  );
};

const fixDatabaseTypos = async (db: SQLite.SQLiteDatabase) => {
  try {
    const q16: any = await db.getFirstAsync("SELECT option_2 FROM questions WHERE id = 16");
    
    if (q16 && q16.option_2.startsWith(')')) {
      console.log('🔧 Aplicando patch de correção nos textos das questões...');
      
      await db.runAsync("UPDATE questions SET option_2 = 'Instalar um serviço de detecção de impasses no sistema distribuído e reiniciar os nós que atinjam um impasse' WHERE id = 16");
      await db.runAsync("UPDATE questions SET option_4 = 'Forçar cada nó a obter todos os bloqueios de que necessita no início de sua execução e reiniciar a execução se algum bloqueio não é concedido' WHERE id = 16");
      await db.runAsync("UPDATE questions SET statement = 'O menor número possível de arestas em um grafo conexo com n vértices é:' WHERE id = 17");
      await db.runAsync("UPDATE questions SET statement = 'Considere um grafo G satisfazendo as seguintes propriedades: G é conexo. Se removermos qualquer aresta de G, o grafo obtido é desconexo. Então é correto afirmar que o grafo G é:' WHERE id = 18");
      await db.runAsync("UPDATE questions SET option_4 = 'Nenhuma das anteriores' WHERE id = 18");
      
      console.log('✅ Erros de digitação corrigidos no banco!');
    }
  } catch (error) {
    console.error('❌ Erro ao aplicar patch de correção:', error);
  }
};

// ==========================================
// INICIALIZAÇÃO DO BANCO
// ==========================================
export const initDatabase = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    
    await db.execAsync('PRAGMA journal_mode = WAL;');
    await db.execAsync('PRAGMA foreign_keys = ON;');

    // ============ TABELAS ============
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        email TEXT UNIQUE NOT NULL, 
        password TEXT NOT NULL, 
        name TEXT, 
        course TEXT, 
        institution TEXT, 
        target_exam_date TEXT,
        xp INTEGER DEFAULT 0,
        streak INTEGER DEFAULT 0,
        last_study_date TEXT,
        daily_goal INTEGER DEFAULT 10,
        notifications_enabled INTEGER DEFAULT 1
      );
    `);

    const migrations = [
      `ALTER TABLE users ADD COLUMN xp INTEGER DEFAULT 0;`,
      `ALTER TABLE users ADD COLUMN streak INTEGER DEFAULT 0;`,
      `ALTER TABLE users ADD COLUMN last_study_date TEXT;`,
      `ALTER TABLE users ADD COLUMN daily_goal INTEGER DEFAULT 10;`,
      `ALTER TABLE users ADD COLUMN notifications_enabled INTEGER DEFAULT 1;`
    ];
    for (const query of migrations) {
      try { await db.execAsync(query); } catch (e) {}
    }
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS exams (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        user_id INTEGER NOT NULL, 
        title TEXT, 
        total_questions INTEGER, 
        score INTEGER, 
        time_spent INTEGER, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        user_id INTEGER NOT NULL, 
        title TEXT NOT NULL, 
        content TEXT NOT NULL, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        user_id INTEGER NOT NULL, 
        question_id INTEGER NOT NULL, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP, 
        UNIQUE(user_id, question_id)
      );
    `);
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        user_id INTEGER NOT NULL, 
        question_id INTEGER NOT NULL, 
        is_correct INTEGER NOT NULL, 
        error_reason TEXT, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    try { await db.execAsync(`ALTER TABLE history ADD COLUMN error_reason TEXT;`); } catch (e) {}

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        year INTEGER NOT NULL, 
        topic TEXT NOT NULL, 
        statement TEXT NOT NULL, 
        image_url TEXT, 
        option_0 TEXT NOT NULL, 
        option_1 TEXT NOT NULL, 
        option_2 TEXT NOT NULL, 
        option_3 TEXT NOT NULL, 
        option_4 TEXT, 
        correct_index INTEGER NOT NULL
      );
    `);
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS review_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        user_id INTEGER NOT NULL, 
        question_id INTEGER NOT NULL, 
        box_level INTEGER DEFAULT 1, 
        next_review_date TEXT NOT NULL, 
        times_failed INTEGER DEFAULT 0, 
        UNIQUE(user_id, question_id)
      );
    `);

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS notebooks (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        user_id INTEGER NOT NULL, 
        title TEXT NOT NULL, 
        description TEXT, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS notebook_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        notebook_id INTEGER NOT NULL, 
        question_id INTEGER NOT NULL, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(notebook_id, question_id)
      );
    `);

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS study_plan_preferences (
        user_id INTEGER PRIMARY KEY,
        hours_per_day REAL DEFAULT 2,
        days_per_week INTEGER DEFAULT 5
      );
    `);
    
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS study_plan_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        task_date TEXT NOT NULL,
        topic TEXT NOT NULL,
        target_questions INTEGER DEFAULT 10,
        is_completed INTEGER DEFAULT 0
      );
    `);

    // ============ ÍNDICES ============
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_history_user ON history(user_id);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_history_question ON history(question_id);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_history_created ON history(created_at);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_review_queue_user_date ON review_queue(user_id, next_review_date);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_review_queue_failed ON review_queue(user_id, times_failed);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_questions_year ON questions(year);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_exams_user ON exams(user_id);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_study_tasks_user_date ON study_plan_tasks(user_id, task_date);`);
    await db.execAsync(`CREATE INDEX IF NOT EXISTS idx_notebook_q_notebook ON notebook_questions(notebook_id);`);

    console.log('✅ Banco inicializado (WAL + FK + índices + Gamificação)');
  });
};

export const signInUser = async (email: string, pass: string) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const hashedPassword = await hashPassword(pass);
    return await db.getFirstAsync('SELECT * FROM users WHERE email = ? AND password = ?', [email, hashedPassword]) as any;
  });
};

export const registerUser = async (email: string, pass: string, name: string | null) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const hashedPassword = await hashPassword(pass);
    const result = await db.runAsync('INSERT INTO users (email, password, name) VALUES (?, ?, ?)', [email, hashedPassword, name]);
    console.log(`✅ Usuário criado: ${email} (ID: ${result.lastInsertRowId})`);
    return result;
  });
};

export const getUserById = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getFirstAsync('SELECT * FROM users WHERE id = ?', [userId]) as any;
  });
};

export const checkEmailExists = async (email: string) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const result = await db.getFirstAsync('SELECT id FROM users WHERE email = ?', [email]);
    return !!result;
  });
};

export const verifyUserIdentity = async (email: string, name: string) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const user: any = await db.getFirstAsync('SELECT name FROM users WHERE email = ?', [email]);
    
    if (!user || !user.name) return false;
    
    return user.name.trim().toLowerCase() === name.trim().toLowerCase();
  });
};

export const resetUserPassword = async (email: string, newPassword: string) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const hashedPassword = await hashPassword(newPassword);
    await db.runAsync('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email]);
  });
};

export const updateUserProfile = async (userId: number, newEmail: string, newPassword: string) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const hashedPassword = await hashPassword(newPassword);
    await db.runAsync('UPDATE users SET email = ?, password = ? WHERE id = ?', [newEmail, hashedPassword, userId]);
  });
};

export const updateUserProfileData = async (userId: number, data: { name: string, course: string, institution: string }) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('UPDATE users SET name = ?, course = ?, institution = ? WHERE id = ?', [data.name, data.course, data.institution, userId]);
  });
};

export const updateExamDate = async (userId: number, date: string) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('UPDATE users SET target_exam_date = ? WHERE id = ?', [date, userId]);
  });
};

export const updateDailyGoal = async (userId: number, goal: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('UPDATE users SET daily_goal = ? WHERE id = ?', [goal, userId]);
  });
};

export const toggleNotifications = async (userId: number, enabled: boolean) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('UPDATE users SET notifications_enabled = ? WHERE id = ?', [enabled ? 1 : 0, userId]);
  });
};

export const getDashboardStats = async (userId: number): Promise<DashboardStats> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const history: any[] = await db.getAllAsync('SELECT is_correct, created_at FROM history WHERE user_id = ?', [userId]);
    const total = history.length;
    const correct = history.filter(h => h.is_correct === 1).length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    
    const notes: any[] = await db.getAllAsync('SELECT COUNT(*) as count FROM notes WHERE user_id = ?', [userId]);
    const favorites: any[] = await db.getAllAsync('SELECT COUNT(*) as count FROM favorites WHERE user_id = ?', [userId]);
    const exams: any[] = await db.getAllAsync('SELECT * FROM exams WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    
    const user: any = await db.getFirstAsync('SELECT xp, streak, last_study_date, daily_goal, notifications_enabled FROM users WHERE id = ?', [userId]);
    const today = getLocalDateString();
    const todayQuestions = history.filter((h: any) => {
      if (!h.created_at) return false;
      const localCreated = new Date(h.created_at.replace(' ', 'T') + 'Z');
      return getLocalDateString(localCreated) === today;
    }).length;

    return { 
      total, 
      correct, 
      accuracy, 
      notes: notes[0]?.count ?? 0,
      favorites: favorites[0]?.count ?? 0,
      exams,
      xp: user?.xp || 0,
      streak: user?.streak || 0,
      dailyGoal: user?.daily_goal || 10,
      todayQuestions,
      notificationsEnabled: user?.notifications_enabled === 1
    };
  });
};

export const clearUserNotes = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('DELETE FROM notes WHERE user_id = ?', [userId]);
  });
};

export const getDashboardAnalytics = async (userId: number): Promise<DashboardAnalytics> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const history: any[] = await db.getAllAsync('SELECT is_correct FROM history WHERE user_id = ?', [userId]);
    const totalCorrect = history.filter(h => h.is_correct === 1).length;
    const totalWrong = history.length - totalCorrect;

    const exams: any[] = await db.getAllAsync(
      'SELECT title, score, total_questions, created_at FROM exams WHERE user_id = ? ORDER BY created_at ASC LIMIT 5', 
      [userId]
    );
    
   
    const examEvolution: ExamEvolution[] = exams.map(e => {
      const localDate = new Date(e.created_at.replace(' ', 'T') + 'Z');
      const dateLabel = localDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const timeLabel = localDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      
      return {
        label: `${dateLabel} ${timeLabel}`, 
        score: e.total_questions > 0 ? Math.round((e.score / e.total_questions) * 100) : 0,
        title: e.title
      };
    });

    const topicStats: any[] = await db.getAllAsync(`
      SELECT q.topic, COUNT(h.id) as total, SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) as correct
      FROM history h
      JOIN questions q ON h.question_id = q.id
      WHERE h.user_id = ?
      GROUP BY q.topic
      ORDER BY total DESC
      LIMIT 5
    `, [userId]);

    const topicPerformance: TopicPerformance[] = topicStats.map(t => ({
      topic: t.topic, 
      score: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0
    }));

    return { totalCorrect, totalWrong, examEvolution, topicPerformance };
  });
};

export const getEvolutionStats = async (userId: number): Promise<EvolutionStats | null> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const history: any[] = await db.getAllAsync(
      'SELECT is_correct, created_at FROM history WHERE user_id = ? ORDER BY created_at ASC',
      [userId]
    );

    if (history.length === 0) return null;

    const getStatsFromDaysAgo = (daysAgo: number): EvolutionPeriod => {
      const limitDate = new Date();
      limitDate.setDate(limitDate.getDate() - daysAgo);
      const limitStr = getLocalDateString(limitDate);

      const periodData = history.filter((h: any) => {
        const localCreated = new Date(h.created_at.replace(' ', 'T') + 'Z');
        return getLocalDateString(localCreated) >= limitStr;
      });
      
      const total = periodData.length;
      const correct = periodData.filter((h: any) => h.is_correct === 1).length;
      return {
        total,
        accuracy: total > 0 ? Math.round((correct / total) * 100) : 0
      };
    };

    return {
      last7Days: getStatsFromDaysAgo(7),
      last30Days: getStatsFromDaysAgo(30),
      allTime: {
        total: history.length,
        accuracy: Math.round((history.filter(h => h.is_correct === 1).length / history.length) * 100)
      }
    };
  });
};

export const getErrorAnalysis = async (userId: number): Promise<ErrorAnalysisItem[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT error_reason, COUNT(*) as count 
      FROM history 
      WHERE user_id = ? AND is_correct = 0 AND error_reason IS NOT NULL
      GROUP BY error_reason
      ORDER BY count DESC
    `, [userId]) as ErrorAnalysisItem[];
  });
};

export const getTableCount = async (tableName: string) => {
  return queueDBTask(async () => {
    if (!ALLOWED_TABLES.includes(tableName)) throw new Error(`Tabela não permitida: ${tableName}`);
    const db = await getDB();
    const result: any = await db.getFirstAsync(`SELECT COUNT(*) as total FROM ${tableName}`);
    return result?.total || 0;
  });
};

// ==========================================
// HISTÓRICO / FAVORITOS / SIMULADOS
// ==========================================
export const saveHistory = async (userId: number, questionId: number, isCorrect: boolean, errorReason: string | null = null) => {
  return queueDBTask(async () => {
    const db = await getDB();
    
    await db.runAsync(
      'INSERT INTO history (user_id, question_id, is_correct, error_reason) VALUES (?, ?, ?, ?)', 
      [userId, questionId, isCorrect ? 1 : 0, errorReason]
    );

    const today = getLocalDateString();
    const yesterday = getLocalDateString(new Date(Date.now() - 86400000));
    const user: any = await db.getFirstAsync('SELECT xp, streak, last_study_date FROM users WHERE id = ?', [userId]);

    let newStreak = user?.streak || 0;
    const lastDate = user?.last_study_date;

    if (lastDate !== today) {
      if (lastDate === yesterday) {
        newStreak += 1;
      } else {
        newStreak = 1; 
      }
    }

    const xpGained = isCorrect ? 10 : 2;
    const newXP = (user?.xp || 0) + xpGained;

    await db.runAsync(
      'UPDATE users SET xp = ?, streak = ?, last_study_date = ? WHERE id = ?', 
      [newXP, newStreak, today, userId]
    );

    console.log(`🎮 Gamificação: +${xpGained} XP | Streak: ${newStreak} dias`);
  });
};

export const getUserHistoryWithQuestions = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT h.id as history_id, h.is_correct, h.created_at, q.id as question_id, q.year, q.topic, q.statement, q.image_url, q.correct_index
      FROM history h JOIN questions q ON h.question_id = q.id WHERE h.user_id = ? ORDER BY h.created_at DESC
    `, [userId]) as any[];
  });
};

export const toggleFavorite = async (userId: number, questionId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const existing = await db.getFirstAsync('SELECT * FROM favorites WHERE user_id = ? AND question_id = ?', [userId, questionId]);
    if (existing) {
      await db.runAsync('DELETE FROM favorites WHERE user_id = ? AND question_id = ?', [userId, questionId]);
      return false;
    } else {
      await db.runAsync('INSERT INTO favorites (user_id, question_id) VALUES (?, ?)', [userId, questionId]);
      return true;
    }
  });
};

export const getUserFavoritesWithQuestions = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT f.id as favorite_id, q.id as question_id, q.year, q.topic, q.statement, q.image_url, q.correct_index
      FROM favorites f JOIN questions q ON f.question_id = q.id WHERE f.user_id = ? ORDER BY f.id DESC
    `, [userId]) as any[];
  });
};

export const saveExamResult = async (userId: number, title: string, total: number, score: number, timeSpent: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('INSERT INTO exams (user_id, title, total_questions, score, time_spent) VALUES (?, ?, ?, ?, ?)', [userId, title, total, score, timeSpent]);
  });
};

export const getUserExams = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync('SELECT * FROM exams WHERE user_id = ? ORDER BY created_at DESC', [userId]) as any[];
  });
};

export const isFavorited = async (userId: number, questionId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const result = await db.getFirstAsync('SELECT * FROM favorites WHERE user_id = ? AND question_id = ?', [userId, questionId]);
    return !!result;
  });
};

// ==========================================
// QUESTÕES (CRUD)
// ==========================================
export const getAllQuestions = async (): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const rows: any[] = await db.getAllAsync('SELECT * FROM questions ORDER BY id DESC');
    return rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

export const getQuestionById = async (id: number): Promise<Question | null> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const r: any = await db.getFirstAsync('SELECT * FROM questions WHERE id = ?', [id]);
    if (!r) return null;
    return {
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    } as Question;
  });
};

export const getQuestionsByYear = async (year: number): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const rows: any[] = await db.getAllAsync('SELECT * FROM questions WHERE year = ? ORDER BY id DESC', [year]);
    return rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

export const getQuestionsByTopic = async (topic: string): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const rows: any[] = await db.getAllAsync('SELECT * FROM questions WHERE topic = ? ORDER BY id DESC', [topic]);
    return rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

export const getQuestionsByMode = async (userId: number, mode: string): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    let query = '';
    let params: any[] = [userId];

    switch (mode) {
      case 'never_answered':
        query = `SELECT * FROM questions WHERE id NOT IN (SELECT question_id FROM history WHERE user_id = ?) ORDER BY RANDOM()`;
        break;
      case 'high_error':
        query = `SELECT q.*, SUM(CASE WHEN h.is_correct = 0 THEN 1 ELSE 0 END) as wrong_count FROM questions q JOIN history h ON q.id = h.question_id WHERE h.user_id = ? GROUP BY q.id HAVING wrong_count > 0 ORDER BY wrong_count DESC`;
        break;
      case 'easy':
        query = `SELECT q.* FROM questions q JOIN history h ON q.id = h.question_id WHERE h.user_id = ? GROUP BY q.id HAVING CAST(SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) AS FLOAT) / COUNT(h.id) >= 0.7 ORDER BY RANDOM()`;
        break;
      case 'intermediate':
        query = `SELECT q.* FROM questions q JOIN history h ON q.id = h.question_id WHERE h.user_id = ? GROUP BY q.id HAVING CAST(SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) AS FLOAT) / COUNT(h.id) >= 0.4 AND CAST(SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) AS FLOAT) / COUNT(h.id) < 0.7 ORDER BY RANDOM()`;
        break;
      case 'hard':
        query = `SELECT q.* FROM questions q JOIN history h ON q.id = h.question_id WHERE h.user_id = ? GROUP BY q.id HAVING CAST(SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) AS FLOAT) / COUNT(h.id) < 0.4 ORDER BY RANDOM()`;
        break;
      case 'random':
      default:
        query = 'SELECT * FROM questions ORDER BY RANDOM()';
        params = [];
        break;
    }

    const rows: any[] = await db.getAllAsync(query, params);
    const uniqueRows = Array.from(new Map(rows.map(r => [r.id, r])).values());
    
    return uniqueRows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

export const getQuestionsForExamSimulation = async (
  userId: number,
  mode: 'free' | 'topic' | 'year' | 'mixed' | 'structure',
  filterValue: string | number | null,
  totalQuestions: number
): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    
    const mapRowsToQuestions = (rows: any[]): Question[] => rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    }));

    let finalQuestions: Question[] = [];

    switch (mode) {
      case 'year': {
        const rows: any[] = await db.getAllAsync('SELECT * FROM questions WHERE year = ? ORDER BY RANDOM() LIMIT ?', [filterValue, totalQuestions]);
        finalQuestions = mapRowsToQuestions(rows);
        break;
      }
      case 'topic': {
        const rows: any[] = await db.getAllAsync('SELECT * FROM questions WHERE topic = ? ORDER BY RANDOM() LIMIT ?', [filterValue, totalQuestions]);
        finalQuestions = mapRowsToQuestions(rows);
        break;
      }
      case 'structure': {
        const topics: any[] = await db.getAllAsync('SELECT DISTINCT topic FROM questions');
        const perTopic = Math.ceil(totalQuestions / topics.length);
        
        for (const t of topics) {
          const rows: any[] = await db.getAllAsync('SELECT * FROM questions WHERE topic = ? ORDER BY RANDOM() LIMIT ?', [t.topic, perTopic]);
          finalQuestions = [...finalQuestions, ...mapRowsToQuestions(rows)];
        }
        finalQuestions = finalQuestions.sort(() => Math.random() - 0.5).slice(0, totalQuestions);
        break;
      }
      case 'mixed':
      case 'free':
      default: {
        const rows: any[] = await db.getAllAsync('SELECT * FROM questions ORDER BY RANDOM() LIMIT ?', [totalQuestions]);
        finalQuestions = mapRowsToQuestions(rows);
        break;
      }
    }

    return finalQuestions;
  });
};

// ==========================================
// REVISÃO ESPAÇADA (SRS)
// ==========================================
export const updateSpacedRepetition = async (userId: number, questionId: number, isCorrect: boolean) => {
  return queueDBTask(async () => {
    const db = await getDB();
    const existing: any = await db.getFirstAsync('SELECT * FROM review_queue WHERE user_id = ? AND question_id = ?', [userId, questionId]);
    let newBox = 1;
    let failedCount = 0;
    
    if (existing) {
      failedCount = existing.times_failed;
      if (isCorrect) {
        newBox = Math.min(existing.box_level + 1, 5);
      } else {
        newBox = 1;
        failedCount += 1;
      }
    } else {
      newBox = isCorrect ? 2 : 1;
      failedCount = isCorrect ? 0 : 1;
    }
    
    const daysToAdd = [0, 1, 3, 7, 15, 30][newBox];
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + daysToAdd);
    const nextDateString = getLocalDateString(nextDate);
    
    if (existing) {
      await db.runAsync('UPDATE review_queue SET box_level = ?, next_review_date = ?, times_failed = ? WHERE id = ?', [newBox, nextDateString, failedCount, existing.id]);
    } else {
      await db.runAsync('INSERT INTO review_queue (user_id, question_id, box_level, next_review_date, times_failed) VALUES (?, ?, ?, ?, ?)', [userId, questionId, newBox, nextDateString, failedCount]);
    }
  });
};

export const getQuestionsForToday = async (userId: number): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const today = getLocalDateString();
    const rows: any[] = await db.getAllAsync(`
      SELECT q.*, r.box_level, r.times_failed 
      FROM questions q
      INNER JOIN review_queue r ON q.id = r.question_id
      WHERE r.user_id = ? AND r.next_review_date <= ?
      ORDER BY r.times_failed DESC, r.next_review_date ASC
    `, [userId, today]);
    return rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

export const getHardQuestions = async (userId: number): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const rows: any[] = await db.getAllAsync(`
      SELECT q.*, r.box_level, r.times_failed 
      FROM questions q
      INNER JOIN review_queue r ON q.id = r.question_id
      WHERE r.user_id = ? AND r.times_failed >= 2
      ORDER BY r.times_failed DESC
    `, [userId]);
    return rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

// ==========================================
// MAPA DE CONHECIMENTO
// ==========================================
export const getKnowledgeMapStats = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT q.topic, COUNT(h.id) as total_attempts, SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) as correct_attempts
      FROM history h
      JOIN questions q ON h.question_id = q.id
      WHERE h.user_id = ?
      GROUP BY q.topic
      ORDER BY q.topic ASC
    `, [userId]) as any[];
  });
};

// ==========================================
// CADERNOS PERSONALIZADOS
// ==========================================
export const createNotebook = async (userId: number, title: string, description: string = '') => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('INSERT INTO notebooks (user_id, title, description) VALUES (?, ?, ?)', [userId, title, description]);
  });
};

export const getUserNotebooks = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT n.*, COUNT(nq.id) as question_count 
      FROM notebooks n
      LEFT JOIN notebook_questions nq ON n.id = nq.notebook_id
      WHERE n.user_id = ? 
      GROUP BY n.id 
      ORDER BY n.created_at DESC
    `, [userId]) as any[];
  });
};

export const deleteNotebook = async (notebookId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM notebook_questions WHERE notebook_id = ?', [notebookId]);
      await db.runAsync('DELETE FROM notebooks WHERE id = ?', [notebookId]);
    });
  });
};

export const addQuestionToNotebook = async (notebookId: number, questionId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('INSERT OR IGNORE INTO notebook_questions (notebook_id, question_id) VALUES (?, ?)', [notebookId, questionId]);
  });
};

export const removeQuestionFromNotebook = async (notebookId: number, questionId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('DELETE FROM notebook_questions WHERE notebook_id = ? AND question_id = ?', [notebookId, questionId]);
  });
};

export const getQuestionsInNotebook = async (notebookId: number): Promise<Question[]> => {
  return queueDBTask(async () => {
    const db = await getDB();
    const rows: any[] = await db.getAllAsync(`
      SELECT q.* 
      FROM questions q
      INNER JOIN notebook_questions nq ON q.id = nq.question_id
      WHERE nq.notebook_id = ?
      ORDER BY nq.created_at DESC
    `, [notebookId]);
    return rows.map(r => ({
      id: r.id, year: r.year, topic: r.topic, statement: r.statement, image_url: r.image_url,
      options: [r.option_0, r.option_1, r.option_2, r.option_3, r.option_4].filter(opt => opt !== null && opt !== undefined),
      correctOptionIndex: r.correct_index
    })) as Question[];
  });
};

export const getNotebooksForQuestion = async (userId: number, questionId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT n.id, n.title, 
             (SELECT COUNT(*) FROM notebook_questions nq2 WHERE nq2.notebook_id = n.id AND nq2.question_id = ?) as has_question
      FROM notebooks n
      WHERE n.user_id = ?
    `, [questionId, userId]) as any[];
  });
};

// ==========================================
// PLANO DE ESTUDOS
// ==========================================
export const saveStudyPlanPreferences = async (userId: number, hoursPerDay: number, daysPerWeek: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync(`
      INSERT INTO study_plan_preferences (user_id, hours_per_day, days_per_week) 
      VALUES (?, ?, ?) 
      ON CONFLICT(user_id) DO UPDATE SET hours_per_day = excluded.hours_per_day, days_per_week = excluded.days_per_week
    `, [userId, hoursPerDay, daysPerWeek]);
  });
};

export const getStudyPlanPreferences = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getFirstAsync('SELECT * FROM study_plan_preferences WHERE user_id = ?', [userId]) as any;
  });
};

export const generateStudyPlan = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    
    const user: any = await db.getFirstAsync('SELECT target_exam_date FROM users WHERE id = ?', [userId]);
    const prefs: any = await db.getFirstAsync('SELECT * FROM study_plan_preferences WHERE user_id = ?', [userId]);
    
    if (!user?.target_exam_date) throw new Error('Defina a data da prova no Perfil primeiro.');
    if (!prefs) throw new Error('Defina suas preferências de estudo primeiro.');

    const [examY, examM, examD] = user.target_exam_date.split('-').map(Number);
    const examDate = new Date(examY, examM - 1, examD);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await db.runAsync(`
      DELETE FROM study_plan_tasks 
      WHERE user_id = ? AND is_completed = 0 AND task_date >= date('now', 'localtime')
    `, [userId]);

    const stats: any[] = await db.getAllAsync(`
      SELECT q.topic, COUNT(h.id) as total, SUM(CASE WHEN h.is_correct = 1 THEN 1 ELSE 0 END) as correct
      FROM history h JOIN questions q ON h.question_id = q.id WHERE h.user_id = ? GROUP BY q.topic
    `, [userId]);

    const allTopics: any[] = await db.getAllAsync('SELECT DISTINCT topic FROM questions');
    
    let topics = allTopics.map(t => {
      const stat = stats.find(s => s.topic === t.topic);
      const accuracy = stat && stat.total > 0 ? (stat.correct / stat.total) : 0;
      return { topic: t.topic, accuracy };
    });

    topics.sort((a, b) => a.accuracy - b.accuracy);

    if (topics.length === 0) return;

    let currentDate = new Date(today);
    currentDate.setDate(currentDate.getDate() + 1);
    
    let topicIndex = 0;
    let daysAdded = 0;
    const allowedDays = STUDY_DAYS_MAP[prefs.days_per_week] || [0, 1, 2, 3, 4, 5, 6];

    while (currentDate <= examDate) {
      const dayOfWeek = currentDate.getDay();
      const shouldStudyToday = allowedDays.includes(dayOfWeek);

      if (shouldStudyToday) {
        const dateString = getLocalDateString(currentDate);
        const topicData = topics[topicIndex % topics.length];
        const targetQuestions = Math.round(prefs.hours_per_day * 5); 

        await db.runAsync(`
          INSERT INTO study_plan_tasks (user_id, task_date, topic, target_questions, is_completed)
          VALUES (?, ?, ?, ?, 0)
        `, [userId, dateString, topicData.topic, targetQuestions]);

        topicIndex++;
        daysAdded++;
        if (topicIndex >= topics.length) topicIndex = 0; 
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return daysAdded;
  });
};

export const getStudyPlan = async (userId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync('SELECT * FROM study_plan_tasks WHERE user_id = ? ORDER BY task_date ASC', [userId]) as any[];
  });
};

export const toggleStudyPlanTask = async (taskId: number, isCompleted: boolean) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('UPDATE study_plan_tasks SET is_completed = ? WHERE id = ?', [isCompleted ? 1 : 0, taskId]);
  });
};

export const deleteStudyPlanTask = async (taskId: number) => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.runAsync('DELETE FROM study_plan_tasks WHERE id = ?', [taskId]);
  });
};

export const seedQuestions = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    try {
      const result: any = await db.getFirstAsync('SELECT COUNT(*) as count FROM questions');
      if (result && result.count > 0) {
        await fixDatabaseTypos(db); 
        return;
      }

      await db.withTransactionAsync(async () => {
        for (const q of mockQuestions) {
          await db.runAsync(
            `INSERT INTO questions (year, topic, statement, image_url, option_0, option_1, option_2, option_3, option_4, correct_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [q.year, q.topic, q.statement, q.image_url || null, q.options[0] || '', q.options[1] || '', q.options[2] || '', q.options[3] || '', q.options[4] || null, q.correctOptionIndex]
          );
        }
      });

      await fixDatabaseTypos(db); 
      
    } catch (error) {
      console.error('❌ Erro ao popular o banco:', error);
    }
  });
};

export const getAllUsers = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync('SELECT * FROM users') as any[];
  });
};

export const getTotalQuestions = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    const result: any = await db.getFirstAsync('SELECT COUNT(*) as total FROM questions');
    return result?.total || 0;
  });
};

export const getAllHistory = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync(`
      SELECT h.id, h.is_correct, h.created_at, u.email, q.year 
      FROM history h JOIN users u ON h.user_id = u.id JOIN questions q ON h.question_id = q.id ORDER BY h.created_at DESC
    `) as any[];
  });
};

export const getAllNotes = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync('SELECT * FROM notes ORDER BY id DESC') as any[];
  });
};

export const getAllFavorites = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync('SELECT * FROM favorites ORDER BY id DESC') as any[];
  });
};

export const getAllExams = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    return await db.getAllAsync('SELECT * FROM exams ORDER BY id DESC') as any[];
  });
};

export const resetDatabase = async () => {
  return queueDBTask(async () => {
    const db = await getDB();
    await db.withTransactionAsync(async () => {
      const tables = [
        'history', 'favorites', 'notes', 'users', 'questions', 'exams',
        'review_queue', 'notebooks', 'notebook_questions',
        'study_plan_preferences', 'study_plan_tasks'
      ];
      for (const table of tables) {
        await db.runAsync(`DELETE FROM ${table}`);
      }
      await db.runAsync(`DELETE FROM sqlite_sequence WHERE name IN (${tables.map(() => '?').join(',')})`, tables);
      
      for (const q of mockQuestions) {
        await db.runAsync(
          `INSERT INTO questions (year, topic, statement, image_url, option_0, option_1, option_2, option_3, option_4, correct_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [q.year, q.topic, q.statement, q.image_url || null, q.options[0] || '', q.options[1] || '', q.options[2] || '', q.options[3] || '', q.options[4] || null, q.correctOptionIndex]
        );
      }

      await fixDatabaseTypos(db);
    });
    console.log('✅ Banco resetado!');
  });
};