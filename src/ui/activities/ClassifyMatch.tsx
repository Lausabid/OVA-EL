import { useEffect, useMemo, useState } from 'react';
import type { ClassifyAct, MatchAct, SequenceAct } from '../../core/types';
import { audio } from '../../core/audio';
import { hashString, seededShuffle } from '../../core/math';
import { CheckButton, LETTERS, Reading, type ActProps } from './common';

/* ------------------------------ Clasificar ------------------------------ */

export function ClassifyView({ act, mode, locked, revealed, showMarks, submit }: ActProps<ClassifyAct>) {
  const order = useMemo(() => seededShuffle(act.items.map((i) => i.id), hashString(act.id)), [act]);
  const [assign, setAssign] = useState<Record<string, string | null>>(() => Object.fromEntries(act.items.map((i) => [i.id, null])));
  const [bad, setBad] = useState<string[]>([]);
  const [over, setOver] = useState<string | null>(null);
  const done = locked || revealed;

  useEffect(() => {
    if (revealed) setAssign(Object.fromEntries(act.items.map((i) => [i.id, i.bucket])));
  }, [revealed, act]);

  const place = (id: string, b: string | null) => {
    if (done) return;
    audio.sfx('select');
    setBad([]);
    setAssign((a) => ({ ...a, [id]: b }));
  };
  const tray = order.filter((id) => assign[id] === null);
  const byId = (id: string) => act.items.find((i) => i.id === id)!;
  const check = () => {
    const wrong = act.items.filter((i) => assign[i.id] !== i.bucket).map((i) => i.id);
    const okN = act.items.length - wrong.length;
    if (wrong.length === 0) {
      submit(true, '¡Todas las tarjetas están en su categoría!');
      return;
    }
    if (mode === 'learn') {
      setBad(wrong);
      setAssign((a) => {
        const n = { ...a };
        wrong.forEach((id) => (n[id] = null));
        return n;
      });
    }
    submit(false, `${okN} de ${act.items.length} tarjetas bien ubicadas. Las incorrectas volvieron a la bandeja: piensa por qué pertenecen a otra categoría.`);
  };

  return (
    <div className="grid gap-3">
      {act.texts?.map((t, i) => (
        <Reading key={i} title={t.title} text={t.text} />
      ))}
      <div className="grid gap-2" aria-label="Tarjetas por clasificar">
        {tray.length > 0 && <div className="text-sm font-bold opacity-80">Tarjetas por clasificar</div>}
        {tray.map((id) => {
          const it = byId(id);
          return (
            <div
              key={id}
              className={`card flex flex-wrap items-center gap-2 ${bad.includes(id) && showMarks ? 'opt badx' : ''}`}
              draggable={!done}
              onDragStart={(e) => e.dataTransfer.setData('text/plain', id)}
            >
              <span className="min-w-[200px] flex-1">{it.text}</span>
              <span className="flex flex-wrap gap-1" role="group" aria-label={`Clasificar: ${it.text}`}>
                {act.buckets.map((b) => (
                  <button key={b.id} className="btn !min-h-[38px] !px-3 !py-1 text-sm" disabled={done} onClick={() => place(id, b.id)}>
                    {b.label}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
      <div className={`grid gap-3 ${act.buckets.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {act.buckets.map((b) => {
          const items = act.items.filter((i) => assign[i.id] === b.id);
          return (
            <div
              key={b.id}
              className={`bucket ${over === b.id ? 'over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(b.id);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData('text/plain');
                if (id) place(id, b.id);
              }}
              aria-label={`Categoría ${b.label}`}
            >
              <div className="mb-2 font-extrabold">{b.label}</div>
              <div className="grid gap-2">
                {items.map((i) => (
                  <button
                    key={i.id}
                    disabled={done}
                    className={`card text-left ${showMarks && done ? (i.bucket === b.id ? 'opt good' : 'opt badx') : ''}`}
                    onClick={() => place(i.id, null)}
                    title={done ? undefined : 'Toca para devolverla a la bandeja'}
                  >
                    {i.text}
                    {done && showMarks && i.why && <div className="mt-1 text-sm italic opacity-80">{i.why}</div>}
                  </button>
                ))}
                {items.length === 0 && <div className="text-sm opacity-60">Arrastra o elige tarjetas aquí.</div>}
              </div>
            </div>
          );
        })}
      </div>
      {!done && (
        <div>
          <CheckButton onClick={check} disabled={tray.length > 0} mode={mode} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Secuenciar ------------------------------ */

export function SequenceView({ act, mode, locked, revealed, showMarks, submit }: ActProps<SequenceAct>) {
  const n = act.items.length;
  const initial = useMemo(() => {
    let o = seededShuffle(
      act.items.map((_, i) => i),
      hashString(act.id),
    );
    if (o.every((v, i) => v === i)) o = [...o.slice(1), o[0]];
    return o;
  }, [act]);
  const [order, setOrder] = useState<number[]>(initial);
  const [sel, setSel] = useState<number | null>(null);
  const [wrongPos, setWrongPos] = useState<number[]>([]);
  const done = locked || revealed;

  useEffect(() => {
    if (revealed) setOrder(act.items.map((_, i) => i));
  }, [revealed, act]);

  const swap = (a: number, b: number) => {
    if (done) return;
    audio.sfx('select');
    setWrongPos([]);
    setOrder((o) => {
      const c = o.slice();
      [c[a], c[b]] = [c[b], c[a]];
      return c;
    });
  };
  const check = () => {
    const wrong = order.map((v, i) => (v === i ? -1 : i)).filter((i) => i >= 0);
    setWrongPos(wrong);
    if (wrong.length === 0) submit(true, '¡La secuencia es correcta!');
    else submit(false, `${n - wrong.length} de ${n} sucesos están en su lugar. Revisa cuál ocurrió primero y cuál es consecuencia de cuál.`);
  };

  return (
    <div className="grid gap-3">
      {act.text && <Reading text={act.text} />}
      <p className="m-0 text-sm opacity-80">Usa las flechas, arrastra, o toca una tarjeta y luego otra para intercambiarlas.</p>
      <ol className="m-0 grid list-none gap-2 p-0" aria-label="Sucesos por ordenar">
        {order.map((v, pos) => (
          <li
            key={v}
            draggable={!done}
            onDragStart={(e) => e.dataTransfer.setData('text/plain', String(pos))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const from = Number(e.dataTransfer.getData('text/plain'));
              if (!Number.isNaN(from) && from !== pos) swap(from, pos);
            }}
            className={`card flex items-center gap-2 ${sel === pos ? 'sel opt' : ''} ${showMarks && wrongPos.includes(pos) ? 'opt badx' : ''} ${showMarks && done ? 'opt good' : ''}`}
          >
            <span className="chip shrink-0">{pos + 1}</span>
            <button
              className="flex-1 bg-transparent p-1 text-left"
              style={{ color: 'inherit', cursor: done ? 'default' : 'pointer' }}
              disabled={done}
              aria-pressed={sel === pos}
              onClick={() => {
                if (sel === null) setSel(pos);
                else {
                  if (sel !== pos) swap(sel, pos);
                  setSel(null);
                }
              }}
            >
              {act.items[v]}
            </button>
            <span className="flex shrink-0 gap-1">
              <button className="btn !min-h-[38px] !px-3 !py-1" disabled={done || pos === 0} onClick={() => swap(pos, pos - 1)} aria-label="Subir">
                ↑
              </button>
              <button className="btn !min-h-[38px] !px-3 !py-1" disabled={done || pos === n - 1} onClick={() => swap(pos, pos + 1)} aria-label="Bajar">
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      {!done && (
        <div>
          <CheckButton onClick={check} disabled={false} mode={mode} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Asociar ------------------------------- */

export function MatchView({ act, mode, locked, revealed, showMarks, submit }: ActProps<MatchAct>) {
  const rightOrder = useMemo(
    () =>
      seededShuffle(
        act.pairs.map((_, i) => i),
        hashString(act.id) + 7,
      ),
    [act],
  );
  const [pairs, setPairs] = useState<Record<number, number>>({});
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const done = locked || revealed;

  useEffect(() => {
    if (revealed) setPairs(Object.fromEntries(act.pairs.map((_, i) => [i, i])));
  }, [revealed, act]);

  const link = (l: number, r: number) => {
    setPairs((p) => {
      const n = { ...p };
      Object.keys(n).forEach((k) => {
        if (n[Number(k)] === r) delete n[Number(k)];
      });
      n[l] = r;
      return n;
    });
    setSelL(null);
    setSelR(null);
    setWrong([]);
  };
  const clickLeft = (l: number) => {
    if (done) return;
    audio.sfx('select');
    if (pairs[l] !== undefined) {
      setPairs((p) => {
        const n = { ...p };
        delete n[l];
        return n;
      });
      return;
    }
    if (selR !== null) link(l, selR);
    else setSelL(l);
  };
  const clickRight = (r: number) => {
    if (done) return;
    audio.sfx('select');
    const owner = Object.keys(pairs).find((k) => pairs[Number(k)] === r);
    if (owner !== undefined) {
      setPairs((p) => {
        const n = { ...p };
        delete n[Number(owner)];
        return n;
      });
      return;
    }
    if (selL !== null) link(selL, r);
    else setSelR(r);
  };
  const letterOf = (l: number) => (pairs[l] !== undefined ? LETTERS[l] : null);
  const ready = Object.keys(pairs).length === act.pairs.length;
  const check = () => {
    const bad = act.pairs.map((_, i) => i).filter((i) => pairs[i] !== i);
    if (bad.length === 0) {
      submit(true, '¡Todas las asociaciones son correctas!');
      return;
    }
    setWrong(bad);
    if (mode === 'learn') {
      setPairs((p) => {
        const n = { ...p };
        bad.forEach((i) => delete n[i]);
        return n;
      });
    }
    submit(false, `${act.pairs.length - bad.length} de ${act.pairs.length} asociaciones correctas. Las incorrectas se desligaron: vuelve a pensar en la relación.`);
  };

  return (
    <div className="grid gap-3">
      <p className="m-0 text-sm opacity-80">Toca un elemento de la izquierda y luego su pareja a la derecha. Toca una pareja para deshacerla.</p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid content-start gap-2">
          <div className="text-sm font-extrabold">{act.leftTitle ?? 'Elemento'}</div>
          {act.pairs.map((p, l) => {
            const letter = letterOf(l);
            return (
              <button
                key={l}
                disabled={done}
                className={`opt ${selL === l ? 'sel' : ''} ${letter ? 'sel' : ''} ${showMarks && done ? 'good' : ''} ${showMarks && wrong.includes(l) && !letter ? 'badx' : ''}`}
                onClick={() => clickLeft(l)}
              >
                <span className="chip shrink-0">{letter ?? '·'}</span>
                <span>{p.left}</span>
              </button>
            );
          })}
        </div>
        <div className="grid content-start gap-2">
          <div className="text-sm font-extrabold">{act.rightTitle ?? 'Pareja'}</div>
          {rightOrder.map((r) => {
            const owner = Object.keys(pairs).find((k) => pairs[Number(k)] === r);
            const letter = owner !== undefined ? LETTERS[Number(owner)] : null;
            return (
              <button
                key={r}
                disabled={done}
                className={`opt ${selR === r ? 'sel' : ''} ${letter ? 'sel' : ''} ${showMarks && done ? 'good' : ''}`}
                onClick={() => clickRight(r)}
              >
                <span className="chip shrink-0">{letter ?? '·'}</span>
                <span>{act.pairs[r].right}</span>
              </button>
            );
          })}
        </div>
      </div>
      {!done && (
        <div>
          <CheckButton onClick={check} disabled={!ready} mode={mode} />
        </div>
      )}
    </div>
  );
}
