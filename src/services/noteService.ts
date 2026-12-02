import { getDB, queueDBTask } from './database';
import { Note } from '../models/Note';

export const noteService = {
  async getNotes(userId: number) {
    return queueDBTask(async () => {
      const db = await getDB();
      const notes = await db.getAllAsync(
        'SELECT * FROM notes WHERE user_id = ? ORDER BY id DESC', 
        [userId]
      ) as Note[];
      
      console.log(`📚 Notas lidas do banco: ${notes.length} anotação(ões) para usuário #${userId}`);
      return notes;
    });
  },
  
  async createNote(userId: number, note: Note) {
    return queueDBTask(async () => {
      const db = await getDB();
      const result: any = await db.runAsync(
        'INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)', 
        [userId, note.title, note.content]
      );
      
      console.log(`📝 NOTA CRIADA: "${note.title}" (ID: ${result.lastInsertRowId}, usuário #${userId})`);
    });
  },
  
  async updateNote(id: number, note: Note) {
    return queueDBTask(async () => {
      const db = await getDB();
      await db.runAsync(
        'UPDATE notes SET title = ?, content = ? WHERE id = ?', 
        [note.title, note.content, id]
      );
      
      console.log(`✏️ NOTA ATUALIZADA: #${id} → "${note.title}"`);
    });
  },
  
  async deleteNote(id: number) {
    return queueDBTask(async () => {
      const db = await getDB();
      await db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
      
      console.log(`🗑️ NOTA EXCLUÍDA: #${id}`);
    });
  }
};