import { useCallback, useState } from 'react';
import type { z } from 'zod';

import { ErrorDeValidacion, validarFormulario, type ErroresDeCampo } from '../validation';

type Valores<S extends z.ZodType<object>> = z.input<S>;
type Campo<S extends z.ZodType<object>> = Extract<keyof Valores<S>, string>;

/**
 * Estado de un formulario validado con Zod, sin ninguna dependencia de la interfaz.
 * La web lo conecta a <input>, el móvil a <TextInput>: la lógica es la misma.
 */
export function useFormulario<S extends z.ZodType<object>>(schema: S, valoresIniciales: Valores<S>) {
  const [valores, setValores] = useState<Valores<S>>(valoresIniciales);
  const [errores, setErrores] = useState<ErroresDeCampo<Valores<S>>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  /** Actualiza un campo y borra su error: el mensaje desaparece al corregirlo. */
  const cambiar = useCallback(<K extends Campo<S>>(campo: K, valor: Valores<S>[K]) => {
    setValores((prev) => ({ ...(prev as object), [campo]: valor }) as Valores<S>);
    setErrores((prev) => {
      if (!(campo in prev)) return prev;
      const { [campo]: _omitido, ...resto } = prev;
      return resto as ErroresDeCampo<Valores<S>>;
    });
    setErrorGeneral(null);
  }, []);

  /**
   * Valida y, si todo está bien, ejecuta `accion` con los datos ya transformados
   * (por ejemplo, correo sin espacios y en minúsculas). Devuelve true si tuvo éxito.
   */
  const enviar = useCallback(
    async (accion: (datos: z.output<S>) => Promise<void>): Promise<boolean> => {
      const resultado = validarFormulario(schema, valores);
      if (!resultado.ok) {
        setErrores(resultado.errores);
        return false;
      }
      setErrores({});
      setErrorGeneral(null);
      setEnviando(true);
      try {
        await accion(resultado.data);
        return true;
      } catch (error) {
        if (error instanceof ErrorDeValidacion) setErrores(error.errores as ErroresDeCampo<Valores<S>>);
        else setErrorGeneral(error instanceof Error ? error.message : 'Ocurrió un error inesperado');
        return false;
      } finally {
        setEnviando(false);
      }
    },
    [schema, valores],
  );

  const reiniciar = useCallback(() => {
    setValores(valoresIniciales);
    setErrores({});
    setErrorGeneral(null);
  }, [valoresIniciales]);

  return { valores, errores, errorGeneral, enviando, cambiar, enviar, reiniciar };
}
