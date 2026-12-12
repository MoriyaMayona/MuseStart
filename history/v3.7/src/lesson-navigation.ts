/** Chapter requests are deterministic; questions and negated requests stay with the assistant. */
export function isNextChapterRequest(text:string):boolean{
 let t=text.trim().replace(/[，,。！？!?\s]/g,'').replace(/(?:吧|好吗|可以吗|谢谢|吗)$/,'');
 if(/不要|不想|别|怎么|如何|是什么|能学到/.test(t))return false;
 t=t.replace(/^(?:这|本|这一)(?:章|课|节|组)(?:我)?(?:已经)?(?:学完|练完|完成|结束)(?:了)?/,'');
 t=t.replace(/^(?:好的|好|那么|那)/,'').replace(/^(?:我)?(?:已经)?(?:学完|练完|完成|结束)(?:了)?(?:这|本|这一)?(?:章|课|节|组)?(?:了)?/,'');
 t=t.replace(/^(?:请帮我|请带我|帮我|带我|我想|我要|能不能|可以|请)/,'');
 return /^(?:进入|去|打开|切换到|跳到|到|换到|换|开始|继续)?(?:下(?:一|一个)(?:章|章节|课|课程|节|阶段)|下节课)$/.test(t);
}

export function isSkipChapterRequest(text:string){return /^(?:请|帮我|请帮我)?(?:跳过|略过)(?:这一步|这一章|这章|本章|当前章节|这个章节|这一节|当前步骤)?[吧。！!?？]*$/.test(text.trim());}
export function nextGuideChapter(current:string){const order=['G01','G04','G03','G02','G06','G07','G05'];return order[order.indexOf(current)+1];}
