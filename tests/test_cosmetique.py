"""Écrans des cosmétiques : fiche, rinçage, alternatives, recherche, historique, comparaison. Vraies fiches d'Open Beauty Facts, réseau simulé."""
import json,os,re
from commun import *
IB="https://images.openbeautyfacts.org/images/products/1/front_fr.3.200.jpg"
S={p["code"]:{**p,"image_front_small_url":IB,"image_front_url":IB} for p in json.loads((RACINE/"tests/cosmetiques.json").read_text(encoding="utf8"))}
BON,BAS,INTERDIT,SOLAIRE,DENT,RINCE="8718951247024","8712561485524","4005808236923","4005900363633","8710604754231","8710522644058"
VIDE,ALIMENT,JEU,ABSENT=[ck(i) for i in(71,72,73,74)]
S[VIDE]={"code":VIDE,"product_name":"Gel douche vanille","product_type":"beauty","categories_tags":["en:shower-gels"]}
PHOTO,ILLISIBLE=ck(75),ck(76)
for c in(PHOTO,ILLISIBLE):S[c]={"code":c,"product_name":"Lait corps","product_type":"beauty","images":{"1":{},"ingredients_ar":{},"ingredients_fr":{}}}
LISTE="Aqua, Glycerin, Cetearyl Alcohol, Dimethicone, Glyceryl Stearate, Carbomer, Phenoxyethanol, Sodium Hydroxide, Parfum, Limonene"
S[ALIMENT]={**prod(ALIMENT,"Pâte à tartiner",20),"product_type":"food"};S[JEU]={"code":JEU,"product_name":"Manette","product_type":"product"}
H={"access-control-allow-origin":"*"}
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={"width":390,"height":844});pg=cx.new_page();pg.set_default_timeout(6000);errs=[];vues=[]
    pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:"Content Security" in m.text and errs.append(m.text))
    panne={"x":False}
    def h(r):
        u=r.request.url;vues.append(u)
        if "//images." in u or "amazonaws" in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
        if "openbeautyfacts.org/api/v2/search" in u:
            if panne["x"]:return r.fulfill(status=503,headers=H)
            return r.fulfill(json={"products":[{**S[c],"lang":"fr"} for c in S if c in("3337875766326","3282779416139","3600551020419",BAS)]},headers=H)
        if "cgi/ingredients.pl" in u:
            assert "id=ingredients_fr" in u,u;return r.fulfill(json={"status":0,"ingredients_text_from_image":"Une peau douce. INGREDIENTS: "+LISTE+". 75000 PARIS" if PHOTO in u else "Une peau douce"},headers=H)
        if "openbeautyfacts.org/cgi" in u:return r.fulfill(json={"products":[S[BON],S[BAS],S[RINCE],S[VIDE]]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[{"code":ALIMENT,"product_name":"Pâte à tartiner"}]},headers=H)
        c=re.search(r"product/(\d+)",u).group(1);assert "product_type=all" in u,u
        return r.fulfill(json={"status":1,"product":S[c]},headers=H) if c in S else r.fulfill(status=404,json={"status":0},headers=H)
    for d in("openfoodfacts.org","openbeautyfacts.org","economie.gouv.fr","amazonaws.com"):cx.route(re.compile(d.replace(".","\\.")),h)
    R=lambda:pg.inner_text("#resultat").replace("\u00a0"," ");tete=lambda:pg.inner_text(".tete")
    vue=lambda n:os.environ.get("VUES") and pg.screenshot(path=os.environ["VUES"]+f"/c-{n}.png",full_page=True)
    def ouvrir(c):pg.evaluate(f"naviguer('#produit-{c}')");pg.wait_for_selector(f"#resultat >> text={c}");pg.wait_for_timeout(950)
    pg.goto(B);assert "l'appli le reconnaît toute seule" in pg.inner_text("#v-scanner")
    # Code tapé : l'appli reconnaît seule le cosmétique
    pg.fill("#code",BON);pg.press("#code","Enter");pg.wait_for_selector(".lecture b");pg.wait_for_timeout(900);vue("bon")
    assert "95" in pg.inner_text(".lecture") and "Très bon" in tete() and "Déodorant · reste sur la peau" in tete(),tete()
    t=R();assert "Ingrédients préoccupants" in t and "60 / 60" in t and "35 / 40" in t and "Parfum ou arôme" in t and "Aucun rappel trouvé" in t and "Nutri" not in t and "Mieux notés" not in t
    assert pg.locator(".tete img.photo").count()==1 and any("images.openbeautyfacts" in u for u in vues) and not any("amazonaws" in u for u in vues)
    # Mal noté : alternatives avant « Comparer », puis le détail avec le nom à chercher sur l'emballage
    ouvrir(BAS);pg.wait_for_selector("#resultat .liste li");vue("bas");t=R();assert pg.locator("#resultat .liste li").count()==3 and t.index("Mieux notés")<t.index("Comparer deux")<t.index("Où partent")
    assert "Sur l'emballage : Methylparaben" in t and "Très préoccupant" in t and pg.inner_text(".lecture b")=="12"
    # Le détail affiché tombe sur la note
    assert pg.evaluate("[...document.querySelectorAll('#resultat td.moins')].reduce((t,x)=>t+parseFloat(x.textContent.replace('−','')),0)")==88
    # Un critère replié reste replié quand la fiche se met à jour
    pg.click("text=Ingrédients préoccupants");pg.wait_for_timeout(100);pg.evaluate("afficher()");assert pg.locator("#resultat .critere").first.get_attribute("open") is None
    # Ingrédient interdit : alerte en tête ; panne des alternatives : on peut relancer
    panne["x"]=True;ouvrir(INTERDIT);vue("interdit");a=pg.inner_text("#resultat .alerte");assert "interdit en Europe" in a and "Butylphenyl methylpropional" in a and "note limitée à 24" not in R()
    pg.wait_for_selector("text=Open Beauty Facts ne répond pas");panne["x"]=False;pg.click("text=Relancer la recherche");pg.wait_for_selector("#resultat .liste li")
    ouvrir(SOLAIRE);vue("solaire");assert "emballage : Homosalate" not in R() and "Continue à te protéger du soleil" in R();ouvrir(DENT);vue("dentifrice");assert "Contient du fluor" in R() and "se rince" in tete()
    # Rinçage inconnu : fourchette, question, réponse gardée après rechargement, puis changée
    ouvrir(RINCE);vue("rincage");assert re.search(r"Entre 75\s+et 85",tete()) and "Où partent" not in R() and not pg.locator(".aiguille").count() and "Comparer" not in tete()
    pg.click("text=Oui, il se rince");assert pg.inner_text(".lecture b")=="85" and "indiqué par toi" in tete() and "Comparer" in tete()
    pg.wait_for_timeout(300);pg.goto("about:blank");pg.goto(B+"#produit-"+RINCE);pg.wait_for_selector(".lecture b");assert pg.inner_text(".lecture b")=="85"
    pg.click("text=Changer ma réponse");assert "Entre 75" in tete();pg.click("text=Non, il reste sur la peau");assert pg.inner_text(".lecture b")=="75";pg.click("text=Changer ma réponse")
    # Pas d'ingrédients, objet, code absent
    ouvrir(VIDE);vue("vide");assert "Pas de note" in R() and "pas encore ses ingrédients" in R() and pg.get_attribute("text=Compléter la fiche","href")=="https://fr.openbeautyfacts.org/produit/"+VIDE
    pg.evaluate(f"naviguer('#produit-{JEU}')");pg.wait_for_selector("text=ni un aliment ni un cosmétique");pg.evaluate(f"naviguer('#produit-{ABSENT}')");pg.wait_for_selector("text=Produit absent de la base")
    # Ingrédients seulement en photo : lus, notés avec ≈, et rangés par rôle
    ouvrir(PHOTO);vue("photo");t=R();assert pg.inner_text(".lecture b").strip("≈ ")=="90" and "≈" in pg.inner_text(".lecture") and "lus automatiquement sur une photo" in t,t
    pg.click("text=Voir les 10 ingrédients");t=R();vue("contenu");assert "Conservateurs" in t and "Phenoxyethanol" in t and "CosIng" in t and "En tête de liste" not in t
    ouvrir(ILLISIBLE);assert "Pas de note" in R()
    # Liste ajoutée à la main : texte refusé, puis noté, gardé après rechargement, corrigé
    pg.fill("#liste-ingredients","bonjour tout le monde");pg.click("text=Calculer la note");pg.wait_for_selector("text=Je ne reconnais pas assez");pg.evaluate("afficher()");assert pg.input_value("#liste-ingredients")=="bonjour tout le monde"
    vue("saisie");pg.fill("#liste-ingredients",LISTE);pg.click("text=Calculer la note");pg.wait_for_selector(".lecture b");pg.wait_for_timeout(950);vue("saisie-note");assert pg.inner_text(".lecture b")=="90" and "≈" not in pg.inner_text(".lecture") and "En tête de liste, donc les plus présents : Aqua, Glycerin et Cetearyl alcohol" in R(),R()
    pg.goto("about:blank");pg.goto(B+"#produit-"+ILLISIBLE);pg.wait_for_selector(".lecture b");pg.click("text=Corriger ma liste");assert "Limonene" in pg.input_value("#liste-ingredients")
    pg.fill("#liste-ingredients",LISTE.replace(", Limonene",""));pg.click("text=Calculer la note");pg.wait_for_timeout(950);assert pg.inner_text(".lecture b")=="95" and not pg.locator("#liste-ingredients").count()
    # Produit absent : le cosmétique est créé dans le téléphone et se retrouve dans l'historique
    pg.evaluate(f"naviguer('#produit-{ABSENT}')");pg.wait_for_selector("text=Est-ce un cosmétique");vue("absent");pg.fill("#nom-produit","Baume <b>maison</b>");pg.fill("#liste-ingredients",LISTE);pg.click("text=Calculer la note");pg.wait_for_selector(".lecture b")
    pg.goto("about:blank");pg.goto(B+"#historique");pg.wait_for_selector("#liste li");assert "Baume <b>maison</b>" in pg.locator("#liste li").first.inner_text();pg.click("#liste li a >> nth=0");pg.wait_for_selector(".lecture b");pg.wait_for_timeout(950);assert pg.inner_text(".lecture b")=="90"
    # Les réglages des aliments ne changent pas un cosmétique
    pg.evaluate("strict=true;reg.additifs=2;garder()");ouvrir(BAS);assert pg.inner_text(".lecture b")=="12" and not pg.locator(".onglets").count();pg.evaluate("strict=false;reg.additifs=1;garder()")
    # Historique commun
    ouvrir(ALIMENT);assert "Nutrition" in R();pg.click("nav >> text=Historique");pg.wait_for_selector("#liste li");vue("historique");l=pg.locator("#liste li").all_inner_texts();t="\n".join(l)
    assert "Aliment · Marque" in l[0] and "Cosmétique · Vaseline" in l[1] and "75–85" in t and not any("Manette" in x for x in l),l
    assert "–" in next(x for x in l if "vanille" in x)
    # Recherche : choix du type, idées adaptées, notes affichées, provisoire comprise
    pg.click("nav >> text=Rechercher");assert "Yaourt" in pg.inner_text("#trouves");pg.get_by_role("radio",name="Cosmétiques").check();assert "Crème mains" in pg.inner_text(".puces") and pg.get_attribute("#mots","placeholder")=="crème mains";vue("idees")
    pg.click(".puces button >> nth=0");pg.wait_for_selector("#trouves li");vue("recherche");t=pg.inner_text("#trouves");assert "95" in t and "12" in t and "75–85" in t
    n=len(vues);pg.get_by_role("radio",name="Aliments").check();pg.wait_for_selector("#trouves >> text=Pâte à tartiner");assert any("search.openfoodfacts" in u for u in vues[n:])
    # Comparer : seulement entre cosmétiques
    ouvrir(BON);pg.click("#resultat >> text=Comparer deux cosmétiques");pg.wait_for_selector("text=Avec quel cosmétique");vue("choix");t=pg.inner_text("#duel");assert "Pâte à tartiner" not in t and "Vaseline" in t and "Scanner le deuxième cosmétique" in t
    pg.click("text=Chercher par nom");pg.wait_for_selector("#avec:not([hidden])");assert pg.get_by_role("radio",name="Cosmétiques").is_checked()
    pg.evaluate(f"naviguer('#comparer-{BON}-{ALIMENT}')");pg.wait_for_selector("#message:not([hidden])");assert "ne se comparent pas" in pg.inner_text("#message") and "cosmétique" in pg.inner_text("#duel h1");vue("melange")
    pg.evaluate(f"naviguer('#comparer-{ALIMENT}')");pg.wait_for_selector("text=Avec quel produit");assert "Vaseline" not in pg.inner_text("#duel")
    def duel(x,y):pg.evaluate(f"naviguer('#comparer-{x}-{y}')");pg.wait_for_selector(".bilan");pg.wait_for_timeout(400);return pg.inner_text("#duel").replace("\u00a0"," ")
    t=duel(BON,BAS);vue("duel");assert "83 points de plus" in t and "Ingrédients signalés" in t and "Pour 100 g" not in t and "réglages" not in t and "Allergies" in t and "Comparer avec un autre cosmétique" in t,t
    t=duel(RINCE,DENT);assert "au moins 9 points de plus" in t,t
    t=duel(RINCE,"3600551020419");assert "au moins 10 points" in t;t=duel(RINCE,"5029053550152");assert "Impossible de les départager" in t and "se rince" in t,t
    t=duel(BON,VIDE);assert "Impossible" in t and "pas encore ses ingrédients" in t and "inconnu" in t and "ci-dessous" not in t,t
    # Réglages : le barème affiché vient des mêmes constantes que le calcul
    pg.click("nav >> text=Réglages");vue("reglages");t=pg.inner_text("#cosmetiques");assert pg.locator("#cosmetiques tr").count()==6 and all(x in t for x in("−60","−40","−20","−8","−25","−5"))
    # Petit écran et texte agrandi : rien ne déborde
    mesure=os.environ.get("MESURE") and open(os.environ["MESURE"],encoding="utf8").read()
    for w,z in((320,100),(390,200),(390,100)):
        pg.set_viewport_size({"width":w,"height":700});pg.evaluate(f"document.documentElement.style.fontSize='{z}%'")
        for x in["#scanner","#rechercher","#historique","#reglages",f"#comparer-{BON}",f"#comparer-{BON}-{BAS}"]+["#produit-"+c for c in(BON,BAS,INTERDIT,SOLAIRE,DENT,RINCE,VIDE,PHOTO,ABSENT)]:
            pg.evaluate(f"naviguer('{x}')");pg.wait_for_timeout(1000 if mesure and z==100 else 150);l=pg.evaluate("document.documentElement.scrollWidth");assert l<=w,(w,z,x,l)
            if mesure and z==100:
                m=json.loads(pg.evaluate(mesure));print(w,x,{k:v for k,v in m.items() if v and k!="zones"},[z for z in m["zones"] if not re.search("Anses|CosIng|listes|RappelConso|Open",z)])
    assert not errs,errs;print("cosmétiques ok");b.close()
