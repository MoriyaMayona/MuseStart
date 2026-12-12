from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'交付'/'设计报告';OUT.mkdir(parents=True,exist_ok=True)
doc=Document();sec=doc.sections[0]
sec.page_width=Inches(8.5);sec.page_height=Inches(11)
sec.top_margin=Inches(.68);sec.bottom_margin=Inches(.65);sec.left_margin=Inches(.85);sec.right_margin=Inches(.85)
sec.header_distance=Inches(.28);sec.footer_distance=Inches(.28)
for name in ['Normal','Body Text','Title','Subtitle','Heading 1','Heading 2','Caption']:
 st=doc.styles[name];st.font.name='Calibri';st.element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'微软雅黑' if name in ['Title','Heading 1','Heading 2','Subtitle'] else '宋体')
 st.font.color.rgb=RGBColor.from_string('17222C')
normal=doc.styles['Normal'];normal.font.size=Pt(11);normal.paragraph_format.line_spacing=1.2;normal.paragraph_format.space_after=Pt(6)
for n,size in [('Heading 1',17),('Heading 2',12)]:
 st=doc.styles[n];st.font.size=Pt(size);st.font.bold=True;st.paragraph_format.space_before=Pt(12 if n=='Heading 2' else 0);st.paragraph_format.space_after=Pt(8);st.paragraph_format.keep_with_next=True
st=doc.styles['Title'];st.font.size=Pt(25);st.font.bold=True;st.font.color.rgb=RGBColor(0,0,0);st.paragraph_format.space_after=Pt(6)
doc.styles['Subtitle'].font.size=Pt(12);doc.styles['Subtitle'].paragraph_format.space_after=Pt(10)
doc.styles['Caption'].font.size=Pt(9);doc.styles['Caption'].font.color.rgb=RGBColor.from_string('536170');doc.styles['Caption'].paragraph_format.space_after=Pt(10)
hp=sec.header.paragraphs[0];hp.text='交互技术课程作业2    点拍鼓点模块';hp.style=doc.styles['Caption']
fp=sec.footer.paragraphs[0];fp.alignment=WD_ALIGN_PARAGRAPH.RIGHT
r=fp.add_run('点拍设计报告    ');r.font.size=Pt(9)
f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');fp._p.append(f)
source=[]
new_page=False
def p(text,style=None):
 pp=doc.add_paragraph(text,style);source.append(text);return pp
def h(text):
 global new_page
 pp=p(text,'Heading 1')
 if new_page:pp.paragraph_format.page_break_before=True;new_page=False
def sub(text):p(text,'Heading 2')
def page():
 global new_page
 new_page=True;source.append('\n---\n')
def picture(path,width,caption):
 pp=doc.add_paragraph();pp.paragraph_format.space_before=Pt(3);pp.paragraph_format.space_after=Pt(4);pp.alignment=WD_ALIGN_PARAGRAPH.CENTER;pp.paragraph_format.keep_with_next=True
 pp.add_run().add_picture(str(ROOT/path),width=Inches(width));p(caption,'Caption');source.append('[图片 '+str(path)+']')
