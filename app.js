const API="https://world.openfoodfacts.org/",CHAMPS="code,product_name,product_name_fr,brands,quantity,image_front_url,image_front_small_url,nutriscore,nutriments,nova_group,additives_tags,ingredients_text,labels_tags,categories_tags,last_modified_t";
const $=s=>document.querySelector(s);
function el(t,a={},...e){const n=document.createElement(t);for(const[k,v]of Object.entries(a))k==="class"?n.className=v:k.startsWith("on")?n.addEventListener(k.slice(2),v):n.setAttribute(k,v);n.append(...e.filter(x=>x!=null));return n}
const nb=x=>x.toLocaleString("fr-FR",{maximumFractionDigits:1});
const texte=x=>Array.isArray(x)?x.map(v=>String(v).replace(/^xx:/,"")).join(", "):typeof x==="string"?x:x&&typeof x==="object"?texte(x.fr||x.main||Object.values(x)[0]):"";
const nomDe=p=>texte(p.product_name_fr)||texte(p.product_name)||"Produit sans nom";
const photoSure=u=>/^https:\/\/images\.openfoodfacts\.(org|net)\//.test(u||"")?u:"";
function message(t,info){const m=$("#message");m.hidden=!t;m.textContent=t||"";m.classList.toggle("info",!!info);if(t)scrollTo(0,0)}

/* ---- Mémoire du téléphone ---- */
const lireMem=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const ecrireMem=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let reg={nutrition:1,additifs:1,transformation:1,bio:1},strict=false;
{const s=lireMem("reglages",{});for(const k in reg)if([0,1,2].includes(s.reg?.[k]))reg[k]=s.reg[k];strict=!!s.strict}
let histo=lireMem("historique",[]);if(!Array.isArray(histo))histo=[];
histo=histo.filter(h=>h&&codeValide(String(h.code)));
function noterHisto(h){histo=[h,...histo.filter(x=>x.code!==h.code)].slice(0,200);ecrireMem("historique",histo)}

/* ---- Accès à la base ---- */
async function lire(url){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
  try{const r=await fetch(url,{signal:c.signal});if(r.status===404)return null;if(r.status===429)throw Error("Trop de recherches en une minute. Attends une minute, puis recommence.");if(!r.ok)throw Error(`Open Food Facts ne répond pas (erreur ${r.status}). Réessaie dans quelques minutes.`);return await r.json()}
  catch(e){if(e.name==="AbortError")throw Error("La base met plus de 15 secondes à répondre. Réessaie dans quelques minutes.");if(e instanceof TypeError)throw Error("Connexion à Open Food Facts impossible. Vérifie ton accès à Internet, puis réessaie.");throw e}
  finally{clearTimeout(t)}
}
async function moteurRecherche(q,options){
  const r=await lire(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=fr&${options}`);
  if(!Array.isArray(r?.hits))throw Error("La recherche d'Open Food Facts ne répond pas. Réessaie dans quelques minutes.");
  return r.hits;
}
// Le moteur de recherche range les mêmes données sous d'autres noms que la fiche produit.
const convertir=(q,p)=>({...q,code:String(q.code),product_name:nomDe(q)==="Produit sans nom"?"":nomDe(q),brands:texte(q.brands),additives_tags:q.additives_tags||q.additives||[],labels_tags:q.labels_tags||q.labels||[],
  nutriscore:q.nutriscore||{"2023":{score:q.nutriscore_score,grade:q.nutriscore_grade,data:{...p.nutriscore?.["2023"]?.data,...q.nutriscore_data,components:{}}}}});
async function chercher(mots){
  // La recherche accepte une syntaxe spéciale : on ne garde que les lettres et les chiffres.
  const q=mots.replace(/[^\p{L}\p{N}]+/gu," ").replace(/\b(AND|OR|NOT)\b/g,m=>m.toLowerCase()).trim(),champs="code,product_name,product_name_fr,brands,quantity,nutriscore_grade,image_front_small_url";
  if(q.length<2)throw Error("Tape au moins deux lettres du nom ou de la marque.");
  try{return await moteurRecherche(`${q} countries:"en:france"`,`page_size=24&boost_phrase=true&fields=${champs},lang,selected_images`)}catch(e){if(/Trop de/.test(e.message))throw e}
  // Ancien moteur, si le nouveau ne répond pas.
  const r=await lire(`${API}cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&tagtype_0=countries&tag_contains_0=contains&tag_0=france&page_size=24&fields=${champs}`);
  return r?.products||[];
}
async function alternatives(p){
  let pool=[];
  const champs="code,product_name,product_name_fr,brands,quantity,nutriscore_grade,nutriscore_score,nutriscore_data,nutriments,nova_group,additives,additives_tags,labels,labels_tags,ingredients_text,last_modified_t,image_front_small_url,lang,selected_images";
  // shortcut: 3 rayons au plus par produit, base dédiée à prévoir pour le grand public.
  for(const c of(p.categories_tags||[]).slice(-3).reverse()){
    let l;
    try{l=(await moteurRecherche(`categories:"${c.replace(/["\\]/g,"")}" countries:"en:france" nutriscore_grade:(a OR b OR c)`,`page_size=50&sort_by=-unique_scans_n&fields=${champs}`)).map(q=>convertir(q,p))}
    catch(e){if(/Trop de/.test(e.message))throw e;
      l=(await lire(`${API}api/v2/search?categories_tags=${encodeURIComponent(c)}&countries_tags=en:france&nutrition_grades_tags=${encodeURIComponent("a|b|c")}&sort_by=unique_scans_n&page_size=50&fields=${CHAMPS}`))?.products||[]}
    pool=pool.concat(l.filter(q=>codeValide(String(q.code))));if(choisir(p,pool,reg,strict).length>=3)break;
  }
  return pool;
}

