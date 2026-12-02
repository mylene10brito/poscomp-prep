import { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { getAllQuestions, getQuestionsByMode, getQuestionsByYear, getQuestionsByTopic } from '../services/database';
import { Question } from '../data/questions';
import { useAuth } from '../controllers/AuthContext';
import { COLORS } from '../styles/colors';

export default function PracticeList({ route, navigation }: any) {
  const { filterType = 'all', filterValue, customQuestions } = route.params || {};
  const { user } = useAuth();

  const [questions, setQuestions] = useState<Question[]>(customQuestions || []);
  const [loading, setLoading] = useState(!customQuestions);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadQuestions = async () => {
    if (customQuestions) return;

    try {
      setError(null);
      let data: Question[] = [];

      if (filterType === 'mode') {
        if (!user?.id) throw new Error('Usuário não autenticado');
        data = await getQuestionsByMode(user.id, filterValue);
      } else if (filterType === 'year') {
        data = await getQuestionsByYear(Number(filterValue));
      } else if (filterType === 'topic') {
        data = await getQuestionsByTopic(String(filterValue));
      } else {
        data = await getAllQuestions();
      }

      setQuestions(data);
    } catch (err) {
      console.error("❌ Erro ao carregar questões:", err);
      setError("Não foi possível carregar as questões. Tente novamente.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadQuestions();
    }, [filterType, filterValue, customQuestions])
  );

  const handleRefresh = () => {
    if (customQuestions) return;
    setRefreshing(true);
    loadQuestions();
  };

  const getHeaderText = () => {
    if (filterType === 'srs') return 'Revisão Inteligente'; 
    if (filterType === 'notebook') return 'Meu Caderno';
    
    if (filterType === 'mode') {
      const modeNames: any = {
        easy: 'Questões Fáceis',
        intermediate: 'Intermediárias',
        hard: 'Questões Difíceis',
        never_answered: 'Não Respondidas',
        high_error: 'Maiores Erros',
        random: 'Aleatórias'
      };
      return modeNames[filterValue] || 'Modo de Estudo';
    }

    if (filterType === 'year') return `POSCOMP ${filterValue}`;
    if (filterType === 'topic') return filterValue;
    return 'Todas as Questões';
  };

  const handleGoBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const handleOpenQuestion = (item: Question) => {
    Haptics.selectionAsync();
    navigation.navigate('PracticeDetail', { question: item });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Buscando questões...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIconBg}>
          <Ionicons name="warning" size={40} color={COLORS.danger} />
        </View>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadQuestions}>
          <Text style={styles.retryButtonText}>Tentar Novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ✅ Cabeçalho da lista para rolar junto com as questões
  const renderHeader = () => (
    <View style={styles.contextHeader}>
      <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
        <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
      </TouchableOpacity>
      
      <View style={styles.headerTexts}>
        <Text style={styles.contextLabel}>Filtrando por</Text>
        <Text style={styles.contextValue}>{getHeaderText()}</Text>
        <Text style={styles.contextCount}>
          {questions.length} {questions.length === 1 ? 'questão disponível' : 'questões disponíveis'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={questions}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        refreshControl={
          !customQuestions ? (
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="search-outline" size={40} color={COLORS.textLight} />
            </View>
            <Text style={styles.emptyTitle}>Nenhuma questão encontrada</Text>
            <Text style={styles.emptyText}>Você ainda não tem questões que se encaixam neste filtro.</Text>
            <TouchableOpacity style={styles.retryButton} onPress={handleGoBack}>
              <Text style={styles.retryButtonText}>Voltar para o Início</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.8}
            onPress={() => handleOpenQuestion(item)}
          >
            <View style={styles.cardHeader}>
              <View style={styles.tag}>
                <Text style={styles.tagText} numberOfLines={1}>{item.topic}</Text>
              </View>
              
              <View style={styles.cardRightInfo}>
                {item.image_url && (
                  <View style={styles.imageBadge}>
                    <Ionicons name="image" size={12} color={COLORS.primary} />
                  </View>
                )}
                
                <View style={styles.yearBadge}>
                  <Text style={styles.yearText}>{item.year}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.statementPreview} numberOfLines={3}>
              {item.statement}
            </Text>

            <View style={styles.cardFooter}>
              <Text style={styles.readMore}>Responder questão</Text>
              <View style={styles.arrowCircle}>
                <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  
  // ✅ Padding movido para cá para a barra de rolagem ficar na borda
  listContent: { paddingHorizontal: 20, paddingBottom: 30 },
  
  // Loading & Error
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },
  errorIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  errorText: { color: COLORS.textLight, fontSize: 15, textAlign: 'center', marginBottom: 20 },
  
  retryButton: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 10, elevation: 2 },
  retryButtonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },

  // Header Context
  contextHeader: { marginTop: 20, marginBottom: 20, flexDirection: 'row', alignItems: 'flex-start' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', marginRight: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
  headerTexts: { flex: 1 },
  contextLabel: { fontSize: 11, color: COLORS.textLight, textTransform: 'uppercase', fontWeight: 'bold', letterSpacing: 1, marginBottom: 2 },
  contextValue: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  contextCount: { fontSize: 13, color: COLORS.textLight, marginTop: 2, fontWeight: '500' },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, marginBottom: 24, lineHeight: 20 },

  // Cards
  card: { 
    backgroundColor: COLORS.white, 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 16, 
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  
  // ✅ Tag com cor mais viva
  tag: { backgroundColor: COLORS.iconBlueBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, maxWidth: '65%' },
  tagText: { color: COLORS.iconBlue, fontSize: 11, fontWeight: 'bold' },
  
  cardRightInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  
  imageBadge: { backgroundColor: COLORS.iconBlueBg, padding: 6, borderRadius: 8 },
  yearBadge: { backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  yearText: { color: COLORS.textLight, fontSize: 11, fontWeight: 'bold' },

  statementPreview: { fontSize: 15, color: COLORS.textDark, lineHeight: 22, marginBottom: 20 },
  
  // ✅ Footer com botão pill
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 14 },
  readMore: { color: COLORS.secondary, fontSize: 14, fontWeight: 'bold' },
  arrowCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center' }
});