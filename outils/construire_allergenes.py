"""Construit allergenes.js : parfums et extraits à étiqueter un par un en Europe (annexe III du règlement 1223/2009, seuil de 0,001 %).

Usage : python construire_allergenes.py annexe_III.csv, fichier exporté depuis CosIng, la base des cosmétiques de la Commission européenne."""
import csv,json,pathlib,re,sys,unicodedata
norm=lambda s:re.sub(r"[^A-Z0-9]+"," ","".join(c for c in unicodedata.normalize("NFD",s.upper()) if not unicodedata.combining(c))).strip()
# Noms français des plus courants ; les autres gardent leur nom d'étiquette.
FR={"BENZYL ALCOHOL":"Alcool benzylique","CINNAMYL ALCOHOL":"Alcool cinnamylique","CITRAL":"Citral","EUGENOL":"Eugénol","ISOEUGENOL":"Isoeugénol","COUMARIN":"Coumarine","GERANIOL":"Géraniol","LINALOOL":"Linalol","LIMONENE":"Limonène","CITRONELLOL":"Citronellol","BENZYL BENZOATE":"Benzoate de benzyle","BENZYL CINNAMATE":"Cinnamate de benzyle","ALPHA ISOMETHYL IONONE":"Alpha-isométhyl ionone","EVERNIA PRUNASTRI EXTRACT":"Mousse de chêne","EVERNIA FURFURACEA EXTRACT":"Mousse d'arbre","TURPENTINE":"Térébenthine","METHYL SALICYLATE":"Salicylate de méthyle","CAMPHOR":"Camphre","MENTHOL":"Menthol","VANILLIN":"Vanilline","LINALYL ACETATE":"Acétate de linalyle","BENZALDEHYDE":"Benzaldéhyde","TERPINEOL":"Terpinéol","PINENE":"Pinène","GERANYL ACETATE":"Acétate de géranyle","EUGENYL ACETATE":"Acétate d'eugényle","CITRUS LIMON PEEL OIL":"Huile essentielle de citron","CITRUS AURANTIUM DULCIS PEEL OIL":"Huile essentielle d'orange","CITRUS AURANTIUM BERGAMIA PEEL OIL":"Huile essentielle de bergamote","LAVANDULA ANGUSTIFOLIA OIL":"Huile essentielle de lavande","MENTHA PIPERITA OIL":"Huile essentielle de menthe poivrée","EUCALYPTUS GLOBULUS LEAF OIL":"Huile essentielle d'eucalyptus","ROSA DAMASCENA FLOWER OIL":"Huile essentielle de rose","CANANGA ODORATA FLOWER OIL":"Huile essentielle d'ylang-ylang","PELARGONIUM GRAVEOLENS FLOWER OIL":"Huile essentielle de géranium","MYROXYLON PEREIRAE RESIN":"Baume du Pérou"}
AUSSI={"368":["EUGENYL ACETATE"],"157":["ALPHA DAMASCONE","BETA DAMASCONE","ROSE KETONE"]}
rows=list(csv.reader(open(sys.argv[1],encoding="utf-8-sig")));debut=next(i for i,r in enumerate(rows) if r and r[0]=="Reference Number");sortie={}
for r in rows[debut+1:]:
    r+=[""]*16
    if not re.search(r"0[.,]001\s*%",r[6]+r[7]):continue
    # Déjà comptés dans les ingrédients préoccupants.
    if re.search("HYDROXYTOLUENE|^BENZYL SALICYLATE",norm(r[2])):continue
    noms=[] if r[0]=="368" else [norm(x) for x in re.split(r"[;,\n]",r[13])+re.split(r"[;,\n]",r[2])]
    noms=list(dict.fromkeys(n for n in noms+AUSSI.get(r[0],[]) if len(n)>4))
    # Un nom français sert aussi à lire les listes écrites en français.
    fr=next((FR[n] for n in noms if n in FR),None);assert noms,r[:3]
    sortie[fr or noms[0].capitalize()]=list(dict.fromkeys(noms+([norm(fr)] if fr and "essentielle" not in fr else [])))
assert len(sortie)>70,len(sortie)
pathlib.Path(__file__).parent.parent.joinpath("allergenes.js").write_text("/* Produit par outils/construire_allergenes.py : ne pas modifier à la main. Source : CosIng, annexe III du règlement européen 1223/2009. Nom affiché, puis noms d'étiquette. */\nconst ALLERGENES="+json.dumps(sortie,ensure_ascii=False,separators=(",",":")).replace("],","],\n")+";\n",encoding="utf8",newline="\n")
print(len(sortie),"allergènes")
