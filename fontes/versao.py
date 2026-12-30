"""Rode depois de mudar qualquer arquivo do jogo: avisa os aplicativos instalados de que há versão nova."""
import hashlib,pathlib,re
d=pathlib.Path(__file__).resolve().parent.parent;h=hashlib.sha256()
for a in ['index.html','app.js','perguntas.json','mqtt.min.js','manifest.webmanifest','letras/figtree.woff2','letras/young-serif.woff2','icones/192.png']:h.update((d/a).read_bytes())
s=d/'sw.js';s.write_text(re.sub(r"VERSAO='[^']*'",f"VERSAO='{h.hexdigest()[:10]}'",s.read_text(),count=1));print(h.hexdigest()[:10])
