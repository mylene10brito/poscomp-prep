import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { getAllQuestions } from '../services/database';
import { Question } from '../data/questions';
import { COLORS } from '../styles/colors';

export default function PracticeSelection({ navigation }: any) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState(''); 

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadQuestions = async () => {
        try {
          setLoading(true);
          const data = await getAllQuestions();
          if (isActive) setQuestions(data);
        } catch (error) {
          console.error("❌ Erro ao carregar questões:", error);
          if (isActive) setQuestions([]);
        } finally {
          if (isActive) setLoading(false);
        }
      };

      loadQuestions();
      return () => { isActive = false; };
    }, [])
  );

  const availableYears = Array.from(new Set(questions.map(q => q.year)))
    .sort((a, b) => b - a)
    .map(year => ({
      year,
      count: questions.filter(q => q.year === year).length
    }))
    .filter(item => String(item.year).includes(searchText));

  const availableTopics = Array.from(new Set(questions.map(q => q.topic)))
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map(topic => ({
      topic,
      count: questions.filter(q => q.topic === topic).length
    }))
    .filter(item => item.topic.toLowerCase().includes(searchText.toLowerCase()));

  const handleNavigate = (filterType: 'year' | 'topic' | 'all' | 'mode', value?: string | number) => {
    Haptics.selectionAsync();
    navigation.navigate('PracticeList', { filterType, filterValue: value });
  };

  const getTopicIcon = (topicName: string) => {
    const name = topicName.toLowerCase();
    if (name.includes('matemática') || name.includes('cálculo')) return 'calculator-outline';
    if (name.includes('banco de dados')) return 'server-outline';
    if (name.includes('programação') || name.includes('algoritmo')) return 'code-slash-outline';
    if (name.includes('redes') || name.includes('distribuídos')) return 'wifi-outline';
    if (name.includes('engenharia') || name.includes('software')) return 'construct-outline';
    if (name.includes('inteligência') || name.includes('ia')) return 'hardware-chip-outline';
    return 'book-outline';
  };

  const getTopicColor = (topicName: string) => {
    const name = topicName.toLowerCase();
    if (name.includes('matemática')) return { bg: COLORS.iconPinkBg, color: COLORS.iconPink };
    if (name.includes('banco')) return { bg: COLORS.iconBlueBg, color: COLORS.iconBlue };
    if (name.includes('programação')) return { bg: COLORS.iconYellowBg, color: COLORS.iconYellow };
    if (name.includes('redes')) return { bg: COLORS.iconGreenBg, color: COLORS.iconGreen };
    return { bg: '#F3F4F6', color: COLORS.textLight };
  };

  const studyModes = [
    { id: 'easy', label: 'Fáceis', icon: 'happy-outline', color: COLORS.success, bg: COLORS.successBg },
    { id: 'intermediate', label: 'Médias', icon: 'remove-outline', color: COLORS.warning, bg: COLORS.warningBg },
    { id: 'hard', label: 'Difíceis', icon: 'sad-outline', color: COLORS.danger, bg: COLORS.dangerBg },
    { id: 'never_answered', label: 'Não Vistas', icon: 'eye-off-outline', color: COLORS.secondary, bg: COLORS.iconBlueBg },
    { id: 'high_error', label: 'Maiores Erros', icon: 'warning-outline', color: COLORS.srs, bg: COLORS.srsBg },
    { id: 'random', label: 'Aleatórias', icon: 'shuffle-outline', color: COLORS.textLight, bg: '#F3F4F6' },
  ];

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Preparando seus estudos...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      
      {/* HEADER ACOLHEDOR */}
      <View style={styles.header}>
        <Text style={styles.title}>Área de Estudos 🎯</Text>
        <Text style={styles.subtitle}>Escolha o que você quer praticar hoje</Text>
      </View>

      {/* BARRA DE BUSCA */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textLight} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por ano ou matéria..."
          placeholderTextColor={COLORS.textLight}
          value={searchText}
          onChangeText={setSearchText}
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {/* SEÇÃO: MODOS DE ESTUDO */}
      {searchText === '' && (
        <>
          <Text style={styles.sectionTitle}>Modos Rápidos</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modesScroll}>
            {studyModes.map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={styles.modeCard}
                onPress={() => handleNavigate('mode', mode.id)}
                activeOpacity={0.7}
              >
                <View style={[styles.modeIconBg, { backgroundColor: mode.bg }]}>
                  <Ionicons name={mode.icon as any} size={24} color={mode.color} />
                </View>
                <Text style={styles.modeLabel} numberOfLines={1}>{mode.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}

      {/* BOTÃO PRINCIPAL: TODAS AS QUESTÕES */}
      {searchText === '' && (
        <TouchableOpacity 
          style={styles.heroCard} 
          onPress={() => handleNavigate('all')}
          activeOpacity={0.8}
        >
          <View style={styles.heroIconBg}>
            <Ionicons name="rocket" size={28} color={COLORS.white} />
          </View>
          <View style={styles.heroContent}>
            <View style={styles.heroTitleRow}>
              <Text style={styles.heroTitle}>Modo Livre</Text>
              <View style={styles.heroXpBadge}>
                <Ionicons name="star" size={10} color={COLORS.xpDark} />
                <Text style={styles.heroXpText}>+10 XP</Text>
              </View>
            </View>
            <Text style={styles.heroSubtitle}>{questions.length} questões disponíveis</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={COLORS.white} />
        </TouchableOpacity>
      )}

      {/* SEÇÃO: POR ANO */}
      {availableYears.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Filtrar por Ano</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {availableYears.map(({ year, count }) => (
              <TouchableOpacity 
                key={year} 
                style={styles.yearCard} 
                onPress={() => handleNavigate('year', year)}
                activeOpacity={0.7}
              >
                <View style={styles.yearIconBg}>
                  <Ionicons name="calendar" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.yearText}>POSCOMP</Text>
                <Text style={styles.yearNumber}>{year}</Text>
                <Text style={styles.yearCount}>{count} questões</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      )}

      {/* SEÇÃO: POR MATÉRIA */}
      {availableTopics.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Filtrar por Matéria</Text>
          <View style={styles.topicsGrid}>
            {availableTopics.map(({ topic, count }) => {
              const theme = getTopicColor(topic);
              return (
                <TouchableOpacity 
                  key={topic} 
                  style={styles.topicCard} 
                  onPress={() => handleNavigate('topic', topic)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.topicIconBg, { backgroundColor: theme.bg }]}>
                    <Ionicons name={getTopicIcon(topic) as any} size={20} color={theme.color} />
                  </View>
                  <View style={styles.topicContent}>
                    <Text style={styles.topicText} numberOfLines={2}>{topic}</Text>
                    <Text style={styles.topicCount}>{count} questões</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.border} />
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {/* ESTADO VAZIO DA BUSCA */}
      {searchText !== '' && availableYears.length === 0 && availableTopics.length === 0 && (
        <View style={styles.emptySearch}>
          <View style={styles.emptyIconBg}>
            <Ionicons name="search-outline" size={40} color={COLORS.textLight} />
          </View>
          <Text style={styles.emptyTitle}>Nada encontrado</Text>
          <Text style={styles.emptyText}>Tente buscar por outro termo ou verifique a ortografia.</Text>
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },
  
  header: { marginTop: 20, marginBottom: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: COLORS.textDark },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 6 },

  // Search Bar
  searchContainer: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, 
    borderRadius: 16, paddingHorizontal: 16, height: 54, marginBottom: 24, 
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6 
  },
  searchIcon: { marginRight: 12 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.textDark, height: '100%' },

  // Modos de Estudo
  modesScroll: { marginBottom: 24, overflow: 'visible' },
  modeCard: { 
    width: 90, alignItems: 'center', marginRight: 12, 
    backgroundColor: COLORS.white, paddingVertical: 16, paddingHorizontal: 8,
    borderRadius: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4
  },
  modeIconBg: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  modeLabel: { fontSize: 12, fontWeight: 'bold', color: COLORS.textDark, textAlign: 'center' },

  // Hero Card
  heroCard: { 
    backgroundColor: COLORS.primary, borderRadius: 20, padding: 20, 
    flexDirection: 'row', alignItems: 'center', marginBottom: 30, 
    elevation: 6, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 8 
  },
  heroIconBg: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  heroContent: { flex: 1 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroTitle: { color: COLORS.white, fontSize: 20, fontWeight: 'bold' },
  heroXpBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.xpBg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, gap: 4 },
  heroXpText: { color: COLORS.xpDark, fontSize: 10, fontWeight: 'bold' },
  heroSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 16 },

  // Horizontal Scroll (Anos)
  horizontalScroll: { marginBottom: 30, overflow: 'visible' },
  yearCard: { 
    backgroundColor: COLORS.white, borderRadius: 16, padding: 20, width: 140, marginRight: 12, 
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 6 
  },
  yearIconBg: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.iconBlueBg, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  yearText: { fontSize: 11, color: COLORS.textLight, fontWeight: 'bold', textTransform: 'uppercase' },
  yearNumber: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 4 },
  yearCount: { fontSize: 12, color: COLORS.secondary, fontWeight: 'bold' },

  // Grid (Matérias)
  topicsGrid: { marginBottom: 20 },
  topicCard: { 
    width: '100%', backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 12, 
    flexDirection: 'row', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 
  },
  topicIconBg: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  topicContent: { flex: 1 },
  topicText: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 4 },
  topicCount: { fontSize: 12, color: COLORS.textLight, fontWeight: '500' },

  // Empty State
  emptySearch: { alignItems: 'center', marginTop: 60 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, paddingHorizontal: 20, lineHeight: 20 },
});