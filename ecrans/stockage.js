// « Mes projets » : enregistrés dans le téléphone (IndexedDB), jamais envoyés sur internet.

const BASE = 'app-flutes';
const TABLE = 'projets';

function ouvrir() {
  return new Promise((resoudre, rejeter) => {
    const req = indexedDB.open(BASE, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(TABLE, { keyPath: 'id' });
    req.onsuccess = () => resoudre(req.result);
    req.onerror = () => rejeter(req.error);
  });
}

async function operation(mode, action) {
  const base = await ouvrir();
  return new Promise((resoudre, rejeter) => {
    const t = base.transaction(TABLE, mode);
    const req = action(t.objectStore(TABLE));
    t.oncomplete = () => resoudre(req?.result);
    t.onerror = () => rejeter(t.error);
  });
}

export const listerProjets = async () =>
  ((await operation('readonly', (s) => s.getAll())) ?? []).sort((a, b) => b.modifie - a.modifie);
export const enregistrerProjet = (projet) => operation('readwrite', (s) => s.put({ ...projet, modifie: Date.now() }));
export const supprimerProjet = (id) => operation('readwrite', (s) => s.delete(id));
export const nouvelId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
