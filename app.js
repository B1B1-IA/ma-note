const API="https://world.openfoodfacts.org/",CHAMPS="code,product_name,product_name_fr,brands,quantity,image_front_url,image_front_small_url,images,nutriscore,nutriments,nutriments_estimated,ingredients_n,unknown_ingredients_n,nova_group,additives_tags,ingredients_text,labels_tags,categories_tags,last_modified_t,product_type,lang";
const BEAUTE="https://world.openbeautyfacts.org/",CHAMPS_BEAUTE="code,product_name,product_name_fr,brands,quantity,image_front_small_url,categories_tags,ingredients_text,lang";
const $=s=>document.querySelector(s);
// L'iPhone retire l'autorisation de la caméra dès que l'adresse change dans une appli de l'écran d'accueil (WebKit 215884) : là, on change d'écran sans toucher à l'adresse.
const appIPhone=navigator.standalone===true,pile=[];let adresse=location.hash;
function naviguer(h){if(!appIPhone){location.hash=h;return}if(h!==adresse)pile.push(adresse);adresse=h;aller()}
function el(t,a={},...e){const n=document.createElement(t);for(const[k,v]of Object.entries(a))k==="class"?n.className=v:k.startsWith("on")?n.addEventListener(k.slice(2),v):n.setAttribute(k,v);n.append(...e.filter(x=>x!=null));return n}
// Paliers d'affichage. 60 est le seuil validé ; 80 et 40 ne servent qu'à la couleur et au mot.
const palier=n=>n>=80?4:n>=60?3:n>=40?2:1,VERDICTS=["","À limiter","Moyen","Bon","Très bon"];
function svg(t,a={},...e){const n=document.createElementNS("http://www.w3.org/2000/svg",t);for(const[k,v]of Object.entries(a))n.setAttribute(k,v);n.append(...e);return n}
const approx=r=>r.estime.length+r.partielle.length>0;
// Note provisoire dont la vraie valeur peut varier : on montre la fourchette, pas un chiffre qui paraîtrait sûr.
const floue=r=>r.partielle.length>0&&r.plage[0]<r.plage[1];
function cadran(r,t0){
  const[bas,haut]=r?floue(r)?r.plage:[0,r.note]:[1,0];
  const pos=(v,d)=>{const a=Math.PI*(1-v/100);return[150+d*Math.cos(a),150-d*Math.sin(a)].map(x=>x.toFixed(1))},s=svg("svg",{viewBox:"0 0 300 158","aria-hidden":"true"});
  for(let v=0;v<=100;v+=2.5){const[x1,y1]=pos(v,v%20?122:114),[x2,y2]=pos(v,132);s.append(svg("line",{x1,y1,x2,y2,class:"g"+(v>=bas&&v<=haut?" plein":"")}))}
  for(const v of[0,20,40,60,80,100]){const[x,y]=pos(v,99);s.append(svg("text",{x,y:+y+4},v))}
  if(r&&!floue(r)){const g=svg("path",{d:"M146 150L149 66h2L154 150zM140 150a10 10 0 1 1 20 0a10 10 0 1 1-20 0",class:"aiguille"});g.style.transform=`rotate(${r.note*1.8-90}deg)`;
    // Délai négatif : l'aiguille ne repart pas de zéro quand la fiche se met à jour.
    g.style.animationDelay=`${t0-performance.now()}ms`;s.append(g)}
  return el("div",{class:"cadran"},s,r&&floue(r)?el("div",{class:"lecture"},el("span",{class:"plage"},`Entre ${bas}`,el("br"),`et ${haut}`),el("span",{class:"verdict"},"Note provisoire")):r?el("div",{class:"lecture"},el("b",{},(approx(r)?"≈":"")+r.note),el("small",{},"/100"),el("span",{class:"verdict"},r.partielle.length?"Provisoire":VERDICTS[palier(r.note)])):el("p",{class:"doux"},"Calcul de la note…"));
}
const jauge=(x,max)=>{const f=max?Math.max(0,Math.min(1,x/max)):0;return svg("svg",{class:"jauge p-"+palier(f*100),"aria-hidden":"true"},svg("rect",{width:Math.max(3,f*100)+"%",height:"100%"}))};
const croix=()=>svg("svg",{class:"trait",width:20,height:20,viewBox:"0 0 24 24","aria-hidden":"true"},svg("path",{d:"M6 6l12 12M18 6L6 18"}));
const nb=x=>x.toLocaleString("fr-FR",{maximumFractionDigits:1});
const texte=x=>Array.isArray(x)?x.map(v=>String(v).replace(/^xx:/,"")).join(", "):typeof x==="string"?x:x&&typeof x==="object"?texte(x.fr||x.main||Object.values(x)[0]):"";
const propre=t=>t.trim().replace(/,(?=\p{L})/gu,", ").replace(/^\p{Ll}/u,c=>c.toUpperCase());
const nomDe=p=>propre(texte(p.product_name_fr)||texte(p.product_name))||"Produit sans nom";
// Marques sans répétition entre elles ni avec le nom ; « 400 g e » : le « e » est le signe européen des quantités.
const marquesDe=p=>{const vues=new Set([simple(nomDe(p))]);return texte(p.brands).split(",").map(m=>m.trim()).filter(m=>m&&!vues.has(simple(m))&&vues.add(simple(m))).join(", ")};
const sousDe=p=>[marquesDe(p),texte(p.quantity).replace(/\s+[e℮]$/,"")].filter(Boolean).join(", ");
const photoSure=u=>/^https:\/\/images\.open(food|beauty)facts\.(org|net)\//.test(u||"")?u:"";
const miroirSur=u=>/^https:\/\/openfoodfacts-images\.s3\.eu-west-3\.amazonaws\.com\/data\/[\d/]+\.400\.jpg$/.test(u||"")?u:"";
function message(t,info){const m=$("#message");m.hidden=!t;m.textContent=t||"";m.classList.toggle("info",!!info);if(t)scrollTo(0,0)}

/* ---- Mémoire du téléphone ---- */
const lireMem=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
// Double sauvegarde : mémoire simple du navigateur, plus une base locale écrite aussitôt sur le disque.
const coffre=new Promise((ok,non)=>{const r=indexedDB.open("ma-note",1);r.onupgradeneeded=()=>r.result.createObjectStore("mem");r.onsuccess=()=>ok(r.result);r.onerror=()=>non(r.error)}).catch(()=>null);
const acces=(mode,f)=>coffre.then(db=>db&&new Promise(ok=>{const t=db.transaction("mem",mode,{durability:"strict"}),q=f(t.objectStore("mem"));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>ok()})).catch(()=>{});
const ecrireMem=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}restauration.then(()=>acces("readwrite",s=>s.put(k==="historique"?histo:{reg,strict},k)))};
let reg={nutrition:1,additifs:1,transformation:1,bio:1},strict=false;
const lireReglages=s=>{for(const k in reg)if([0,1,2].includes(s?.reg?.[k]))reg[k]=s.reg[k];strict=!!s?.strict};
const nettoyer=l=>Array.isArray(l)?l.filter(h=>h&&codeValide(String(h.code))):[];
lireReglages(lireMem("reglages",{}));
let histo=nettoyer(lireMem("historique",[]));
// Si la mémoire simple a été vidée, on reprend la copie de la base locale.
const restauration=(async()=>{
  if(lireMem("reglages",null)===null){const r=await acces("readonly",s=>s.get("reglages"));if(r){lireReglages(r);montrerReglages()}}
  if(lireMem("historique",null)===null){const h=nettoyer(await acces("readonly",s=>s.get("historique")));if(h.length){histo=[...histo,...h.filter(x=>!histo.some(y=>y.code===x.code))].slice(0,200);try{localStorage.setItem("historique",JSON.stringify(histo))}catch{}if(adresse==="#historique")afficherHisto()}}
})();
// Retire des produits de l'historique, avec un bouton pour les remettre.
let minuterie=0;
function retirer(codes,t){
  const otes=histo.filter(h=>codes.includes(h.code)),z=$("#annuler"),fermer=()=>{z.hidden=true},maj=()=>{ecrireMem("historique",histo);if(adresse==="#historique")afficherHisto()};
  histo=histo.filter(h=>!codes.includes(h.code));maj();if(!otes.length)return;
  z.replaceChildren(el("span",{},t),el("button",{onclick:()=>{fermer();histo=[...histo,...otes.filter(o=>!histo.some(h=>h.code===o.code))].sort((a,b)=>b.date-a.date).slice(0,200);maj()}},"Annuler"));
  z.hidden=false;clearTimeout(minuterie);minuterie=setTimeout(fermer,10000);
}
function noterHisto(h){histo=[h,...histo.filter(x=>x.code!==h.code)].slice(0,200);ecrireMem("historique",histo);navigator.storage?.persist?.().catch(()=>{})}