/* ---- Fiche produit ---- */
const vus=new Map();let courant=null,detail="base",tour=0,depart=0;
const image=(url,cls,alt)=>{const u=photoSure(url),vide=()=>el("div",{class:cls},cls==="photo"?"Pas de photo dans la base":"");if(!u)return vide();const i=el("img",{class:cls,src:u,alt,loading:cls==="photo"?"eager":"lazy"});i.onerror=()=>i.replaceWith(vide());return i};
async function ouvrir(code){
  const n=++tour,t0=depart||performance.now();depart=0;message("");
  if(vus.has(code)){courant=vus.get(code);afficher();enregistrer();return}
  courant=null;$("#resultat").replaceChildren(el("p",{},"Recherche du produit…"));
  try{
    const r=await lire(`${API}api/v2/product/${code}.json?fields=${CHAMPS}`);if(n!==tour)return;
    const p=r?.product;
    if(!p||r.status===0){$("#resultat").replaceChildren(el("div",{class:"fiche"},el("h2",{},"Produit absent de la base"),el("p",{},`Aucune fiche pour le code ${code}. Vérifie les chiffres, ou ajoute le produit sur Open Food Facts pour aider tout le monde.`),el("div",{class:"actions"},el("a",{href:"#scanner"},"Scanner un autre produit"),el("a",{href:`https://fr.openfoodfacts.org/produit/${code}`,rel:"noopener"},"Voir sur Open Food Facts"))));return}
    p.code=code;courant={p,pool:null};vus.set(code,courant);afficher();courant.temps=(performance.now()-t0)/1000;enregistrer();
  }catch(e){if(n===tour)$("#resultat").replaceChildren(el("div",{class:"fiche"},el("p",{},e.message),el("button",{class:"fort",onclick:()=>ouvrir(code)},"Réessayer")))}
}
function enregistrer(){
  const{p,temps,pool}=courant,r=noter(p,reg,strict);
  noterHisto({code:p.code,nom:nomDe(p),marque:texte(p.brands),image:photoSure(p.image_front_small_url),note:r?r.note:null,date:Date.now(),temps:temps??null,alt:r&&r.note<60&&pool?choisir(p,pool,reg,strict).length:null,confiance:controler(p).niveau});
}
async function chercherAlternatives(etat){
  if(etat.pool||etat.enCours)return;etat.enCours=true;etat.erreur="";
  try{etat.pool=await alternatives(etat.p)}catch(e){etat.erreur=e.message}
  etat.enCours=false;if(courant===etat&&location.hash==="#produit-"+etat.p.code){afficher();if(histo.some(h=>h.code===etat.p.code))enregistrer()}
}
function afficher(){
  const{p}=courant,base=noter(p),mien=noter(p,reg,strict),z=$("#resultat"),ctl=controler(p);
  const identite=el("div",{class:"identite"},image(p.image_front_url||p.image_front_small_url,"photo","Photo du produit : "+nomDe(p)),el("div",{},el("h2",{class:"nom"},nomDe(p)),el("p",{class:"doux"},[texte(p.brands),texte(p.quantity)].filter(Boolean).join(", ")),el("p",{class:"doux"},"Code "+p.code)));
  identite.lastChild.append(el("button",{class:"discret faux",onclick:()=>{histo=histo.filter(h=>h.code!==p.code);ecrireMem("historique",histo);annonce="Produit retiré de ton historique. Scanne de nouveau, ou compare les chiffres avec ceux de l'emballage.";location.hash="scanner"}},"Ce n'est pas mon produit"));
  const pied=el("div",{class:"fiche"},el("h2",{},`Confiance dans les données : ${ctl.niveau}`),el("ul",{class:"controle"},...ctl.points.map(x=>el("li",{class:x.ok?"ok":"non"},x.texte))),
    el("div",{class:"actions"},el("a",{class:"discret",href:`https://fr.openfoodfacts.org/produit/${p.code}`,rel:"noopener"},"Fiche Open Food Facts")));
  if(!base){z.replaceChildren(el("div",{class:"fiche"},identite,el("p",{},"Note impossible : la base ne contient pas de Nutri-Score calculé pour ce produit.")),pied);return}
  const r=detail==="base"?base:mien,etq=(t,x,c)=>el("div",{class:"etiquette "+c},el("span",{},t),el("b",{},String(x.note)),el("sup",{},"/100")),corps=[];
  for(const b of r.blocs){
    corps.push(el("tr",{class:"titre"},el("td",{},NOMS[b.cle],b.note?el("small",{},b.note):null),el("td",{},`${nb(b.points)} / ${nb(b.max)}`)));
    for(const l of b.lignes)corps.push(el("tr",{},el("td",{},l.nom,l.raison?el("small",{},l.raison):null),el("td",{class:l.perte?"moins":"zero"},l.perte?`−${nb(l.perte)}`:"0")));
  }
  if(r.plafond)corps.push(el("tr",{class:"titre"},el("td",{},"Mode strict",el("small",{},"Plafond de 59 pour un produit ultra-transformé")),el("td",{class:"moins"},`−${nb(r.plafond)}`)));
  corps.push(el("tr",{class:"total"},el("td",{},"Note, arrondie"),el("td",{},`${r.note} / 100`)));
  const onglet=(k,t)=>el("button",{"aria-pressed":String(detail===k),onclick:()=>{detail=k;afficher()}},t);
  const tete=el("div",{class:"fiche"},identite,el("div",{class:"etiquettes"},etq("Ma note",mien,""),etq("Note de base",base,"second")),
    base.partielle.length?el("p",{},`Note partielle : donnée absente pour « ${base.partielle.map(k=>NOMS[k]).join(" », « ")} ».`):null);
  const ticket=el("div",{class:"fiche"},el("h2",{},"Où partent les points"),el("div",{class:"onglets"},onglet("base","Note de base"),onglet("mien","Ma note")),el("table",{class:"ticket"},el("tbody",{},...corps)));
  let alt=null;
  if(mien.note<60){
    alt=el("div",{class:"fiche"},el("h2",{},"Mieux notés dans le même rayon"));
    if(courant.pool){const a=choisir(p,courant.pool,reg,strict);
      alt.append(a.length?el("ul",{class:"liste"},...a.map(({q,r})=>el("li",{},lien(q,r.note)))):el("p",{},"Aucun produit mieux noté trouvé dans ce rayon."));
      if(a.length&&a.length<3)alt.append(el("p",{class:"doux"},"La base contient moins de 3 alternatives fiables pour ce rayon."));
    }else if(courant.erreur)alt.append(el("p",{},courant.erreur),el("button",{onclick:()=>{chercherAlternatives(courant);afficher()}},"Relancer la recherche"));
    else{alt.append(el("p",{},"Recherche des alternatives…"));chercherAlternatives(courant)}
  }
  z.replaceChildren(...[tete,alt,ticket,pied].filter(Boolean));
}
function lien(q,note,sous){return el("a",{href:"#produit-"+q.code},image(q.image_front_small_url||q.image,"vignette",""),note!=null?el("span",{class:"mini"},String(note)):null,el("span",{},q.nom||nomDe(q),el("br"),el("span",{class:"doux"},sous??[texte(q.brands),texte(q.quantity)].filter(Boolean).join(", "))))}

