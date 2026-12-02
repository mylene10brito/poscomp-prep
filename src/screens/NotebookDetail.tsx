import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { getQuestionsInNotebook, removeQuestionFromNotebook } from '../services/database';
import { Question } from '../data/questions';
import { COLORS } from '../styles/colors';

export default function NotebookDetail({ route, navigation }: any) {
  const { notebook } = route.params;
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadQuestions = async () => {
    try {
      const data = await getQuestionsInNotebook(notebook.id);
      setQuestions(data);
    } catch (error) {
      console.error("❌ Erro ao carregar questões do caderno:", error);
      Alert.alert('Erro', 'Não foi possível carregar as questões.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadQuestions();
    }, [notebook.id])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadQuestions();
  };

  const handleRemoveQuestion = (questionId: number) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    
    Alert.alert(
      'Remover Questão',
      'Deseja remover esta questão do caderno? (Ela continuará salva no banco de questões do app).',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeQuestionFromNotebook(notebook.id, questionId);
              await loadQuestions();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível remover a questão.');
            }
          }
        }
      ]
    );
  };

  const handlePractice = () => {
    if (questions.length === 0) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    navigation.navigate('PracticeList', {
      filterType: 'notebook',
      customQuestions: questions
    });
  };

  const handleOpenQuestion = (question: Question) => {
    Haptics.selectionAsync();
    navigation.navigate('PracticeDetail', { question });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Abrindo caderno...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      
      {/* CABEÇALHO DO CADERNO */}
      <View style={styles.screenHeader}>
        <View style={styles.headerIconBg}>
          <Ionicons name="folder" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenTitle} numberOfLines={1}>{notebook.title}</Text>
          <Text style={styles.screenSubtitle} numberOfLines={2}>
            {notebook.description || 'Caderno de estudos'}
          </Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeValue}>{questions.length}</Text>
          <Text style={styles.badgeLabel}>questões</Text>
        </View>
      </View>

      {/* BOTÃO DE PRATICAR */}
      {questions.length > 0 && (
        <TouchableOpacity style={styles.btnPractice} onPress={handlePractice} activeOpacity={0.8}>
          <Ionicons name="play-circle" size={22} color={COLORS.white} />
          <Text style={styles.btnPracticeText}>Praticar todas as questões</Text>
        </TouchableOpacity>
      )}

      {/* LISTA DE QUESTÕES */}
      <FlatList
        data={questions}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="documents-outline" size={50} color={COLORS.secondary} />
            </View>
            <Text style={styles.emptyTitle}>Caderno vazio</Text>
            <Text style={styles.emptyText}>
              Vá até a tela de Praticar, abra uma questão e toque no ícone de pasta para adicionar aqui.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <TouchableOpacity 
              style={styles.cardContent}
              onPress={() => handleOpenQuestion(item)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.tag}>
                  <Text style={styles.tagText} numberOfLines={1}>{item.topic}</Text>
                </View>
                <View style={styles.yearBadge}>
                  <Ionicons name="calendar-outline" size={12} color={COLORS.textLight} />
                  <Text style={styles.yearText}>{item.year}</Text>
                </View>
              </View>
              
              <Text style={styles.statement} numberOfLines={3}>
                {item.statement}
              </Text>
            </TouchableOpacity>

            <View style={styles.cardFooter}>
              <TouchableOpacity 
                style={styles.btnRemove} 
                onPress={() => handleRemoveQuestion(item.id)}
                activeOpacity={0.7}
              >
                <Ionicons name="trash" size={16} color={COLORS.danger} />
                <Text style={styles.btnRemoveText}>Remover</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 20 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },

  // Header
  screenHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 20, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  screenTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark },
  screenSubtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  badge: { backgroundColor: COLORS.iconBlueBg, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, alignItems: 'center' },
  badgeValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.iconBlue },
  badgeLabel: { fontSize: 10, color: COLORS.iconBlue, fontWeight: 'bold', textTransform: 'uppercase' },

  // Botão Praticar
  btnPractice: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, padding: 16, borderRadius: 16, 
    alignItems: 'center', justifyContent: 'center', marginBottom: 20, elevation: 4, 
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, gap: 10 
  },
  btnPracticeText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },

  // Cards
  card: { 
    backgroundColor: COLORS.white, borderRadius: 16, marginBottom: 16, elevation: 3, 
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, 
    overflow: 'hidden', borderLeftWidth: 4, borderLeftColor: COLORS.secondary
  },
  cardContent: { padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  tag: { backgroundColor: COLORS.iconBlueBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, maxWidth: '75%' },
  tagText: { fontSize: 11, fontWeight: 'bold', color: COLORS.iconBlue },
  yearBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  yearText: { fontSize: 12, color: COLORS.textLight, fontWeight: 'bold' },
  statement: { fontSize: 15, color: COLORS.textDark, lineHeight: 22 },

  // Rodapé do Card
  cardFooter: { 
    borderTopWidth: 1, borderTopColor: '#F3F4F6', padding: 12, 
    alignItems: 'flex-end', backgroundColor: '#F9FAFB' 
  },
  btnRemove: { 
    flexDirection: 'row', alignItems: 'center', gap: 6, 
    backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 
  },
  btnRemoveText: { fontSize: 12, fontWeight: 'bold', color: COLORS.danger },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { 
    width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.iconBlueBg, 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    elevation: 2, shadowColor: COLORS.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8
  },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, lineHeight: 22 },
});