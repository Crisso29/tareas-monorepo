import { crearTareaSchema, useFormulario, type Tarea } from '@app/shared';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Campo } from './Campo';
import { colores, comunes } from './tema';

export interface TareasPanelProps {
  nombre: string;
  tareas: Tarea[];
  pendientes: number;
  cargando: boolean;
  error: string | null;
  onAgregar: (titulo: string) => Promise<void>;
  onAlternar: (tarea: Tarea) => Promise<void>;
  onEliminar: (id: string) => Promise<void>;
  onRecargar: () => Promise<void>;
  onCerrarSesion: () => void;
}

const NUEVA_TAREA = { titulo: '' };

export function TareasPanel(props: TareasPanelProps) {
  const form = useFormulario(crearTareaSchema, NUEVA_TAREA);

  const agregar = async () => {
    const ok = await form.enviar(({ titulo }) => props.onAgregar(titulo));
    if (ok) form.reiniciar();
  };

  return (
    <View style={[comunes.tarjeta, estilos.panel]}>
      <View style={estilos.encabezado}>
        <View style={estilos.flex}>
          <Text style={[comunes.titulo, estilos.sinMargen]} accessibilityRole="header">
            Mis Tareas (Móvil)
          </Text>
          <Text style={estilos.subtitulo}>
            Hola, {props.nombre} · {props.pendientes} pendiente{props.pendientes === 1 ? '' : 's'}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={props.onCerrarSesion} style={estilos.salir}>
          <Text style={estilos.salirTexto}>Salir</Text>
        </Pressable>
      </View>

      <View style={estilos.fila}>
        <View style={estilos.flex}>
          <Campo
            etiqueta="Nueva tarea"
            placeholder="¿Qué tienes que hacer?"
            returnKeyType="done"
            onSubmitEditing={() => void agregar()}
            valor={form.valores.titulo}
            onCambio={(v) => form.cambiar('titulo', v)}
            error={form.errores.titulo ?? form.errorGeneral ?? undefined}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={form.enviando}
          onPress={() => void agregar()}
          style={[comunes.boton, estilos.agregar, form.enviando && comunes.botonDeshabilitado]}
        >
          <Text style={comunes.botonTexto}>Agregar</Text>
        </Pressable>
      </View>

      {props.error ? <Text style={comunes.errorGeneral}>{props.error}</Text> : null}

      <FlatList
        data={props.tareas}
        keyExtractor={(t) => t.id}
        refreshControl={<RefreshControl refreshing={props.cargando} onRefresh={() => void props.onRecargar()} />}
        ListEmptyComponent={
          props.cargando ? undefined : <Text style={estilos.vacio}>Aún no tienes tareas. ¡Agrega la primera!</Text>
        }
        renderItem={({ item }) => (
          <View style={estilos.item}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.completada }}
              accessibilityLabel={item.titulo}
              onPress={() => void props.onAlternar(item)}
              style={estilos.itemTocable}
            >
              <View style={[estilos.check, item.completada && estilos.checkActivo]} />
              <Text style={[estilos.itemTexto, item.completada && estilos.itemHecho]}>{item.titulo}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${item.titulo}`}
              hitSlop={10}
              onPress={() => void props.onEliminar(item.id)}
            >
              <Text style={estilos.eliminar}>✕</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  panel: { flex: 1 },
  flex: { flex: 1 },
  sinMargen: { marginBottom: 2 },
  encabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16 },
  subtitulo: { color: colores.suave },
  salir: { borderWidth: 1, borderColor: colores.borde, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  salirTexto: { fontWeight: '600', color: colores.texto },
  fila: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  agregar: { marginTop: 26, paddingHorizontal: 14 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colores.fondo,
  },
  itemTocable: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colores.primario },
  checkActivo: { backgroundColor: colores.primario },
  itemTexto: { fontSize: 16, color: colores.texto, flexShrink: 1 },
  itemHecho: { textDecorationLine: 'line-through', color: colores.suave },
  eliminar: { color: colores.suave, fontSize: 18, paddingHorizontal: 6 },
  vacio: { textAlign: 'center', color: colores.suave, paddingVertical: 24 },
});
