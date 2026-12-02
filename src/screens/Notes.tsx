import { useState, useCallback } from 'react';
import { 
  View, Text, TouchableOpacity, Alert, StyleSheet, 
  KeyboardAvoidingView, Platform, ActivityIndicator, 
  RefreshControl, FlatList, LayoutAnimation 
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { noteService } from '../services/noteService';
import { useAuth } from '../controllers/AuthContext';
import { Note } from '../models/Note';
import { Input } from '../components/Input';
import { COLORS } from '../styles/colors';

export default function Notes() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadNotes = async () => {
    try {
      if (!user?.id) return;
      const data = await noteService.getNotes(user.id);
      setNotes(data);
    } catch (error) {
      console.error("❌ Erro ao carregar anotações:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [user?.id])
  );

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('Atenção', 'Preencha o título e o conteúdo.');
      return;
    }

    if (!user?.id) return;

    try {
      setIsSaving(true);
      
      if (editingId) {
        await noteService.updateNote(editingId, { title: title.trim(), content: content.trim() });
      } else {
        await noteService.createNote(user.id, { title: title.trim(), content: content.trim() });
      }
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      
      setTitle(''); setContent(''); setEditingId(null);
      await loadNotes();
    } catch (error) {
      console.error("❌ Erro ao salvar:", error);
      Alert.alert('Erro', 'Houve um problema ao salvar no banco.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (note: Note) => {
    Haptics.selectionAsync();
    setTitle(note.title);
    setContent(note.content);
    setEditingId(note.id!);
  };

  const handleDelete = (id: number) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    
    Alert.alert('Excluir Anotação', 'Tem certeza que deseja apagar esta anotação?', [
      { text: 'Cancelar', style: 'cancel' },
      { 
        text: 'Excluir', 
        style: 'destructive', 
        onPress: async () => {
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            await noteService.deleteNote(id);
            await loadNotes();
          } catch (error) {
            Alert.alert('Erro', 'Não foi possível excluir a anotação.');
          }
        }
      }
    ]);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadNotes();
  };

  const cancelEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTitle(''); setContent(''); setEditingId(null);
  };

  // ✅ Cabeçalho Premium
  const renderHeader = () => (
    <View>
      {/* HEADER DA TELA */}
      <View style={styles.screenHeader}>
        <View style={styles.headerIconBg}>
          <Ionicons name="documents" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenTitle}>Minhas Anotações</Text>
          <Text style={styles.screenSubtitle}>Seus resumos e ideias de estudo</Text>
        </View>
      </View>

      {/* CARD DO FORMULÁRIO */}
      <View style={styles.formContainer}>
        <View style={styles.formHeader}>
          <View style={styles.formIconBg}>
            <Ionicons 
              name={editingId ? "pencil" : "add"} 
              size={20} 
              color={COLORS.secondary} 
            />
          </View>
          <Text style={styles.formTitle}>
            {editingId ? 'Editar Anotação' : 'Nova Anotação'}
          </Text>
        </View>
        
        <Input 
          label="Título" 
          placeholder="Ex: Resumo de Grafos" 
          value={title} 
          onChangeText={setTitle} 
          editable={!isSaving}
        />
        
        <Input 
          label="Conteúdo" 
          placeholder="Escreva seus resumos de estudo aqui..." 
          value={content} 
          onChangeText={setContent} 
          multiline
          numberOfLines={4}
          style={{ height: 100, textAlignVertical: 'top' }}
          editable={!isSaving}
        />

        <View style={styles.formActions}>
          {editingId && (
            <TouchableOpacity style={styles.btnCancel} onPress={cancelEdit} disabled={isSaving}>
              <Text style={styles.btnCancelText}>Cancelar</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            style={[styles.btnSave, isSaving && { opacity: 0.7 }]} 
            onPress={handleSave} 
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark" size={18} color={COLORS.white} style={{ marginRight: 6 }} />
                <Text style={styles.btnSaveText}>{editingId ? 'Salvar' : 'Adicionar'}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* TÍTULO DA LISTA */}
      {notes.length > 0 && (
        <Text style={styles.listTitle}>Suas anotações ({notes.length})</Text>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Carregando suas anotações...</Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="document-text-outline" size={40} color={COLORS.secondary} />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma anotação</Text>
              <Text style={styles.emptyText}>Suas anotações de estudo aparecerão aqui. Comece criando a primeira!</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIconBg}>
                  <Ionicons name="document-text" size={18} color={COLORS.secondary} />
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
              </View>
              
              <Text style={styles.cardContent}>{item.content}</Text>
              
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionBtnEdit} onPress={() => handleEdit(item)} activeOpacity={0.7}>
                  <Ionicons name="pencil" size={16} color={COLORS.secondary} />
                  <Text style={styles.editText}>Editar</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.actionBtnDelete} onPress={() => handleDelete(item.id!)} activeOpacity={0.7}>
                  <Ionicons name="trash" size={16} color={COLORS.danger} />
                  <Text style={styles.deleteText}>Excluir</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  listContent: { paddingHorizontal: 20, paddingBottom: 40 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },
  
  // ✅ Header da tela
  screenHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 20, marginBottom: 24, gap: 16 },
  headerIconBg: { 
    width: 56, height: 56, borderRadius: 16, backgroundColor: COLORS.primary, 
    justifyContent: 'center', alignItems: 'center', elevation: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 
  },
  screenTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.textDark },
  screenSubtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },

  // Form
  formContainer: { backgroundColor: COLORS.white, padding: 20, borderRadius: 20, marginBottom: 24, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8 },
  formHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  formIconBg: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 },
  
  btnSave: { flexDirection: 'row', backgroundColor: COLORS.primary, paddingVertical: 14, paddingHorizontal: 20, borderRadius: 12, flex: 1, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  btnSaveText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  btnCancel: { backgroundColor: '#F3F4F6', paddingVertical: 14, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnCancelText: { color: COLORS.textDark, fontWeight: 'bold', fontSize: 15 },
  
  listTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 16 },

  // Empty State
  emptyContainer: { alignItems: 'center', marginTop: 20, paddingHorizontal: 20 },
  emptyIconBg: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 8 },
  emptyText: { textAlign: 'center', color: COLORS.textLight, lineHeight: 20 },

  // Cards
  card: { 
    backgroundColor: COLORS.white, padding: 20, borderRadius: 16, marginBottom: 12, 
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4,
    borderLeftWidth: 4, borderLeftColor: COLORS.secondary
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cardIconBg: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#E0F2FE', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark, flex: 1 },
  cardContent: { fontSize: 14, color: COLORS.textLight, lineHeight: 22, marginBottom: 20 },
  
  // Botões de Ação Restaurados e Refinados
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 16 },
  actionBtnEdit: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E0F2FE', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  actionBtnDelete: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEE2E2', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  editText: { color: COLORS.secondary, fontWeight: 'bold', fontSize: 13, marginLeft: 6 },
  deleteText: { color: COLORS.danger, fontWeight: 'bold', fontSize: 13, marginLeft: 6 },
});