import re,os
from commun import *
MAL,PROV,BIEN,PLAFOND=[ck(i) for i in(61,62,63,64)]
S={MAL:prod(MAL,"Pâte à tartiner",20,4),PROV:prod(PROV,"Barre inconnue",12),BIEN:prod(BIEN,"Muesli",0,1)}
for c in(PROV,):S[c].pop("nova_group");S[c].pop("ingredients_text")
S[BIEN]["nutriments"].update({"sugars_100g":5,"saturated-fat_100g":1})
# Critère inconnu, mais l'additif à risque élevé fixe déjà la limite : pas de fourchette à montrer.
S[PLAFOND]=prod(PLAFOND,"Jambon",-5,4,["en:e250"]);S[PLAFOND].pop("nova_group");S[PLAFOND]["nutriments"].update({"sugars_100g":1,"saturated-fat_100g":1});S[PLAFOND]["labels_tags"]=["en:organic"]
H={"access-control-allow-origin":"*"}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":390,"height":844}).new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    def h(r):
        u=r.request.url
        if "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
        if "categories%3A" in u:
            def alt(i):
                x=prod(ck(400+i),"",0,3);x.pop("nutriscore");x["nutriments"].update({"sugars_100g":5,"saturated-fat_100g":1});return {**x,"product_name":f"Mieux {i}","nutriscore_score":1+i,"nutriscore_grade":"b","lang":"fr"}
            return r.fulfill(json={"hits":[alt(i) for i in range(4)]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
        return r.fulfill(json={"status":1,"product":S[re.search(r"product/(\d+)",u).group(1)]},headers=H)
    for d in("openfoodfacts.org","economie.gouv.fr","amazonaws.com"):pg.route(re.compile(d.replace(".","\\.")),h)
    def ouvrir(c):pg.goto(B+"#produit-"+c);pg.wait_for_selector(f"#resultat >> text={c}");pg.wait_for_timeout(700)
    vue=lambda n:os.environ.get("VUES") and pg.screenshot(path=os.environ["VUES"]+f"/f-{n}.png")
    haut=lambda s:pg.locator(s).first.bounding_box()["y"]
    comparer="#resultat a.bouton:has-text('Comparer avec un autre produit')"
    # Mal noté : deux alternatives visibles au-dessus du menu, puis « Comparer » en contour, puis le détail
    ouvrir(MAL);vue("mal");l=pg.locator("#resultat .liste li");assert l.count()>=3
    x=l.nth(1).bounding_box();assert x["y"]+x["height"]<=haut("nav"),x
    assert haut("#resultat .liste")<haut(comparer)<haut("text=Où partent les points") and pg.locator(comparer+".clair").count()==1 and pg.locator(comparer).count()==1
    # Deux notes égales : une seule affichée
    assert not pg.locator(".onglets").count() and not pg.locator(".seconde").count() and pg.locator(".aiguille").count()==1
    # Bien noté : « Comparer » reste le bouton principal, dans la première carte
    ouvrir(BIEN);vue("bien");assert pg.locator(".tete a.bouton:not(.clair)").count()==1 and pg.locator(comparer).count()==1
    # Provisoire : la fourchette en grand, sans aiguille ni note précise en tête
    ouvrir(PROV);vue("prov");bas,maxi=pg.evaluate(f"noter(vus.get('{PROV}').p).plage");t=pg.inner_text(".tete")
    assert re.search(rf"Entre {bas}\s+et {maxi}",t) and "Note provisoire" in t and "≈" not in t and not pg.locator(".aiguille").count(),t
    assert "liste d'ingrédients et le degré de transformation" in t and "Valeurs connues" not in t
    assert pg.locator(".cadran .plein").count()==len([v for v in range(0,1001,25) if bas*10<=v<=maxi*10])
    pg.click("text=Voir ce qui manque");pg.wait_for_timeout(100);pg.evaluate("afficher()");t=pg.inner_text(".tete");assert "Valeurs connues pour 100 g" in t and "≈" in t,t
    pg.set_viewport_size({"width":320,"height":640});assert pg.evaluate("document.documentElement.scrollWidth")==320;pg.set_viewport_size({"width":390,"height":844})
    # Fourchette réduite à une seule valeur : pas de « Entre 49 et 49 »
    ouvrir(PLAFOND);assert pg.evaluate(f"noter(vus.get('{PLAFOND}').p).plage")==[49,49] and "≈49" in pg.inner_text(".lecture") and "Entre" not in pg.inner_text(".tete")
    # Réglages modifiés : les deux notes, ou les deux fourchettes, reviennent
    pg.evaluate("reg.transformation=0;garder()");ouvrir(MAL);vue("reg");assert pg.locator(".onglets button").count()==2 and "tes réglages" in pg.inner_text(".seconde")
    pg.evaluate("reg.transformation=1;reg.additifs=2;garder()");ouvrir(PROV);assert re.search(r"\d+ à \d+",pg.inner_text(".onglets"));pg.click(".onglets button >> nth=1");assert re.search(rf"Entre {bas}\s+et {maxi}",pg.inner_text(".lecture"))
    assert not errs,errs;print("fiche ok",bas,maxi);b.close()
