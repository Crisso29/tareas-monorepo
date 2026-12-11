import { cerrarSesion, iniciarSesion, registrarUsuario, useAuth, useTareas } from '@app/shared';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AuthForm } from './src/components/AuthForm';
import { TareasPanel } from './src/components/TareasPanel';
import { colores, comunes } from './src/components/tema';
import { problemasDeConfig, supabase } from './src/lib/supabase';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={estilos.pantalla}>
        <KeyboardAvoidingView style={estilos.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Contenido />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Contenido() {
  const { usuario, nombre, cargando } = useAuth(supabase);
  const tareas = useTareas(supabase, usuario?.id ?? null);

  if (!supabase) return <ConfigFaltante />;
  if (cargando) return <ActivityIndicator style={estilos.pantalla} size="large" />;
  const cliente = supabase;

  if (usuario) {
    return (
      <View style={estilos.contenido}>
        <TareasPanel
          nombre={nombre}
          tareas={tareas.tareas}
          pendientes={tareas.pendientes}
          cargando={tareas.cargando}
          error={tareas.error}
          onAgregar={tareas.agregar}
          onAlternar={tareas.alternar}
          onEliminar={tareas.eliminar}
          onRecargar={tareas.recargar}
          onCerrarSesion={() => void cerrarSesion(cliente)}
        />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <AuthForm
        onLogin={(datos) => iniciarSesion(cliente, datos)}
        onRegistro={async (datos) => (await registrarUsuario(cliente, datos)).necesitaConfirmacion}
      />
    </ScrollView>
  );
}

function ConfigFaltante() {
  return (
    <View style={[estilos.contenido, comunes.tarjeta]}>
      <Text style={comunes.titulo}>Falta configurar Supabase</Text>
      <Text>Copia apps/mobile/.env.example como apps/mobile/.env, completa tus credenciales y reinicia Expo.</Text>
      {problemasDeConfig.map((p) => (
        <Text key={p} style={estilos.problema}>
          • {p}
        </Text>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { flexGrow: 1, padding: 16 },
  problema: { color: colores.error, marginTop: 8 },
});
