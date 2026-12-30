import glob, json, re, collections
out, eds, seen, bad = [], [], {}, 0
fix = {"|Reuel|Labão|Betuel|Hobabe": "|Reuel|Labão|Betuel|Hamor",
       "Quem escondeu 100 profetas de Jezabel em cavernas?": "Quem escondeu 100 profetas de Jeová em cavernas para salvá-los de Jezabel?"}
for f in sorted(glob.glob("q[0-9].txt")):
    ed = None
    for n, l in enumerate(open(f, encoding="utf8"), 1):
        l = l.strip()
        if not l: continue
        for a, b in fix.items(): l = l.replace(a, b)
        if l.startswith("# "):
            d, doc = l[2:].split("|"); eds.append([d, doc]); ed = len(eds) - 1; continue
        p = l.split("|")
        if len(p) != 7 or p[0] not in "123" or len(set(x.lower() for x in p[3:])) != 4:
            print("ERRO", f, n, l); bad += 1; continue
        k = re.sub(r"\W", "", p[1].lower())
        if k in seen: print("repetida", f, n, p[1]); continue
        seen[k] = 1
        out.append(dict(id=f"{eds[ed][1]}-{sum(q['e']==ed for q in out)+1}", n=int(p[0]), q=p[1], r=p[2], o=p[3:], e=ed))
for q in out:
    if q["r"] in ("Atos","Jonas"): q["r"] = "Despertai! " + eds[q["e"]][0]
import gera
novas, fontes = gera.gera()
src = [["Despertai!, " + d, doc] for d, doc in eds]
for q in out: q["s"] = q.pop("e")
base = len(src); src += fontes; n0 = len(out)
for i, x in enumerate(novas):
    x["s"] += base
    if x["r"].split()[0] == "Tabela" or x["r"].startswith("Tabela"): x["r"] = "Tabela"
    out.append(dict(id=f"g{i+1}", **x))
assert len({q["id"] for q in out}) == len(out)
D = "../"
with open(D + "perguntas.json", "w", encoding="utf8") as g:
    g.write('{"fontes":' + json.dumps(src, ensure_ascii=False) + ',\n"perguntas":[\n' + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in out) + "\n]}\n")
print("da Despertai!:", n0, "novas:", len(novas), "total:", len(out), collections.Counter(q["n"] for q in out))
