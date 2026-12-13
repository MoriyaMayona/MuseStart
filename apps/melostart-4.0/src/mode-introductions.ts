export const modeIntroductions={
 personalCoach:'个人学习助手会根据真实练习记录，结合你今天的目标和时间，推荐学习与复习。你可以换任务、暂停计划，随时回到原课程。',
 onboarding:'引导模式先带你认识产品的位置、按键和基本操作。',
 performanceLesson:'演奏教学适合刚入门的用户，会一步步教你使用产品，通过简单的节拍、旋律、鼓点和和弦练习，建立对音乐的初步感受。',
 theoryLesson:'乐理教学更深入、专业，适合希望进阶学习的用户，通过听辨和改编练习理解拍号、调性、和声与曲式。',
 multitrack:'分轨录制是较容易上手的演奏模式。一次专心录一个声部，通常先录旋律，再听着已有录音分别加入鼓点和和弦；最后合成回听，也可以分段录制和单独重录某一轨。',
 free:'自由演奏的录制更复杂，适合熟悉产品后尝试。你需要一边弹琴，一边控制和弦、鼓点和音色；一次同步记录三部分的演奏与切换操作，也可以分段继续创作。'
};
export const modeChoiceIntroduction='想安排今天学什么，可以选个人学习助手；想打好基础，可以选演奏教学；想深入学习，可以选乐理教学。想尝试录一首作品，建议先选分轨录制；熟悉以后，再尝试需要同时控制多个声部的自由演奏。';
export const creationDifference=modeIntroductions.multitrack+modeIntroductions.free;
export const allModesIntroduction=modeIntroductions.performanceLesson+modeIntroductions.theoryLesson+creationDifference+modeIntroductions.personalCoach;