/* ---- Accès à la base ---- */
async function lire(url){
  const base=url.startsWith(BEAUTE)?"Open Beauty Facts":"Open Food Facts",c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
  try{const r=await fetch(url,{signal:c.signal});if(r.status===404)return null;if(r.status===429)throw Error("Trop de recherches en une minute. Attends une minute, puis recommence.");if(!r.ok)throw Error(`${base} ne répond pas (erreur ${r.status}). Réessaie dans quelques minutes.`);return await r.json()}
  catch(e){if(e.name==="AbortError")throw Error("La base met plus de 15 secondes à répondre. Réessaie dans quelques minutes.");if(e instanceof TypeError)throw Error(`Connexion à ${base} impossible. Vérifie ton accès à Internet, puis réessaie.`);throw e}
  finally{clearTimeout(t)}
}
async function moteurRecherche(q,options){
  const r=await lire(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=fr&${options}`);
  if(!Array.isArray(r?.hits))throw Error("La recherche d'Open Food Facts ne répond pas. Réessaie dans quelques minutes.");
  return r.hits;
}
// Le moteur de recherche range les mêmes données sous d'autres noms que la fiche produit.
const convertir=(q,p)=>({...q,code:String(q.code),product_name:nomDe(q)==="Produit sans nom"?"":nomDe(q),brands:texte(q.brands),ingredients_text:texte(q.ingredients_text),additives_tags:q.additives_tags||q.additives||[],labels_tags:q.labels_tags||q.labels||[],categories_tags:q.categories_tags||q.categories||[],
  nutriscore:q.nutriscore||{"2023":{score:q.nutriscore_score,grade:q.nutriscore_grade,data:{...p.nutriscore?.["2023"]?.data,...q.nutriscore_data,components:{}}}}});
// Les plus scannés d'abord, mais ceux dont le nom contient tous les mots passent devant.
const simple=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const pertinents=(l,q)=>{const m=simple(q).split(" "),n=x=>{const t=simple(nomDe(x)+" "+texte(x.brands)).split(/[^a-z0-9]+/);return m.filter(w=>t.some(y=>y.startsWith(w.replace(/s$/,"")))).length};return l.map(x=>[x,n(x)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,24)};
const enBeaute=r=>(r?.products||[]).map(q=>({...q,code:String(q.code),product_type:"beauty"})).filter(q=>codeValide(q.code));
async function chercher(mots,beaute){
  // La recherche accepte une syntaxe spéciale : on ne garde que les lettres et les chiffres.
  const q=mots.replace(/[^\p{L}\p{N}]+/gu," ").replace(/\b(AND|OR|NOT)\b/g,m=>m.toLowerCase()).trim(),champs="code,product_name,product_name_fr,brands,quantity,nutriscore_grade,image_front_small_url";
  if(q.length<2)throw Error("Tape au moins deux lettres du nom ou de la marque.");
  if(beaute)return pertinents(enBeaute(await lire(`${BEAUTE}cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&tagtype_0=countries&tag_contains_0=contains&tag_0=france&page_size=60&sort_by=unique_scans_n&fields=${CHAMPS_BEAUTE}`)),q);
  try{return await moteurRecherche(`${q} countries:"en:france"`,`page_size=60&sort_by=-unique_scans_n&fields=${champs},lang,selected_images`).then(l=>pertinents(l,q))}catch(e){if(/Trop de/.test(e.message))throw e}
  // Ancien moteur, si le nouveau ne répond pas.
  const r=await lire(`${API}cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&tagtype_0=countries&tag_contains_0=contains&tag_0=france&page_size=24&fields=${champs}`);
  return r?.products||[];
}
const CHAMPS_LISTE="code,product_name,product_name_fr,brands,quantity,nutriscore_grade,nutriscore_score,nutriscore_data,nutriments,ingredients_n,unknown_ingredients_n,nova_group,additives,additives_tags,labels,labels_tags,categories,categories_tags,ingredients_text,last_modified_t,image_front_small_url,lang,selected_images";
// On retire les mots un par un depuis la fin : en français, le nom du produit vient en premier.
async function devinerRayon(p){
  for(let m=motsDe(nomDe(p)).slice(0,4);m.length;m=m.slice(0,-1)){
    const t=rayonsCommuns(await moteurRecherche(`${m.join(" ")} countries:"en:france"`,"page_size=40&fields=code,categories"));if(t.length)return t}
  return[];
}
async function alternatives(p){
  const pool=[],vuRayon=new Set(),assez=()=>choisir(p,pool,reg,strict).filter(({q})=>courantIci(q)).length>=3;
  // Du rayon le plus précis au plus large ; les Nutri-Score D seulement s'il n'y a pas assez de mieux.
  async function fouiller(rayons,grades){
    for(const c of rayons){
      if(assez())return;if(vuRayon.has(c+grades))continue;vuRayon.add(c+grades);
      let l;
      try{l=(await moteurRecherche(`categories:"${c}" countries:"en:france" nutriscore_grade:(${grades})`,`page_size=50&sort_by=-unique_scans_n&fields=${CHAMPS_LISTE}`)).map(q=>convertir(q,p))}
      catch(e){if(/Trop de/.test(e.message))throw e;
        l=(await lire(`${API}api/v2/search?categories_tags=${encodeURIComponent(c)}&countries_tags=en:france&nutrition_grades_tags=${encodeURIComponent(grades.replaceAll(" OR ","|"))}&sort_by=unique_scans_n&page_size=50&fields=${CHAMPS}`))?.products||[]}
      pool.push(...l.filter(q=>codeValide(String(q.code))));
    }
  }
  // À 59, un Nutri-Score C ne fera pas mieux, sauf pour les jus (exception du pur jus bio).
  const grades=noter(p,reg,strict).note>=59&&/^(Boisson|Snack)/.test(borneDe(p))&&!estJus(p)?"a OR b":"a OR b OR c";
  let rayons=rayonsUtiles(p.categories_tags||[]);await fouiller(rayons,grades);
  if(!assez()&&nomDe(p)!=="Produit sans nom"&&!rayons.length){rayons=rayonsUtiles(await devinerRayon(p));pool.devine=rayons.length>0;await fouiller(rayons,grades)}
  if(grades!=="a OR b")await fouiller(rayons,"d");
  return pool;
}
async function alternativesCosmetiques(p){
  const pool=[];
  for(const c of rayonsCosmetiques(p)){
    if(choisirCosmetiques(p,pool).length>=3)break;
    pool.push(...enBeaute(await lire(`${BEAUTE}api/v2/search?categories_tags=${encodeURIComponent(c)}&countries_tags=en:france&states_tags=en:ingredients-completed&sort_by=unique_scans_n&page_size=50&fields=${CHAMPS_BEAUTE}`)));
  }
  return pool;
}
// Quand la fiche est trop vide : le même produit existe souvent sous un autre code, mieux rempli.
async function chercherSemblables(etat){
  if(etat.semblables||etat.semblablesEnCours)return;etat.semblablesEnCours=true;
  const p=etat.p,nom=nomDe(p),marque=texte(p.brands),mots=motsDe(marque+" "+nom).slice(0,8);
  try{const l=mots.length?await moteurRecherche(`(${mots.join(" OR ")}) countries:"en:france" nutriscore_grade:(a OR b OR c OR d OR e)`,`page_size=40&fields=${CHAMPS_LISTE}`):[];
    etat.semblables=memeProduit(p,nom,marque,l.map(q=>convertir(q,{})).filter(q=>codeValide(q.code)).map(q=>({q,nom:nomDe(q),marque:texte(q.brands)})))}
  catch{etat.semblables=[]}
  if(etat.semblables.length&&courant===etat&&adresse==="#produit-"+p.code)afficher();
}
const carteSemblables=etat=>{chercherSemblables(etat);return etat.semblables?.length?el("div",{class:"fiche"},...(etat.semblables[0].m?[el("h2",{},"Le même, mieux renseigné ?"),el("p",{class:"doux"},"Cette fiche est trop incomplète. Compare le nom et la photo avant de te fier à l'une de celles-ci.")]:[el("h2",{},"Produits proches, d'autres marques"),el("p",{class:"doux"},"Cette fiche est trop incomplète, et je n'ai pas trouvé mieux pour cette marque. Ces notes donnent seulement une idée.")]),el("ul",{class:"liste"},...etat.semblables.map(({q,r})=>el("li",{},lien(q,r.note,undefined,etat.photos))))):null};

/* ---- Sources officielles croisées ---- */
let ciqual;
const chargerCiqual=()=>ciqual??=fetch("ciqual.json").then(r=>r.ok?r.json():Promise.reject()).catch(()=>{ciqual=undefined;return null});
async function referenceCiqual(p){
  const t=await attendre(chargerCiqual(),2500);if(!t)return null;
  for(const c of[...(p.categories_tags||[])].reverse()){const code=t.rayons[c.normalize("NFD").replace(/[\u0300-\u036f]/g,"")],a=t.aliments[code];if(a)return{nom:a[0],valeurs:a.slice(1)}}
  return null;
}
// Noms et rôles des ingrédients cosmétiques (base européenne CosIng), chargés au premier cosmétique.
let inci,INCI=null;
const chargerInci=()=>inci??=fetch("inci.json").then(r=>r.ok?r.json():Promise.reject()).then(j=>INCI=lireInci(j)).catch(()=>{inci=undefined;return null});
// Beaucoup de fiches ont une photo de la liste, mais pas son texte : Open Beauty Facts sait la lire.
async function lirePhotoIngredients(p){
  const cles=Object.keys(p.images||{}).filter(k=>/^ingredients_[a-z]{2}$/.test(k)),cle=cles.includes("ingredients_fr")?"ingredients_fr":cles[0];if(!cle||!await chargerInci())return;
  const r=await lire(`${BEAUTE}cgi/ingredients.pl?code=${p.code}&id=${cle}&process_image=1&ocr_engine=google_cloud_vision`),t=trouverListe(texte(r?.ingredients_text_from_image),INCI);
  if(photoFiable(t))Object.assign(p,{ingredients_text:t.texte,liste_de:"photo"});
}
async function chercherRappels(etat){
  if(etat.rappels||etat.rappelsEnCours)return;etat.rappelsEnCours=true;
  const url=w=>`https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/rappelconso-v2-gtin-trie/records?limit=10&where=${encodeURIComponent(w)}`,code=etat.p.code.replace(/^0+/,"");
  try{const r=await lire(url(`gtin=${code}`)).catch(()=>lire(url(`gtin="${etat.p.code}"`)));if(!Array.isArray(r?.results))throw 0;etat.rappels=r.results.map(x=>({date:new Date(x.date_publication),motif:texte(x.motif_rappel),lien:/^https:\/\/rappel\.conso\.gouv\.fr\//.test(x.lien_vers_la_fiche_rappel||"")?x.lien_vers_la_fiche_rappel:"https://rappel.conso.gouv.fr"})).sort((a,b)=>b.date-a.date)}
  catch{etat.rappels="erreur"}
  if(courant===etat&&adresse==="#produit-"+etat.p.code)afficher();
  if(duel?.includes(etat)&&adresse==="#comparer-"+duel.map(x=>x.p.code).join("-"))afficherDuel();
}
const rappelsRecents=etat=>Array.isArray(etat.rappels)?etat.rappels.filter(x=>x.date>Date.now()-365*864e5):[];
const alerteRappel=(etat,titre)=>{const[x]=rappelsRecents(etat);return x?el("div",{class:"fiche alerte",role:"alert"},el("h2",{},titre),el("p",{},`${x.date.toLocaleDateString("fr-FR")} : ${x.motif||"motif non précisé"}.`),el("p",{},`Seuls certains lots sont concernés. Compare le numéro de lot de ton produit avec la fiche officielle avant de ${estCosmetique(etat.p)?"l'utiliser":"le consommer"}.`),el("a",{href:x.lien,rel:"noopener"},"Voir la fiche officielle RappelConso")):null};

/* ---- Fiche produit ---- */
const vus=new Map(),ouverts=new Set();let courant=null,detail="mien",tour=0,depart=0;
// Ce qu'on sait déjà d'un produit vu dans une liste : on l'affiche sans attendre la fiche.
const connus=new Map();
// Avec « garde », la même photo est réutilisée quand la fiche se met à jour, pour éviter qu'elle clignote.
// Le serveur principal tombe souvent : au bout de 2,5 s ou d'une erreur, on passe au miroir, et on commence par lui ensuite.
let panne=false;
const image=(url,miroir,cls,alt,garde)=>{
  const u=photoSure(url),cle=cls+u,vide=t=>el("div",{class:cls},cls==="photo"?t:"");
  if(!u)return vide("Pas de photo dans la base");if(garde?.has(cle))return garde.get(cle);
  const i=el("img",{class:cls+" attente",alt,decoding:"async"}),suite=[u,miroirSur(miroir)].filter(Boolean);let delai;if(panne)suite.reverse();
  const essayer=()=>{clearTimeout(delai);const s=suite.shift();if(!s){const v=vide("Photo indisponible pour le moment");garde?.set(cle,v);i.replaceWith(v);return}
    const rate=()=>{if(s===u)panne=true;essayer()};i.onerror=rate;i.src=s;if(s===u&&suite.length)delai=setTimeout(rate,2500)};
  i.onload=()=>{clearTimeout(delai);i.classList.remove("attente")};essayer();garde?.set(cle,i);return i};
const attendre=(x,ms)=>Promise.race([x,new Promise(r=>setTimeout(r,ms,null))]);
// Fiche complète d'un produit, ou rien s'il est absent de la base.
async function charger(code){
  if(vus.has(code))return vus.get(code);
  const r=await lire(`${API}api/v2/product/${code}.json?product_type=all&fields=${CHAMPS}`),avant=histo.find(h=>h.code===code)?.p,aMoi=avant?.liste_de==="toi",garder=p=>{const etat={p,pool:null,photos:new Map()};vus.set(code,etat);return etat};
  let p=r?.product;if(!p||r.status===0){if(!aMoi)return null;await attendre(chargerInci(),2500);return garder({...avant,code})}
  // Open Food Facts renvoie tout seul vers la base sœur : cosmétiques, objets ou aliments pour animaux.
  if(p.product_type&&p.product_type!=="food"&&!estCosmetique(p))throw Object.assign(Error("Ce produit n'est ni un aliment ni un cosmétique : l'application ne sait pas le noter."),{fin:true});
  p.code=code;if(!estCosmetique(p)){completer(p);p.ref=await referenceCiqual(p);return garder(p)}
  if(typeof avant?.rince==="boolean")p.rince=avant.rince;
  await attendre(chargerInci(),2500);
  if(listeVide(p)){
    // Ta liste passe avant la lecture de la photo.
    if(aMoi)Object.assign(p,{ingredients_text:avant.ingredients_text,liste_de:"toi",doute:avant.doute});
    else try{await attendre(lirePhotoIngredients(p),6000)}catch{}
  }
  return garder(p);
}
async function ouvrir(code){
  const n=++tour,t0=depart||performance.now();depart=0;detail="mien";message("");
  if(vus.has(code)){courant=vus.get(code);courant.t0=performance.now();afficher();enregistrer();return}
  courant=null;const k=connus.get(code);
  $("#resultat").replaceChildren(k?el("div",{class:"fiche"},el("div",{class:"identite"},image(k.image,k.miroir,"photo",""),el("div",{},el("h2",{class:"nom"},k.nom))),cadran()):el("p",{},"Recherche du produit…"));
  try{
    const etat=await charger(code);if(n!==tour)return;
    if(!etat){$("#resultat").replaceChildren(el("div",{class:"fiche"},el("h2",{},"Produit absent de la base"),el("p",{},`Aucune fiche pour le code ${code}. Vérifie les chiffres, ou ajoute le produit sur Open Food Facts (aliment) ou Open Beauty Facts (cosmétique) pour aider tout le monde.`),el("div",{class:"actions"},el("a",{class:"bouton",href:"#scanner"},"Scanner un autre produit"),el("a",{href:`https://fr.openfoodfacts.org/produit/${code}`,rel:"noopener"},"Voir sur Open Food Facts"))),formulaireListe({code,product_type:"beauty"},"Est-ce un cosmétique ?"));return}
    courant=etat;courant.t0=performance.now();afficher();courant.temps=(performance.now()-t0)/1000;enregistrer();
  }catch(e){if(n===tour)$("#resultat").replaceChildren(el("div",{class:"fiche"},el("p",{},e.message),e.fin?el("a",{class:"bouton",href:"#scanner"},"Scanner un autre produit"):el("button",{class:"fort",onclick:()=>ouvrir(code)},"Réessayer")))}
}
// Ce qui dépend du barème et des réglages, recalculé à chaque ouverture de l'historique.
const noteDe=p=>estCosmetique(p)?noterCosmetique(p):noter(p,reg,strict),choisirPour=(p,pool)=>estCosmetique(p)?choisirCosmetiques(p,pool):choisir(p,pool,reg,strict);
const resume=p=>{const r=noteDe(p);return{note:r?r.note:null,plage:r&&floue(r)?r.plage:null,partiel:!!r?.partielle.length,estime:!!r&&approx(r),confiance:estCosmetique(p)?null:controler(p).niveau}};
function enregistrer(etat=courant){
  const{p,temps,pool}=etat,r=resume(p);
  noterHisto({...r,p:estCosmetique(p)?allegerCosmetique(p):alleger(p),code:p.code,nom:nomDe(p),marque:marquesDe(p),image:photoSure(p.image_front_small_url),miroir:miroirDe(p),date:Date.now(),temps:temps??null,alt:r.note!==null&&r.note<60&&pool?choisirPour(p,pool).length:null});
}
async function chercherAlternatives(etat){
  if(etat.pool||etat.enCours)return;etat.enCours=true;etat.erreur="";
  try{etat.pool=await(estCosmetique(etat.p)?alternativesCosmetiques:alternatives)(etat.p)}catch(e){etat.erreur=e.message}
  etat.enCours=false;if(courant===etat&&adresse==="#produit-"+etat.p.code){afficher();if(histo.some(h=>h.code===etat.p.code))enregistrer()}
}
function identiteDe(p,...plus){
  const identite=el("div",{class:"identite"},image(p.image_front_url||p.image_front_small_url,miroirDe(p),"photo","Photo du produit : "+nomDe(p),courant.photos),el("div",{},el("h2",{class:"nom"},nomDe(p)),el("p",{class:"doux"},sousDe(p)),...plus,el("p",{class:"doux"},"Code "+p.code)));
  identite.lastChild.append(el("button",{class:"discret faux",onclick:()=>{retirer([p.code],"Produit retiré de l'historique");annonce="Scanne de nouveau, ou compare les chiffres avec ceux de l'emballage.";naviguer("#scanner")}},"Ce n'est pas mon produit"));
  return identite;
}
const ligneRappel=etat=>{const rap=etat.rappels;return!rap?el("li",{},"Rappels de produits : vérification…"):rap==="erreur"?el("li",{class:"non"},"Rappels de produits : vérification impossible pour le moment"):rappelsRecents(etat).length?el("li",{class:"non"},"Rappel récent publié sur RappelConso"):el("li",{class:"ok"},rap.length?`Dernier rappel connu : ${rap[0].date.toLocaleDateString("fr-FR")}`:"Aucun rappel trouvé pour ce code-barres sur RappelConso")};
const blocsDe=(r,noms,niveaux,ouverts)=>{const corps=r.blocs.map(b=>el("details",{class:"critere",...(ouverts.has(b.cle)?{open:""}:{}),ontoggle:e=>e.target.open?ouverts.add(b.cle):ouverts.delete(b.cle)},
    el("summary",{},el("span",{class:"haut"},el("span",{},noms[b.cle]),el("span",{},`${nb(b.points)} / ${nb(b.max)}`)),jauge(b.points,b.max)),
    b.note?el("p",{class:"doux"},b.note):null,
    b.lignes.length?el("table",{class:"ticket"},el("tbody",{},...b.lignes.map(l=>el("tr",{},el("td",{},l.niveau&&l.niveau!=="allergene"?el("span",{class:"niveau p-"+niveaux[l.niveau].palier},niveaux[l.niveau].nom):null,l.nom,l.inci&&l.niveau!=="allergene"&&nu(l.inci)!==nu(l.nom)?el("small",{class:"inci"},"Sur l'emballage : "+commeEmballage(l.inci)):null,l.raison?el("small",{},l.raison):null),el("td",{class:l.perte?"moins":"zero"},l.perte?`−${nb(l.perte)}`:"0"))))):null));
  if(r.plafond)corps.push(el("p",{class:"total"},el("span",{},`${r.limite} : note limitée à ${r.max}`),el("span",{class:"moins"},`−${nb(r.plafond)}`)));
  return corps};
