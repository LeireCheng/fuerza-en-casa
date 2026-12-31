// Fuerza en casa: registro de sesiones (PWA sin dependencias)
'use strict';

const $app = document.getElementById('app');
const $titulo = document.getElementById('titulo');
const $volver = document.getElementById('btn-volver');

const AJUSTES_DEFECTO = { fechaInicio: '', diasPorSemana: 2, diasEntreno: [2, 5], unidades: 'kg', mancuernas: false };
let ajustes = { ...AJUSTES_DEFECTO };
let estado = null; // estado de la sesión en curso

// ---------- utilidades ----------
const pad = n => String(n).padStart(2, '0');
const isoLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoy = () => isoLocal(new Date());
const diaNum = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const numES = n => String(n).replace('.', ',');
function fmtFecha(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(y, m - 1, d);
  return `${DIAS[f.getDay()].slice(0, 3)} ${d}/${m}/${String(y).slice(2)}`;
}
const unidad = ex => ex.medida === 'segundos' ? 's' : 'reps';
function aviso(texto, ms = 2500) {
  const el = document.getElementById('aviso');
  el.textContent = texto; el.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => { el.hidden = true; }, ms);
}
function nombreCarga(id, peso) {
  if (id === 'manc_ajustable') return peso ? `Manc. ${numES(peso)} kg` : 'Mancuernas';
  return CARGAS[id] ? CARGAS[id].nombre : id;
}

// ---------- plan ----------
function semanaPlan(fechaIso) {
  if (!ajustes.fechaInicio) return 1;
  return Math.max(1, Math.floor((diaNum(fechaIso) - diaNum(ajustes.fechaInicio)) / 7) + 1);
}
function fase(semana) {
  const f = FASES.find(x => semana >= x.desde && semana <= x.hasta);
  if (f) return f;
  return { ...FASES[3], nombre: 'Plan terminado', nota: 'Has completado las 8 semanas. Sigue progresando o prepara el plan siguiente.' };
}
function ejerciciosDeSesion(rutina, semana) {
  return RUTINAS[rutina].map(id => (semana <= 2 && SUSTITUCIONES_INICIO[id]) ? SUSTITUCIONES_INICIO[id] : id);
}
const seriesObjetivo = (ejId, semana) => Math.min(EJERCICIOS[ejId].series, fase(semana).series);
function opcionesCarga(ex) {
  const ops = [...(ex.todas || ex.cargas)];
  if (ajustes.mancuernas && ex.ajustable) ops.push('manc_ajustable');
  return ops;
}

async function ultimaVez(ejId, excluirSesionId) {
  const series = (await DB.porIndice('series', 'ejercicioId', ejId)).filter(s => s.sesionId !== excluirSesionId);
  if (!series.length) return null;
  const porSesion = {};
  series.forEach(s => { (porSesion[s.sesionId] = porSesion[s.sesionId] || []).push(s); });
  const grupos = Object.values(porSesion).sort((a, b) => (b[0].fecha + b[0].sesionId).localeCompare(a[0].fecha + a[0].sesionId));
  return grupos[0].sort((a, b) => a.numSerie - b.numSerie);
}

// Progresión doble (apartado 6 de la especificación)
async function sugerencia(ejId, semana, sesionId) {
  const ex = EJERCICIOS[ejId];
  const prev = await ultimaVez(ejId, sesionId);
  const n = seriesObjetivo(ejId, semana);
  const relleno = v => Array.from({ length: n }, () => v);
  if (!prev) {
    return { cargaId: ex.cargas[0], pesoKg: null, valores: relleno(ex.min), tipo: 'nuevo', texto: `Primera vez: empieza con ${nombreCarga(ex.cargas[0])} y ${ex.min} ${unidad(ex)}.` };
  }
  const base = prev[0];
  const cargaId = base.cargaId, pesoKg = base.pesoKg ?? null;
  const valoresPrev = Array.from({ length: n }, (_, i) => (prev[i] ? prev[i].valor : prev[prev.length - 1].valor));
  const misma = prev.every(s => s.cargaId === cargaId && (s.pesoKg ?? null) === pesoKg);
  const todasMax = prev.length >= 2 && misma && prev.every(s => s.valor >= ex.max);
  const ultima = `Última vez (${fmtFecha(base.fecha)}): ${nombreCarga(cargaId, pesoKg)}, ${prev.map(s => s.valor).join(' · ')} ${unidad(ex)}.`;

  if (prev.some(s => s.dolor)) {
    return { cargaId, pesoKg, valores: valoresPrev, tipo: 'dolor', texto: `${ultima} Hubo dolor: no subas; revisa la técnica o usa la alternativa.` };
  }
  if (todasMax && semana === 8) {
    return { cargaId, pesoKg, valores: valoresPrev, tipo: 'mantener', texto: `${ultima} Semana de descarga: mantén la carga.` };
  }
  if (todasMax) {
    if (cargaId === 'manc_ajustable') {
      return { cargaId, pesoKg, valores: relleno(ex.min), tipo: 'subir', texto: `${ultima} ¡Toca subir! Añade ${ex.paso} y vuelve a ${ex.min} ${unidad(ex)}.` };
    }
    const orden = ex.todas || ex.cargas;
    const i = orden.indexOf(cargaId);
    if (i >= 0 && i < orden.length - 1) {
      const sig = orden[i + 1];
      return { cargaId: sig, pesoKg: null, valores: relleno(ex.min), tipo: 'subir', texto: `${ultima} ¡Toca subir! Pasa a ${nombreCarga(sig)} y empieza en ${ex.min} ${unidad(ex)}.` };
    }
    const extra = (ex.ajustable && !ajustes.mancuernas) ? ' Cuando tengas mancuernas, actívalas en Ajustes.' : '';
    return { cargaId, pesoKg, valores: valoresPrev, tipo: 'mantener', texto: `${ultima} Ya estás en la carga máxima: añade una pausa de 2 s o baja más despacio.${extra}` };
  }
  return { cargaId, pesoKg, valores: valoresPrev, tipo: 'mantener', texto: `${ultima} Misma carga: intenta sumar una repetición en alguna serie.` };
}

