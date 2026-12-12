"""Reproduce the two non-visual additions to the QA-approved www build."""
from pathlib import Path
import json,re,hashlib,csv
from PIL import Image,ImageDraw

TEXT = {
 'nb': {'exportFailed':'Eksport mislyktes','exportFailedText':'Sikkerhetskopien kunne ikke lagres. Prøv igjen.'},
 'en': {'exportFailed':'Export failed','exportFailedText':'Could not save your backup. Please try again.'},
}

def apply(www, manifest):
    index=www/'index.html';s=index.read_text(encoding='utf-8')
    m=re.search(r'(<script\b[^>]*\bid="glP34Resources"[^>]*>)(.*?)(</script>)',s,re.S);assert m
    # Preserve all original resource bytes; add two keys after each exportReadyText entry.
    payload=m[2];resources=json.loads(payload)
    for lang,values in TEXT.items():
        d=resources[lang]['dialogs'];assert not (set(values)&set(d))
        old='"exportReadyText":'+json.dumps(d['exportReadyText'],ensure_ascii=False,separators=(',',':'))
        assert payload.count(old)==1
        payload=payload.replace(old,old+','+json.dumps(values,ensure_ascii=False,separators=(',',':'))[1:-1],1)
    s=s[:m.start(2)]+payload+s[m.end(2):]
    assert s.count('<head>')==1 and 'rel="icon"' not in s
    s=s.replace('<head>','<head><link rel="icon" href="favicon.ico" type="image/x-icon">',1)
    index.write_text(s,encoding='utf-8')
    # Reuse the already-delivered provisional Android vector icon, not new art.
    im=Image.new('RGB',(108,108),'#0E1430');d=ImageDraw.Draw(im)
    def rect(x,y,x2,y2,c):d.rectangle((x,y,x2-1,y2-1),fill=c)
    rect(25,25,83,83,'#E9B966');rect(29,29,79,79,'#252F49')
    for x,y,x2,y2 in [(32,32,46,46),(48,32,62,46),(32,48,46,62)]:rect(x,y,x2,y2,'#58B3B3')
    for x,y,x2,y2 in [(64,32,76,46),(48,48,62,62),(32,64,46,76)]:rect(x,y,x2,y2,'#F7CF83')
    for x,y,x2,y2 in [(64,48,76,62),(48,64,62,76),(64,64,76,76)]:rect(x,y,x2,y2,'#8697D4')
    d.polygon([(55,48),(57,53),(62,55),(57,57),(55,62),(53,57),(48,55),(53,53)],fill='#FFF4CB')
    f=www/'favicon.ico';assert not f.exists();im.save(f,format='ICO',sizes=[(16,16),(32,32),(48,48)])
    digest=hashlib.sha256(f.read_bytes()).hexdigest()
    with manifest.open('a',newline='') as out:csv.writer(out).writerow(['image/x-icon','favicon.ico',f.stat().st_size,digest,digest])
    print('PASS CP03 GL34 keys (nb/en) and local favicon')

if __name__=='__main__':
    root=Path(__file__).resolve().parents[1];apply(root/'www',root/'asset_manifest.csv')
