import fs from "fs";import assert from "assert";
const js=fs.readFileSync(new URL("../additifs.js",import.meta.url),"utf8")+fs.readFileSync(new URL("../bareme.js",import.meta.url),"utf8");
const M=new Function(js+";return{proteinesDe,promesseProteines,departager,valeursComparees,nutriscoreDe,calculerNutriscore,comparer,valeursDe,noter,criteres,controler,codeValide,choisir,interpole,ECHELLES,ADDITIFS,FAMILLES,NIVEAUX,niveauDe,signauxDe,completer,lisible,memeProduit,connues,alleger,borneDe,miroirDe,rayonsCommuns,rayonsUtiles}")();
const P=(o={},score=18,d={})=>({nutriscore:{"2023":{score,grade:"d",data:{components:{negative:[{id:"sugars",points:10,value:40,unit:"g"},{id:"salt",points:5,value:1,unit:"g"}]},...d}}},nova_group:4,ingredients_text:"x",additives_tags:[],labels_tags:[],...o});
let r=M.noter(P());assert.equal(r.note,12+25+0+0);
for(let s=-17;s<=40;s++)for(const a of[[],["en:e250","en:e451"],["en:e621","en:e951","en:e250"]])for(const g of[{},{additifs:2,bio:0},{nutrition:0,transformation:2}])for(const st of[false,true]){r=M.noter(P({additives_tags:a},s),g,st);
 const pertes=r.blocs.flatMap(b=>b.lignes).reduce((t,l)=>t+l.perte,0)+r.plafond;assert(Math.abs(100-pertes-r.note)<=.5001,`ticket ${s} ${pertes} ${r.note}`);assert(r.note>=0&&r.note<=100)}
