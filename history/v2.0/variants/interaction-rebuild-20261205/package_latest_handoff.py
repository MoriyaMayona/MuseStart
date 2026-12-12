from pathlib import Path
import shutil,zipfile,hashlib,json,datetime,re
root=Path.cwd();out=root.parent/('点拍_最新网页与使用流程交接_20261206_'+datetime.datetime.now().strftime('%H%M%S'));out.mkdir()
app=out/'程序';app.mkdir()
for name in ['index.html','server.py','launch.py','requirements.txt','studio_config.py','studio_tools.py','doubao.py','ark_chat.py','启动工作台.bat']:
 shutil.copy2(root/name,app/name)
for name in ['css','js','static','vendor','firmware']:
 shutil.copytree(root/name,app/name,ignore=shutil.ignore_patterns('__pycache__','*.pyc','*.log','.DS_Store'))
(app/'docs').mkdir()
shutil.copy2(root/'docs'/'豆包产品知识.md',app/'docs'/'豆包产品知识.md')
for name in ['单ESP全部MCP说明.md','最新接线依据_20261203.md']:
 shutil.copy2(root/name,app/name)
shutil.copy2(root/'docs'/'最新网页使用流程与交接说明_20261206.md',out/'使用流程与交接说明.md')
(out/'设计与测试说明').mkdir()
for name in ['自由创作_PRD与验收测试规范_V1_待确认_20261205.md','自由创作_PRD实施版与自测报告_20261205.md','自由创作_八拍号与任意两轨修复报告_20261205.md','语音录制误入教学_根因与测试_20261205.md','待编辑伴奏合奏试听修复_20261205.md','和弦连续时间线回放修订_20261206.md','伴奏录制中风格切换_20261206.md']:
 if (root/'docs'/name).exists():shutil.copy2(root/'docs'/name,out/'设计与测试说明'/name)
(out/'验证脚本').mkdir()
for name in ['test-creative-session.cjs','test-creative-session-3-4.cjs','test-creative-all-meters.cjs','test-asr-creative-routing.cjs','test-creative-edit-audition.cjs','test-creative-chord-clicks.cjs','test-continuous-chord-timeline.cjs','test-recording-style-changes.cjs','test-console.cjs','test-library-history.cjs','test-local-audio.cjs']:
 shutil.copy2(root/name,out/'验证脚本'/name)
(out/'先读我.md').write_text("# 点拍最新交接包\n先阅读《使用流程与交接说明.md》。Python3.12或更新版本，双击程序/启动工作台.bat；固定端口运行 python launch.py --port 8791 --open。\n不含本机密钥或浏览器个人作品；换机前从原页面导出自由工程JSON及音频。\n设计与测试说明区分目标和实测，不表示PRD全部验收。测试脚本需另配置开发依赖，普通运行无需Node。\nMANIFEST.json记录包内SHA256校验。\n",encoding='utf-8')
# Compare actual local credential values without printing them.
secrets=[]
for f in (root/'.local').glob('*.json'):
 try:
  def walk(v):
   if isinstance(v,dict):
    for k,x in v.items():
     if re.search(r'api.?key|access.?token|secret|ark.?key',k,re.I) and isinstance(x,str) and len(x)>=12:secrets.append(x)
     else:walk(x)
   elif isinstance(v,list):
    for x in v:walk(x)
  walk(json.loads(f.read_text(encoding='utf-8-sig')))
 except (ValueError,UnicodeError):pass
for line in (root/'.env').read_text(encoding='utf-8-sig').splitlines() if (root/'.env').exists() else []:
 if '=' in line:
  k,v=line.split('=',1);v=v.strip().strip('"').strip("'")
  if re.search(r'API_KEY|ACCESS_TOKEN|SECRET',k,re.I) and len(v)>=12:secrets.append(v)
manifest=[]
for f in out.rglob('*'):
 if not f.is_file():continue
 data=f.read_bytes()
 if any(v.encode() in data for v in secrets):raise RuntimeError('Sensitive credential found in staged file: '+str(f.relative_to(out)))
 if f.name=='MANIFEST.json':continue
 manifest.append({'path':f.relative_to(out).as_posix(),'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
(out/'MANIFEST.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
zip_path=root.parent/(out.name+'.zip')
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for f in out.rglob('*'):
  if f.is_file():z.write(f,str(Path(out.name)/f.relative_to(out)))
with zipfile.ZipFile(zip_path) as z:
 assert z.testzip() is None
 assert not any('/.local/' in n or n.endswith('/.env') for n in z.namelist())
 for item in manifest:
  data=z.read(out.name+'/'+item['path']);assert hashlib.sha256(data).hexdigest()==item['sha256']
print(json.dumps({'zip':str(zip_path),'files':len(manifest)+1,'bytes':zip_path.stat().st_size,'zip_integrity':'PASS','manifest_checksums':'PASS','local_credentials':'EXCLUDED_AND_SCANNED'},ensure_ascii=False))
