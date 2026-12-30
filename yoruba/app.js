{
const L = window.LIVRE, C = L.chants, APP = window.Android;
const $ = s => document.querySelector(s), vue = $('#vue');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const image = n => (window.IMAGES && window.IMAGES[n]) || 'img/' + n;
document.documentElement.style.setProperty('--portrait', `url("${new URL(image('portrait.webp'), document.baseURI).href}")`);
const parId = {};
C.forEach((c, i) => { c.i = i; parId[c.id] = c; });

/* --- motifs dessinés d'après l'adirẹ, la toile teinte à l'indigo --- */
const M = [
  '<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="5"/>',
  '<path d="M24 3v42M3 24h42M9 9l30 30M39 9L9 39"/><circle cx="24" cy="24" r="8" fill="#17206a"/>',
  '<path d="M24 3l21 21-21 21L3 24zM24 13l11 11-11 11-11-11z"/><circle cx="24" cy="24" r="2.5"/>',
  '<path d="M24 45C8 34 8 14 24 3c16 11 16 31 0 42zM24 3v42M24 16l-9-5M24 16l9-5M24 27l-11-6M24 27l11-6M24 37l-8-5M24 37l8-5"/>',
  '<path d="M24 24c0-4 6-4 6 1 0 7-11 7-11-2 0-11 17-11 17 2 0 14-24 14-24-3C12 6 41 6 41 24"/>',
  '<path d="M4 9q10-9 20 0t20 0M4 21q10-9 20 0t20 0M4 33q10-9 20 0t20 0M4 45q10-9 20 0t20 0"/>',
  '<path d="M4 4h18v18H4zM26 26h18v18H26z"/><path d="M26 4l18 18M44 4L26 22M4 26l18 18M22 26L4 44"/>',
  '<path d="M4 30c8-16 26-16 34-3l7-7v16l-7-6C30 43 12 44 4 30z"/><circle cx="13" cy="27" r="2"/><path d="M21 21q5 8 0 17M28 20q5 8 0 18"/>',
  '<path d="M24 24C10 22 8 8 14 5s13 6 10 19zM24 24c14-2 16-16 10-19S21 11 24 24zM24 24C10 26 8 40 14 43s13-6 10-19zM24 24c14 2 16 16 10 19s-13-6-10-19z"/>'
];
const uri = (x, w, h) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h || w}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${x}</svg>`)}")`;
const motif = i => uri(M[i % M.length], 48);
const css = (k, v) => document.documentElement.style.setProperty(k, v);
css('--adire', uri(M.map((m, i) => `<g transform="translate(${i % 3 * 52 + 2} ${(i / 3 | 0) * 52 + 2})">${m}</g>`).join('') + '<path d="M0 0h156v156H0zM52 0v156M104 0v156M0 52h156M0 104h156" stroke-width="1"/>', 156));
css('--raie', uri('<path d="M2 2l5 5-5 5M12 2L7 7l5 5" stroke="#ff8f3f" stroke-width="1.6"/>', 14));
css('--dents', uri('<path d="M0 14L11 0l11 14z" fill="#000" stroke="none"/>', 22, 14));
css('--etoiles', uri('<g stroke="#ff8f3f" stroke-width="2"><path d="M9 2l7 7-7 7-7-7zM33 2l7 7-7 7-7-7zM57 2l7 7-7 7-7-7z"/></g>', 66, 18));

/* lignes : texte simple, réponse (tabulation) ou accolade {g, x} */
const plat = l => l.reduce((a, x) => a.concat(x.g || x), []);
const lp = t => { const p = t.split('\t'); return p[1] ? `<p class="rep"><span>${esc(p[0])}</span><b>${esc(p[1])}</b></p>` : `<p>${esc(t)}</p>`; };
const lignes = l => l.map(x => x.g ? `<div class="acc-g"><div>${x.g.map(lp).join('')}</div>${x.x ? `<em>${x.x}</em>` : ''}</div>` : lp(x)).join('');
const brut = l => l.map(x => (x.g ? x.g.join('\n') + (x.x ? ` (${x.x})` : '') : x).replace(/\t/g, ' ')).join('\n');

