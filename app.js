/* Desafio Sabe Dizer: jogo individual, em grupo e online. Sem servidor próprio: as salas usam
   um serviço público de mensagens (MQTT), e o aparelho de quem cria a sala conduz a partida. */
{
const $=i=>document.getElementById(i),T=30000,LET='ABCD',NV=['','Fácil','Média','Difícil'],SITE='https://linotj77.github.io/jbiblico/';
const PONTES=self.JB_PONTES||{M:'wss://mqtt.eclipseprojects.io:443/mqtt',S:'wss://public:public@public.cloud.shiftr.io:443/mqtt',E:'wss://broker.emqx.io:8084/mqtt',H:'wss://broker.hivemq.com:8884/mqtt'},RAIZ='jbiblico/v1';
const semRede=!!self.claude; /* dentro do Claude, a página não pode abrir conexões */
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=ms=>{const s=ms/1000;return s<60?s.toFixed(1).replace('.',',')+' s':Math.floor(s/60)+' min '+Math.floor(s%60)+' s'};
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const chave=n=>String(n).trim().toLowerCase();
const plural=(n,a,b)=>n+' '+(n===1?a:b);

/* ---------- perguntas ---------- */
let Q=[],by={},FONTES=[];
const sorteia=(n,ids)=>{
  const ja=ids.map(i=>by[i]).filter(Boolean),fora=new Set(ids),fatos=new Set(ja.map(q=>q.f).filter(Boolean)),resp=new Set(ja.filter(q=>!q.t).map(q=>q.o[0].toLowerCase())),ult=ja.at(-1)?.t;
  let vistas=new Set(store.get('sd-vistas',[]));
  const ok=q=>q.n===n&&!fora.has(q.id)&&(q.t?!fatos.has(q.f):!resp.has(q.o[0].toLowerCase()));
  let c=Q.filter(q=>ok(q)&&!vistas.has(q.id));
  if(!c.length){vistas=new Set([...vistas].filter(i=>by[i]&&by[i].n!==n));c=Q.filter(ok)}
  if(!c.length)c=Q.filter(q=>!fora.has(q.id));
  if(!c.length)return;
  /* mistura: 6 em cada 10 da Despertai!, o resto alternando os tipos de pergunta */
  const a=c.filter(q=>!q.t),b=c.filter(q=>q.t&&q.t!==ult);
  if(a.length&&(Math.random()<.6||!b.length))c=a;
  else if(b.length){const tp=[...new Set(b.map(q=>q.t))],t=tp[Math.floor(Math.random()*tp.length)];c=b.filter(q=>q.t===t)}
  const q=c[Math.floor(Math.random()*c.length)];vistas.add(q.id);store.set('sd-vistas',[...vistas]);return q};
const nivelSolo=i=>i<5?1:i<12?2:Math.random()<.65?3:2;
const nivelGrupo=(i,n)=>i<n*.35?1:i<n*.75?2:3;
const url=s=>'https://wol.jw.org/pt/wol/d/r5/lp-t/'+s[1];

/* ---------- som ---------- */
let som=store.get('sd-som',true),ac;
const tom=(f,d=.12,at=0,v=.07)=>{if(!som)return;try{ac??=new AudioContext();const o=ac.createOscillator(),k=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;o.type='triangle';k.gain.setValueAtTime(v,t);k.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(k).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}};
const bom=()=>[523,659,784].forEach((f,i)=>tom(f,.22,i*.1)),ruim=()=>{tom(196,.35);tom(147,.5,.18)};
const pintaSom=()=>{$('som').textContent=som?'Som ligado':'Som desligado';$('som').setAttribute('aria-pressed',som)};

/* ---------- telas ---------- */
const TELAS=['home','grupo','online','espera','game','podio','fim'];
const tela=(v,foco)=>{if($(v).hidden){for(const i of TELAS)$(i).hidden=i!==v;scrollTo(0,0)}const r=['home','fim'].includes(v);$('rk').hidden=!r;if(r)placar();if(foco)$(foco).focus({preventScroll:true})};
let lastS=-1;
const relogio=(e,ativo)=>{const s=Math.ceil((T-e)/1000);$('arc').setAttribute('stroke-dashoffset',100*e/T);if(s!==lastS){lastS=s;$('seg').textContent=s;$('rel').classList.toggle('fim',s<=5);if(ativo&&s<=5&&s>0)tom(620,.07)}};
/* o: textos; e: {sel,fora,certa,fechado} */
const opcoes=(o,e)=>{const box=$('ops');box.textContent='';o.forEach((x,k)=>{const b=el('button',null,'op'),s=el('span',x),nota=m=>s.append(el('small',m));b.dataset.k=k;b.append(el('i',LET[k]),s);
  const cortada=e.fora?.includes(k),aberta=e.certa!=null;
  if(cortada)b.classList.add('fora');b.disabled=!!(cortada||e.fechado||aberta);
  if(!aberta){b.setAttribute('aria-pressed',e.sel===k);if(e.sel===k)b.classList.add('sel')}
  else if(k===e.certa){b.classList.remove('fora');b.classList.add('certa');nota(e.sel===k?'Você acertou':'Resposta certa')}
  else if(e.sel===k){b.classList.add('errada');nota('Sua resposta')}
  box.append(b)})};
const fonte=(titulo,r,s)=>{const i=$('info');i.textContent='';const a=el('a',s[0]);a.href=url(s);a.target='_blank';a.rel='noopener';i.append(el('b',titulo+' '),(r&&r!=='Tabela'?r+'. ':'')+'Fonte: ',a)};

/* ---------- jogo individual, sem limite ---------- */
let g=null,t0=0,raf=0,tempo2=0;
const nova=()=>{g.nv=nivelSolo(g.i);const q=sorteia(g.nv,g.ids);if(!q)return false;g.ids.push(q.id);g.q=q.id;g.ord=mix([0,1,2,3]);g.fora=[];g.sel=null;g.dica=false;g.fase='q';g.el=0;return true};
const comeca=nome=>{g={nome,i:0,certas:0,ms:0,ids:[],aj:{}};nova();mostra(true)};
const gasto=()=>Math.min(T,g.el+performance.now()-t0);
const lamps=()=>{const a=g.certas%10||(g.certas&&g.fase==='r'?10:0);$('lamps').innerHTML=Array.from({length:10},(_,k)=>`<svg viewBox="0 0 68 50" class="l ${k<a?'on':''} ${k===a&&g.fase==='q'?'cur':''}"><use href="#corpo"/><use class="f" href="#fogo"/></svg>`).join('');$('lamps').setAttribute('aria-label',plural(g.certas,'lamparina acesa','lamparinas acesas'))};
const dicaTxt=q=>q.d||(q.r==='Tabela'?'Consulte a ordem: '+FONTES[q.s][0]:q.r.toLowerCase().includes(q.o[0].toLowerCase())?FONTES[q.s][0]+' (o texto entregaria a resposta)':q.r);
const mostra=foco=>{const q=by[g.q];tela('game');for(const i of['lamps','aj','conf'])$(i).hidden=false;$('turma').hidden=true;$('sair').textContent='Encerrar';
  $('jn').textContent=g.nome;$('jp').textContent=plural(g.certas,'acerto','acertos')+' em '+fmt(g.ms);
  $('nv').textContent='Pergunta '+(g.i+1)+' · '+NV[g.nv];$('q').textContent=q.q;lamps();
  opcoes(g.ord.map(i=>q.o[i]),{sel:g.sel,fora:g.fora,fechado:g.fase!=='q',certa:g.fase==='r'?g.ord.indexOf(0):null});
  for(const b of $('aj').children)b.disabled=g.fase!=='q'||!!g.aj[b.dataset.a];
  const inf=$('info'),cf=$('conf');inf.textContent='';
  if(g.fase==='q'){if(g.dica)inf.textContent='Dica: '+dicaTxt(q);cf.textContent='Confirmar';cf.disabled=g.sel===null;t0=performance.now();lastS=-1;cancelAnimationFrame(raf);roda()}
  else if(g.fase==='s'){inf.textContent='Resposta confirmada…';cf.disabled=true;clearTimeout(tempo2);tempo2=setTimeout(revela,900)}
  else{lastS=-1;relogio(g.el);fonte(g.tempo?'Tempo esgotado.':g.ok?'Certo!':'Não foi dessa vez.',q.r,FONTES[q.s]);cf.disabled=false;cf.textContent=g.ok?'Próxima pergunta':'Ver resultado'}
  if(foco)$('q').focus({preventScroll:true})};
const roda=()=>{if(!g||g.fase!=='q')return;const e=gasto();relogio(e,true);if(e>=T){g.tempo=true;g.sel=null;g.el=T;revela();return}raf=requestAnimationFrame(roda)};
const confirma=()=>{if(!g)return;if(g.fase==='q'){if(g.sel===null)return;const e=gasto();if(e>=T)return;g.el=e;g.fase='s';cancelAnimationFrame(raf);mostra()}
  else if(g.fase==='r'){if(g.ok){g.i++;nova()?mostra(true):acaba()}else acaba()}};
const revela=()=>{if(!g||g.fase==='r')return;cancelAnimationFrame(raf);g.fase='r';g.ok=!g.tempo&&g.ord[g.sel]===0;if(g.ok){g.certas++;g.ms+=g.el;bom()}else ruim();mostra()};
const ajuda=a=>{if(g?.fase!=='q'||g.aj[a])return;g.aj[a]=1;g.el=gasto();
  if(a==='duas'){g.fora=mix([0,1,2,3].filter(k=>g.ord[k]!==0)).slice(0,2);if(g.fora.includes(g.sel))g.sel=null}
  if(a==='texto')g.dica=true;
  if(a==='pular'){g.ms+=g.el;nova()}
  mostra(a==='pular')};

/* ---------- ranking ---------- */
let db=null,remoto=[],mundo={},meu=null,rks=[];const rkOk=()=>rks.some(c=>c.connected);
const limpa=r=>({id:String(r.id||''),nome:String(r.nome||'').slice(0,24),certas:Math.max(0,Math.min(5000,Math.floor(+r.certas)||0)),ms:Math.max(0,+r.ms||0),em:+r.em||0});
const melhor=(a,b)=>!b||a.certas>b.certas||a.certas===b.certas&&a.ms<b.ms;
const junta=l=>{const m={};for(const r of l.map(limpa)){if(!r.nome.trim()||!r.certas)continue;const k=chave(r.nome);if(melhor(r,m[k]))m[k]=r}return m};
const lista=()=>Object.values(junta([...remoto,...Object.values(mundo),...store.get('sd-placar',[])])).sort((a,b)=>b.certas-a.certas||a.ms-b.ms||a.em-b.em);
const tabela=(cab,linhas,meuI)=>{const t=el('table'),lin=(c,tag,cl)=>{const tr=el('tr',null,cl);c.forEach((x,i)=>tr.append(el(tag,x,i===4?'dt':'')));t.append(tr)};lin(cab,'th');linhas.forEach((c,i)=>lin(c,'td',i===meuI?'eu':''));return t};
const placar=()=>{const l=lista().slice(0,100),box=$('tb');box.textContent='';$('onde').textContent=db||rkOk()?'Este ranking é compartilhado.':'Por enquanto, só as partidas deste aparelho.';
  if(!l.length){box.append(el('p','Ninguém pontuou ainda. O primeiro lugar está livre.','vaz'));return}
  box.append(tabela(['','Jogador','Acertos','Tempo','Data'],l.map((r,i)=>[i+1,r.nome,r.certas,fmt(r.ms),r.em?new Date(r.em).toLocaleDateString('pt-BR'):'']),l.findIndex(r=>meu&&chave(r.nome)===meu)))};
const hash=s=>{let h=5381,k=52711;for(const c of s){h=(h*33^c.codePointAt(0))>>>0;k=(k*31^c.codePointAt(0))>>>0}return h.toString(36)+k.toString(36)};
const enviaRk=()=>{for(const c of rks){if(!c.connected||!c.leu)continue;for(const[k,r]of Object.entries(junta([...Object.values(mundo),...store.get('sd-placar',[])])))if(melhor(r,c.tem[k])){c.tem[k]=r;c.publish(RAIZ+'/rank/'+hash(k),JSON.stringify(r),{qos:1,retain:true})}}};
const rkP=new Set;const ligaRk=()=>{let tm;for(const p of Object.keys(PONTES)){if(rkP.has(p))continue;rkP.add(p);conecta(p,{}).then(c=>{c.tem={};rks.push(c);c.on('connect',()=>{if(!$('rk').hidden)placar();setTimeout(enviaRk,3500)});c.on('close',()=>{if(!$('rk').hidden)placar()});
  c.on('message',(t,m)=>{try{const r=limpa(JSON.parse(m)),k=chave(r.nome);if(!r.certas||!t.endsWith('/'+hash(k)))return;c.tem[k]=r;if(melhor(r,mundo[k]))mundo[k]=r;clearTimeout(tm);tm=setTimeout(()=>{if(!$('rk').hidden)placar()},300)}catch{}});
  c.subscribe(RAIZ+'/rank/+',{qos:1});if(!$('rk').hidden)placar();setTimeout(()=>{c.leu=true;enviaRk()},3500)}).catch(()=>rkP.delete(p))}};
const acaba=()=>{cancelAnimationFrame(raf);clearTimeout(tempo2);const r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),nome:g.nome,certas:g.certas,ms:Math.round(g.ms),em:Date.now()};meu=chave(g.nome);$('fx').textContent='';
  if(r.certas){store.set('sd-placar',[...store.get('sd-placar',[]),r].slice(-300));enviaRk();if(db){const{id,...d}=r;db.doc('partidas/'+id).set(d).catch(()=>{$('fx').textContent='Não foi possível gravar no ranking compartilhado. A partida ficou salva neste aparelho.'})}}
  const l=lista(),p=l.findIndex(x=>chave(x.nome)===meu);
  $('ft').textContent=r.certas>=10?'Que caminhada, '+g.nome+'!':'Fim de jogo, '+g.nome;
  $('fs').textContent=r.certas?'O tempo soma as perguntas certas e a que você pulou.':'Sem acertos, a partida não entra no ranking.';
  $('fa').textContent=r.certas;$('fm2').textContent=fmt(r.ms);$('fp').textContent=p<0?'–':p+1+'º';if(r.certas&&p>=0&&(l[p].certas!==r.certas||l[p].ms!==r.ms))$('fx').textContent='Sua melhor partida continua sendo a de '+plural(l[p].certas,'acerto','acertos')+' em '+fmt(l[p].ms)+'.';
  g=null;placar();tela('fim','ft')};

