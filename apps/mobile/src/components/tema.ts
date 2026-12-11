import { StyleSheet } from 'react-native';

/** Misma paleta que la web, para que ambas apps se sientan como un solo producto. */
export const colores = {
  fondo: '#f2f4f8',
  tarjeta: '#ffffff',
  texto: '#1c1e24',
  suave: '#667085',
  borde: '#d0d5dd',
  primario: '#2563eb',
  error: '#c62828',
  errorFondo: '#fdecec',
  okFondo: '#e8f5e9',
};

export const comunes = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.tarjeta,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#101828',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  titulo: { fontSize: 24, fontWeight: '700', color: colores.texto, marginBottom: 14 },
  boton: { backgroundColor: colores.primario, borderRadius: 8, paddingVertical: 13, alignItems: 'center' },
  botonDeshabilitado: { opacity: 0.6 },
  botonTexto: { color: '#fff', fontWeight: '700', fontSize: 16 },
  errorGeneral: {
    color: colores.error,
    backgroundColor: colores.errorFondo,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  aviso: { backgroundColor: colores.okFondo, padding: 10, borderRadius: 8, marginBottom: 12, color: colores.texto },
});