assert(M.noter(P({labels_tags:["en:organic"]},-17),{},true).note===59);
assert.equal(M.criteres(P({additives_tags:["en:e954"]},3,{is_beverage:1})).additifs.points,25);assert.equal(M.criteres(P({additives_tags:["en:e951"]},3,{is_beverage:1})).additifs.points,7);
assert.equal(M.criteres(P({additives_tags:["en:e954"]})).additifs.points,15);
assert.equal(M.criteres(P({additives_tags:["en:e450","en:e450i","en:e451"]})).additifs.points,15);
assert.equal(M.noter({}),null);assert.deepEqual(M.noter(P({nova_group:undefined})).partielle,["transformation"]);
assert(M.codeValide("3017620422003")&&!M.codeValide("3017620422004")&&M.codeValide("96385074")&&!M.codeValide("123"));
const n={"energy-kj_100g":2252,fat_100g:30.9,"saturated-fat_100g":10.6,carbohydrates_100g:57.5,sugars_100g:56.3,proteins_100g:6.3,salt_100g:.1};
assert.equal(M.controler({nutriments:n,ingredients_text:"x"}).niveau,"bonne");
assert.equal(M.controler({nutriments:{...n,"energy-kj_100g":539},ingredients_text:"x"}).niveau,"faible");
assert.equal(M.controler({nutriments:{...n,sugars_100g:80},ingredients_text:"x"}).niveau,"faible");
const q=(c,s)=>({...P({code:c,product_name:"n"+c,nutriments:n},s)});
assert.deepEqual(M.choisir(q("a",18),[q("a",18),q("b",0),q("b",0),q("c",30),q("d",5)],{},false).map(x=>x.q.code),["b","d"]);
for(const k in M.ECHELLES){let a=99;for(let s=-17;s<=40;s++){const x=M.interpole(M.ECHELLES[k],s);assert(x<=a);a=x}}
console.log("tous les contrôles passent");
const N0=x=>M.nutriscoreDe({categories_tags:[],nutriments:x});
// Nutri-Score recalculé
const nut=(e,f,s,c,su,p,sel,fi)=>({"energy-kj_100g":e,fat_100g:f,"saturated-fat_100g":s,carbohydrates_100g:c,sugars_100g:su,proteins_100g:p,salt_100g:sel,...(fi!=null&&{fiber_100g:fi})});
const sans=(o={},d={})=>({nutriscore:{"2023":{nutriscore_computed:0,category_available:1,nutrients_available:0,data:d}},categories_tags:["en:x"],nutriments:nut(2252,30.9,10.6,57.5,56.3,6.3,.107),nova_group:4,ingredients_text:"x",...o});
let k=M.nutriscoreDe(sans());assert.deepEqual([k.score,k.grade,k.estime],[31,"e",[]]);
assert.equal(M.nutriscoreDe(sans({nutriments:nut(250,1.6,1,5,4.5,4.2,.13)})).grade,"a");                       // yaourt : 0+1+0+0-1
assert.deepEqual(["score","grade"].map(x=>M.nutriscoreDe(sans({nutriments:nut(180,0,0,10.6,10.6,0,0)},{is_beverage:1}))[x]),[12,"e"]); // cola : 3+9
assert.equal(M.nutriscoreDe(sans({nutriments:nut(3404,92,14,0,0,0,0)},{is_fat_oil_nuts_seeds:1})).score,5);    // huile d'olive sans points fruits : 4+0+1+0
assert.equal(M.nutriscoreDe(sans({nutriments:nut(1500,28,18,0,0,26,1.6)},{is_cheese:1})).score,4+0+10+7-7);
const inc=nut(2252,30.9,10.6,57.5,56.3,6.3);delete inc.salt_100g;
{const x=M.nutriscoreDe(sans({nutriments:inc}));assert(!x.raison&&/le sel : introuvable.*plus basse/.test(x.estime[0]))}
const ref={nom:"Moyenne",valeurs:[2290,32.4,9.18,57.9,56.2,3.23,5.02,.12]};
let e=M.noter(sans({nutriments:inc,ref}));assert(e.estime.length===1&&/le sel/.test(e.estime[0]));
assert.equal(M.noter(sans({nutriments:{},ref})),null);
assert.match(M.nutriscoreDe(sans({nutriscore:{"2023":{nutriscore_computed:0,not_applicable_category:"en:alcoholic-beverages"}}})).raison,/alcoolis/);
assert.match(M.nutriscoreDe(sans({nutriscore:{"2023":{nutriscore_computed:0,preparation:"prepared",data:{}}}})).raison,/prépare/);
assert.match(N0({alcohol_100g:12}).raison,/alcoolis/);
assert.equal(M.nutriscoreDe(sans({categories_tags:[],quantity:"250 g"})).estime.length,1);
assert(M.noter({})===null&&M.nutriscoreDe({}).raison);
assert(M.comparer(sans({ref})).every(l=>!l.ecart)&&M.comparer(sans({ref,nutriments:nut(500,1,.2,3,2,6,.1)})).find(l=>l.nom==="Sucres").ecart);
assert(!M.choisir(P({code:"z"},30),[{...sans({ref,nutriments:{}}),code:"b",product_name:"estimé",nutriments:inc}],{},false).length);
console.log("nouveaux contrôles : OK");
// Lécithine seule : 10 points perdus au lieu de 20
const T=(t,a=["en:e322","en:e322i"],o={})=>M.criteres(P({ingredients_text:t,additives_tags:a,...o})).transformation.points;
const nuts="CACAHUETES torréfiées 81%, sucre, huile et matières grasses végétales (sal, cacao, tournesol), sel, extrait de vanille, émulsifiant : lécithines de tournesol. Peut contenir des FRUITS A COQUE.";
assert.equal(T(nuts),10);
assert.equal(T("Pâte de cacao, sucre, beurre de cacao, émulsifiant : lécithines (soja), extrait naturel de vanille"),10);
assert.equal(T("Sucre, huile de palme, NOISETTES 13%, LAIT écrémé en poudre 8,7%, cacao maigre 7,4%, émulsifiants : lécithines [SOJA] ; vanilline."),0);
for(const x of["arôme naturel de vanille","sirop de glucose","amidon modifié","lactosérum en poudre","protéines de lait","sucre inverti"])assert.equal(T(nuts+" "+x),0,x);
assert.equal(T(nuts,["en:e322","en:e471"]),0);assert.equal(T(nuts,[]),0);assert.equal(T("x"),0);assert.equal(T(undefined),0);assert.equal(T(nuts,undefined,{nova_group:3}),10);assert.equal(T(nuts,undefined,{nova_group:1}),20);
assert.equal(M.noter(P({ingredients_text:nuts,additives_tags:["en:e322"]},-17),{},true).note,59);
console.log("règle lécithine : OK");
for(const x of["Traces éventuelles de gluten et de protéines de lait.","Peut contenir : gluten, lactose.","May contain gluten"])assert.equal(T("Cacahuètes, sucre, émulsifiant : lécithines. "+x),10,x);
assert.equal(T("Pâte de cacao, sucre, émulsifiant : lécithines de tournesol, arôme. Traces de gluten"),0);
console.log("traces : OK");