/* ---------- conexão ---------- */
let lib;
const carrega=()=>lib??=new Promise((ok,no)=>{if(self.mqtt)return ok();const s=document.createElement('script');s.src='mqtt.min.js';s.onload=ok;s.onerror=()=>{lib=null;no(Error('lib'))};document.head.append(s)});
const conecta=async(p,op)=>{if(semRede||navigator.onLine===false)throw Error('sem rede');await carrega();return new Promise((ok,no)=>{const c=mqtt.connect(PONTES[p],{clientId:'jb'+Math.random().toString(36).slice(2,12),keepalive:20,connectTimeout:8000,reconnectPeriod:2000,clean:true,...op});let fim=0;
  const t=setTimeout(()=>{if(!fim){fim=1;c.end(true);no(Error('tempo'))}},9000);c.on('error',()=>{});c.once('connect',()=>{if(!fim){fim=1;clearTimeout(t);ok(c)}})})};
/* tenta todas as pontes ao mesmo tempo e fica com a primeira da lista entre as que responderem logo */
const primeira=op=>new Promise((ok,no)=>{const ps=Object.keys(PONTES),pronta={};let falta=ps.length,fim=false,t=null;
  const escolhe=()=>{if(fim)return;fim=true;clearTimeout(t);const p=ps.find(p=>pronta[p]);for(const x of ps)if(x!==p)pronta[x]?.end(true);p?ok([p,pronta[p]]):no(Error('sem ponte'))};
  for(const p of ps)conecta(p,op(p)).then(c=>{if(fim){c.end(true);return}pronta[p]=c;if(p===ps[0])escolhe();else t??=setTimeout(escolhe,1500)}).catch(()=>{}).finally(()=>{if(!--falta)escolhe()})});
