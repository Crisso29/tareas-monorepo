import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colores } from './tema';

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  /** Mensaje de Zod para este campo; se muestra justo debajo del input. */
  error?: string;
};

/** TextInput con etiqueta y su mensaje de error debajo (misma idea que el Campo web). */
export function Campo({ etiqueta, valor, onCambio, error, style, ...resto }: Props) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        value={valor}
        onChangeText={onCambio}
        accessibilityLabel={etiqueta}
        accessibilityHint={error}
        placeholderTextColor={colores.suave}
        style={[estilos.input, error ? estilos.inputConError : null, style]}
        {...resto}
      />
      {error ? (
        <Text style={estilos.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { marginBottom: 14, flexGrow: 1 },
  etiqueta: { fontWeight: '600', fontSize: 14, marginBottom: 6, color: colores.texto },
  input: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fff',
    color: colores.texto,
  },
  inputConError: { borderColor: colores.error, backgroundColor: colores.errorFondo },
  error: { color: colores.error, fontSize: 13, marginTop: 4 },
});
