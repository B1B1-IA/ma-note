// Barème des cosmétiques, séparé de celui des aliments et sans réglage personnel. Aucun affichage ici.
// Les points sont des choix validés par l'auteur ; les listes viennent de textes et d'avis officiels (voir PROJET.md).
const estCosmetique=p=>p?.product_type==="beauty";
const NOMS_COSM={ingredients:"Ingrédients préoccupants",allergies:"Allergies"};
const NIVEAUX_COSM={
  interdit:{nom:"Interdit en Europe",perte:60,palier:1,regle:"Interdit aujourd'hui dans les cosmétiques",critere:"Note limitée à 24"},
  eleve:{nom:"Très préoccupant",perte:40,palier:1,regle:"Perturbateur hormonal reconnu par l'Europe, ou reconnu par un pays et en évaluation européenne",critere:"−10 pour chaque ingrédient suivant. Note limitée à 49"},
  modere:{nom:"Préoccupant",perte:20,palier:2,regle:"Sur une seule de ces deux listes, ou dioxyde de titane pour la bouche ou les lèvres",critere:""},
  surv:{nom:"À surveiller",perte:8,palier:5,regle:"Sur la liste européenne de 2019 des substances à examiner",critere:""},
  fort:{nom:"Très allergisant",perte:25,palier:2,regle:"Conservateur ou colorant à fort risque d'allergie",critere:""},
  allergene:{nom:"Allergène",perte:5,rince:3,palier:3,regle:"Parfum et chaque allergène parfumé",critere:"−3 si le produit se rince. 30 points au plus, 15 s'il se rince"}};
