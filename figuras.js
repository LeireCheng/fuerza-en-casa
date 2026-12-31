// Figuras esquemáticas (posición inicial en gris, final en color) y pasos de técnica por ejercicio
'use strict';

const POSES = {
  gobS: { hx: 117, hy: 40, sx: 115, sy: 52, px: 113, py: 100, k1x: 112, k1y: 135, a1x: 110, a1y: 170, k2x: 112, k2y: 135, a2x: 110, a2y: 170, ex: 126, ey: 76, wx: 124, wy: 56 },
  gobE: { hx: 128, hy: 94, sx: 123, sy: 106, px: 96, py: 146, k1x: 130, k1y: 141, a1x: 110, a1y: 170, k2x: 130, k2y: 141, a2x: 110, a2y: 170, ex: 140, ey: 124, wx: 130, wy: 104 },
  pushS: { hx: 179, hy: 70, sx: 172, sy: 81, px: 126, py: 121, k1x: 97, k1y: 147, a1x: 70, a1y: 170, k2x: 97, k2y: 147, a2x: 70, a2y: 170, ex: 174, ey: 96, wx: 175, wy: 110 },
  pushE: { hx: 190, hy: 91, sx: 180, sy: 100, px: 130, py: 131, k1x: 99, k1y: 152, a1x: 70, a1y: 170, k2x: 99, k2y: 152, a2x: 70, a2y: 170, ex: 164, ey: 96, wx: 175, wy: 110 },
  rowS: { hx: 130, hy: 92, sx: 118, sy: 98, px: 70, py: 102, k1x: 65, k1y: 136, a1x: 60, a1y: 170, k2x: 92, k2y: 136, a2x: 95, a2y: 170, ex: 118, ey: 124, wx: 118, wy: 148, e2x: 140, e2y: 112, w2x: 158, w2y: 125 },
  rowE: { hx: 130, hy: 92, sx: 118, sy: 98, px: 70, py: 102, k1x: 65, k1y: 136, a1x: 60, a1y: 170, k2x: 92, k2y: 136, a2x: 95, a2y: 170, ex: 98, ey: 88, wx: 106, wy: 110, e2x: 140, e2y: 112, w2x: 158, w2y: 125 },
  brS: { hx: 40, hy: 160, sx: 55, sy: 163, px: 112, py: 166, k1x: 140, k1y: 134, a1x: 155, a1y: 170, k2x: 140, k2y: 134, a2x: 155, a2y: 170, ex: 80, ey: 166, wx: 100, wy: 167 },
  brE: { hx: 40, hy: 160, sx: 55, sy: 163, px: 115, py: 137, k1x: 146, k1y: 126, a1x: 155, a1y: 170, k2x: 146, k2y: 126, a2x: 155, a2y: 170, ex: 80, ey: 166, wx: 100, wy: 167 },
  latS: { hx: 113, hy: 40, sx: 113, sy: 52, px: 113, py: 100, k1x: 106, k1y: 135, a1x: 103, a1y: 170, k2x: 120, k2y: 135, a2x: 123, a2y: 170, ex: 102, ey: 76, wx: 99, wy: 98, e2x: 124, e2y: 76, w2x: 127, w2y: 98, db: 1, db2: 1 },
  latE: { hx: 113, hy: 40, sx: 113, sy: 52, px: 113, py: 100, k1x: 106, k1y: 135, a1x: 103, a1y: 170, k2x: 120, k2y: 135, a2x: 123, a2y: 170, ex: 90, ey: 56, wx: 66, wy: 58, e2x: 136, e2y: 56, w2x: 160, w2y: 58, db: 1, db2: 1 },
  plank: { hx: 170, hy: 145, sx: 156, sy: 152, px: 110, py: 158, k1x: 75, k1y: 163, a1x: 40, a1y: 168, k2x: 75, k2y: 163, a2x: 40, a2y: 168, ex: 156, ey: 168, wx: 184, wy: 168 },
  rdlS: { hx: 117, hy: 40, sx: 115, sy: 52, px: 113, py: 100, k1x: 112, k1y: 135, a1x: 110, a1y: 170, k2x: 112, k2y: 135, a2x: 110, a2y: 170, ex: 116, ey: 77, wx: 117, wy: 101 },
  rdlE: { hx: 147, hy: 79, sx: 135, sy: 84, px: 92, py: 104, k1x: 116, k1y: 136, a1x: 110, a1y: 170, k2x: 116, k2y: 136, a2x: 110, a2y: 170, ex: 134, ey: 108, wx: 132, wy: 132 },
  prS: { hx: 113, hy: 40, sx: 113, sy: 52, px: 113, py: 100, k1x: 106, k1y: 135, a1x: 103, a1y: 170, k2x: 120, k2y: 135, a2x: 123, a2y: 170, ex: 94, ey: 70, wx: 95, wy: 48, e2x: 132, e2y: 70, w2x: 131, w2y: 48 },
  prE: { hx: 113, hy: 40, sx: 113, sy: 52, px: 113, py: 100, k1x: 106, k1y: 135, a1x: 103, a1y: 170, k2x: 120, k2y: 135, a2x: 123, a2y: 170, ex: 90, ey: 36, wx: 94, wy: 10, e2x: 136, e2y: 36, w2x: 132, w2y: 10 },
  luS: { hx: 113, hy: 40, sx: 113, sy: 52, px: 113, py: 100, k1x: 114, k1y: 135, a1x: 113, a1y: 170, k2x: 112, k2y: 135, a2x: 111, a2y: 170, ex: 114, ey: 77, wx: 114, wy: 101 },
  luE: { hx: 100, hy: 75, sx: 100, sy: 87, px: 100, py: 135, k1x: 135, k1y: 135, a1x: 135, a1y: 170, k2x: 96, k2y: 166, a2x: 62, a2y: 168, ex: 101, ey: 112, wx: 102, wy: 134 },
  puS: { hx: 122, hy: 50, sx: 113, sy: 62, px: 113, py: 110, k1x: 104, k1y: 144, a1x: 84, a1y: 162, k2x: 104, k2y: 144, a2x: 84, a2y: 162, ex: 113, ey: 38, wx: 113, wy: 14 },
  puE: { hx: 122, hy: 6, sx: 113, sy: 24, px: 113, py: 72, k1x: 104, k1y: 106, a1x: 84, a1y: 124, k2x: 104, k2y: 106, a2x: 84, a2y: 124, ex: 126, ey: 40, wx: 116, wy: 14 },
  hang: { hx: 122, hy: 50, sx: 113, sy: 62, px: 113, py: 110, k1x: 112, k1y: 140, a1x: 110, a1y: 162, k2x: 112, k2y: 140, a2x: 110, a2y: 162, ex: 113, ey: 38, wx: 113, wy: 14 },
  dbS: { hx: 40, hy: 160, sx: 55, sy: 163, px: 110, py: 165, k1x: 110, k1y: 132, a1x: 142, a1y: 132, k2x: 110, k2y: 132, a2x: 142, a2y: 132, ex: 57, ey: 139, wx: 58, wy: 115, e2x: 57, e2y: 139, w2x: 58, w2y: 115 },
  dbE: { hx: 40, hy: 160, sx: 55, sy: 163, px: 110, py: 165, k1x: 110, k1y: 132, a1x: 142, a1y: 132, k2x: 140, k2y: 160, a2x: 174, a2y: 158, ex: 57, ey: 139, wx: 58, wy: 115, e2x: 34, e2y: 146, w2x: 12, w2y: 138 },
  ruS: { hx: 124, hy: 102, sx: 112, sy: 112, px: 72, py: 132, k1x: 60, k1y: 168, a1x: 30, a1y: 168, k2x: 60, k2y: 168, a2x: 30, a2y: 168, ex: 115, ey: 136, wx: 118, wy: 160 },
  ruE: { hx: 158, hy: 134, sx: 145, sy: 140, px: 100, py: 152, k1x: 60, k1y: 168, a1x: 30, a1y: 168, k2x: 60, k2y: 168, a2x: 30, a2y: 168, ex: 160, ey: 150, wx: 175, wy: 160 },
};