/* ---- Recherche par nom ---- */
let essai=0;
$("#recherche").onsubmit=async e=>{e.preventDefault();$("#mots").blur();const n=++essai,z=$("#trouves");z.replaceChildren(el("p",{},"Recherche…"));
  try{const l=(await chercher($("#mots").value)).filter(q=>codeValide(String(q.code)));if(n!==essai)return;
    z.replaceChildren(l.length?el("ul",{class:"liste"},...l.map(q=>el("li",{},lien(q)))):el("p",{},"Aucun produit trouvé. Essaie avec moins de mots, ou scanne le code-barres."))}
  catch(x){if(n===essai)z.replaceChildren(el("p",{},x.message))}};

/* ---- Historique ---- */
function afficherHisto(){
  const z=$("#liste");if(!histo.length)return z.replaceChildren(el("p",{},"Les produits que tu scannes apparaîtront ici."),el("a",{href:"#scanner"},"Scanner un produit"));
  let sur=false;
  const vider=el("button",{class:"discret",onclick:()=>{if(!sur){sur=true;vider.textContent="Confirmer : tout effacer";return}histo=[];ecrireMem("historique",histo);afficherHisto()}},"Tout effacer");
  const copier=el("button",{onclick:async()=>{const t=histo.map(h=>[h.code,h.nom,h.note==null?"note impossible":h.note+"/100",h.temps!=null?nb(h.temps)+" s":"",h.alt!=null?h.alt+" alternatives":"","confiance "+(h.confiance||"?")].filter(Boolean).join(" ; ")).join("\n");
    try{await navigator.clipboard.writeText(t);copier.textContent="Résultats copiés"}catch{copier.textContent="Copie refusée par le navigateur"}setTimeout(()=>copier.textContent="Copier mes résultats",2500)}},"Copier mes résultats");
  z.replaceChildren(el("ul",{class:"liste"},...histo.map(h=>el("li",{},lien(h,h.note??"?",[h.marque,new Date(h.date).toLocaleDateString("fr-FR",{day:"numeric",month:"long"})].filter(Boolean).join(", ")),el("button",{class:"discret","aria-label":"Retirer "+h.nom,onclick:()=>{histo=histo.filter(x=>x.code!==h.code);ecrireMem("historique",histo);afficherHisto()}},"Retirer")))),el("div",{class:"actions"},copier,vider));
}

