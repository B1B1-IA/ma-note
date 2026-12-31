import fs from "fs";import assert from "assert";
// cosmetiques.json : vraies fiches d'Open Beauty Facts (licence ODbL), copiées le 31/12/2026.
const lire=f=>fs.readFileSync(new URL(f,import.meta.url),"utf8");
const M=new Function(lire("../allergenes.js")+lire("../cosmetique.js")+";return{noterCosmetique,raisonSansNote,genreTexte,rincageDe,choisirCosmetiques,allegerCosmetique,conseilsDe,rayonsCosmetiques,interditsDe,ALLERGENES,SUBSTANCES,lireListe}")();
const vrais=Object.fromEntries(JSON.parse(lire("cosmetiques.json")).map(p=>[p.code,p]));
// Notes validées avec l'auteur : note, puis points de chaque bloc.
for(const[c,n,a,b]of[["8718951247024",95,60,35],["8712561485524",12,2,10],["4005808236923",10,0,10],["4005900363633",67,52,15],["8710604754231",94,60,34],["5029053550152",75,40,35],["3574661287201",49,20,35],["3337875766326",100,60,40],["3282779416139",100,60,40],["3600551020419",95,60,35]]){
  const r=M.noterCosmetique(vrais[c]);assert.deepEqual([r.note,...r.blocs.map(x=>x.points)],[n,a,b],c);assert(!r.partielle.length)}
let r=M.noterCosmetique(vrais["8710522644058"]);assert.deepEqual([r.note,r.plage,r.partielle],[75,[75,85],["rincage"]]);
assert.equal(M.noterCosmetique({...vrais["8710522644058"],rince:true}).note,85);r=M.noterCosmetique({...vrais["8710522644058"],rince:false});assert.deepEqual([r.note,r.partielle],[75,[]]);
// Liste mal découpée : le parfum était caché au milieu du texte, la note sortait à 100.
r=M.noterCosmetique(vrais["3549620008388"]);assert.equal(r.note,97);assert.equal(r.estime.length,1);
// « Capryloyl salicylic acid » est un autre ingrédient que l'acide salicylique.
assert.equal(M.noterCosmetique(vrais["3600551146041"]).note,95);

