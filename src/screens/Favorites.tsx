import { useState, useCallback, useRef } from 'react';
import { 
  View, Text, FlatList, TouchableOpacity, StyleSheet, 
  ActivityIndicator, RefreshControl, Alert 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../controllers/AuthContext';
import { getUserFavoritesWithQuestions, toggleFavorite } from '../services/database';
import { COLORS } from '../styles/colors';

export default function Favorites({ navigation }: any) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const isLoadingRef = useRef(false);

  const loadFavorites = async () => {
    try {
      if (isLoadingRef.current) return;
      isLoadingRef.current = true;

      if (!user?.id) return;
      
      const favs = await getUserFavoritesWithQuestions(user.id);
      setFavorites(favs);
    } catch (error) {
      console.error("❌ Erro ao carregar favoritos:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      isLoadingRef.current = false;
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [user?.id])
  );

  const handleRefresh = () => {
    if (isLoadingRef.current) return;
    setRefreshing(true);
    loadFavorites();
  };

  const handleRemoveFavorite = (questionId: number) => {
    Alert.alert(
      'Remover dos Favoritos',
      'Deseja remover esta questão dos seus favoritos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!user?.id) return;
              await toggleFavorite(user.id, questionId);
              await loadFavorites();
            } catch (error) {
              console.error("❌ Erro ao remover favorito:", error);
              Alert.alert('Erro', 'Não foi possível remover o favorito.');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando favoritos...</Text>
      </View>
    );
  }

  // ✅ Cabeçalho da lista para rolar junto com os cards
  const renderHeader = () => (
    <View>
      <View style={styles.screenHeader}>
        <View style={styles.headerIconBg}>
          <Ionicons name="star" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenTitle}>Questões Favoritas</Text>
          <Text style={styles.screenSubtitle}>Suas questões salvas para revisar</Text>
        </View>
        {favorites.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeValue}>{favorites.length}</Text>
            <Text style={styles.countBadgeLabel}>salvas</Text>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => String(item.favorite_id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="star-outline" size={50} color={COLORS.warning} />
            </View>
            <Text style={styles.emptyTitle}>Nenhum favorito ainda</Text>
            <Text style={styles.emptyText}>
              Ao responder questões, toque na estrela no topo da tela para salvar aqui as questões mais importantes para revisar depois.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => navigation.navigate('PracticeSelection')}
              activeOpacity={0.8}
            >
              <Ionicons name="play" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
              <Text style={styles.retryButtonText}>Praticar Questões</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              navigation.navigate('PracticeDetail', {
                question: {
                  id: item.question_id,
                  year: item.year,
                  topic: item.topic,
                  statement: item.statement,
                  image_url: item.image_url,
                  correctOptionIndex: item.correct_index,
                  options: [], // PracticeDetail buscará as opções no banco
                },
              })
            }
            activeOpacity={0.8}
          >
            <View style={styles.cardHeader}>
              <View style={styles.tag}>
                <Text style={styles.tagText} numberOfLines={1}>{item.topic}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleRemoveFavorite(item.question_id)}
                hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                style={styles.starBtn}
              >
                <Ionicons name="star" size={22} color={COLORS.warning} />
              </TouchableOpacity>
            </View>

            <View style={styles.yearBadge}>
              <Ionicons name="calendar-outline" size={12} color={COLORS.textLight} />
              <Text style={styles.yearText}>POSCOMP {item.year} • Questão #{item.question_id}</Text>
            </View>

            <Text style={styles.statement} numberOfLines={3}>
              {item.statement}
            </Text>

            <View style={styles.cardFooter}>
              <Text style={styles.readMore}>Abrir questão</Text>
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
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },

  // ✅ Header
  screenHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 24, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  screenTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  screenSubtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  countBadge: { backgroundColor: COLORS.iconYellowBg, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, alignItems: 'center' },
  countBadgeValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.iconYellow },
  countBadgeLabel: { fontSize: 10, color: COLORS.iconYellow, fontWeight: 'bold', textTransform: 'uppercase' },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { 
    width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.iconYellowBg, 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    elevation: 2, shadowColor: COLORS.warning, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8
  },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, lineHeight: 22, marginBottom: 24 },
  retryButton: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, 
    borderRadius: 16, alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6
  },
  retryButtonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },

  // Cards
  card: { 
    backgroundColor: COLORS.white, padding: 20, borderRadius: 16, marginBottom: 16, 
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6,
    borderLeftWidth: 4, borderLeftColor: COLORS.warning
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  tag: { backgroundColor: COLORS.iconYellowBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, maxWidth: '75%' },
  tagText: { fontSize: 11, fontWeight: 'bold', color: COLORS.iconYellow },
  starBtn: { padding: 4 },
  
  yearBadge: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  yearText: { fontSize: 12, color: COLORS.textLight, fontWeight: '500', marginLeft: 6 },
  
  statement: { fontSize: 15, color: COLORS.textDark, lineHeight: 22, marginBottom: 16 },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 14 },
  readMore: { color: COLORS.warning, fontSize: 14, fontWeight: 'bold' },
  arrowCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.warning, justifyContent: 'center', alignItems: 'center' }
});