const interdit=an=>`Ajouté à la liste des substances interdites dans les cosmétiques en Europe${an?` par un règlement de ${an}`:""}.`;
const DEUX="Reconnu perturbateur hormonal par un pays européen, et en évaluation au niveau européen. Encore autorisé, à dose limitée.",UNE="En évaluation comme possible perturbateur hormonal, au niveau européen ou par un pays.",LISTE="Sur la liste européenne de 2019 des substances à examiner.",FORT="Conservateur connu pour provoquer des allergies de la peau.",TEINTURE="Colorant connu pour provoquer des allergies de la peau.";
// Nom affiché, motif cherché, raison. Une substance n'est comptée qu'une fois, au niveau le plus grave.
const SUBSTANCES={
  interdit:[["Lilial",/BUTYLPHENYL METHYLPROPION/,2021],["Pyrithione de zinc",/ZINC PYRITHIONE|PYRITHIONE ZINC/,2021],["Lyral",/HYDROXYISOHEXYL 3 CYCLOHEXENE/,2017],["4-méthylbenzylidène camphre",/4 METHYLBENZYLIDENE CAMPHOR/,2024],
    ["Isobutylparabène",/\bISOBUTYL ?PARABEN/,2014],["Isopropylparabène",/\bISOPROPYL ?PARABEN/,2014],["Phénylparabène",/\bPHENYL ?PARABEN/,2014],["Benzylparabène",/\bBENZYL ?PARABEN/,2014],["Pentylparabène",/\bPENTYL ?PARABEN/,2014],
    ["Oxyde de triméthylbenzoyl diphénylphosphine (TPO)",/TRIMETHYLBENZOYL DIPHENYLPHOSPHINE/,2025],["Cyclotétrasiloxane (D4)",/CYCLOTETRASILOXANE/,2019],["Méthyldibromo glutaronitrile",/METHYLDIBROMO GLUTARONITRILE/,0],["Phosphate de triphényle",/TRIPHENYL PHOSPHATE/,2026]].map(([n,m,an])=>[n,m,interdit(an)]),
  eleve:[["Méthylparabène",/\bMETHYL ?PARABEN/,DEUX],["Propylparabène",/\bPROPYL ?PARABEN/,DEUX],["Butylparabène",/\bBUTYL ?PARABEN/,"Reconnu perturbateur hormonal au niveau européen. Encore autorisé, à dose limitée."],["BHA",/\bBHA\b|BUTYLATED HYDROXYANISOLE/,DEUX],["Benzophénone-3",/BENZOPHENONE 3\b|OXYBENZONE/,DEUX],["Résorcinol",/\bRESORCINOL\b/,DEUX]],
  modere:[["Triclocarban",/TRICLOCARBAN/,UNE],["BHT",/\bBHT\b|BUTYLATED HYDROXYTOLUENE/,UNE],["Triclosan",/TRICLOSAN/,UNE],["Cyclopentasiloxane (D5)",/CYCLOPENTASILOXANE/,UNE],["Cyclométhicone",/CYCLOMETHICONE/,UNE],["Cyclohexasiloxane (D6)",/CYCLOHEXASILOXANE/,UNE],["Benzophénone-1",/BENZOPHENONE 1\b/,UNE],["Benzophénone-2",/BENZOPHENONE 2\b/,UNE]],
  surv:[["Homosalate",/HOMOSALATE/,"Filtre solaire. "+LISTE],["Octocrylène",/OCTOCRYLENE/,"Filtre solaire. "+LISTE],["Octinoxate",/ETHYLHEXYL METHOXYCINNAMATE|OCTINOXATE/,"Filtre solaire. "+LISTE],["Benzophénone-4",/BENZOPHENONE 4\b/,LISTE],["Benzophénone-5",/BENZOPHENONE 5\b/,LISTE],["Acide kojique",/KOJIC ACID/,LISTE],["Salicylate de benzyle",/BENZYL SALICYLATE/,LISTE],["Génistéine",/GENISTEIN/,LISTE],["Daidzéine",/DAIDZEIN/,LISTE],
    ["Acide salicylique",/\bSALICYLIC ACID/,LISTE+" Le comité scientifique européen l'a jugé sûr aux doses autorisées en 2023."]],
  fort:[["Méthylisothiazolinone",/\bMETHYL ?ISOTHIAZOLINONE/,FORT],["Méthylchloroisothiazolinone",/(METHYL ?CHLORO|CHLORO ?METHYL) ?ISOTHIAZOLINONE/,FORT],["Benzisothiazolinone",/BENZ(YL)? ?ISOTHIAZOLINONE/,FORT],["Octylisothiazolinone",/OCTYL ?ISOTHIAZOLINONE/,FORT],["DMDM hydantoïne",/DMDM HYDANTOIN/,FORT],["Imidazolidinyl urée",/\bIMIDAZOLIDINYL UREA/,FORT],["Diazolidinyl urée",/\bDIAZOLIDINYL UREA/,FORT],["Bronopol",/BRONOPOL|2 BROMO 2 NITROPROPANE/,FORT],["Quaternium-15",/QUATERNIUM 15\b/,FORT],["Hydroxyméthylglycinate de sodium",/HYDROXYMETHYLGLYCINATE/,FORT],["P-phénylènediamine",/\bP PHENYLENEDIAMINE/,TEINTURE],["Toluène-2,5-diamine",/TOLUENE 2 5 DIAMINE/,TEINTURE]]};
