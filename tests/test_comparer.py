import re,datetime
from commun import *
A,Z,E,SANS,RAPPEL,PROV,PANNE,ABSENT=[ck(i) for i in(41,42,43,44,45,46,47,48)]
def simple(c,nom,score,nova=1,bio=True,**o):
    q=prod(c,nom,score,nova);q["nutriscore"]["2023"]["data"]["components"]={"negative":[]}
    q["nutriments"].update({"sugars_100g":5,"saturated-fat_100g":1});q["labels_tags"]=["en:organic"] if bio else [];q.update(o);return q
S={A:prod(A,"Pétales au chocolat",3,3,[]),Z:simple(Z,"Muesli aux fruits",0),E:simple(E,"Muesli croustillant",0,bio=False),
 SANS:{**prod(SANS,"Bière",0),"nutriscore":{"2023":{"nutriscore_computed":0,"not_applicable_category":"en:alcoholic-beverages"}}},
 RAPPEL:simple(RAPPEL,"Flocons rappelés",0),PROV:simple(PROV,"Granola",0),PANNE:simple(PANNE,"Avoine",0)}
HIER=(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=1)).isoformat()
S[PROV].pop("nova_group")
FAUX='window.BarcodeDetectionAPI={prepareZXingModule(){},BarcodeDetector:class{async detect(){return window.CODE?[{rawValue:window.CODE}]:[]}}}'
INIT='window.N=0;const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{N++;return o(c)};'
H={"access-control-allow-origin":"*"}
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
    for iphone in(False,True):
        pg=b.new_context(viewport={"width":390,"height":844},permissions=["camera"]).new_page();errs=[];st={"panne":True};pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:"Content Security" in m.text and errs.append(m.text))
        pg.add_init_script(INIT+("Object.defineProperty(navigator,'standalone',{value:true});" if iphone else ""))
        def h(r):
            u=r.request.url
            if "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
            if "economie" in u:return r.fulfill(json={"results":[{"date_publication":HIER,"motif_rappel":"Listeria","lien_vers_la_fiche_rappel":"https://rappel.conso.gouv.fr/fiche-rappel/1/Interne"}] if RAPPEL.lstrip("0") in u else []},headers=H)
            if "search.open" in u:return r.fulfill(json={"hits":[{"code":Z,"product_name":"Muesli aux fruits","brands":["F"]}] if "muesli" in u else []},headers=H)
            c=re.search(r"product/(\d+)",u).group(1)
            if c==PANNE and st["panne"]:return r.fulfill(status=503,headers=H)
            return r.fulfill(json={"status":1,"product":S[c]},headers=H) if c in S else r.fulfill(status=404,json={"status":0},headers=H)
        for d in("openfoodfacts.org","economie.gouv.fr","amazonaws.com"):pg.route(re.compile(d.replace(".","\\.")),h)
        pg.route("**/lecteur.js",lambda r:r.fulfill(body=FAUX,content_type="text/javascript"))
        ev=pg.evaluate;D=lambda:pg.inner_text("#duel");titre=lambda:pg.inner_text(".bilan").replace("\u00a0"," ")
        # La règle de sécurité de la page interdit wait_for_function : on interroge la page à la place.
        def attendre(js):
            for _ in range(80):
                if ev(js):return
                pg.wait_for_timeout(50)
            raise AssertionError("jamais vrai : "+js)
        def duel(x,y):ev(f"naviguer('#comparer-{x}-{y}')");attendre(f"!!duel&&duel.map(d=>d.p.code).join()==='{x},{y}'&&duel.every(d=>d.rappels)")
        pg.goto(B);url=pg.url;ev(f"naviguer('#produit-{A}')")
        # Historique vide, puis scan du deuxième produit
        pg.click("#resultat >> text=Comparer avec un autre produit");pg.wait_for_selector("text=Avec quel produit");assert "Aucun autre produit" in D() and "Pétales au chocolat" in D()
        ev(f"window.CODE='{Z}'");pg.click("text=Scanner le deuxième produit");pg.wait_for_selector("#duel .bilan");pg.wait_for_timeout(300)
        n=ev("[noter(vus.get('%s').p).note,noter(vus.get('%s').p).note]"%(A,Z));assert titre()==f"Muesli aux fruits : {n[1]-n[0]} points de plus",titre()
        assert pg.locator(".cote.mieux").count()==1 and "Muesli" in pg.inner_text(".cote.mieux") and ev("N")==1 and not pg.is_visible("#avec")
        # Le deuxième produit entre dans l'historique, avec sa note, et y reste après rechargement
        assert ev("histo.map(h=>h.code)")==[Z,A] and ev("histo[0].note")==n[1],ev("histo.map(h=>[h.code,h.note])")
        q=pg.context.new_page();q.goto(B+"#historique");q.wait_for_selector("#liste li");assert "Muesli aux fruits" in q.inner_text("#liste li >> nth=0") and str(n[1]) in q.inner_text("#liste li >> nth=0")
        # Il se retire comme les autres
        q.click("#liste li >> nth=0 >> .retirer");q.wait_for_timeout(200);q.reload();q.wait_for_selector("#liste li");assert q.locator("#liste li").count()==1;q.close()
        # Le détail affiché tombe sur la note, limite comprise
        assert "Note limitée" in D() and "Riche en sucres" in D()
        for i in(0,1):
            pts=ev(f"[...document.querySelectorAll('.ecart')].map(e=>e.querySelectorAll('.rang')[{i}]).filter(Boolean).reduce((t,x)=>t+parseFloat(x.lastChild.textContent.replace(',','.')),0)")
            moins=ev("noter(vus.get('%s').p).plafond"%(A,Z)[i]);assert abs(pts-moins-n[i])<=.6,(i,pts,moins,n)
        assert "56,3 g" in D() and pg.locator(".cent .bas").count()==2,D()
        if iphone:
            assert pg.url==url;pg.click("#retour");assert pg.is_visible("#v-scanner") and pg.is_visible("#avec") and "Pétales" in pg.inner_text("#avec")
            pg.click("#retour");assert "Avec quel produit" in D()
        else:assert pg.url.endswith(f"#comparer-{A}-{Z}")
        # Recherche par nom ; la même liste, sans comparaison, ouvre la fiche
        ev(f"naviguer('#comparer-{A}')");pg.wait_for_selector("text=Chercher par nom");pg.click("text=Chercher par nom");pg.wait_for_selector("#avec:not([hidden])");pg.fill("#mots","muesli");pg.press("#mots","Enter");pg.wait_for_selector("#trouves li a")
        assert pg.get_attribute("#trouves li a","href")==f"#comparer-{A}-{Z}"
        pg.click("nav a[href='#rechercher']");pg.wait_for_selector("#avec",state="hidden");assert pg.get_attribute("#trouves li a","href")=="#produit-"+Z
        # Historique : le produit en cours n'y est pas proposé
        pg.click("#trouves li a");pg.wait_for_selector("#resultat .lecture");pg.click("#resultat >> text=Comparer avec un autre produit");pg.wait_for_selector("#duel .liste a");assert pg.locator("#duel .liste a").count()==1;pg.click("#duel .liste a");pg.wait_for_selector("#duel .bilan");assert "Muesli" in titre()
        pg.click(".cote >> nth=0 >> text=Changer");pg.wait_for_selector("text=Avec quel produit");assert "Pétales" in pg.inner_text("#duel .fiche")
        # Cas particuliers
        duel(Z,E);assert titre()=="Les deux se valent" and "5 points d'écart" in D() and not pg.locator(".mieux").count();assert pg.inner_text(".cent thead").split()==["Premier","Second"],pg.inner_text(".cent thead")
        duel(A,SANS);assert titre()=="Impossible de les départager" and "alcoolisées" in D() and "D'où vient" not in D()
        duel(A,RAPPEL);assert titre()=="Vérifie d'abord le rappel" and "Listeria" in pg.inner_text("#duel .alerte") and not pg.locator(".mieux").count()
        duel(PROV,E);assert titre()=="Impossible de les départager" and "Donnée absente" in D() and "Provisoire" in D()
        duel(A,PROV);assert re.match(r"Granola : au moins \d+ points de plus",titre()),titre()
        ev(f"naviguer('#comparer-{A}-{A}')");pg.wait_for_selector("#message:not([hidden])");assert "même produit" in pg.inner_text("#message") and "Avec quel produit" in D()
        ev(f"naviguer('#comparer-{A}-{ABSENT}')");attendre(f"document.querySelector('#message').innerText.includes('{ABSENT}')");assert "Pétales" in pg.inner_text("#duel .fiche") and ABSENT not in ev("histo.map(h=>h.code)")
        ev(f"naviguer('#comparer-{A}-{PANNE}')");pg.wait_for_selector("text=Réessayer");st["panne"]=False;pg.click("text=Réessayer");pg.wait_for_selector("#duel .bilan")
        # Les réglages changent la comparaison
        ev(f"reg.bio=0;naviguer('#comparer-{Z}')");pg.wait_for_selector("text=Avec quel produit");duel(Z,E);assert titre()=="Même note";ev("reg.bio=1")
        for x,y in((A,Z),(A,RAPPEL),(Z,E)):
            pg.set_viewport_size({"width":320,"height":640});duel(x,y);assert ev("document.documentElement.scrollWidth")==320
        pg.set_viewport_size({"width":390,"height":844})
        ev("naviguer('#comparer-123')");pg.wait_for_selector("#v-scanner:not([hidden])");assert not errs,errs
        print("iPhone ok" if iphone else "navigateur ok",n)
    import os
    if os.environ.get("VUES"):
        for k,(x,y) in enumerate(((A,Z),(A,RAPPEL),(PROV,E))):duel(x,y);pg.wait_for_timeout(300);pg.screenshot(path=os.environ["VUES"]+f"/duel{k}.png",full_page=True)
        ev(f"naviguer('#comparer-{A}')");pg.wait_for_timeout(300);pg.screenshot(path=os.environ["VUES"]+"/duel3.png",full_page=True);ev(f"naviguer('#produit-{A}')");pg.wait_for_timeout(500);pg.screenshot(path=os.environ["VUES"]+"/duel4.png",full_page=True)
    b.close()