const commeEmballage=t=>t[0]+t.slice(1).toLowerCase();
function carteAlternatives(etat){
  const alt=el("div",{class:"fiche"},el("h2",{},"Mieux notés dans le même rayon"));
  if(etat.pool){const a=choisirPour(etat.p,etat.pool);
    alt.append(a.length?el("ul",{class:"liste"},...a.map(({q,r})=>el("li",{},lien(q,r.note,undefined,etat.photos)))):el("p",{},"Aucun produit mieux noté trouvé dans ce rayon."));
    if(a.length&&etat.pool.devine)alt.append(el("p",{class:"doux"},"La fiche n'indique pas de rayon : il est deviné d'après le nom du produit."));
    if(a.length&&a.length<3)alt.append(el("p",{class:"doux"},"La base contient moins de 3 alternatives fiables pour ce rayon."));
  }else if(etat.erreur)alt.append(el("p",{},etat.erreur),el("button",{onclick:()=>{chercherAlternatives(etat);afficher()}},"Relancer la recherche"));
  else{alt.append(el("p",{},"Recherche des alternatives…"));chercherAlternatives(etat)}
  return alt;
}
// Produit absent ou sans ingrédients : on note à partir de la liste de l'emballage, lue par l'appareil photo de l'iPhone ou tapée.
function formulaireListe(p,titre){
  const nouveau=!courant,nom=el("input",{id:"nom-produit",type:"text",autocomplete:"off",maxlength:"80"}),liste=el("textarea",{id:"liste-ingredients",rows:"5",maxlength:"5000",autocomplete:"off",autocapitalize:"off",spellcheck:"false"}),erreur=el("p",{class:"non",role:"alert"});
  if(p.liste_de==="toi")liste.value=p.ingredients_text;
  const noter=async e=>{
    e.preventDefault();erreur.textContent="";const ici=adresse;
    if(!await chargerInci())return erreur.textContent="La base des ingrédients ne se charge pas. Vérifie ta connexion, puis réessaie.";
    if(adresse!==ici)return;
    const t=trouverListe(liste.value,INCI);
    if(t.n<3||t.part<.5)return erreur.textContent="Je ne reconnais pas assez d'ingrédients dans ce texte. Vérifie qu'il s'agit bien de la liste qui suit le mot « Ingrédients » ou « Ingredients ».";
    Object.assign(p,{ingredients_text:t.texte,liste_de:"toi",doute:t.part<.9});if(nouveau)p.product_name=nom.value.trim()||"Cosmétique sans nom";
    courant=nouveau?{p,pool:null,photos:new Map()}:courant;vus.set(p.code,courant);Object.assign(courant,{pool:null,ouverts:undefined,form:null,t0:performance.now()});afficher();enregistrer();scrollTo(0,0);
  };
  return el("form",{class:"fiche liste-saisie",novalidate:"",onsubmit:noter},el("h2",{},titre),
    el("p",{},"Ajoute sa liste d'ingrédients et je calcule sa note. Sur iPhone, touche le cadre deux fois, choisis « Scanner du texte », puis vise la liste sur l'emballage."),
    ...(nouveau?[el("label",{for:"nom-produit"},"Nom du produit"),nom]:[]),el("label",{for:"liste-ingredients"},"Ingrédients"),liste,erreur,el("button",{class:"fort large"},"Calculer la note"),el("p",{class:"doux"},"Cette liste reste dans ton téléphone."));
}
function carteContenu(p,r,ouv){
  if(!INCI)return null;
  const{n,familles}=contenuDe(p,INCI),tete=lireListe(p).items.slice(0,3).map(x=>commeEmballage(x.brut));
  return el("div",{class:"fiche"},el("h2",{},"Ce qu'il contient"),
    r.estime.length?null:el("p",{},`En tête de liste, donc les plus présents : ${enumerer(tete)}.`),
    el("details",{class:"critere",...(ouv.has("contenu")?{open:""}:{}),ontoggle:e=>e.target.open?ouv.add("contenu"):ouv.delete("contenu")},el("summary",{},`Voir les ${n} ingrédients et leur rôle`),
      el("dl",{class:"familles"},...familles.flatMap(([f,l])=>[el("dt",{},f),el("dd",{},l.map(commeEmballage).join(", "))])),
      el("p",{class:"doux"},"Un ingrédient a souvent plusieurs rôles : je montre le principal, d'après la base européenne CosIng.")));
}
function afficherCosmetique(){
  const{p}=courant,r=noterCosmetique(p),z=$("#resultat"),provisoire=r?.partielle.length>0,faible=r&&!provisoire&&r.note<60;
  if(!courant.rappels)chercherRappels(courant);
  const alerte=alerteRappel(courant,"Ce code-barres a fait l'objet d'un rappel"),versDuel=(c="")=>el("a",{class:"bouton large"+c,href:"#comparer-"+p.code},"Comparer deux cosmétiques");
  const identite=identiteDe(p,el("p",{class:"doux"},genreTexte(p))),base=t=>el("a",{class:"discret",href:`https://fr.openbeautyfacts.org/produit/${p.code}`,rel:"noopener"},t);
  if(!r)return z.replaceChildren(...[alerte,el("div",{class:"fiche"},identite,el("h2",{},"Pas de note pour ce produit"),el("p",{},raisonSansNote(p)),el("p",{},"Ce n'est ni un bon ni un mauvais signe."),el("div",{class:"actions"},base("Compléter la fiche sur Open Beauty Facts"))),listeVide(p)?courant.form??=formulaireListe(p,"Ajoute les ingrédients toi-même"):null,el("a",{class:"bouton clair large entre",href:"#scanner"},"Scanner un autre produit"),el("div",{class:"fiche"},el("ul",{class:"controle"},ligneRappel(courant)))].filter(Boolean));
  // Peu de lignes : le détail est ouvert d'office. Ensuite, chaque critère reste comme tu l'as laissé.
  const ouv=courant.ouverts??=new Set(r.blocs.filter(b=>b.lignes.length&&b.lignes.length<4).map(b=>b.cle));
  const repondre=x=>{if(x===null)delete p.rince;else p.rince=x;courant.ouverts=undefined;courant.t0=performance.now();afficher();enregistrer()};
  const interdits=interditsDe(r).map(l=>`« ${l.inci?commeEmballage(l.inci):l.nom} »`);
  const danger=interdits.length?el("div",{class:"fiche alerte",role:"alert"},el("h2",{},"Contient un ingrédient aujourd'hui interdit en Europe"),el("p",{},`La fiche est peut-être ancienne. Cherche ${enumerer(interdits)} sur ton emballage : s'il y est, n'utilise plus ce produit.`)):null;
  const tete=el("div",{class:"fiche tete p-"+(provisoire?0:palier(r.note))},identite,cadran(r,courant.t0),
    provisoire?el("div",{class:"question"},el("p",{},"Ce produit se rince-t-il ?"),el("div",{class:"actions"},el("button",{class:"fort",onclick:()=>repondre(true)},"Oui, il se rince"),el("button",{class:"fort",onclick:()=>repondre(false)},"Non, il reste sur la peau"))):null,
    provisoire?el("p",{class:"manque doux"},"La fiche ne le dit pas. Un allergène compte moins quand on le rince."):null,
    r.estime.length?el("div",{class:"estime"},el("b",{},"Note estimée : il manque des données sur la fiche"),el("ul",{},...r.estime.map(x=>el("li",{},x[0].toUpperCase()+x.slice(1)+".")))):null,
    provisoire||faible?null:versDuel(),
    typeof p.rince==="boolean"?el("div",{class:"actions"},el("button",{class:"discret",onclick:()=>repondre(null)},"Changer ma réponse")):null,
    p.liste_de&&!courant.form?el("div",{class:"actions"},el("button",{class:"discret",onclick:()=>{courant.form=formulaireListe(p,p.liste_de==="toi"?"Corriger ta liste":"Ajoute la liste de ton emballage");afficher();courant.form.scrollIntoView({block:"center"})}},p.liste_de==="toi"?"Corriger ma liste":"Ajouter la liste de mon emballage")):null);
  z.replaceChildren(...[alerte,danger,tete,courant.form,...conseilsDe(p).map(([t,x])=>el("div",{class:"fiche"},el("h2",{},t),el("p",{},x))),faible?carteAlternatives(courant):null,faible?versDuel(" clair entre"):null,
    provisoire?null:el("div",{class:"fiche"},el("h2",{},"Où partent les points"),...blocsDe(r,NOMS_COSM,NIVEAUX_COSM,ouv),el("p",{class:"total"},el("span",{},"Note"),el("span",{},`${r.note} / 100`))),
    carteContenu(p,r,ouv),
    el("div",{class:"fiche"},el("h2",{},"À savoir"),el("p",{},"L'emballage ne dit pas les quantités. La note signale des ingrédients à éviter, pas un danger prouvé. Elle ne dit rien de l'efficacité."),el("ul",{class:"controle"},ligneRappel(courant)),
      el("details",{class:"critere",...(ouv.has("sources")?{open:""}:{}),ontoggle:e=>e.target.open?ouv.add("sources"):ouv.delete("sources")},el("summary",{},"D'où viennent ces informations"),el("p",{},(p.liste_de==="toi"?"Tu as ajouté la liste d'ingrédients. ":p.liste_de==="photo"?"La liste d'ingrédients est lue par un ordinateur sur une photo d'Open Beauty Facts, une base ouverte remplie par des bénévoles. ":"La liste d'ingrédients vient d'Open Beauty Facts, une base ouverte remplie par des bénévoles. ")+"Le rôle des ingrédients vient de CosIng, la base de la Commission européenne. Le classement s'appuie sur le règlement européen des cosmétiques, les listes de perturbateurs endocriniens des autorités européennes et les avis du comité scientifique européen. Le nombre de points est un choix de l'auteur. En cas de doute, l'emballage fait foi.")),
      el("div",{class:"actions"},base("Fiche Open Beauty Facts")))].filter(Boolean));
}
// Badge noir et jaune, comme le bouton du scanner : il dit ce que le produit contient, pas s'il est bon.
function badgeProteines(p){
  const x=proteinesDe(p);if(!x?.riche)return null;
  const poids=(x,y,h)=>svg("rect",{x,y,width:3.4,height:h,rx:1.4});
  return el("p",{class:"badge"},svg("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},poids(1.6,8.5,7),poids(5.6,5.5,13),poids(15,5.5,13),poids(19,8.5,7),svg("rect",{x:9,y:10.7,width:6,height:2.6})),
    el("span",{},el("b",{},"Riche en protéines"),el("span",{},`${nb(x.g)} g pour ${x.boisson?"100 ml":"100 g"}`)));
}
// Une information à côté de la note : ce que dit la règle européenne, et ce qui va avec la promesse.
function carteProteines(p){
  const x=proteinesDe(p);if(!x)return null;
  const{part,promesse}=x,riche=part>=PROT_RICHE,source=part>=PROT_SOURCE,pour=x.boisson?"100 ml":"100 g",trait=n=>svg("rect",{class:"repere",x:n/40*100+"%",width:2,height:"100%"});
  const verdict=part===null?"Impossible à vérifier":!promesse?riche?"Riche en protéines":"Source de protéines":part>=promesse?x.sucre?"Oui, mais très sucré":"Oui, promesse tenue":source?"En partie":"Non, pas assez";
  const phrase=part===null?x.g===null?"La fiche ne donne pas la quantité de protéines. Regarde le tableau nutritionnel de l'emballage.":"Les valeurs de la fiche sont incomplètes ou ne vont pas ensemble. Regarde le tableau nutritionnel de l'emballage."
    :`Les protéines apportent ${part} % des calories.`+(part>=promesse?"":source?` C'est une « source de protéines », mais pas un produit « riche en protéines » : il en faut ${PROT_RICHE} %.`:` Il en faut au moins ${PROT_SOURCE} % pour être une « source de protéines ».`);
  const avec=!promesse?[]:[x.sucres===null?null:el("li",{class:x.sucre?"non":"neutre"},`${x.sucre?"Beaucoup de sucres":"Sucres"} : ${nb(x.sucres)} g pour ${pour}`),x.ultra?el("li",{class:"non"},"Produit ultra-transformé"):null,x.additifs?el("li",{class:"non"},`${x.additifs} additif${x.additifs>1?"s":""}`):null].filter(Boolean);
  return el("div",{class:"fiche prot"},el("h2",{},promesse?"Vraiment protéiné ?":"Protéines"),el("p",{class:"verdict"},verdict),
    x.g===null?null:el("p",{class:"grammes"},el("b",{},nb(x.g)+" g"),` pour ${pour}`),
    x.g===null||!x.portion?null:el("p",{class:"grammes"},el("b",{},nb(x.g*x.portion/100)+" g"),` par portion de ${nb(x.portion)} ${x.boisson?"ml":"g"}`),
    part===null?null:el("div",{"aria-hidden":"true"},svg("svg",{class:"part"},svg("rect",{class:"fond",width:"100%",height:10,y:4,rx:5}),svg("rect",{width:Math.min(100,part/40*100)+"%",height:10,y:4,rx:5}),trait(PROT_SOURCE),trait(PROT_RICHE)),el("div",{class:"reperes"},el("span",{},`${PROT_SOURCE} %`,el("br"),"source"),el("span",{},`${PROT_RICHE} %`,el("br"),"riche"))),
    el("p",{},phrase),
    ...(avec.length?[el("h3",{},"Ce qui va avec"),el("ul",{class:"controle"},...avec)]:[]),
    el("details",{class:"critere",...(ouverts.has("proteines")?{open:""}:{}),ontoggle:e=>e.target.open?ouverts.add("proteines"):ouverts.delete("proteines")},el("summary",{},"Comment c'est calculé"),el("p",{},`C'est la règle européenne des emballages : ${PROT_SOURCE} % des calories pour « source de protéines », ${PROT_RICHE} % pour « riche ». Cette carte ne change pas la note.`)));
}
function afficher(){
  if(estCosmetique(courant.p))return afficherCosmetique();
  const{p}=courant,base=noter(p),mien=noter(p,reg,strict),z=$("#resultat"),ctl=controler(p),identite=identiteDe(p);
  const cmp=comparer(p),rap=courant.rappels,recents=rappelsRecents(courant),versDuel=(c="")=>el("a",{class:"bouton large"+c,href:"#comparer-"+p.code},"Comparer avec un autre produit");
  if(!rap)chercherRappels(courant);
  const alerte=alerteRappel(courant,"Ce code-barres a fait l'objet d'un rappel");
  // Tout va bien : les vérifications sont repliées. Un seul problème, et elles restent visibles.
  const souci=ctl.points.some(x=>!x.ok)||rap==="erreur"||recents.length>0,replier=(...e)=>souci?e:[el("details",{class:"critere",...(ouverts.has("confiance")?{open:""}:{}),ontoggle:e=>e.target.open?ouverts.add("confiance"):ouverts.delete("confiance")},el("summary",{},"Voir les vérifications"),...e)];
  const pied=el("div",{class:"fiche"},el("h2",{},`Confiance dans les données : ${ctl.niveau}`),...replier(el("ul",{class:"controle"},...ctl.points.map(x=>el("li",{class:x.ok?"ok":"non"},x.texte)),
      ligneRappel(courant)),
    cmp.length?el("div",{},el("h3",{},"Comparé à la moyenne officielle"),el("p",{class:"doux"},`« ${p.ref.nom} », table Ciqual 2025 de l'Anses, pour 100 g.`),el("table",{class:"ticket trois"},el("thead",{},el("tr",{},el("th",{},"Nutriment"),el("th",{},"Produit"),el("th",{},"Moyenne"))),el("tbody",{},...cmp.map(l=>el("tr",{},el("td",{},l.nom),el("td",{},nb(l.produit)+" g"),el("td",{},nb(l.moyenne)+" g")))))):null),
    el("div",{class:"actions"},el("a",{class:"discret",href:`https://fr.openfoodfacts.org/produit/${p.code}`,rel:"noopener"},"Fiche Open Food Facts")));
  if(!base){const nova=+p.nova_group,add=(p.additives_tags||[]).map(codeAdditif).filter(Boolean);
    z.replaceChildren(...[alerte,el("div",{class:"fiche"},identite,badgeProteines(p),el("h2",{},"Pas de note pour ce produit"),el("p",{},nutriscoreDe(p).raison),connues(p).length?el("p",{},`Valeurs connues pour 100 g : ${connues(p).join(", ")}.`):null,nova?el("p",{},`Transformation : groupe Nova ${nova} sur 4.`):null,add.length?el("p",{},`Additifs déclarés : ${[...new Set(add)].map(x=>"E"+x).join(", ")}.`):null,versDuel()),/^Il manque/.test(nutriscoreDe(p).raison)?carteSemblables(courant):null,carteProteines(p),pied].filter(Boolean));return}
  const r=detail==="base"?base:mien,corps=blocsDe(r,NOMS,NIVEAUX,ouverts);
  corps.push(el("p",{class:"total"},el("span",{},floue(r)?"Avec les données connues":"Note, arrondie"),el("span",{},`${floue(r)?"≈":""}${r.note} / 100`)));
  // Le choix commande le cadran et le détail ; les deux notes restent toujours visibles.
  const onglet=(k,t,x)=>el("button",{"aria-pressed":String(detail===k),onclick:()=>{detail=k;courant.t0=performance.now();afficher()}},t,el("b",{},floue(x)?x.plage.join(" à "):(approx(x)?"≈":"")+x.note));
  // Un critère inconnu est laissé de côté : on donne la fourchette possible.
  const manques=[...base.estime,...r.partielle.map(k=>`${NOMS[k].toLowerCase()} : ${k==="additifs"?"liste d'ingrédients absente":"degré de transformation inconnu"}, donc non compté`)];
  const deuxNotes=mien.note!==base.note||floue(mien)&&mien.plage.join()!==base.plage.join(),faible=mien.note<60,liste=()=>el("ul",{},...manques.map(x=>el("li",{},x[0].toUpperCase()+x.slice(1)+"."))),valeurs=()=>el("p",{},`Valeurs connues pour 100 g : ${connues(p).join(", ")}.`);
  const tete=el("div",{class:"fiche tete p-"+(r.partielle.length?0:palier(r.note))},identite,badgeProteines(p),cadran(r,courant.t0),
    floue(r)?el("p",{class:"manque"},`Il manque ${enumerer(r.partielle.map(k=>k==="additifs"?"la liste d'ingrédients":"le degré de transformation"))}.`):null,
    floue(r)?el("details",{class:"critere",...(ouverts.has("manques")?{open:""}:{}),ontoggle:e=>e.target.open?ouverts.add("manques"):ouverts.delete("manques")},el("summary",{},"Voir ce qui manque"),liste(),el("p",{},`Avec les seules données connues, la note serait ≈${r.note}.`),valeurs())
      :manques.length?el("div",{class:"estime"},el("b",{},"Note estimée : il manque des données sur la fiche"),liste(),valeurs()):null,
    // Deux notes égales : une seule suffit.
    deuxNotes?el("div",{class:"onglets"},onglet("mien","Ma note",mien),onglet("base","Note de base",base)):null,
    deuxNotes?el("p",{class:"seconde"},detail==="base"?"La même pour tout le monde":"Calculée avec tes réglages"):null,
    faible?null:versDuel());
  const ticket=el("div",{class:"fiche"},el("h2",{},"Où partent les points"),deuxNotes?el("p",{class:"doux"},detail==="base"?"Détail de la note de base":"Détail de « Ma note »"):null,...corps);
  const alt=faible?carteAlternatives(courant):null;
  z.replaceChildren(...[alerte,tete,mien.partielle.length>1?carteSemblables(courant):null,alt,faible?versDuel(" clair entre"):null,carteProteines(p),ticket,pied].filter(Boolean));
}
function lien(q,note,sous,garde){const img=q.image_front_small_url||q.image;connus.set(String(q.code),{nom:q.nom||nomDe(q),image:img,miroir:miroirDe(q),product_type:q.product_type||q.p?.product_type});return el("a",{href:cible(q.code)},image(img,miroirDe(q),"vignette","",garde),note!=null?el("span",{class:"mini"+(q.plage?" large-plage":"")+" p-"+(/\d/.test(note)&&!q.partiel?palier(+String(note).replace("≈","")):0)},String(note)):null,el("span",{},q.nom?propre(q.nom):nomDe(q),el("br"),el("span",{class:"doux"},sous??sousDe(q))))}

/* ---- Comparaison de deux produits ---- */
// « premier » vient de l'adresse (#comparer-CODE, #scanner-CODE, #rechercher-CODE) : le prochain produit choisi lui sera comparé.
let premier="",duel=null;
const cible=code=>premier?`#comparer-${premier}-${code}`:"#produit-"+code;
const connu=code=>histo.find(h=>h.code===code)||connus.get(code)||{nom:"Code "+code};
const connuCosmetique=code=>estCosmetique(vus.get(code)?.p||histo.find(h=>h.code===code)?.p||connus.get(code));
const noteTexte=h=>h.note==null?"–":h.plage?h.plage.join("–"):(h.estime?"≈":"")+h.note;
function afficherChoix(code){
  rafraichirHisto();premier=code;duel=null;
  const h=connu(code),cosm=connuCosmetique(code),autres=histo.filter(x=>x.code!==code&&estCosmetique(x.p)===cosm).slice(0,20);
  $("#duel").replaceChildren(el("h1",{},cosm?"Avec quel cosmétique ?":"Avec quel produit ?"),
    el("div",{class:"fiche"},el("div",{class:"identite"},image(h.image,h.miroir,"vignette",""),el("div",{},el("b",{},h.nom),el("p",{class:"doux"},"Premier produit"+(h.note!=null?h.plage?`, note entre ${h.plage.join(" et ")}`:`, noté ${noteTexte(h)}/100`:""))))),
    el("button",{class:"fort large",onclick:()=>{naviguer("#scanner-"+code);demarrer()}},cosm?"Scanner le deuxième cosmétique":"Scanner le deuxième produit"),
    el("a",{class:"bouton clair large",href:"#rechercher-"+code},"Chercher par nom"),
    el("h2",{},cosm?"Cosmétiques de ton historique":"Dans ton historique"),
    autres.length?el("ul",{class:"liste"},...autres.map(x=>el("li",{},ligneHisto(x,x.marque||"")))):el("div",{class:"fiche vide"},el("p",{},"Aucun autre produit pour l'instant. Scanne le deuxième pour les comparer.")));
}
async function ouvrirDuel(a,b){
  const n=++tour;depart=0;duel=null;
  if(a===b){afficherChoix(a);return message("C'est le même produit. Choisis-en un autre pour comparer.")}
  $("#duel").replaceChildren(el("p",{},"Comparaison en cours…"));
  try{
    const l=await Promise.all([charger(a),charger(b)]);if(n!==tour)return;
    if(l.includes(null)){afficherChoix(l[0]?a:b);return message(`Aucune fiche pour le code ${l[0]?b:a} dans la base. Essaie un autre produit, ou cherche-le par son nom.`)}
    if(estCosmetique(l[0].p)!==estCosmetique(l[1].p)){afficherChoix(a);return message(`Un aliment et un cosmétique n'ont pas le même barème : leurs notes ne se comparent pas. Choisis un autre ${estCosmetique(l[0].p)?"cosmétique":"aliment"}.`,true)}
    duel=l;afficherDuel();enregistrer(l[1]);
  }catch(e){if(n===tour)$("#duel").replaceChildren(el("div",{class:"fiche"},el("p",{},e.message),el("button",{class:"fort",onclick:()=>ouvrirDuel(a,b)},"Réessayer")))}
}
// Noms courts des colonnes : premier mot du nom, sinon la marque, sinon l'ordre.
function nomsCourts(ps){
  const mot=t=>t.split(/[\s,]+/).find(m=>m.length>2)||"";
  return[ps.map(p=>nomDe(p)==="Produit sans nom"?"":mot(nomDe(p))),ps.map(p=>mot(texte(p.brands)))].find(([x,y])=>x&&y&&simple(x)!==simple(y))||["Premier","Second"];
}
function afficherDuel(){
  const ps=duel.map(x=>x.p),{r,gagnant,ecart}=departager(...ps,reg,strict,estCosmetique(duel[0].p)?noterCosmetique:noter),cosm=estCosmetique(ps[0]),noms=nomsCourts(ps),alertes=duel.map(x=>alerteRappel(x,"Rappel : "+nomDe(x.p)));
  duel.forEach(x=>{if(!x.rappels)chercherRappels(x)});
  // Un produit rappelé n'est jamais présenté comme le meilleur choix.
  const rappel=alertes.some(Boolean)&&(gagnant<0||alertes[gagnant]),mieux=rappel?-1:gagnant,sans=ps.filter((p,i)=>!r[i]),pts=n=>`${n} point${n>1?"s":""}`,flou=r.some(x=>x?.partielle.length),estime=r.some(x=>x&&approx(x));
  const titre=rappel?"Vérifie d'abord le rappel":sans.length?"Impossible de les départager":mieux>=0?`${nomDe(ps[mieux])}\u00a0: ${flou?"au moins ":""}${pts(ecart)} de plus`:flou?"Impossible de les départager":ecart?"Les deux se valent":"Même note";
  const sous=rappel?(gagnant>=0?`${nomDe(ps[gagnant])} est mieux noté, mais son code-barres a fait l'objet d'un rappel.`:"Un de ces codes-barres a fait l'objet d'un rappel.")
    :sans.length?`${sans.map(nomDe).join(" et ")} : pas de note. ${sans.length===1?(cosm?raisonSansNote(sans[0]):nutriscoreDe(sans[0]).raison)+" ":""}${cosm?"":"Compare plutôt les valeurs ci-dessous."}`
    :mieux>=0?(cosm?"D'après les ingrédients signalés.":"Avec tes réglages.")+(flou||estime?" Une note au moins est estimée (≈), car il manque des données.":"")
    :flou?cosm?"On ne sait pas si l'un des produits se rince. Ouvre sa fiche pour répondre à la question.":"Il manque trop de données sur une des fiches : la vraie note pourrait changer le résultat."
    :ecart?`${pts(ecart)} d'écart${estime?", avec une note estimée (≈)":""} : trop peu pour les départager.`:"Regarde le détail ci-dessous pour choisir.";
  const cote=(p,i)=>{const x=r[i],provisoire=x?.partielle.length;return el("div",{class:`cote p-${x&&!provisoire?palier(x.note):0}${mieux===i?" mieux":""}`},image(p.image_front_small_url||p.image_front_url,miroirDe(p),"photo","Photo du produit : "+nomDe(p),duel[i].photos),
    el("h2",{},el("a",{href:"#produit-"+p.code},nomDe(p))),el("span",{class:"doux"},sousDe(p)),
    el("span",{class:"n"+(x&&floue(x)?" fourchette":"")},x?floue(x)?x.plage.join("–"):(approx(x)?"≈":"")+x.note:"–"),el("span",{class:"m"},!x?"Pas de note":provisoire?"Provisoire":VERDICTS[palier(x.note)]),el("a",{class:"discret",href:"#comparer-"+ps[1-i].code,"aria-label":"Changer "+nomDe(p)},"Changer"))};
  const cartes=[...alertes,el("div",{class:"fiche tete p-"+(mieux>=0&&!r[mieux].partielle.length?palier(r[mieux].note):0)},el("h1",{class:"bilan"},titre),el("p",{},sous),el("div",{class:"duo"},...ps.map(cote)))];
  const criteres=cosm?NOMS_COSM:NOMS;
  if(!sans.length){
    const blocs=Object.keys(criteres).map(k=>({k,l:r.map(x=>x.blocs.find(b=>b.cle===k))})).filter(x=>x.l.some(Boolean)).map(x=>({...x,e:x.l.every(Boolean)&&!flou?x.l[0].points-x.l[1].points:0})).sort((x,y)=>Math.abs(y.e)-Math.abs(x.e));
    const rang=(i,contenu,valeur)=>el("div",{class:"rang"},el("span",{},noms[i]),contenu,el("span",{},valeur));
    const avantage=e=>Math.abs(e)<.05?el("span",{class:"egal"},"Égalité"):el("span",{},`+${nb(Math.abs(e))} ${noms[e>0?0:1]}`);
    cartes.push(el("div",{class:"fiche"},el("h2",{},"D'où vient l'écart"),...blocs.map(({k,l,e})=>el("div",{class:"ecart"},el("div",{class:"haut"},el("span",{},criteres[k]),flou?null:avantage(e)),...l.map((b,i)=>b?rang(i,jauge(b.points,b.max),`${nb(b.points)} / ${nb(b.max)}`):rang(i,el("span",{class:"doux"},"Donnée absente de la fiche"),"–")))),
      // Sans cette ligne, le total des critères ne tomberait pas sur la note.
      r.some(x=>x.plafond)?el("div",{class:"ecart"},el("div",{class:"haut"},el("span",{},"Note limitée")),...r.map((x,i)=>x.plafond?el("p",{class:"doux"},`${noms[i]} : −${nb(x.plafond)}. ${x.limite}, ${x.max} au plus.`):null)):null));
  }
  const v=ps.map(valeursComparees),ligne=(nom,k)=>{const x=v.map(o=>o[k]),bas=k!=="energy"&&x.every(n=>n!==null)&&x[0]!==x[1]?(x[0]<x[1]?0:1):-1;return el("tr",{},el("th",{scope:"row"},nom),...x.map((n,i)=>el("td",{class:i===bas?"bas":""},n===null?"inconnu":enClair(n,UNITES[k]||"g"))))};
  const additifs=p=>{const l=[...new Set((p.additives_tags||[]).map(codeAdditif).filter(Boolean))];return l.length?l.map(x=>"E"+x).join(", "):p.ingredients_text?"aucun":"inconnu"};
  const verif=duel.some(x=>!x.rappels)?"Rappels de produits : vérification…":duel.some(x=>x.rappels==="erreur")?"Rappels de produits : vérification impossible pour le moment.":alertes.some(Boolean)?"":"Aucun rappel de moins d'un an trouvé pour ces codes-barres.";
  const tableau=(...l)=>el("table",{class:"cent"},el("thead",{},el("tr",{},el("td",{}),...noms.map(n=>el("th",{scope:"col"},n)))),el("tbody",{},...l)),compte=(x,k)=>x?x.blocs.flatMap(b=>b.lignes).filter(l=>l.niveau===k).length:"inconnu";
  const detail=cosm?[el("h2",{},"Ingrédients signalés"),tableau(...Object.entries(NIVEAUX_COSM).filter(([k])=>k==="allergene"||r.some(x=>compte(x,k)>0)).map(([k,n])=>el("tr",{},el("th",{scope:"row"},k==="allergene"?"Parfum et allergènes":n.nom),...r.map(x=>el("td",{},String(compte(x,k)))))))]
    :[el("h2",{},"Pour 100 g ou 100 ml"),tableau(ligne("Sucres","sugars"),ligne("Graisses saturées","saturated_fat"),ligne("Sel","salt"),ligne("Calories","energy"),el("tr",{},el("th",{scope:"row"},"Additifs"),...ps.map(p=>el("td",{},additifs(p))))),el("p",{class:"doux"},"✓ indique la valeur la plus basse des deux.")];
  cartes.push(el("div",{class:"fiche"},...detail,verif?el("p",{class:"doux"},verif):null),
    el("a",{class:"bouton clair large",href:"#comparer-"+ps[0].code},cosm?"Comparer avec un autre cosmétique":"Comparer avec un autre produit"));
  $("#duel").replaceChildren(...cartes.filter(Boolean));
}

/* ---- Recherche par nom ---- */
let essai=0;
$("#recherche").onsubmit=async e=>{e.preventDefault();$("#mots").blur();const n=++essai,z=$("#trouves");z.replaceChildren(el("p",{},"Recherche…"));
  const beaute=typeRecherche==="cosmetiques";
  try{const l=(await chercher($("#mots").value,beaute)).filter(q=>codeValide(String(q.code)));if(n!==essai)return;
    const items=x=>x.map(q=>el("li",{},beaute?lienCosmetique(q):lien(q)));
    if(!l.length)return z.replaceChildren(el("p",{},"Aucun produit trouvé. Essaie avec moins de mots, ou scanne le code-barres."));
    const ul=el("ul",{class:"liste"},...items(l.slice(0,10))),plus=l.length>10?el("button",{class:"plus",onclick:()=>{ul.append(...items(l.slice(10)));plus.remove()}},`Afficher ${l.length-10} autres produits`):"";
    z.replaceChildren(ul,plus)}
  catch(x){if(n===essai)z.replaceChildren(el("p",{},x.message))}};

const lienCosmetique=q=>{const r=resume(q);return lien({...q,...r},noteTexte(r))};
// Aliments et cosmétiques sont dans deux bases séparées : la recherche par nom demande laquelle.
const IDEES={aliments:["Yaourt nature","Pâte à tartiner","Jambon","Céréales","Pain de mie"],cosmetiques:["Crème mains","Gel douche","Shampooing","Dentifrice","Déodorant"]};let typeRecherche="aliments";
function choisirType(t){
  if(t===typeRecherche)return;typeRecherche=t;essai++;$(`[name=type][value=${t}]`).checked=true;$("#mots").placeholder=IDEES[t][0].toLowerCase();
  $("#trouves").replaceChildren(el("p",{class:"doux"},"Quelques idées pour commencer"),el("div",{class:"puces"},...IDEES[t].map(x=>el("button",{type:"button"},x))));
}
$("#type").onchange=e=>{choisirType(e.target.value);if($("#mots").value.trim())$("#recherche").requestSubmit()};
$("#trouves").onclick=e=>{const b=e.target.closest(".puces button");if(b){$("#mots").value=b.textContent;$("#recherche").requestSubmit()}};

/* ---- Historique ---- */
// Une fiche abîmée garde son ancienne note plutôt que de bloquer la liste.
function rafraichirHisto(){histo=histo.map(h=>{try{const n=h.p&&resume(h.p);return n&&(n.note!==null||h.note===null)?{...h,...n}:h}catch{return h}})}
const ligneHisto=(h,sous=[estCosmetique(h.p)?"Cosmétique":"Aliment",h.marque].filter(Boolean).join(" · "))=>lien(h,noteTexte(h),sous);
function jourDe(t){const d=new Date(t),j=new Date(),m=d.toDateString();if(m===j.toDateString())return"Aujourd'hui";const an=d.getFullYear()!==j.getFullYear();j.setDate(j.getDate()-1);return m===j.toDateString()?"Hier":d.toLocaleDateString("fr-FR",{day:"numeric",month:"long",...(an?{year:"numeric"}:{})})}
function afficherHisto(){
  rafraichirHisto();
  const z=$("#liste"),iphone=/iPhone|iPad/.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
  const conseil=iphone&&!navigator.standalone?el("p",{class:"message info"},"Tu utilises l'application dans le navigateur. Pour garder ton historique, touche « Partager », puis « Sur l'écran d'accueil », et ouvre-la toujours depuis son icône. En navigation privée, l'historique s'efface à la fermeture."):"";
  if(!histo.length)return z.replaceChildren(conseil,el("div",{class:"fiche vide"},el("p",{},"Les produits que tu scannes apparaîtront ici."),el("a",{href:"#scanner"},"Scanner un produit")));
  let sur=false;
  const vider=el("button",{class:"discret danger",onclick:()=>{if(!sur){sur=true;vider.textContent="Confirmer : tout effacer";return}retirer(histo.map(h=>h.code),"Historique effacé")}},"Tout effacer");
  const copier=el("button",{onclick:async()=>{const t=histo.map(h=>[h.code,h.nom,h.note==null?"note impossible":h.plage?`entre ${h.plage.join(" et ")}/100`:(h.estime?"≈":"")+h.note+"/100",h.temps!=null?nb(h.temps)+" s":"",h.alt!=null?h.alt+" alternatives":"",estCosmetique(h.p)?"cosmétique":"confiance "+(h.confiance||"?")].filter(Boolean).join(" ; ")).join("\n");
    try{await navigator.clipboard.writeText(t);copier.textContent="Résultats copiés"}catch{copier.textContent="Copie refusée par le navigateur"}setTimeout(()=>copier.textContent="Copier mes résultats",2500)}},"Copier mes résultats");
  const jours=new Map;for(const h of histo){const j=jourDe(h.date);jours.set(j,[...jours.get(j)||[],h])}
  z.replaceChildren(conseil,...[...jours].flatMap(([j,l])=>[el("h2",{},j),el("ul",{class:"liste"},...l.map(h=>el("li",{},ligneHisto(h),el("button",{class:"retirer","aria-label":"Retirer "+h.nom,onclick:()=>retirer([h.code],"Produit retiré")},croix()))))]),el("div",{class:"actions"},copier,vider));
}

/* ---- Caméra ---- */
let flux=null,reserve=null,session=0,moteur=null;
function preparerLecteur(){
  // Safari ne sait pas lire les codes-barres seul : on charge un lecteur embarqué, au premier scan.
  return moteur??=new Promise((ok,non)=>{const s=el("script",{src:"lecteur.js"});s.onload=()=>{try{BarcodeDetectionAPI.prepareZXingModule({overrides:{locateFile:f=>f.endsWith(".wasm")?new URL("zxing_reader.wasm",location.href).href:f}});ok(new BarcodeDetectionAPI.BarcodeDetector({formats:["ean_13","ean_8","upc_a"]}))}catch(e){non(e)}};s.onerror=()=>non(Error("lecteur"));document.head.append(s)}).catch(e=>{moteur=null;throw e});
}
const couper=f=>f?.getTracks().forEach(t=>t.stop());
// Sur l'écran d'accueil de l'iPhone, une caméra arrêtée redemande l'autorisation : on la met en pause, sans image, jusqu'à la fermeture de l'appli.
function mettreEnPause(f){if(!appIPhone)return couper(f);f.getTracks().forEach(t=>t.enabled=false);reserve=f}
const demanderCamera=()=>navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}}});
function arreter(){session++;if(flux)mettreEnPause(flux);flux=null;const v=$("#video");v.srcObject=null;v.hidden=true;$("#viseur").classList.remove("actif");$("#camera").textContent="Ouvrir la caméra";$("#aide").textContent="Place le code-barres dans le cadre. La note s'affiche toute seule."}
async function demarrer(){
  message("");arreter();const s=session,v=$("#video");
  if(!navigator.mediaDevices?.getUserMedia)return message("Ce navigateur ne donne pas accès à la caméra. Ouvre le lien dans Safari ou Chrome, ou tape les chiffres.");
  $("#camera").textContent="Ouverture…";
  try{
    const reprise=reserve?.getTracks().every(t=>t.readyState==="live")?reserve:null;reserve=null;
    const f=reprise||await demanderCamera();
    if(s!==session)return mettreEnPause(f);
    const montrer=f=>{f.getTracks().forEach(t=>t.enabled=true);flux=f;v.srcObject=f;v.hidden=false;$("#viseur").classList.add("actif");$("#camera").textContent="Fermer la caméra";return v.play()};
    if(reprise){
      // Après un passage en arrière-plan, l'iPhone peut rendre une caméra sans image : on en redemande une.
      const vue=await Promise.race([montrer(f).then(()=>true,()=>false),new Promise(r=>setTimeout(r,2500,false))]);
      if(s!==session)return;
      if(!vue){couper(f);flux=null;const g=await demanderCamera();if(s!==session)return mettreEnPause(g);await montrer(g)}
    }else await montrer(f);
    const d=await preparerLecteur();let avant="",debut=performance.now(),rates=0;
    while(s===session){
      if(v.readyState>=2){let c="";
        try{c=(await d.detect(v)).map(x=>x.rawValue).find(codeValide)||"";rates=0}catch(e){if(++rates>5)throw e}
        if(s!==session)return;
        // Deux lectures identiques de suite, pour écarter les erreurs de lecture.
        if(c&&c===avant){navigator.vibrate?.(60);arreter();depart=performance.now();naviguer(cible(c));return}
        if(c)avant=c;
        if(performance.now()-debut>12000)$("#aide").textContent="Rien de lu ? Éloigne un peu le téléphone, évite les reflets, ou tape les chiffres.";
      }
      await new Promise(r=>setTimeout(r,120));
    }
  }catch(e){if(s!==session)return;arreter();message(e.name==="NotAllowedError"?appIPhone?"La caméra est bloquée. Ferme complètement l'appli, rouvre-la et touche Autoriser, ou tape les chiffres.":"La caméra est bloquée. Autorise-la dans les réglages du navigateur pour ce site, ou tape les chiffres.":e.name==="NotFoundError"?"Aucune caméra trouvée sur cet appareil. Tape les chiffres du code-barres.":"Le scanner n'a pas pu démarrer. Recharge la page, ou tape les chiffres.")}
}
$("#camera").onclick=()=>flux?arreter():demarrer();
document.addEventListener("visibilitychange",()=>{if(document.hidden&&flux)arreter()});
$("#saisie").onsubmit=e=>{e.preventDefault();const c=$("#code").value.replace(/\D/g,"");if(!codeValide(c))return message("Ce code-barres n'est pas valide. Recopie les 8 ou 13 chiffres imprimés sous les barres.");$("#code").value="";$("#code").blur();depart=performance.now();const h=cible(c);adresse===h?ouvrir(c):naviguer(h)};

