export type SectionRequest={action:'add';bars?:number}|{action:'switch';section:string}|{action:'list'}|{action:'review';scope:'song'|'section'}|{action:'copy'|'delete';section:string}|{action:'move';section:string;target:string;placement:'before'|'after'|'position'}|{action:'order';sections:string[]};
export function spokenInteger(text:string){if(/^\d+$/.test(text))return Number(text);const digits:Record<string,number>={零:0,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};if(text==='十')return 10;if(text.includes('十')){const [a,b]=text.split('十');return (a?digits[a]:1)*10+(b?digits[b]:0);}return digits[text];}
export function isSectionCancel(text:string){return /^(?:请|帮我)?(?:取消.*|不要新增段落|不要新建段落|取消(?:新增|新建|设置|段落|操作|跳转|这一步)?|退出(?:新增|新建|设置)?|算了|不(?:要|用)(?:新增|新建|加|建|了)(?:段落|新段|一段|了)?|返回录制|回到录制)[，,。！!？?\s]*$/.test(text.trim());}
export function isRerecordRequest(text:string){return /^(?:请|我想|我要|帮我)?(?:重新录制|重新录|重录|再录一次|重来一次)(?:当前(?:段|轨)|这一(?:段|轨)|本段|一遍)?(?:一下|吧|一下吧|一遍)?[，,。！!？?\s]*$/.test(text.trim());}
export function sectionRequest(text:string):SectionRequest|null{
 const t=text.trim().replace(/[，,。！!？?\s]/g,'').replace(/^(?:我想|我要|请帮我|帮我|给我|接下来|然后|现在)+/,'');if(/不要|取消|别/.test(t))return null;
 if(/^(?:请问|告诉我|我想知道|我)?(?:当前|现在|目前|这)(?:是|在|是哪|在哪|时|时是|正在)?(?:第)?(?:哪|那|几)(?:一)?段(?:落)?(?:啊|呢|了|吗)?$/.test(text.trim().replace(/[，,。！!？?\s]/g,''))||/^(?:是|在)(?:第)?(?:哪|那|几)(?:一)?段(?:落)?$/.test(t))return {action:'list'};
 if(/^(?:请)?(?:列出|查看|告诉我|有哪些)?(?:所有段落|段落列表|当前段落)$/.test(t)||/^(?:请)?(?:告诉我)?(?:当前|现在|目前|这)(?:是|在|是哪|在哪|时|时是|正在)?(?:第)?(?:哪|那|几)(?:一)?段(?:落)?(?:啊|呢|了|吗)?$/.test(t))return {action:'list'};
 if(/^(?:请)?(?:播放|回听|试听)(?:全曲|整首|整首作品|完整作品)$/.test(t))return {action:'review',scope:'song'};
 if(/^(?:请)?(?:播放|回听|试听)(?:当前段|这一段|本段)$/.test(t))return {action:'review',scope:'section'};
 const ref='([A-Z]|第?[一二三四五六七八九十两0-9]+|当前|这一|本)段(?:落)?';
 const edit=t.match(new RegExp('^(?:请)?(?:把|将)?'+ref+'(?:复制|克隆|删除|删掉|移除)(?:一份|一次|掉)?$','i'))||t.match(new RegExp('^(?:请)?(复制|克隆|删除|删掉|移除)(?:一下)?'+ref+'(?:一份|一次)?$','i'));
 if(edit){const verb=/复制|克隆/.test(edit[0])?'copy':'delete';const section=edit[1].match(/复制|克隆|删除|删掉|移除/)?edit[2]:edit[1];return {action:verb,section:section.toUpperCase().replace(/^第/,'')};}
 const move=t.match(new RegExp('^(?:请)?(?:把|将)?'+ref+'(?:移动|移|放|挪|调)(?:动)?(?:到|在)'+ref+'(?:的)?(?:之|的)?(前面|后面|前|后)$','i'));
 if(move)return {action:'move',section:move[1].toUpperCase().replace(/^第/,''),target:move[2].toUpperCase().replace(/^第/,''),placement:move[3].startsWith('前')?'before':'after'};
 const pos=t.match(new RegExp('^(?:请)?(?:把|将)?'+ref+'(?:移动|移|放|挪|调)(?:动)?到(?:第)?([一二三四五六七八九十0-9]+)(?:个位置|位|段)$','i'));
 if(pos)return {action:'move',section:pos[1].toUpperCase(),target:String(spokenInteger(pos[2])),placement:'position'};
 const edge=t.match(new RegExp('^(?:请)?(?:把|将)?'+ref+'(?:移动|移|放|挪|调)(?:动)?到(?:最)?(前面|后面|开头|末尾|最后|最前)$','i'));
 if(edge)return {action:'move',section:edge[1].toUpperCase(),target:/前面|开头|最前/.test(edge[2])?'first':'last',placement:'position'};
 if(/^(?:请)?(?:把|将)?(?:段落)?顺序(?:改为|改成|设为|调整为|调整成)/.test(t)){const sections=[...t.matchAll(/([A-Z])段/gi)].map(x=>x[1].toUpperCase());if(sections.length)return {action:'order',sections};}
 const sw=t.match(/^(?:请)?(?:切换到|切回|返回|回到|编辑|进入|选择)(?:第)?([A-Z]|[一二三四五六七八九十两0-9]+)段$/i);if(sw)return {action:'switch',section:sw[1].toUpperCase()};
 if(/重新录|重录|哪一?段|那一?段|几段|当前|目前/.test(t))return null;
 if(/^(?:请)?(?:新增|新建|添加|创建|续录|续写|再录)(?:下一段|新的一段|新的段落|一个段落|一段|新段落|段落|[A-Z]段|第[一二三四五六七八九十0-9]+段)|^(?:下一段录|录下一段|接着录下一段)/.test(t)){const amount=t.match(/([一二三四五六七八九十两0-9]+)(?:个)?小节/);return {action:'add',...(amount?{bars:spokenInteger(amount[1])}:t.includes('小节')?{bars:NaN}:{})};}return null;
}