// Valeurs absentes : 2 au maximum
const moins=(...k)=>{const x=nut(2252,30.9,10.6,57.5,56.3,6.3,.107);k.forEach(y=>delete x[y+"_100g"]);return x},N=(x,o={})=>M.nutriscoreDe(sans({nutriments:x,...o}));
let z=N(moins("salt","proteins"));assert(!z.raison&&z.estime.length===2&&/haute/.test(z.estime.find(x=>/prot/.test(x))));
z=N(moins("salt","proteins","sugars"));assert(/manque 3 des 7/.test(z.raison)&&["le sel","les protéines","les sucres"].every(x=>z.raison.includes(x)));
assert(/manque 3 des 7/.test(N(moins("salt","proteins","carbohydrates"),{ref}).raison)); // même avec Ciqual
z=N(moins("energy-kj"));assert(/calculée/.test(z.estime[0])&&z.score===31);
assert.match(N(moins("salt"),{ref,nutriments_estimated:{salt_100g:.3}}).estime[0],/0,1 g.*Ciqual/);
assert.match(N(moins("salt"),{nutriments_estimated:{salt_100g:.3}}).estime[0],/0,3 g.*ingrédients/);
assert.deepEqual(N({...moins("salt"),sodium_100g:.0428}).estime,[]);assert.deepEqual(N(moins("carbohydrates")).estime,[]);
assert.match(M.controler(sans({nutriments:moins("salt","sugars")})).points[0].texte,/2 valeurs sur 7 absentes : les sucres et le sel/);
assert(/introuvable/.test(N(moins("sugars")).estime[0])&&N(moins("sugars")).score<31);
console.log("valeurs absentes : OK");

