// Transport only. No music or teaching rules belong in this file.
export function connectHardware(dispatch,getState){
 const details=document.createElement('details');details.className='hardware-box';
 details.innerHTML=`<summary>连接实体按键 · USB双串口</summary><p>先开启声音，再连接两块板。每个控件只分配给一块板；只开一个仿真标签页。</p><button id="refresh-ports">刷新串口</button><div id="port-list"></div><p id="hardware-log" role="status">等待设备事件</p><label>模拟输入（无需单片机）<textarea id="hardware-test" rows="2">{"v":1,"type":"audition","row":3}</textarea></label><button id="hardware-inject">发送测试事件</button>`;
 document.querySelector('.editor').before(details);
 const log=t=>document.getElementById('hardware-log').textContent=t;
 async function api(path,data){const r=await fetch('/api/hardware/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});const x=await r.json();if(!r.ok)throw Error(x.error||'连接失败');return x;}
 async function refresh(){try{const s=await api('status'),list=document.getElementById('port-list');list.replaceChildren();if(!s.available){log('缺少串口依赖，请先安装requirements.txt');return;}if(!s.ports.length)log('未发现串口，可继续用模拟输入测试。');for(const p of s.ports){const row=document.createElement('div'),label=document.createElement('span'),b=document.createElement('button');label.textContent=p.port+' '+p.description;const connected=s.devices[p.port]?.connected;b.textContent=connected?'断开':'连接';b.onclick=async()=>{try{await api(connected?'disconnect':'connect',{port:p.port});await refresh();}catch(e){log(e.message);}};row.append(label,b);list.append(row);}}catch(e){log(e.message);}}
 document.getElementById('refresh-ports').onclick=refresh;
 document.getElementById('hardware-inject').onclick=async()=>{try{await api('inject',JSON.parse(document.getElementById('hardware-test').value));}catch(e){log(e.message);}};
 let queue=Promise.resolve();const stream=new EventSource('/api/hardware/events');
 stream.onmessage=msg=>{queue=queue.then(async()=>{const e=JSON.parse(msg.data);try{await dispatch(e);log(`${e.source} · ${e.type} · 已处理 #${e.revision}`);await api('state',{...getState(),applied:e.revision,error:''});}catch(err){log('拒绝：'+err.message);await api('state',{...getState(),applied:e.revision,error:err.message});}}).catch(err=>log(err.message));};
 stream.onerror=()=>log('桥接连接中断，正在自动重连。必要时暂停并重新连接板卡。');
 stream.onopen=()=>log('桥接已连接。先点“开启声音”，再发送按键。');
 refresh();return stream;
}
