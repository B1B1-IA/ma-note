"""Construit ../ma-note/additifs.js : un additif par ligne, avec ses signaux. Le niveau est calculé dans bareme.js."""
import re,json,collections
UE="""100 101 102 104 110 120 122 123 124 127 129 131 132 133 140 141 142 150a 150b 150c 150d 151 153 155 160a 160b 160c 160d 160e 161b 161g 162 163 170 172 173 174 175 180 420 421 950 951 952 953 954 955 957 959 960 961 962 964 965 966 967 968 969 200 202 210 211 212 213 214 215 218 219 220 221 222 223 224 226 227 228 234 235 239 242 243 246 249 250 251 252 260 261 262 263 270 280 281 282 283 284 285 290 296 297 300 301 302 304 306 307 308 309 310 315 316 319 320 321 322 325 326 327 330 331 332 333 334 335 336 337 338 339 340 341 343 350 351 352 353 354 355 356 357 363 380 385 392 400 401 402 403 404 405 406 407 410 412 413 414 415 416 417 418 422 423 425 426 427 431 432 433 434 435 436 440 442 444 445 450 451 452 456 459 460 461 462 463 464 465 466 468 469 470 471 472 473 474 475 476 477 479 481 482 483 491 492 493 494 495 499 500 501 503 504 507 508 509 511 512 513 514 515 516 517 520 521 522 523 524 525 526 527 528 529 530 534 535 536 538 541 551 552 553 554 555 556 558 559 570 574 575 576 577 578 579 585 586 620 621 622 623 624 625 626 627 628 629 630 631 632 633 634 635 640 641 650 900 901 902 903 904 905 907 914 920 927 938 939 941 942 943 944 948 949 999 1103 1105 1200 1201 1202 1203 1204 1205 1206 1207 1208 1209 1404 1410 1412 1413 1414 1420 1422 1440 1442 1450 1451 1452 1505 1517 1518 1519 1520 1521""".split()
def s(*x):
    r=[]
    for i in x:r+=[str(k) for k in range(i[0],i[1]+1)] if isinstance(i,tuple) else [str(i)]
    return r
base={c:{} for c in UE}
def met(cle,val,codes):
    for c in codes:base.setdefault(c,{})[cle]=val
# r : retiré en Europe ; a : maladie confirmée par une agence ; w : avertissement obligatoire ; c : CIRC 2B ; o : OMS déconseille
met("r","Interdit dans les aliments en Europe depuis 2022 : l'EFSA ne le considère plus comme sûr (2021)",["171"])
met("r","N'est plus autorisé dans les aliments en Europe",s(128,154,216,217,240,924))
met("a","L'Anses confirme une association avec le cancer colorectal (2022)",s((249,252)))
met("w","Avertissement obligatoire en Europe : peut avoir des effets sur l'activité et l'attention des enfants",s(102,104,110,122,124,129))
met("c","Classé cancérogène possible (2B) par le CIRC, sur des preuves limitées",s(320,951))
met("o","L'OMS le déconseille pour contrôler son poids (2023)",s(950,951,952,954,955,957,959,960,961,962,969))
# d : dépassement de la dose sûre selon l'EFSA. h : fréquent, m : possible chez les gros consommateurs
met("d","h",s(155,(210,213),(220,224),(226,228),(338,341),343,407,(450,452),459,473,481,482,(491,495),(620,625)))
met("d","m",s(131,133,142,"150c",(432,436),321,960))
# n : associations dans la cohorte NutriNet-Santé ; x : substance naturellement présente dans les aliments, laissée sans risque connu
for v,l in {"cancer, diabète de type 2 et hypertension (2026)":s(202),"cancer et diabète de type 2 (2026)":s(262,316,"150a",250,224),"cancer (2026)":s(252,(220,223),(226,228),261,263,315),
 "diabète de type 2 (2026)":s(282,338,"150b","150c","150d"),"diabète de type 2 (2024)":s(340,412,414,415),"cancer et diabète de type 2 (2024)":s(407),"cancer et maladies cardiovasculaires (2023-2024)":s(471),
 "maladies cardiovasculaires et diabète de type 2 (2023-2024)":s(472),"maladies cardiovasculaires (2023)":s(460,461,464,466,468),"cancer et maladies cardiovasculaires (2022)":s(950,951),"maladies cardiovasculaires (2022)":s(955)}.items():met("n",v,l)
