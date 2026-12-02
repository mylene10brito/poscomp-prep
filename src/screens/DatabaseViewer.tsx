import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, Text, TouchableOpacity, StyleSheet, ScrollView, 
  Alert, ActivityIndicator, RefreshControl, LayoutAnimation, 
  Platform, TextInput, Keyboard 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { getDB, resetDatabase } from '../services/database';
import { COLORS } from '../styles/colors';

const TABLE_META: Record<string, { icon: string; color: string; bg: string; desc: string }> = {
  users:                  { icon: 'people',        color: '#0284C7', bg: '#E0F2FE', desc: 'Usuários, login e perfil' },
  questions:              { icon: 'book',          color: '#DB2777', bg: '#FCE7F3', desc: 'Banco de questões do POSCOMP' },
  history:                { icon: 'time',          color: '#E11D48', bg: '#FFE4E6', desc: 'Cada tentativa de resposta' },
  favorites:              { icon: 'star',          color: '#059669', bg: '#D1FAE5', desc: 'Questões favoritas por usuário' },
  exams:                  { icon: 'trophy',        color: '#9333EA', bg: '#F3E8FF', desc: 'Resultados de simulados' },
  notes:                  { icon: 'document-text', color: '#D97706', bg: '#FEF3C7', desc: 'Anotações livres' },
  review_queue:           { icon: 'repeat',        color: '#7C3AED', bg: '#EDE9FE', desc: 'Fila de revisão espaçada (SRS)' },
  notebooks:              { icon: 'folder',        color: '#EA580C', bg: '#FFEDD5', desc: 'Cadernos personalizados' },
  notebook_questions:     { icon: 'link',          color: '#0891B2', bg: '#CFFAFE', desc: 'Relação caderno ↔ questão' },
  study_plan_preferences: { icon: 'settings',      color: '#475569', bg: '#F1F5F9', desc: 'Preferências do plano de estudos' },
  study_plan_tasks:       { icon: 'calendar',      color: '#4F46E5', bg: '#E0E7FF', desc: 'Tarefas do cronograma' },
};

interface TableInfo {
  name: string;
  sql: string;
  count: number;
}

interface TableDetails {
  columns: any[];
  sample: any[];
}