def table(headers,rows,widths):
 t=doc.add_table(rows=1,cols=len(headers));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
 for i,w in enumerate(widths):t.columns[i].width=Inches(w)
 for i,v in enumerate(headers):t.rows[0].cells[i].text=v
 for row in rows:
  cells=t.add_row().cells
  for i,v in enumerate(row):cells[i].text=str(v)
 for ri,row in enumerate(t.rows):
  for ci,c in enumerate(row.cells):
   c.width=Inches(widths[ci]);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
   pr=c._tc.get_or_add_tcPr();mar=OxmlElement('w:tcMar')
   for side in ['top','left','bottom','right']:
    el=OxmlElement('w:'+side);el.set(qn('w:w'),'70');el.set(qn('w:type'),'dxa');mar.append(el)
   pr.append(mar);b=OxmlElement('w:tcBorders')
   for side in ['top','left','bottom','right']:
    el=OxmlElement('w:'+side);el.set(qn('w:val'),'single');el.set(qn('w:sz'),'4');el.set(qn('w:color'),'D9D9D9');b.append(el)
   pr.append(b)
   fill='E8EEF2' if ri==0 else ('F6F8FA' if ri%2==0 else 'FFFFFF');sh=OxmlElement('w:shd');sh.set(qn('w:fill'),fill);pr.append(sh)
   for pp in c.paragraphs:
    pp.paragraph_format.space_after=Pt(2);pp.paragraph_format.space_before=Pt(2);pp.paragraph_format.line_spacing=1.12
    if ci==1 and len(headers)==3:pp.alignment=WD_ALIGN_PARAGRAPH.CENTER
    for rr in pp.runs:rr.font.size=Pt(9.5);rr.bold=ri==0
  trpr=row._tr.get_or_add_trPr();cant=OxmlElement('w:cantSplit');trpr.append(cant)
 repeat=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(repeat)
 source.append(' | '.join(headers));source.extend(' | '.join(map(str,row)) for row in rows)
 gap=doc.add_paragraph();gap.paragraph_format.space_before=Pt(0);gap.paragraph_format.space_after=Pt(0);gap.paragraph_format.line_spacing=Pt(6);gap.add_run().font.size=Pt(1)
def link(label,url):
 pp=doc.add_paragraph();pp.paragraph_format.space_after=Pt(6);pp.paragraph_format.line_spacing=1.15
 hl=OxmlElement('w:hyperlink');hl.set(qn('r:id'),pp.part.relate_to(url,RT.HYPERLINK,is_external=True));r=OxmlElement('w:r');rp=OxmlElement('w:rPr');col=OxmlElement('w:color');col.set(qn('w:val'),'165E78');rp.append(col);sz=OxmlElement('w:sz');sz.set(qn('w:val'),'19');rp.append(sz);r.append(rp);txt=OxmlElement('w:t');txt.text=label;r.append(txt);hl.append(r);pp._p.append(hl);source.append(label+' '+url)

p('点拍鼓点模块设计报告','Title')
p('面向视障音乐初学者的触觉编排与教学仿真','Subtitle')
p('交互技术课程作业2    2026年10月22日','Caption')
p('本项目是简易音乐教学编曲组件中的鼓点模块。我希望让缺少专业编曲经验的视障使用者，通过固定位置的实体按键、可触摸的高低状态和按需语音指导，完成从认识节拍、试听鼓音到编排与改编节奏的过程。')
p('本次完成了从构思、线框和产品概念图，到Blender三维建模、Unity交互仿真，再到接入DeepSeek API搭建简易教学Agent的原型流程。当前成果是可运行的软件仿真；实体机构与真实用户使用效果仍需后续验证。')
picture(Path('references/product.png'),6.6,'图1  初期AI生成的产品概念图。最终方案补入保存、导出、操作播报三键；图中凸点仅为未校核的盲文占位。')
sub('设计主张')
p('将抽象的鼓点时间轴转化为可触摸的空间网格，让按键既承担输入，也承担可检查的状态表达；再用短而连续的教学，把“能发声”推进到“知道为什么这样编排”。模块只负责鼓与打击乐，不包含旋律键盘、和弦或调式设置。')

