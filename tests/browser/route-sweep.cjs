// Browser tests (puppeteer-core + any Chromium/Edge). Run against a production build served by `vite preview`.
// Env: BROWSER_PATH, WEB_URL (default http://localhost:4173), API_URL. Needs the API running with the demo accounts.
const puppeteer=require('puppeteer-core');
const WEB=(process.env.WEB_URL||'http://localhost:4173'),API=process.env.API_URL||'http://localhost:3001/api';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function login(role){const r=await fetch(API+'/login/'+role,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:role+'.demo@mindora.app',password:'Demo@1234'})});const d=await r.json();return {token:d.token,user:{fullName:d.user.fullName,email:d.user.email,_id:d.user._id},role};}
const routes={
 guest:['/','/login','/login/student','/login/counsellor','/signup','/signup/student','/signup/counsellor','/role','/feedback','/nope'],
 student:['/dashboard','/profile','/settings','/settings?tab=account','/settings?tab=privacy','/community','/chats','/resources','/student/sessions','/student/sessions?tab=book','/booking','/session'],
 counsellor:['/dashboard','/profile','/settings?tab=availability','/community','/chats','/resources','/sessions','/feedback/analytics'],
};
(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:'new',args:['--no-sandbox']});
 const sess={student:await login('student'),counsellor:await login('counsellor')};
 const problems=[];let pages=0;
 for(const role of ['guest','student','counsellor']){
  for(const route of routes[role]){
   for(const [vw,vh] of [[1440,900],[768,1024],[375,812]]){
    const page=await browser.newPage();await page.setViewport({width:vw,height:vh,isMobile:vw<500});
    const errs=[];
    page.on('pageerror',e=>errs.push('pageerror: '+e.message.slice(0,120)));
    page.on('console',m=>{if(m.type()==='error'){const t=m.text();if(!/Failed to load resource.*(401|403)|camera|microphone|ERR_BLOCKED|favicon/.test(t))errs.push('console: '+t.slice(0,140));}});
    page.on('response',r=>{const u=r.url(),s=r.status();if(s>=400&&!/\/(login|signup)\//.test(u)&&![401,403].includes(s)&&!/replica|jitsi|meet\.jit/.test(u))errs.push(`http ${s} ${u.replace(/^https?:\/\/[^/]+/,'')}`)});
    page.on('requestfailed',r=>{if(!/jit\.si|daily|tavus|fonts|ERR_ABORTED/.test(r.url()+r.failure()?.errorText))errs.push('requestfailed '+r.url().slice(0,80))});
    if(role!=='guest'){await page.evaluateOnNewDocument(s=>{localStorage.setItem('user',JSON.stringify(s.user));localStorage.setItem('userType',s.role);localStorage.setItem('authToken',s.token)},sess[role]);}
    await page.goto(WEB+route,{waitUntil:'networkidle2',timeout:45000}).catch(e=>errs.push('nav: '+e.message.slice(0,80)));
    await sleep(1200);
    const collect=()=>page.evaluate(()=>({
      path:location.pathname+location.search,
      overflow:document.documentElement.scrollWidth>window.innerWidth+2,
      sw:document.documentElement.scrollWidth,
      brokenImgs:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src.slice(-50)),
      empty:document.body.innerText.trim().length<30,
      deadBtns:[...document.querySelectorAll('button')].filter(b=>!b.innerText.trim()&&!b.getAttribute('aria-label')&&!b.title&&!b.querySelector('svg[aria-label]')).length,
      badLinks:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>h==='#'||h===''||h==='javascript:void(0)').length,
    }));
    let info;try{info=await collect()}catch{await sleep(2000);info=await collect()} // page may still be navigating
    pages++;
    const tag=`${role} ${route} @${vw}`;
    if(errs.length)problems.push(`${tag} -> ${[...new Set(errs)].slice(0,3).join(' | ')}`);
    if(info.overflow)problems.push(`${tag} -> horizontal overflow (scrollWidth ${info.sw})`);
    if(info.brokenImgs.length)problems.push(`${tag} -> broken images ${info.brokenImgs}`);
    if(info.empty)problems.push(`${tag} -> page looks empty`);
    if(info.badLinks)problems.push(`${tag} -> ${info.badLinks} dead link(s) (#)`);
    if(vw===1440&&role==='guest'&&['/dashboard'].includes(route))problems.push('guard');
    if(vw===1440&&info.deadBtns)problems.push(`${tag} -> ${info.deadBtns} unlabeled icon button(s) (a11y)`);
    await page.close();
   }
  }
 }
 // (route guards / role isolation are covered by route-guards.cjs, which uses isolated browser contexts)
 console.log(`\nPages checked: ${pages}`);console.log(problems.length?'PROBLEMS:\n'+problems.join('\n'):'No problems found');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