for v,l in {"diabète de type 2 (2026)":s(100,163,301,307,330,392),"cancer et diabète de type 2 (2026)":s("160a",260),"maladies cardiovasculaires (2026)":s(300),"diabète de type 2 (2024)":s(331)}.items():met("n",v,l);met("x",1,l)
# k : contaminant préoccupant ; i : autre réserve
met("k","Peut contenir du 4-MEI, classé cancérogène possible par le CIRC",["150c","150d"])
met("i","Effet laxatif en cas d'excès : mention obligatoire au-delà de 10 % du produit",s(420,421,953,(964,968)))
met("i","L'EFSA estime qu'une partie des Européens dépasse la dose sûre d'aluminium (2008)",s(173,(520,523),541,(554,556),558,559))
met("i","Usage très restreint en Europe",s(123,127))
met("i","Données de sécurité incomplètes, ou marge faible chez les gros consommateurs",s(174,214,215,218,219,310,319))
met("i","Le talc est classé cancérogène probable par le CIRC (2024), surtout pour d'autres voies que l'alimentation",s(553))
met("i","Interdit dans les bonbons gélifiés en Europe : risque d'étouffement",s(425))
# Avis EFSA (lien, année, dose journalière admissible) et noms français : taxonomie ouverte d'Open Food Facts
CORR={"200","202","171",*s((220,228))}  # avis cités dans la taxonomie remplacés depuis
noms,avis=collections.OrderedDict(),{}
for b in open("/tmp/add.txt").read().split("\n\n"):
    m=re.search(r"^en: ?E(\d+)([a-z]?)",b,re.M)
    if not m:continue
    for c in dict.fromkeys([m[1]+m[2],m[1]]):
        if c not in base:continue
        f=re.search(r"^fr: ?(.*)",b,re.M) or re.search(r"^en: ?(.*)",b,re.M)
        l=[x.strip() for x in f[1].split(",") if x.strip() and not re.match(r"\s*e ?\d",x,re.I)]
        if l and c not in noms:noms[c]=l[0][0].upper()+l[0][1:]
        u=re.search(r"^efsa_evaluation_url:en: ?(https?://\S+)",b,re.M)
        if u and c not in avis and c not in CORR and re.search(r"efsa|2903/",u[1]) and "xlsx" not in u[1]:
            y=re.search(r"^efsa_evaluation_date:en: ?(\d{4})",b,re.M);j=re.search(r"^efsa_evaluation_adi:en: ?([\d.]+)\s*$",b,re.M)
            avis[c]=(u[1].replace("http://","https://"),y and int(y[1]),j and float(j[1]))
avis["171"]=("https://www.efsa.europa.eu/en/news/titanium-dioxide-e171-no-longer-considered-safe-when-used-food-additive",2021,None)
NOMS={"171":"Dioxyde de titane","405":"Alginate de propylène glycol","423":"Gomme arabique modifiée","440":"Pectines","456":"Polyaspartate de potassium","499":"Phytostérols","530":"Oxyde de magnésium","534":"Tartrate de fer","640":"Glycine","250":"Nitrite de sodium","471":"Mono- et diglycérides d'acides gras","472":"Esters de mono- et diglycérides","150a":"Caramel ordinaire","150b":"Caramel de sulfite caustique","150c":"Caramel ammoniacal","150d":"Caramel au sulfite d'ammonium","160a":"Carotènes","470":"Sels d'acides gras","960":"Glycosides de stéviol (stévia)","553":"Silicates de magnésium et talc","927":"Carbamide","943":"Butane et isobutane","479":"Huile de soja oxydée","407":"Carraghénanes","450":"Diphosphates","451":"Triphosphates","452":"Polyphosphates"}
ordre=sorted(base,key=lambda c:(int(re.match(r"\d+",c)[0]),c));lignes=[]
for c in ordre:
    o={"e":NOMS.get(c) or noms.get(c) or "E"+c,**base[c]}
    if c in avis:
        u,y,j=avis[c];o["u"]=u
        if y:o["y"]=y
        if j:o["j"]=j
    lignes.append(f'"{c}":'+json.dumps(o,ensure_ascii=False,separators=(",",":")))
open("/home/claude/ma-note/additifs.js","w").write("""/* Base des additifs. Clés : e nom, r retiré en Europe, a maladie confirmée par une agence, w avertissement obligatoire, c CIRC, o OMS,
d dose sûre dépassée selon l'EFSA (h souvent, m parfois), n association NutriNet-Santé, x naturellement présent dans les aliments, k contaminant, i autre réserve, u/y/j avis EFSA, année, dose journalière admissible (mg/kg).
Statut : annexe II du règlement (CE) 1333/2008. Noms et liens EFSA : taxonomie Open Food Facts (ODbL). Fichier produit par un script. */
const ADDITIFS={
"""+",\n".join(lignes)+"};\n")
print(len(ordre),"additifs,",len(avis),"liens EFSA, sans nom:",[c for c in ordre if not(NOMS.get(c) or noms.get(c))])
