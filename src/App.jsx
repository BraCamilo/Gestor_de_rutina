import React, { useState, useEffect, useRef } from "react";

// ────────────────────────────────────────────────────────────────
//  SPLIT — Gestor de rutina  ·  versión web (Netlify)
//  Persistencia con localStorage: los datos se guardan en el
//  navegador del dispositivo. No se pierden al recargar ni al
//  cerrar el navegador; sí son independientes por dispositivo.
// ────────────────────────────────────────────────────────────────

const STORE_KEY = "split:data:v1";

const C = {
  ink: "#15171C",
  surface: "#1D2027",
  surface2: "#23272F",
  line: "#2E333C",
  lineSoft: "#262A32",
  text: "#ECEEF1",
  muted: "#8B929C",
  faint: "#5A616B",
  compuesto: "#F6923D",   // potencia — multiarticular
  especifico: "#35CFC0",  // precisión — aislamiento
};

const uid = () => Math.random().toString(36).slice(2, 9);

const ejemplo = () => [
  {
    id: uid(),
    name: "Empuje",
    exercises: [
      { id: uid(), name: "Press de banca", type: "compuesto", sets: "4", reps: "6-8", weight: "", notes: "" },
      { id: uid(), name: "Press militar", type: "compuesto", sets: "3", reps: "8-10", weight: "", notes: "" },
      { id: uid(), name: "Elevaciones laterales", type: "especifico", sets: "3", reps: "12-15", weight: "", notes: "Controlado" },
    ],
  },
  {
    id: uid(),
    name: "Pierna + salto",
    exercises: [
      { id: uid(), name: "Sentadilla", type: "compuesto", sets: "4", reps: "5", weight: "", notes: "Fuerza" },
      { id: uid(), name: "Peso muerto rumano", type: "compuesto", sets: "3", reps: "8", weight: "", notes: "" },
      { id: uid(), name: "Box jumps", type: "especifico", sets: "4", reps: "5", weight: "", notes: "Explosivo, calidad > cantidad" },
      { id: uid(), name: "Gemelo de pie", type: "especifico", sets: "4", reps: "12", weight: "", notes: "" },
    ],
  },
];