page();h('1 设计背景与问题定位')
sub('从音乐兴趣走向自主创作')
p('音乐是许多人表达情绪、建立联系和获得成就感的方式，视障者也有欣赏、学习、演奏乃至独立创作音乐的愿望。RNIB提供盲文乐谱、音乐学习及音乐人支持服务，也说明让音乐资源更可及具有实际意义。[1] 本项目关注有音乐兴趣但尚未掌握专业编曲工具的初学者，不预设所有视障者具有相同的音乐能力或需求。')
sub('专业能力与入门门槛之间的距离')
p('主流编曲软件通常包含多轨时间轴、钢琴卷帘、音色浏览和大量参数。对初学者而言，学习乐理和理解软件操作会同时发生；当操作又依赖视觉定位、拖拽和图形反馈时，仅凭听觉与触觉完成创作就更加困难。我的设计因此把第一步缩小为“找到一种声音，在某个时间点放下一个鼓点，再听它与其他声音的关系”。')
p('现有软件并非完全缺少无障碍支持。Ableton Live 12已支持屏幕阅读器与键盘导航，但官方仍列出部分功能的支持限制；REAPER也有OSARA等无障碍扩展。[2][3] 点拍面向的是从兴趣进入编曲的学习阶段，希望减少初学者一开始就必须理解的界面、操作和参数。')
p('硬件方面，我关注到一些入门音乐产品偏重即时发声与趣味体验，使用感受接近玩具，较少将节奏结构、持续编辑和乐理讲解连成完整学习路径。这是本项目的问题假设，并不代表对全部市售音乐硬件的结论。点拍尝试在易上手的操作与可继续学习、编排和保存的能力之间建立联系。')
sub('设计目标')
table(['目标','对应设计'],[
('降低视觉依赖','固定控件位置，鼓点通过按键下沉与弹起表达。'),
('降低学习负担','聚焦4种鼓音；实体操作与短语音教学配合。'),
('支持持续创作','独立乐段、播放控制、保存作品与导出音乐。'),
('让学习有反馈','先听、再讲解、分层跟练、按需纠错与自由改编。')],[1.45,5.25])
p('目前尚未完成视障参与者访谈与可用性测试。上述目标用于指导原型迭代，后续需要与目标使用者共同检验。')

page();h('2 面板布局与功能构成')
p('面板采用横向圆角矩形。最左侧竖向长键作为容易定位的语音入口；上部集中参数与系统功能；第二排分开播放控制和乐段选择；下部保留规则的4×16鼓点矩阵。')
picture(Path('design/v2/点拍_面板线框_V2.png'),6.65,'图2  布局迭代中的V2线框图。该图保留过程标注；矩阵静音、旋钮最终值播报等规则以后续实现为准。')
table(['控件区域','数量','功能'],[
('鼓点矩阵','64键','4种音色×16个时间步，自锁保持鼓点状态。'),
('左侧音色试听','4键','开镲、闭镲、拍手、底鼓各试听一次，不写入矩阵。'),
('乐段选择与翻组','8键','6枚互锁选择键，加上一组和下一组。'),
('播放控制','4键','播放、暂停、从头播放、循环或串联。'),
('语音与辅助开关','3键','按住说话、节拍器、操作语音播报。'),
('作品管理','2键','右上角保存与导出。'),
('推拉双档旋钮','2只','拍号分子与分母；音量与BPM。')],[1.55,.65,4.5])
p('合计85枚独立按键与2只旋钮，共87个可操作控件。旋钮的轴向档位不另计为独立按键。深蓝灰机身配合珊瑚橙、青绿与浅灰形成视觉分区；面向视障的核心信息仍由位置、形状、触感和声音承担。')