/* ---- Réglages ---- */
const garder=()=>{detail="mien";ecrireMem("reglages",{reg,strict})};
for(const k in reg)$("#reglages").append(el("fieldset",{},el("legend",{},NOMS[k]),el("div",{class:"choix"},...(k==="nutrition"?[1,2]:[0,1,2]).map(i=>el("label",{},el("input",{type:"radio",name:"r-"+k,value:i,onchange:()=>{reg[k]=i;garder()}}),el("span",{},["Ignorer","Normal","Important"][i]))))));
const montrerReglages=()=>{for(const k in reg)$(`[name=r-${k}][value="${reg[k]}"]`).checked=true;$("#strict").checked=strict};montrerReglages();$("#strict").onchange=e=>{strict=e.target.checked;garder()};

$("#cosmetiques").append(el("table",{class:"ticket"},el("tbody",{},...Object.values(NIVEAUX_COSM).map(n=>el("tr",{},el("td",{},el("span",{class:"niveau p-"+n.palier},n.nom),n.regle,n.critere?el("small",{},n.critere):null),el("td",{class:"moins"},"−"+n.perte))))));

// La liste est longue : chaque niveau n'est dessiné qu'à l'ouverture.
$("#additifs").append(...Object.entries(NIVEAUX).filter(([k])=>k!=="inconnu").map(([k,n])=>{
  const l=Object.entries(ADDITIFS).filter(([,x])=>niveauDe(x)===k);
  const remplir=e=>{if(e.target.open&&e.target.children.length<3)e.target.append(el("table",{class:"ticket"},el("tbody",{},...l.map(([c,x])=>el("tr",{},el("td",{},`E${c} ${x.e}`,...signauxDe(x).map(s=>el("small",{},s+".")),
    x.u?el("small",{},el("a",{href:x.u,rel:"noopener"},"Avis de l'EFSA"+(x.y?` (${x.y})`:"")),x.j?`, dose journalière admissible : ${nb(x.j)} mg par kg`:""):null))))))};
  return el("details",{class:"critere",ontoggle:remplir},el("summary",{},el("span",{class:"niveau p-"+n.palier},n.nom),el("span",{class:"doux"},`${l.length} additifs, ${n.regle}`)),el("p",{class:"doux"},n.critere))}));