// ---------- navegación ----------
function ir(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener('hashchange', render);
$volver.addEventListener('click', () => {
  const h = location.hash;
  if (h.startsWith('#historial/')) ir('#historial'); else ir('');
});

async function render() {
  pararCrono();
  const h = location.hash.slice(1);
  const [vista, id] = h.split('/');
  $volver.hidden = !vista;
  try {
    if (vista === 'sesion' && id) await vistaSesion(id);
    else if (vista === 'historial' && id) await vistaDetalle(id);
    else if (vista === 'historial') await vistaHistorial();
    else if (vista === 'progreso') await vistaProgreso();
    else if (vista === 'ajustes') await vistaAjustes();
    else { estado = null; await vistaInicio(); }
  } catch (e) {
    console.error(e);
    $app.innerHTML = `<div class="tarjeta"><p>Algo ha fallado: ${esc(e.message)}</p><button class="sec" onclick="location.hash=''">Ir al inicio</button></div>`;
  }
}

// ---------- inicio ----------
async function vistaInicio() {
  $titulo.textContent = 'Fuerza en casa';
  const sesiones = (await DB.todos('sesiones')).sort((a, b) => (b.fecha + (b.horaInicio || '')).localeCompare(a.fecha + (a.horaInicio || '')));
  const enCurso = sesiones.find(s => !s.completada);
  const completadas = sesiones.filter(s => s.completada);
  const ultima = completadas[0];
  const sigRutina = ultima ? (ultima.rutina === 'A' ? 'B' : 'A') : 'A';
  const sem = semanaPlan(hoy());
  const f = fase(sem);
  const d = new Date(); const lunes = new Date(d); lunes.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const estaSemana = completadas.filter(s => s.fecha >= isoLocal(lunes)).length;
  const diasTxt = ajustes.diasEntreno.map(n => DIAS[n].toLowerCase()).join(', ');

  $app.innerHTML = `
    ${!ajustes.fechaInicio ? `<div class="tarjeta destacada"><p>Indica la fecha de inicio del plan para calcular la semana y la fase.</p><button class="pri" data-ir="#ajustes">Configurar</button></div>` : ''}
    <div class="tarjeta">
      <div class="etiqueta">${sem <= 8 ? `Semana ${sem} de 8` : `Semana ${sem}`}</div>
      <h2>${esc(f.nombre)} · RIR ${f.rir}</h2>
      <p class="suave">${esc(f.nota)}</p>
    </div>
    ${enCurso ? `<button class="pri grande" data-ir="#sesion/${enCurso.id}">Continuar rutina ${enCurso.rutina} (${fmtFecha(enCurso.fecha)})</button>` :
      `<button class="pri grande" data-empezar="${sigRutina}">Empezar rutina ${sigRutina}</button>
       <button class="enlace" data-empezar="${sigRutina === 'A' ? 'B' : 'A'}">o empezar la rutina ${sigRutina === 'A' ? 'B' : 'A'}</button>`}
    <div class="tarjeta">
      <div class="fila-dato"><span>Esta semana</span><strong>${estaSemana} de ${ajustes.diasPorSemana} sesiones</strong></div>
      <div class="fila-dato"><span>Última sesión</span><strong>${ultima ? `${fmtFecha(ultima.fecha)} · rutina ${ultima.rutina}` : 'Ninguna todavía'}</strong></div>
      <div class="fila-dato"><span>Días de entreno</span><strong>${esc(diasTxt)}</strong></div>
    </div>
    <nav class="menu">
      <button class="sec" data-ir="#historial">Historial</button>
      <button class="sec" data-ir="#progreso">Progreso</button>
      <button class="sec" data-ir="#ajustes">Ajustes</button>
    </nav>`;
}

async function empezar(rutina) {
  const ahora = new Date();
  const sesion = { id: uuid(), fecha: hoy(), horaInicio: `${pad(ahora.getHours())}:${pad(ahora.getMinutes())}`, inicioTs: Date.now(), rutina, semanaPlan: semanaPlan(hoy()), completada: false };
  await DB.guardar('sesiones', sesion);
  ir('#sesion/' + sesion.id);
}

// ---------- sesión ----------
async function vistaSesion(id) {
  const sesion = await DB.obtener('sesiones', id);
  if (!sesion) { ir(''); return; }
  if (!estado || estado.sesion.id !== id) {
    const guardadas = await DB.porIndice('series', 'sesionId', id);
    const ejercicios = ejerciciosDeSesion(sesion.rutina, sesion.semanaPlan);
    guardadas.forEach(s => { if (!ejercicios.includes(s.ejercicioId)) ejercicios.push(s.ejercicioId); });
    const filas = {}, sugs = {}, extra = {};
    for (const ejId of ejercicios) {
      const sug = await sugerencia(ejId, sesion.semanaPlan, id);
      sugs[ejId] = sug;
      const mias = guardadas.filter(s => s.ejercicioId === ejId).sort((a, b) => a.numSerie - b.numSerie);
      const n = Math.max(seriesObjetivo(ejId, sesion.semanaPlan), mias.length ? mias[mias.length - 1].numSerie : 0);
      filas[ejId] = Array.from({ length: n }, (_, i) => {
        const g = mias.find(s => s.numSerie === i + 1);
        if (g) return { cargaId: g.cargaId, pesoKg: g.pesoKg ?? null, valor: g.valor, rir: g.rir ?? '', id: g.id };
        return { cargaId: sug.cargaId, pesoKg: sug.pesoKg, valor: sug.valores[i] ?? sug.valores[sug.valores.length - 1], rir: '', id: null };
      });
      extra[ejId] = { dolor: mias.some(s => s.dolor), nota: (mias.find(s => s.notaTecnica) || {}).notaTecnica || '' };
    }
    estado = { sesion, ejercicios, filas, sugs, extra, terminando: false, abiertos: new Set() };
  }
  pintarSesion();
}

function pintarSesion() {
  const { sesion, ejercicios, filas, sugs, extra } = estado;
  const f = fase(sesion.semanaPlan);
  $titulo.textContent = `Rutina ${sesion.rutina}`;
  const tarjetas = ejercicios.map((ejId, k) => {
    const ex = EJERCICIOS[ejId], sug = sugs[ejId];
    const hechas = filas[ejId].filter(r => r.id).length;
    const ops = opcionesCarga(ex);
    const filasHtml = filas[ejId].map((r, i) => `
      <div class="serie ${r.id ? 'hecha' : ''}">
        <div class="serie-cab"><span>Serie ${i + 1}</span>${r.id ? '<span class="ok">Guardada ✓</span>' : ''}</div>
        ${ops.length > 1 ? `<div class="segmentos">${ops.map(c => `<button class="seg ${r.cargaId === c ? 'activo' : ''}" data-carga="${ejId}|${i}|${c}">${esc(CARGAS[c].corto)}</button>`).join('')}</div>` : `<div class="suave peque">${esc(nombreCarga(ops[0]))}</div>`}
        ${r.cargaId === 'manc_ajustable' ? `<label class="peso">Peso por mancuerna (kg) <input type="number" inputmode="decimal" step="0.5" min="0" value="${r.pesoKg ?? ''}" data-peso="${ejId}|${i}"></label>` : ''}
        <div class="contador">
          <button class="paso" data-delta="${ejId}|${i}|-1" aria-label="Menos">−</button>
          <div class="valor"><strong id="v-${ejId}-${i}">${r.valor}</strong><span>${unidad(ex)}${ex.porLado ? ' por lado' : ''}</span></div>
          <button class="paso" data-delta="${ejId}|${i}|1" aria-label="Más">+</button>
        </div>
        ${ex.medida === 'segundos' ? `<button class="sec crono" data-crono="${ejId}|${i}">${estado.crono && estado.crono.clave === ejId + '|' + i ? '■ Parar' : '▶ Cronómetro'}</button>` : ''}
        <div class="pie-serie">
          <label>RIR <select data-rir="${ejId}|${i}">${['', 0, 1, 2, 3, 4, 5].map(v => `<option value="${v}" ${String(r.rir) === String(v) ? 'selected' : ''}>${v === '' ? '—' : v}</option>`).join('')}</select></label>
          <button class="${r.id ? 'sec' : 'pri'}" data-guardar="${ejId}|${i}">${r.id ? 'Actualizar' : 'Guardar serie'}</button>
        </div>
      </div>`).join('');
    return `
      <section class="tarjeta ejercicio" id="ej-${ejId}">
        <div class="ej-cab"><span class="num">${k + 1}</span><div><h2>${esc(ex.nombre)}</h2>
          <div class="suave">${filas[ejId].length} × ${ex.min}-${ex.max} ${unidad(ex)}${ex.porLado ? ' por lado' : ''} · ${hechas}/${filas[ejId].length} hechas</div></div></div>
        <p class="sug ${sug.tipo}">${esc(sug.texto)}</p>
        ${ex.alt ? `<p class="suave peque">${esc(ex.alt)}</p>` : ''}
        ${COMO[ejId] ? `<details class="como" data-como="${ejId}" ${estado.abiertos.has(ejId) ? 'open' : ''}>
          <summary>Cómo se hace</summary>
          ${figuraSVG(ejId)}
          <p class="leyenda">${COMO[ejId].ini ? '<span class="l-ini"></span> posición inicial <span class="l-fin"></span> posición final' : '<span class="l-fin"></span> postura que hay que mantener'}</p>
          <ol class="pasos">${COMO[ejId].pasos.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
        </details>` : ''}
        ${filasHtml}
        <div class="ej-pie">
          <button class="enlace" data-mas="${ejId}">+ Añadir serie</button>
          <label class="check"><input type="checkbox" data-dolor="${ejId}" ${extra[ejId].dolor ? 'checked' : ''}> Dolor (no agujetas)</label>
          <input type="text" class="nota" placeholder="Nota de técnica" value="${esc(extra[ejId].nota)}" data-nota="${ejId}">
        </div>
      </section>`;
  }).join('');

  const fin = estado.terminando ? `
    <section class="tarjeta destacada">
      <h2>¿Qué tal la sesión?</h2>
      <div class="segmentos sensacion">${[1, 2, 3, 4, 5].map(v => `<button class="seg ${estado.sensacion === v ? 'activo' : ''}" data-sens="${v}">${v}</button>`).join('')}</div>
      <p class="suave peque">1 = muy mal · 5 = muy bien</p>
      <textarea id="notas-sesion" placeholder="Notas de la sesión (opcional)">${esc(sesion.notas || '')}</textarea>
      <button class="pri grande" data-finalizar="1">Guardar y terminar</button>
    </section>` : `<button class="pri grande" data-terminar="1">${sesion.completada ? 'Guardar cambios' : 'Terminar sesión'}</button>`;

  $app.innerHTML = `
    <div class="tarjeta">
      <div class="etiqueta">${fmtFecha(sesion.fecha)} · Semana ${sesion.semanaPlan}</div>
      <h2>${esc(f.nombre)} · RIR ${f.rir}</h2>
      <p class="suave">${esc(f.nota)}</p>
    </div>
    ${tarjetas}
    ${fin}
    ${sesion.completada ? '' : '<button class="enlace peligro" data-descartar="1">Descartar esta sesión</button>'}`;
}

async function guardarSerie(ejId, i) {
  const r = estado.filas[ejId][i];
  const ex = EJERCICIOS[ejId];
  if (r.cargaId === 'manc_ajustable' && !(r.pesoKg > 0)) { aviso('Indica el peso de la mancuerna'); return; }
  const serie = {
    id: r.id || uuid(), sesionId: estado.sesion.id, fecha: estado.sesion.fecha, ejercicioId: ejId,
    numSerie: i + 1, medida: ex.medida, valor: r.valor, cargaId: r.cargaId,
    pesoKg: r.cargaId === 'manc_ajustable' ? r.pesoKg : null,
    rir: r.rir === '' ? null : Number(r.rir),
    dolor: estado.extra[ejId].dolor, notaTecnica: estado.extra[ejId].nota || '',
  };
  const nueva = !r.id;
  await DB.guardar('series', serie);
  r.id = serie.id;
  // Copia la carga a las series siguientes que aún no se han guardado
  estado.filas[ejId].slice(i + 1).forEach(x => { if (!x.id) { x.cargaId = r.cargaId; x.pesoKg = r.pesoKg; } });
  pintarSesion();
  if (nueva) iniciarDescanso(ex.descanso);
}

async function actualizarExtra(ejId) {
  const ids = estado.filas[ejId].filter(r => r.id).map(r => r.id);
  for (const id of ids) {
    const s = await DB.obtener('series', id);
    if (s) { s.dolor = estado.extra[ejId].dolor; s.notaTecnica = estado.extra[ejId].nota; await DB.guardar('series', s); }
  }
}

async function finalizar() {
  const s = estado.sesion;
  const pendientes = estado.ejercicios.reduce((n, e) => n + estado.filas[e].filter(r => !r.id).length, 0);
  if (pendientes && !confirm(`Hay ${pendientes} series sin guardar. ¿Terminar igualmente?`)) return;
  s.sensacionGeneral = estado.sensacion || s.sensacionGeneral || null;
  s.notas = (document.getElementById('notas-sesion') || {}).value || '';
  if (!s.completada) s.duracionMin = s.inicioTs ? Math.round((Date.now() - s.inicioTs) / 60000) : null;
  s.completada = true;
  await DB.guardar('sesiones', s);
  pararDescanso();
  estado = null;
  aviso('Sesión guardada');
  ir('#historial/' + s.id);
}

// ---------- cronómetro y descanso ----------
function pararCrono() {
  if (estado && estado.crono) { clearInterval(estado.crono.t); estado.crono = null; }
}
function alternarCrono(ejId, i) {
  const clave = ejId + '|' + i;
  if (estado.crono && estado.crono.clave === clave) { pararCrono(); pintarSesion(); return; }
  pararCrono();
  const inicio = Date.now();
  estado.crono = { clave, t: setInterval(() => {
    const v = Math.floor((Date.now() - inicio) / 1000);
    estado.filas[ejId][i].valor = v;
    const el = document.getElementById(`v-${ejId}-${i}`);
    if (el) el.textContent = v;
  }, 250) };
  estado.filas[ejId][i].valor = 0;
  pintarSesion();
}

const descanso = { fin: 0, t: null };
function iniciarDescanso(seg) {
  descanso.fin = Date.now() + seg * 1000;
  document.getElementById('descanso').hidden = false;
  clearInterval(descanso.t);
  const tic = () => {
    const resta = Math.max(0, Math.round((descanso.fin - Date.now()) / 1000));
    document.getElementById('descanso-tiempo').textContent = `${Math.floor(resta / 60)}:${pad(resta % 60)}`;
    if (resta <= 0) {
      pararDescanso();
      if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
      aviso('¡Fin del descanso! Siguiente serie', 4000);
    }
  };
  tic(); descanso.t = setInterval(tic, 250);
}
function pararDescanso() { clearInterval(descanso.t); document.getElementById('descanso').hidden = true; }
document.getElementById('descanso-fin').addEventListener('click', pararDescanso);
document.getElementById('descanso-mas').addEventListener('click', () => { descanso.fin += 15000; });

// ---------- historial ----------
async function vistaHistorial() {
  $titulo.textContent = 'Historial';
  const sesiones = (await DB.todos('sesiones')).sort((a, b) => (b.fecha + (b.horaInicio || '')).localeCompare(a.fecha + (a.horaInicio || '')));
  if (!sesiones.length) { $app.innerHTML = '<div class="tarjeta"><p>Todavía no hay sesiones registradas.</p></div>'; return; }
  $app.innerHTML = `<div class="lista">${sesiones.map(s => `
    <button class="item" data-ir="${s.completada ? '#historial/' : '#sesion/'}${s.id}">
      <span class="chip">${s.rutina}</span>
      <span class="item-txt"><strong>${fmtFecha(s.fecha)}</strong><span class="suave">Semana ${s.semanaPlan}${s.duracionMin ? ` · ${s.duracionMin} min` : ''}${s.completada ? '' : ' · en curso'}</span></span>
      <span class="sens">${s.sensacionGeneral ? '★'.repeat(s.sensacionGeneral) : ''}</span>
    </button>`).join('')}</div>`;
}

async function vistaDetalle(id) {
  const s = await DB.obtener('sesiones', id);
  if (!s) { ir('#historial'); return; }
  $titulo.textContent = `Rutina ${s.rutina} · ${fmtFecha(s.fecha)}`;
  const series = await DB.porIndice('series', 'sesionId', id);
  const orden = ejerciciosDeSesion(s.rutina, s.semanaPlan);
  const ids = [...new Set([...orden, ...series.map(x => x.ejercicioId)])].filter(e => series.some(x => x.ejercicioId === e));
  const maxSeries = Math.max(3, ...series.map(x => x.numSerie));
  const cab = Array.from({ length: maxSeries }, (_, i) => `<th>S${i + 1}</th>`).join('');
  const filas = ids.map(e => {
    const xs = series.filter(x => x.ejercicioId === e).sort((a, b) => a.numSerie - b.numSerie);
    const celdas = Array.from({ length: maxSeries }, (_, i) => { const x = xs.find(y => y.numSerie === i + 1); return `<td>${x ? x.valor + (x.rir != null ? `<small> R${x.rir}</small>` : '') : ''}</td>`; }).join('');
    const cargas = [...new Set(xs.map(x => nombreCarga(x.cargaId, x.pesoKg)))].join(', ');
    const nota = (xs.find(x => x.notaTecnica) || {}).notaTecnica || '';
    return `<tr><td class="izq">${esc(EJERCICIOS[e].nombre)}${xs.some(x => x.dolor) ? ' <span class="dolor">dolor</span>' : ''}</td><td class="izq">${esc(cargas)}</td>${celdas}<td class="izq">${esc(nota)}</td></tr>`;
  }).join('');
  $app.innerHTML = `
    <div class="tarjeta">
      <div class="fila-dato"><span>Semana</span><strong>${s.semanaPlan} · ${esc(fase(s.semanaPlan).nombre)}</strong></div>
      ${s.duracionMin ? `<div class="fila-dato"><span>Duración</span><strong>${s.duracionMin} min</strong></div>` : ''}
      ${s.sensacionGeneral ? `<div class="fila-dato"><span>Sensación</span><strong>${s.sensacionGeneral} de 5</strong></div>` : ''}
      ${s.notas ? `<p>${esc(s.notas)}</p>` : ''}
    </div>
    <div class="tabla-envoltura"><table><thead><tr><th class="izq">Ejercicio</th><th class="izq">Carga</th>${cab}<th class="izq">Notas de técnica</th></tr></thead><tbody>${filas || `<tr><td colspan="${maxSeries + 3}">Sin series</td></tr>`}</tbody></table></div>
    <p class="suave peque">Valores en repeticiones o segundos; «R» es el RIR.</p>
    <nav class="menu">
      <button class="sec" data-ir="#sesion/${s.id}">Editar</button>
      <button class="sec peligro" data-borrar="${s.id}">Borrar</button>
    </nav>`;
}

async function borrarSesion(id) {
  if (!confirm('¿Borrar esta sesión y todas sus series?')) return;
  const series = await DB.porIndice('series', 'sesionId', id);
  await DB.borrarSesion(id, series.map(s => s.id));
  estado = null;
  aviso('Sesión borrada');
  ir('#historial');
}

// ---------- progreso ----------
async function vistaProgreso() {
  $titulo.textContent = 'Progreso';
  const todas = await DB.todos('series');
  const conDatos = Object.keys(EJERCICIOS).filter(e => todas.some(s => s.ejercicioId === e));
  if (!conDatos.length) { $app.innerHTML = '<div class="tarjeta"><p>Cuando registres sesiones verás aquí la evolución de cada ejercicio.</p></div>'; return; }
  const sel = progreso.ej && conDatos.includes(progreso.ej) ? progreso.ej : conDatos[0];
  progreso.ej = sel;
  const ex = EJERCICIOS[sel];
  const porSesion = {};
  todas.filter(s => s.ejercicioId === sel).forEach(s => { (porSesion[s.sesionId] = porSesion[s.sesionId] || []).push(s); });
  const puntos = Object.values(porSesion).map(xs => ({
    fecha: xs[0].fecha, total: xs.reduce((n, x) => n + x.valor, 0), series: xs.length,
    carga: nombreCarga(xs[0].cargaId, xs[0].pesoKg), corta: xs[0].cargaId === 'manc_ajustable' ? `${numES(xs[0].pesoKg)}kg` : (CARGAS[xs[0].cargaId].tipo === 'goma' ? 'G' : '') + CARGAS[xs[0].cargaId].corto,
    detalle: xs.sort((a, b) => a.numSerie - b.numSerie).map(x => x.valor).join(' · '),
  })).sort((a, b) => a.fecha.localeCompare(b.fecha));

  $app.innerHTML = `
    <div class="tarjeta">
      <label class="bloque">Ejercicio <select id="sel-ej">${conDatos.map(e => `<option value="${e}" ${e === sel ? 'selected' : ''}>${esc(EJERCICIOS[e].nombre)}</option>`).join('')}</select></label>
      ${grafico(puntos, ex)}
      <p class="suave peque">Total de ${ex.medida === 'segundos' ? 'segundos' : 'repeticiones'} por sesión. Las líneas discontinuas marcan un cambio de carga.</p>
    </div>
    <div class="tabla-envoltura"><table><thead><tr><th class="izq">Fecha</th><th class="izq">Carga</th><th class="izq">Series</th><th>Total</th></tr></thead>
      <tbody>${puntos.slice().reverse().map(p => `<tr><td class="izq">${fmtFecha(p.fecha)}</td><td class="izq">${esc(p.carga)}</td><td class="izq">${p.detalle}</td><td>${p.total}</td></tr>`).join('')}</tbody></table></div>`;
  document.getElementById('sel-ej').addEventListener('change', e => { progreso.ej = e.target.value; vistaProgreso(); });
}
const progreso = { ej: null };

function grafico(p, ex) {
  const W = 340, H = 200, iz = 36, de = 12, ar = 16, ab = 36;
  if (p.length === 1) p = [p[0]];
  const maxY = Math.max(...p.map(x => x.total), ex.max * ex.series) * 1.1;
  const X = i => p.length === 1 ? (iz + W - de) / 2 : iz + i * (W - iz - de) / (p.length - 1);
  const Y = v => H - ab - (v / maxY) * (H - ar - ab);
  const pasos = 4, ticks = Array.from({ length: pasos + 1 }, (_, i) => Math.round(maxY * i / pasos));
  const linea = p.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.total).toFixed(1)}`).join('');
  const cambios = p.map((x, i) => (i && x.carga !== p[i - 1].carga) ? `<line x1="${(X(i) + X(i - 1)) / 2}" x2="${(X(i) + X(i - 1)) / 2}" y1="${ar}" y2="${H - ab}" class="g-cambio"/>` : '').join('');
  const cada = Math.ceil(p.length / 6);
  return `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="Evolución de ${esc(ex.nombre)}">
    ${ticks.map(t => `<line x1="${iz}" x2="${W - de}" y1="${Y(t)}" y2="${Y(t)}" class="g-rejilla"/><text x="${iz - 6}" y="${Y(t) + 4}" text-anchor="end" class="g-txt">${t}</text>`).join('')}
    ${cambios}
    <path d="${linea}" class="g-linea"/>
    ${p.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.total)}" r="4" class="g-punto"/><text x="${X(i)}" y="${Y(x.total) - 9}" text-anchor="middle" class="g-txt g-carga">${esc(x.corta)}</text>`).join('')}
    ${p.map((x, i) => i % cada === 0 ? `<text x="${X(i)}" y="${H - ab + 18}" text-anchor="middle" class="g-txt">${x.fecha.slice(8)}/${Number(x.fecha.slice(5, 7))}</text>` : '').join('')}
  </svg>`;
}

// ---------- ajustes ----------
async function vistaAjustes() {
  $titulo.textContent = 'Ajustes';
  let persistente = null;
  if (navigator.storage && navigator.storage.persisted) { try { persistente = await navigator.storage.persisted(); } catch (e) { /* sin soporte */ } }
  $app.innerHTML = `
    <div class="tarjeta">
      <label class="bloque">Fecha de inicio del plan <input type="date" id="aj-inicio" value="${ajustes.fechaInicio}"></label>
      <div class="bloque">Días por semana
        <div class="segmentos">${[2, 3].map(n => `<button class="seg ${ajustes.diasPorSemana === n ? 'activo' : ''}" data-dpsem="${n}">${n} días</button>`).join('')}</div>
      </div>
      <div class="bloque">Días de entreno
        <div class="dias">${[1, 2, 3, 4, 5, 6, 0].map(n => `<label class="check"><input type="checkbox" data-dia="${n}" ${ajustes.diasEntreno.includes(n) ? 'checked' : ''}> ${DIAS[n]}</label>`).join('')}</div>
      </div>
      <label class="check"><input type="checkbox" id="aj-manc" ${ajustes.mancuernas ? 'checked' : ''}> Tengo mancuernas de discos (permite registrar el peso)</label>
    </div>
    <div class="tarjeta">
      <h2>Copia de seguridad</h2>
      <p class="suave">Los datos se guardan solo en este dispositivo. Exporta una copia de vez en cuando.</p>
      <div class="menu">
        <button class="sec" data-exportar="json">Exportar JSON</button>
        <button class="sec" data-exportar="csv">Exportar CSV</button>
        <label class="sec boton-archivo">Importar JSON<input type="file" accept="application/json,.json" id="aj-importar" hidden></label>
      </div>
      <p class="suave peque">Almacenamiento persistente: ${persistente === null ? 'no disponible en este navegador' : persistente ? 'activado' : 'no activado (instala la app en la pantalla de inicio)'}.</p>
    </div>
    <p class="suave peque centro">Fuerza en casa · versión 1</p>`;

  document.getElementById('aj-inicio').addEventListener('change', e => guardarAjustes({ fechaInicio: e.target.value }));
  document.getElementById('aj-manc').addEventListener('change', e => guardarAjustes({ mancuernas: e.target.checked }));
  document.getElementById('aj-importar').addEventListener('change', importar);
}

async function guardarAjustes(cambios, repintar) {
  ajustes = { ...ajustes, ...cambios };
  if (cambios.diasPorSemana) {
    ajustes.diasEntreno = cambios.diasPorSemana === 2 ? [2, 5] : [2, 4, 6];
  }
  await DB.guardar('ajustes', ajustes, 'ajustes');
  aviso('Ajustes guardados', 1200);
  if (repintar) vistaAjustes();
}

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

async function exportar(tipo) {
  const sesiones = await DB.todos('sesiones');
  const series = await DB.todos('series');
  const sello = hoy();
  if (tipo === 'json') {
    descargar(`fuerza-${sello}.json`, JSON.stringify({ version: 1, exportado: new Date().toISOString(), ajustes, sesiones, series }, null, 2), 'application/json');
    return;
  }
  const porId = Object.fromEntries(sesiones.map(s => [s.id, s]));
  const campo = v => { const t = String(v ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const filas = [['fecha', 'rutina', 'semana', 'ejercicio', 'serie', 'medida', 'valor', 'carga', 'peso_kg', 'rir', 'dolor', 'nota']];
  series.slice().sort((a, b) => (a.fecha + a.sesionId + a.ejercicioId + pad(a.numSerie)).localeCompare(b.fecha + b.sesionId + b.ejercicioId + pad(b.numSerie)))
    .forEach(s => {
      const ses = porId[s.sesionId] || {};
      filas.push([s.fecha, ses.rutina || '', ses.semanaPlan || '', (EJERCICIOS[s.ejercicioId] || {}).nombre || s.ejercicioId, s.numSerie, s.medida, s.valor, s.cargaId, s.pesoKg != null ? numES(s.pesoKg) : '', s.rir ?? '', s.dolor ? 'sí' : 'no', s.notaTecnica || '']);
    });
  descargar(`fuerza-${sello}.csv`, '\ufeff' + filas.map(f => f.map(campo).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
}

async function importar(e) {
  const archivo = e.target.files[0];
  if (!archivo) return;
  try {
    const datos = JSON.parse(await archivo.text());
    if (datos.version !== 1 || !Array.isArray(datos.sesiones) || !Array.isArray(datos.series)) throw new Error('El archivo no es una copia de esta app.');
    const reemplazar = confirm(`El archivo tiene ${datos.sesiones.length} sesiones.\n\nAceptar: reemplazar los datos actuales.\nCancelar: combinarlos con los actuales.`);
    await DB.vaciarYCargar(datos, reemplazar);
    if (datos.ajustes) ajustes = { ...AJUSTES_DEFECTO, ...datos.ajustes };
    estado = null;
    aviso('Datos importados');
    vistaAjustes();
  } catch (err) {
    aviso('No se pudo importar: ' + err.message, 4000);
  }
}

// ---------- eventos (delegación) ----------
$app.addEventListener('click', async e => {
  const b = e.target.closest('button, [data-ir]');
  if (!b) return;
  const d = b.dataset;
  if (d.ir !== undefined) return ir(d.ir);
  if (d.empezar) return empezar(d.empezar);
  if (d.exportar) return exportar(d.exportar);
  if (d.borrar) return borrarSesion(d.borrar);
  if (d.dpsem) return guardarAjustes({ diasPorSemana: Number(d.dpsem) }, true);
  if (!estado) return;
  if (d.carga) { const [ej, i, c] = d.carga.split('|'); const r = estado.filas[ej][+i]; r.cargaId = c; if (c !== 'manc_ajustable') r.pesoKg = null; return pintarSesion(); }
  if (d.delta) { const [ej, i, dl] = d.delta.split('|'); const ex = EJERCICIOS[ej]; const r = estado.filas[ej][+i]; r.valor = Math.max(0, r.valor + Number(dl) * (ex.medida === 'segundos' ? 5 : 1)); const el = document.getElementById(`v-${ej}-${i}`); if (el) el.textContent = r.valor; return; }
  if (d.crono) { const [ej, i] = d.crono.split('|'); return alternarCrono(ej, +i); }
  if (d.guardar) { const [ej, i] = d.guardar.split('|'); if (estado.crono && estado.crono.clave === d.guardar) pararCrono(); return guardarSerie(ej, +i); }
  if (d.mas) { const f = estado.filas[d.mas]; const u = f[f.length - 1]; f.push({ cargaId: u.cargaId, pesoKg: u.pesoKg, valor: u.valor, rir: '', id: null }); return pintarSesion(); }
  if (d.terminar) { estado.terminando = true; estado.sensacion = estado.sesion.sensacionGeneral || null; pintarSesion(); window.scrollTo(0, document.body.scrollHeight); return; }
  if (d.sens) { estado.sensacion = Number(d.sens); const n = document.getElementById('notas-sesion'); if (n) estado.sesion.notas = n.value; return pintarSesion(); }
  if (d.finalizar) return finalizar();
  if (d.descartar) { if (confirm('¿Descartar esta sesión? Se borrarán las series guardadas.')) { const id = estado.sesion.id; const ss = await DB.porIndice('series', 'sesionId', id); await DB.borrarSesion(id, ss.map(s => s.id)); estado = null; pararDescanso(); ir(''); } }
});

$app.addEventListener('change', async e => {
  const d = e.target.dataset;
  if (d.dia !== undefined) {
    const dias = [...document.querySelectorAll('[data-dia]')].filter(x => x.checked).map(x => Number(x.dataset.dia)).sort();
    return guardarAjustes({ diasEntreno: dias });
  }
  if (!estado) return;
  if (d.rir) { const [ej, i] = d.rir.split('|'); estado.filas[ej][+i].rir = e.target.value; return; }
  if (d.peso) { const [ej, i] = d.peso.split('|'); estado.filas[ej][+i].pesoKg = parseFloat(String(e.target.value).replace(',', '.')) || null; return; }
  if (d.dolor) { estado.extra[d.dolor].dolor = e.target.checked; return actualizarExtra(d.dolor); }
  if (d.nota) { estado.extra[d.nota].nota = e.target.value; return actualizarExtra(d.nota); }
});

$app.addEventListener('toggle', e => {
  const d = e.target;
  if (!estado || !d.dataset || !d.dataset.como) return;
  if (d.open) estado.abiertos.add(d.dataset.como); else estado.abiertos.delete(d.dataset.como);
}, true);

// ---------- arranque ----------
(async function iniciar() {
  try {
    const guardados = await DB.obtener('ajustes', 'ajustes');
    if (guardados) ajustes = { ...AJUSTES_DEFECTO, ...guardados };
  } catch (e) {
    $app.innerHTML = '<div class="tarjeta"><p>Este navegador no permite guardar datos (IndexedDB). Abre la app en Chrome o Safari, fuera del modo incógnito.</p></div>';
    return;
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
})();