const manda=(c,t,o,cb)=>{try{c.publish(t,JSON.stringify(o),{qos:1},cb)}catch{}};

/* ---------- salas: grupo e online ---------- */
/* R: a sala neste aparelho. R.st é o estado que quem criou publica e todos desenham. */
let R=null,trava=null;
const eu=(()=>{let i;try{i=sessionStorage.getItem('jb-id');if(!i){i=Math.random().toString(36).slice(2,12);sessionStorage.setItem('jb-id',i)}}catch{i=Math.random().toString(36).slice(2,12)}return i})();
const topico=(c,x)=>RAIZ+'/sala/'+c+'/'+x;
const MAX=40,MAXPUB=10;
const acorda=async()=>{try{trava=await navigator.wakeLock?.request('screen')}catch{}};
const larga=(aviso)=>{if(!R)return;const r=R;R=null;cancelAnimationFrame(raf);clearInterval(r.pulso);clearInterval(r.vigia);clearTimeout(r.prox);trava?.release?.().catch(()=>{});trava=null;
  if(aviso){if(r.dono)manda(r.c,topico(r.cod,'dono'),{fase:'caiu'});else manda(r.c,topico(r.cod,'gente'),{t:'sai',id:eu})}
  setTimeout(()=>{try{r.c.end()}catch{}},400)};

