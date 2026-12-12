const {chromium}=require('C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));let saved;
 await page.route('**/api/voice/config',async route=>{saved=route.request().postDataJSON();await route.fulfill({status:200,contentType:'application/json',body:'{}'})});
 await page.goto('http://127.0.0.1:8791');await page.waitForFunction(()=>window.Assistant);
 await page.locator('#closeEntry').click();await page.getByRole('button',{name:'作品与设置',exact:true}).click();
 await page.locator('#voiceSettings summary').first().click();
 await page.locator('#voiceAuthMode').selectOption('legacy');assert(await page.locator('#voiceLegacyFields').isVisible());assert(!await page.locator('#voiceApiKeyField').isVisible());
 await page.locator('#voiceAppId').fill('123456789');await page.locator('#voiceAccessToken').fill('dummy-token-not-real');await page.locator('#saveVoice').click();
 await page.waitForFunction(()=>document.getElementById('voiceAccessToken').value==='');assert.equal(saved.authMode,'legacy');assert.equal(saved.appId,'123456789');assert.equal(saved.accessToken,'dummy-token-not-real');assert(!Object.hasOwn(saved,'apiKey'));assert.deepEqual(errors,[]);
 console.log('PASS masked legacy credential form: switching modes, safe request schema and cleared fields; POST intercepted, real credentials unchanged.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