export default function App() {
  const [days, setDays] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(true);
  const [editor, setEditor] = useState(null); // { dayId, exerciseId|null, draft }
  const [confirmDay, setConfirmDay] = useState(null);
  const skipSave = useRef(true);

  // Cargar desde localStorage (una sola vez, al montar)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.days)) setDays(parsed.days);
      }
    } catch (e) {
      // sin datos previos o JSON inválido: arrancamos vacío
    }
    setLoaded(true);
  }, []);

  // Guardar en localStorage (con debounce, tras cada cambio)
  useEffect(() => {
    if (!loaded) return;
    if (skipSave.current) { skipSave.current = false; return; }
    setSaved(false);
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify({ days }));
        setSaved(true);
      } catch (e) {
        setSaved(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [days, loaded]);

  // ── acciones ──
  const addDay = () =>
    setDays((d) => [...d, { id: uid(), name: "", exercises: [] }]);

  const renameDay = (id, name) =>
    setDays((d) => d.map((x) => (x.id === id ? { ...x, name } : x)));

  const removeDay = (id) => {
    setDays((d) => d.filter((x) => x.id !== id));
    setConfirmDay(null);
  };

  const moveExercise = (dayId, idx, dir) =>
    setDays((d) =>
      d.map((day) => {
        if (day.id !== dayId) return day;
        const ex = [...day.exercises];
        const j = idx + dir;
        if (j < 0 || j >= ex.length) return day;
        [ex[idx], ex[j]] = [ex[j], ex[idx]];
        return { ...day, exercises: ex };
      })
    );

  const removeExercise = (dayId, exId) =>
    setDays((d) =>
      d.map((day) =>
        day.id === dayId
          ? { ...day, exercises: day.exercises.filter((e) => e.id !== exId) }
          : day
      )
    );

  const saveExercise = (draft) => {
    const { dayId, exerciseId } = editor;
    setDays((d) =>
      d.map((day) => {
        if (day.id !== dayId) return day;
        if (exerciseId) {
          return {
            ...day,
            exercises: day.exercises.map((e) =>
              e.id === exerciseId ? { ...e, ...draft } : e
            ),
          };
        }
        return { ...day, exercises: [...day.exercises, { id: uid(), ...draft }] };
      })
    );
    setEditor(null);
  };

  const totalEx = days.reduce((n, d) => n + d.exercises.length, 0);

  if (!loaded) {
    return (
      <div style={{ ...S.app, display: "grid", placeItems: "center" }}>
        <Style />
        <div style={{ color: C.faint, letterSpacing: ".18em", fontSize: 12, fontWeight: 700 }}>
          CARGANDO…
        </div>
      </div>
    );
  }

  return (
    <div style={S.app}>
      <Style />

      {/* Header */}
      <header style={S.header}>
        <div>
          <div style={S.eyebrow}>GESTOR DE RUTINA</div>
          <h1 style={S.title}>
            SPLIT<span style={{ color: C.especifico }}>.</span>
          </h1>
        </div>
        <div style={S.headStats}>
          <Stat n={days.length} label="días" />
          <span style={S.statDivider} />
          <Stat n={totalEx} label="ejercicios" />
          <span style={S.statDivider} />
          <div style={S.saveTag} title="Guardado en este navegador">
            <span
              style={{
                ...S.saveDot,
                background: saved ? C.especifico : C.compuesto,
              }}
            />
            {saved ? "Guardado" : "Guardando…"}
          </div>
        </div>
      </header>

      {/* Leyenda */}
      <div style={S.legend}>
        <LegendChip color={C.compuesto} label="Compuesto" hint="multiarticular · fuerza" />
        <LegendChip color={C.especifico} label="Específico" hint="aislamiento · detalle" />
      </div>

      {/* Contenido */}
      {days.length === 0 ? (
        <Empty onAdd={addDay} onSeed={() => setDays(ejemplo())} />
      ) : (
        <div style={S.board}>
          {days.map((day) => (
            <DayCard
              key={day.id}
              day={day}
              onRename={(n) => renameDay(day.id, n)}
              onDelete={() => setConfirmDay(day.id)}
              confirming={confirmDay === day.id}
              onCancelDelete={() => setConfirmDay(null)}
              onConfirmDelete={() => removeDay(day.id)}
              onAddExercise={() => setEditor({ dayId: day.id, exerciseId: null })}
              onEditExercise={(e) =>
                setEditor({ dayId: day.id, exerciseId: e.id, draft: e })
              }
              onMove={(i, dir) => moveExercise(day.id, i, dir)}
              onRemoveExercise={(id) => removeExercise(day.id, id)}
            />
          ))}

          <button style={S.addDayCard} onClick={addDay} className="addDay">
            <span style={{ fontSize: 22, lineHeight: 1 }}>＋</span>
            <span style={{ fontWeight: 700, letterSpacing: ".04em" }}>Añadir día</span>
          </button>
        </div>
      )}

      {editor && (
        <ExerciseModal
          initial={editor.draft}
          isEdit={!!editor.exerciseId}
          onClose={() => setEditor(null)}
          onSave={saveExercise}
        />
      )}
    </div>
  );
}

// ── Componentes ──

function Stat({ n, label }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
      <span style={{ fontSize: 20, fontWeight: 800, color: C.text }}>{n}</span>
      <span style={{ fontSize: 11, color: C.muted, letterSpacing: ".08em" }}>{label}</span>
    </div>
  );
}

function LegendChip({ color, label, hint }) {
  return (
    <div style={S.legendChip}>
      <span style={{ width: 9, height: 9, borderRadius: 3, background: color }} />
      <span style={{ fontWeight: 700, color: C.text, fontSize: 12.5 }}>{label}</span>
      <span style={{ color: C.faint, fontSize: 11.5 }}>{hint}</span>
    </div>
  );
}

