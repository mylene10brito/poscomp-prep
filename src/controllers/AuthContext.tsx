import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { initDatabase, seedQuestions, getUserById, signInUser, registerUser } from '../services/database'; 
import { COLORS } from '../styles/colors';

interface AuthContextData {
  user: any;
  signIn: (email: string, pass: string) => Promise<void>;
  signUp: (email: string, pass: string, name?: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (newData: Partial<any>) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Inicialização do App (Banco de dados + Sessão salva)
  useEffect(() => {
    const loadApp = async () => {
      try {
        await initDatabase();
        await seedQuestions();

        const userStr = await AsyncStorage.getItem('@user');
        if (userStr) {
          const savedUser = JSON.parse(userStr);
          // ✅ Busca o usuário atualizado no banco (com XP, Streak, etc.)
          const stillExists = await getUserById(savedUser.id);
          
          if (stillExists) {
            setUser(stillExists);
            // Atualiza o cache local com os dados mais recentes
            await AsyncStorage.setItem('@user', JSON.stringify(stillExists));
          } else {
            // Se o usuário foi deletado do banco, limpa a sessão
            await AsyncStorage.removeItem('@user');
          }
        }
      } catch (error) {
        console.error('❌ Erro ao iniciar o app:', error);
      } finally {
        setLoading(false);
      }
    };
    loadApp();
  }, []);

  // Login
  const signIn = async (email: string, pass: string) => {
    const emailLimpo = email.trim().toLowerCase();
    const senhaLimpa = pass.trim();

    if (!emailLimpo || !senhaLimpa) throw new Error('Preencha e-mail e senha.');
    if (!EMAIL_REGEX.test(emailLimpo)) throw new Error('Formato de e-mail inválido.');

    const result = await signInUser(emailLimpo, senhaLimpa);

    if (!result) throw new Error('E-mail ou senha incorretos.');

    setUser(result);
    await AsyncStorage.setItem('@user', JSON.stringify(result));
  };

  // Cadastro
  const signUp = async (email: string, pass: string, name?: string) => {
    const emailLimpo = email.trim().toLowerCase();
    const senhaLimpa = pass.trim();
    const nomeLimpo = name ? name.trim() : null;

    if (!emailLimpo || !senhaLimpa) throw new Error('Preencha e-mail e senha.');
    if (!EMAIL_REGEX.test(emailLimpo)) throw new Error('Formato de e-mail inválido.');
    if (senhaLimpa.length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.');

    try {
      await registerUser(emailLimpo, senhaLimpa, nomeLimpo);
      await signIn(emailLimpo, senhaLimpa); // Loga automaticamente após cadastrar
    } catch (error: any) {
      if (error?.message?.includes('UNIQUE')) throw new Error('Este e-mail já está cadastrado.');
      throw new Error('Erro ao criar conta.');
    }
  };

  // Atualiza os dados do usuário na sessão e no cache (ex: nome, meta, notificações)
  const updateUser = async (newData: Partial<any>) => {
    if (!user) return;
    const updatedUser = { ...user, ...newData };
    setUser(updatedUser);
    await AsyncStorage.setItem('@user', JSON.stringify(updatedUser));
  };

  // Logout
  const signOut = async () => {
    setUser(null);
    await AsyncStorage.removeItem('@user');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando POSCOMP Prep...</Text>
      </View>
    );
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 16, color: COLORS.primary, fontSize: 16, fontWeight: 'bold' }
});

export const useAuth = () => useContext(AuthContext);