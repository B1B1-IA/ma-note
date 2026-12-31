import re
from commun import *
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2).new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    H={"access-control-allow-origin":"*"}
    def h(r):
        u=r.request.url
        if "wsrv.nl" in u or "//images." in u:return r.fulfill(body=photo("P"),content_type="image/png")
        if "economie" in u:return r.fulfill(json={"results":[]},headers=H)
        if "search.open" in u:return r.fulfill(json={"hits":[]},headers=H)
        return r.fulfill(json={"status":1,"product":prod(re.search(r"product/(\d+)",u).group(1),"Dessert allégé",-10,1,["en:e951","en:e950","en:e451","en:e471","en:e331","en:e412"])},headers=H)
    for d in("wsrv.nl","openfoodfacts.org","economie.gouv.fr"):pg.route(re.compile(d.replace(".","\\.")),h)
    
    pg.goto(B+"#produit-"+ck(9));pg.wait_for_timeout(1500);pg.click("summary >> nth=1");pg.wait_for_timeout(200);pg.locator("nav").evaluate("e=>e.style.position='static'")
    pg.goto(B+"#reglages");pg.click("#additifs summary >> nth=0");pg.click("#additifs summary >> nth=1");pg.wait_for_timeout(200)
    pg.set_viewport_size({"width":320,"height":640});assert pg.evaluate("document.documentElement.scrollWidth")==320 and not errs;print("320 px ok");b.close()