/* quem cria a sala */
const cria=async({n,publica,nome,aviso})=>{aviso('Abrindo a sala…');const abc='23456789ABCDEFGHJKMNPQRSTUVWXYZ',cauda=Array.from({length:5},()=>abc[Math.floor(Math.random()*abc.length)]).join('');
  let c,cod;try{const[p,x]=await primeira(p=>({will:{topic:topico(p+cauda,'dono'),payload:'{"fase":"caiu"}',qos:1}}));c=x;cod=p+cauda}catch{}
  if(!c){aviso('Não foi possível conectar. Confira a internet e tente de novo.');return}
  R={dono:true,c,cod,ids:[],resp:{},st:{fase:'sala',cod,publica,n,i:-1,js:[{id:eu,nome,vivo:true,certas:0,ms:0,on:true}]}};aviso('');
  c.on('message',(t,m)=>{if(!R||R.c!==c)return;try{recebe(JSON.parse(m))}catch{}});c.subscribe(topico(cod,'gente'),{qos:1});
  R.pulso=setInterval(()=>{const s=R.st;if(s.fase==='sala'&&publica){const g=s.js.length;if(g>=2){R.falta=R.falta==null?20:g>=MAXPUB?Math.min(R.falta,5):R.falta;R.falta-=1;s.falta=Math.max(0,R.falta);if(R.falta<=0){R.falta=null;inicia();return}}else{R.falta=null;delete s.falta}
      R.tic=(R.tic||0)+1;if(R.tic%2)manda(c,RAIZ+'/salas',{cod,nome:s.js[0].nome,n:s.n,g});if(g>=2){espalha();return}}
    R.bat=(R.bat||0)+1;if(R.bat%3===0)espalha()},1000);
  acorda();espalha()};
const espalha=()=>{if(!R?.dono)return;manda(R.c,topico(R.cod,'dono'),R.st);aplica(R.st)};
const recebe=m=>{const s=R.st,id=String(m.id||'').slice(0,16);if(!id)return;const j=s.js.find(x=>x.id===id);
  if(m.t==='entra'){if(j){j.on=true}else if(s.fase==='sala'&&s.js.length<(s.publica?MAXPUB:MAX)){let nome=String(m.nome||'').trim().slice(0,24)||'Jogador',b=nome,k=2;while(s.js.some(x=>chave(x.nome)===chave(nome)))nome=b.slice(0,21)+' '+k++;s.js.push({id,nome,vivo:true,certas:0,ms:0,on:true});tom(660,.08)}espalha()}
  else if(m.t==='sai'&&j&&id!==eu){if(s.fase==='sala'||s.fase==='fim')s.js=s.js.filter(x=>x!==j);else{j.on=false;j.vivo=false;confere()}espalha()}
  else if(m.t==='resp'&&j)responde(j,m)};
const responde=(j,m)=>{const s=R.st,k=m.k,ms=+m.ms;if(s.fase!=='q'||m.i!==s.i||!j.vivo||R.resp[j.id]||!(k>=0&&k<4)||!(ms>=0&&ms<=T))return;R.resp[j.id]={k,ms:Math.round(ms)};s.ja=Object.keys(R.resp);confere()||espalha()};
const confere=()=>{const s=R.st;if(s.fase!=='q')return false;if(s.js.some(j=>j.vivo&&!R.resp[j.id]))return false;clearTimeout(R.prox);R.prox=setTimeout(abre,350);espalha();return true};
const inicia=()=>{const s=R.st;if(s.fase!=='sala')return;delete s.falta;for(const j of s.js)Object.assign(j,{vivo:true,certas:0,ms:0,saiu:0});R.ids=[];s.i=-1;s.quantos=s.js.length;proxima()};
const proxima=()=>{const s=R.st;s.i++;const q=sorteia(nivelGrupo(s.i,s.n),R.ids);if(!q){fecha();return}R.ids.push(q.id);const ord=mix([0,1,2,3]);R.certa=ord.indexOf(0);R.resp={};s.ja=[];delete s.certa;delete s.ult;s.q={q:q.q,o:ord.map(i=>q.o[i]),n:q.n};R.fonte=[q.r,FONTES[q.s]];s.fase='q';clearTimeout(R.prox);R.prox=setTimeout(abre,T+3000);espalha()};
const abre=()=>{if(!R?.dono||R.st.fase!=='q')return;const s=R.st;s.fase='r';s.certa=R.certa;s.fonte=R.fonte;s.ult={};
  for(const j of s.js){if(!j.vivo)continue;const r=R.resp[j.id],ok=!!r&&r.k===R.certa;s.ult[j.id]=r?{k:r.k,ms:r.ms,ok}:{ok:false};if(ok){j.certas++;j.ms+=r.ms}else{j.vivo=false;j.saiu=s.i+1}}
  const v=s.js.filter(j=>j.vivo).length,fim=s.i+1>=s.n||v===0||(v===1&&s.quantos>1);s.ultima=fim;clearTimeout(R.prox);R.prox=setTimeout(fim?fecha:proxima,6500);espalha()};