function figura(p, cls) {
  let s = `<g class="${cls}"><circle cx="${p.hx}" cy="${p.hy}" r="8"/>` +
    `<path d="M${p.sx} ${p.sy}L${p.px} ${p.py}L${p.k1x} ${p.k1y}L${p.a1x} ${p.a1y}M${p.px} ${p.py}L${p.k2x} ${p.k2y}L${p.a2x} ${p.a2y}M${p.sx} ${p.sy}L${p.ex} ${p.ey}L${p.wx} ${p.wy}"/>`;
  if (p.e2x) s += `<path d="M${p.sx} ${p.sy}L${p.e2x} ${p.e2y}L${p.w2x} ${p.w2y}"/>`;
  if (p.db) s += `<rect class="pesa" x="${p.wx - 7}" y="${p.wy - 3}" width="14" height="6" rx="2"/>`;
  if (p.db2) s += `<rect class="pesa" x="${p.w2x - 7}" y="${p.w2y - 3}" width="14" height="6" rx="2"/>`;
  return s + '</g>';
}
const goma = (d, fin) => `<path class="${fin ? 'goma-fin' : 'goma-ini'}" d="${d}"/>`;
const PROPS = {
  mesa: '<rect class="prop" x="168" y="110" width="48" height="60" rx="3"/>',
  silla: '<path class="prop" d="M145 125H195M150 125V170M190 125V170M195 125V85"/>',
  barra: '<path class="prop fino" d="M66 -10V171M190 -10V171"/><path class="prop grueso" d="M62 14H194"/>',
};

