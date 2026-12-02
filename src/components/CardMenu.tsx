import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/colors';

interface CardMenuProps {
  title: string;
  subtitle: string;
  icon: any; // Nome do ícone do Ionicons (ex: "book", "star")
  iconBg?: string; // Cor de fundo do ícone (opcional)
  iconColor?: string; // Cor do ícone (opcional)
  onPress: () => void;
}

export function CardMenu({ 
  title, 
  subtitle, 
  icon, 
  iconBg = COLORS.iconBlueBg, 
  iconColor = COLORS.iconBlue, 
  onPress 
}: CardMenuProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      
      {/* Ícone com fundo colorido */}
      <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={24} color={iconColor} />
      </View>
      
      {/* Textos */}
      <View style={styles.textContainer}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      {/* Setinha indicando navegação */}
      <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
      
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    
    // Sombra no padrão do app
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: { flex: 1 },
  title: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: COLORS.textDark, 
    marginBottom: 2 
  },
  subtitle: { 
    fontSize: 13, 
    color: COLORS.textLight 
  },
});