/* --- ce que l'utilisateur garde sur son téléphone --- */
const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem('cy.' + k)); return v == null ? d : v; } catch (e) { return d; } };
const garder = (k, v) => { try { localStorage.setItem('cy.' + k, JSON.stringify(v)); } catch (e) {} };
let favoris = lire('favoris', []), prog = lire('programme', []), recents = lire('recents', []), taille = lire('taille', 20), fond = lire('fond', 'auto');
let saisie = '', cherche = '', ordre = 'rubriques', posListe = {};

/* --- recherche sans accents ni apostrophes --- */
const norme = s => s.normalize('NFD').replace(/[\u0300-\u036f‘’']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
C.forEach(c => { c.nt = ' ' + norme(c.t); });
const texte = c => c.nx || (c.nx = ' ' + c.v.map(v => plat(v.l || []).map(norme).join(' ')).join(' '));
function trouver(q) {
  const n = norme(q); if (!n) return [];
  if (/^\d+$/.test(n)) return C.filter(c => String(c.n) === n).map(c => ({c, s: ''}));
  const g = n.match(/^goun (\d+)$/); if (g) return C.filter(c => (c.g || []).some(x => x[0] === g[1])).map(c => ({c, s: goun(c)[0]}));
  const a = [], b = [], d = [], e = [], mots = n.split(' ');
  for (const c of C) {
    if (c.nt.startsWith(' ' + n)) a.push({c, s: ''});
    else if (c.nt.includes(' ' + n)) b.push({c, s: ''});
    else if (c.g && c.g.some(x => (' ' + norme(x[1])).includes(' ' + n))) b.push({c, s: goun(c).join(' · ')});
    else if (texte(c).includes(' ' + n)) d.push({c, s: extrait(c, x => x.includes(' ' + n))});
    else if (c.r.some(r => norme(r).includes(n))) d.push({c, s: c.r.find(r => norme(r).includes(n))});
    else if (mots.length > 1 && mots.every(m => texte(c).includes(' ' + m) || c.nt.includes(' ' + m))) e.push({c, s: extrait(c, x => x.includes(' ' + mots[0]))});
  }
  return a.concat(b, d, e);
}
const goun = c => (c.g || []).map(x => `(Goun ${x[0]}) ${x[1]}`);
const extrait = (c, f) => { for (const v of c.v) for (const l of plat(v.l || [])) if (f(' ' + norme(l))) return l; return ''; };

/* --- morceaux d'écran --- */
const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  retour: ic('<path d="M15 5l-7 7 7 7"/>'), ruban: ic('<path d="M6 3h12v18l-6-5-6 5z"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'),
  ecran: ic('<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  loupe: ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>'), haut: ic('<path d="M6 15l6-6 6 6"/>'), efface: ic('<path d="M9 5h11v14H9l-6-7zM12 9l5 6M17 9l-5 6"/>')
};
const nom = c => String(c.n);
const ligne = (c, s) => `<li><a href="#${c.id}"><span class="n">${c.n}</span><span class="t">${esc(c.t)}${s ? `<small>${esc(s)}</small>` : ''}</span></a></li>`;
const liste = (a, f) => `<ul class="liste">${a.map(f || (c => ligne(c))).join('')}</ul>`;
const champ = () => `<label class="champ">${I.loupe}<input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Chercher un titre ou des paroles" aria-label="Chercher un titre ou des paroles" value="${esc(cherche)}"><button id="qx" aria-label="Effacer la recherche" ${cherche ? '' : 'hidden'}>${I.x}</button></label>`;
const barre = (ou, droite) => `<div class="barre"><div class="larg"><button data-a="retour" aria-label="Retour">${I.retour}</button><span class="ou">${esc(ou)}</span>${droite || ''}</div></div>`;

function resultats() {
  const r = trouver(cherche), max = 80;
  return `<div class="larg"><p class="vide" style="padding-top:14px">${r.length ? r.length + (r.length > 1 ? ' chants trouvés' : ' chant trouvé') + (r.length > max ? `, les ${max} premiers sont affichés` : '') : 'Aucun chant trouvé. Essayez un seul mot, sans accents.'}</p>${liste(r.slice(0, max), x => ligne(x.c, x.s))}<div class="fin"></div></div>`;
}
function lierChamp(apres) {
  const q = $('#q'), maj = () => { cherche = q.value; $('#qx').hidden = !cherche; apres(); };
  q.addEventListener('input', maj);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { q.blur(); const r = trouver(cherche); if (r.length === 1) aller(r[0].c.id); } });
  $('#qx').addEventListener('click', e => { e.preventDefault(); q.value = ''; maj(); q.focus(); });
}

