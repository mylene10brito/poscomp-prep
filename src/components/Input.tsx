import { useState } from 'react';
import { 
  TextInput, TextInputProps, StyleSheet, View, Text, TextStyle 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/colors';

interface InputProps extends TextInputProps {
  label: string;
  icon?: any; // Ícone opcional (Ionicons)
  error?: string | null; // Mensagem de erro opcional
}

export function Input({ label, icon, error, style, onFocus, onBlur, ...rest }: InputProps) {
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      
      <View style={[
        styles.inputWrapper,
        isFocused && styles.inputWrapperFocused,
        !!error && styles.inputWrapperError,
        rest.multiline && { alignItems: 'flex-start' } // ✅ Alinha ícone no topo se for multiline
      ]}>
        {icon && (
          <Ionicons 
            name={icon} 
            size={20} 
            color={error ? COLORS.danger : isFocused ? COLORS.primary : COLORS.textLight} 
            style={[styles.icon, rest.multiline && { marginTop: 14 }]}
          />
        )}
        
        <TextInput 
          style={[
            styles.input, 
            rest.multiline && { textAlignVertical: 'top', minHeight: 80 },
            style // Mantém estilos customizados (ex: { height: 100 })
          ]}
          placeholderTextColor={COLORS.textLight} 
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest} 
        />
      </View>

      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', marginBottom: 16 },
  
  label: { 
    fontSize: 13, 
    fontWeight: '600', 
    marginBottom: 8, 
    color: COLORS.textDark 
  },
  
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
  },
  inputWrapperFocused: {
    borderColor: COLORS.primary,
    backgroundColor: '#F8FAFC', // Leve tom azulado ao focar
  },
  inputWrapperError: {
    borderColor: COLORS.danger,
  },

  icon: {
    marginRight: 10,
  },

  input: { 
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textDark,
  } as TextStyle,

  errorText: {
    marginTop: 4,
    marginLeft: 4,
    fontSize: 11,
    color: COLORS.danger,
    fontWeight: '600',
  }
});