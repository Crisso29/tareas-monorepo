import { loginSchema, registroSchema, useFormulario, type LoginData, type RegistroData } from '@app/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Campo } from './Campo';
import { colores, comunes } from './tema';

type Modo = 'login' | 'registro';

export interface AuthFormProps {
  onLogin: (datos: LoginData) => Promise<void>;
  /** Devuelve true si Supabase pide confirmar el correo. */
  onRegistro: (datos: RegistroData) => Promise<boolean>;
}

/**
 * TAREA DEL LABORATORIO: formulario de login/registro en el móvil.
 * Importa los MISMOS loginSchema, registroSchema y useFormulario que la web:
 * solo cambia la forma de dibujar (View/TextInput en lugar de div/input).
 */
export function AuthForm({ onLogin, onRegistro }: AuthFormProps) {
  const [modo, setModo] = useState<Modo>('login');
  const [aviso, setAviso] = useState<string | null>(null);

  return (
    <View style={comunes.tarjeta}>
      <Text style={comunes.titulo} accessibilityRole="header">
        {modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
      </Text>

      <View style={estilos.pestanas} accessibilityRole="tablist">
        {(['login', 'registro'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: modo === m }}
            style={[estilos.pestana, modo === m && estilos.pestanaActiva]}
            onPress={() => {
              setModo(m);
              setAviso(null);
            }}
          >
            <Text style={[estilos.pestanaTexto, modo === m && estilos.pestanaTextoActivo]}>
              {m === 'login' ? 'Ingresar' : 'Registrarme'}
            </Text>
          </Pressable>
        ))}
      </View>

      {aviso ? <Text style={comunes.aviso}>{aviso}</Text> : null}

      {modo === 'login' ? (
        <LoginForm onLogin={onLogin} />
      ) : (
        <RegistroForm
          onRegistro={async (datos) => {
            const necesitaConfirmacion = await onRegistro(datos);
            if (necesitaConfirmacion) {
              setAviso(`Te enviamos un correo a ${datos.email}. Confírmalo y luego inicia sesión.`);
              setModo('login');
            }
          }}
        />
      )}
    </View>
  );
}

const LOGIN_INICIAL = { email: '', password: '' };

function LoginForm({ onLogin }: Pick<AuthFormProps, 'onLogin'>) {
  const form = useFormulario(loginSchema, LOGIN_INICIAL);

  return (
    <View>
      <Campo
        etiqueta="Correo electrónico"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        valor={form.valores.email}
        onCambio={(v) => form.cambiar('email', v)}
        error={form.errores.email}
      />
      <Campo
        etiqueta="Contraseña"
        secureTextEntry
        autoComplete="current-password"
        valor={form.valores.password}
        onCambio={(v) => form.cambiar('password', v)}
        error={form.errores.password}
      />
      {form.errorGeneral ? <Text style={comunes.errorGeneral}>{form.errorGeneral}</Text> : null}
      <BotonEnviar texto="Ingresar" enviando={form.enviando} onPress={() => void form.enviar(onLogin)} />
    </View>
  );
}

const REGISTRO_INICIAL = { nombre: '', email: '', password: '', confirmarPassword: '' };

function RegistroForm({ onRegistro }: { onRegistro: (datos: RegistroData) => Promise<void> }) {
  const form = useFormulario(registroSchema, REGISTRO_INICIAL);

  return (
    <View>
      <Campo
        etiqueta="Nombre"
        autoComplete="name"
        valor={form.valores.nombre}
        onCambio={(v) => form.cambiar('nombre', v)}
        error={form.errores.nombre}
      />
      <Campo
        etiqueta="Correo electrónico"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        valor={form.valores.email}
        onCambio={(v) => form.cambiar('email', v)}
        error={form.errores.email}
      />
      <Campo
        etiqueta="Contraseña"
        secureTextEntry
        autoComplete="new-password"
        valor={form.valores.password}
        onCambio={(v) => form.cambiar('password', v)}
        error={form.errores.password}
      />
      <Campo
        etiqueta="Confirmar contraseña"
        secureTextEntry
        autoComplete="new-password"
        valor={form.valores.confirmarPassword}
        onCambio={(v) => form.cambiar('confirmarPassword', v)}
        error={form.errores.confirmarPassword}
      />
      {form.errorGeneral ? <Text style={comunes.errorGeneral}>{form.errorGeneral}</Text> : null}
      <BotonEnviar texto="Crear cuenta" enviando={form.enviando} onPress={() => void form.enviar(onRegistro)} />
    </View>
  );
}

function BotonEnviar({ texto, enviando, onPress }: { texto: string; enviando: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={enviando}
      onPress={onPress}
      style={[comunes.boton, enviando && comunes.botonDeshabilitado]}
    >
      {enviando ? <ActivityIndicator color="#fff" /> : <Text style={comunes.botonTexto}>{texto}</Text>}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pestanas: { flexDirection: 'row', backgroundColor: colores.fondo, borderRadius: 10, padding: 4, marginBottom: 16 },
  pestana: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  pestanaActiva: { backgroundColor: colores.tarjeta, elevation: 1 },
  pestanaTexto: { color: colores.suave, fontSize: 15 },
  pestanaTextoActivo: { color: colores.texto, fontWeight: '700' },
});
