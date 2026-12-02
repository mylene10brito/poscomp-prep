import { useState, useCallback } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  ActivityIndicator, Alert, LayoutAnimation, Platform, UIManager 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useAuth } from '../controllers/AuthContext';
import { getAllQuestions, getQuestionsForExamSimulation } from '../services/database';
import { COLORS } from '../styles/colors';

// Habilita animações no Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function ExamSimulationSetup({ navigation }: any) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const [mode, setMode] = useState<'free' | 'topic' | 'year' | 'mixed' | 'structure'>('free');
  const [selectedFilter, setSelectedFilter] = useState<any>(null);
  const [totalQuestions, setTotalQuestions] = useState(15);
  const [timeLimit, setTimeLimit] = useState(30);

  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [availableTopics, setAvailableTopics] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      const loadFilters = async () => {
        if (!user?.id) return;
        try {
          const all = await getAllQuestions();
          setAvailableYears(Array.from(new Set(all.map(q => q.year))).sort((a, b) => b - a));
          setAvailableTopics(Array.from(new Set(all.map(q => q.topic))).sort());
        } catch (error) {
          console.error("Erro ao carregar filtros:", error);
        } finally {
          setLoading(false);
        }
      };
      loadFilters();
    }, [user?.id])
  );

  const handleModeChange = (newMode: any) => {
    Haptics.selectionAsync();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode(newMode);
    setSelectedFilter(null);
  };

  const handleSelectFilter = (value: any) => {
    Haptics.selectionAsync();
    setSelectedFilter(value);
  };

  const handleStart = async () => {
    if (!user?.id) return;
    
    if ((mode === 'topic' || mode === 'year') && !selectedFilter) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return Alert.alert('Atenção', 'Selecione uma opção para continuar.');
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setStarting(true);
      
      const questions = await getQuestionsForExamSimulation(
        user.id,
        mode,
        selectedFilter,
        totalQuestions
      );

      if (questions.length === 0) {
        setStarting(false);
        return Alert.alert('Aviso', 'Não há questões suficientes para esta configuração.');
      }

      if (questions.length < totalQuestions) {
        Alert.alert(
          'Atenção',
          `Só foi possível carregar ${questions.length} questões (você pediu ${totalQuestions}). Deseja continuar mesmo assim?`,
          [
            { text: 'Cancelar', style: 'cancel', onPress: () => setStarting(false) },
            {
              text: 'Continuar',
              onPress: () => {
                navigation.navigate('ExamSimulationSession', {
                  questions,
                  timeLimit: timeLimit * 60,
                  mode,
                  title: 'Simulação POSCOMP'
                });
              }
            }
          ]
        );
        return;
      }

      navigation.navigate('ExamSimulationSession', {
        questions,
        timeLimit: timeLimit * 60,
        mode,
        title: 'Simulação POSCOMP'
      });
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível iniciar a simulação.');
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Preparando simulação...</Text>
      </View>
    );
  }

  const modes = [
    { id: 'free', label: 'Livre', icon: 'shuffle-outline', desc: 'Aleatórias' },
    { id: 'topic', label: 'Disciplina', icon: 'book-outline', desc: 'Uma matéria' },
    { id: 'year', label: 'Por Ano', icon: 'calendar-outline', desc: 'Ano específico' },
    { id: 'mixed', label: 'Misto', icon: 'layers-outline', desc: 'Anos juntos' },
    { id: 'structure', label: 'Estrutura', icon: 'school-outline', desc: 'Oficial' },
  ];

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerIconBg}>
          <Ionicons name="shield-checkmark" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Simulação POSCOMP</Text>
          <Text style={styles.subtitle}>Configure sua prova cronometrada</Text>
        </View>
      </View>

      {/* PASSO 1: MODO */}
      <Text style={styles.sectionTitle}>1. Escolha o modo</Text>
      <View style={styles.modeGrid}>
        {modes.map(m => {
          const isActive = mode === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              style={[styles.modeCard, isActive && styles.modeCardActive]}
              onPress={() => handleModeChange(m.id)}
              activeOpacity={0.7}
            >
              {isActive && (
                <View style={styles.activeCheck}>
                  <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
                </View>
              )}
              <View style={[styles.modeIconContainer, isActive && { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                <Ionicons
                  name={m.icon as any}
                  size={24}
                  color={isActive ? COLORS.white : COLORS.primary}
                />
              </View>
              <Text style={[styles.modeLabel, isActive && styles.modeLabelActive]}>
                {m.label}
              </Text>
              <Text style={[styles.modeDesc, isActive && styles.modeDescActive]}>
                {m.desc}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* FILTRO CONDICIONAL */}
      {(mode === 'year' || mode === 'topic') && (
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>
            {mode === 'year' ? 'Escolha o ano:' : 'Escolha a matéria:'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
            {(mode === 'year' ? availableYears : availableTopics).map((item: any) => {
              const isActive = selectedFilter === item;
              return (
                <TouchableOpacity
                  key={String(item)}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  onPress={() => handleSelectFilter(item)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.filterChipText, isActive && { color: COLORS.white }]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* PASSO 2: QUANTIDADE */}
      <Text style={styles.sectionTitle}>2. Quantidade de questões</Text>
      <View style={styles.optionsRow}>
        {[5, 10, 15, 20, 30, 50].map(n => {
          const isActive = totalQuestions === n;
          return (
            <TouchableOpacity
              key={n}
              style={[styles.optionBtn, isActive && styles.optionBtnActive]}
              onPress={() => { Haptics.selectionAsync(); setTotalQuestions(n); }}
              activeOpacity={0.7}
            >
              <Text style={[styles.optionText, isActive && { color: COLORS.white }]}>
                {n}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* PASSO 3: TEMPO */}
      <Text style={styles.sectionTitle}>3. Tempo de prova</Text>
      <View style={styles.optionsRow}>
        {[{v:10,l:'10m'}, {v:20,l:'20m'}, {v:30,l:'30m'}, {v:60,l:'1h'}, {v:120,l:'2h'}, {v:240,l:'4h'}].map(t => {
          const isActive = timeLimit === t.v;
          return (
            <TouchableOpacity
              key={t.v}
              style={[styles.optionBtn, isActive && styles.optionBtnActive]}
              onPress={() => { Haptics.selectionAsync(); setTimeLimit(t.v); }}
              activeOpacity={0.7}
            >
              <Text style={[styles.optionText, isActive && { color: COLORS.white }]}>
                {t.l}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* BOTÃO INICIAR */}
      <TouchableOpacity
        style={[styles.btnStart, starting && { opacity: 0.6 }]}
        onPress={handleStart}
        disabled={starting}
        activeOpacity={0.8}
      >
        {starting ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="play" size={22} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.btnStartText}>Iniciar Prova Agora</Text>
          </>
        )}
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 24, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  subtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },

  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 12, marginTop: 8 },

  // Mode Cards
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 20 },
  modeCard: { 
    width: '48%', backgroundColor: COLORS.white, padding: 16, borderRadius: 16, 
    alignItems: 'center', borderWidth: 2, borderColor: COLORS.border, position: 'relative',
    elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2
  },
  modeCardActive: { 
    backgroundColor: COLORS.primary, borderColor: COLORS.primary, elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6
  },
  activeCheck: { position: 'absolute', top: 8, right: 8 },
  modeIconContainer: { width: 48, height: 48, borderRadius: 12, backgroundColor: COLORS.iconBlueBg, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  modeLabel: { fontSize: 14, fontWeight: 'bold', color: COLORS.textDark },
  modeLabelActive: { color: COLORS.white },
  modeDesc: { fontSize: 11, color: COLORS.textLight, textAlign: 'center', marginTop: 4 },
  modeDescActive: { color: '#E0E7FF' },

  // Filter Chips
  filterContainer: { marginBottom: 20, backgroundColor: COLORS.white, padding: 16, borderRadius: 16, elevation: 2 },
  filterLabel: { fontSize: 13, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 12 },
  filterChip: { paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#F3F4F6', borderRadius: 20, marginRight: 10 },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterChipText: { fontSize: 13, fontWeight: 'bold', color: COLORS.textDark },

  // Options
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  optionBtn: { 
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: COLORS.white, 
    borderRadius: 12, borderWidth: 2, borderColor: COLORS.border, 
    minWidth: 64, alignItems: 'center', justifyContent: 'center'
  },
  optionBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionText: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark },

  // Start Button
  btnStart: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, padding: 18, borderRadius: 16, 
    alignItems: 'center', justifyContent: 'center', marginTop: 8, elevation: 6, 
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 8 
  },
  btnStartText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
});