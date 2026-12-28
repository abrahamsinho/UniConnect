import { SEDE_INFO, TIPOS, personalFields } from '../lib/roles'

export const STEPS = ['Tu rol', 'Datos personales', 'Datos académicos', 'Tu cuenta']
export const stepTitle = (step, tipo) =>
  step === 2 && tipo === 'personal' ? 'Datos laborales' : step === 2 && tipo === 'visitante' ? 'Datos de la visita' : STEPS[step]

// Si cambia uno de estos campos, se borran los que dependen de él
const DEPENDEN = { modalidad: ['programa', 'jornada'], facultad: ['programa'] }

/** Pasos 1 a 3 del registro: rol, datos personales y formulario propio del rol. */
export default function RegisterFields({ step, form, setForm }) {
  const setDato = (k) => (e) => {
    const datos = { ...form.datos, [k]: e.target.value }
    for (const dep of DEPENDEN[k] ?? []) delete datos[dep]
    setForm({ ...form, datos })
  }

  // Cada rol tiene su propio formulario: al cambiarlo sólo se conservan los datos personales
  const setTipo = (e) =>
    setForm({
      ...form,
      tipo: e.target.value,
      datos: Object.fromEntries(personalFields(e.target.value).map((f) => [f.k, form.datos[f.k]]).filter(([, v]) => v)),
    })

  const setSede = (e) => {
    const datos = { ...form.datos }
    for (const k of ['modalidad', 'programa', 'jornada', 'facultad']) delete datos[k]
    setForm({ ...form, sede_id: e.target.value, datos })
  }

  const field = (f) => (
    <label className={`lg-field ${f.wide ? 'lg-wide' : ''}`} key={`${form.tipo}-${f.k}`}>
      {f.label}
      {f.optional && ' (opcional)'}
      {f.type === 'select' ? (
        <select required={!f.optional} value={form.datos[f.k] ?? ''} onChange={setDato(f.k)}>
          <option value="">Selecciona</option>
          {f.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          type={f.type ?? 'text'}
          required={!f.optional}
          value={form.datos[f.k] ?? ''}
          onChange={setDato(f.k)}
          {...(f.k === 'anio_grado' && { min: 1950, max: new Date().getFullYear() })}
        />
      )}
    </label>
  )

  if (step === 0)
    return (
      <label className="lg-field">
        ¿Cuál es tu rol en la universidad?
        <select required value={form.tipo} onChange={setTipo}>
          <option value="">Selecciona tu rol</option>
          {Object.entries(TIPOS).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
    )

  if (step === 1)
    return (
      <div className="lg-grid">
        <label className="lg-field lg-wide">
          Nombre completo
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} autoComplete="name" />
        </label>
        {personalFields(form.tipo).map(field)}
      </div>
    )

  const grupos = [...new Set(Object.values(SEDE_INFO).map((s) => s.grupo))]
  return (
    <div className="lg-grid">
      <label className="lg-field lg-wide">
        {form.tipo === 'egresado' ? 'Sede donde estudiaste' : form.tipo === 'visitante' ? 'Sede que visitas' : 'Sede'}
        <select required value={form.sede_id} onChange={setSede}>
          <option value="">Elige la sede</option>
          {grupos.map((g) => (
            <optgroup key={g} label={g}>
              {Object.entries(SEDE_INFO)
                .filter(([, s]) => s.grupo === g)
                .map(([k, s]) => (
                  <option key={k} value={k}>
                    {s.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {form.sede_id && TIPOS[form.tipo].fields(form.sede_id, form.datos).map(field)}
    </div>
  )
}
