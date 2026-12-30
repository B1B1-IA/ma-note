/* Barème : toutes les règles de notation, sans affichage. Modifier les points ici. */
const POIDS={nutrition:50,additifs:25,transformation:20,bio:5};
const NOMS={nutrition:"Nutrition",additifs:"Additifs et édulcorants",transformation:"Ultra-transformation",bio:"Bio"};
// Points donnés aux seuils officiels des lettres du Nutri-Score 2023, interpolés entre deux seuils.
const ECHELLES={aliment:[[-17,50],[0,43],[2,37],[10,25],[18,12],[40,0]],boisson:[[-10,43],[2,37],[6,25],[9,12],[20,0]],gras:[[-17,50],[-6,43],[2,37],[10,25],[18,12],[40,0]]};
const COMPOSANTS={energy:"Énergie",energy_from_saturated_fat:"Énergie des graisses saturées",sugars:"Sucres",saturated_fat:"Acides gras saturés",saturated_fat_ratio:"Part de graisses saturées",salt:"Sel",non_nutritive_sweeteners:"Édulcorants (boisson)"};
const suite=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
// Classement des additifs. Élevé : risque reconnu par une agence officielle, ou retrait en Europe. Modéré : dose sûre parfois dépassée,
// ou mise en garde officielle. Limité : signaux à confirmer. Les points sont un choix de l'auteur.
const NIVEAUX={
 eleve:{nom:"Risque élevé",perte:25,palier:1,regle:"25 points en moins et note limitée à 49"},
 modere:{nom:"Risque modéré",perte:10,palier:2,regle:"10 points en moins par famille"},
 limite:{nom:"Risque limité",perte:3,palier:3,regle:"3 points en moins par famille"},
 sur:{nom:"Sans risque connu",perte:0,palier:4,regle:"aucun point en moins"},
 inconnu:{nom:"Non classé",perte:0,palier:0,regle:"aucun point en moins, faute d'avis trouvé"}};