// ini / fin: claves de POSES (fin puede faltar si es una postura fija). props: SVG extra.
const COMO = {
  sentadilla_goma: { ini: 'gobS', fin: 'gobE', props: '',
    pasos: ['Pisa la goma con los pies a la anchura de los hombros y pásala por detrás de los hombros, sujetándola con las manos.', 'Baja sentando la cadera atrás y abajo, con las rodillas en la línea de los pies.', 'Talones siempre apoyados y pecho alto. Baja hasta donde mantengas la espalda recta.', 'Sube empujando el suelo con todo el pie.'] },
  flexiones_inclinadas: { ini: 'pushS', fin: 'pushE', props: PROPS.mesa,
    pasos: ['Manos en el borde de una mesa o del sofá, algo más abiertas que los hombros.', 'Cuerpo en línea recta de la cabeza a los talones; aprieta abdomen y glúteos.', 'Baja el pecho hacia el borde con los codos a unos 45° del cuerpo, no abiertos en cruz.', 'Empuja hasta estirar los brazos. Cuanto más baja la superficie, más difícil.'] },
  remo_goma: { ini: 'rowS', fin: 'rowE', props: PROPS.silla + goma('M118 148L95 170', false) + goma('M106 110L95 170', true),
    pasos: ['Pisa la goma con el pie del lado que trabaja y apoya la otra mano en una silla.', 'Espalda plana, casi paralela al suelo, y brazo estirado.', 'Tira del codo hacia la cadera, no hacia el hombro, sin girar el tronco.', 'Baja despacio hasta estirar el brazo.'] },
  puente_gluteo: { ini: 'brS', fin: 'brE', props: '',
    pasos: ['Túmbate boca arriba con las rodillas dobladas y los pies cerca del culo.', 'Pasa la goma sobre la cadera y sujeta los extremos contra el suelo con las manos.', 'Empuja con los talones y sube hasta alinear rodillas, cadera y hombros.', 'Aprieta los glúteos arriba 1-2 s sin arquear la lumbar y baja despacio.'] },
  elevaciones_laterales: { ini: 'latS', fin: 'latE', props: '',
    pasos: ['De pie, una mancuerna (o la goma pisada) en cada mano, a los lados.', 'Codos ligeramente doblados durante todo el movimiento.', 'Sube los brazos hacia los lados hasta la altura de los hombros, no más.', 'Baja despacio, en 2-3 s. Sin balancear el cuerpo.'] },
  plancha: { ini: null, fin: 'plank', props: '',
    pasos: ['Antebrazos en el suelo, codos debajo de los hombros.', 'Cuerpo en línea recta de la cabeza a los talones.', 'Aprieta abdomen y glúteos; la cadera no debe hundirse ni subir.', 'Respira con normalidad. Si la lumbar se hunde, para la serie.'] },
  plancha_rueda: { ini: null, fin: 'plank', props: '',
    pasos: ['Igual que la plancha frontal: antebrazos en el suelo y cuerpo recto.', 'Aprieta abdomen y glúteos sin dejar que la cadera se hunda.', 'Prepara la zona media para la rueda abdominal de la semana 3.'] },
  peso_muerto_rumano_goma: { ini: 'rdlS', fin: 'rdlE', props: goma('M117 101L110 170', false) + goma('M132 132L112 170', true),
    pasos: ['Pisa la goma con los dos pies y sujétala con los brazos estirados.', 'Rodillas algo dobladas y fijas durante todo el movimiento.', 'Lleva la cadera hacia atrás, como para cerrar una puerta con el culo, con las manos cerca de las piernas.', 'Para cuando notes tensión detrás de los muslos y sube apretando los glúteos. Espalda recta siempre.'] },
  press_hombros_goma: { ini: 'prS', fin: 'prE', props: goma('M95 48L103 170M131 48L123 170', false) + goma('M94 10L103 170M132 10L123 170', true),
    pasos: ['Pisa la goma y sube los extremos hasta la altura de los hombros.', 'Aprieta glúteos y abdomen para no arquear la lumbar.', 'Sube las manos en vertical hasta estirar los brazos, sin encoger los hombros hacia las orejas.', 'Baja despacio hasta los hombros.'] },
  zancada_atras: { ini: 'luS', fin: 'luE', props: '',
    pasos: ['De pie, con los pies a la anchura de la cadera. Si hace falta, apóyate en una pared o silla.', 'Da un paso largo hacia atrás.', 'Baja en vertical hasta que la rodilla de atrás casi roce el suelo; el peso va en el pie de delante.', 'Vuelve empujando con el pie de delante. Haz todas las de un lado y luego el otro.'] },
  dominada_asistida: { ini: 'puS', fin: 'puE', props: PROPS.barra + goma('M108 14L104 144', false) + goma('M108 14L104 106', true),
    pasos: ['Pasa la goma por la barra y mete una rodilla (o un pie) en el lazo.', 'Agarra la barra algo más abierto que los hombros, palmas hacia delante.', 'Empieza bajando las escápulas y tira llevando el pecho hacia la barra.', 'Baja despacio, en 2-3 s, hasta estirar los brazos del todo. Goma 30 = más ayuda.'] },
  colgarse_barra: { ini: null, fin: 'hang', props: PROPS.barra,
    pasos: ['Agarra la barra algo más abierto que los hombros y cuélgate con los brazos estirados.', 'Baja las escápulas, alejando los hombros de las orejas.', 'Mantén el cuerpo quieto y el abdomen firme.', 'Si no llegas a los segundos, apoya un poco los pies en una silla.'] },
  dead_bug: { ini: 'dbS', fin: 'dbE', props: '',
    pasos: ['Boca arriba, brazos estirados hacia el techo y rodillas dobladas a 90° sobre la cadera.', 'Pega la zona lumbar al suelo y mantenla así todo el ejercicio.', 'Estira a la vez un brazo hacia atrás y la pierna contraria hacia delante, sin tocar el suelo.', 'Vuelve al centro y cambia de lado. Si la lumbar se despega, acorta el recorrido.'] },
  rueda_abdominal: { ini: 'ruS', fin: 'ruE', props: '<circle class="rueda-ini" cx="118" cy="162" r="8"/><circle class="rueda-fin" cx="175" cy="162" r="8"/>',
    pasos: ['De rodillas sobre la esterilla, manos en la rueda debajo de los hombros.', 'Mete un poco la pelvis y aprieta el abdomen.', 'Rueda hacia delante solo hasta donde puedas volver sin que la lumbar se hunda.', 'Vuelve tirando con el abdomen. Empieza con un recorrido corto y alárgalo poco a poco.'] },
};

function figuraSVG(ejId) {
  const c = COMO[ejId];
  if (!c) return '';
  return `<svg class="figura" viewBox="0 -14 226 192" role="img" aria-label="Figura de ${EJERCICIOS[ejId].nombre}">
    <line class="suelo" x1="4" x2="222" y1="171" y2="171"/>
    ${c.props}
    ${c.ini ? figura(POSES[c.ini], 'f-ini') : ''}
    ${figura(POSES[c.fin], 'f-fin')}
  </svg>`;
}
