import { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Alert, 
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Switch, LayoutAnimation, UIManager 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../controllers/AuthContext';
import { 
  updateUserProfile, clearUserNotes, updateUserProfileData, getDashboardStats, 
  updateExamDate, toggleNotifications, updateDailyGoal, calculateLevel 
} from '../services/database';
import { Input } from '../components/Input';
import { COLORS } from '../styles/colors';

// Habilita animações de layout no Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function Profile({ navigation }: any) {
  const { user, signOut, updateUser } = useAuth();
  
  const [stats, setStats] = useState({ 
    total: 0, correct: 0, accuracy: 0, favorites: 0, notes: 0, exams: [] as any[],
    xp: 0, streak: 0, dailyGoal: 10, todayQuestions: 0, notificationsEnabled: true
  });
  
  // Estados de Edição
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [course, setCourse] = useState(user?.course || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [examDate, setExamDate] = useState(user?.target_exam_date || '');

  // Estados de Conta
  const [email, setEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState(''); // ✅ Não vem preenchido por segurança
  
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        getDashboardStats(user.id).then(setStats).catch(console.error);
      }
    }, [user?.id])
  );

  // --- SALVAR DADOS PESSOAIS ---
  const handleSaveProfile = async () => {
    if (!name.trim()) return Alert.alert('Atenção', 'O nome não pode ficar vazio.');
    if (examDate && !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
      return Alert.alert('Formato de Data Inválido', 'Use o formato AAAA-MM-DD.');
    }

    try {
      setLoading(true);
      await updateUserProfileData(user.id, { name, course, institution });
      await updateExamDate(user.id, examDate);
      await updateUser({ name, course, institution, target_exam_date: examDate });
      
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsEditingProfile(false);
      Alert.alert('Sucesso', 'Dados atualizados!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar os dados.');
    } finally {
      setLoading(false);
    }
  };

  // --- SALVAR DADOS DE CONTA ---
  const handleSaveAccount = async () => {
    if (!email.trim()) return Alert.alert('Atenção', 'O e-mail não pode ficar vazio.');
    if (newPassword && newPassword.length < 6) return Alert.alert('Atenção', 'A nova senha deve ter pelo menos 6 caracteres.');
    if (email === user?.email && !newPassword) return Alert.alert('Atenção', 'Nenhuma alteração foi feita.');

    try {
      setLoading(true);
      // Se o usuário não digitou nova senha, mantemos a antiga
      const finalPassword = newPassword.trim() ? newPassword.trim() : user?.password;
      
      await updateUserProfile(user.id, email, finalPassword);
      await updateUser({ email, password: finalPassword });
      
      setNewPassword('');
      Alert.alert('Sucesso', 'Dados da conta atualizados!');
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.includes('UNIQUE')) {
        Alert.alert('Erro', 'Este e-mail já está em uso.');
      } else {
        Alert.alert('Erro', 'Não foi possível atualizar a conta.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClearNotes = () => {
    Alert.alert('Apagar Anotações', 'Tem certeza que deseja apagar TODAS as suas anotações?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar Tudo', style: 'destructive', onPress: async () => {
          await clearUserNotes(user.id);
          setStats(prev => ({ ...prev, notes: 0 }));
          Alert.alert('Sucesso', 'Anotações apagadas.');
      }}
    ]);
  };

  const handleToggleNotifications = async (value: boolean) => {
    try {
      setStats(prev => ({ ...prev, notificationsEnabled: value }));
      await toggleNotifications(user.id, value);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível alterar as notificações.');
    }
  };

  const handleUpdateGoal = async (goal: number) => {
    try {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setStats(prev => ({ ...prev, dailyGoal: goal }));
      await updateDailyGoal(user.id, goal);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível alterar a meta.');
    }
  };

  const levelData = calculateLevel(stats.xp || 0);
  const xpPercent = (levelData.xpInCurrentLevel / levelData.xpToNextLevel) * 100;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* ✅ CABEÇALHO AZUL ESTILIZADO */}
        <View style={styles.blueHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{name ? name.charAt(0).toUpperCase() : 'E'}</Text>
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>Nv {levelData.level}</Text>
            </View>
          </View>
          <Text style={styles.headerTitle}>{name || 'Estudante'}</Text>
          <Text style={styles.headerSubtitle}>
            {course || 'Curso não informado'} {institution ? `• ${institution}` : ''}
          </Text>
        </View>

        {/* ✅ CARD DE GAMIFICAÇÃO (SOBREPOSTO) */}
        <View style={styles.gamificationCard}>
          <View style={styles.gamificationRow}>
            <View style={styles.statBox}>
              <Text style={{ fontSize: 24 }}>🔥</Text>
              <Text style={styles.statValue}>{stats.streak}</Text>
              <Text style={styles.statLabel}>Ofensiva</Text>
            </View>
            
            <View style={styles.gamificationDivider} />
            
            <View style={styles.statBox}>
              <Ionicons name="star" size={24} color={COLORS.warning} />
              <Text style={styles.statValue}>{stats.xp}</Text>
              <Text style={styles.statLabel}>XP Total</Text>
            </View>
            
            <View style={styles.gamificationDivider} />
            
            <View style={styles.statBox}>
              <Ionicons name="trophy" size={24} color={COLORS.secondary} />
              <Text style={styles.statValue}>{stats.exams?.length || 0}</Text>
              <Text style={styles.statLabel}>Simulados</Text>
            </View>
          </View>
          
          {/* Barra de XP */}
          <View style={styles.barWrapper}>
            <View style={styles.barHeader}>
              <Text style={styles.barLabel}>Progresso para o Nível {levelData.level + 1}</Text>
              <Text style={styles.barValue}>{levelData.xpInCurrentLevel}/{levelData.xpToNextLevel} XP</Text>
            </View>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${xpPercent}%` }]} />
            </View>
          </View>
        </View>

        {/* CARD DE ESTATÍSTICAS */}
        <View style={styles.statsCard}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Resolvidas</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: COLORS.success }]}>{stats.correct}</Text>
            <Text style={styles.statLabel}>Acertos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.accuracy}%</Text>
            <Text style={styles.statLabel}>Precisão</Text>
          </View>
        </View>

        {/* PREFERÊNCIAS */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="game-controller-outline" size={22} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Preferências</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>🎯 Meta Diária</Text>
              <Text style={styles.settingDesc}>Questões por dia</Text>
            </View>
            <View style={styles.goalSelector}>
              {[5, 10, 15, 20].map(goal => (
                <TouchableOpacity 
                  key={goal} 
                  style={[styles.goalBtn, stats.dailyGoal === goal && styles.goalBtnActive]}
                  onPress={() => handleUpdateGoal(goal)}
                >
                  <Text style={[styles.goalBtnText, stats.dailyGoal === goal && { color: COLORS.white }]}>{goal}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.settingRow, { marginTop: 20 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>🔔 Lembretes</Text>
              <Text style={styles.settingDesc}>Avisos para não perder a ofensiva</Text>
            </View>
            <Switch
              value={stats.notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: '#E5E7EB', true: '#A7F3D0' }}
              thumbColor={stats.notificationsEnabled ? COLORS.success : '#F3F4F6'}
            />
          </View>
        </View>

        {/* DADOS PESSOAIS */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person-circle-outline" size={22} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Dados Pessoais</Text>
            <TouchableOpacity 
              style={styles.editToggleBtn}
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                isEditingProfile ? handleSaveProfile() : setIsEditingProfile(true);
              }}
            >
              {loading ? <ActivityIndicator size="small" color={COLORS.primary} /> : 
                <Text style={[styles.editToggleText, isEditingProfile && { color: COLORS.success }]}>
                  {isEditingProfile ? 'Salvar' : 'Editar'}
                </Text>
              }
            </TouchableOpacity>
          </View>

          {isEditingProfile ? (
            <View style={styles.editForm}>
              <Input label="Nome" value={name} onChangeText={setName} placeholder="Seu nome" />
              <Input label="Curso" value={course} onChangeText={setCourse} placeholder="Ex: Ciência da Computação" />
              <Input label="Instituição" value={institution} onChangeText={setInstitution} placeholder="Ex: UFMG" />
              <Input 
                label="Data da Prova (AAAA-MM-DD)" 
                value={examDate} 
                onChangeText={setExamDate} 
                placeholder="Ex: 2026-10-20" 
              />
            </View>
          ) : (
            <View style={styles.readOnlyContainer}>
              <View style={styles.readOnlyRow}>
                <Text style={styles.readOnlyLabel}>Curso:</Text>
                <Text style={styles.readOnlyValue}>{course || 'Não informado'}</Text>
              </View>
              <View style={styles.readOnlyRow}>
                <Text style={styles.readOnlyLabel}>Instituição:</Text>
                <Text style={styles.readOnlyValue}>{institution || 'Não informado'}</Text>
              </View>
              <View style={styles.readOnlyRow}>
                <Text style={styles.readOnlyLabel}>Data da Prova:</Text>
                <Text style={styles.readOnlyValue}>{examDate || 'Não agendada'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* SEGURANÇA */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="shield-checkmark-outline" size={22} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Segurança</Text>
          </View>
          
          <Input label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Input 
            label="Nova Senha" 
            value={newPassword} 
            onChangeText={setNewPassword} 
            secureTextEntry 
            placeholder="Deixe em branco para não alterar"
          />
          
          <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveAccount} disabled={loading}>
            {loading ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.btnText}>Atualizar Conta</Text>}
          </TouchableOpacity>
        </View>

        {/* AJUDA */}
        <View style={styles.helpSection}>
          <Text style={styles.helpTitle}>💡 Como usar o App</Text>
          <Text style={styles.helpText}>• <Text style={{fontWeight: 'bold'}}>Praticar:</Text> Treine por matéria na tela inicial.</Text>
          <Text style={styles.helpText}>• <Text style={{fontWeight: 'bold'}}>Simulados:</Text> Teste seus conhecimentos com tempo.</Text>
          <Text style={styles.helpText}>• <Text style={{fontWeight: 'bold'}}>Contador:</Text> Agende a data da prova acima.</Text>
        </View>

        {/* ZONA DE PERIGO E LOGOUT */}
        <View style={styles.dangerZone}>
          <TouchableOpacity style={styles.btnDangerOutline} onPress={handleClearNotes}>
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            <Text style={styles.btnDangerText}>Apagar Todas as Anotações</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnAdmin} onPress={() => navigation.navigate('DatabaseViewer')}>
            <Ionicons name="server-outline" size={18} color={COLORS.primary} />
            <Text style={styles.btnAdminText}>Painel Admin (Banco)</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.btnLogout} onPress={signOut}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.white} />
            <Text style={styles.btnLogoutText}>Sair da Conta</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  
  // ✅ NOVO CABEÇALHO AZUL
  blueHeader: { 
    backgroundColor: COLORS.primary, 
    paddingTop: 30, 
    paddingBottom: 40, 
    borderBottomLeftRadius: 30, 
    borderBottomRightRadius: 30,
    alignItems: 'center',
    marginBottom: -30, // Faz o próximo card subir
  },
  avatarContainer: { position: 'relative', marginBottom: 12 },
  avatar: { 
    width: 90, height: 90, borderRadius: 45, 
    backgroundColor: COLORS.white, 
    justifyContent: 'center', alignItems: 'center', 
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)'
  },
  avatarText: { color: COLORS.primary, fontSize: 36, fontWeight: 'bold' },
  levelBadge: { 
    position: 'absolute', bottom: -6, right: -6, 
    backgroundColor: COLORS.warning, borderRadius: 14, 
    paddingHorizontal: 12, paddingVertical: 5, 
    borderWidth: 3, borderColor: COLORS.primary,
    zIndex: 20, elevation: 8,
  },
  levelBadgeText: { color: COLORS.white, fontSize: 12, fontWeight: '900' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.white },
  headerSubtitle: { fontSize: 13, color: '#E0E7FF', marginTop: 4 },

  // ✅ CARD GAMIFICAÇÃO SOBREPOSTO
  gamificationCard: { 
    backgroundColor: COLORS.white, marginHorizontal: 20, borderRadius: 20, padding: 20, 
    elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10,
    marginBottom: 20,
  },
  gamificationRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark },
  statLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '500' },
  gamificationDivider: { width: 1, height: 30, backgroundColor: COLORS.border },
  
  barWrapper: { gap: 8 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontSize: 12, fontWeight: 'bold', color: COLORS.textDark },
  barValue: { fontSize: 11, color: COLORS.textLight },
  barBg: { height: 8, backgroundColor: '#F3F4F6', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },

  // ESTATÍSTICAS NORMAIS
  statsCard: { flexDirection: 'row', backgroundColor: COLORS.white, marginHorizontal: 20, borderRadius: 16, padding: 16, justifyContent: 'space-around', alignItems: 'center', marginBottom: 20, elevation: 2 },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  statDivider: { width: 1, height: 40, backgroundColor: COLORS.border },

  // SEÇÕES
  section: { backgroundColor: COLORS.white, marginHorizontal: 20, padding: 20, borderRadius: 16, marginBottom: 20, elevation: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: 'bold', color: COLORS.textDark, marginLeft: 8 },
  editToggleBtn: { padding: 4 },
  editToggleText: { color: COLORS.primary, fontWeight: 'bold', fontSize: 14 },

  // PREFERÊNCIAS
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.textDark },
  settingDesc: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  goalSelector: { flexDirection: 'row', gap: 6 },
  goalBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  goalBtnActive: { backgroundColor: COLORS.primary },
  goalBtnText: { fontSize: 13, fontWeight: 'bold', color: COLORS.textDark },

  // LEITURA E EDIÇÃO
  editForm: { marginTop: 10 },
  readOnlyContainer: { gap: 12 },
  readOnlyRow: { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F3F4F6', paddingBottom: 8 },
  readOnlyLabel: { fontSize: 13, color: COLORS.textLight },
  readOnlyValue: { fontSize: 13, fontWeight: '500', color: COLORS.textDark },

  btnPrimary: { backgroundColor: COLORS.primary, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  btnText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold' },

  // AJUDA
  helpSection: { backgroundColor: '#E0F2FE', marginHorizontal: 20, padding: 20, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: '#BAE6FD' },
  helpTitle: { fontSize: 15, fontWeight: 'bold', color: '#0369A1', marginBottom: 12 },
  helpText: { fontSize: 13, color: '#0C4A6E', marginBottom: 8, lineHeight: 20 },

  // ZONA DE PERIGO E LOGOUT
  dangerZone: { marginHorizontal: 20, gap: 12 },
  btnDangerOutline: { flexDirection: 'row', backgroundColor: '#FEF2F2', padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FECACA' },
  btnDangerText: { color: COLORS.danger, fontSize: 14, fontWeight: 'bold', marginLeft: 8 },
  
  btnAdmin: { flexDirection: 'row', backgroundColor: COLORS.white, padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: COLORS.border },
  btnAdminText: { color: COLORS.primary, fontSize: 14, fontWeight: 'bold', marginLeft: 8 },

  btnLogout: { flexDirection: 'row', backgroundColor: COLORS.danger, padding: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  btnLogoutText: { color: COLORS.white, fontSize: 15, fontWeight: 'bold', marginLeft: 8 },
});