/* ---- Navigation ---- */
let annonce="",vueAvant="";const positions={};history.scrollRestoration="manual";
function aller(){
  const h=adresse.slice(1),m=/^(produit|comparer|scanner|rechercher)((?:-\d+)+)$/.exec(h),codes=m?m[2].slice(1).split("-"):[],bon=codes.length>0&&codes.every(codeValide)&&codes.length<=(m[1]==="comparer"?2:1);
  const vue=bon?m[1]:["scanner","rechercher","historique","reglages"].includes(h)?h:"scanner";premier=bon&&vue!=="produit"&&codes.length===1?codes[0]:"";
  if(vue!=="scanner")arreter();positions[vueAvant]=scrollY;vueAvant=vue;tour++;message(annonce,true);const haut=annonce?0:positions[vue]||0;annonce="";
  document.querySelectorAll(".vue").forEach(v=>v.hidden=v.id!=="v-"+vue);
  document.querySelectorAll("nav a").forEach(a=>a.hash==="#"+vue?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  $("#retour").hidden=!pile.length||!["produit","comparer"].includes(vue)&&!premier;
  $("#avec").hidden=!premier||vue==="comparer";if(premier)$("#avec").replaceChildren(`Choisis le deuxième produit, à comparer avec « ${connu(premier).nom} ». `,el("a",{href:"#produit-"+premier},"Annuler"));
  if(premier&&vue==="rechercher")choisirType(connuCosmetique(premier)?"cosmetiques":"aliments");
  // Une liste de résultats déjà affichée doit mener au bon endroit.
  document.querySelectorAll("#trouves a").forEach(a=>a.setAttribute("href",cible(a.hash.split("-").pop())));
  if(vue==="produit")ouvrir(codes[0]);if(vue==="comparer")codes[1]?ouvrirDuel(...codes):afficherChoix(codes[0]);if(vue==="historique")afficherHisto();
  scrollTo(0,["rechercher","historique"].includes(vue)?haut:0);
}
addEventListener("hashchange",()=>{adresse=location.hash;aller()});
if(appIPhone)document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();naviguer(a.hash)}});
$("#retour").onclick=()=>{adresse=pile.pop();aller()};
aller();chargerCiqual();
