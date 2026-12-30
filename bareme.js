/* Barème : toutes les règles de notation, sans affichage. Modifier les points ici. */
const POIDS={nutrition:50,additifs:25,transformation:20,bio:5};
const NOMS={nutrition:"Nutrition",additifs:"Additifs et édulcorants",transformation:"Ultra-transformation",bio:"Bio"};
// Points donnés aux seuils officiels des lettres du Nutri-Score 2023, interpolés entre deux seuils.
const ECHELLES={aliment:[[-17,50],[0,43],[2,37],[10,25],[18,12],[40,0]],boisson:[[-10,43],[2,37],[6,25],[9,12],[20,0]],gras:[[-17,50],[-6,43],[2,37],[10,25],[18,12],[40,0]]};
const COMPOSANTS={energy:"Énergie",energy_from_saturated_fat:"Énergie des graisses saturées",sugars:"Sucres",saturated_fat:"Acides gras saturés",saturated_fat_ratio:"Part de graisses saturées",salt:"Sel",non_nutritive_sweeteners:"Édulcorants (boisson)"};
const suite=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const GROUPES=[
 {nom:"Nitrites et nitrates",codes:suite(249,252),perte:15,raison:"L'Anses confirme une association avec le cancer colorectal (2022)."},
 {nom:"Phosphates",codes:[...suite(338,341),343,...suite(450,452)],perte:10,raison:"L'EFSA estime que l'apport total peut dépasser le niveau sûr (2019)."},
 {nom:"Glutamates",codes:suite(620,625),perte:10,raison:"L'EFSA estime que l'apport peut dépasser le niveau sûr (2017)."},
 {nom:"Sulfites",codes:suite(220,228),perte:10,raison:"L'EFSA signale un risque possible chez les gros consommateurs (2022)."},
 {nom:"Édulcorants intenses",codes:[950,951,952,954,955,957,959,960,961,962,969],perte:10,edulcorant:true,raison:"L'OMS les déconseille pour contrôler son poids (2023)."}];
