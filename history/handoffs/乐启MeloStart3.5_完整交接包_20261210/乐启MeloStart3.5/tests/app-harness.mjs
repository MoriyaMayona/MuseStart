import {spawn} from 'node:child_process';import {mkdtemp,mkdir} from 'node:fs/promises';
export async function startTestApp(){
 await mkdir('tests/tmp',{recursive:true});const runtime=await mkdtemp('tests/tmp/isolated-');
 const server=spawn('python',['launch.py','--development','--port','0','--runtime',runtime],{stdio:['ignore','pipe','pipe']});
 const url=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{server.kill();reject(Error('Isolated test service timed out'));},15000);let output='';server.stdout.on('data',bytes=>{output+=bytes.toString();const match=output.match(/http:\/\/127\.0\.0\.1:\d+\//);if(match){clearTimeout(timer);resolve(match[0]);}});server.on('error',error=>{clearTimeout(timer);reject(error);});server.on('exit',code=>{clearTimeout(timer);reject(Error('Test service exited '+code));});});
 return {url,close:()=>server.kill(),runtime};
}
