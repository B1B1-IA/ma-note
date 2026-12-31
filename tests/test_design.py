import re
from commun import *
A,PROV,VIEUX=ck(71),ck(72),ck(73)
S={A:prod(A,"muesli raisin,datte",0,1),PROV:prod(PROV,"Barre inconnue",12),VIEUX:prod(VIEUX,"Marque",20,4)}
S[A]["brands"]="Bjorg, bjorg, Autre";S[A]["quantity"]="375 g e";S[PROV].pop("nova_group");S[PROV].pop("ingredients_text")
S[A]["nutriments"].update({"energy-kj_100g":1500,"fat_100g":7,"saturated-fat_100g":1,"carbohydrates_100g":60,"sugars_100g":5,"proteins_100g":10})
S[A]["nutriscore"]["2023"].update({"grade":"b"})
H={"access-control-allow-origin":"*"};rappel={"ok":True}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":390,"height":844}).new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    def h(r):
        u=r.request.url
        if "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H) if rappel["ok"] else r.abort()
        if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
        return r.fulfill(json={"status":1,"product":S[re.search(r"product/(\d+)",u).group(1)]},headers=H)
    for d in("openfoodfacts.org","economie.gouv.fr","amazonaws.com"):pg.route(re.compile(d.replace(".","\\.")),h)
    def ouvrir(c):pg.goto(B+"#produit-"+c);pg.wait_for_selector(f"#resultat >> text={c}");pg.wait_for_timeout(500)
    codes=lambda:pg.evaluate("histo.map(h=>h.code)")
    # Noms et marques présentés proprement
    ouvrir(VIEUX);assert pg.inner_text(".identite p >> nth=0")=="400 g"
    ouvrir(PROV);ouvrir(A);assert pg.inner_text(".nom")=="Muesli raisin, datte" and pg.inner_text(".identite p >> nth=0")=="Bjorg, Autre, 375 g",pg.inner_text(".identite")
    # Confiance repliée seulement si tout va bien, et elle reste ouverte après un nouveau dessin
    v=pg.locator(".controle");assert pg.evaluate("controler(courant.p).points.every(x=>x.ok)"),pg.evaluate("controler(courant.p).points.filter(x=>!x.ok)")
    assert not v.is_visible();pg.click("text=Voir les vérifications");pg.wait_for_timeout(100);pg.evaluate("afficher()");assert v.is_visible()
    ouvrir(PROV);assert v.is_visible() and not pg.locator("text=Voir les vérifications").count()
    # Une vérification de rappel impossible reste visible
    rappel["ok"]=False;pg.evaluate("ouverts.clear()");pg.reload();ouvrir(A);pg.wait_for_timeout(500);assert v.is_visible() and "impossible" in v.inner_text();rappel["ok"]=True
    # Historique par jour, fourchette pour une note provisoire
    pg.evaluate(f"histo.find(h=>h.code==='{VIEUX}').date=new Date(2020,0,5,12).getTime();histo.sort((a,b)=>b.date-a.date);ecrireMem('historique',histo)")
    pg.goto(B+"#historique");pg.wait_for_selector("#liste li");assert pg.locator("#liste h2").all_inner_texts()==["Aujourd'hui","5 janvier 2020"]
    bas,haut=pg.evaluate(f"histo.find(h=>h.code==='{PROV}').plage");assert f"{bas}–{haut}" in pg.inner_text("#liste") and "≈" not in pg.inner_text("#liste")
    # Retirer puis annuler : même ordre, y compris après rechargement
    avant=codes();pg.click("#liste .retirer >> nth=1");assert len(codes())==2;pg.click("#annuler button");assert codes()==avant and not pg.is_visible("#annuler");pg.reload();pg.wait_for_selector("#liste li");assert codes()==avant
    pg.click("text=Tout effacer");pg.click("text=Confirmer");assert codes()==[];pg.click("#annuler button");assert codes()==avant and pg.locator("#liste li").count()==3
    ouvrir(A);avant=codes();pg.click("text=Ce n'est pas mon produit");pg.wait_for_selector("#v-scanner:not([hidden])");assert A not in codes() and pg.is_visible("#annuler");pg.click("#annuler button");assert codes()==avant
    # Comparaison : même fourchette que sur la fiche
    pg.goto(B+f"#comparer-{A}-{PROV}");pg.wait_for_selector(".cote");assert f"{bas}–{haut}" in pg.inner_text(".duo") and pg.evaluate("[...document.querySelectorAll('.cote .n')].every(e=>e.scrollWidth<=e.parentElement.clientWidth)")
    # Réglages : explications repliées, mises en garde visibles
    pg.goto(B+"#reglages");t=pg.inner_text("#v-reglages");assert "pas un avis médical" in t and "l'emballage fait foi" in t and "restent sur ce téléphone" in t and "22,5 g" not in t
    pg.click("text=Quand la note est limitée");assert "22,5 g" in pg.inner_text("#v-reglages")
    # Petit écran, puis texte agrandi à 200 % : rien ne déborde, menu lisible
    for w,taille in((320,"100%"),(390,"200%")):
        pg.set_viewport_size({"width":w,"height":844})
        for v2 in("scanner","rechercher","historique","reglages","produit-"+PROV,f"comparer-{A}-{PROV}"):
            pg.goto(B+"#"+v2);pg.evaluate(f"document.documentElement.style.fontSize='{taille}'");pg.wait_for_timeout(500)
            assert pg.evaluate("document.documentElement.scrollWidth")<=w,(w,v2,pg.evaluate("document.documentElement.scrollWidth"))
            assert pg.evaluate("[...document.querySelectorAll('nav a')].every(a=>a.scrollWidth<=a.clientWidth+1)"),(w,v2)
    # Barre flottante : la fin de chaque écran reste lisible au-dessus d'elle, et le bandeau « Annuler » ne la recouvre pas
    pg.set_viewport_size({"width":390,"height":844})
    for v2 in("scanner","historique","reglages","produit-"+PROV):
        pg.goto(B+"#"+v2);pg.evaluate("document.documentElement.style.fontSize=''");pg.wait_for_timeout(500);pg.evaluate("scrollTo(0,99999)");pg.wait_for_timeout(100)
        bas_page,menu=pg.evaluate("[document.querySelector('.vue:not([hidden])').getBoundingClientRect().bottom,document.querySelector('nav').getBoundingClientRect().top]");assert bas_page<=menu,(v2,bas_page,menu)
    pg.goto(B+"#historique");pg.click("#liste .retirer >> nth=0");x=pg.locator("#annuler").bounding_box();assert x["y"]+x["height"]<=pg.locator("nav").bounding_box()["y"],x
    assert not errs,errs;print("design ok",bas,haut);b.close()