export function DatabaseViewer() {
  const [dbInfo, setDbInfo] = useState<any>(null);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [indices, setIndices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedTable, setExpandedTable] = useState<string | null>(null);
  
  // ✅ Melhoria 1: Cache de detalhes (Lazy Loading) e Busca
  const [tableDetails, setTableDetails] = useState<Record<string, TableDetails>>({});
  const [loadingDetails, setLoadingDetails] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const isLoadingRef = useRef(false);

  const loadAll = async () => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;
    try {
      const db = await getDB();

      // 1) INFORMAÇÕES DO BANCO
      const pageCount: any = await db.getFirstAsync('PRAGMA page_count');
      const pageSize: any = await db.getFirstAsync('PRAGMA page_size');
      const journalMode: any = await db.getFirstAsync('PRAGMA journal_mode');
      const foreignKeys: any = await db.getFirstAsync('PRAGMA foreign_keys');

      setDbInfo({
        sizeBytes: (pageCount?.page_count || 0) * (pageSize?.page_size || 4096),
        pageCount: pageCount?.page_count || 0,
        pageSize: pageSize?.page_size || 0,
        journalMode: (journalMode?.journal_mode || 'unknown').toString().toUpperCase(),
        foreignKeys: foreignKeys?.foreign_keys || 0,
      });

      // 2) APENAS METADADOS BÁSICOS DAS TABELAS (Rápido)
      const tablesMeta: any[] = await db.getAllAsync(
        `SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`
      );

      const tablesWithCounts = await Promise.all(
        tablesMeta.map(async (t) => {
          const countRow: any = await db.getFirstAsync(`SELECT COUNT(*) as c FROM "${t.name}"`);
          return { name: t.name, sql: t.sql, count: countRow?.c || 0 };
        })
      );
      setTables(tablesWithCounts);

      // 3) ÍNDICES
      const idxs: any[] = await db.getAllAsync(
        `SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'`
      );
      setIndices(idxs);

    } catch (error) {
      console.error('❌ Erro ao ler banco:', error);
      Alert.alert('Erro', 'Não foi possível ler o banco.');
    } finally {
      setLoading(false);
      setRefreshing(false);
      isLoadingRef.current = false;
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    setTableDetails({}); // Limpa cache
    loadAll();
  };

  // ✅ Melhoria 2: Lazy loading das colunas e amostras ao expandir
  const toggleExpand = async (tableName: string) => {
    Keyboard.dismiss();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    
    if (expandedTable === tableName) {
      setExpandedTable(null);
      return;
    }
    
    setExpandedTable(tableName);

    // Se já buscou os detalhes antes, não busca de novo
    if (tableDetails[tableName]) return;

    try {
      setLoadingDetails(tableName);
      const db = await getDB();
      
      const columns: any[] = await db.getAllAsync(`PRAGMA table_info("${tableName}")`);
      const sample: any[] = await db.getAllAsync(`SELECT * FROM "${tableName}" LIMIT 5`);
      
      setTableDetails(prev => ({
        ...prev,
        [tableName]: { columns, sample }
      }));
    } catch (error) {
      console.error(`Erro ao buscar detalhes de ${tableName}:`, error);
    } finally {
      setLoadingDetails(null);
    }
  };

  const handleReset = () => {
    Alert.alert(
      '⚠️ RESETAR BANCO DE DADOS',
      'Isso vai APAGAR todos os dados.\n\nAs questões do POSCOMP serão REINSERIDAS.\n\nContinuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sim, resetar tudo',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await resetDatabase();
              setTableDetails({}); // Limpa cache
              await loadAll();
              Alert.alert('✅ Banco Resetado', 'O app voltou ao estado de fábrica.');
            } catch {
              Alert.alert('Erro', 'Não foi possível resetar o banco.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const formatCell = (colName: string, value: any) => {
    if (value === null || value === undefined) return 'NULL';
    if (colName.toLowerCase().includes('password')) return '••••••';
    const str = String(value);
    if (str.length > 40) return str.substring(0, 40) + '…';
    return str;
  };

  // ✅ Melhoria 3: Copiar DDL para a área de transferência
  const copyToClipboard = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copiado!', `${label} copiado para a área de transferência.`);
  };

  // Filtro de busca
  const filteredTables = tables.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Lendo todas as tabelas do SQLite...</Text>
      </View>
    );
  }

  const totalRecords = tables.reduce((sum, t) => sum + t.count, 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerIconBg}>
          <Ionicons name="server" size={28} color={COLORS.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Painel do Banco</Text>
          <Text style={styles.subtitle}>Inspeção completa do SQLite</Text>
        </View>
      </View>

      {/* INFO CARD */}
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoValue}>{tables.length}</Text>
            <Text style={styles.infoLabel}>Tabelas</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Text style={styles.infoValue}>{indices.length}</Text>
            <Text style={styles.infoLabel}>Índices</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Text style={styles.infoValue}>{totalRecords}</Text>
            <Text style={styles.infoLabel}>Registros</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Text style={styles.infoValue}>{formatBytes(dbInfo?.sizeBytes || 0)}</Text>
            <Text style={styles.infoLabel}>Tamanho</Text>
          </View>
        </View>

        <View style={styles.badgesRow}>
          <View style={styles.badge}>
            <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
            <Text style={styles.badgeText}>{dbInfo?.journalMode}</Text>
          </View>
          <View style={styles.badge}>
            <Ionicons name={dbInfo?.foreignKeys ? 'link' : 'unlink'} size={12} color={dbInfo?.foreignKeys ? COLORS.success : COLORS.textLight} />
            <Text style={styles.badgeText}>FK {dbInfo?.foreignKeys ? 'ON' : 'OFF'}</Text>
          </View>
          <View style={styles.badge}>
            <Ionicons name="document" size={12} color={COLORS.primary} />
            <Text style={styles.badgeText}>{dbInfo?.pageCount} páginas</Text>
          </View>
        </View>
      </View>

      {/* AÇÕES E BUSCA */}
      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.button} onPress={handleRefresh} activeOpacity={0.8}>
          <Ionicons name="refresh" size={18} color={COLORS.white} />
          <Text style={styles.buttonText}>Atualizar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.resetButton]} onPress={handleReset} activeOpacity={0.8}>
          <Ionicons name="trash" size={18} color={COLORS.white} />
          <Text style={styles.buttonText}>Resetar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textLight} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar tabela..."
          placeholderTextColor={COLORS.textLight}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery !== '' && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {/* LISTA DE TABELAS */}
      <Text style={styles.sectionTitle}>Tabelas ({filteredTables.length})</Text>
      
      {filteredTables.length === 0 ? (
        <Text style={styles.emptyText}>Nenhuma tabela encontrada.</Text>
      ) : (
        filteredTables.map((t) => {
          const meta = TABLE_META[t.name] || { icon: 'cube', color: COLORS.textLight, bg: '#F3F4F6', desc: 'Tabela' };
          const isExpanded = expandedTable === t.name;
          const details = tableDetails[t.name];
          const isLoadingThis = loadingDetails === t.name;

          return (
            <View key={t.name} style={styles.tableCard}>
              <TouchableOpacity
                style={styles.tableHeader}
                onPress={() => toggleExpand(t.name)}
                activeOpacity={0.7}
              >
                <View style={[styles.tableIconBg, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon as any} size={20} color={meta.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tableName}>{t.name}</Text>
                  <Text style={styles.tableDesc}>{meta.desc}</Text>
                </View>
                <View style={[styles.countBadge, { backgroundColor: meta.bg }]}>
                  <Text style={[styles.countBadgeText, { color: meta.color }]}>{t.count}</Text>
                </View>
                <Ionicons 
                  name={isExpanded ? 'chevron-up' : 'chevron-down'} 
                  size={18} 
                  color={COLORS.textLight} 
                  style={{ marginLeft: 8 }} 
                />
              </TouchableOpacity>

              {isExpanded && (
                <View style={styles.tableContent}>
                  {isLoadingThis ? (
                    <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 20 }} />
                  ) : details ? (
                    <>
                      {/* COLUNAS */}
                      <Text style={styles.subSection}>Colunas ({details.columns.length})</Text>
                      <View style={styles.columnsList}>
                        {details.columns.map((c: any) => (
                          <View key={c.name} style={styles.columnItem}>
                            <Ionicons name={c.pk ? 'key' : 'ellipse-outline'} size={12} color={c.pk ? COLORS.warning : COLORS.textLight} />
                            <Text style={styles.columnName}>{c.name}</Text>
                            <Text style={styles.columnType}>{c.type || 'ANY'}</Text>
                            {c.notnull ? <Text style={styles.columnFlag}>NOT NULL</Text> : null}
                          </View>
                        ))}
                      </View>

                      {/* DDL */}
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 8 }}>
                        <Text style={[styles.subSection, { marginTop: 0, marginBottom: 0 }]}>DDL</Text>
                        <TouchableOpacity onPress={() => copyToClipboard(t.sql, 'DDL')} style={styles.copyBtn}>
                          <Ionicons name="copy-outline" size={14} color={COLORS.primary} />
                          <Text style={styles.copyText}>Copiar</Text>
                        </TouchableOpacity>
                      </View>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.codeBox}>
                          <Text style={styles.codeText}>{t.sql || '—'}</Text>
                        </View>
                      </ScrollView>

                      {/* AMOSTRA */}
                      <Text style={styles.subSection}>
                        Amostra {t.count > 0 ? `(${Math.min(5, t.count)} de ${t.count})` : ''}
                      </Text>
                      {details.sample.length === 0 ? (
                        <Text style={styles.emptyText}>Tabela vazia.</Text>
                      ) : (
                        details.sample.map((row: any, rowIdx: number) => (
                          <View key={rowIdx} style={styles.sampleRow}>
                            <View style={styles.sampleHeader}>
                              <Ionicons name="document-outline" size={12} color={COLORS.textLight} />
                              <Text style={styles.sampleRowLabel}>Registro #{rowIdx + 1}</Text>
                            </View>
                            {Object.entries(row).map(([k, v]) => (
                              <View key={k} style={styles.kvRow}>
                                <Text style={styles.kvKey}>{k}:</Text>
                                <Text style={styles.kvVal} numberOfLines={2}>{formatCell(k, v)}</Text>
                              </View>
                            ))}
                          </View>
                        ))
                      )}
                    </>
                  ) : null}
                </View>
              )}
            </View>
          );
        })
      )}

      {/* ÍNDICES */}
      {indices.length > 0 && (
        <View style={styles.indicesCard}>
          <Text style={styles.sectionTitle}>Índices ({indices.length})</Text>
          {indices.map((idx) => (
            <View key={idx.name} style={styles.indexItem}>
              <Ionicons name="flash" size={14} color={COLORS.warning} />
              <View style={{ flex: 1 }}>
                <Text style={styles.indexName}>{idx.name}</Text>
                <Text style={styles.indexTable}>na tabela {idx.tbl_name}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* FOOTER */}
      <View style={styles.footer}>
        <Ionicons name="information-circle" size={22} color={COLORS.primary} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.footerText}><Text style={{ fontWeight: 'bold' }}>Arquivo:</Text> poscomp_v7.db</Text>
          <Text style={styles.footerText}><Text style={{ fontWeight: 'bold' }}>Engine:</Text> SQLite (Expo SDK)</Text>
          <Text style={styles.footerText}><Text style={{ fontWeight: 'bold' }}>Concorrência:</Text> Fila serializada (queueDBTask)</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: COLORS.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: 12, color: COLORS.textLight, fontSize: 14, fontWeight: '500' },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  headerIconBg: { width: 50, height: 50, borderRadius: 12, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  title: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark },
  subtitle: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },

  // Info Card
  infoCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, marginBottom: 16, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoItem: { flex: 1, alignItems: 'center' },
  infoValue: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary },
  infoLabel: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  infoDivider: { width: 1, height: 32, backgroundColor: COLORS.border },
  badgesRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F9FAFB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: COLORS.textDark },

  // Actions
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  button: { flex: 1, flexDirection: 'row', backgroundColor: COLORS.primary, padding: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 8 },
  resetButton: { backgroundColor: COLORS.danger },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },

  // ✅ Search Bar
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 12, paddingHorizontal: 16, height: 48, marginBottom: 20, elevation: 2 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.textDark },

  // Section title
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 12, marginTop: 4 },

  // Table Card (Accordion)
  tableCard: { backgroundColor: COLORS.white, borderRadius: 14, marginBottom: 10, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  tableIconBg: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  tableName: { fontSize: 15, fontWeight: 'bold', color: COLORS.textDark, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  tableDesc: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, minWidth: 34, alignItems: 'center' },
  countBadgeText: { fontSize: 13, fontWeight: 'bold' },

  // Conteúdo expandido
  tableContent: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 12 },
  subSection: { fontSize: 12, fontWeight: 'bold', color: COLORS.primary, marginTop: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },

  // ✅ Copy Button
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E0F2FE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  copyText: { fontSize: 10, fontWeight: 'bold', color: COLORS.primary },

  // Colunas
  columnsList: { backgroundColor: '#F9FAFB', borderRadius: 10, padding: 10 },
  columnItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, gap: 6 },
  columnName: { fontSize: 12, fontWeight: 'bold', color: COLORS.textDark, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', flex: 1 },
  columnType: { fontSize: 10, color: COLORS.textLight, fontStyle: 'italic' },
  columnFlag: { fontSize: 9, fontWeight: 'bold', color: COLORS.warning, backgroundColor: '#FEF3C7', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 },

  // DDL Code Box
  codeBox: { backgroundColor: '#1F2937', borderRadius: 10, padding: 12, minWidth: '100%' },
  codeText: { fontSize: 10, color: '#E5E7EB', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', lineHeight: 15 },

  // Amostra de dados
  sampleRow: { backgroundColor: '#F9FAFB', borderRadius: 10, padding: 10, marginBottom: 8 },
  sampleHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  sampleRowLabel: { fontSize: 11, fontWeight: 'bold', color: COLORS.textLight },
  kvRow: { flexDirection: 'row', paddingVertical: 2 },
  kvKey: { fontSize: 11, fontWeight: 'bold', color: COLORS.primary, minWidth: 110, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  kvVal: { flex: 1, fontSize: 11, color: COLORS.textDark },

  // Empty state
  emptyText: { fontSize: 12, color: COLORS.textLight, fontStyle: 'italic', textAlign: 'center', padding: 12 },

  // Índices
  indicesCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginTop: 12, elevation: 2 },
  indexItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  indexName: { fontSize: 12, fontWeight: 'bold', color: COLORS.textDark, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  indexTable: { fontSize: 10, color: COLORS.textLight, marginTop: 2 },

  // Footer
  footer: { flexDirection: 'row', backgroundColor: '#E0F2FE', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#BAE6FD', alignItems: 'center', marginTop: 20 },
  footerText: { fontSize: 11, color: '#0369A1', lineHeight: 17 },
});