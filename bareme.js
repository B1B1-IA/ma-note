/* Barème : toutes les règles de notation, sans affichage. Modifier les points ici. */
const POIDS={nutrition:50,additifs:25,transformation:20,bio:5};
const NOMS={nutrition:"Nutrition",additifs:"Additifs et édulcorants",transformation:"Ultra-transformation",bio:"Bio"};
// Points donnés aux seuils officiels des lettres du Nutri-Score 2023, interpolés entre deux seuils.
const ECHELLES={aliment:[[-17,50],[0,43],[2,37],[10,25],[18,12],[40,0]],boisson:[[-10,43],[2,37],[6,25],[9,12],[20,0]],gras:[[-17,50],[-6,43],[2,37],[10,25],[18,12],[40,0]]};
const COMPOSANTS={energy:"Calories",energy_from_saturated_fat:"Calories des graisses saturées",sugars:"Sucres",saturated_fat:"Acides gras saturés",saturated_fat_ratio:"Part de graisses saturées",salt:"Sel",non_nutritive_sweeteners:"Édulcorants (boisson)"};
const suite=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
// Classement des additifs : la base additifs.js donne les signaux, cette règle en déduit le niveau. Les points sont un choix de l'auteur.
const NIVEAUX={
 eleve:{nom:"Risque élevé",perte:25,palier:1,regle:"25 points en moins et note limitée à 49",critere:"Une agence officielle confirme le lien avec une maladie, ou l'additif a été retiré en Europe."},
 important:{nom:"Risque important",perte:18,palier:2,regle:"18 points en moins par famille",critere:"Alerte sérieuse, mais preuves encore limitées : cancérogène possible selon le CIRC, avertissement obligatoire, ou mise en garde officielle confirmée par une étude."},
 modere:{nom:"Risque modéré",perte:10,palier:5,regle:"10 points en moins par famille",critere:"Une seule mise en garde officielle : dose sûre souvent dépassée selon l'EFSA, ou additif déconseillé par l'OMS."},
 limite:{nom:"Risque limité",perte:3,palier:3,regle:"3 points en moins par famille",critere:"Un signal isolé, à confirmer, ou une gêne connue."},
 sur:{nom:"Sans risque connu",perte:0,palier:4,regle:"aucun point en moins",critere:"Autorisé en Europe, sans alerte dans les sources consultées, ou naturellement présent dans les aliments."},
 inconnu:{nom:"Non classé",perte:0,palier:0,regle:"aucun point en moins",critere:"Absent de la liste européenne utilisée."}};
const ORDRE=Object.keys(NIVEAUX),PLAFOND_ELEVE=49;
function niveauDe(a){
  if(!a)return"inconnu";
  if(a.r||a.a)return"eleve";
  if(a.x)return"sur";
  if(a.c||a.w||a.n&&(a.d==="h"||a.o))return"important";
  if(a.d==="h"||a.o||a.n&&(a.d||a.k))return"modere";
  return a.d||a.n||a.k||a.i?"limite":"sur";
}
// Les raisons, de la plus forte à la plus faible.
const signauxDe=a=>[a.r,a.a,a.c,a.w,a.d&&`Dose sûre ${a.d==="h"?"souvent":"parfois"} dépassée chez certains consommateurs, selon l'EFSA`,a.o,a.k,
  a.n&&`Associé à : ${a.n}, cohorte NutriNet-Santé, à confirmer`+(a.x?". Naturellement présent dans les aliments : laissé sans risque connu":""),a.i].filter(Boolean);
// Les additifs d'une même famille ne sont comptés qu'une fois, au niveau du plus préoccupant.
const FAMILLES=[["Nitrites et nitrates",suite(249,252)],["Phosphates",[...suite(338,341),343,...suite(450,452)]],["Glutamates",suite(620,625)],["Sulfites",suite(220,228)],
 ["Édulcorants intenses",[950,951,952,954,955,957,959,960,961,962,969]],["Colorants avec avertissement",[102,104,110,122,124,129]],["Benzoates",suite(210,213)],["Mono- et diglycérides",[471,472]],["Celluloses",suite(460,469)],
 ["Gommes",[412,414,415]],["Sorbates",[200,202]],["Acétates",suite(261,263)],["Propionates",suite(280,283)],["Érythorbates",[315,316]],["Colorants caramel",[150]],["Polyols",[420,421,953,...suite(964,968)]],["Polysorbates",suite(432,436)],
 ["Esters de sorbitane",suite(491,495)],["Stéaroyl-lactylates",[481,482]],["Composés d'aluminium",[173,...suite(520,523),541,...suite(554,559)]],["Parabènes",suite(214,219)]];