page();h('3 核心交互与使用方式')
sub('通过高低状态编排鼓点')
p('矩阵四行依次为开镲、闭镲、拍手、底鼓，横向为16个时间步。浅灰键弹起表示关闭，按下保持下沉表示开启，再按一次弹起则删除鼓点。同列可叠加多种音色。播放读取内存发声，按键不随鼓声反复升降。')
p('64枚矩阵键统一颜色，通过高低表达状态；仿真增加下沉位移和凹槽阴影。按下、复位和跟练均不自动播报，以免打断节奏；主动询问“检查按键”时才提供指导。')
sub('把拍号转成可理解的时间网格')
p('每步对应拍号分母指定的音符单位，不默认将16格当作一个4/4小节。当前无时间细分，不能直接输入半拍或更细切分。BPM以四分音符为基准。')
table(['拍号','有效步数','网格含义'],[
('4/4','16步','每步四分音符，合计4小节。'),
('3/4','15步','每步四分音符，合计5小节，尾部1步禁用。'),
('6/8','12步','每步八分音符，合计2小节，尾部4步禁用。')],[1,.95,4.75])
p('禁用尾步既不发声，也不占用循环等待时间。节拍器区分小节起点与其他位置；它属于辅助提示，不混入最终音乐导出。')
sub('乐段与旋钮')
p('6枚乐段键互锁，每次只选一个乐段。翻组每次跨6个乐段，本身不切换选择；当前演示支持24段。机械自锁键无法自动回弹，换段、载入或清空后，内存与键帽可能不同，需按语音指导手动复位。')
p('拍号旋钮弹起调分子，下沉调分母，分母在2、4、8、16间切换。音量速度旋钮弹起调音量，下沉调BPM，两项独立保存。旋转结束只读最终值。操作播报自锁键控制非矩阵操作提示的开启与关闭。')
sub('一次创作流程')
p('开机欢迎后，首次按下并松开语音长键听操作教程，再试听、编排、选段。播放继续当前位置，暂停保留位置，从头播放立即返回起点；循环重复当前段，串联按作品顺序播放多段。后续按住语音键收音，松开识别；播报时按下立即暂停声音。仿真支持文字模拟说话。保存保留作品快照；导出生成WAV和可编辑作品文件。')

page();h('4 从手绘构思到三维交互仿真')
p('我先围绕视障使用者如何找到控件、理解时间顺序、检查鼓点状态进行构思，并绘制手绘草图。随后让AI生成线框图，在多轮讨论中推敲按键分区、旋钮双档、乐段翻组和语音入口。布局逐渐明确后，再生成产品图，用于确定外观语言和空间关系。')
p('完整路径为：手绘草图 → AI线框图 → 多轮布局确认 → AI产品概念图 → Blender MCP建模 → Unity MCP仿真 → 多轮交互修正 → DeepSeek API教学Agent。设计意图由我持续提出与判断，AI把这些描述转成可以观察和操作的原型。')
picture(Path('exports/DianPai_preview.png'),6.45,'图3  Blender三维模型预览。模型将外壳、键帽、旋钮与功能区域组织为可进入仿真的对象。')
sub('MCP让软件之间的工作连续起来')
p('在实际操作体验中，Codex连接Blender MCP与Unity MCP的整体流程非常顺畅。连接后，我可以用自然语言持续提出修改，AI在Blender工作流中调用建模脚本，生成外壳、按键、旋钮与材质；模型以FBX进入Unity，再通过Unity MCP及编辑器工具链挂接交互、音频与界面，运行并检查场景。')
p('这种衔接减少了我在不同软件之间反复搬运模型、寻找命令和手动挂接控件的负担。过程中出现的网络中断、系统语音环境和构建问题，也能够在AI协助下检查、定位和修复，让我把主要精力放回设计判断和交互体验。')
p('多轮调整中，我补入保存、导出和操作播报开关，强化下沉阴影，拉开开镲与闭镲的音色差异并增强底鼓起音；还将“自动回弹”的理想同步方式修正为当前更现实的机械自锁加手动复位。')

page();h('5 从语音指令到简易教学Agent')
p('最初的AI教学只能返回一句短建议，缺少整节课的目标与记忆。我在试用后提出需要连贯的教学能力，因此将系统调整为“课程规划、进度管理、工具执行”三部分：DeepSeek生成固定目标与讲解，本地程序保存课程阶段并检查按键，试听工具负责播放原创示范和鼓点对比。')
picture(Path('exports/教学Agent界面.png'),6.1,'图4  Unity教学Agent界面。课程阶段、自然语言输入和对话记录用于观察教学流程；屏幕是仿真演示辅助。')
p('课程依次经历认识目标、听完整示范、拆解鼓点、准备练习、分层跟练、对比回顾、尝试改编、课程完成。跟练按底鼓、拍手和镲逐层组织，每个任务最多4个同类键。用户问“为什么”时保留进度，表达“我弄好了”时触发检查，要求“听一遍”时调用试听。')
p('检查不仅看当前目标键，也会发现多按、漏按、先前已完成任务被改动，以及物理与内存不一致。答疑后能回到原任务，暂停或重启后可恢复课程。结束时鼓励用户在已有节奏上自行改编，避免教学停留在机械复刻。')
p('示范使用本地鼓音和原创合成伴奏，不冒用商业歌曲片段。由于网格尚无细分，摇滚等教学明确是适配本机的入门骨架。AI可选择检查、重述、试听、对比、恢复和暂停等受限工具；涉及清空时，须由用户明确确认，程序先成功备份，再清空绑定乐段内存。')

