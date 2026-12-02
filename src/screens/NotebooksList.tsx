import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, ActivityIndicator, RefreshControl, LayoutAnimation } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useAuth } from '../controllers/AuthContext';
import { getUserNotebooks, createNotebook, deleteNotebook } from '../services/database';
import { Input } from '../components/Input';
import { COLORS } from '../styles/colors';

export default function NotebooksList({ navigation }: any) {
  const { user } = useAuth();
  const [notebooks, setNotebooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadNotebooks = async () => {
    try {
      if (!user?.id) return;
      const data = await getUserNotebooks(user.id);
      setNotebooks(data);
    } catch (error) {
      console.error("❌ Erro ao carregar cadernos:", error);
      Alert.alert('Erro', 'Não foi possível carregar seus cadernos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNotebooks();
    }, [user?.id])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadNotebooks();
  };

  const handleToggleCreate = () => {
    Haptics.selectionAsync();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsCreating(!isCreating);
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      return Alert.alert('Atenção', 'Dê um nome para o seu caderno.');
    }
    if (!user?.id) return;

    try {
      setSaving(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      await createNotebook(user.id, title.trim(), description.trim());
      
      setTitle('');
      setDescription('');
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsCreating(false);
      await loadNotebooks();
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('✅ Sucesso', 'Caderno criado com sucesso!');
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível criar o caderno.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: number, nome: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    
    Alert.alert(
      'Excluir Caderno',
      `Tem certeza que deseja excluir o caderno "${nome}"? As questões dentro dele não serão apagadas do app.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              await deleteNotebook(id);
              await loadNotebooks();
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível excluir o caderno.');
            }
          }
        }
      ]
    );
  };

  const handleOpenNotebook = (notebook: any) => {
    Haptics.selectionAsync();
    navigation.navigate('NotebookDetail', { notebook });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando seus cadernos...</Text>
      </View>
    );
  }

  // ✅ Cabeçalho (Header + Botão + Formulário)
  const renderHeader = () => (
    <View>
      {/* HEADER DA TELA */}
      <View style={styles.screenHeader}>
        <View style={styles.headerIconBg}>
          <Ionicons name="folder-open" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenTitle}>Meus Cadernos</Text>
          <Text style={styles.screenSubtitle}>Organize seus estudos por tema</Text>
        </View>
        <TouchableOpacity 
          style={[styles.btnNew, isCreating && { backgroundColor: COLORS.danger }]} 
          onPress={handleToggleCreate}
          activeOpacity={0.8}
        >
          <Ionicons name={isCreating ? "close" : "add"} size={24} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* FORMULÁRIO DE CRIAÇÃO */}
      {isCreating && (
        <View style={styles.formContainer}>
          <View style={styles.formHeader}>
            <View style={styles.formIconBg}>
              <Ionicons name="add" size={20} color={COLORS.secondary} />
            </View>
            <Text style={styles.formTitle}>Novo Caderno</Text>
          </View>
          
          <Input 
            label="Nome do Caderno *" 
            placeholder="Ex: Revisão de Grafos" 
            value={title} 
            onChangeText={setTitle} 
          />
          <Input 
            label="Descrição (opcional)" 
            placeholder="Ex: Focar nas questões que errei" 
            value={description} 
            onChangeText={setDescription} 
          />
          <TouchableOpacity 
            style={[styles.btnSave, saving && { opacity: 0.7 }]} 
            onPress={handleCreate} 
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving ? <ActivityIndicator color={COLORS.white} /> : (
              <>
                <Ionicons name="checkmark" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
                <Text style={styles.btnSaveText}>Criar Caderno</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* TÍTULO DA LISTA */}
      {notebooks.length > 0 && (
        <Text style={styles.listTitle}>
          Seus cadernos ({notebooks.length})
        </Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={notebooks}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="folder-open-outline" size={50} color={COLORS.secondary} />
            </View>
            <Text style={styles.emptyTitle}>Nenhum caderno ainda</Text>
            <Text style={styles.emptyText}>
              Crie seu primeiro caderno para agrupar questões por assunto, ano ou dificuldade.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={handleToggleCreate} activeOpacity={0.8}>
              <Ionicons name="add" size={20} color={COLORS.white} style={{ marginRight: 6 }} />
              <Text style={styles.emptyBtnText}>Criar Caderno</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card} 
            onPress={() => handleOpenNotebook(item)}
            activeOpacity={0.8}
          >
            <View style={styles.cardHeader}>
              <View style={styles.iconContainer}>
                <Ionicons name="folder" size={24} color={COLORS.secondary} />
              </View>
              
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                {item.description ? (
                  <Text style={styles.cardDescription} numberOfLines={1}>{item.description}</Text>
                ) : null}
                
                <View style={styles.badgeRow}>
                  <View style={styles.badge}>
                    <Ionicons name="document-text" size={11} color={COLORS.iconBlue} />
                    <Text style={styles.badgeText}>{item.question_count} questões</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity 
                style={styles.btnDelete} 
                onPress={() => handleDelete(item.id, item.title)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.cardFooter}>
              <Text style={styles.cardFooterText}>Abrir caderno</Text>
              <View style={styles.footerArrow}>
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
  btnNew: { 
    width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.secondary, 
    justifyContent: 'center', alignItems: 'center', elevation: 3,
    shadowColor: COLORS.secondary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5
  },

  // Formulário
  formContainer: { 
    backgroundColor: COLORS.white, padding: 20, borderRadius: 20, marginBottom: 24, 
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 
  },
  formHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  formIconBg: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark },
  btnSave: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, padding: 16, borderRadius: 14, 
    alignItems: 'center', justifyContent: 'center', marginTop: 12, elevation: 3,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 6
  },
  btnSaveText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },

  listTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 16 },

  // Cards
  card: { 
    backgroundColor: COLORS.white, borderRadius: 16, marginBottom: 16, elevation: 3, 
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, 
    overflow: 'hidden', borderLeftWidth: 4, borderLeftColor: COLORS.secondary
  },
  cardHeader: { flexDirection: 'row', padding: 16, alignItems: 'flex-start' },
  iconContainer: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark },
  cardDescription: { fontSize: 12, color: COLORS.textLight, marginTop: 4 },
  
  badgeRow: { flexDirection: 'row', marginTop: 10 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.iconBlueBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: 'bold', color: COLORS.iconBlue },

  btnDelete: { padding: 8, marginLeft: 8, backgroundColor: '#FEF2F2', borderRadius: 10 },

  cardFooter: { 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', 
    paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6' 
  },
  cardFooterText: { fontSize: 13, fontWeight: 'bold', color: COLORS.secondary },
  footerArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center' },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  emptyIconBg: { 
    width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.iconBlueBg, 
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
    elevation: 2, shadowColor: COLORS.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8
  },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, marginBottom: 24, lineHeight: 22 },
  emptyBtn: { 
    flexDirection: 'row', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, 
    borderRadius: 16, alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6
  },
  emptyBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
});