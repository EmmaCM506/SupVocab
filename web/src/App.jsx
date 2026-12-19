import { useEffect, useState } from 'react';
import { units, getUnit, numberOf, chapterOf, isUnlocked, firstPending } from './units.js';
import { loadProgress, saveUnit, getStats, getAchievements, loadOpened, markOpened } from './storage.js';
import AccountBox from './AccountBox.jsx';
import { syncOnce, pushUnit, pushOpened } from './sync.js';
import './styles.css';

const codeFromPath = () => window.location.pathname.match(/^\/u\/([\w-]+)/)?.[1];

export default function App() {
  useEffect(() => { syncOnce(); }, []);
  const code = codeFromPath();
  if (!code) return <Home />;
  const unit = getUnit(code);
  return unit ? <UnitGate key={code} unit={unit} /> : <NotFound code={code} />;
}

function Home() {
  const progress = loadProgress();
  const opened = loadOpened();
  const groups = [];
  for (const u of units) {
    const g = groups.find((x) => x.level === u.level);
    g ? g.items.push(u) : groups.push({ level: u.level, items: [u] });
  }
  return (
    <main className="page">
      <h1 className="title">Sopa Vocab</h1>
      <p className="lead">Escanea el código de tu libro o continúa donde ibas. Las sopas se desbloquean en orden.</p>
      {groups.map((g) => (
        <section key={g.level}>
          <h2 className="sub">Capítulo {chapterOf(g.level)} · Nivel {g.level}</h2>
          <ul className="list">
            {g.items.map((u) => {
              const unlocked = isUnlocked(u, opened);
              const status = !unlocked ? 'Bloqueada'
                : progress[u.code] ? `${progress[u.code].words.length}/${u.words.length} guardadas`
                : opened.includes(u.code) ? 'Abierta' : 'Nueva';
              const body = (
                <>
                  <span className="lead-in">
                    <span className="n">{numberOf(u)}</span>
                    <span className="term mid">{u.title}</span>
                  </span>
                  <span className="meta">{status}</span>
                </>
              );
              return unlocked ? (
                <li key={u.code}><a className="row" href={`/u/${u.code}`}>{body}</a></li>
              ) : (
                <li key={u.code} className="row static locked">{body}</li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

function NotFound({ code }) {
  return (
    <main className="page">
      <h1 className="title">No encontramos esta sopa</h1>
      <p className="lead">El código «{code}» no existe. Revisa el QR de tu libro o elige otra sopa.</p>
      <a className="btn" href="/">Ver todas las sopas</a>
    </main>
  );
}

// Decide si la sopa se puede abrir; al abrirla desbloquea la siguiente.
function UnitGate({ unit }) {
  const [opened] = useState(loadOpened);
  const unlocked = isUnlocked(unit, opened);
  useEffect(() => {
    if (unlocked) {
      markOpened(unit.code);
      pushOpened(unit.code).catch(console.error);
    }
  }, [unlocked, unit.code]);
  return unlocked ? <UnitPage unit={unit} /> : <Locked unit={unit} target={firstPending(unit, opened)} />;
}

function Locked({ unit, target }) {
  return (
    <main className="page">
      <p className="num">Sopa {numberOf(unit)}</p>
      <h1 className="title">Aún está bloqueada</h1>
      <p className="lead">Las sopas se desbloquean en orden. Abre primero la sopa {numberOf(target)} para continuar.</p>
      <div className="actions">
        <a className="btn" href={`/u/${target.code}`}>Ir a la sopa {numberOf(target)}</a>
        <a className="btn ghost" href="/">Ver todas las sopas</a>
      </div>
    </main>
  );
}

function UnitPage({ unit }) {
  const saved = loadProgress()[unit.code];
  const [selected, setSelected] = useState(() => new Set(saved ? saved.words : unit.words.map((w) => w.term)));
  const [done, setDone] = useState(false);
  const total = unit.words.length;
  const allOn = selected.size === total;

  const toggle = (term) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(term) ? next.delete(term) : next.add(term);
      return next;
    });

  const save = () => {
    saveUnit(unit.code, [...selected]);
    pushUnit(unit.code, [...selected]).catch(console.error);
    setDone(true);
    window.scrollTo({ top: 0 });
  };

  if (done) return <Done unit={unit} count={selected.size} onBack={() => setDone(false)} />;

  return (
    <main className="page has-bar">
      <p className="num">Sopa {numberOf(unit)}</p>
      <h1 className="title">{unit.title}</h1>
      <p className="lead">Marcamos todas las palabras. Desmarca las que no encontraste.</p>

      <div className="progress" role="status">
        <span><strong>{selected.size}</strong> de {total} palabras</span>
        <button className="link" onClick={() => setSelected(new Set(allOn ? [] : unit.words.map((w) => w.term)))}>
          {allOn ? 'Quitar todas' : 'Agregar todas'}
        </button>
      </div>
      <div className="track"><div className="fill" style={{ width: `${(selected.size / total) * 100}%` }} /></div>

      <ul className="list">
        {unit.words.map((w) => {
          const on = selected.has(w.term);
          return (
            <li key={w.term}>
              <button className="row" role="checkbox" aria-checked={on} onClick={() => toggle(w.term)}>
                <span className="word">
                  <span className={`term mark${on ? ' on' : ''}`}>{w.term}</span>
                  {w.example && <span className="example">{w.example}</span>}
                </span>
                <span className="meta">{w.translation}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="bar">
        <button className="btn" onClick={save} disabled={selected.size === 0}>
          Guardar {selected.size} {selected.size === 1 ? 'palabra' : 'palabras'}
        </button>
      </div>
    </main>
  );
}

function Done({ unit, count, onBack }) {
  const [, refresh] = useState(0);
  const stats = getStats();
  const achievements = getAchievements(stats);
  return (
    <main className="page">
      <p className="num">Sopa {numberOf(unit)}</p>
      <h1 className="title">Guardaste <span className="mark on">{count} palabras</span></h1>
      <p className="lead">Llevas {stats.words} palabras en {stats.units} {stats.units === 1 ? 'sopa' : 'sopas'}.</p>

      <h2 className="sub">Logros</h2>
      <ul className="list">
        {achievements.map((a) => (
          <li key={a.code} className={`row static${a.unlocked ? '' : ' locked'}`}>
            <span className="term small">{a.title}</span>
            <span className="meta">{a.unlocked ? 'Desbloqueado' : `${stats[a.metric]}/${a.threshold}`}</span>
          </li>
        ))}
      </ul>

      <AccountBox onSynced={() => refresh((n) => n + 1)} />

      <div className="actions">
        <a className="btn" href="/">Ver otras sopas</a>
        <button className="btn ghost" onClick={onBack}>Revisar palabras</button>
      </div>
    </main>
  );
}