/* --- écrans --- */
function bienvenue() {
  const p = L.page;
  vue.innerHTML = `<div class="bv"><div class="bv-haut"><img src="${image('logo.webp')}" alt="Logo : deux anges à la trompette et un triangle, « Et ils furent tous remplis de l’Esprit Saint, Actes 2:4 »" width="1182" height="582"><p class="bv-c">${p.slice(0, 4).map(l => `<span>${esc(l)}</span>`).join(' ')}</p></div>
  <div class="lisiere"></div><div class="bv-bas adire"><div class="bv-t"><h1>Cantique Yoruba</h1><p class="bv-r">Réalisé par<b>${esc(p[4])}</b></p></div><a class="bv-ok" href="#accueil">Ouvrir le recueil</a></div></div>`;
}
function accueil() {
  vue.innerHTML = `<div class="accueil adire" style="--voile:.1"><div class="larg"><h1>Cantique Yoruba</h1><p class="sous">${C.length} cantiques</p>${champ()}<div id="cadran"></div></div></div><div id="res" hidden></div>`;
  const maj = () => {
    const on = !!norme(cherche);
    $('#cadran').hidden = on; $('#res').hidden = !on;
    $('.accueil').style.minHeight = on ? '0' : '';
    document.body.classList.toggle('acc', !on);
    if (on) $('#res').innerHTML = resultats();
  };
  lierChamp(maj); cadran(); maj();
}
function cadran() {
  const c = parId['h' + saisie];
  const msg = c ? esc(c.t) + goun(c).slice(0, 1).map(g => `<small>${esc(g)}</small>`).join('') : saisie ? `Pas de cantique ${esc(saisie)} : les numéros vont de 1 à ${C.length}` : 'Tapez le numéro du cantique';
  $('#cadran').innerHTML = `<div class="num" aria-live="polite"><b class="${saisie ? '' : 'vide'}">${saisie || '000'}</b><span>${msg}</span></div>
  <div><div class="pave">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="t" data-v="${n}">${n}</button>`).join('')}<button data-a="eff" aria-label="Effacer">${I.efface}</button><button data-a="t" data-v="0">0</button><button class="ok" data-a="ouvrir" ${c ? '' : 'disabled'}>Ouvrir</button></div>
  ${recents.length ? `<div class="recents" aria-label="Derniers chants ouverts">${recents.map(i => parId[i]).filter(Boolean).map(c => `<a href="#${c.id}"><b>${c.n}</b>  ${esc(c.t)}</a>`).join('')}</div>` : ''}</div>`;
}
function taper(n) {
  const v = saisie + n;
  if (v[0] === '0') return;
  saisie = v.length > 3 ? n : v; cadran();
}
const deSection = s => C.filter(c => c.s === s);
function chants() {
  vue.innerHTML = `<div class="tete adire"><div class="larg"><h1>Cantiques</h1>${champ()}</div></div><div id="corps"></div>`;
  const maj = () => {
    if (norme(cherche)) { $('#corps').innerHTML = resultats(); return; }
    let h = '';
    if (ordre === 'rubriques') h = `<ul class="pieces">${L.sections.map((s, i) => { const a = deSection(i), p = a[0].n, d = a[a.length - 1].n; return `<li><a href="#sec-${i + 1}"><i class="adire" style='--m:${motif(i)}'></i><b>${esc(s[0])}</b><span>${p === d ? p : p + ' à ' + d}</span></a></li>`; }).join('')}</ul>`;
    else if (ordre === 'numeros') h = liste(C);
    else h = liste(C.slice().sort((a, b) => a.nt < b.nt ? -1 : a.nt > b.nt ? 1 : a.i - b.i));
    $('#corps').innerHTML = `<div class="larg ${ordre === 'rubriques' ? 'ample' : ''}"><div class="seg">${[['rubriques', 'Rubriques'], ['numeros', 'Numéros'], ['az', 'A à Z']].map(o => `<button data-a="ordre" data-v="${o[0]}" aria-pressed="${ordre === o[0]}">${o[1]}</button>`).join('')}</div>${h}<div class="fin"></div></div>`;
  };
  lierChamp(maj); maj();
}
function section(i) {
  vue.innerHTML = barre('Cantiques') + `<div class="bandeau adire" style='--m:${motif(i)};--pas:72px'><div class="larg"><h1>${esc(L.sections[i][0])}</h1></div></div><div class="larg">${liste(deSection(i))}<div class="fin"></div></div>`;
}
function programme() {
  const P = prog.map(i => parId[i]).filter(Boolean), F = favoris.map(i => parId[i]).filter(Boolean).sort((a, b) => a.i - b.i);
  vue.innerHTML = `<div class="tete adire"><div class="larg"><h1>Mes chants</h1></div></div><div class="larg">
  <h2 class="titre">Programme du culte${P.length ? `<button class="lien" data-a="partprog">${(APP && !APP.bureau) || (window.ACCES && navigator.share) ? 'Partager' : 'Copier'}</button>` : ''}</h2>
  ${P.length ? `<ul class="liste">${P.map((c, k) => ligne(c).replace('</li>', `<span class="outils"><button data-a="monter" data-v="${k}" aria-label="Monter ${esc(c.t)}" ${k ? '' : 'disabled'}>${I.haut}</button><button data-a="oter" data-v="${k}" aria-label="Retirer ${esc(c.t)}">${I.x}</button></span></li>`)).join('')}</ul><button class="lien" data-a="vider">Vider le programme</button>` : '<p class="vide">Ouvrez un chant et touchez + pour l’ajouter ici, dans l’ordre du culte.</p>'}
  <h2 class="titre">Favoris</h2>${F.length ? liste(F) : '<p class="vide">Touchez le ruban en haut d’un chant pour le retrouver ici.</p>'}<div class="fin"></div></div>`;
}
function livre() {
  vue.innerHTML = `<div class="tete adire"><div class="larg"><h1>Livre</h1></div></div><div class="larg">
  <h2 class="titre">Psaumes, prières et catéchisme</h2><ul class="liste">${L.prieres.map(p => `<li><a href="#${p.id}"><span class="t">${esc(p.t)}</span></a></li>`).join('')}</ul>
  ${window.ACCES ? `<h2 class="titre">Accès</h2><ul class="liste">${ACCES.invitations ? '<li><a href="#acces"><span class="t">Partager l’accès</span></a></li>' : ''}</ul><button class="lien" data-a="oublier">Verrouiller cet appareil</button>` : ''}<h2 class="titre">À propos</h2><ul class="liste"><li><a href="#bienvenue"><span class="t">Page d’accueil</span></a></li></ul><div class="fin"></div></div>`;
}
/* invitations : visibles seulement avec le code du propriétaire */
function acces() {
  const donnes = lire('invites', {}), I2 = ACCES.invitations;
  vue.innerHTML = barre('Livre') + `<div class="larg"><h1 class="titre">Partager l’accès</h1><p class="vide">Donnez une invitation différente à chaque personne. Écrivez son nom, puis envoyez-lui le lien : il ouvre le recueil. Ne partagez jamais votre propre code.</p>
  <ul class="liste">${I2.map((c, k) => `<li style="gap:10px;padding:8px 0"><span class="n">${k + 1}</span><input class="invite" id="inv-${k}" data-k="${esc(c)}" value="${esc(donnes[c] || '')}" placeholder="Libre : écrire un nom" aria-label="Nom de la personne, invitation ${k + 1}" autocomplete="off"><button class="lien" data-a="inviter" data-v="${k}">Envoyer</button></li>`).join('')}</ul><div class="fin"></div></div>`;
  vue.querySelectorAll('.invite').forEach(i => i.addEventListener('input', () => { donnes[i.dataset.k] = i.value.trim(); garder('invites', donnes); }));
}
function couplets(v) {
  const num = v.some(x => x.n);
  return v.map(x => {
    if (x.i) return '<div class="orn"></div>';
    if (x.f) return `<p class="amen">${esc(x.f)}</p>`;
    if (x.q) return `<p class="ref" style="margin-top:1.4em">${esc(x.q)}</p>`;
    if (x.h) return `<h2 class="sst">${esc(x.h)}</h2>`;
    const p = lignes(x.l || []);
    if (x.c && x.c !== 'SOLO') return `<div class="st ref-r"><strong>${x.c}</strong>${p}</div>`;
    return `<div class="st ${num ? '' : 'sans'}"><i>${x.n || ''}</i><div>${x.c || x.d ? `<span class="eti">${esc(x.c || x.d)}</span>` : ''}${p}</div></div>`;
  }).join('');
}
let courant = null;
function chant(c) {
  courant = c;
  recents = [c.id].concat(recents.filter(i => i !== c.id)).slice(0, 12); garder('recents', recents);
  const av = C[c.i - 1], ap = C[c.i + 1];
  vue.innerHTML = barre(L.sections[c.s][0], `<button class="txt" data-a="menu" aria-expanded="false" aria-label="Affichage et partage">Aa</button><button data-a="projeter" aria-label="Projeter couplet par couplet">${I.ecran}</button><button data-a="ajout" aria-label="Ajouter au programme">${I.plus}</button><button class="rub ${favoris.includes(c.id) ? 'on' : ''}" data-a="favori" aria-pressed="${favoris.includes(c.id)}" aria-label="Favori">${I.ruban}</button>`).replace(/<\/div>$/, '') +
  `<div class="menu" id="menu" hidden><div class="larg"><button data-a="taille" data-v="-2" aria-label="Texte plus petit">A −</button><button data-a="taille" data-v="2" aria-label="Texte plus grand">A +</button>${APP ? [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(o => `<button data-a="fond" data-v="${o[0]}" aria-pressed="${fond === o[0]}">${o[1]}</button>`).join('') : ''}<button data-a="partager">${(APP && !APP.bureau) || (window.ACCES && navigator.share) ? 'Partager les paroles' : 'Copier les paroles'}</button></div></div></div>
  <div class="bandeau adire" style='--m:${motif(c.s)};--pas:72px'><div class="larg"><header><span class="gn">${c.n}</span><h1>${esc(c.t)}</h1></header>
  <div class="refs">${goun(c).map(g => `<p class="ref g">${esc(g)}</p>`).join('')}${c.r.map(r => `<p class="ref">${esc(r)}</p>`).join('')}</div></div></div>
  <article class="larg chant">${couplets(c.v)}
  <div class="suite">${av ? `<a href="#${av.id}"><b>‹ ${esc(nom(av))}</b>${esc(av.t)}</a>` : ''}${ap ? `<a href="#${ap.id}"><b>${esc(nom(ap))} ›</b>${esc(ap.t)}</a>` : ''}</div></article>`;
}
function priere(p) {
  vue.innerHTML = barre('Livre') + `<div class="bandeau adire" style="--voile:.12"><div class="larg"><h1>${esc(p.t)}</h1></div></div><article class="larg chant">${couplets(p.v)}</article>`;
}

/* --- texte à partager --- */
const paroles = c => `${c.n}. ${c.t}\n${goun(c).map(g => g + '\n').join('')}\n` + c.v.filter(x => !x.i).map(x => x.h || x.f || x.q || (x.n ? x.n + '. ' : x.c ? x.c + ' : ' : '') + brut(x.l)).join('\n\n');
function partager(t) {
  if (APP && APP.bureau) return APP.partager(t).then(ok => toast(ok ? 'Copié' : 'La copie a échoué'));
  if (APP) return APP.partager(t);
  if (window.ACCES && navigator.share) return navigator.share({text: t}).catch(() => {});
  navigator.clipboard.writeText(t).then(() => toast('Copié'), () => toast('La copie n’est pas permise ici'));
}
let minuterie;
function toast(m, annuler) {
  const t = $('#toast'); t.textContent = m; t.className = 'on';
  if (annuler) { const b = document.createElement('button'); b.textContent = 'Annuler'; b.onclick = () => { annuler(); t.className = ''; }; t.append(b); }
  clearTimeout(minuterie); minuterie = setTimeout(() => t.className = '', annuler ? 6000 : 2200);
}

/* --- projection couplet par couplet --- */
let pages = [], pg = 0;
function projeter(c) {
  pages = c.v.filter(x => x.l);
  pg = 0; $('#toast').className = ''; $('#proj').hidden = false; page();
  if (APP) APP.pleinEcran(true); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
}
function page() {
  const x = pages[pg], P = $('#proj');
  P.innerHTML = `<div class="haut"><span>${esc(nom(courant))} · ${pg + 1} / ${pages.length}</span><button data-a="finproj" aria-label="Fermer la projection">${I.x}</button></div><div class="page"><div>${x.c || x.n ? `<strong>${x.c || x.n}</strong>` : ''}${lignes(x.l)}</div></div><div class="bas"><button data-a="pgav" ${pg ? '' : 'disabled'}>‹ Précédent</button><span class="signe">Shandler 2076</span><button data-a="pgap" ${pg < pages.length - 1 ? '' : 'disabled'}>Suivant ›</button></div>`;
  const z = P.querySelector('.page'), d = z.firstChild; let bas = 16, haut = 96;
  while (haut - bas > 1) { const m = (bas + haut) >> 1; d.style.fontSize = m + 'px'; const pl = [...d.querySelectorAll('p')].filter(p => p.offsetHeight > m * 1.3 * 1.5).length; if (d.offsetHeight <= z.clientHeight - 8 && d.scrollWidth <= z.clientWidth && (pl === 0 || m <= 26)) bas = m; else haut = m; }
  d.style.fontSize = bas + 'px';
}
const tourner = n => { if (pg + n >= 0 && pg + n < pages.length) { pg += n; page(); } };
function finProj() {
  if ($('#proj').hidden) return false;
  $('#proj').hidden = true;
  if (APP) APP.pleinEcran(false); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  return true;
}
window.fermerProjection = finProj;   // appelé par le bouton Retour d'Android
addEventListener('resize', () => { if (!$('#proj').hidden) page(); });

/* --- actions --- */
const apparence = () => {
  document.documentElement.style.setProperty('--t', taille + 'px');
  if (APP) document.documentElement.dataset.theme = fond === 'auto' ? (APP.nuit() ? 'dark' : 'light') : fond;
};
window.majTheme = apparence;
const aller = id => { location.hash = id; };
let oubli = false;
const majProg = () => { garder('programme', prog); programme(); };
const A = {
  t: v => taper(v), eff: () => { saisie = saisie.slice(0, -1); cadran(); },
  ouvrir: () => { const id = 'h' + saisie; if (parId[id]) { saisie = ''; aller(id); } },
  ordre: v => { ordre = v; chants(); },
  retour: () => { if (profondeur > 0) history.back(); else aller(courant ? 'chants' : 'livre'); },
  menu: (v, b) => { const m = $('#menu'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); },
  taille: v => { taille = Math.min(40, Math.max(14, taille + +v)); garder('taille', taille); apparence(); },
  fond: v => { fond = v; garder('fond', v); apparence(); document.querySelectorAll('[data-a=fond]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); },
  partager: () => partager(paroles(courant)),
  projeter: () => projeter(courant), finproj: finProj, pgav: () => tourner(-1), pgap: () => tourner(1),
  favori: (v, b) => { const id = courant.id, on = !favoris.includes(id); favoris = on ? favoris.concat(id) : favoris.filter(i => i !== id); garder('favoris', favoris); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); toast(on ? 'Ajouté aux favoris' : 'Retiré des favoris'); },
  ajout: () => { if (prog.includes(courant.id)) return toast('Déjà dans le programme'); prog.push(courant.id); garder('programme', prog); toast('Ajouté au programme du culte'); },
  monter: v => { const k = +v; [prog[k - 1], prog[k]] = [prog[k], prog[k - 1]]; majProg(); },
  oter: v => { const av = prog.slice(); prog.splice(+v, 1); majProg(); toast('Chant retiré', () => { prog = av; majProg(); }); },
  vider: () => { const av = prog; prog = []; majProg(); toast('Programme vidé', () => { prog = av; majProg(); }); },
  partprog: () => partager('Programme du culte\n\n' + prog.map(i => parId[i]).filter(Boolean).map((c, k) => `${k + 1}. ${nom(c)}, ${c.t}`).join('\n')),
  oublier: () => { if (oubli) ACCES.oublier(); else { oubli = true; toast('Touchez encore pour verrouiller. Il faudra retaper le code.'); setTimeout(() => oubli = false, 4000); } },
  inviter: v => {
    const c = ACCES.invitations[+v], i = $('#inv-' + v);
    if (!i.value.trim()) { i.focus(); return toast('Écrivez d’abord le nom de la personne'); }
    partager(`Cantique Yoruba\n${location.origin}${location.pathname}#cle-${c}\n\nCode d’accès : ${c}\nSur iPhone, ouvrez le lien dans Safari, puis Partager, Sur l’écran d’accueil. Gardez le code : l’application le demande une fois.`);
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('keydown', e => {
  if (!$('#proj').hidden) {
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); tourner(1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); tourner(-1); }
    else if (e.key === 'Escape') finProj();
  } else if ($('#cadran') && !$('#cadran').hidden && e.target.tagName !== 'INPUT') {
    if (/^\d$/.test(e.key)) taper(e.key); else if (e.key === 'Backspace') A.eff(); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') A.ouvrir();
  }
});
/* glisser à gauche ou à droite : chant suivant, précédent */
let tx = 0, ty = 0;
document.addEventListener('touchstart', e => { tx = e.touches.length === 1 ? e.touches[0].clientX : NaN; ty = e.touches[0].clientY; }, {passive: true});
document.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (!(Math.abs(dx) > 70 && Math.abs(dy) < 45)) return;
  const n = dx < 0 ? 1 : -1;
  if (!$('#proj').hidden) return tourner(n);
  if (courant && location.hash === '#' + courant.id && C[courant.i + n]) { remplace = true; location.replace('#' + C[courant.i + n].id); }
}, {passive: true});

