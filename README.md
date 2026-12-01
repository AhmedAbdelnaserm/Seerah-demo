# السيرة والصحابة (Seerah & Companions) — web app (PWA)

نسخة للمراجعة مع متخصص. تطبيق ويب بدون سيرفر: ملفات ثابتة + JSON، يعمل بلا إنترنت بعد أول تحميل (Service Worker)، قابل للتثبيت على الموبايل.

## تشغيل محلي
ES modules تحتاج سيرفر (لا تعمل بفتح الملف مباشرة):
`python -m http.server 8000` ثم افتح http://localhost:8000

## رفع على GitHub Pages (الريبو Seerah-demo)
الطريقة 1 (من الكمبيوتر، المتصفح): فك الـzip. ادخل الريبو > Add file > Upload files. اسحب **محتويات** المجلد (index.html, sw.js, manifest.webmanifest, ومجلدات assets, data, icons, src, docs, tests, tools) بما فيها المجلدات. Commit changes. بعدها Settings > Pages (main, /root) شغالة بالفعل.
الطريقة 2 (git):
```
git clone https://github.com/AhmedAbdelnaserm/Seerah-demo.git
cd Seerah-demo
# انسخ محتويات المجلد المفكوك هنا (فوق index.html القديم)
git add index.html sw.js manifest.webmanifest README.md assets data icons src docs tests tools
git status        # راجع قائمة الملفات قبل الـcommit
git commit -m "Seerah app: clean architecture, content JSON, audio, PWA"
git push
```
بعد النشر افتح https://ahmedabdelnaserm.github.io/Seerah-demo/ . لو شفت نسخة قديمة: حدّث الصفحة مرتين (الـService Worker يحدّث الكاش عند أول زيارة جديدة).

## الاختبارات
- وحدة (Node بلا مكتبات): `node --test tests/domain.test.mjs`
- متصفح حقيقي: `npm i puppeteer-core` ثم `CHROME=/path/to/chrome node tests/e2e/e2e.mjs`
- مطابقة النصوص مع المصدر: `python3 tools/verify_content.py` (تعيد تحميل كل حديث من رابط التحقق وتتأكد أن النص حرفي)

## إعادة توليد المحتوى (للمطوّر)
`tools/build_data.py` (JSON من المصادر) ثم `tools/build_audio.py` (Edge TTS، ar-SA-HamedNeural) ثم `tools/restore_punct.py` ثم `tools/gen_sw.py`. هذه السكربتات تعتمد على ملفات خام في /tmp (صفحات ويكيبيديا + نسخ hadith-api) وهي للمرجع.

## الفيديوهات
4 مقاطع MP4 في `assets/video/` (نزول الوحي، بدر، فتح مكة، الهجرة) مع صور مصغّرة. كل مقطع:
- صوت حامد نفسه المستخدم في الفصل (`ar-SA-HamedNeural`)، والتوقيت مأخوذ من ملف الكلمات، فالتظليل متزامن تمامًا.
- خريطة تخطيطية متحركة أو مشهد خطّي بخط الرقعة، بلا أي تجسيد للنبي ﷺ أو الصحابة.
- نصه منقول من فصل السيرة المقابل، ومكتوب في الفيديو وفي صفحته: المصدر، والدرجة «غير مُراجَع»، وأنه يحتاج مراجعة الشيخ.

إعادة توليد مقطع: `node tools/video/render.mjs --ch n-16 --mode map --route hijra --id v-hijra --fps 12` (يحتاج puppeteer-core و ffmpeg، ويحفظ الإطارات في /tmp/vid ليكمل من حيث توقف).
البيانات في `data/videos.json` والمسارات في `data/video_routes.json`. الفيديوهات تُخزَّن عند أول تشغيل فقط (لا تُحمَّل مسبقًا) لتقليل حجم التحميل الأول.

## ما هو مراجَع وما ليس كذلك
انظر شاشة "المصادر" داخل التطبيق ووثيقة docs/ARCHITECTURE.md. باختصار: نصوص المواقف حرفية من صحيحي البخاري ومسلم (بنص مشكول من hadith-api) ومطابقتها مفحوصة آليا، أما باقي البيانات (غزوات، سرايا، خلفاء، تواريخ حياة، أحداث الهجرة) فمن ويكيبيديا العربية (ثانوي، غير مراجع). عناوين المواقف وتشكيل نص الهجرة من إعداد المطوّر. لا يوجد تصوير لأي شخص.

## الحالة الحالية (آخر تحديث)
- 64 قصة كاملة: النبي ﷺ، 12 صحابيًا، 4 خلفاء، 28 غزوة، 19 سرية. كل قصة مقسمة إلى أقسام، لكل قسم مصدره وموضعه ودرجته، مع تشكيل كامل وصوت (ar-SA-HamedNeural).
- كل قصة فيها قسم "نواقص معلنة" يذكر ما لم يُقرأ أو ما فيه خلاف. المحتوى غير المراجع موسوم "غير مراجع" لحين مراجعة الشيخ.
- الخط الزمني: بطاقات أحداث (تاريخ هجري، ميلادي تقريبي من السنة، ملخص، المكان، القائد، النتيجة، رابط للقصة)، مع تصفية بين الغزوات والسرايا.
- القصص مصدرها ملفات JSON في tools/stories_src ثم `python3 tools/pack_stories.py` ثم `python3 tools/build_audio_stories.py` ثم `python3 tools/gen_sw.py`.
- الاختبارات: `node --test tests/domain.test.mjs` (15) و `node tests/e2e/e2e.mjs` (108).
