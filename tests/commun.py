"""Outils des tests d'affichage : petit serveur local, faux produits et fausse caméra. Aucun test n'appelle Internet."""
import functools,http.server,io,base64,pathlib,re,tempfile,threading
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
RACINE=pathlib.Path(__file__).resolve().parent.parent;TMP=pathlib.Path(tempfile.mkdtemp())
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
_s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Muet,directory=str(RACINE)))
threading.Thread(target=_s.serve_forever,daemon=True).start()
B=f"http://127.0.0.1:{_s.server_port}/"
def camera_code_barres():
    """Film d'une image de code-barres (3017620422003), pour la fausse caméra de Chromium."""
    im=Image.open(RACINE/"tests/ean.png").convert("RGB").resize((1280,720)).convert("YCbCr");y,u,v=im.split();f=TMP/"ean.y4m"
    f.write_bytes(b"YUV4MPEG2 W1280 H720 F10:1 Ip A0:0 C420jpeg\n"+(b"FRAME\n"+y.tobytes()+u.resize((640,360)).tobytes()+v.resize((640,360)).tobytes())*10);return f
def photo(t):
    im=Image.new('RGB',(300,300),'#f3f3f3');d=ImageDraw.Draw(im);d.rounded_rectangle((90,40,210,270),20,fill='#7a4a2b');d.rectangle((90,110,210,190),fill='white');d.text((110,140),t,fill='black');b=io.BytesIO();im.save(b,'PNG');return b.getvalue()
I="https://images.openfoodfacts.org/x/"
def ck(n):
    s=str(n).zfill(12);return s+str((10-sum(int(c)*(3 if i%2 else 1) for i,c in enumerate(s))%10)%10)
def prod(code,name,score,nova=4,add=[],img=True):
    return {"code":code,"product_name":name,"brands":"Marque","quantity":"400 g",**({"image_front_url":I+"a.jpg","image_front_small_url":I+"b.jpg"} if img else {}),"nutriscore":{"2023":{"score":score,"grade":"e","nutriscore_computed":1,"data":{"is_beverage":0,"components":{"negative":[{"id":"sugars","points":15,"value":56.3,"unit":"g"},{"id":"saturated_fat","points":10,"value":10.6,"unit":"g"}]}}}},
    "nutriments":{"energy-kj_100g":2252,"fat_100g":30.9,"saturated-fat_100g":10.6,"carbohydrates_100g":57.5,"sugars_100g":56.3,"proteins_100g":6.3,"salt_100g":.1},"nova_group":nova,"additives_tags":add,"ingredients_text":"x","labels_tags":[],"categories_tags":["en:spreads","en:sweet-spreads","en:hazelnut-spreads"],"last_modified_t":1790000000}