const EDULCORANTS=FAMILLES.find(f=>f[0]==="Édulcorants intenses")[1];
function interpole(e,x){if(x<=e[0][0])return e[0][1];for(let i=1;i<e.length;i++)if(x<=e[i][0]){const[a,b]=e[i-1],[c,d]=e[i];return b+(d-b)*(x-a)/(c-a)}return e.at(-1)[1]}
function repartir(total,parts){const s=parts.reduce((a,b)=>a+b,0);if(!s)return parts.map(()=>0);const r=parts.map(p=>total*p/s),e=r.map(Math.floor);let reste=total-e.reduce((a,b)=>a+b,0);r.map((v,i)=>[v-e[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,reste).forEach(([,i])=>e[i]++);return e}
// « en:e150d » donne la fiche E150d, sinon la fiche E150.
const ficheAdditif=t=>{const m=/^en:e(\d{3,4}[a-z]?)/.exec(t);if(!m)return null;const c=ADDITIFS[m[1]]?m[1]:m[1].replace(/[a-z]$/,"");return{code:c,num:parseInt(c),a:ADDITIFS[c]}};
const codeAdditif=t=>{const m=/^en:e(\d{3,4})/.exec(t);return m?+m[1]:null};

/* ---- Nutri-Score 2023 : calcul officiel, repris de la version publique d'Open Food Facts ---- */
const SEUILS={energy:[335,670,1005,1340,1675,2010,2345,2680,3015,3350],energy_b:[30,90,150,210,240,270,300,330,360,390],sugars:[3.4,6.8,10,14,17,20,24,27,31,34,37,41,44,48,51],sugars_b:[.5,2,3.5,5,6,7,8,9,10,11],saturated_fat:[1,2,3,4,5,6,7,8,9,10],salt:Array.from({length:20},(_,i)=>(i+1)/5),
 energy_from_saturated_fat:[120,240,360,480,600,720,840,960,1080,1200],saturated_fat_ratio:[10,16,22,28,34,40,46,52,58,64],fruits:[40,60,80,80,80],fruits_b:[40,40,60,60,80,80],fiber:[3,4.1,5.2,6.3,7.4],proteins:[2.4,4.8,7.2,9.6,12,14,17],proteins_b:[1.2,1.5,1.8,2.1,2.4,2.7,3]};
const UNITES={energy:"kJ",energy_from_saturated_fat:"kJ",saturated_fat_ratio:"%"};
// Le calcul officiel se fait en kilojoules ; l'affichage se fait en kilocalories, comme on les lit sur les emballages.
const enClair=(x,u)=>u==="kJ"?`${Math.round(x/4.184).toLocaleString("fr-FR")} kcal`:`${x.toLocaleString("fr-FR",{maximumFractionDigits:1})} ${u}`;
const kcalDe=p=>{const k=p.nutriments?.["energy-kcal_100g"];return typeof k==="number"&&isFinite(k)?k*4.184:null};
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
const VALEURS={energy:["les calories","energy-kj",0],sugars:["les sucres","sugars",4],saturated_fat:["les graisses saturées","saturated-fat",2],salt:["le sel","salt",7],proteins:["les protéines","proteins",6],fat:["les matières grasses","fat",1]};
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
// Certaines fiches rangent les valeurs pour 100 g sous « produit préparé » (Kinder Bueno, par exemple) : on les remet à leur place.
function completer(p){
  const n=p.nutriments||{};
  // Taille d'une portion en grammes, déduite des colonnes « par portion » et « pour 100 g ».
  for(const k of["energy-kj","carbohydrates","proteins"])for(const s of["","_prepared"]){const a=n[k+s+"_serving"],c=n[k+s+"_100g"];if(!p.portion&&a>0&&c>0)p.portion=Math.round(1000*a/c)/10}
  if(Object.keys(VALEURS).some(k=>typeof n[VALEURS[k][1]+"_100g"]==="number"))return p;
  p.nutriments={...n};for(const k in n)if(k.endsWith("_prepared_100g"))p.nutriments[k.replace("_prepared","")]=n[k];
  return p;
}
// Faux si la base n'a pas compris plus de la moitié des ingrédients (liste dans une autre langue) : la note est alors signalée comme estimée, et le produit n'est pas proposé en alternative.
const lisible=p=>!(p.ingredients_n>=3&&p.unknown_ingredients_n>p.ingredients_n/2);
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
// Plus de 30 g de matière sèche pour 100 g : ce n'est pas la boisson, c'est la poudre (chicorée, cacao, café soluble).
const secDe=p=>{const n=p.nutriments||{};return(n.fat_100g||0)+(n.carbohydrates_100g||0)+(n.proteins_100g||0)};
const enPoudre=p=>p.nutriscore?.["2023"]?.data?.is_beverage==1&&secDe(p)>30;
// Rend le Nutri-Score fourni, ou le calcule, ou explique pourquoi c'est impossible.
function nutriscoreDe(p){
  const ns=p.nutriscore?.["2023"],tags=p.categories_tags||[];
  if(enPoudre(p)&&!ns.not_applicable_category){
    const v=valeursDe(p),g=p.portion;
    if(!(g>=1&&g<=60)||Object.keys(VALEURS).some(k=>v[k]===null))return{raison:"La fiche donne les valeurs de la poudre, pas de la boisson préparée, et la dose par tasse est inconnue."};
    // 10 cl par portion : la dose que donne Leroux pour sa chicorée.
    for(const k in VALEURS)v[k]*=g/100;v.fiber=(v.fiber||0)*g/100;
    return{...calculerNutriscore(v,ns.data),valeurs:v,calcule:true,estime:[`valeurs : la fiche donne celles de la poudre. Note estimée pour la boisson prête, avec une portion de ${g.toLocaleString("fr-FR")} g dans 10 cl d'eau`]};
  }
  if(typeof ns?.score==="number"&&ns.nutriscore_computed!==0)return{...ns,data:ns.data||{},estime:[]};
  const exempt=ns?.not_applicable_category;
  if(exempt)return{raison:`Le Nutri-Score officiel ne s'applique pas à cette famille de produits${SANS_SCORE[exempt]?` (${SANS_SCORE[exempt]})`:""}.`};
  const prete=ns?.data?.is_beverage==1&&secDe(p)>0&&absents(p).length<=2;
  if(ns?.preparation==="prepared"&&!prete)return{raison:"Ce produit se prépare avant d'être mangé (soupe en sachet, poudre, sirop…) et la base n'indique pas les valeurs une fois préparé."};
  // Sans rayon, plus de 60 g de protéines pour 100 g : c'est une poudre de complément, que le Nutri-Score exclut.
  if(!tags.length&&p.nutriments?.proteins_100g>60)return{raison:"C'est une poudre de protéines. Le Nutri-Score officiel ne s'applique pas aux compléments alimentaires."};
  let d={...ns?.data};const estime=ns?.preparation==="prepared"?["valeurs : très diluées, donc considérées comme celles de la boisson prête"]:[];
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
    if(t){v[k]=t[0];estime.push(`${nom} : ${enClair(t[0],UNITES[k]||"g")} pour 100 g, ${t[1]}`)}
    else estime.push(`${nom} : introuvable, donc non compté. La vraie note peut être plus ${k==="proteins"?"haute":"basse"}`);
  }
  return{...calculerNutriscore(v,d),estime,calcule:true};
}
function comparer(p){
  if(!p.ref)return[];const v=valeursDe(p);
  return[["Sucres","sugars",15],["Graisses saturées","saturated_fat",6],["Sel","salt",1]].map(([nom,k,seuil])=>{const m=p.ref.valeurs[VALEURS[k][2]];return{nom,produit:v[k],moyenne:m,ecart:v[k]!==null&&m!==null&&Math.abs(v[k]-m)>Math.max(seuil,.8*m)}}).filter(l=>l.produit!==null&&l.moyenne!==null);
}

const estJus=p=>(p.categories_tags||[]).includes("en:fruit-juices");
// Pur jus bio, sans additif et non transformé : il garde les 5 points du bio au-dessus de la limite des boissons.
const purJusBio=p=>estJus(p)&&p.nova_group==1&&lisible(p)&&!!p.ingredients_text&&!p.additives_tags?.length&&(p.labels_tags||[]).includes("en:organic");
const estSnack=p=>(p.categories_tags||[]).includes("en:snacks");
// Raison pour laquelle un produit ne peut pas dépasser 59, ou rien. 22,5 g : seuil « élevé en sucres » de l'étiquetage britannique (Food Standards Agency). 5 g pour les boissons : choix validé par l'auteur, pour traiter tous les jus de la même façon.
function borneDe(p,ns=nutriscoreDe(p)){
  if(ns.raison)return"";
  const t=p.categories_tags||[],s=(ns.valeurs||valeursDe(p)).sugars,g=(ns.grade||"").toUpperCase(),boisson=ns.data.is_beverage==1;
  // Le sucre du lait est naturel : le lait nature n'est pas concerné. Les fruits secs et les aliments bruts non plus.
  const lait=t.includes("en:milks")&&s!==null&&s<=6;
  if(/^[CDE]$/.test(g)&&!lait&&(boisson||estSnack(p)))return`${boisson?"Boisson":"Snack"} de Nutri-Score ${g}`;
  if(boisson&&!lait&&s>5)return`Boisson sucrée (${s.toLocaleString("fr-FR",{maximumFractionDigits:1})} g pour 100 ml)`;
  if(!boisson&&s>22.5&&p.nova_group!=1&&!t.includes("en:dried-fruits"))return`Riche en sucres (${s.toLocaleString("fr-FR",{maximumFractionDigits:1})} g pour 100 g)`;
  return"";
}
// Plus de 10 g de graisses saturées pour 100 g : 65 au plus. Les huiles, les fruits à coque et leurs purées ont déjà leur propre calcul.
const PLAFOND_SATURES=65;
function saturesDe(p,ns){const s=(ns.valeurs||valeursDe(p)).saturated_fat;return s>10&&ns.data.is_fat_oil_nuts_seeds!=1?`Riche en graisses saturées (${enClair(s,"g")} pour 100 g)`:""}
function criteres(p){
  const c={},ns=nutriscoreDe(p),d=ns.data;
  // Sans Nutri-Score calculé, pas de note : mieux vaut se taire que deviner.
  if(ns.raison)return null;
  const boisson=d.is_beverage==1,type=boisson?"boisson":d.is_fat_oil_nuts_seeds==1?"gras":"aliment";
  const pts=d.is_water==1?50:Math.round(interpole(ECHELLES[type],ns.score)),perdu=50-pts;
  const neg=(d.components?.negative||[]).filter(x=>x.points>0),part=repartir(perdu,neg.map(x=>x.points));
  let lignes=neg.map((x,i)=>({nom:COMPOSANTS[x.id]||x.id,perte:part[i],raison:x.value!=null&&x.unit?`${enClair(x.id==="energy"&&!ns.valeurs?kcalDe(p)??+x.value:+x.value,x.unit)} pour 100 ${boisson?"ml":"g"}`:""})).filter(l=>l.perte);
  if(perdu&&!lignes.length)lignes=[{nom:"Profil nutritionnel",perte:perdu,raison:"Détail absent de la base"}];
  c.nutrition={points:pts,lignes,note:`Nutri-Score ${(ns.grade||"?").toUpperCase()}`};
  if(p.ingredients_text||p.additives_tags?.length){
    const vus=new Map(),fam=new Map(),surs=[],l=[];
    for(const f of(p.additives_tags||[]).map(ficheAdditif))if(f)vus.set(f.code,f);
    const codes=[...vus.values()],nom=f=>`E${f.code}${f.a?" "+f.a.e:""}`;
    for(const f of codes){f.niveau=niveauDe(f.a);if(f.niveau==="sur"){surs.push(f);continue}const k=FAMILLES.find(x=>x[1].includes(f.num))?.[0]||f.code;fam.set(k,[...(fam.get(k)||[]),f])}
    for(const g of fam.values()){
      g.sort((x,y)=>ORDRE.indexOf(x.niveau)-ORDRE.indexOf(y.niveau));
      const n=g[0].niveau,deja=boisson&&EDULCORANTS.includes(g[0].num)&&n!=="important";
      l.push({nom:g.map(nom).join(", "),niveau:n,perte:deja?0:NIVEAUX[n].perte,raison:deja?"Déjà compté dans la nutrition pour une boisson.":g[0].a?signauxDe(g[0].a).slice(0,3).join(". ")+".":"Absent de la liste européenne des additifs : non classé."});
    }
    l.sort((x,y)=>ORDRE.indexOf(x.niveau)-ORDRE.indexOf(y.niveau));
    if(surs.length)l.push({nom:surs.map(nom).join(", "),niveau:"sur",perte:0,raison:""});
    let libre=25;for(const x of l){if(x.perte&&!libre)x.raison+=" Les 25 points de ce critère sont déjà perdus.";x.perte=Math.min(x.perte,libre);libre-=x.perte}
    c.additifs={points:libre,lignes:l,note:codes.length?"":"Aucun additif déclaré"};
  }
  const nova=+p.nova_group;
  if(nova>=1&&nova<=4){// Conserves et produits simples (Nova 3) bien notés par le Nutri-Score : perte réduite de moitié.
    const simple=nova===3&&!estSnack(p)&&/^[ab]$/i.test(ns.grade||""),pt=simple?15:[20,16,10,0][nova-1];
    if(nova===4&&lecithineSeule(p))c.transformation={points:10,lignes:[{nom:"Ultra-transformé par la lécithine seule",perte:10,raison:"Groupe Nova 4 sur 4, mais cet émulsifiant (E322) est le seul indice. L'EFSA ne lui trouve pas de risque : perte réduite de moitié."}],note:""};
    else c.transformation={points:pt,lignes:pt<20?[{nom:["","Ingrédient culinaire","Aliment transformé","Aliment ultra-transformé"][nova-1],perte:20-pt,raison:`Groupe Nova ${nova} sur 4`+(simple?`, mais Nutri-Score ${ns.grade.toUpperCase()} : perte réduite de moitié`:"")}]:[],note:pt===20?"Peu ou pas transformé":""}}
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
  const eleve=c.additifs?.lignes.some(l=>l.niveau==="eleve")&&mult("additifs")>0,ns=nutriscoreDe(p);
  const borne=borneDe(p,ns),satures=saturesDe(p,ns);
  const max=eleve?PLAFOND_ELEVE:borne?59+(purJusBio(p)?POIDS.bio:0):strict&&+p.nova_group===4?59:satures?PLAFOND_SATURES:100;
  const limite=eleve?"Additif à risque élevé":borne?(purJusBio(p)?"Pur jus bio, "+borne[0].toLowerCase()+borne.slice(1):borne):strict&&+p.nova_group===4?"Mode strict":satures;
  let brut=blocs.reduce((t,b)=>t+b.points,0),plafond=0;
  if(brut>max){plafond=brut-max;brut=max}
  // Fourchette : critères inconnus à zéro point, puis au maximum.
  const partielle=Object.keys(POIDS).filter(k=>!c[k]&&mult(k)>0),x=partielle.reduce((t,k)=>t+POIDS[k]*mult(k),0),bas=100*cles.reduce((t,k)=>t+c[k].points*mult(k),0)/(s+x);
  const plage=[bas,bas+100*x/(s+x)].map(n=>Math.round(Math.min(n,max)));
  return{note:Math.round(brut),estime:[...ns.estime,...(lisible(p)?[]:["ingrédients : liste mal reconnue par la base, souvent dans une autre langue. Des additifs ont pu être oubliés et la vraie note peut être plus basse"])],blocs,plafond,max,limite,eleve,partielle,plage};
}
function controler(p,maintenant=Date.now()){
  const n=p.nutriments||{},v=k=>typeof n[k+"_100g"]==="number"?n[k+"_100g"]:null,r=[];
  const manque=absents(p);
  r.push({ok:!manque.length,texte:manque.length?`Tableau nutritionnel incomplet, ${manque.length} valeur${manque.length>1?"s":""} sur 7 absente${manque.length>1?"s":""} : ${enumerer(manque)}`:"Tableau nutritionnel complet"});
  if(["energy-kj","fat","carbohydrates","proteins"].every(k=>v(k)!==null)){
    const pol=v("polyols")||0,calc=37*v("fat")+17*(v("carbohydrates")-pol)+10*pol+17*v("proteins")+8*(v("fiber")||0)+29*.789*(v("alcohol")||0),dec=v("energy-kj");
    const ok=Math.abs(calc-dec)<=Math.max(80,.15*Math.max(calc,dec));
    r.push({ok,grave:!ok,texte:ok?"Calories déclarées cohérentes avec les nutriments":`Calories incohérentes : ${enClair(dec,"kJ")} déclarées, ${enClair(calc,"kJ")} recalculées`});
  }
  const imp=[["sugars","carbohydrates"],["saturated-fat","fat"]].some(([a,b])=>v(a)!==null&&v(b)!==null&&v(a)>v(b)+.1)||(v("fat")||0)+(v("carbohydrates")||0)+(v("proteins")||0)+(v("salt")||0)>105;
  r.push({ok:!imp,grave:imp,texte:imp?"Valeurs impossibles dans le tableau nutritionnel":"Aucune valeur impossible"});
  r.push({ok:!!p.ingredients_text,texte:p.ingredients_text?"Liste d'ingrédients présente":"Liste d'ingrédients absente"});
  if(!lisible(p))r.push({ok:false,texte:`Liste d'ingrédients mal reconnue : ${p.unknown_ingredients_n} sur ${p.ingredients_n} inconnus de la base`});
  const ns=p.nutriscore?.["2023"];
  if(enPoudre(p))r.push({ok:false,texte:"Valeurs de la poudre, et non de la boisson prête : note estimée"});
  else if(typeof ns?.score==="number"&&ns.data?.components?.negative?.length&&ns.preparation!=="prepared"){const x=valeursDe(p);
    if(Object.keys(VALEURS).every(k=>x[k]!==null)){const s=calculerNutriscore(x,ns.data);r.push({ok:s.grade===ns.grade,texte:s.grade===ns.grade?"Nutri-Score recalculé par l'application : même lettre":`Nutri-Score recalculé par l'application : ${s.grade.toUpperCase()} au lieu de ${String(ns.grade).toUpperCase()}`})}}
  const ec=comparer(p).filter(l=>l.ecart).map(l=>l.nom.toLowerCase());
  if(comparer(p).length)r.push({ok:!ec.length,texte:ec.length?`Loin de la moyenne officielle Ciqual pour : ${ec.join(", ")}. À vérifier sur l'emballage`:"Valeurs proches de la moyenne officielle Ciqual"});
  if(p.last_modified_t){const vieux=maintenant/1000-p.last_modified_t>2*365*86400;r.push({ok:!vieux,texte:(vieux?"Fiche ancienne, modifiée le ":"Fiche modifiée le ")+new Date(p.last_modified_t*1000).toLocaleDateString("fr-FR")})}
  const ko=r.filter(x=>!x.ok).length;
  return{niveau:r.some(x=>x.grave)||ko>2?"faible":ko?"moyenne":"bonne",points:r};
}
function codeValide(c){if(!/^(\d{8}|\d{12}|\d{13})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();return(10-d.reverse().reduce((s,x,i)=>s+x*(i%2?1:3),0)%10)%10===k}
// Fiche en français, hors codes-barres enregistrés en Australie ou en Nouvelle-Zélande (93 et 94), parfois mal étiquetés.
const courantIci=q=>q.lang==="fr"&&!/^9[34]\d{11}$/.test(q.code);
function choisir(p,liste,reg,strict){
  const moi=noter(p,reg,strict).note,vus=new Set([p.code]),noms=new Set();
  // Un jus de citron est bien noté, mais il ne remplace pas une boisson.
  const citron=x=>(x.categories_tags||[]).some(t=>/^en:(lemon|lime)-juices?$/.test(t));
  const l=liste.filter(q=>citron(p)||!citron(q)).map(q=>({q,r:noter(q,reg,strict)})).filter(({q,r})=>r&&!r.estime.length&&r.note>moi&&!r.partielle.length&&controler(q).niveau!=="faible"&&absents(q).length<=2&&q.product_name&&!vus.has(q.code)&&vus.add(q.code))
   .sort((a,b)=>b.r.note-a.r.note).filter(({q})=>{const k=(q.product_name+"|"+(q.brands||"")).toLowerCase();return!noms.has(k)&&noms.add(k)});
  // Fiches en français d'abord : la base dit « vendu en France » de produits introuvables ici.
  const fr=l.filter(({q})=>courantIci(q));
  return(fr.length>=3?fr:[...fr,...l.filter(x=>!fr.includes(x))]).slice(0,5);
}

// Autres fiches du même produit, mieux remplies : même marque (cherchée dans le nom si la fiche ne la donne pas) et au moins la moitié des mots du nom.
const motsDe=t=>[...new Set(t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/['’-]s\b/g,"s").split(/[^a-z0-9]+/).filter(m=>m.length>2&&!/\d/.test(m)&&!/^(les|des|aux|une|pour|avec|sans|the)$/.test(m)))];
function memeProduit(p,nom,marque,liste){
  // Tous les mots d'une des marques doivent y être : « Ferme » seul ne suffit pas.
  const n=motsDe(nom),m=marque.split(",").map(motsDe).filter(x=>x.length),vus=new Set([p.code]);
  const l=liste.map(({q,nom:x,marque:y})=>{const w=motsDe(x+" "+y);return{q,r:noter(q),n:n.filter(k=>w.includes(k)).length,m:m.length?m.some(b=>b.every(k=>w.includes(k))):motsDe(y).some(k=>n.includes(k))}})
    .filter(x=>x.r&&!x.r.partielle.length&&!x.r.estime.length&&x.n>=Math.max(1,n.length/2)&&!vus.has(x.q.code)&&vus.add(x.q.code)).sort((a,b)=>b.n-a.n);
  const meme=l.filter(x=>x.m);return(meme.length?meme:l).slice(0,3);
}
// Valeurs lues sur la fiche, pour les montrer même quand la note est estimée ou impossible.
const connues=p=>{const v=valeursDe(p),g=p.nutriments?.carbohydrates_100g;
  return[...Object.keys(VALEURS).filter(k=>v[k]!==null).map(k=>`${VALEURS[k][0].replace(/^(l'|les |le )/,"")} ${enClair(k==="energy"?kcalDe(p)??v[k]:v[k],UNITES[k]||"g")}`),...(typeof g==="number"?["glucides "+enClair(g,"g")]:[])]};
// Copie réduite d'une fiche, gardée dans l'historique pour recalculer la note sans réseau.
function alleger(p){
  const cles=Object.values(VALEURS).map(v=>v[1]+"_100g"),garde=(o,f)=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>f(k))),ns=p.nutriscore?.["2023"];
  return{...garde(p,k=>["code","nova_group","additives_tags","labels_tags","categories_tags","ingredients_text","ingredients_n","unknown_ingredients_n","quantity","last_modified_t","ref","portion"].includes(k)),
    nutriments:garde(p.nutriments,k=>/_100g$/.test(k)&&!/_prepared/.test(k)),nutriments_estimated:garde(p.nutriments_estimated,k=>cles.includes(k)),nutriscore:ns?{"2023":ns}:undefined};
}
// Même photo sur le miroir officiel d'Open Food Facts chez Amazon : dossier du produit + numéro de la photo choisie, retrouvé par sa révision.
function miroirDe(p){
  if(p.miroir)return p.miroir;
  // Le miroir ne contient que les photos des aliments.
  if(/openbeautyfacts/.test(p.image_front_small_url||p.image_front_url||""))return"";
  const m=/\/images\/products\/([\d/]+)\/front_\w+\.(\d+)\.\d+\.jpg$/.exec(p.image_front_small_url||p.image_front_url||"");if(!m)return"";
  const s=p.selected_images?.front,l=Array.isArray(s)?s:Object.entries(p.images||{}).filter(([k])=>/^front_/.test(k)).map(x=>x[1]),i=(l.find(x=>String(x?.rev)===m[2])||l[0])?.imgid;
  return/^\d+$/.test(i)?`https://openfoodfacts-images.s3.eu-west-3.amazonaws.com/data/${m[1]}/${i}.400.jpg`:"";
}
// Les 5 rayons les plus précis, du plus précis au plus large, sans les rayons fourre-tout ni ceux saisis à la main.
const rayonsUtiles=l=>l.filter(t=>/^[a-z]{2}:[a-z0-9-]+$/.test(t)&&!/(snacks|-products|-foods|beverages|-preparations|:breakfasts|:desserts|:vegan|:fats|:meals|:bars|:appetizers)$/.test(t)).slice(-5).reverse();
// Rayon le plus probable d'une fiche sans rayon : ceux d'au moins la moitié des produits au nom proche, du plus large au plus précis.
function rayonsCommuns(l){
  const c=l.map(q=>q.categories_tags||q.categories||[]).filter(x=>x.length);if(c.length<3)return[];
  const n=new Map();for(const x of c)for(const t of new Set(x))n.set(t,(n.get(t)||0)+1);
  const rang=t=>{const p=c.filter(x=>x.includes(t)).map(x=>x.indexOf(t)/x.length);return p.reduce((a,b)=>a+b,0)/p.length};
  return[...n].filter(([t,k])=>k>=c.length/2&&/^[a-z]{2}:[a-z0-9-]+$/.test(t)).map(x=>x[0]).sort((a,b)=>rang(a)-rang(b));
}
// Protéines : règlement européen 1924/2006. « Source » à partir de 12 % des calories, « riche » à partir de 20 %. Ne change pas la note.
const PROT_SOURCE=12,PROT_RICHE=20,PROT_MINI=3;
// Part des calories que l'emballage promet, d'après le nom et les mentions de la fiche. 0 : aucune promesse.
function promesseProteines(p){
  const nom=`${p.product_name_fr||""} ${p.product_name||""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/((pauvre|faible|reduite?)s? en |sans |moins de |low[ -]|hypo[ -]?)protei/g,""),l=p.labels_tags||[];
  const source=/sources? (de|of) protei/;
  return/protei|\bhipro\b/.test(nom.replace(source,""))||l.includes("en:high-proteins")?PROT_RICHE:source.test(nom)||l.includes("en:source-of-proteins")?PROT_SOURCE:0;
}
// Rend null quand il n'y a rien d'utile à dire : peu de protéines et aucune promesse.
function proteinesDe(p){
  // Ces mentions ne s'appliquent pas aux bébés, et une épice se mange en trop petite quantité.
  if((p.categories_tags||[]).some(t=>/^en:(baby-foods|baby-milks|spices)$/.test(t)))return null;
  // Arrondie, car déduite par calcul. Sous 5 g, c'est presque toujours une erreur de saisie.
  const portion=Math.round(p.portion);
  const v=valeursDe(p),promesse=promesseProteines(p),kcal=(kcalDe(p)??v.energy)/4.184,g=v.proteins,boisson=p.nutriscore?.["2023"]?.data?.is_beverage==1&&!enPoudre(p);
  let part=g!==null&&kcal>0?Math.round(400*g/kcal):null;
  // Valeurs incohérentes : pas de verdict. Les protéines seules n'apportent jamais plus de 100 % des calories, aux arrondis près.
  if(part>105||controler(p).points.some(x=>x.grave))part=null;
  if(!promesse&&(part===null||part<PROT_SOURCE||g<PROT_MINI))return null;
  // « Élevé » selon l'étiquetage britannique (NHS) : plus de 22,5 g de sucres pour 100 g, ou 11,25 g pour 100 ml de boisson.
  return{g,part,riche:part>=PROT_RICHE&&g>=PROT_MINI,promesse,boisson,portion:portion>=5&&portion!==100?portion:null,sucres:v.sugars,sucre:v.sugars>(boisson?11.25:22.5),
    ultra:+p.nova_group===4,additifs:new Set((p.additives_tags||[]).map(codeAdditif).filter(Boolean)).size};
}
// Comparaison de deux produits. 5 points d'écart ou moins : pas de gagnant (choix de l'auteur, car les fiches sont parfois incomplètes).
const ECART_NET=5;
function departager(a,b,reg={},strict=false,note=noter){
  const r=[a,b].map(p=>note(p,reg,strict));if(!r[0]||!r[1])return{r,gagnant:-1,ecart:null};
  // Note provisoire : on compare le pire cas de l'un au meilleur cas de l'autre.
  const[x,y]=r.map(n=>n.partielle.length?n.plage:[n.note,n.note]),d=[x[0]-y[1],y[0]-x[1]],gagnant=d.findIndex(e=>e>ECART_NET);
  return{r,gagnant,ecart:gagnant<0?Math.abs(r[0].note-r[1].note):d[gagnant]};
}
// Valeurs qui ont servi à la note : celles de la boisson prête pour une poudre.
function valeursComparees(p){const v=nutriscoreDe(p).valeurs;return v||(w=>({...w,energy:kcalDe(p)??w.energy}))(valeursDe(p))}
