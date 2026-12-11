import { useId, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  etiqueta: string
  valor: string
  onCambio: (valor: string) => void
  /** Mensaje de Zod para este campo; se muestra justo debajo del input. */
  error?: string
}

/** Input accesible con su mensaje de error debajo (enlazado por aria-describedby). */
export function Campo({ etiqueta, valor, onCambio, error, ...resto }: Props) {
  const id = useId()
  const idError = `${id}-error`

  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? idError : undefined}
        {...resto}
      />
      {error && (
        <p id={idError} className="campo-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
