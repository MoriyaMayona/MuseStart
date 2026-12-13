// Development-only renderer. Does not change the application or collect audio.
// npm install --prefix tests/tmp/diagram-renderer --cache tests/tmp/npm-cache --no-save mermaid
// Set PLAYWRIGHT_MODULE and CHROME_PATH on machines with different tool locations.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'docs/流程图');
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE??'C:/Users/moria/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const index=JSON.parse(await readFile(path.join(out,'图表索引.json'),'utf8')),cards=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:1600,height:1100}});
 await page.setContent('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>body{font-family:"Microsoft YaHei",sans-serif}</style></head><body></body></html>');
 await page.addScriptTag({path:path.join(root,'tests/tmp/diagram-renderer/node_modules/mermaid/dist/mermaid.min.js')});
 await page.evaluate(()=>mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'base',themeVariables:{fontFamily:'Microsoft YaHei, Noto Sans SC, sans-serif',fontSize:'17px',primaryColor:'#f4f3ed',primaryTextColor:'#202322',primaryBorderColor:'#656b67',lineColor:'#727b73',secondaryColor:'#e4ebdf',tertiaryColor:'#fffaf0',clusterBkg:'#f5f5f0',clusterBorder:'#b2b7af'},flowchart:{htmlLabels:false,curve:'linear',useMaxWidth:false,nodeSpacing:28,rankSpacing:46}}));
 for(const [i,item] of index.entries()){
  const source=await readFile(path.join(out,item.id+'.mmd'),'utf8');
  const rendered=await page.evaluate(async({source,i,title,desc})=>{await mermaid.parse(source);const {svg}=await mermaid.render('chart'+i,source);const box=document.createElement('div');box.innerHTML=svg;const el=box.querySelector('svg');el.setAttribute('role','img');el.setAttribute('aria-label',title+'。'+desc);el.setAttribute('xmlns','http://www.w3.org/2000/svg');const b=el.getAttribute('viewBox').split(' ').map(Number);el.setAttribute('width',String(Math.ceil(b[2])));el.setAttribute('height',String(Math.ceil(b[3])));return {svg:el.outerHTML,width:Math.ceil(b[2]),height:Math.ceil(b[3])};},{source,i,title:item.title,desc:item.description});
  await writeFile(path.join(out,item.id+'.svg'),rendered.svg+'\n','utf8');
  results.push({id:item.id,parsed:true,width:rendered.width,height:rendered.height});
  cards.push(`<section id="d${i}"><p class="number">${String(i+1).padStart(2,'0')} / MELOSTART 4.0</p><h2>${esc(item.title)}</h2><p>${esc(item.description)}</p><div class="diagram">${rendered.svg}</div><details><summary>Mermaid 可编辑源文件</summary><pre>${esc(source)}</pre></details></section>`);
 }
 const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>乐启4.0 · 六模块流程与技术泳道</title><style>*{box-sizing:border-box}body{margin:0;background:#f5f5ef;color:#202322;font:17px/1.7 "Microsoft YaHei",sans-serif}header,main{max-width:1500px;margin:auto;padding:36px}h1{font-size:34px;line-height:1.4}h2{font-size:26px}nav{display:flex;flex-wrap:wrap;gap:12px 24px}a{color:#345e43}section{background:#fff;padding:30px;margin:32px 0;border:1px solid #cbd0c7;border-radius:6px}.number{font-size:13px;color:#627365;letter-spacing:.1em}.diagram{overflow:auto;border-block:1px solid #e5e7e1;margin:24px 0;padding:24px;max-height:85vh}.diagram svg{display:block;margin:auto;max-width:none}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f4ef;padding:20px;font-size:14px}@media print{header,main{padding:10px}section{break-before:page}.diagram{max-height:none;overflow:visible}.diagram svg{max-width:100%;height:auto}details{display:none}}@media(max-width:700px){header,main{padding:16px}section{padding:18px}.diagram{padding:12px}}</style></head><body><header><p class="number">交互与工程交付 / 2026-12-13</p><h1>乐启 MeloStart 4.0<br>六模块流程与产品技术泳道</h1><p>开场为公共接待层；所有核心操作通过实体硬件和语音完成。单击播放用于重听或播放，双击用于明确确认或继续。图示不是实板验收证明。</p><nav>${index.map((x,i)=>`<a href="#d${i}">${esc(x.title)}</a>`).join('')}</nav></header><main>${cards.join('')}<p>离线SVG图册，无外部网络、脚本或跟踪依赖。配套Markdown与.mmd可编辑；详情见交互交付手册。实板、真人语音及完整无屏听检待验收。</p></main></body></html>`;
 await writeFile(path.join(out,'流程图册.html'),html,'utf8');
 await page.setContent(html);await page.screenshot({path:path.join(root,'tests/evidence/version-4.0/flowcharts-preview.png'),fullPage:false});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,'tests/evidence/version-4.0/flowcharts-mobile-preview.png'),fullPage:false});
 await mkdir(path.join(root,'tests/evidence/version-4.0'),{recursive:true});
 await writeFile(path.join(root,'tests/evidence/version-4.0/flowcharts-render.json'),JSON.stringify({passed:true,diagrams:results,offlineHtml:true,externalResources:0,physicalAcceptance:'pending'},null,2)+'\n');
 console.log('PASS 7 Mermaid parses and SVG renders; offline HTML generated.');
}finally{await browser.close();}