const P=(ing,o={})=>({product_type:"beauty",product_name:"Crème mains",ingredients_text:"Aqua, Glycerin, Cetyl Alcohol"+(ing?", "+ing:""),...o}),N=(i,o)=>M.noterCosmetique(P(i,o)),douche={product_name:"Gel douche"};
assert.equal(N("").note,100);
// Même ingrédient écrit de deux façons, ou cité deux fois : compté une fois.
assert.equal(N("Parfum (Fragrance)").note,95);assert.equal(N("Limonene, D-Limonene, Limonène").note,95);assert.equal(N("Parfum/Fragrance",douche).note,97);
assert.equal(N("Benzyl Salicylate").note,92);
// Noms avec parenthèses, barres, accents ou lettres mal lues sur la photo.
assert.equal(N("Citrus Limon (Lemon) Peel Oil").note,95);assert.equal(N("Eucalyptus Globulus Leaf/Twig Oil").note,95);assert.equal(N("Hexyl cinnámal, Alpha-lsomethyl lonone").note,90);assert.equal(N("TOLUENE-2,5-DIAMINE").note,75);
// Faux amis.
for(const x of["Phenylethyl Resorcinol","Hexylresorcinol","Ethylparaben","Dimethicone","Sans parfum","Fragrance free","Alcohol Denat.","Menthoxypropanediol"])assert.equal(N(x).note,100,x);
assert.equal(N("Resorcinol").note,49);assert.equal(N("Isobutylparaben").note,24);assert.equal(N("Butylparaben").note,49);
// Limites et cumul.
assert.equal(N("Methylparaben, Propylparaben").blocs[0].points,10);assert.equal(N("BHT").note,80);assert.equal(N("Methylisothiazolinone, Methylchloroisothiazolinone").note,60);
const tous=Object.values(M.ALLERGENES).map(l=>l[0]).join(", ");assert.equal(N(tous).note,70);assert.equal(N(tous,douche).note,85);
r=N(tous+", Methylisothiazolinone, DMDM Hydantoin");assert.equal(r.blocs[1].points,0);
// Dioxyde de titane : seulement pour la bouche et les lèvres. Fluor : aucune perte.
assert.equal(N("CI 77891").note,100);assert.equal(N("CI 77891",{product_name:"Dentifrice"}).note,80);assert.equal(N("Titanium Dioxide",{categories_tags:["en:lip-balms"]}).note,80);
assert.equal(N("Sodium Fluoride",{product_name:"Dentifrice"}).note,100);assert.match(M.conseilsDe(P("Sodium Fluoride",{product_name:"Dentifrice"}))[0][0],/fluor/);assert.equal(M.conseilsDe(P("")).length,0);
// Le détail tombe toujours sur la note, et chaque substance du barème est trouvée par son propre nom.
const melanges=["",tous,"Methylparaben, Propylparaben, BHA, BHT, Triclosan","Butylphenyl Methylpropional, Parfum","Bronopol, DMDM Hydantoin, "+tous];
for(const m of melanges)for(const o of[{},douche,{product_name:"Truc"}]){r=N(m,o);const pertes=r.blocs.flatMap(b=>b.lignes).reduce((t,l)=>t+l.perte,0)+r.plafond;assert.equal(100-pertes,r.note,m);assert(r.note>=0&&r.note<=r.max&&r.plage[0]===r.note&&r.plage[1]>=r.note)}
for(const l of Object.values(M.ALLERGENES))for(const n of l)assert(N(n).blocs[1].lignes.length===1,n);
// Rinçage : « Monsavon » est une marque de déodorant, pas un savon.
const g=(n,...c)=>M.rincageDe({product_name:n,categories_tags:c});
for(const[n,x]of[["Déodorant Monsavon",false],["Monsavon lait",false],["Savon de Marseille",true],["Crème de douche",true],["Shampooing sec",false],["Déodorant savon doux",false],["Lingettes nettoyantes",false],["Gel lavant",true],["Timotei",null],["Lipikar",null]])assert.equal(g(n),x,n);
assert.equal(g("Dove","en:shower-gels"),true);assert.equal(M.genreTexte(P("",{rince:true})),"Crème mains · se rince (indiqué par toi)");
assert.equal(M.genreTexte(P("",{product_name:"Lessive liquide"})),"Autre produit");
// Pas de note sans ingrédients, ni pour ce qui n'est pas un cosmétique.
for(const p of[P("",{ingredients_text:undefined}),P("",{ingredients_text:"Aqua"}),P("",{product_name:"Lessive liquide"}),P("",{categories_tags:["en:dietary-supplements"]})]){assert.equal(M.noterCosmetique(p),null);assert(M.raisonSansNote(p))}
// La copie de l'historique donne la même note.
for(const p of Object.values(vrais))assert.deepEqual(M.noterCosmetique(JSON.parse(JSON.stringify(M.allegerCosmetique(p)))),M.noterCosmetique(p));
// Alternatives : mieux notées, sûres, sans doublon ni le produit lui-même.
const alt=(code,ing,o)=>({...P(ing,o),code,lang:"fr"}),moi=alt("1","Methylparaben, Parfum");
assert.deepEqual(M.choisirCosmetiques(moi,[moi,alt("2","Parfum"),alt("2","Parfum"),alt("3",""),alt("4","Butylparaben, Parfum"),alt("5","Parfum",{product_name:"Truc"}),alt("6","",{ingredients_text:""}),alt("7","",{product_name:"Lait corps sous la douche"})]).map(x=>x.q.code),["3","2"]);
assert.deepEqual(M.rayonsCosmetiques(P("",{categories_tags:["en:open-beauty-facts","en:hygiene","en:body-creams"]})),["en:body-creams","en:hand-creams"]);
assert.equal(M.interditsDe(M.noterCosmetique(vrais["4005808236923"])).length,1);
console.log("cosmétiques ok",Object.keys(M.ALLERGENES).length,"allergènes");