page();h('6 AI对交互产品仿真的价值')
sub('帮助我跨越技术上的鸿沟')
p('这次项目中，AI对我最大的帮助，是让我有机会把原本停留在草图和产品图里的想法，推进成真正能操作、能发声、能教学的仿真。我能够描述“按下后保持低位”“旋钮切换档位但数值不要跳变”“矩阵不要逐键播报”，再通过运行结果判断这些设计是否合理。')
p('如果没有AI，我可能需要先分别学习Blender建模、Unity场景与C#脚本、音频播放、语音识别、API接入和状态管理，再把这些能力组合起来。以我目前的基础估计，走完这条学习路径可能需要一到两个学期。这是我对个人学习成本的感受，而不是对所有学习者时间投入的统一判断。AI让这些技术准备与设计探索能够同时推进，缩短了从想法到可体验原型的距离。')
sub('把设计讨论变成可检验的体验')
p('AI生成线框图和产品图，让我更快比较布局；三维建模与仿真则让我进一步发现静态图里不容易暴露的问题。例如，按键状态差异过小，需要增加阴影；逐键语音看似“反馈充分”，实际上会干扰节奏；普通机械自锁键无法在换段时自动回弹，需要把物理状态与内存分开处理。这些认识来自反复操作、提出问题和修正，而不是一次生成就确定方案。')
p('MCP的价值在于让AI能够进入设计软件工作流，完成场景操作、脚本执行和结果检查。我不必每次都把建议手动翻译成软件命令，而可以连续提出需求、查看结果、继续修改。这种顺畅的跨软件协作，明显降低了搭建交互仿真的操作门槛，也提高了迭代意愿。')
sub('让AI成为产品的一部分')
p('前期AI帮助我制作原型，后期接入DeepSeek API后，AI又成为产品中的教学能力。使用者可以围绕正在学习的节奏追问，而程序负责记住目标、校验操作和播放示范。对这个模块而言，AI的价值因此不止是提高开发效率，还在于帮助初学者把听到的节奏、按下的按键与简单乐理建立联系。')
sub('保留设计判断与验证责任')
p('AI降低了技术门槛，也让我更清楚地看到设计者的责任：提出具体目标，区分想象与可实现条件，判断反馈是否会打扰用户，并检查模型生成内容是否正确。我仍需要理解关键交互规则，不能仅凭仿真“看起来能运行”就认定真实产品已经无障碍。后续用户参与、机构验证与教学内容审核，仍然不可省略。')

