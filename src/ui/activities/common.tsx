import type { ReactNode } from 'react';
import type { ModuleDef } from '../../core/types';

export type Mode = ModuleDef['mode'];

export interface ActProps<T> {
  act: T;
  mode: Mode;
  /** la actividad ya terminó (correcta, registrada o con solución revelada) */
  locked: boolean;
  /** mostrar la solución */
  revealed: boolean;
  /** mostrar marcas de acierto/error (no en diagnóstico) */
  showMarks: boolean;
  submit: (ok: boolean, feedback: string) => void;
  warn: (msg: string) => void;
}

export function Reading({ title, text }: { title?: string; text: string }) {
  return (
    <div className="reading text-[1.02rem]">
      {title && <div className="mb-1 text-xs font-bold uppercase tracking-wider opacity-70">{title}</div>}
      {text.split(/\n\s*\n/).map((para, i) => (
        <p key={i} className="read-p">{para}</p>
      ))}
    </div>
  );
}

export function CheckButton({
  onClick,
  disabled,
  mode,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  mode: Mode;
  children?: ReactNode;
}) {
  return (
    <button className="btn btn-primary" onClick={onClick} disabled={disabled}>
      {children ?? (mode === 'diagnostic' ? 'Guardar respuesta' : mode === 'eval' ? 'Responder' : 'Comprobar')}
    </button>
  );
}

export function Prompt({ children }: { children: ReactNode }) {
  return <p className="my-2 text-[1.05rem] font-bold">{children}</p>;
}

export const LETTERS = 'ABCDEFGHIJ';