/* ---- Caméra ---- */
let flux=null,session=0,moteur=null;
function preparerLecteur(){
  // Safari ne sait pas lire les codes-barres seul : on charge un lecteur embarqué, au premier scan.
  return moteur??=new Promise((ok,non)=>{const s=el("script",{src:"lecteur.js"});s.onload=()=>{try{BarcodeDetectionAPI.prepareZXingModule({overrides:{locateFile:f=>f.endsWith(".wasm")?new URL("zxing_reader.wasm",location.href).href:f}});ok(new BarcodeDetectionAPI.BarcodeDetector({formats:["ean_13","ean_8","upc_a"]}))}catch(e){non(e)}};s.onerror=()=>non(Error("lecteur"));document.head.append(s)}).catch(e=>{moteur=null;throw e});
}
function arreter(){session++;flux?.getTracks().forEach(t=>t.stop());flux=null;const v=$("#video");v.srcObject=null;v.hidden=true;$("#viseur").classList.remove("actif");$("#camera").textContent="Ouvrir la caméra";$("#aide").textContent="Place le code-barres dans le cadre. La note s'affiche toute seule."}
async function demarrer(){
  message("");arreter();const s=session,v=$("#video");
  if(!navigator.mediaDevices?.getUserMedia)return message("Ce navigateur ne donne pas accès à la caméra. Ouvre le lien dans Safari ou Chrome, ou tape les chiffres.");
  $("#camera").textContent="Ouverture…";
  try{
    const f=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}}});
    if(s!==session)return f.getTracks().forEach(t=>t.stop());
    flux=f;v.srcObject=f;v.hidden=false;$("#viseur").classList.add("actif");$("#camera").textContent="Fermer la caméra";await v.play();
    const d=await preparerLecteur();let avant="",debut=performance.now(),rates=0;
    while(s===session){
      if(v.readyState>=2){let c="";
        try{c=(await d.detect(v)).map(x=>x.rawValue).find(codeValide)||"";rates=0}catch(e){if(++rates>5)throw e}
        if(s!==session)return;
        // Deux lectures identiques de suite, pour écarter les erreurs de lecture.
        if(c&&c===avant){navigator.vibrate?.(60);arreter();depart=performance.now();location.hash="produit-"+c;return}
        if(c)avant=c;
        if(performance.now()-debut>12000)$("#aide").textContent="Rien de lu ? Éloigne un peu le téléphone, évite les reflets, ou tape les chiffres.";
      }
      await new Promise(r=>setTimeout(r,120));
    }
  }catch(e){if(s!==session)return;arreter();message(e.name==="NotAllowedError"?"La caméra est bloquée. Autorise-la dans les réglages du navigateur pour ce site, ou tape les chiffres.":e.name==="NotFoundError"?"Aucune caméra trouvée sur cet appareil. Tape les chiffres du code-barres.":"Le scanner n'a pas pu démarrer. Recharge la page, ou tape les chiffres.")}
}
$("#camera").onclick=()=>flux?arreter():demarrer();
document.addEventListener("visibilitychange",()=>{if(document.hidden&&flux)arreter()});
$("#saisie").onsubmit=e=>{e.preventDefault();const c=$("#code").value.replace(/\D/g,"");if(!codeValide(c))return message("Ce code-barres n'est pas valide. Recopie les 8 ou 13 chiffres imprimés sous les barres.");$("#code").value="";$("#code").blur();depart=performance.now();const h="#produit-"+c;location.hash===h?ouvrir(c):location.hash=h};