const TITANE=["Dioxyde de titane",/TITANIUM DIOXIDE|CI 77891\b/,"Peut être avalé avec un produit pour la bouche ou les lèvres. L'Europe l'a retiré des aliments en 2022."];
const PARFUM=/\b(PARFUM|FRAGRANCE|PERFUME|AROMA)\b/;
// Genre du produit : nom affiché, « se rince » ou non, rayon d'Open Beauty Facts. Le premier trouvé gagne : « crème de douche » est un gel douche.
const GENRES=[[/deodor|perspir|transpirant|\bdeo\b/,"Déodorant",false,"deodorants"],[/dry shampoo|shampo+ing sec/,"Shampooing sec",false],[/leave in|sans rincage/,"Soin sans rinçage",false],[/toothpaste|dentifrice|tandpasta|pasta dent/,"Dentifrice",true,"toothpastes"],[/mouthwash|bain de bouche/,"Bain de bouche",true,"mouthwash"],
  [/conditioner|apres shampo/,"Après-shampooing",true,"hair-conditioners"],[/hair mask|masque (cheveux|capillaire)/,"Masque pour cheveux",true],[/shampoo|shampoing/,"Shampooing",true,"shampoos"],[/shower|douche/,"Gel douche",true,"shower-gels"],[/\bsoaps?\b|\bsavons?\b/,"Savon",true,"soaps"],[/wipe|lingette/,"Lingettes",false,"moist-wipes"],[/cleanser|(gel|creme|huile|mousse|soin|baume) (nettoyant|lavant)|\b(body|face|hand) wash|cleansing gel|\bscrub\b|gommage/,"Nettoyant",true,"cleansers"],[/\bbath|\brinse/,"Produit à rincer",true],
  [/sunscreen|suncare|sun protect|solaire|\bspf\b|\bsun\b|solar/,"Protection solaire",false,"sunscreen"],[/hand cream|creme (pour les )?mains?|creme de mains/,"Crème mains",false,"hand-creams"],[/\blip\b|levres/,"Soin des lèvres",false,"lip-balms"],[/micell/,"Eau micellaire",false],[/make ?up|maquillage|mascara/,"Maquillage",false],
  [/body milk|lait (pour le )?corps|body lotion/,"Lait pour le corps",false,"body-milks"],[/body cream|creme (pour le )?corps/,"Crème pour le corps",false,"body-creams"],[/facial cream|creme (de )?(jour|nuit|visage)|day cream/,"Crème visage",false,"facial-creams"],[/cream|creme|balm|baume|moistur|hydrat/,"Crème ou baume",false],[/lotion|milk|\blaits?\b/,"Lait ou lotion",false],[/serum/,"Sérum",false],[/\boils?\b|huile/,"Huile",false],[/perfume|parfum/,"Parfum",false,"perfumes"]];
const PAS_COSMETIQUE=/lessive|laundry|detergent|dietary supplement|plant based foods|pet food|gummies|nettoyant menager|dishwash|adoucissant|vaisselle|all purpose/;
const nu=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]+/g," ").trim();
const mentions=p=>nu([...(p.categories_tags||[]),p.product_name_fr,p.product_name].filter(x=>typeof x==="string").join(" ")).toLowerCase();
const genreDe=p=>{const m=mentions(p),g=GENRES.find(([r])=>r.test(m));return g?{nom:g[1],rince:g[2],rayon:g[3]?"en:"+g[3]:""}:{nom:"",rince:null,rayon:""}};
// Ta réponse passe avant la fiche ; « null » quand on ne sait pas.
const rincageDe=p=>typeof p.rince==="boolean"?p.rince:genreDe(p).rince;
const genreTexte=p=>{if(PAS_COSMETIQUE.test(mentions(p)))return"Autre produit";const g=genreDe(p),r=rincageDe(p);return[g.nom||"Cosmétique",r===null?"rinçage inconnu":(r?"se rince":"reste sur la peau")+(typeof p.rince==="boolean"?" (indiqué par toi)":"")].join(" · ")};