// Fiche sans catégorie (barre CRUSH 5999076262182 : ni catégorie, ni quantité, ni sel, ni ingrédients)
const barre={code:"5999076262182",nutriscore:{"2023":{nutriscore_computed:0,category_available:0,nutrients_available:0,data:{}}},nutriments:nut(1500,14,6,38,3,31)};delete barre.nutriments.salt_100g;
z=M.noter(barre);assert(z&&z.estime.length===2&&/aliment, d'apr/.test(z.estime[0])&&/le sel : introuvable/.test(z.estime[1]));assert.deepEqual(z.partielle,["additifs","transformation"]);
const soda={categories_tags:[],nutriments:nut(180,0,0,10.6,10.6,0,0)};
assert(/boisson, d'apr/.test(M.nutriscoreDe({...soda,quantity:"33 cl"}).estime[0])&&M.nutriscoreDe({...soda,quantity:"33 cl"}).grade==="e");
assert(/Si c'est une boisson/.test(M.nutriscoreDe(soda).estime[0]));
const n1=M.criteres(barre).nutrition.points;z=M.noter(barre);assert.deepEqual(z.plage,[n1,n1+45]);assert(z.plage[0]<=z.note&&z.note<=z.plage[1]);
z=M.noter(barre,{additifs:0,transformation:0});assert.deepEqual(z.partielle,[]);assert.equal(z.plage[0],z.plage[1]);assert.equal(z.plage[0],z.note);
r=M.noter(P());assert.deepEqual(r.plage,[r.note,r.note]);
console.log("sans catégorie : OK");

// Classement des additifs
const niv=c=>M.niveauDe(M.ADDITIFS[c]),att={eleve:"171 249 250 251 252 128",important:"951 950 955 320 102 110 129 407 338 340 220 224",modere:"450 341 621 211 952 954 960 481 150c 150d 473",limite:"471 472 202 412 415 460 466 262 282 316 965 968 133 433 321 150a 173",sur:"322 330 300 160a 100 440 500 270 260 1442 290 331 296 901"};
for(const[n,l]of Object.entries(att))for(const c of l.split(" "))assert.equal(niv(c),n,"E"+c+" : "+niv(c));
assert.equal(M.niveauDe(undefined),"inconnu");
for(const[c,x]of Object.entries(M.ADDITIFS)){assert(x.e&&!/^E\d/.test(x.e),c);if(niv(c)!=="sur")assert(M.signauxDe(x).length,c+" sans raison")}
const fc=M.FAMILLES.flatMap(f=>f[1]);assert.equal(new Set(fc).size,fc.length);
const A=(...a)=>P({additives_tags:a.map(x=>"en:"+x),nova_group:1},-17),adn=(...a)=>M.criteres(A(...a)).additifs.points;
assert.deepEqual([adn("e330","e322i"),adn("e471"),adn("e471","e472e","e202"),adn("e450"),adn("e450","e338"),adn("e951"),adn("e951","e950"),adn("e250"),adn("e999x"),adn("e998")],[25,22,19,15,7,7,7,0,25,25]);
r=M.noter(A("e250"));assert.equal(r.note,49);assert(r.eleve&&r.plafond>0);
assert(M.noter(A("e250"),{additifs:0}).note>90);assert.equal(M.noter(P({additives_tags:["en:e250"]},-17),{},true).note,49);
const nb2={};for(const c in M.ADDITIFS)nb2[niv(c)]=(nb2[niv(c)]||0)+1;console.log("additifs : OK",JSON.stringify(nb2));

// Fiches trompeuses vues le 31/12/2026
const pepsi=P({additives_tags:["en:e150d"],ingredients_n:15,unknown_ingredients_n:15},0,{is_beverage:1});
r=M.noter(pepsi);assert.deepEqual(r.partielle,[]);assert(/mal reconnue/.test(r.estime[0]));assert.equal(r.note,M.noter({...pepsi,unknown_ingredients_n:0}).note);assert(M.controler(pepsi).points.some(x=>/mal reconnue/.test(x.texte)));
assert(M.lisible({ingredients_n:1,unknown_ingredients_n:1})&&M.lisible({})&&M.lisible({ingredients_n:10,unknown_ingredients_n:5}));
const prep=(kj)=>({nutriments:Object.fromEntries(Object.entries(nut(kj,37,17,49,41,8,.3)).map(([k,v])=>[k.replace("_100g","_prepared_100g"),v]))});
const bueno=M.completer(P(prep(2372)));assert(M.controler(bueno).points.some(x=>x.texte==="Tableau nutritionnel complet"));
const nn={"energy-kj_100g":100,"energy-kj_prepared_100g":50};assert.equal(M.completer({nutriments:nn}).nutriments["energy-kj_100g"],100);
const base=P({code:"1",product_name:"a"},30),alt=(o)=>P({code:"2",product_name:"b",nutriments:nut(1500,10,2,50,10,5,.1),...o},0);
assert.equal(M.choisir(base,[alt({})],{},false).length,1);assert.equal(M.choisir(base,[alt(prep(268))],{},false).length,0);assert.equal(M.choisir(base,[alt({ingredients_n:15,unknown_ingredients_n:15})],{},false).length,0);
console.log("fiches trompeuses : OK");

// Règles validées le 31/12/2026
const G=(g,s,o={},d={})=>{const p=P({nova_group:3,...o},s,d);p.nutriscore["2023"].grade=g;return p},tr=(g,n)=>M.criteres(G(g,0,{nova_group:n})).transformation.points;
assert.deepEqual([tr("a",3),tr("b",3),tr("c",3),tr("a",1),tr("a",2),tr("a",4)],[15,15,10,20,16,0]);
assert.equal(M.noter(G("a",0)).note,83);assert.equal(M.noter(G("b",2)).note,77);
const sn={categories_tags:["en:snacks"]};
r=M.noter(G("c",4,{...sn,nova_group:1}));assert.equal(r.note,59);assert(r.plafond>0&&r.limite==="Snack de Nutri-Score C");
r=M.noter(G("c",4,{nova_group:1},{is_beverage:1}));assert.equal(r.note,59);assert(/^Boisson/.test(r.limite));
assert.equal(M.noter(G("d",8,{nova_group:1},{is_beverage:1})).note<=59,true);
assert(M.noter(G("b",2,sn)).note>59);assert(M.noter(G("c",4,{nova_group:1})).note>59);
assert.equal(M.noter(G("c",4,{...sn,additives_tags:["en:e250"]})).max,49);
console.log("règles du 31/12 : OK");

// Sucre, lait, snacks, historique, fiches proches
const S=(sucres,o={})=>G("b",2,{nova_group:3,nutriments:nut(1500,10,2,50,sucres,5,.1),...o});
assert.equal(M.noter(S(22.5)).note,77);r=M.noter(S(31.2));assert.equal(r.note,59);assert.equal(r.limite,"Riche en sucres (31,2 g pour 100 g)");
assert(M.noter(S(60,{nova_group:1})).note>59&&M.noter(S(60,{categories_tags:["en:dried-fruits"]})).note>59);
const lait=(s,c)=>G("c",4,{nova_group:1,categories_tags:[c],nutriments:nut(271,3.6,2.2,4.8,s,3.3,.1)},{is_beverage:1});
assert(M.noter(lait(4.8,"en:milks")).note>70);assert.equal(M.noter(lait(11,"en:milks")).note,59);assert.equal(M.noter(lait(4.8,"en:juices")).note,59);
assert.equal(M.criteres(G("b",2,sn)).transformation.points,10);assert.equal(M.noter(G("b",2,sn)).note,72);
for(const p of[S(31),lait(4.8,"en:milks"),barre,pepsi,P(),G("c",4,sn),A("e250"),M.completer(P(prep(2372)))]){const q=JSON.parse(JSON.stringify(M.alleger(p)));assert.deepEqual(M.noter(q),M.noter(p));assert.deepEqual(M.controler(q,1),M.controler(p,1))}
assert(M.connues(barre).includes("sucres 3 g")&&!M.connues(barre).some(x=>/^sel/.test(x)));
const L=(code,nom,marque,o={})=>({q:G("d",20,{code,...o}),nom,marque}),mp=l=>M.memeProduit({code:"1"},"Haribo Tagada","Haribo",l).map(x=>x.q.code);
assert.deepEqual(mp([L("1","Haribo Tagada","Haribo"),L("2","Tagada originale","Haribo"),L("3","Oursons","Autre"),L("4","Haribo Tagada","Haribo",{nova_group:undefined})]),["2"]);
const lg=(c,lang,sc)=>({...alt({}),code:c,product_name:"n"+c,lang,nutriscore:{"2023":{...alt({}).nutriscore["2023"],score:sc}}});
assert.deepEqual(M.choisir(base,[lg("5","en",-9),lg("6","fr",0),lg("7","fr",1)],{},false).map(x=>x.q.code),["6","7","5"]);
assert.deepEqual(M.choisir(base,[lg("5","en",-9),lg("6","fr",0),lg("7","fr",1),lg("8","fr",2)],{},false).map(x=>x.q.code),["6","7","8"]);
console.log("sucre, lait, historique, fiches proches : OK");
assert.deepEqual(M.memeProduit({code:"1"},"chips 130g lays nature","",[L("2","Chips nature","Bouton d'or"),L("3","Chips lays","lay-s"),L("4","Chips nature","Lay's")]).map(x=>x.q.code),["4","3"]);console.log("marque absente : OK");

const jus=(s,g,sc,o={})=>G(g,sc,{nova_group:1,categories_tags:["en:orange-juices"],nutriments:nut(149,.5,.1,s,s,.7,.01),...o},{is_beverage:1});
r=M.noter(jus(7.8,"b",2));assert.equal(r.note,59);assert.equal(r.limite,"Boisson sucrée (7,8 g pour 100 ml)");
assert.equal(M.noter(jus(8.6,"c",4)).note,59);assert.equal(M.noter(jus(7.8,"b",2,{labels_tags:["en:organic"]})).note,59);assert(M.noter(jus(5,"b",2)).note>59);assert(M.noter(lait(5.2,"en:milks")).note>59);
console.log("boissons sucrées : OK");

const J={categories_tags:["en:fruit-juices"]},bioj={...J,labels_tags:["en:organic"]};
r=M.noter(jus(8.6,"c",4,bioj));assert.equal(r.note,64);assert.equal(r.limite,"Pur jus bio, boisson de Nutri-Score C");
assert.equal(M.noter(jus(8.6,"c",4,J)).note,59);
for(const o of[{nova_group:3},{additives_tags:["en:e330"]},{categories_tags:["en:fruit-nectars"]}])assert.equal(M.noter(jus(8.6,"c",4,{...bioj,...o})).note,59);
const cj=(c,t,o={})=>({...jus(3,"b",2,{categories_tags:["en:fruit-juices",t],...o}),code:c,product_name:"j"+c,lang:"fr"}),or=jus(8.6,"c",4,{...J,code:"1"});
assert.deepEqual(M.choisir(or,[cj("2","en:lemon-juice"),cj("3","en:tomato-juices")],{},false).map(x=>x.q.code),["3"]);
assert.equal(M.choisir({...or,categories_tags:["en:fruit-juices","en:lemon-juice"]},[cj("2","en:lemon-juice")],{},false).length,1);
console.log("jus bio : OK");
assert.deepEqual(M.choisir(base,[lg("9300644702904","fr",-9),lg("6","fr",0),lg("7","fr",1),lg("8","fr",2)],{},false).map(x=>x.q.code),["6","7","8"]);console.log("australiens : OK");

const im="https://images.openfoodfacts.org/images/products/800/050/003/7560/front_en.298.200.jpg",aw="https://openfoodfacts-images.s3.eu-west-3.amazonaws.com/data/800/050/003/7560/";
assert.equal(M.miroirDe({image_front_small_url:im,images:{1:{},front_fr:{imgid:69,rev:332},front_en:{imgid:"74",rev:"298"}}}),aw+"74.400.jpg");
assert.equal(M.miroirDe({image_front_small_url:im,selected_images:{front:[{rev:36,imgid:8},{rev:298,imgid:3}]}}),aw+"3.400.jpg");
assert.equal(M.miroirDe({}),"");assert.equal(M.miroirDe({image_front_small_url:im}),"");assert.equal(M.miroirDe({image_front_small_url:im,images:{front_en:{imgid:"../x",rev:298}}}),"");
const k0=P({nutriments:nut(1521,2,.5,71,3.5,13,0)});assert(M.connues(k0).includes("calories 364 kcal"));k0.nutriments["energy-kcal_100g"]=359;assert(M.connues(k0).includes("calories 359 kcal"));
const vusTxt=JSON.stringify([M.noter(k0),M.controler(k0),M.connues(k0),M.noter(barre)]);assert(!/kJ pour|\d kJ/.test(vusTxt));
console.log("calories et miroir : OK");

// Chicorée Leroux 3067140013113 : valeurs de la poudre rangées sous « préparé »
const pr=(o,g)=>Object.fromEntries(Object.entries(o).flatMap(([k,v])=>[[k+"_prepared_100g",v],...(g?[[k+"_prepared_serving",v*g/100]]:[])]));
const chic=(g,o={})=>M.completer({code:"3067140013113",nova_group:1,ingredients_text:"100% chicorée soluble",ingredients_n:1,additives_tags:[],labels_tags:[],categories_tags:["en:beverages","en:instant-chicory"],nutriments:pr({"energy-kj":1340,"energy-kcal":320,fat:2,"saturated-fat":0,carbohydrates:58,sugars:26,proteins:4,salt:.4,fiber:32},g),nutriscore:{"2023":{score:9,grade:"d",nutriscore_computed:1,preparation:"prepared",data:{is_beverage:1,components:{negative:[]}}}},...o});
r=M.noter(chic(5));assert.equal(chic(5).portion,5);assert.equal(r.note,82);assert(/5 g dans 10 cl/.test(r.estime[0]));assert.equal(r.plafond,0);
assert(!JSON.stringify(r).includes("320"));assert.deepEqual(M.noter(JSON.parse(JSON.stringify(M.alleger(chic(5))))),r);
assert(/dose par tasse/.test(M.nutriscoreDe(chic(0)).raison));assert(M.controler(chic(5)).points.some(x=>/poudre/.test(x.texte)));
const prete=M.completer({categories_tags:["en:instant-chicory"],nova_group:1,ingredients_text:"x",nutriments:nut(68,.5,.1,3.2,1.1,.5,.01),nutriscore:{"2023":{nutriscore_computed:0,preparation:"prepared",data:{is_beverage:1}}}});
assert(M.noter(prete).note>75&&/diluées/.test(M.noter(prete).estime[0]));
const cacao=M.completer({...chic(5),portion:15,nutriments:nut(1600,3,2,80,75,5,.2)});assert(M.noter(cacao).note<=59);
const g0=["en:snacks","en:salty-snacks","en:appetizers","en:biscuits-and-crackers","en:crackers-appetizers"],g1=["en:snacks","en:sweet-snacks","en:biscuits-and-cakes","en:biscuits-and-crackers","en:biscuits","en:wafers"];
assert.deepEqual(M.rayonsCommuns([{categories:g0},{categories:g0},{categories:g0.slice(0,3)},{categories:g1},{categories:g1},{},{categories:g0}]).slice(-1),["en:crackers-appetizers"]);assert.deepEqual(M.rayonsCommuns([{categories:g0},{}]),[]);
console.log("poudres et rayon deviné : OK");

assert.deepEqual(M.rayonsUtiles(["en:snacks","en:sweet-snacks","en:cocoa-and-its-products","en:chocolates","en:chocolate-bars","en:dark-chocolates","en:chocolates-with-almonds","en:dark-chocolates-with-almonds"]),["en:dark-chocolates-with-almonds","en:chocolates-with-almonds","en:dark-chocolates","en:chocolate-bars","en:chocolates"]);
assert.deepEqual(M.rayonsUtiles(["fr:Pâte à tartiner sucrée"]),[]);
assert(/poudre de protéines/.test(M.nutriscoreDe({nutriments:nut(1567,2.2,1.8,3.4,1.5,84,1.77),nutriscore:{"2023":{nutriscore_computed:0,data:{}}}}).raison));
console.log("rayons élargis : OK");

const coco=(sat,d={},o={})=>G("c",7,{nova_group:1,nutriments:nut(832,21,sat,1.7,1.6,1.8,.03),...o},d);
r=M.noter(coco(20));assert.equal(r.note,65);assert.equal(r.limite,"Riche en graisses saturées (20 g pour 100 g)");
assert(M.noter(coco(10)).note>65&&M.noter(coco(20,{is_fat_oil_nuts_seeds:1})).note>65);
assert.equal(M.noter(coco(20,{},{nova_group:4}),{},true).max,59);assert.equal(M.noter(coco(20,{},{additives_tags:["en:e250"]})).max,49);assert.equal(M.noter(coco(20,{is_beverage:1})).max,59);
console.log("graisses saturées : OK");

const yo=(l)=>M.memeProduit({code:"1"},"Yaourt fermier aux fruits","Ferme brabant",l),y1=L("2","Yaourt fermier aux fruits","Ferme Adam"),y2=L("3","Yaourt aux fruits","Ferme Brabant");
assert.deepEqual(yo([y1,y2]).map(x=>x.q.code),["3"]);r=yo([y1]);assert.equal(r.length,1);assert(!r[0].m);
assert.equal(M.memeProduit({code:"1"},"Danette chocolat","Danone, Danette",[L("2","Danette chocolat","Danette")])[0].m,true);
assert(!M.controler({nutriments:{},ref:{nom:"x",valeurs:[1,1,1,1,1,1,1,1]}}).points.some(x=>/Ciqual/.test(x.texte)));
console.log("marques exactes : OK");

// Comparaison de deux produits : pas de gagnant à 5 points d'écart ou moins, ni quand un critère inconnu peut tout changer.
const dep=(a,b,...x)=>M.departager(a,b,...x),bio={labels_tags:["en:organic"]},simple=(s,o={})=>P({nova_group:1,...o},s);
for(let s=-5;s<=30;s++)for(let t=-5;t<=30;t++){const a=simple(s),b=simple(t),x=M.noter(a).note-M.noter(b).note,y=dep(a,b);assert.equal(y.ecart,Math.abs(x));assert.equal(y.gagnant,x>5?0:x<-5?1:-1)}
r=dep(simple(0),simple(0,bio));assert.deepEqual([r.ecart,r.gagnant],[5,-1]);
assert.deepEqual([dep(P(),{}).gagnant,dep({},P()).ecart],[-1,null]);
const sansNova=P({nova_group:undefined},0),mauvais=P({},35);assert(M.noter(sansNova).note-M.noter(P({},0)).note>5);
assert.equal(dep(sansNova,P({},0)).gagnant,-1);r=dep(sansNova,mauvais);assert.equal(r.gagnant,0);assert.equal(r.ecart,M.noter(sansNova).plage[0]-M.noter(mauvais).note);
assert.equal(dep(P({},0),simple(0)).gagnant,1);assert.equal(dep(P({},0),simple(0),{transformation:0}).gagnant,-1);
// Une boisson en poudre se compare une fois préparée.
assert.equal(M.valeursComparees(chic(5)).sugars,1.3);assert.equal(M.valeursComparees({}).salt,null);
assert.equal(M.valeursComparees({nutriments:nut(1000,1,1,1,1,1,1)}).sugars,1);
console.log("comparaison de deux produits : OK");

// Protéines : la promesse de l'emballage, vérifiée avec la règle européenne. N'entre jamais dans la note.
for(const[nom,x]of[["Barre protéinée",20],["High Protein Pudding",20],["Pain hyperprotéiné",20],["Yogur proteico",20],["Muesli source de protéines",12],["Pain pauvre en protéines",0],["Pâtes hypoprotéinées",0],["Boisson sans protéines de lait",0],["Barre protéinée sans protéines de lait",20],["Sans sucres, riche en protéines",20],["Low protein bread",0],["Skyr nature",0]])assert.equal(M.promesseProteines({product_name:nom}),x,nom);
assert.equal(M.promesseProteines({product_name:"Hipro",labels_tags:["en:source-of-proteins","en:high-proteins"]}),20);assert.equal(M.promesseProteines({labels_tags:["en:source-of-proteins"]}),12);
// prot(nom, grammes, kcal) : le reste de l'énergie vient des glucides.
const prot=(nom,g,kcal,o={},d={},n={})=>M.proteinesDe({product_name:nom,nova_group:4,nutriscore:{"2023":{data:d}},nutriments:{"energy-kj_100g":kcal*4.184,"energy-kcal_100g":kcal,proteins_100g:g,carbohydrates_100g:kcal/4-g,fat_100g:0,sugars_100g:3,...n},...o});
assert.equal(prot("Skyr",9.5,57).part,67);assert.equal(prot("Skyr",9.5,57).promesse,0);
for(const[g,part]of[[11.9,12],[12,12],[20,20]])assert.equal(prot("x",g,400).part,part);
assert.deepEqual([[20,400],[19,400],[2,20]].map(([g,k])=>prot("Barre protéinée",g,k).riche),[true,false,false]);assert.equal(prot("x",11,400),null);assert.equal(prot("Barre protéinée",11,400).part,11);
// Une salade a peu de calories : 2 g de protéines ne la rendent pas intéressante pour autant.
assert.equal(prot("Salade",2,20),null);
assert.equal(prot("Petit pot",9,60,{categories_tags:["en:baby-foods"]}),null);assert.equal(prot("Curcuma",20,300,{categories_tags:["en:spices"]}),null);
assert.deepEqual([22.5,22.6].map(s=>prot("x",25,400,{},{},{sugars_100g:s}).sucre),[false,true]);
assert.deepEqual([11.25,11.3].map(s=>prot("x",5,80,{},{is_beverage:1},{sugars_100g:s}).sucre),[false,true]);
// Valeurs absentes ou incohérentes : pas de verdict, et rien du tout sans promesse.
for(const n of[{proteins_100g:undefined},{"energy-kj_100g":undefined,"energy-kcal_100g":undefined},{sugars_100g:99},{"energy-kj_100g":4000},{"energy-kcal_100g":10}]){assert.equal(prot("Barre protéinée",25,400,{},{},n).part,null);assert.equal(prot("Barre",25,400,{},{},n),null)}
assert.equal(prot("x",25,400,{portion:100}).portion,null);assert.deepEqual([30,159.9,99.9,1.7,undefined].map(x=>prot("x",25,400,{portion:x}).portion),[30,160,null,null,null]);assert.equal(M.promesseProteines({product_name:"Yaourt à boire Hipro Mangue"}),20);assert.equal(prot("x",25,400,{additives_tags:["en:e322","en:e322i","en:e471"]}).additifs,2);
r=P({nutriments:{"energy-kcal_100g":400,proteins_100g:25}});assert.deepEqual(M.noter(r),M.noter({...r,product_name:"Barre protéinée",labels_tags:["en:high-proteins"]}));
console.log("protéines : OK");