/* ---- Réglages ---- */
const garder=()=>{detail="mien";ecrireMem("reglages",{reg,strict})};
for(const k in reg){const s=el("select",{id:"r-"+k},...(k==="nutrition"?[1,2]:[0,1,2]).map(i=>el("option",{value:i},["Ignorer","Normal","Important"][i])));s.value=reg[k];s.onchange=()=>{reg[k]=+s.value;garder()};$("#reglages").append(el("fieldset",{},el("legend",{},el("label",{for:"r-"+k},NOMS[k])),s))}
$("#strict").checked=strict;$("#strict").onchange=e=>{strict=e.target.checked;garder()};

/* ---- Navigation ---- */
let annonce="";
function aller(){
  const h=location.hash.slice(1),code=h.startsWith("produit-")?h.slice(8):"",vue=code&&codeValide(code)?"produit":["scanner","rechercher","historique","reglages"].includes(h)?h:"scanner";
  if(vue!=="scanner")arreter();tour++;message(annonce,true);annonce="";scrollTo(0,0);
  document.querySelectorAll(".vue").forEach(v=>v.hidden=v.id!=="v-"+vue);
  document.querySelectorAll("nav a").forEach(a=>a.hash==="#"+vue?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  if(vue==="produit")ouvrir(code);if(vue==="historique")afficherHisto();
}
addEventListener("hashchange",aller);aller();