function DayCard({
  day, onRename, onDelete, confirming, onCancelDelete, onConfirmDelete,
  onAddExercise, onEditExercise, onMove, onRemoveExercise,
}) {
  const nComp = day.exercises.filter((e) => e.type === "compuesto").length;
  const nEsp = day.exercises.filter((e) => e.type === "especifico").length;

  return (
    <section style={S.dayCard} className="dayCard">
      <div style={S.dayHead}>
        <input
          value={day.name}
          onChange={(e) => onRename(e.target.value)}
          placeholder="Nombre del día"
          style={S.dayTitleInput}
          className="dayTitle"
          aria-label="Nombre del día"
        />
        {confirming ? (
          <div style={{ display: "flex", gap: 6 }}>
            <button style={S.dangerBtn} onClick={onConfirmDelete}>Eliminar</button>
            <button style={S.ghostMini} onClick={onCancelDelete}>Cancelar</button>
          </div>
        ) : (
          <button style={S.iconBtn} onClick={onDelete} title="Eliminar día" className="icon">
            ✕
          </button>
        )}
      </div>

      <div style={S.dayMeta}>
        <MiniCount color={C.compuesto} n={nComp} label="comp." />
        <MiniCount color={C.especifico} n={nEsp} label="espec." />
      </div>

      <div style={S.exList}>
        {day.exercises.length === 0 && (
          <div style={S.emptyRow}>Sin ejercicios todavía</div>
        )}
        {day.exercises.map((e, i) => (
          <ExerciseRow
            key={e.id}
            ex={e}
            first={i === 0}
            last={i === day.exercises.length - 1}
            onUp={() => onMove(i, -1)}
            onDown={() => onMove(i, 1)}
            onEdit={() => onEditExercise(e)}
            onRemove={() => onRemoveExercise(e.id)}
          />
        ))}
      </div>

      <button style={S.addExBtn} onClick={onAddExercise} className="addEx">
        ＋ Añadir ejercicio
      </button>
    </section>
  );
}

function MiniCount({ color, n, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <span style={{ width: 7, height: 7, borderRadius: 2, background: color }} />
      <span style={{ fontWeight: 700, color: C.text, fontSize: 12 }}>{n}</span>
      <span style={{ color: C.faint, fontSize: 11 }}>{label}</span>
    </span>
  );
}

function ExerciseRow({ ex, first, last, onUp, onDown, onEdit, onRemove }) {
  const color = ex.type === "compuesto" ? C.compuesto : C.especifico;
  return (
    <div style={{ ...S.exRow, borderLeft: `3px solid ${color}` }} className="exRow">
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={S.exName}>{ex.name || "Ejercicio"}</div>
        <div style={S.exData}>
          {(ex.sets || ex.reps) && (
            <span style={S.dataChip}>
              {ex.sets || "–"}<span style={{ color: C.faint }}>×</span>{ex.reps || "–"}
            </span>
          )}
          {ex.weight && <span style={S.dataChip}>{ex.weight}</span>}
          <span style={{ ...S.typeTag, color, borderColor: color + "55", background: color + "1A" }}>
            {ex.type === "compuesto" ? "Compuesto" : "Específico"}
          </span>
        </div>
        {ex.notes && <div style={S.exNotes}>{ex.notes}</div>}
      </div>
      <div style={S.rowActions} className="rowActions">
        <button style={S.tinyBtn} onClick={onUp} disabled={first} title="Subir">▲</button>
        <button style={S.tinyBtn} onClick={onDown} disabled={last} title="Bajar">▼</button>
        <button style={S.tinyBtn} onClick={onEdit} title="Editar">✎</button>
        <button style={{ ...S.tinyBtn, color: "#E06A6A" }} onClick={onRemove} title="Eliminar">✕</button>
      </div>
    </div>
  );
}

function Empty({ onAdd, onSeed }) {
  return (
    <div style={S.empty}>
      <div style={S.emptyMark}>◗◖</div>
      <h2 style={{ margin: "6px 0 4px", fontSize: 20, color: C.text }}>Arma tu primer split</h2>
      <p style={{ color: C.muted, fontSize: 14, maxWidth: 360, lineHeight: 1.5, margin: "0 auto 20px" }}>
        Crea un día (Empuje, Pierna, etc.), agrega tus ejercicios y marca cada uno
        como compuesto o específico.
      </p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <button style={S.primaryBtn} onClick={onAdd} className="primary">Crear primer día</button>
        <button style={S.ghostBtn} onClick={onSeed} className="ghost">Cargar ejemplo</button>
      </div>
    </div>
  );
}