const fecha=()=>{R.st.fase='fim';espalha()};
const ordena=js=>[...js].sort((a,b)=>b.certas-a.certas||a.ms-b.ms);

/* quem entra */
const entra=async(cod,nome,aviso)=>{cod=cod.toUpperCase().replace(/[^A-Z0-9]/g,'');if(cod.length!==6||!PONTES[cod[0]]){aviso('Esse código não parece certo. Ele tem 6 letras e números.');return}
  aviso('Entrando…');let c;try{c=await conecta(cod[0],{will:{topic:topico(cod,'gente'),payload:JSON.stringify({t:'sai',id:eu}),qos:1}})}catch{aviso('Não foi possível conectar. Confira a internet e tente de novo.');return}
  const r=R={c,cod,st:null,visto:Date.now()},oi=()=>manda(c,topico(cod,'gente'),{t:'entra',id:eu,nome});let n=0;
  c.on('message',(t,m)=>{if(R!==r)return;let s;try{s=valida(JSON.parse(m))}catch{return}if(!s)return;r.visto=Date.now();
    if(s.fase==='caiu'){larga();tela('home');$('msg').textContent='A sala foi encerrada por quem a criou.';return}
    if(!s.js.some(j=>j.id===eu)){if(s.fase!=='sala'||s.js.length>=(s.publica?MAXPUB:MAX)){larga();aviso(s.fase==='sala'?'Essa sala já está cheia.':'Essa partida já começou. Peça para avisarem na próxima rodada.')}return}
    aviso('');aplica(s)});
  await new Promise(ok=>c.subscribe(topico(cod,'dono'),{qos:1},ok));oi();c.on('connect',oi);
  r.vigia=setInterval(()=>{if(R!==r)return;if(!r.st){if(++n>4){larga();aviso('Nenhuma sala aberta com esse código. Confira com quem criou.')}else oi();return}
    if(Date.now()-r.visto>15000){const m='Sem contato com quem criou a sala. Tentando de novo…';$('es').textContent=m;if(!$('game').hidden)$('info').textContent=m}
    if(Date.now()-r.visto>60000){larga();tela('home');$('msg').textContent='A conexão com a sala se perdeu.'}},2000);acorda()};
/* o que chega da rede é de fora: conferir tipos e tamanhos, e só mostrar como texto */
const txt=(x,n)=>String(x??'').slice(0,n);
const valida=s=>{if(!s||typeof s!=='object')return;if(s.fase==='caiu')return{fase:'caiu'};if(!['sala','q','r','fim'].includes(s.fase)||!Array.isArray(s.js))return;
  const o={fase:s.fase,cod:txt(s.cod,8),publica:!!s.publica,n:+s.n||0,i:+s.i||0,falta:s.falta==null?null:+s.falta||0,quantos:+s.quantos||0,ultima:!!s.ultima,ja:Array.isArray(s.ja)?s.ja.map(x=>txt(x,16)):[],
    js:s.js.slice(0,MAX).map(j=>({id:txt(j.id,16),nome:txt(j.nome,24),vivo:!!j.vivo,certas:+j.certas||0,ms:+j.ms||0,saiu:+j.saiu||0}))};
  if(s.fase==='q'||s.fase==='r'){if(!s.q||!Array.isArray(s.q.o)||s.q.o.length!==4)return;o.q={q:txt(s.q.q,400),o:s.q.o.map(x=>txt(x,200)),n:NV[+s.q.n]?+s.q.n:1}}
  if(s.fase==='r'){o.certa=+s.certa;o.ult=s.ult&&typeof s.ult==='object'?s.ult:{};const f=Array.isArray(s.fonte)&&Array.isArray(s.fonte[1])?s.fonte:null;if(f&&/^\d+$/.test(f[1][1]))o.fonte=[txt(f[0],120),[txt(f[1][0],120),f[1][1]]]}
  return o};