const PLAFOND_ELEVE=49;
const GROUPES=[
 {niveau:"eleve",nom:"Nitrites et nitrates",codes:suite(249,252),raison:"L'Anses confirme une association avec le cancer colorectal (2022)."},
 {niveau:"eleve",nom:"Dioxyde de titane",codes:[171],raison:"L'EFSA ne le considère plus comme sûr (2021). Interdit dans les aliments en Europe."},
 {niveau:"eleve",nom:"Additifs retirés en Europe",codes:[128,154,216,217,240,924],raison:"Ils ne sont plus autorisés dans les aliments en Europe."},
 {niveau:"modere",nom:"Phosphates",codes:[...suite(338,341),343,...suite(450,452)],raison:"L'EFSA estime que l'apport total peut dépasser le niveau sûr (2019)."},
 {niveau:"modere",nom:"Glutamates",codes:suite(620,625),raison:"L'EFSA estime que l'apport peut dépasser le niveau sûr (2017)."},
 {niveau:"modere",nom:"Sulfites",codes:suite(220,228),raison:"L'EFSA signale un risque possible chez les gros consommateurs (2022)."},
 {niveau:"modere",nom:"Édulcorants intenses",codes:[950,951,952,954,955,957,959,960,961,962,969],edulcorant:true,raison:"L'OMS les déconseille pour contrôler son poids (2023)."},
 {niveau:"modere",nom:"Colorants avec avertissement",codes:[102,104,110,122,124,129],raison:"Mention obligatoire en Europe : effets possibles sur l'activité et l'attention des enfants."},
 {niveau:"modere",nom:"Carraghénanes",codes:[407],raison:"Dose sûre parfois dépassée selon l'EFSA, et association avec le cancer dans la cohorte NutriNet-Santé (2024)."},
 {niveau:"modere",nom:"Benzoates",codes:suite(210,213),raison:"L'EFSA estime que des enfants peuvent dépasser la dose sûre (2016)."},
 {niveau:"modere",nom:"BHA",codes:[320],raison:"Classé cancérogène possible par le CIRC."},
 {niveau:"modere",nom:"Émulsifiants et colorant à dose dépassée",codes:[155,459,473,481,482,...suite(491,495)],raison:"L'EFSA estime que certains consommateurs dépassent la dose sûre."},
 {niveau:"limite",nom:"Mono- et diglycérides d'acides gras",codes:[471,472],raison:"Associés au cancer dans la cohorte NutriNet-Santé (2024). À confirmer."},
 {niveau:"limite",nom:"Celluloses",codes:suite(460,469),raison:"Associées aux maladies cardiovasculaires dans la cohorte NutriNet-Santé (2023). À confirmer."},
 {niveau:"limite",nom:"Gommes guar, arabique et xanthane",codes:[412,414,415],raison:"Associées au diabète de type 2 dans la cohorte NutriNet-Santé (2024). À confirmer."},
 {niveau:"limite",nom:"Sorbates",codes:[200,202,203],raison:"Associés au cancer et au diabète de type 2 dans la cohorte NutriNet-Santé (2026). À confirmer."},
 {niveau:"limite",nom:"Acétates, propionates et érythorbates",codes:[...suite(261,263),...suite(280,283),315,316],raison:"Plusieurs sont associés au cancer ou au diabète de type 2 dans la cohorte NutriNet-Santé (2026). À confirmer."},
 {niveau:"limite",nom:"Colorants caramel",codes:[150],raison:"Caramel ordinaire associé au diabète de type 2 et au cancer dans la cohorte NutriNet-Santé (2026). À confirmer."},
 {niveau:"limite",nom:"Polyols",codes:[420,421,953,...suite(964,968)],raison:"Effet laxatif en cas d'excès : mention obligatoire en Europe au-delà de 10 % du produit."},
 {niveau:"limite",nom:"Polysorbates",codes:suite(432,436),raison:"L'EFSA signale un dépassement possible de la dose sûre chez certains jeunes enfants (2015)."},
 {niveau:"limite",nom:"Colorants de synthèse à surveiller",codes:[123,127,131,133,142],raison:"Marge de sécurité plus faible chez les gros consommateurs, ou restrictions d'usage."},
 {niveau:"limite",nom:"Composés d'aluminium",codes:[173,...suite(520,523),541,...suite(554,559)],raison:"L'EFSA estime qu'une partie des Européens dépasse la dose sûre d'aluminium (2008)."},
 {niveau:"limite",nom:"Antioxydants de synthèse et parabènes",codes:[214,215,218,219,310,311,312,319,321],raison:"Marge de sécurité faible chez les gros consommateurs, ou données insuffisantes."},
 {niveau:"sur",nom:"Additifs sans souci identifié",codes:[100,101,120,132,140,141,151,...suite(160,163),170,172,174,175,234,235,260,270,290,296,297,...suite(300,309),322,...suite(325,337),350,351,352,353,354,355,363,380,392,...suite(400,406),410,413,416,417,418,422,425,440,442,444,470,474,475,476,...suite(500,504),...suite(507,511),...suite(514,517),...suite(524,530),535,536,538,551,552,553,570,...suite(574,579),585,...suite(626,635),640,...suite(900,905),914,...suite(938,942),948,...suite(1100,1105),...suite(1200,1205),...suite(1400,1452),1505,1518,1519,1520],raison:"Autorisés en Europe, sans risque reconnu aux doses autorisées."}];
