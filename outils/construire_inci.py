"""Construit inci.json : les noms d'ingrédients cosmétiques reconnus en Europe, rangés par famille d'après leur fonction officielle.

Usage : python construire_inci.py ingredients-cosing-obf.txt, copie de CosIng (Commission européenne) publiée par Open Beauty Facts :
https://github.com/openfoodfacts/openfoodfacts-server/blob/main/taxonomies/beauty/ingredients-cosing-obf.txt"""
import json,pathlib,re,sys,unicodedata
norm=lambda s:re.sub(r"[^A-Z0-9]+"," ","".join(c for c in unicodedata.normalize("NFD",s.upper()) if not unicodedata.combining(c))).strip()
# Un ingrédient a souvent plusieurs fonctions : la première famille trouvée dans cet ordre gagne.
FAMILLES=[("Filtres solaires","uv-filter"),("Colorants","cosmetic-colorant hair-dyeing"),("Contre la transpiration","antiperspirant"),("Conservateurs","preservative"),("Retiennent l'eau","humectant moisturising"),
  ("Nettoient et font mousser","cleansing foaming"),("Adoucissent et protègent","emollient"),("Eau et solvants","solvent"),("Parfument","perfuming flavouring"),("Donnent la texture","gel-forming emulsion-stabilising"),
  ("Adoucissent et protègent","skin-conditioning skin-protecting soothing smoothing refatting hair-conditioning detangling nail-conditioning"),
  ("Action ciblée","antidandruff antiplaque deodorant antiseborrhoeic bleaching abrasive hair-fixing hair-waving-or-straightening depilatory tanning reducing oxidising keratolytic"),
  ("Protègent la formule","antioxidant chelating buffering uv-absorber light-stabilizer stabilising anticorrosive"),
  ("Donnent la texture","viscosity-controlling emulsifying surfactant foam-boosting film-forming binding bulking opacifying pearlescent absorbent anticaking antistatic plasticiser hydrotrope propellant"),
  ("Action ciblée","oral-care antimicrobial tonic refreshing astringent"),("Protègent la formule","denaturant antifoaming"),("Parfument","masking")]
# Noms courants absents de cette copie, ou écrits autrement sur les emballages français.
AJOUTS={"Adoucissent et protègent":"HELIANTHUS ANNUUS SEED OIL|SUNFLOWER SEED OIL|ALOE BARBADENSIS LEAF JUICE|SIMMONDSIA CHINENSIS SEED OIL|OLEA EUROPAEA FRUIT OIL|VITIS VINIFERA SEED OIL|SWEET ALMOND OIL|SOYBEAN OIL|COCONUT OIL|BEESWAX|COPERNICIA CERIFERA CERA|MINERAL OIL|HYDROGENATED CASTOR OIL|HYDROGENATED POLYISOBUTENE|ISOHEXADECANE|PPG 15 STEARYL ETHER|PPG 14 BUTYL ETHER|CETYL ESTERS|LANOLIN ALCOHOL|AVENE THERMAL SPRING WATER|AVENE AQUA|VITREOSCILLA FERMENT|FRUCTOOLIGOSACCHARIDES|MEL EXTRACT|HONEY|MENTHA PIPERITA LEAF WATER|CAPRYLOYL SALICYLIC ACID",
  "Retiennent l'eau":"GLYCERINE|1 2 HEXANEDIOL|SODIUM PCA|HYDROLYZED HYALURONIC ACID|PEG 32","Nettoient et font mousser":"COCO GLUCOSIDE|PALM KERNEL ACID|SAVON",
  "Donnent la texture":"HYDROXYETHYLCELLULOSE|HYDROXYPROPYL STARCH PHOSPHATE|SODIUM CETEARYL SULFATE|SORBITAN STEARATE|SORBITAN CAPRYLATE|PEG 40 HYDROGENATED CASTOR OIL|PEG 40 STEARATE|PEG 8 DISTEARATE|ACACIA SENEGAL GUM|MAGNESIUM ALUMINUM SILICATE|ALUMINUM STEARATES|CORN STARCH",
  "Colorants":"CI 77891|CI 14700|CI 15985|CI 47005|CI 42090|YELLOW 5|YELLOW 6|RED 4|RED 33|BLUE 1","Parfument":"FRAGRANCE|PERFUME|PARFUM FRAGRANCE|FRAGRANCE PARFUM|STEVIA REBAUDIANA EXTRACT","Action ciblée":"CHARCOAL POWDER"}
NOMS=list(dict.fromkeys(n for n,_ in FAMILLES));sortie={n:set() for n in NOMS+["Rôle non précisé"]};vus=set()
for k,l in AJOUTS.items():sortie[k]|=set(l.split("|"));vus|=set(l.split("|"))
for bloc in pathlib.Path(sys.argv[1]).read_text(encoding="utf8").split("\n\n"):
    nom=re.search(r"^en: *(.+)$",bloc,re.M);f=re.search(r"^inci_functions:en: *(.+)$",bloc,re.M)
    if not nom:continue
    f={x.strip().removeprefix("en:") for x in f[1].split(",")} if f else set()
    famille=next((n for n,l in FAMILLES if f&set(l.split())),"Rôle non précisé")
    noms=[x for l in re.findall(r"^(?:en|fr): *(.+)$",bloc,re.M) for x in re.split(r", (?!\d)",l)]
    for n in map(norm,[*noms,*(re.sub(r"\([^()]*\)"," ",x) for x in noms)]):
        # Trop court ou trop long pour être cherché sans erreur dans un texte.
        if 3<=len(n)<=80 and re.search("[A-Z]{2}",n) and n not in vus:vus.add(n);sortie[famille].add(n)
assert len(vus)>20000 and "GLYCERIN" in vus,len(vus)
pathlib.Path(__file__).parent.parent.joinpath("inci.json").write_text(json.dumps({k:"|".join(sorted(v)) for k,v in sortie.items()},ensure_ascii=False,separators=(",",":")),encoding="utf8",newline="\n")
print(len(vus),"noms",{k:len(v) for k,v in sortie.items()})