// Les listes sont souvent lues sur une photo : l, I et 1 s'y confondent, on les traite donc comme une seule lettre.
const lettre=t=>t.replace(/[L1]/g,"I"),motif=r=>new RegExp(lettre(r.source));
const PREPARES=Object.fromEntries(Object.entries({...SUBSTANCES,titane:[TITANE]}).map(([k,l])=>[k,l.map(([nom,r,raison])=>({nom,r:motif(r),raison}))]));
const LISTE_ALLERGENES=Object.entries(ALLERGENES).map(([nom,l])=>({nom,l:l.map(lettre)}));
// Autres ingrédients au nom proche, et mentions qui disent justement l'absence.
const LEURRES=/\b(PHENYLETHYL|BUTYL|HEXYL|METHYL|CHLORO) RESORCINOL\b|\bCAPRYLOYL SALICYLIC ACID\b|\b(SANS|NO|WITHOUT) (PARFUM|FRAGRANCE|PERFUME)\b|\b(FRAGRANCE|PERFUME|PARFUM) FREE\b/g;
const LONG=90;
function lireListe(p){
  const t=(typeof p.ingredients_text==="string"?p.ingredients_text:"").replace(/(\d),(\d)/g,"$1 $2"),couper=(x,r)=>x.split(r).map(y=>nu(y).replace(/^(INGREDIENTS?|INCI) /,"").replace(LEURRES," ").trim()).filter(Boolean);
  const base=couper(t,/[,;:•·*\n()/]|\s[-–]\s|\.\s/);
  // « Citrus Limon (Lemon) Peel Oil » : on relit aussi sans les parenthèses.
  const items=[...new Set([...base,...couper(t.replace(/\([^()]*\)/g," "),/[,;:•·*\n]|\s[-–]\s|\.\s/)])];
  return{n:base.length,mal:base.some(x=>x.length>LONG),items:items.map(brut=>({brut,cle:lettre(brut)}))};
}
// inci.json : famille de chaque ingrédient connu en Europe, sous son nom d'étiquette.
function lireInci(j){
  const m=new Map(Object.entries(j).flatMap(([f,l])=>l.split("|").map(n=>[lettre(n),f])));
  for(const n of Object.values(ALLERGENES).flat().map(lettre))if(m.get(n)!=="Conservateurs")m.set(n,"Parfument");
  return m;
}
// Un texte lu sur une photo mélange publicité, adresse et ingrédients : on garde le passage où presque tous les mots sont des noms d'ingrédients.
// Certaines marques écrivent le rôle à côté de chaque nom : « GLYCERIN Agent hydratant ».
const ROLES_ECRITS=/^(AGENTS?|ACTIFS?|DE|D|ET|THE|INGREDIENTS?|ANTI|TRANSPIRANT|HUMECTANT|HYDRATANT|EMOLLIENTS?|CONSERVATEURS?|SOLVANTS?|EMULSIFIANTS?|TEXTURE|SOIN|COMPOSANTS?|DERIVES?|STABILISATEURS?|ANTIOXYDANTS?|TENSIOACTIFS?|LAVANTS?|NETTOYANTS?|COLORANTS?|FIL|F|I|L|CODE)$/;
function decouper(texte,inci){
  const mots=[...texte.matchAll(/[\p{L}\p{N}]+/gu)].map(m=>({t:m[0],b:nu(m[0])})).filter(m=>!ROLES_ECRITS.test(m.b)).map(m=>({t:m.t,c:lettre(m.b)})),bouts=[];
  for(let i=0;i<mots.length;){
    let k=Math.min(10,mots.length-i);while(k&&!inci.has(mots.slice(i,i+k).map(m=>m.c).join(" ")))k--;
    const c=mots.slice(i,i+(k||1));bouts.push({nom:c.map(m=>m.t).join(" "),n:c.length,famille:k?inci.get(c.map(m=>m.c).join(" ")):""});i+=c.length;
  }
  return bouts;
}
function trouverListe(texte,inci){
  const bouts=decouper(texte,inci);
  let fin=0,debut=0,max=0,d=0,s=0;bouts.forEach((b,i)=>{s+=b.famille?b.n:-b.n/2;if(s<=0){s=0;d=i+1}else if(s>max){max=s;debut=d;fin=i+1}});
  const l=bouts.slice(debut,fin),liste=[];
  l.forEach((b,i)=>{if(b.famille||!i||l[i-1].famille)liste.push({...b});else{const x=liste[liste.length-1];x.nom+=" "+b.nom;x.n+=b.n}});
  const connus=liste.filter(b=>b.famille),total=l.reduce((t,b)=>t+b.n,0);
  return{texte:liste.map(b=>b.nom).join(", "),n:connus.length,part:total?connus.reduce((t,b)=>t+b.n,0)/total:0};
}
// Une photo coupée ou floue ne donne pas de note : il faut presque tout reconnaître.
const photoFiable=t=>t.n>=8&&t.part>=.8;
// Les ingrédients rangés par famille, dans l'ordre de l'emballage.
function contenuDe(p,inci){
  const familles=new Map(),vus=new Set(),inconnus=[];
  const ranger=(nom,f)=>{const c=nu(nom);if(!c||vus.has(c))return;vus.add(c);f?familles.set(f,[...(familles.get(f)||[]),nom]):inconnus.push(nom)};
  for(const x of(p.ingredients_text||"").replace(/(\d),(\d)/g,"$1-$2").replace(/\([^()]*\)/g," ").split(/[,;•·⚫*\n]|\.\s|\.$/)){
    const nom=x.replace(/^\s*(ingr[eé]dients?|inci)\b\s*:?/i,"").replace(/\s+/g," ").trim(),b=decouper(nom,inci),f=b.find(y=>y.famille)?.famille;
    // Plusieurs noms collés : on les sépare.
    nom.length>LONG/2&&b.filter(y=>y.famille).length>2?b.forEach(y=>y.famille&&ranger(y.nom,y.famille)):ranger(nom,f);
  }
  return{n:vus.size,familles:[...familles,...(inconnus.length?[["Non reconnus dans la base européenne",inconnus]]:[])]};
}
const listeVide=p=>!PAS_COSMETIQUE.test(mentions(p))&&lireListe(p).n<3;
function raisonSansNote(p){
  if(PAS_COSMETIQUE.test(mentions(p)))return"D'après sa fiche, ce n'est pas un cosmétique : ce barème ne s'applique pas.";
  const n=lireListe(p).n;return n===0?"La base connaît ce produit, mais pas encore ses ingrédients. Sans eux, impossible de le noter.":n<3?"La liste d'ingrédients de la fiche est trop courte pour être fiable. Impossible de le noter.":"";
}
function compter(p,liste,rince){
  const pris=new Set(),a=[],b=[],trouver=(k,niveau,vers)=>{for(const s of PREPARES[k]){const x=liste.items.find(i=>s.r.test(i.cle));if(x)vers.push({nom:s.nom,niveau,raison:s.raison,inci:x.brut.length>LONG/2?"":x.brut})}};
  for(const k of["interdit","eleve","modere","surv"])trouver(k,k,a);
  if(/toothpaste|dentifrice|\blip\b|levres|mouth|bouche/.test(mentions(p)))trouver("titane","modere",a);
  trouver("fort","fort",b);
  a.forEach((l,i)=>{l.perte=l.niveau==="eleve"&&a.slice(0,i).some(x=>x.niveau==="eleve")?10:NIVEAUX_COSM[l.niveau].perte;if(l.perte===10)l.raison+=" Déjà un ingrédient de ce niveau : 10 points de plus."});
  b.forEach(l=>l.perte=NIVEAUX_COSM.fort.perte);
  const un=rince?NIVEAUX_COSM.allergene.rince:NIVEAUX_COSM.allergene.perte;let reste=rince?15:30;
  const ajouter=(nom,raison,x)=>{const perte=Math.min(un,reste);reste-=perte;b.push({nom,niveau:"allergene",perte,raison:raison+(perte?"":"Le parfum et les allergènes ont déjà retiré le maximum."),inci:x&&x.brut.length<=LONG/2?x.brut:""})};
  const dans=(i,n)=>` ${i.cle} `.includes(` ${n} `);
  if(liste.items.some(i=>PARFUM.test(i.brut)))ajouter("Parfum ou arôme","Composition non détaillée sur l'emballage. ");
  // Dans une liste mal découpée, le nom est cherché au milieu du texte ; sinon il doit être seul.
  for(const{nom,l}of LISTE_ALLERGENES){const x=liste.items.find(i=>l.some(n=>i.cle===n||i.brut.length>LONG&&dans(i,n)));if(x&&!pris.has(nom)){pris.add(nom);ajouter(nom,"",x)}}
  const bloc=(cle,max,lignes)=>{let libre=max;for(const l of lignes){if(l.perte>libre){l.raison+=` Les ${max} points de ce critère sont déjà perdus.`;l.perte=libre}libre-=l.perte;l.raison=l.raison.trim()}return{cle,max,points:libre,lignes,note:lignes.length?"":cle==="allergies"?"Aucun parfum ni allergène trouvé.":"Aucun trouvé dans la liste."}};
  const blocs=[bloc("ingredients",60,a),bloc("allergies",40,b)],brut=blocs[0].points+blocs[1].points,max=a.some(l=>l.niveau==="interdit")?24:a.some(l=>l.niveau==="eleve")?49:100;
  return{note:Math.min(brut,max),plafond:Math.max(0,brut-max),max,limite:max===24?"Ingrédient interdit":max===49?"Ingrédient très préoccupant":"",blocs};
}
// Même forme que noter() dans bareme.js, pour partager le cadran, l'historique et la comparaison.
function noterCosmetique(p){
  if(raisonSansNote(p))return null;
  const liste=lireListe(p),rince=rincageDe(p),r=compter(p,liste,rince===true),haut=rince===null?compter(p,liste,true).note:r.note;
  return{...r,estime:p.liste_de==="photo"?["ingrédients lus automatiquement sur une photo de la base. Compare avec ton emballage : s'il en manque un, la vraie note peut être plus basse"]
    :p.doute?["ta liste contient des mots que je ne reconnais pas. Vérifie-la : la vraie note peut être plus basse"]
    :liste.mal?["ingrédients : liste mal découpée dans la base. Un ingrédient a pu être oublié et la vraie note peut être plus basse"]:[],partielle:haut>r.note?["rincage"]:[],plage:[r.note,haut]};
}
const interditsDe=r=>r?r.blocs[0].lignes.filter(l=>l.niveau==="interdit"):[];
// Rappels utiles, sans effet sur la note.
function conseilsDe(p){
  const g=genreDe(p).nom,c=[];
  if(g==="Protection solaire")c.push(["Continue à te protéger du soleil","La note parle des ingrédients, pas de la protection. Le risque du soleil sans crème est prouvé."]);
  if(g==="Dentifrice"&&/FLUORI|FLUOROPHOSPHATE|FLUORURE/.test(nu(p.ingredients_text||"")))c.push(["Contient du fluor : aucun point retiré","La Haute Autorité de santé recommande les dentifrices au fluor contre les caries."]);
  return c;
}
const allegerCosmetique=p=>Object.fromEntries(["code","product_type","product_name","product_name_fr","categories_tags","ingredients_text","rince","liste_de","doute"].filter(k=>p[k]!==undefined).map(k=>[k,p[k]]));
// Rayons à fouiller : ceux de la fiche, du plus précis au plus large, sans les fourre-tout, puis celui du genre reconnu.
const FOURRE_TOUT=/^en:(open-beauty-facts|(non-)?open-products-facts|non-open-products-facts|non-food-products|incorrect-product-type|hygiene|body|face|hair|hair-care|suncare|accessories|cosmetics|skincare|creams|showers-and-baths)$/;
const rayonsCosmetiques=p=>[...new Set([...(p.categories_tags||[]).filter(t=>/^en:[a-z0-9-]+$/.test(t)&&!FOURRE_TOUT.test(t)).slice(-2).reverse(),genreDe(p).rayon].filter(Boolean))];
function choisirCosmetiques(p,liste){
  const moi=noterCosmetique(p).note,vus=new Set([p.code]),rince=rincageDe(p);
  // Un lait à rincer sous la douche ne remplace pas un lait pour le corps.
  const l=liste.filter(q=>rince===null||rincageDe(q)!==!rince).map(q=>({q,r:noterCosmetique(q)})).filter(({q,r})=>r&&r.note>moi&&!r.estime.length&&!r.partielle.length&&(q.product_name||q.product_name_fr)&&!vus.has(q.code)&&vus.add(q.code)).sort((a,b)=>b.r.note-a.r.note);
  const fr=l.filter(({q})=>q.lang==="fr");
  return(fr.length>=3?fr:[...fr,...l.filter(x=>!fr.includes(x))]).slice(0,5);
}