function ExerciseModal({ initial, isEdit, onClose, onSave }) {
  const [d, setD] = useState({
    name: initial?.name || "",
    type: initial?.type || "compuesto",
    sets: initial?.sets || "",
    reps: initial?.reps || "",
    weight: initial?.weight || "",
    notes: initial?.notes || "",
  });
  const nameRef = useRef(null);
  useEffect(() => { nameRef.current?.focus(); }, []);

  const set = (k, v) => setD((x) => ({ ...x, [k]: v }));
  const submit = () => {
    if (!d.name.trim()) { nameRef.current?.focus(); return; }
    onSave({ ...d, name: d.name.trim() });
  };
  const onKey = (e) => {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") submit();
    if (e.key === "Escape") onClose();
  };

  return (
    <div style={S.overlay} onMouseDown={onClose}>
      <div
        style={S.modal}
        className="modal"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKey}
      >
        <div style={S.modalHead}>
          <span style={S.eyebrow}>{isEdit ? "EDITAR EJERCICIO" : "NUEVO EJERCICIO"}</span>
          <button style={S.iconBtn} onClick={onClose} className="icon">✕</button>
        </div>

        <label style={S.fieldLabel}>Nombre</label>
        <input
          ref={nameRef}
          style={S.input}
          className="field"
          value={d.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Ej. Sentadilla, Curl de bíceps…"
        />

        <label style={S.fieldLabel}>Tipo de ejercicio</label>
        <div style={S.segment}>
          <button
            onClick={() => set("type", "compuesto")}
            style={{
              ...S.segBtn,
              ...(d.type === "compuesto"
                ? { color: C.ink, background: C.compuesto, borderColor: C.compuesto }
                : {}),
            }}
          >
            <span style={{ display: "block", fontWeight: 800 }}>Compuesto</span>
            <span style={{ display: "block", fontSize: 10.5, opacity: 0.85 }}>multiarticular</span>
          </button>
          <button
            onClick={() => set("type", "especifico")}
            style={{
              ...S.segBtn,
              ...(d.type === "especifico"
                ? { color: C.ink, background: C.especifico, borderColor: C.especifico }
                : {}),
            }}
          >
            <span style={{ display: "block", fontWeight: 800 }}>Específico</span>
            <span style={{ display: "block", fontSize: 10.5, opacity: 0.85 }}>aislamiento</span>
          </button>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <label style={S.fieldLabel}>Series</label>
            <input style={S.input} className="field" value={d.sets}
              onChange={(e) => set("sets", e.target.value)} placeholder="4" inputMode="numeric" />
          </div>
          <div style={{ flex: 1 }}>
            <label style={S.fieldLabel}>Reps</label>
            <input style={S.input} className="field" value={d.reps}
              onChange={(e) => set("reps", e.target.value)} placeholder="8-10" />
          </div>
          <div style={{ flex: 1 }}>
            <label style={S.fieldLabel}>Peso <span style={{ color: C.faint }}>(opc.)</span></label>
            <input style={S.input} className="field" value={d.weight}
              onChange={(e) => set("weight", e.target.value)} placeholder="60 kg" />
          </div>
        </div>

        <label style={S.fieldLabel}>Notas <span style={{ color: C.faint }}>(opc.)</span></label>
        <textarea style={{ ...S.input, minHeight: 56, resize: "vertical" }} className="field"
          value={d.notes} onChange={(e) => set("notes", e.target.value)}
          placeholder="Tempo, técnica, sensaciones…" />

        <div style={S.modalActions}>
          <button style={S.ghostBtn} className="ghost" onClick={onClose}>Cancelar</button>
          <button style={S.primaryBtn} className="primary" onClick={submit}>
            {isEdit ? "Guardar cambios" : "Añadir ejercicio"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Estilos ──
const S = {
  app: {
    minHeight: "100vh",
    background: `radial-gradient(1100px 500px at 15% -10%, #20242D 0%, ${C.ink} 55%)`,
    color: C.text,
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    padding: "26px clamp(14px, 4vw, 40px) 60px",
    boxSizing: "border-box",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    flexWrap: "wrap",
    gap: 16,
    maxWidth: 1200,
    margin: "0 auto",
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: ".26em",
    fontWeight: 700,
    color: C.muted,
  },
  title: {
    margin: "4px 0 0",
    fontSize: "clamp(30px, 6vw, 44px)",
    fontWeight: 900,
    letterSpacing: "-.02em",
    lineHeight: 1,
  },
  headStats: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "10px 16px",
    background: C.surface,
    border: `1px solid ${C.line}`,
    borderRadius: 14,
  },
  statDivider: { width: 1, height: 22, background: C.line },
  saveTag: {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    fontSize: 12,
    color: C.muted,
    fontWeight: 600,
  },
  saveDot: { width: 8, height: 8, borderRadius: "50%", transition: "background .3s" },

  legend: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
    maxWidth: 1200,
    margin: "20px auto 18px",
  },
  legendChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 12px",
    background: C.surface,
    border: `1px solid ${C.line}`,
    borderRadius: 999,
  },

  board: {
    maxWidth: 1200,
    margin: "0 auto",
    display: "grid",
    gap: 16,
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    alignItems: "start",
  },
  dayCard: {
    background: C.surface,
    border: `1px solid ${C.line}`,
    borderRadius: 18,
    padding: 16,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  dayHead: { display: "flex", alignItems: "center", gap: 8 },
  dayTitleInput: {
    flex: 1,
    background: "transparent",
    border: "none",
    borderBottom: `2px solid transparent`,
    color: C.text,
    fontSize: 18,
    fontWeight: 800,
    letterSpacing: "-.01em",
    padding: "2px 0",
    outline: "none",
    minWidth: 0,
  },
  dayMeta: { display: "flex", gap: 16, alignItems: "center" },

  exList: { display: "flex", flexDirection: "column", gap: 8 },
  emptyRow: {
    color: C.faint,
    fontSize: 12.5,
    padding: "10px 0",
    fontStyle: "italic",
  },
  exRow: {
    display: "flex",
    gap: 8,
    alignItems: "flex-start",
    background: C.surface2,
    borderRadius: 10,
    padding: "10px 10px 10px 12px",
  },
  exName: { fontWeight: 700, fontSize: 14.5, color: C.text, lineHeight: 1.25 },
  exData: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6, alignItems: "center" },
  dataChip: {
    fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
    fontSize: 12,
    color: C.text,
    background: C.lineSoft,
    borderRadius: 6,
    padding: "2px 7px",
    fontWeight: 600,
  },
  typeTag: {
    fontSize: 10.5,
    fontWeight: 800,
    letterSpacing: ".04em",
    textTransform: "uppercase",
    border: "1px solid",
    borderRadius: 6,
    padding: "2px 7px",
  },
  exNotes: { color: C.muted, fontSize: 12, marginTop: 6, lineHeight: 1.4 },
  rowActions: { display: "flex", flexDirection: "column", gap: 3, flexShrink: 0 },

  addExBtn: {
    marginTop: 2,
    background: "transparent",
    border: `1px dashed ${C.line}`,
    color: C.muted,
    borderRadius: 10,
    padding: "9px 12px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    transition: "all .15s",
  },
  addDayCard: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 130,
    background: "transparent",
    border: `1.5px dashed ${C.line}`,
    borderRadius: 18,
    color: C.muted,
    cursor: "pointer",
    fontSize: 14,
    transition: "all .15s",
  },

  // botones
  iconBtn: {
    width: 30, height: 30, flexShrink: 0,
    display: "grid", placeItems: "center",
    background: "transparent", border: `1px solid ${C.line}`,
    borderRadius: 8, color: C.muted, cursor: "pointer",
    fontSize: 13, transition: "all .15s",
  },
  tinyBtn: {
    width: 24, height: 22,
    display: "grid", placeItems: "center",
    background: "transparent", border: `1px solid ${C.line}`,
    borderRadius: 6, color: C.muted, cursor: "pointer",
    fontSize: 10, transition: "all .12s",
  },
  primaryBtn: {
    background: C.text, color: C.ink, border: "none",
    borderRadius: 10, padding: "11px 18px",
    fontWeight: 800, fontSize: 14, cursor: "pointer",
    letterSpacing: ".01em", transition: "transform .1s, opacity .15s",
  },
  ghostBtn: {
    background: "transparent", color: C.text,
    border: `1px solid ${C.line}`, borderRadius: 10,
    padding: "11px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer",
    transition: "all .15s",
  },
  ghostMini: {
    background: "transparent", color: C.muted,
    border: `1px solid ${C.line}`, borderRadius: 8,
    padding: "6px 10px", fontWeight: 700, fontSize: 12, cursor: "pointer",
  },
  dangerBtn: {
    background: "#E06A6A", color: "#1A0E0E", border: "none",
    borderRadius: 8, padding: "6px 10px", fontWeight: 800, fontSize: 12, cursor: "pointer",
  },

  // empty
  empty: {
    maxWidth: 480, margin: "40px auto", textAlign: "center",
    background: C.surface, border: `1px solid ${C.line}`,
    borderRadius: 20, padding: "40px 28px",
  },
  emptyMark: { fontSize: 34, color: C.especifico, letterSpacing: "-.1em" },

  // modal
  overlay: {
    position: "fixed", inset: 0, background: "rgba(8,9,12,.62)",
    backdropFilter: "blur(3px)", display: "grid", placeItems: "center",
    padding: 16, zIndex: 50,
  },
  modal: {
    width: "min(460px, 100%)",
    maxHeight: "90vh", overflowY: "auto",
    background: C.surface, border: `1px solid ${C.line}`,
    borderRadius: 18, padding: 20,
    boxShadow: "0 24px 60px rgba(0,0,0,.5)",
  },
  modalHead: {
    display: "flex", justifyContent: "space-between",
    alignItems: "center", marginBottom: 14,
  },
  fieldLabel: {
    display: "block", fontSize: 11.5, fontWeight: 700,
    color: C.muted, letterSpacing: ".04em",
    margin: "12px 0 6px",
  },
  input: {
    width: "100%", boxSizing: "border-box",
    background: C.ink, border: `1px solid ${C.line}`,
    color: C.text, borderRadius: 10, padding: "10px 12px",
    fontSize: 14, outline: "none",
    fontFamily: "inherit", transition: "border-color .15s",
  },
  segment: { display: "flex", gap: 8 },
  segBtn: {
    flex: 1, background: C.ink, border: `1px solid ${C.line}`,
    color: C.text, borderRadius: 10, padding: "10px 8px",
    cursor: "pointer", textAlign: "center", transition: "all .15s",
  },
  modalActions: {
    display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20,
  },
};