const borne=(x,a,b)=>Math.min(b,Math.max(a,x));
function interpole(e,x){if(x<=e[0][0])return e[0][1];for(let i=1;i<e.length;i++)if(x<=e[i][0]){const[a,b]=e[i-1],[c,d]=e[i];return b+(d-b)*(x-a)/(c-a)}return e.at(-1)[1]}
function repartir(total,parts){const s=parts.reduce((a,b)=>a+b,0);if(!s)return parts.map(()=>0);const r=parts.map(p=>total*p/s),e=r.map(Math.floor);let reste=total-e.reduce((a,b)=>a+b,0);r.map((v,i)=>[v-e[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,reste).forEach(([,i])=>e[i]++);return e}
const codeAdditif=t=>{const m=/^en:e(\d{3,4})/.exec(t);return m?+m[1]:null};

function criteres(p){
  const c={},ns=p.nutriscore?.["2023"],d=ns?.data||{};
  // Sans Nutri-Score calculé, pas de note : mieux vaut se taire que deviner.
  if(typeof ns?.score!=="number"||ns.nutriscore_computed===0)return null;
  const boisson=d.is_beverage==1,type=boisson?"boisson":d.is_fat_oil_nuts_seeds==1?"gras":"aliment";
  const pts=d.is_water==1?50:Math.round(interpole(ECHELLES[type],ns.score)),perdu=50-pts;
  const neg=(d.components?.negative||[]).filter(x=>x.points>0),part=repartir(perdu,neg.map(x=>x.points));
  let lignes=neg.map((x,i)=>({nom:COMPOSANTS[x.id]||x.id,perte:part[i],raison:x.value!=null&&x.unit?`${(+x.value).toLocaleString("fr-FR",{maximumFractionDigits:1})} ${x.unit} pour 100 ${boisson?"ml":"g"}`:""})).filter(l=>l.perte);
  if(perdu&&!lignes.length)lignes=[{nom:"Profil nutritionnel",perte:perdu,raison:"Détail absent de la base"}];
  c.nutrition={points:pts,lignes,note:`Nutri-Score ${(ns.grade||"?").toUpperCase()}`};
  if(p.ingredients_text||p.additives_tags?.length){
    const codes=[...new Set((p.additives_tags||[]).map(codeAdditif).filter(Boolean))],vus=new Set(),l=[];
    for(const g of GROUPES){const t=codes.filter(x=>g.codes.includes(x));if(!t.length)continue;t.forEach(x=>vus.add(x));
      const deja=g.edulcorant&&boisson;l.push({nom:`${g.nom} (${t.map(x=>"E"+x).join(", ")})`,perte:deja?0:g.perte,raison:deja?"Déjà compté dans la nutrition pour une boisson.":g.raison})}
    const autres=codes.filter(x=>!vus.has(x));
    if(autres.length)l.push({nom:`Autres additifs (${autres.map(x=>"E"+x).join(", ")})`,perte:0,raison:"Pas encore classés dans ce barème."});
    let libre=25;for(const x of l){x.perte=Math.min(x.perte,libre);libre-=x.perte}
    c.additifs={points:libre,lignes:l,note:codes.length?"":"Aucun additif déclaré"};
  }
  const nova=+p.nova_group;
  if(nova>=1&&nova<=4){const pt=[20,16,10,0][nova-1];
    c.transformation={points:pt,lignes:pt<20?[{nom:["","Ingrédient culinaire","Aliment transformé","Aliment ultra-transformé"][nova-1],perte:20-pt,raison:`Groupe Nova ${nova} sur 4`}]:[],note:pt===20?"Peu ou pas transformé":""}}
  const bio=(p.labels_tags||[]).includes("en:organic");
  c.bio={points:bio?5:0,lignes:bio?[]:[{nom:"Pas de label bio connu",perte:5,raison:""}],note:bio?"Label bio":""};
  return c;
}
function noter(p,reg={},strict=false){
  const c=criteres(p);if(!c)return null;
  const mult=k=>k==="nutrition"?Math.max(1,reg[k]??1):reg[k]??1;
  const cles=Object.keys(POIDS).filter(k=>c[k]&&mult(k)>0);
  const s=cles.reduce((t,k)=>t+POIDS[k]*mult(k),0);
  const blocs=cles.map(k=>{const f=100*mult(k)/s;return{cle:k,max:POIDS[k]*f,points:c[k].points*f,note:c[k].note,lignes:c[k].lignes.map(l=>({...l,perte:l.perte*f}))}});
  let brut=blocs.reduce((t,b)=>t+b.points,0),plafond=0;
  if(strict&&+p.nova_group===4&&brut>59){plafond=brut-59;brut=59}
  return{note:Math.round(brut),blocs,plafond,partielle:Object.keys(POIDS).filter(k=>!c[k])};
}
function controler(p,maintenant=Date.now()){
  const n=p.nutriments||{},v=k=>typeof n[k+"_100g"]==="number"?n[k+"_100g"]:null,r=[];
  const cles=["energy-kj","fat","saturated-fat","carbohydrates","sugars","proteins","salt"],manque=cles.filter(k=>v(k)===null);
  r.push({ok:!manque.length,texte:manque.length?`Tableau nutritionnel incomplet (${manque.length} valeur${manque.length>1?"s":""} sur 7 absente${manque.length>1?"s":""})`:"Tableau nutritionnel complet"});
  if(["energy-kj","fat","carbohydrates","proteins"].every(k=>v(k)!==null)){
    const pol=v("polyols")||0,calc=37*v("fat")+17*(v("carbohydrates")-pol)+10*pol+17*v("proteins")+8*(v("fiber")||0)+29*.789*(v("alcohol")||0),dec=v("energy-kj");
    const ok=Math.abs(calc-dec)<=Math.max(80,.15*Math.max(calc,dec));
    r.push({ok,grave:!ok,texte:ok?"Énergie déclarée cohérente avec les nutriments":`Énergie incohérente : ${Math.round(dec)} kJ déclarés, ${Math.round(calc)} kJ recalculés`});
  }
  const imp=[["sugars","carbohydrates"],["saturated-fat","fat"]].some(([a,b])=>v(a)!==null&&v(b)!==null&&v(a)>v(b)+.1)||(v("fat")||0)+(v("carbohydrates")||0)+(v("proteins")||0)+(v("salt")||0)>105;
  r.push({ok:!imp,grave:imp,texte:imp?"Valeurs impossibles dans le tableau nutritionnel":"Aucune valeur impossible"});
  r.push({ok:!!p.ingredients_text,texte:p.ingredients_text?"Liste d'ingrédients présente":"Liste d'ingrédients absente"});
  if(p.last_modified_t){const vieux=maintenant/1000-p.last_modified_t>2*365*86400;r.push({ok:!vieux,texte:(vieux?"Fiche ancienne, modifiée le ":"Fiche modifiée le ")+new Date(p.last_modified_t*1000).toLocaleDateString("fr-FR")})}
  const ko=r.filter(x=>!x.ok).length;
  return{niveau:r.some(x=>x.grave)||ko>2?"faible":ko?"moyenne":"bonne",points:r};
}
function codeValide(c){if(!/^(\d{8}|\d{12}|\d{13})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();return(10-d.reverse().reduce((s,x,i)=>s+x*(i%2?1:3),0)%10)%10===k}
function choisir(p,liste,reg,strict){
  const moi=noter(p,reg,strict).note,vus=new Set([p.code]),noms=new Set();
  return liste.map(q=>({q,r:noter(q,reg,strict)})).filter(({q,r})=>r&&r.note>moi&&!r.partielle.length&&controler(q).niveau!=="faible"&&q.product_name&&!vus.has(q.code)&&vus.add(q.code))
   .sort((a,b)=>b.r.note-a.r.note).filter(({q})=>{const k=(q.product_name+"|"+(q.brands||"")).toLowerCase();return!noms.has(k)&&noms.add(k)}).slice(0,5);
}
