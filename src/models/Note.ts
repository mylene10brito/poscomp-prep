// Note.ts (versão "2.0", NÃO mexer agora)
export interface Note {
  id?: number;
  user_id?: number;
  title: string;
  content: string;
  created_at?: string;
}

// Tipo para criação (sem id, sem user_id, sem created_at)
export type CreateNoteInput = Pick<Note, 'title' | 'content'>;

// Tipo para atualização (só title e content)
export type UpdateNoteInput = Pick<Note, 'title' | 'content'>;