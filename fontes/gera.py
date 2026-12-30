import random,re,json,collections
random.seed(1914)
EX={}
def carrega():
    B=[];b=None
    for l in open('fatos.txt',encoding='utf8'):
        l=l.strip()
        if not l: continue
        if l[0]=='#':
            n,d=l[2:].split('|');b=dict(nome=n,doc=d,f=[]);B.append(b);continue
        c,r=l.split('|',1);
        for x in r.split(';'):
            x,_,e=x.strip().partition(' !');b['f'].append((int(c),x));
            if e:EX[x]=int(e)
    return B
cap=lambda s:s[0].upper()+s[1:]
def gera():
    out=[];src=[]
    def S(label,doc):
        if [label,doc] not in src: src.append([label,doc])
        return src.index([label,doc])
    def add(t,n,q,r,certa,erradas,s,d=None,f=None):
        o=[certa]+erradas
        assert len(o)==4 and len({x.lower() for x in o})==4,(q,o)
        x=dict(n=n,q=q,r=r,o=o,s=s,t=t,f=f or q)
        if d:x['d']=d
        out.append(x)
    cont=0;B=carrega();random.shuffle(B);GREG={'Mateus','Lucas','Atos'}
    for b in B:
        F=b['f'];nome=b['nome'];s=S('Conteúdo de '+nome,b['doc']);mx=max(c for c,_ in F)
        for c,x in F:
            fid=nome+str(c)+x
            irm=[y for k,y in F if k==c and y!=x]
            dica='No mesmo capítulo: '+irm[0]+'.' if irm else f"Fica na {'primeira' if c<=mx/2 else 'segunda'} metade do livro."
            viz=[k for k in range(max(1,c-9),min(mx,c+9)+1) if k!=c and k!=EX.get(x)]
            add('cap',3,f'Em que capítulo de {nome} lemos que {x}?',f'{nome} {c}',f'Capítulo {c}',[f'Capítulo {k}' for k in random.sample(viz,3)],s,dica,fid)
            longe=[y for k,y in F if abs(k-c)>=3 and EX.get(y)!=c]
            add('oque',2,f'O que é relatado no capítulo {c} de {nome}?',f'{nome} {c}',cap(x),[cap(y) for y in random.sample(longe,3)],s,dica,fid)
            dep=[(k,y) for k,y in F if k>=c+2];ks=sorted({k for k,_ in dep})
            if len(ks)>=3:
                e=[random.choice([p for p in dep if p[0]==k]) for k in random.sample(ks,3)]
                add('ordem',2,f'Qual destes relatos aparece primeiro no livro de {nome}?',f'{nome} {c}',cap(x),[cap(y) for _,y in e],s,f'Os outros três ficam do capítulo {min(k for k,_ in e)} em diante.',fid)
            ant=[(k,y) for k,y in F if k<=c-2];ks=sorted({k for k,_ in ant})
            if len(ks)>=3 and cont<345 and random.random()<.8:
                e=[random.choice([p for p in ant if p[0]==k]) for k in random.sample(ks,3)];cont+=1
                add('ultimo',2,f'Qual destes relatos aparece por último no livro de {nome}?',f'{nome} {c}',cap(x),[cap(y) for _,y in e],s,f'Os outros três ficam até o capítulo {max(k for k,_ in e)}.',fid)
            if nome=='Gênesis' or nome=='Êxodo': outros=[o['nome'] for o in B if o is not b and o['nome'] not in GREG]
            elif nome in('Mateus','Lucas'): outros=[o['nome'] for o in B if o['nome'] not in('Mateus','Lucas')]
            else: outros=[o['nome'] for o in B if o is not b and o['nome'] not in('Mateus','Lucas')]+['Daniel','Rute']
            add('livro',1,f'Em que livro da Bíblia lemos que {x}?',f'{nome} {c}',nome,random.sample(outros,3),s,'Fica nas Escrituras '+('Gregas Cristãs.' if nome in GREG else 'Hebraicas.'),fid)
    T=collections.defaultdict(list);k=None
    for l in open('tabelas.txt',encoding='utf8'):
        l=l.rstrip('\n')
        if l.startswith('# '):k=l[2:]
        elif l:T[k].append(l.split('|'))
    L=T['livros'];nm=[x[0] for x in L];s=S('Tabela dos livros da Bíblia','1001060002')
    def outras(col,val,pool=None,evita=()):
        v=sorted({x[col] for x in (pool or L) if x[col] and x[col]!=val and x[col] not in evita});return random.sample(v,3)
    r='Tabela dos livros da Bíblia'
    for i,(n,w,p,a) in enumerate(L):
        g=i>=39;met=L[39:] if g else L[:39]
        fam=('Samuel','Gade e Natã','Samuel, Gade e Natã');sal=('Salomão','Salomão, Agur e Lemuel')
        ev=[z for z in (fam if w in fam else sal if w in sal else ())]
        onde=f'Foi escrito em: {p}.' if p else None
        add('escritor',1 if w.split()[-1]==n else 2,f'Quem escreveu o livro de {n}?',r,w,outras(1,w,met,ev),s,onde)
        pal=[z for z in L if z[1]!=w and not(set(re.findall(r'[A-Z]\w+',w))&set(re.findall(r'[A-Z]\w+',z[1])))]
        add('escreveu',2,f'Qual destes livros foi escrito por {w[0].lower()+w[1:] if w.startswith("O ") else w}?'.replace('por o ','pelo '),r,n,[z[0] for z in random.sample([z for z in pal if z[0]!=n],3)],s,onde,'esc'+n)
        if p:
            chave=set(re.findall(r'[A-ZÉ]\w+',p));pp=[z for z in met if z[2] and not chave&set(re.findall(r'[A-ZÉ]\w+',z[2]))]
            add('lugar',3,f'Onde foi escrito o livro de {n}?',r,p,outras(2,p,pp),s,f'O escritor foi {w}.')
        if a:
            num=lambda z:int(re.findall(r'\d+',z)[0]);aa=[z for z in met if z[3] and abs(num(z[3])-num(a))>=(3 if g else 8)]
            add('ano',3,f'Quando terminou a escrita do livro de {n}?',r,cap(a.replace('c. ','cerca de ')),[cap(z.replace('c. ','cerca de ')) for z in outras(3,a,aa)],s,f'O escritor foi {w}.')
        perto=[z for z in nm[max(0,i-5):i+6]]
        if i<65:add('depois',2,f'Na ordem da Bíblia, que livro vem logo depois de {n}?',r,nm[i+1],random.sample([z for z in perto if z not in(n,nm[i+1])],3),s,None)
        if i:add('antes',2,f'Na ordem da Bíblia, que livro vem logo antes de {n}?',r,nm[i-1],random.sample([z for z in perto if z not in(n,nm[i-1])],3),s,None)
        add('numero',3,f'Que posição o livro de {n} ocupa na ordem dos 66 livros?',r,f'{i+1}º',[f'{z+1}º' for z in random.sample([z for z in range(max(0,i-6),min(66,i+7)) if z!=i],3)],s,None)
        add('parte',1,f'Qual destes livros faz parte das Escrituras {"Gregas Cristãs" if g else "Hebraicas"}?',r,n,random.sample(nm[:39] if g else nm[39:],3),s,None,'parte'+n)
    for reino,docs in(('judá','de Judá'),('israel','de Israel')):
        R=T[reino];N=[x[0] for x in R]
        for i,(n,a,d) in enumerate(R):
            s=S('Tabela de profetas e reis (Parte 1)' if (i<10 if reino=='judá' else i<13) else 'Tabela de profetas e reis (Parte 2)','1001061206' if (i<10 if reino=='judá' else i<13) else '1001061215')
            r='Tabela: profetas e reis de Judá e de Israel';ti='a rainha' if n=='Atalia' else 'o rei';q=f'{ti} {n}, {docs}'
            viz=[z for z in N if z!=n]
            if d:add('reinou',3,f'Quanto tempo durou o reinado d{q}?',r,d,random.sample(sorted({x[2] for x in R if x[2] and x[2]!=d}),3),s,None if not a else f'Começou a reinar em {a}.')
            if a:add('inicio',3,f'Em que ano começou o reinado d{q}?',r,a,random.sample(sorted({x[1] for x in R if x[1] and x[1]!=a}),3),s,None if not d else f'O reinado durou {d}.')
            if i+1<len(N) and not(reino=='israel' and n in('Zinri',)):add('sucessor',3,f'Quem reinou logo depois d{q}?',r,N[i+1],random.sample([z for z in viz if z!=N[i+1]],3),s,None)
            if i and n!='Onri':add('antecessor',3,f'Quem reinou logo antes d{q}?',r,N[i-1],random.sample([z for z in viz if z!=N[i-1]],3),s,None)
    for fato,lug,ref,doc in T['jesus']:
        s=S('Principais acontecimentos da vida terrestre de Jesus',doc);P={'Jerusalém','Belém','Nazaré','Caná','Sicar','Cafarnaum','Naim','Tiberíades','Fenícia','Magadã'}
        add('onde',2,f'Em que lugar {fato}?',ref,lug,random.sample(sorted(P-{lug}),3),s)
    return out,src
if __name__=='__main__':
    o,s=gera();print(len(o),collections.Counter(x['t'] for x in o),s.__len__());random.shuffle(o)
    for x in o[:14]:print(x['q'],x['o'],x.get('d'))
