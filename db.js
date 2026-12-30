// Acceso a IndexedDB sin dependencias
'use strict';

const DB = (() => {
  const NOMBRE = 'fuerza-en-casa', VERSION = 1;
  let conexion = null;

  function abrir() {
    if (conexion) return Promise.resolve(conexion);
    return new Promise((ok, mal) => {
      const req = indexedDB.open(NOMBRE, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('ajustes')) db.createObjectStore('ajustes');
        if (!db.objectStoreNames.contains('sesiones')) {
          const s = db.createObjectStore('sesiones', { keyPath: 'id' });
          s.createIndex('fecha', 'fecha');
        }
        if (!db.objectStoreNames.contains('series')) {
          const s = db.createObjectStore('series', { keyPath: 'id' });
          s.createIndex('sesionId', 'sesionId');
          s.createIndex('ejercicioId', 'ejercicioId');
        }
      };
      req.onsuccess = () => { conexion = req.result; ok(conexion); };
      req.onerror = () => mal(req.error);
    });
  }

  function peticion(almacen, modo, fn) {
    return abrir().then(db => new Promise((ok, mal) => {
      const tx = db.transaction(almacen, modo);
      const resultado = fn(tx);
      tx.oncomplete = () => ok(resultado && 'result' in resultado ? resultado.result : resultado);
      tx.onerror = () => mal(tx.error);
      tx.onabort = () => mal(tx.error);
    }));
  }

  return {
    obtener: (almacen, clave) => peticion(almacen, 'readonly', tx => tx.objectStore(almacen).get(clave)),
    todos: (almacen) => peticion(almacen, 'readonly', tx => tx.objectStore(almacen).getAll()),
    porIndice: (almacen, indice, valor) => peticion(almacen, 'readonly', tx => tx.objectStore(almacen).index(indice).getAll(valor)),
    guardar: (almacen, valor, clave) => peticion(almacen, 'readwrite', tx => { tx.objectStore(almacen).put(valor, clave); }),
    borrar: (almacen, clave) => peticion(almacen, 'readwrite', tx => { tx.objectStore(almacen).delete(clave); }),
    borrarSesion: (sesionId, idsSeries) => peticion(['sesiones', 'series'], 'readwrite', tx => {
      tx.objectStore('sesiones').delete(sesionId);
      idsSeries.forEach(id => tx.objectStore('series').delete(id));
    }),
    vaciarYCargar: (datos, reemplazar) => peticion(['ajustes', 'sesiones', 'series'], 'readwrite', tx => {
      if (reemplazar) {
        tx.objectStore('sesiones').clear();
        tx.objectStore('series').clear();
      }
      if (datos.ajustes) tx.objectStore('ajustes').put(datos.ajustes, 'ajustes');
      (datos.sesiones || []).forEach(s => tx.objectStore('sesiones').put(s));
      (datos.series || []).forEach(s => tx.objectStore('series').put(s));
    }),
  };
})();