page();h('7 阶段成果与后续改进')
p('当前交付包含Blender模型、Unity工程与Windows运行版，能够演示按键编排、乐段选择、双档旋钮、播放控制、保存导出、中文提示及教学Agent。开发过程中的软件检查覆盖以下三个层面。')
table(['检查层面','数量','验证内容'],[
('核心规则','16项','拍号时值、有效步、乐段独立、手动复位等。'),
('交互与导出','7项','矩阵静音、跟练判断、WAV数据及排除节拍器等。'),
('教学Agent','23项','完整课流、纠错、进度恢复、对比改编和备份保护等。')],[1.35,.6,4.75])
p('合计46项内部软件检查通过，并完成真实DeepSeek请求和独立运行版启动验证。这些结果证明所列软件逻辑在测试条件下运行正常，不等同于视障用户的可用性或教学效果验证。')
sub('原型边界')
p('目前没有实体电控升降、按键物理锁止或完整85键实板验证；ESP32仅准备了通信协议与接入起点。盲文区域仍需按中文盲文规范转写、确定尺寸并校核。中文语音识别尚需真实麦克风与用户环境测试，Agent课程也需要音乐教学审核。鼠标和屏幕上的仿真验证，不能代替真实触觉体验。')
sub('下一步')
p('后续将先完成ESP32与真实自锁按键的状态采集，验证消抖、开机扫描、手动复位和跨乐段操作；再邀请视障初学者参与，检验控件定位、触读负担、语音节奏与课程理解。目标是在保留低门槛的同时，让使用者逐步形成自主编排和改编的能力。')
sub('参考资料与项目依据')
link('[1] RNIB  Making music accessible for people with sight loss','https://www.rnib.org.uk/living-with-sight-loss/independent-living/leisure/music/')
link('[2] Ableton  Accessibility Options in Live 12','https://www.ableton.com/en/live-manual/12/accessibility-options-in-live/')
link('[3] OSARA  Open Source Accessibility for the REAPER Application','https://github.com/jcsteh/osara/blob/master/readme.md')
link('[4] DeepSeek  Chat Completions API','https://api-docs.deepseek.com/api/create-chat-completion/')
p('项目依据：本项目手绘构思说明、V2线框图、产品概念图、Blender模型、Unity场景、教学Agent实现记录与46项测试结果。图片均为本项目过程资料；背景资料用于说明问题，不作为已完成用户研究的替代。','Caption')

# Remove latent title paragraph borders; preserve clean black typography.
for stname in ['Title','Subtitle']:
 st=doc.styles[stname]
 pr=st.element.find(qn('w:pPr'))
 if pr is not None:
  for el in list(pr):
   if el.tag==qn('w:pBdr'):pr.remove(el)
for pp in doc.paragraphs:
 pp.paragraph_format.widow_control=True
 if pp.style.name in ['Heading 1','Heading 2']:pp.paragraph_format.keep_with_next=True
# Explicit Simplified Chinese fonts and language; strip theme font substitutions.
for style in doc.styles:
 if style.type in (1,2):
  pr=style.element.get_or_add_rPr()
  rf=pr.find(qn('w:rFonts'))
  if rf is None:rf=OxmlElement('w:rFonts');pr.insert(0,rf)
  for key in list(rf.attrib):
   if 'theme' in key.lower():del rf.attrib[key]
  rf.set(qn('w:eastAsia'),'SimHei' if style.name in ['Title','Subtitle','Heading 1','Heading 2'] else 'SimSun')
  lang=pr.find(qn('w:lang'))
  if lang is None:lang=OxmlElement('w:lang');pr.append(lang)
  lang.set(qn('w:val'),'zh-CN');lang.set(qn('w:eastAsia'),'zh-CN')
for part_root in [doc.element,sec.header._element,sec.footer._element]:
 for run in part_root.iter(qn('w:r')):
  pr=run.find(qn('w:rPr'))
  if pr is None:pr=OxmlElement('w:rPr');run.insert(0,pr)
  lang=pr.find(qn('w:lang'))
  if lang is None:lang=OxmlElement('w:lang');pr.append(lang)
  lang.set(qn('w:val'),'zh-CN');lang.set(qn('w:eastAsia'),'zh-CN')
core=doc.core_properties;core.title='点拍鼓点模块设计报告';core.subject='触觉鼓点编排 交互仿真与AI价值';core.author='';core.keywords='点拍 视障 交互仿真 MCP Blender Unity DeepSeek'
dest=OUT/'点拍鼓点模块设计报告.docx';doc.save(dest)
(OUT/'报告正文.md').write_text('\n\n'.join(source),encoding='utf-8')
print(dest)
