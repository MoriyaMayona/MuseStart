// This classic script can explain old-server/file-mode failures before ES modules load.
(()=>{const base=document.currentScript.src,display=text=>{document.getElementById('connection').textContent=text};
 if(location.protocol==='file:'){display('当前是文件页面；音乐可用，豆包实时会话需要HTTP工作台。');document.getElementById('conversation').onclick=()=>display('FILE_MODE · 此页面不是HTTP服务，尚未检查豆包配置。');fetch('http://127.0.0.1:8765/api/connection').then(r=>r.json()).then(s=>{if(s.service==='accompaniment-studio'&&s.apiRevision==='doubao-realtime-2026-11-27'){const a=document.getElementById('openHttp');a.href=s.url;a.hidden=false}}).catch(()=>{});return}
 import(new URL('../static/workstation-assistant.mjs?v=free-play-4',base).href).catch(async()=>{let old=false;try{const r=await fetch('/api/config');const s=await r.json();old=s.apiRevision!=='doubao-realtime-2026-11-27'}catch{}display(old?'WRONG_SERVICE · 当前地址是旧版服务，未提供新版豆包WebSocket；新启动入口会另选端口。':'LOCAL_MODULE · 实时语音模块或接口未能加载；请检查服务窗口及浏览器网络错误。')});
})();
