// Catálogo fijo del plan «Plan de fuerza en casa (iniciación)»
'use strict';

const CARGAS = {
  goma10: { nombre: 'Goma 10', corto: '10', tipo: 'goma' },
  goma20: { nombre: 'Goma 20', corto: '20', tipo: 'goma' },
  goma30: { nombre: 'Goma 30', corto: '30', tipo: 'goma' },
  manc1_5: { nombre: 'Mancuernas 1,5 kg', corto: '1,5 kg', tipo: 'mancuerna' },
  manc_ajustable: { nombre: 'Mancuernas', corto: 'Manc.', tipo: 'mancuerna_ajustable' },
  peso_corporal: { nombre: 'Peso corporal', corto: 'Corporal', tipo: 'ninguno' },
  sin_goma: { nombre: 'Sin goma', corto: 'Sin goma', tipo: 'ninguno' },
  rueda: { nombre: 'Rueda abdominal', corto: 'Rueda', tipo: 'accesorio' },
  barra: { nombre: 'Barra', corto: 'Barra', tipo: 'accesorio' },
};

// cargas: opciones en orden de dificultad creciente.
// ajustable: admite mancuernas de discos cuando están activadas en Ajustes.
// paso: incremento sugerido en kg con mancuernas ajustables.
const EJERCICIOS = {
  sentadilla_goma: { nombre: 'Sentadilla con goma', series: 3, min: 10, max: 15, medida: 'reps', porLado: false, cargas: ['goma20', 'goma30'], todas: ['goma10', 'goma20', 'goma30'], ajustable: true, paso: '1-2 kg', descanso: 90, alt: 'Con mancuernas: sentadilla goblet' },
  flexiones_inclinadas: { nombre: 'Flexiones inclinadas', series: 3, min: 6, max: 12, medida: 'reps', porLado: false, cargas: ['peso_corporal'], descanso: 90, alt: 'Cuanto más baja la superficie, más difícil' },
  remo_goma: { nombre: 'Remo a una mano con goma', series: 3, min: 10, max: 15, medida: 'reps', porLado: true, cargas: ['goma10', 'goma20'], todas: ['goma10', 'goma20', 'goma30'], ajustable: true, paso: '0,5-1 kg', descanso: 90, alt: 'Con mancuernas: remo con mancuerna' },
  puente_gluteo: { nombre: 'Puente de glúteo con goma', series: 3, min: 12, max: 15, medida: 'reps', porLado: false, cargas: ['goma20', 'goma30'], todas: ['goma10', 'goma20', 'goma30'], ajustable: true, paso: '1-2 kg', descanso: 90, alt: 'Con mancuernas: mancuerna sobre la cadera' },
  elevaciones_laterales: { nombre: 'Elevaciones laterales', series: 2, min: 12, max: 15, medida: 'reps', porLado: false, cargas: ['manc1_5', 'goma10'], ajustable: true, paso: '0,5-1 kg', descanso: 60, alt: '' },
  plancha: { nombre: 'Plancha frontal', series: 3, min: 20, max: 40, medida: 'segundos', porLado: false, cargas: ['peso_corporal'], descanso: 60, alt: '' },

  peso_muerto_rumano_goma: { nombre: 'Peso muerto rumano con goma', series: 3, min: 10, max: 15, medida: 'reps', porLado: false, cargas: ['goma20', 'goma30'], todas: ['goma10', 'goma20', 'goma30'], ajustable: true, paso: '1-2 kg', descanso: 90, alt: 'Con mancuernas: una en cada mano' },
  press_hombros_goma: { nombre: 'Press de hombros con goma', series: 3, min: 8, max: 12, medida: 'reps', porLado: false, cargas: ['goma10', 'goma20'], todas: ['goma10', 'goma20', 'goma30'], ajustable: true, paso: '0,5-1 kg', descanso: 90, alt: 'Con mancuernas: press con mancuernas' },
  zancada_atras: { nombre: 'Zancada atrás', series: 3, min: 6, max: 10, medida: 'reps', porLado: true, cargas: ['peso_corporal'], ajustable: true, paso: '1-2 kg', descanso: 90, alt: 'Con apoyo si hace falta' },
  dominada_asistida: { nombre: 'Dominada asistida con goma', series: 3, min: 3, max: 6, medida: 'reps', porLado: false, cargas: ['goma30', 'goma20', 'goma10', 'sin_goma'], descanso: 90, alt: 'La goma ayuda: goma 30 es la más fácil' },
  dead_bug: { nombre: 'Dead bug', series: 3, min: 6, max: 10, medida: 'reps', porLado: true, cargas: ['peso_corporal'], descanso: 60, alt: '' },
  rueda_abdominal: { nombre: 'Rueda abdominal de rodillas', series: 3, min: 5, max: 8, medida: 'reps', porLado: false, cargas: ['rueda'], descanso: 60, alt: 'Recorrido corto al principio' },

  // Sustituciones de las semanas 1-2
  colgarse_barra: { nombre: 'Colgarse de la barra', series: 3, min: 10, max: 20, medida: 'segundos', porLado: false, cargas: ['barra'], descanso: 60, alt: 'Junta las escápulas hacia abajo' },
  plancha_rueda: { nombre: 'Plancha (en lugar de rueda)', series: 3, min: 20, max: 30, medida: 'segundos', porLado: false, cargas: ['peso_corporal'], descanso: 60, alt: 'La rueda empieza en la semana 3' },
};

const RUTINAS = {
  A: ['sentadilla_goma', 'flexiones_inclinadas', 'remo_goma', 'puente_gluteo', 'elevaciones_laterales', 'plancha'],
  B: ['peso_muerto_rumano_goma', 'press_hombros_goma', 'zancada_atras', 'dominada_asistida', 'dead_bug', 'rueda_abdominal'],
};

const SUSTITUCIONES_INICIO = { dominada_asistida: 'colgarse_barra', rueda_abdominal: 'plancha_rueda' };

const FASES = [
  { desde: 1, hasta: 2, nombre: 'Aprender', series: 2, rir: '3-4', nota: 'Goma más fina. Bajar en 3 s, subir en 1-2 s.' },
  { desde: 3, hasta: 4, nombre: 'Consolidar', series: 3, rir: '3', nota: 'Elige la goma con la que llegues al rango alto con buena técnica.' },
  { desde: 5, hasta: 6, nombre: 'Progresar', series: 3, rir: '2-3', nota: 'Progresión doble: al llegar al máximo en todas las series, sube de goma.' },
  { desde: 7, hasta: 7, nombre: 'Progresar', series: 3, rir: '2', nota: 'Igual que las semanas 5-6.' },
  { desde: 8, hasta: 8, nombre: 'Descarga', series: 2, rir: '4', nota: 'Misma carga, menos series. Revisa el registro.' },
];

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
