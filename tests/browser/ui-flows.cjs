// Browser tests (puppeteer-core + any Chromium/Edge). Run against a production build served by `vite preview`.
// Env: BROWSER_PATH, WEB_URL (default http://localhost:4173), API_URL. Needs the API running with the demo accounts.
const puppeteer=require('puppeteer-core');const W=(process.env.WEB_URL||'http://localhost:4173');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const ok=(n,c,i)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n,c?'':i)};
(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:'new',args:['--no-sandbox']});
 for(const role of ['student','counsellor']){
  const ctx=await browser.createBrowserContext();const p=await ctx.newPage();await p.setViewport({width:1440,height:900});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(`${W}/login/${role}`,{waitUntil:'networkidle2'});
  // wrong password shows an error
  await p.type('input[type=email]',`${role}.demo@mindora.app`);await p.type('input[autocomplete="current-password"]','WrongPass1');await p.click('button[type=submit]');await sleep(1500);
  ok(`${role}: wrong password shows an error message`,await p.evaluate(()=>/incorrect email or password/i.test(document.body.innerText)),'no message');
  // correct password
  await p.evaluate(()=>{const i=document.querySelector('input[autocomplete="current-password"]');i.focus();i.select()});await p.keyboard.press('Backspace');await p.type('input[autocomplete="current-password"]','Demo@1234');await p.click('button[type=submit]');
  await p.waitForFunction(()=>location.pathname==='/dashboard',{timeout:15000}).catch(()=>{});await sleep(1500);
  ok(`${role}: demo login lands on /dashboard`,new URL(p.url()).pathname==='/dashboard',p.url());
  ok(`${role}: token stored`,await p.evaluate(()=>!!localStorage.getItem('authToken')&&localStorage.getItem('userType')),'no token');
  const greet=await p.evaluate(()=>document.body.innerText.slice(0,400));
  ok(`${role}: dashboard renders real content`,/Good (Morning|Afternoon|Evening)/.test(greet),greet.slice(0,80));
  // navigate via nav links
  const links=await p.evaluate(()=>[...document.querySelectorAll('header nav a')].map(a=>a.getAttribute('href')).filter(h=>h&&h.startsWith('/')&&h!=='/'));
  let bad=[];for(const h of [...new Set(links)]){await p.goto(W+h,{waitUntil:'networkidle2'});await sleep(500);const t=await p.evaluate(()=>document.body.innerText.trim().length);if(t<50||new URL(p.url()).pathname==='/login')bad.push(h)}
  ok(`${role}: every nav link opens a rendered page (${links.length} links)`,bad.length===0,bad);
  // logout
  await p.goto(W+'/dashboard',{waitUntil:'networkidle2'});await sleep(800);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('header button')].find(x=>/@/.test(x.innerText));b&&b.click()});await sleep(500);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('header button')].find(x=>/Log out/i.test(x.innerText));b&&b.click()});await sleep(1500);
  ok(`${role}: logout redirects to /login`,new URL(p.url()).pathname==='/login',p.url());
  ok(`${role}: logout clears the session`,await p.evaluate(()=>!localStorage.getItem('authToken')&&!localStorage.getItem('user')),'still stored');
  await p.goto(W+'/dashboard',{waitUntil:'networkidle2'});await sleep(500);
  ok(`${role}: /dashboard locked again after logout`,new URL(p.url()).pathname==='/login',p.url());
  ok(`${role}: no uncaught page errors`,errs.length===0,errs);
  await ctx.close();
 }
 await browser.close();console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