const EDULCORANTS=GROUPES.find(g=>g.edulcorant).codes;
function interpole(e,x){if(x<=e[0][0])return e[0][1];for(let i=1;i<e.length;i++)if(x<=e[i][0]){const[a,b]=e[i-1],[c,d]=e[i];return b+(d-b)*(x-a)/(c-a)}return e.at(-1)[1]}
function repartir(total,parts){const s=parts.reduce((a,b)=>a+b,0);if(!s)return parts.map(()=>0);const r=parts.map(p=>total*p/s),e=r.map(Math.floor);let reste=total-e.reduce((a,b)=>a+b,0);r.map((v,i)=>[v-e[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,reste).forEach(([,i])=>e[i]++);return e}
const codeAdditif=t=>{const m=/^en:e(\d{3,4})/.exec(t);return m?+m[1]:null};

/* ---- Nutri-Score 2023 : calcul officiel, repris de la version publique d'Open Food Facts ---- */
const SEUILS={energy:[335,670,1005,1340,1675,2010,2345,2680,3015,3350],energy_b:[30,90,150,210,240,270,300,330,360,390],sugars:[3.4,6.8,10,14,17,20,24,27,31,34,37,41,44,48,51],sugars_b:[.5,2,3.5,5,6,7,8,9,10,11],saturated_fat:[1,2,3,4,5,6,7,8,9,10],salt:Array.from({length:20},(_,i)=>(i+1)/5),
 energy_from_saturated_fat:[120,240,360,480,600,720,840,960,1080,1200],saturated_fat_ratio:[10,16,22,28,34,40,46,52,58,64],fruits:[40,60,80,80,80],fruits_b:[40,40,60,60,80,80],fiber:[3,4.1,5.2,6.3,7.4],proteins:[2.4,4.8,7.2,9.6,12,14,17],proteins_b:[1.2,1.5,1.8,2.1,2.4,2.7,3]};
const UNITES={energy:"kJ",energy_from_saturated_fat:"kJ",saturated_fat_ratio:"%"};
function calculerNutriscore(v,d){
  const b=d.is_beverage==1,gras=d.is_fat_oil_nuts_seeds==1;
  const pts=(k,x)=>(b&&SEUILS[k+"_b"]||SEUILS[k]).filter(s=>k==="saturated_fat_ratio"?x>=s:x>s).length;
  const x={...v,energy_from_saturated_fat:v.saturated_fat*37,saturated_fat_ratio:v.fat?v.saturated_fat/v.fat*100:0};
  const negative=(gras?["energy_from_saturated_fat","sugars","saturated_fat_ratio","salt"]:["energy","sugars","saturated_fat","salt"]).map(k=>({id:k,value:x[k],unit:UNITES[k]||"g",points:pts(k,x[k])}));
  if(b)negative.push({id:"non_nutritive_sweeteners",points:v.edulcorants?4:0});
  const n=negative.reduce((t,c)=>t+c.points,0);
  let prot=pts("proteins",v.proteins);if(d.is_red_meat_product==1)prot=Math.min(prot,2);
  if(!(b||d.is_cheese==1||n<(gras?7:11)))prot=0;
  const score=n-prot-pts("fiber",v.fiber||0)-pts("fruits",v.fruits||0);
  const lim=b?[-99,2,6,9]:gras?[-6,2,10,18]:[0,2,10,18];
  return{score,grade:d.is_water==1?"a":"abcde"[lim.filter(s=>score>s).length],data:{...d,components:{negative}}};
}
const VALEURS={energy:["l'énergie","energy-kj",0],sugars:["les sucres","sugars",4],saturated_fat:["les graisses saturées","saturated-fat",2],salt:["le sel","salt",7],proteins:["les protéines","proteins",6],fat:["les matières grasses","fat",1]};
function valeursDe(p){
  const n=p.nutriments||{},d=p.nutriscore?.["2023"]?.data||{},v={},num=x=>typeof x==="number"&&isFinite(x)?x:null;
  for(const k in VALEURS)v[k]=num(n[VALEURS[k][1]+"_100g"])??num(d[k]);
  v.energy??=num(n["energy-kcal_100g"])!==null?n["energy-kcal_100g"]*4.184:null;
  if(v.salt===null&&num(n.sodium_100g)!==null)v.salt=n.sodium_100g*2.5;
  if(v.saturated_fat===null&&v.fat===0)v.saturated_fat=0;
  if(v.sugars===null&&n.carbohydrates_100g===0)v.sugars=0;
  v.fiber=num(n.fiber_100g)??num(d.fiber);
  v.fruits=num(d.fruits_vegetables_legumes)??num(n["fruits-vegetables-legumes-estimate-from-ingredients_100g"]);
  v.edulcorants=d.non_nutritive_sweeteners>0||(p.additives_tags||[]).some(t=>EDULCORANTS.includes(codeAdditif(t)));
  return v;
}
// Noms des valeurs absentes, parmi les 7 du tableau nutritionnel obligatoire.
const enumerer=l=>l.length>1?l.slice(0,-1).join(", ")+" et "+l.at(-1):l[0];
function absents(p){const v=valeursDe(p);return[...Object.keys(VALEURS).filter(k=>v[k]===null).map(k=>VALEURS[k][0]),...(typeof p.nutriments?.carbohydrates_100g==="number"?[]:["les glucides"])]}
// Cherche ailleurs une valeur absente, de la source la plus sûre à la moins sûre.
function chercherValeur(p,k,v){
  const c=p.nutriments?.carbohydrates_100g,e=p.nutriments_estimated?.[VALEURS[k][1]+"_100g"],m=p.ref?.valeurs[VALEURS[k][2]];
  if(k==="energy"&&typeof c==="number"&&v.fat!==null&&v.proteins!==null)return[37*v.fat+17*(c+v.proteins)+8*(v.fiber||0),"calculée à partir des autres nutriments"];
  if(typeof m==="number")return[m,`moyenne officielle Ciqual de « ${p.ref.nom} »`];
  if(typeof e==="number")return[e,"estimation d'Open Food Facts d'après les ingrédients"];
  return null;
}
const SANS_SCORE={"en:alcoholic-beverages":"les boissons alcoolisées","en:baby-foods":"l'alimentation pour bébé","en:baby-milks":"les laits pour bébé","en:chewing-gum":"les chewing-gums","en:food-additives":"les additifs vendus seuls","en:dietary-supplements":"les compléments alimentaires","en:meal-replacements":"les substituts de repas","en:salts":"le sel","en:spices":"les épices","en:sugar-substitutes":"les substituts de sucre","en:vinegars":"les vinaigres","en:non-food-products":"les produits non alimentaires"};
// Rend le Nutri-Score fourni, ou le calcule, ou explique pourquoi c'est impossible.
function nutriscoreDe(p){
  const ns=p.nutriscore?.["2023"],tags=p.categories_tags||[];
  if(typeof ns?.score==="number"&&ns.nutriscore_computed!==0)return{...ns,data:ns.data||{},estime:[]};
  const exempt=ns?.not_applicable_category;
  if(exempt)return{raison:`Le Nutri-Score officiel ne s'applique pas à cette famille de produits${SANS_SCORE[exempt]?` (${SANS_SCORE[exempt]})`:""}.`};
  if(ns?.preparation==="prepared")return{raison:"Ce produit se prépare avant d'être mangé (soupe en sachet, poudre, sirop…) et la base n'indique pas les valeurs une fois préparé."};
  let d={...ns?.data};const estime=[];
  if(!tags.length){
    const n=p.nutriments||{},sec=(n.fat_100g||0)+(n.carbohydrates_100g||0)+(n.proteins_100g||0),q=p.quantity||"";
    if(n.alcohol_100g>1.2)return{raison:`Le Nutri-Score officiel ne s'applique pas à cette famille de produits (${SANS_SCORE["en:alcoholic-beverages"]}).`};
    // Une boisson contient rarement plus de 30 g de matière nutritive pour 100 g.
    const boisson=sec<=30&&/\d\s*(cl|ml|l|litres?)\b/i.test(q),sur=sec>30||/\d\s*k?g\b/i.test(q);
    d=boisson?{is_beverage:1}:{};
    estime.push("type de produit absent de la fiche : "+(boisson?"noté comme une boisson, d'après sa quantité":sur?"noté comme un aliment, d'après sa composition ou son poids":"noté comme un aliment. Si c'est une boisson, la vraie note est plus basse"));
  }
  const v=valeursDe(p),manque=absents(p);
  if(manque.length>2)return{raison:`Il manque ${manque.length} des 7 valeurs du tableau nutritionnel : ${enumerer(manque)}. Au-delà de 2, la note ne serait pas fiable. Tu peux les ajouter sur Open Food Facts à partir de l'emballage.`};
  // Les matières grasses ne servent au calcul que pour les huiles et les fruits à coque.
  for(const k in VALEURS)if(v[k]===null&&(k!=="fat"||d.is_fat_oil_nuts_seeds==1)){
    const nom=VALEURS[k][0],t=chercherValeur(p,k,v);
    if(t){v[k]=t[0];estime.push(`${nom} : ${t[0].toLocaleString("fr-FR",{maximumFractionDigits:k==="energy"?0:1})} ${UNITES[k]||"g"} pour 100 g, ${t[1]}`)}
    else estime.push(`${nom} : introuvable, donc non compté. La vraie note peut être plus ${k==="proteins"?"haute":"basse"}`);
  }
  return{...calculerNutriscore(v,d),estime,calcule:true};
}
function comparer(p){
  if(!p.ref)return[];const v=valeursDe(p);
  return[["Sucres","sugars",15],["Graisses saturées","saturated_fat",6],["Sel","salt",1]].map(([nom,k,seuil])=>{const m=p.ref.valeurs[VALEURS[k][2]];return{nom,produit:v[k],moyenne:m,ecart:v[k]!==null&&m!==null&&Math.abs(v[k]-m)>Math.max(seuil,.8*m)}}).filter(l=>l.produit!==null&&l.moyenne!==null);
}

function criteres(p){
  const c={},ns=nutriscoreDe(p),d=ns.data;
  // Sans Nutri-Score calculé, pas de note : mieux vaut se taire que deviner.
  if(ns.raison)return null;
  const boisson=d.is_beverage==1,type=boisson?"boisson":d.is_fat_oil_nuts_seeds==1?"gras":"aliment";
  const pts=d.is_water==1?50:Math.round(interpole(ECHELLES[type],ns.score)),perdu=50-pts;
  const neg=(d.components?.negative||[]).filter(x=>x.points>0),part=repartir(perdu,neg.map(x=>x.points));
  let lignes=neg.map((x,i)=>({nom:COMPOSANTS[x.id]||x.id,perte:part[i],raison:x.value!=null&&x.unit?`${(+x.value).toLocaleString("fr-FR",{maximumFractionDigits:1})} ${x.unit} pour 100 ${boisson?"ml":"g"}`:""})).filter(l=>l.perte);
  if(perdu&&!lignes.length)lignes=[{nom:"Profil nutritionnel",perte:perdu,raison:"Détail absent de la base"}];
  c.nutrition={points:pts,lignes,note:`Nutri-Score ${(ns.grade||"?").toUpperCase()}`};
  if(p.ingredients_text||p.additives_tags?.length){
    const codes=[...new Set((p.additives_tags||[]).map(codeAdditif).filter(Boolean))],vus=new Set(),l=[];
    for(const g of GROUPES){const t=codes.filter(x=>g.codes.includes(x));if(!t.length)continue;t.forEach(x=>vus.add(x));
      const deja=g.edulcorant&&boisson;l.push({nom:`${g.nom} (${t.map(x=>"E"+x).join(", ")})`,niveau:g.niveau,perte:deja?0:NIVEAUX[g.niveau].perte,raison:deja?"Déjà compté dans la nutrition pour une boisson.":g.raison})}
    const autres=codes.filter(x=>!vus.has(x));
    if(autres.length)l.push({nom:`Autres additifs (${autres.map(x=>"E"+x).join(", ")})`,niveau:"inconnu",perte:0,raison:"Pas d'avis trouvé : non classé pour l'instant."});
    let libre=25;for(const x of l){if(x.perte&&!libre)x.raison+=" Les 25 points de ce critère sont déjà perdus.";x.perte=Math.min(x.perte,libre);libre-=x.perte}
    c.additifs={points:libre,lignes:l,note:codes.length?"":"Aucun additif déclaré"};
  }
  const nova=+p.nova_group;
  if(nova>=1&&nova<=4){const pt=[20,16,10,0][nova-1];
    if(nova===4&&lecithineSeule(p))c.transformation={points:10,lignes:[{nom:"Ultra-transformé par la lécithine seule",perte:10,raison:"Groupe Nova 4 sur 4, mais cet émulsifiant (E322) est le seul indice. L'EFSA ne lui trouve pas de risque : perte réduite de moitié."}],note:""};
    else c.transformation={points:pt,lignes:pt<20?[{nom:["","Ingrédient culinaire","Aliment transformé","Aliment ultra-transformé"][nova-1],perte:20-pt,raison:`Groupe Nova ${nova} sur 4`}]:[],note:pt===20?"Peu ou pas transformé":""}}
  const bio=(p.labels_tags||[]).includes("en:organic");
  c.bio={points:bio?5:0,lignes:bio?[]:[{nom:"Pas de label bio connu",perte:5,raison:""}],note:bio?"Label bio":""};
  return c;
}
// Vrai si la lécithine est le seul indice d'ultra-transformation. Open Food Facts oublie parfois les arômes
// (la vanilline du Nutella, par exemple) : on relit donc la liste d'ingrédients. Au moindre doute, la perte reste entière.
const INDICES=/arom|flavou?r|sabor|smaak|aroom|vanil+in|sirop|syrup|sirup|jarabe|sciroppo|maltodextr|dextros|fructos|glucos|lactos|inverti|invert |isola|protein|casein|serum|petit-lait|whey|suero|molke|gluten|hydro[gl]|modifi|fibr|edulcor|sweetener|separe[es]* mecaniquement/;
function lecithineSeule(p){
  const a=(p.additives_tags||[]).map(codeAdditif).filter(Boolean),t=typeof p.ingredients_text==="string"?p.ingredients_text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/(traces?\b|(?:peut|peuvent) contenir|may contain)[^.]*/g,""):"";
  return a.length>0&&a.every(x=>x===322)&&/lecit|lezit/.test(t)&&!INDICES.test(t);
}
function noter(p,reg={},strict=false){
  const c=criteres(p);if(!c)return null;
  const mult=k=>k==="nutrition"?Math.max(1,reg[k]??1):reg[k]??1;
  const cles=Object.keys(POIDS).filter(k=>c[k]&&mult(k)>0);
  const s=cles.reduce((t,k)=>t+POIDS[k]*mult(k),0);
  const blocs=cles.map(k=>{const f=100*mult(k)/s;return{cle:k,max:POIDS[k]*f,points:c[k].points*f,note:c[k].note,lignes:c[k].lignes.map(l=>({...l,perte:l.perte*f}))}});
  // Un additif à risque élevé limite toute la note, sauf si le critère additifs est ignoré.
  const eleve=c.additifs?.lignes.some(l=>l.niveau==="eleve")&&mult("additifs")>0,max=eleve?PLAFOND_ELEVE:strict&&+p.nova_group===4?59:100;
  let brut=blocs.reduce((t,b)=>t+b.points,0),plafond=0;
  if(brut>max){plafond=brut-max;brut=max}
  // Fourchette : critères inconnus à zéro point, puis au maximum.
  const partielle=Object.keys(POIDS).filter(k=>!c[k]&&mult(k)>0),x=partielle.reduce((t,k)=>t+POIDS[k]*mult(k),0),bas=100*cles.reduce((t,k)=>t+c[k].points*mult(k),0)/(s+x);
  const plage=[bas,bas+100*x/(s+x)].map(n=>Math.round(Math.min(n,max)));
  return{note:Math.round(brut),estime:nutriscoreDe(p).estime,blocs,plafond,max,eleve,partielle,plage};
}
function controler(p,maintenant=Date.now()){
  const n=p.nutriments||{},v=k=>typeof n[k+"_100g"]==="number"?n[k+"_100g"]:null,r=[];
  const manque=absents(p);
  r.push({ok:!manque.length,texte:manque.length?`Tableau nutritionnel incomplet, ${manque.length} valeur${manque.length>1?"s":""} sur 7 absente${manque.length>1?"s":""} : ${enumerer(manque)}`:"Tableau nutritionnel complet"});
  if(["energy-kj","fat","carbohydrates","proteins"].every(k=>v(k)!==null)){
    const pol=v("polyols")||0,calc=37*v("fat")+17*(v("carbohydrates")-pol)+10*pol+17*v("proteins")+8*(v("fiber")||0)+29*.789*(v("alcohol")||0),dec=v("energy-kj");
    const ok=Math.abs(calc-dec)<=Math.max(80,.15*Math.max(calc,dec));
    r.push({ok,grave:!ok,texte:ok?"Énergie déclarée cohérente avec les nutriments":`Énergie incohérente : ${Math.round(dec)} kJ déclarés, ${Math.round(calc)} kJ recalculés`});
  }
  const imp=[["sugars","carbohydrates"],["saturated-fat","fat"]].some(([a,b])=>v(a)!==null&&v(b)!==null&&v(a)>v(b)+.1)||(v("fat")||0)+(v("carbohydrates")||0)+(v("proteins")||0)+(v("salt")||0)>105;
  r.push({ok:!imp,grave:imp,texte:imp?"Valeurs impossibles dans le tableau nutritionnel":"Aucune valeur impossible"});
  r.push({ok:!!p.ingredients_text,texte:p.ingredients_text?"Liste d'ingrédients présente":"Liste d'ingrédients absente"});
  const ns=p.nutriscore?.["2023"];
  if(typeof ns?.score==="number"&&ns.data?.components?.negative?.length&&ns.preparation!=="prepared"){const x=valeursDe(p);
    if(Object.keys(VALEURS).every(k=>x[k]!==null)){const s=calculerNutriscore(x,ns.data);r.push({ok:s.grade===ns.grade,texte:s.grade===ns.grade?"Nutri-Score recalculé par l'application : même lettre":`Nutri-Score recalculé par l'application : ${s.grade.toUpperCase()} au lieu de ${String(ns.grade).toUpperCase()}`})}}
  const ec=comparer(p).filter(l=>l.ecart).map(l=>l.nom.toLowerCase());
  if(p.ref)r.push({ok:!ec.length,texte:ec.length?`Loin de la moyenne officielle Ciqual pour : ${ec.join(", ")}. À vérifier sur l'emballage`:"Valeurs proches de la moyenne officielle Ciqual"});
  if(p.last_modified_t){const vieux=maintenant/1000-p.last_modified_t>2*365*86400;r.push({ok:!vieux,texte:(vieux?"Fiche ancienne, modifiée le ":"Fiche modifiée le ")+new Date(p.last_modified_t*1000).toLocaleDateString("fr-FR")})}
  const ko=r.filter(x=>!x.ok).length;
  return{niveau:r.some(x=>x.grave)||ko>2?"faible":ko?"moyenne":"bonne",points:r};
}
function codeValide(c){if(!/^(\d{8}|\d{12}|\d{13})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();return(10-d.reverse().reduce((s,x,i)=>s+x*(i%2?1:3),0)%10)%10===k}
function choisir(p,liste,reg,strict){
  const moi=noter(p,reg,strict).note,vus=new Set([p.code]),noms=new Set();
  return liste.map(q=>({q,r:noter(q,reg,strict)})).filter(({q,r})=>r&&!r.estime.length&&r.note>moi&&!r.partielle.length&&controler(q).niveau!=="faible"&&q.product_name&&!vus.has(q.code)&&vus.add(q.code))
   .sort((a,b)=>b.r.note-a.r.note).filter(({q})=>{const k=(q.product_name+"|"+(q.brands||"")).toLowerCase();return!noms.has(k)&&noms.add(k)}).slice(0,5);
}