function Style() {
  return (
    <style>{`
      * { -webkit-tap-highlight-color: transparent; }
      .dayCard { animation: rise .3s ease both; }
      @keyframes rise { from { opacity:0; transform: translateY(8px);} to {opacity:1; transform:none;} }
      .dayTitle:focus { border-bottom-color: ${C.especifico} !important; }
      .dayTitle::placeholder { color: ${C.faint}; }
      .field::placeholder { color: ${C.faint}; }
      .field:focus { border-color: ${C.especifico} !important; }
      .icon:hover { border-color: ${C.muted}; color: ${C.text}; }
      .tinyBtn:hover:not(:disabled), .rowActions button:hover:not(:disabled) { border-color: ${C.muted}; color: ${C.text}; }
      button:disabled { opacity: .3; cursor: not-allowed; }
      .addEx:hover { border-color: ${C.especifico}; color: ${C.especifico}; }
      .addDay:hover { border-color: ${C.especifico}; color: ${C.especifico}; transform: translateY(-2px); }
      .primary:hover { opacity: .9; }
      .primary:active { transform: scale(.98); }
      .ghost:hover { border-color: ${C.muted}; }
      .exRow { transition: background .15s; }
      .exRow:hover { background: #2A2F38; }
      .modal { animation: pop .2s ease both; }
      @keyframes pop { from { opacity:0; transform: scale(.97);} to {opacity:1; transform:none;} }
      textarea.field { font-family: inherit; }
      input, textarea { font-family: inherit; }
      @media (prefers-reduced-motion: reduce) {
        *, .dayCard, .modal { animation: none !important; transition: none !important; }
      }
      html, body, #root { margin: 0; background: ${C.ink}; }
      ::-webkit-scrollbar { width: 10px; height: 10px; }
      ::-webkit-scrollbar-thumb { background: ${C.line}; border-radius: 6px; }
    `}</style>
  );
}