/* desenho, igual para todos */
const turma=s=>{const u=$('turma');u.textContent='';for(const j of ordena(s.js)){const li=el('li',j.nome,!j.vivo?'fora':s.fase==='q'&&s.ja?.includes(j.id)?'ok':'');const r=s.fase==='r'&&s.ult[j.id];li.append(' ',el('small',r?(r.ok?'+1 em '+fmt(+r.ms||0):'saiu'):s.fase==='q'&&s.ja?.includes(j.id)?'respondeu':j.vivo?String(j.certas):''));u.append(li)}};
const aplica=s=>{if(!R)return;const a=R.st0;R.st0={fase:s.fase,i:s.i,n:s.js.length};if(!R.dono)R.st=s;const eus=s.js.find(j=>j.id===eu);
  if(s.fase==='sala'){tela('espera');$('et').textContent=s.publica?'Sala aberta para quem estiver online. Você também pode convidar alguém com o código:':R.dono?'Envie este código ou o link para quem vai jogar:':'Você entrou no grupo:';$('ec').textContent=s.cod;
    $('eq').textContent=plural(s.js.length,'pessoa na sala','pessoas na sala')+', '+s.n+' perguntas';const l=$('el');l.textContent='';for(const j of s.js)l.append(el('li',j.nome+(j.id===eu?' (você)':'')));
    const link=(semRede?SITE:location.href.split('#')[0])+'#sala-'+s.cod;$('zap').href='https://wa.me/?text='+encodeURIComponent('Vamos jogar o Desafio Sabe Dizer? Entre no meu grupo: '+link);R.link=link;
    $('inicia').hidden=!R.dono;$('inicia').disabled=s.js.length<2;
    $('es').textContent=s.falta!=null?'A partida começa em '+s.falta+' s.':s.js.length<2?(s.publica?'Esperando mais alguém entrar. Deixe esta tela aberta.':'Esperando os outros entrarem. Deixe esta tela aberta.'):R.dono?'Quando todos estiverem aqui, comece a partida.':'Esperando quem criou o grupo começar.';
    if(a?.fase!=='sala')$('ec').focus({preventScroll:true});return}
  if(s.fase==='fim'){if(a?.fase==='fim'&&a.n===s.js.length)return;const l=ordena(s.js),v=l[0];tela('podio');$('pt').textContent=!v?.certas?'Ninguém acertou desta vez':v.id===eu?'Você venceu!':v.nome+' venceu!';$('ps').textContent=plural(s.i+1,'pergunta jogada','perguntas jogadas')+' de '+s.n+'. Mais acertos primeiro; no empate, menor tempo.';
    const b=$('pb');b.textContent='';b.append(tabela(['','Jogador','Acertos','Tempo'],l.map((j,i)=>[i+1,j.nome,j.certas,fmt(j.ms)]),l.findIndex(j=>j.id===eu)));$('denovo').hidden=!R.dono;if(!R.dono)$('ps').textContent+=' Quem criou o grupo pode começar outra rodada.';if(a?.fase!=='fim'){$('pt').focus({preventScroll:true});if(v?.id===eu&&v.certas)bom()}return}
  /* pergunta ou resposta */
  const novaQ=s.fase==='q'&&!(a?.fase==='q'&&a.i===s.i);tela('game');for(const i of['lamps','aj'])$(i).hidden=true;$('turma').hidden=false;$('sair').textContent='Sair';
  $('jn').textContent=eus?.nome||'';$('jp').textContent=plural(eus?.certas||0,'acerto','acertos')+' em '+fmt(eus?.ms||0);$('nv').textContent='Pergunta '+(s.i+1)+' de '+s.n+' · '+NV[s.q.n];turma(s);
  if(novaQ){R.sel=null;R.enviei=false;R.t0=performance.now();lastS=-1;$('q').textContent=s.q.q;$('q').focus({preventScroll:true});desenha();cancelAnimationFrame(raf);rodaG()}
  else if(s.fase==='q'){if(R.pend&&!s.ja.includes(eu)&&!R.dono)manda(R.c,topico(R.cod,'gente'),R.pend)}
  else if(a?.fase!=='r'||a.i!==s.i){cancelAnimationFrame(raf);R.pend=null;$('q').textContent=s.q.q;const m=s.ult[eu];opcoes(s.q.o,{sel:m?.k??null,certa:s.certa});$('conf').hidden=true;
    const vivos=s.js.filter(j=>j.vivo).length,t=!m?(m===undefined&&!eus?.vivo?'Resposta:':'' ):m.ok?'Certo!':m.k==null?'Tempo esgotado.':'Não foi dessa vez.';
    if(s.fonte)fonte(t,s.fonte[0],s.fonte[1]);$('info').append(el('br'),s.ultima?'Fim da rodada. Vamos ao resultado.':plural(vivos,'pessoa segue','pessoas seguem')+' no jogo.');if(m)m.ok?bom():ruim()}};
const desenha=()=>{const s=R.st,j=s.js.find(x=>x.id===eu),joga=!!j?.vivo;opcoes(s.q.o,{sel:R.sel,fechado:!joga||R.enviei});const c=$('conf');c.hidden=!joga;c.disabled=R.sel===null||R.enviei;c.textContent=R.enviei?'Resposta enviada':'Confirmar';$('info').textContent=!joga?'Você saiu nesta rodada. Acompanhe até o fim.':R.enviei?'Esperando os outros responderem…':''};
const rodaG=()=>{if(!R||R.st.fase!=='q')return;const e=Math.min(T,performance.now()-R.t0);if(!R.enviei)relogio(e,R.st.js.find(x=>x.id===eu)?.vivo);if(e>=T){if(!R.enviei){$('conf').disabled=true;for(const b of $('ops').children)b.disabled=true;$('info').textContent='Tempo esgotado.'}return}raf=requestAnimationFrame(rodaG)};
const confirmaG=()=>{const s=R?.st;if(!s||s.fase!=='q'||R.sel===null||R.enviei)return;const ms=performance.now()-R.t0;if(ms>T)return;R.enviei=true;desenha();const m={t:'resp',id:eu,i:s.i,k:R.sel,ms:Math.round(ms)};if(R.dono)responde(s.js.find(j=>j.id===eu),m);else{R.pend=m;manda(R.c,topico(R.cod,'gente'),m)}};

