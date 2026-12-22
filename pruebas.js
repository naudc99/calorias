/* Pruebas automáticas de "Mi diario".
   Uso:  npm i playwright && npx playwright install chromium
         node pruebas.js ruta/a/index.html
   Abre la app en un móvil emulado y comprueba que lo principal funciona. */
const {chromium,devices}=require('playwright');
const path=require('path'),fs=require('fs');
const FILE=path.resolve(process.argv[2]||'index.html');
if(!fs.existsSync(FILE)){console.error('No encuentro',FILE);process.exit(2)}
const URL='file://'+FILE;
let ok=0,ko=0;const T=(n,c,x)=>{c?ok++:ko++;console.log((c?'  ✔ ':'  ✘ ')+n+(c?'':'  → '+(x===undefined?'':JSON.stringify(x))))};
const SEED=()=>{const iso=o=>{const d=new Date();d.setDate(d.getDate()+o);const z=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return z.toISOString().slice(0,10)};
 if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');
 const data={};for(let i=1;i<=8;i++)data[iso(-i)]={Desayuno:[{name:"Avena",g:50,u:"g",kcal:190,p:7,c:30,f:4}],Comida:[{name:"Arroz",g:200,u:"g",kcal:620,p:20,c:100,f:8}],agua:6,ok:1};
 data[iso(0)]={Desayuno:[{name:"Galleta",g:75,por:2.5,u:"g",kcal:375,p:5,c:50,f:15}]};
 data[iso(2)]={Comida:[{name:"Arroz",g:150,u:"g",kcal:500,p:8,c:110,f:1}]};
 localStorage.setItem("cm:data",JSON.stringify(data));localStorage.setItem("cm:goals",JSON.stringify({kcal:1740,p:109,c:218,f:48,agua:2000}));localStorage.setItem("cm:lastbk",String(Date.now()))};
(async()=>{const b=await chromium.launch();
 for(const w of [360,412]){
  console.log('\n== Pantalla de '+w+' px');
  const c=await b.newContext({...devices['Pixel 7'],viewport:{width:w,height:800},serviceWorkers:'block'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(SEED);await p.goto(URL);await p.addStyleTag({content:'.confetti,#toast{display:none!important}'});await p.waitForTimeout(1200);
  for(const v of ['hoy','comidas','progreso','logros','bib']){await p.click(`#tabs [data-sc="${v}"]`);await p.waitForTimeout(400);
   const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);T('Sin desbordes horizontales en '+v,o<=0,o)}
  T('Sin errores de JavaScript al navegar',errs.length===0,errs);
  if(w!==412){await c.close();continue}
  console.log('\n== Funciones');
  await p.click('#tabs [data-sc="hoy"]');await p.waitForTimeout(300);
  const k0=await p.evaluate(()=>document.querySelector('.restn').textContent);
  await p.evaluate(()=>addTo(1,{n:"Prueba",k:200,p:10,c:20,f:5,fi:0,sg:0,az:0,sa:0,u:"g"},100));await p.waitForTimeout(900);
  const k1=await p.evaluate(()=>[document.querySelector('.restn').textContent,document.getElementById('kcal').textContent]);
  T('Añadir un alimento actualiza las calorías restantes',+k1[0]===+k0-200&&+k1[1]>=200,[k0,k1]);
  await p.click('#tabs [data-sc="comidas"]');await p.waitForTimeout(500);
  await p.locator('[data-xmeal="0"]').click();await p.click('[data-xd="1"]');await p.click('[data-xc="1"]');await p.waitForTimeout(400);
  T('Copiar una comida a mañana',await p.evaluate(()=>{const k=iso(new Date(Date.now()+864e5));return ((data[k]||{}).Desayuno||[]).length>0}));
  await p.click('#tabs [data-sc="bib"]');await p.waitForTimeout(400);await p.click('#shopd summary');await p.waitForTimeout(400);
  const L=await p.evaluate(()=>[...document.querySelectorAll('.shl li')].map(l=>l.textContent.replace(/\s+/g,' ').trim()));
  T('Lista de la compra con lo planificado',L.some(x=>/Arroz.*150 g/.test(x))&&L.some(x=>/Galleta.*2,5 porc/.test(x)),L);
  const mi=await p.evaluate(()=>{const o=fromOFF({product_name:"Leche",nutriments:{"energy-kcal_100g":46,"calcium_100g":0.12},quantity:"1 l"},"1");return o.mi});
  T('Importar calcio desde Open Food Facts (0,12 g → 120 mg)',mi&&mi.ca===120,mi);
  await p.evaluate(()=>{const f={n:"Yogur",k:60,p:4,c:5,f:3,fi:0,sg:0,az:0,sa:0,u:"g",mi:{ca:120}};custom.unshift(f);save("cm:custom",custom);addTo(0,f,250)});
  T('Micronutrientes: 250 g de yogur aportan 300 mg de calcio',await p.evaluate(()=>Math.round(microSum(dayItems(day)).t.ca)===300));
  await p.click('#tabs [data-sc="comidas"]');await p.waitForTimeout(500);
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-xphoto="1"]')]);
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8Dwn4EIwDiqkL4KAcT9GO0U4BxoAAAAAElFTkSuQmCC','base64');
  await fc.setFiles({name:'plato.png',mimeType:'image/png',buffer:png});await p.waitForTimeout(1200);
  T('Guardar una foto del plato y verla',await p.locator('.ph').count()===1);
  await p.click('.ph');await p.waitForTimeout(400);await p.click('[data-pv="d"]');await p.waitForTimeout(600);
  T('Borrar la foto',await p.locator('.ph').count()===0);
  T('Ajuste por pesajes: sin peso objetivo no sugiere nada',await p.evaluate(()=>{const o=goals.peso;goals.peso=0;const r=weightAdjust().st==='nogoal';goals.peso=o;return r}));
  await p.click('#tabs [data-sc="bib"]');await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>{if(/Calcular mis objetivos/.test(d.textContent.slice(0,80)))d.open=true}));
  await p.fill('#ag','41');await p.fill('#wt','63.5');await p.click('#calc');await p.reload();await p.waitForTimeout(800);
  T('La calculadora recuerda edad y peso tras recargar',await p.evaluate(()=>document.getElementById('ag').value==='41'&&document.getElementById('wt').value==='63.5'));
  console.log('\n== Accesibilidad básica');
  const a=await p.evaluate(()=>{const vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0};const nm=e=>(e.getAttribute('aria-label')||e.textContent||e.title||'').trim();
   let sn=0,se=0;document.querySelectorAll('button,a[href]').forEach(e=>{if(vis(e)&&!nm(e))sn++});
   document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]),select,textarea').forEach(e=>{if(!vis(e))return;if(!(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||(e.id&&document.querySelector('label[for="'+e.id+'"]'))||e.closest('label')))se++});return{sn,se}});
  T('Todos los botones tienen nombre',a.sn===0,a);T('Todos los campos tienen etiqueta',a.se===0,a);
  T('Sin errores de JavaScript durante las pruebas',errs.length===0,errs);
  await c.close()}
 await b.close();console.log('\nResultado: '+ok+' correctas, '+ko+' fallidas');process.exit(ko?1:0)})();
