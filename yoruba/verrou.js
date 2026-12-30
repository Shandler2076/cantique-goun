/* Le recueil est chiffré (AES-256-GCM). Le code d'accès ne quitte jamais l'appareil. */
{
const V = document.getElementById('verrou'), champ = document.getElementById('code'), err = document.getElementById('verr'), bouton = document.getElementById('ouvrir');
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const propre = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const clair = async (cle, d) => crypto.subtle.decrypt({name: 'AES-GCM', iv: d.slice(0, 12)}, await crypto.subtle.importKey('raw', cle, 'AES-GCM', false, ['decrypt']), d.slice(12));
const memo = {lire: () => { try { return localStorage.getItem('cy.code'); } catch (e) { return null; } }, mettre: c => { try { c ? localStorage.setItem('cy.code', c) : localStorage.removeItem('cy.code'); } catch (e) {} }};
const charger = async (u, t) => { const r = await fetch(u); if (!r.ok) throw Error('reseau'); return r[t](); };

async function ouvrir(code) {
  const acces = await charger('acces.json', 'json');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(propre(code)), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: b64(acces.sel), iterations: acces.tours}, base, 384));
  const id = [...bits.slice(32)].map(x => x.toString(16).padStart(2, '0')).join('');
  if (!acces.cles[id]) return false;
  const moi = JSON.parse(new TextDecoder().decode(await clair(bits.slice(0, 32), b64(acces.cles[id]))));
  const d = JSON.parse(new TextDecoder().decode(await clair(b64(moi.cle), new Uint8Array(await charger('recueil.bin', 'arrayBuffer')))));
  window.LIVRE = d.livre; window.IMAGES = d.images;
  window.ACCES = {invitations: moi.invitations || null, oublier: () => { memo.mettre(null); location.replace(location.pathname); }};
  return true;
}
function demarrer() {
  V.hidden = true;
  const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s);
}
async function essayer(code, manuel) {
  bouton.disabled = true; err.textContent = manuel ? 'Ouverture…' : '';
  try {
    if (await ouvrir(code)) { memo.mettre(propre(code)); demarrer(); return; }
    memo.mettre(null); err.textContent = manuel ? 'Ce code n’est pas valable. Vérifiez chaque caractère.' : 'Votre code n’est plus valable. Demandez-en un nouveau.';
  } catch (e) { err.textContent = 'Le recueil n’a pas pu être chargé. Vérifiez la connexion Internet, puis réessayez.'; champ.value = code; }
  V.hidden = false; bouton.disabled = false;
}
document.getElementById('vf').addEventListener('submit', e => { e.preventDefault(); if (propre(champ.value)) essayer(champ.value, true); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
const lien = location.hash.match(/^#cle-([A-Za-z0-9-]+)$/);
if (lien) history.replaceState(null, '', location.pathname);
const code = lien ? lien[1] : memo.lire();
if (code) essayer(code, !!lien); else V.hidden = false;
}