/* salas abertas */
let vit=null,salas={};
const olha=async()=>{fechaVit();const v=vit={};salas={};pintaSalas();v.cs=[];v.t=setInterval(pintaSalas,2000);const liga=async p=>{const c=await conecta(p,{});if(vit!==v){c.end();return}v.cs.push(c);v.desde??=Date.now();setTimeout(pintaSalas,4500);
  c.on('message',(t,m)=>{try{const s=JSON.parse(m),cod=txt(s.cod,6);if(!/^[A-Z][2-9A-Z]{5}$/.test(cod)||!PONTES[cod[0]])return;salas[cod]={cod,nome:txt(s.nome,24),n:+s.n||0,g:+s.g||1,em:Date.now()};if(Object.keys(salas).length>60)salas={};pintaSalas()}catch{}});c.subscribe(RAIZ+'/salas')};
  try{await Promise.any(Object.keys(PONTES).map(liga))}catch{if(vit===v){clearInterval(v.t);v.falhou=true;$('nenhuma').textContent='Não foi possível conectar. Confira a internet e tente de novo.'}}};
const fechaVit=()=>{if(vit){clearInterval(vit.t);for(const c of vit.cs)c.end();vit=null}};
const abertas=()=>Object.values(salas).filter(s=>Date.now()-s.em<7000&&s.g<MAXPUB).sort((a,b)=>b.g-a.g);
const pintaSalas=()=>{const b=$('abertas'),l=abertas().slice(0,12);b.textContent='';for(const s of l){const x=el('button');x.append(el('span','Sala de '+s.nome),el('small',plural(s.g,'pessoa','pessoas')+', '+s.n+' perguntas'));x.onclick=()=>vaiOnline(s.cod);b.append(x)}
  $('nenhuma').textContent=l.length?'':vit?.desde&&Date.now()-vit.desde>4000?'Nenhuma sala aberta neste momento.':'Procurando salas…'};
const vaiOnline=cod=>{const n=nomeOk('os');if(!n)return;fechaVit();entra(cod,n,m=>{$('os').textContent=m;if(m&&!R&&!vit&&!$('online').hidden&&m!=='Entrando…')olha()})};

/* ---------- eventos ---------- */
const nomeOk=onde=>{const n=$('nome').value.trim();if(!n){tela('home');$('msg').textContent='Escreva um nome ou apelido para jogar.';$('nome').focus();return}if(!Q.length){$(onde).textContent='As perguntas ainda estão carregando. Tente de novo em instantes.';return}$('msg').textContent='';store.set('sd-nome',n);return n};
const fora=()=>{const m=$('msg');m.textContent='Para jogar com outras pessoas, abra o jogo em ';const a=el('a',SITE);a.href=SITE;a.target='_blank';a.rel='noopener';m.append(a)};
$('fm').addEventListener('submit',e=>{e.preventDefault();const n=nomeOk('msg');if(n)comeca(n)});
$('bgrupo').onclick=()=>{if(semRede)return fora();if(nomeOk('msg')){$('gs').textContent='';tela('grupo','gt')}};
$('bonline').onclick=()=>{if(semRede)return fora();if(nomeOk('msg')){$('os').textContent='';tela('online','ot');olha()}};
for(const b of document.querySelectorAll('[data-volta]'))b.onclick=()=>{fechaVit();tela('home')};
let ocupado=false;const umaVez=f=>async()=>{if(ocupado)return;ocupado=true;try{await f()}finally{ocupado=false}};
$('criar').onclick=umaVez(async()=>{const n=nomeOk('gs');if(n)await cria({n:+$('qtd').value,publica:false,nome:n,aviso:m=>$('gs').textContent=m})});
$('fe').addEventListener('submit',e=>{e.preventDefault();umaVez(async()=>{const n=nomeOk('gs');if(n)await entra($('cod').value,n,m=>$('gs').textContent=m)})()});
$('rapida').onclick=umaVez(async()=>{const n=nomeOk('os');if(!n)return;$('os').textContent='Procurando uma sala…';for(let i=0;i<10&&!abertas().length;i++)await new Promise(r=>setTimeout(r,500));const s=abertas()[0];if($('online').hidden)return;fechaVit();const av=m=>$('os').textContent=m;s?await entra(s.cod,n,av):await cria({n:+$('oqtd').value,publica:true,nome:n,aviso:av})});
$('copia').onclick=async()=>{const b=$('copia');try{self.AppSD?AppSD.copia(R.link):await navigator.clipboard.writeText(R.link);b.textContent='Link copiado'}catch{$('es').textContent=R.link}setTimeout(()=>b.textContent='Copiar link de convite',2500)};
$('inicia').onclick=()=>{if(R?.dono&&R.st.js.length>1)inicia()};
$('deixa').onclick=$('psai').onclick=()=>{larga(true);tela('home')};
$('denovo').onclick=()=>{if(!R?.dono)return;const s=R.st;s.fase='sala';s.i=-1;delete s.q;delete s.certa;delete s.ult;for(const j of s.js)Object.assign(j,{vivo:true,certas:0,ms:0});s.js=s.js.filter(j=>j.on);espalha()};
$('ops').addEventListener('click',e=>{const b=e.target.closest('.op');if(b&&!b.disabled)marca(+b.dataset.k)});
const marca=k=>{const x=R||g;if(!x||(R?R.st.fase!=='q'||R.enviei||!R.st.js.find(j=>j.id===eu)?.vivo||performance.now()-R.t0>T:g.fase!=='q'||g.fora.includes(k)))return;x.sel=k;for(const b of $('ops').children){const s=+b.dataset.k===k;b.classList.toggle('sel',s);b.setAttribute('aria-pressed',s)}$('conf').disabled=false;tom(330,.06)};
const ok=()=>R?confirmaG():confirma();
$('conf').onclick=ok;
$('aj').addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.a;if(a)ajuda(a)});
$('sair').onclick=()=>{if(R){larga(true);tela('home')}else if(g)acaba()};
$('som').onclick=()=>{som=!som;store.set('sd-som',som);pintaSom()};
$('again').onclick=()=>{const n=store.get('sd-nome','')||$('nome').value.trim();n?comeca(n):tela('home')};
$('inicio').onclick=()=>{tela('home');$('nome').value='';$('nome').focus()};
addEventListener('keydown',e=>{if($('game').hidden||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.key.toUpperCase(),i='1234'.includes(k)?+k-1:LET.indexOf(k);if(k.length===1&&i>=0){marca(i);return}if(e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();ok()}});
addEventListener('pagehide',e=>{if(!e.persisted)larga(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&R)acorda()});
const doLink=()=>{const m=/^#sala-([A-Za-z0-9]{6})$/.exec(location.hash);if(!m||semRede||R)return;$('cod').value=m[1].toUpperCase();history.replaceState(null,'',location.pathname);
  if($('nome').value.trim()){tela('grupo');$('gs').textContent='Confira o código e toque em Entrar no grupo.'}else{$('msg').textContent='Você foi convidado para o grupo '+m[1].toUpperCase()+'. Escreva seu nome e toque em Família ou grupo.';$('nome').focus()}};
addEventListener('hashchange',doLink);

/* ---------- aplicativo instalável ---------- */
let pedido=null;const APK=+(/SabeDizerApp\/(\d+)/.exec(navigator.userAgent)?.[1]||0); /* versão do aplicativo Android, ou 0 no navegador */
const instalado=()=>APK||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
const pintaInst=()=>{$('inst').hidden=!!instalado();$('bapk').hidden=iOS;if(!iOS)$('binst').textContent='Instalar pelo navegador'};$('bapk').href=SITE+'sabe-dizer.apk';
const comoInstala=()=>{const u=navigator.userAgent;
  if(iOS)return 'No iPhone ou iPad, com esta página aberta no Safari:\n1. Toque em Compartilhar (o quadrado com a seta para cima). Se ele não aparecer, toque antes em ···.\n2. Toque em Adicionar à Tela de Início.\n3. Toque em Adicionar.';
  if(/Android/.test(u))return 'No Android, com esta página aberta no Chrome:\n1. Toque nos três pontinhos.\n2. Toque em Adicionar à tela inicial ou em Instalar app.\n3. Confirme.\nSe já instalou, abra pelo ícone Sabe Dizer.';
  return 'No computador, abra esta página no Chrome ou no Edge e clique no ícone de instalar, no fim da barra de endereço. Se já instalou, abra pelo ícone Sabe Dizer.'};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedido=e;pintaInst()});