/* --- navigation --- */
let profondeur = 0, ecran = null, remplace = false, pile = [];
function route() {
  finProj();
  if (ecran !== null) posListe[ecran] = vue.scrollTop;
  const h = location.hash.slice(1) || 'bienvenue', m = h.match(/^([a-z]+)-(\d+)$/);
  const retour = pile.length > 1 && pile[pile.length - 2] === h;
  if (remplace) pile[pile.length - 1] = h; else if (retour) pile.pop(); else if (pile[pile.length - 1] !== h) pile.push(h);
  remplace = false; profondeur = pile.length - 1;
  courant = null; document.body.classList.remove('acc'); document.body.classList.toggle('bien', h === 'bienvenue'); let onglet = h;
  const pr = L.prieres.find(p => p.id === h);
  if (parId[h]) { chant(parId[h]); onglet = 'chants'; }
  else if (pr) { priere(pr); onglet = 'livre'; }
  else if (m && m[1] === 'sec' && L.sections[m[2] - 1]) { section(m[2] - 1); onglet = 'chants'; }
  else if (h === 'bienvenue') bienvenue();
  else if (h === 'chants') chants(); else if (h === 'programme') programme(); else if (h === 'livre') livre(); else if (h === 'acces' && window.ACCES && ACCES.invitations) { acces(); onglet = 'livre'; }
  else { accueil(); onglet = 'accueil'; }
  document.querySelectorAll('#nav a').forEach(a => { const on = a.hash === '#' + onglet; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  vue.scrollTop = retour ? posListe[h] || 0 : 0; ecran = h;
  if (APP) APP.garderAllume(!!parId[h] || !!pr);
}
apparence();
addEventListener('hashchange', route);
route();
}
