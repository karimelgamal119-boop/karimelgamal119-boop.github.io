// Editorial senses are selected by transcript context, CEFR band and learner history.
const entries = [
['figure out','B1','phrasal verb','يفهم أو يلاقي حل','I finally figured out why the app kept closing.','فهمت أخيرًا ليه التطبيق كان بيقفل كل شوية.'],
['run into','B1','phrasal verb','يقابل حد بالصدفة','I ran into my neighbour at the station.','قابلت جاري بالصدفة في المحطة.'],
['get used to','B1','expression','يتعوّد على','It took me a week to get used to the noise.','خدت أسبوع عشان أتعود على الدوشة.'],
['turn out','B1','phrasal verb','يطلع في الآخر','Things turned out better than I expected.','الحاجات طلعت أحسن من اللي كنت متوقعه.'],
['opportunity','B1','noun','فرصة','This course is an opportunity to meet people.','الكورس ده فرصة أتعرف على ناس.'],
['eventually','B1','adverb','في الآخر، بعد شوية وقت','We eventually found the right platform.','في الآخر لقينا الرصيف الصح.'],
['run out of','B1','phrasal verb','اللي عنده من حاجة يخلص','We ran out of time before the last question.','الوقت خلص مننا قبل آخر سؤال.'],
['hang on a second','B1','expression','استنى ثانية','Hang on a second while I find my keys.','استنى ثانية لحد ما ألاقي مفاتيحي.'],
['cut back on','B2','phrasal verb','يقلّل من','I cut back on coffee so I could sleep better.','قللت القهوة عشان أعرف أنام أحسن.'],
['stick with','B2','phrasal verb','يكمل في حاجة حتى لو صعبة','Stick with the plan for another week.','كمّل على نفس الخطة أسبوع كمان.'],
['get away with','B2','phrasal verb','يعمل حاجة غلط ويفلت من عواقبها','He thought he could get away with cheating.','كان فاكر إنه هيغش وهيفلت بيها.'],
['come across','B2','phrasal verb','يلاقي حاجة أو يقابل حد بالصدفة','I came across an old photo in my drawer.','لقيت صورة قديمة بالصدفة في الدرج.'],
['overwhelmed','B2','adjective','حاسس إن الدنيا ضاغطة عليه','I felt overwhelmed by all the deadlines.','حسيت إن مواعيد التسليم كلها ضاغطة عليّا.'],
['uncertainty','B2','noun','عدم وضوح هيحصل إيه','There is uncertainty about the start date.','لسه مش واضح هنبدأ إمتى.'],
['bring up','B2','phrasal verb','يفتح سيرة موضوع','Can I bring up a problem from yesterday?','ممكن أفتح سيرة مشكلة حصلت امبارح؟'],
['weigh up','B2','phrasal verb','يفكر في المميزات والعيوب','We need to weigh up both offers.','محتاجين نفكر في مميزات وعيوب العرضين.'],
['burnout','C1','noun','إرهاق شديد من ضغط مستمر','She took a break to recover from burnout.','خدت فترة راحة عشان تفوق من إرهاق الشغل.'],
['strike a balance','C1','collocation','يوازن بين حاجتين','I try to strike a balance between study and rest.','بحاول أوازن بين المذاكرة والراحة.'],
['rule of thumb','C1','expression','قاعدة تقريبية بنمشي عليها','As a rule of thumb, allow an extra hour.','كقاعدة عامة سيب ساعة زيادة احتياطي.'],
['underlying','C1','adjective','مستخبّي ورا حاجة أو هو أساسها','We need to find the underlying cause.','لازم نعرف السبب الأساسي اللي ورا المشكلة.'],
['on the same page','C1','idiom','متفقين وفاهمين الموضوع بنفس الطريقة','Let’s check we are on the same page.','خلينا نتأكد إننا فاهمين بعض.'],
['feasibility','C1','noun','إمكانية تنفيذ حاجة فعليًا','We discussed the feasibility of the move.','اتكلمنا عن إذا كان النقل ممكن يتنفذ فعلاً.'],
['a foregone conclusion','C2','expression','نتيجة كانت محسومة من الأول','Winning was never a foregone conclusion.','المكسب ماكانش مضمون من الأول.'],
['read between the lines','C2','idiom','يفهم المعنى اللي مش متقال بشكل مباشر','Read between the lines of her reply.','حاول تفهم الكلام اللي ورا ردّها.'],
['take issue with','C2','expression','يعترض على نقطة معينة','I take issue with the final assumption.','أنا عندي اعتراض على الافتراض الأخير.'],
['a double-edged sword','C2','idiom','سلاح ليه فايدة وضرر في نفس الوقت','Flexibility can be a double-edged sword.','المرونة ممكن تبقى سلاح ليه فايدة وضرر.'],
['inadvertently','C2','adverb','من غير قصد','I inadvertently sent the draft to everyone.','بعتّ المسودة للكل من غير قصد.'],
['inexorable','C2','adjective','مستمر ومحدش قادر يوقفه','They recorded the inexorable rise in demand.','سجلوا الزيادة المستمرة في الطلب اللي محدش قادر يوقفها.']
].map(([word,level,part,arabic,example,translation])=>({word,level,part,arabic,example,translation,origin:'Study dictionary'}));
const variants={'figured out':'figure out','figuring out':'figure out','ran into':'run into','running into':'run into','turned out':'turn out','came across':'come across','ran out of':'run out of','brought up':'bring up','got away with':'get away with'};
function dictionary(term,sentence=''){
 const key=normVideo(term), entry=entries.find(e=>e.word===(variants[key]||key));
 if(!entry)return null;
 const r={...entry,word:term,context:entry.arabic};
 if(entry.word==='run into'&&/problem|issue|trouble|delay|difficulty|difficulties/i.test(sentence))
  Object.assign(r,{arabic:'يواجه مشكلة أو عقبة',context:'هنا المقصود إنه واجه صعوبة وهو بيعمل حاجة',example:'We ran into a problem during the update.',translation:'قابلتنا مشكلة وإحنا بنعمل التحديث.'});
 if(entry.word==='come across'&&/across as/i.test(sentence))
  Object.assign(r,{arabic:'يدي انطباع',context:'هنا بيتكلم عن الانطباع اللي بيوصل للناس',example:'She comes across as confident.',translation:'بتدي انطباع إنها واثقة في نفسها.'});
 return r
}