addEventListener('appinstalled',()=>{pedido=null;$('inst').hidden=true;$('msg').textContent='Aplicativo instalado. Procure o ícone Sabe Dizer.'});
$('bapk').onclick=()=>{$('ins').textContent='Quando o arquivo sabe-dizer.apk terminar de baixar:\n1. Toque nele, na notificação ou na pasta Downloads.\n2. Se o Android pedir, permita instalar aplicativos desta fonte.\n3. Toque em Instalar.'};
$('binst').onclick=async()=>{const i=$('ins');
  if(semRede){i.textContent='Para instalar, abra ';const a=el('a',SITE);a.href=SITE;a.target='_blank';a.rel='noopener';i.append(a);return}
  if(pedido){const p=pedido;pedido=null;p.prompt();await p.userChoice.catch(()=>{});return}
  i.textContent=i.textContent?'':comoInstala()};
pintaInst();
self.noInicio=()=>!$('home').hidden;self.vaiInicio=()=>{fechaVit();if(R)larga(true);else if(g){acaba();return}tela('home')};
if(APK)fetch('app.json?'+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(j=>{if(!(j.versao>APK)||$('home').hidden)return;const m=$('msg'),a=el('a','Baixar atualização');m.textContent='Há uma versão nova do aplicativo. ';a.href=SITE+'sabe-dizer.apk';m.append(a)}).catch(()=>{});
if(!APK&&!semRede&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('online',()=>{if(!semRede)ligaRk()});

/* ---------- início ---------- */
$('nome').value=store.get('sd-nome','');pintaSom();placar();doLink();
const hot=self.claude?.hot;
hot?.snapshot(()=>g?{g:{...g,el:g.fase==='q'?gasto():g.el}}:{nome:$('nome').value});
const liga=d=>{if(d?.nome)$('nome').value=d.nome;fetch('perguntas.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{Q=j.perguntas;FONTES=j.fontes;by=Object.fromEntries(Q.map(q=>[q.id,q]));$('tot').textContent=Q.length.toLocaleString('pt-BR')+' perguntas';
  const jaFoi=new Set;for(const f of FONTES){if(jaFoi.has(f[0]))continue;jaFoi.add(f[0]);const li=el('li'),a=el('a',f[0]);a.href=url(f);a.target='_blank';a.rel='noopener';li.append(a);$('eds').append(li)}
  if(d?.g&&by[d.g.q]&&!g){g=d.g;mostra()}}).catch(()=>{$('msg').textContent='Não foi possível carregar as perguntas. Recarregue a página.'})};
hot?.ready?hot.ready(liga):liga(hot?.data);
if(semRede)(async()=>{try{const d=await self.claude.use?.('db');if(!d)return;d.collection('partidas').orderBy('certas','desc').limit(500).onSnapshot(s=>{db=d;remoto=s.docs.map(x=>({...x.data(),id:x.id}));if(!$('rk').hidden)placar()},()=>{db=null;placar()})}catch{}})();
else setTimeout(ligaRk,1200);
}
