#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Extract source passages for every story entry from public-domain texts.

Sources (all public domain, downloaded locally):
  B = bidaya.txt      البداية والنهاية - ابن كثير (OpenITI Shamela0004445)
  S = sira_ibn_ishaq.md  السيرة النبوية - ابن إسحاق/ابن هشام (OpenITI Shamela0009862)
  U = usd_ghaba.txt   أسد الغابة في معرفة الصحابة - ابن الأثير (OpenITI Shamela0023700)
  W = ar.wikisource.org API (الطبقات الكبرى لابن سعد, سيرة ابن هشام)

Output: /downloads/seerah/sources/extracts/<id>.txt  (+ provenance header lines)
        /downloads/seerah/sources/extracts/_report.json  coverage report

Extraction modes per entry:
  ("H", file, regex)  header-based: from the matching '### ' header until the
                      next header of same-or-higher level.
  ("M", file, regex, ctx)  mention-based: context windows around every match.
"""
import json, os, re, sys, time, urllib.request, urllib.parse

SRC = "/downloads/seerah/sources/openiti"
WS_CACHE = "/downloads/seerah/sources/wikisource"
OUT = "/downloads/seerah/sources/extracts"
os.makedirs(OUT, exist_ok=True)
os.makedirs(WS_CACHE, exist_ok=True)

UA = {"User-Agent": "SeerahResearchBot/0.1 (personal educational app)"}

FILES = {
    "B": ("bidaya.txt", "البداية والنهاية لابن كثير"),
    "S": ("sira_ibn_ishaq.md", "السيرة النبوية لابن إسحاق برواية ابن هشام"),
    "T": ("tabaqat.md", "الطبقات الكبرى لابن سعد"),
    "U": ("usd_ghaba.txt", "أسد الغابة في معرفة الصحابة لابن الأثير"),
}
_lines = {}

def lines_of(key):
    if key not in _lines:
        with open(os.path.join(SRC, FILES[key][0]), encoding="utf-8") as f:
            _lines[key] = f.read().splitlines()
    return _lines[key]

HDR = re.compile(r"^###\s+(\|+|\$)")

def clean(text):
    text = re.sub(r"PageV\d+P\d+", "", text)
    text = re.sub(r"ms\d+", "", text)
    text = re.sub(r"</?span[^>]*>", "", text)
    text = re.sub(r"^# ?", "", text, flags=re.M)
    text = re.sub(r"^~~", "", text, flags=re.M)
    text = re.sub(r"\[\d+\]", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()

def extract_header(key, pat, maxchars=60000):
    lines = lines_of(key)
    rx = re.compile(pat)
    start = None
    for i, l in enumerate(lines):
        if rx.search(l):
            start = i
            break
    if start is None:
        return None
    m = HDR.match(lines[start])
    lvl = len(m.group(1)) if m else 1
    end = len(lines)
    for i in range(start + 1, len(lines)):
        m2 = HDR.match(lines[i])
        if m2 and len(m2.group(1)) <= lvl:
            end = i
            break
    return clean("\n".join(lines[start:end]))[:maxchars]

def extract_mentions(key, pat, ctx=45, maxhits=4, maxchars=30000):
    lines = lines_of(key)
    rx = re.compile(pat)
    chunks = []
    for i, l in enumerate(lines):
        if rx.search(l) and not l.startswith("### "):
            a, b = max(0, i - 5), min(len(lines), i + ctx)
            chunks.append("\n".join(lines[a:b]))
            if len(chunks) >= maxhits:
                break
    if not chunks:
        return None
    return clean("\n\n-----\n\n".join(chunks))[:maxchars]

def wikisource_fetch(title):
    """Fetch plaintext of a wikisource page, with local cache."""
    safe = re.sub(r"[^\w\-]+", "_", title)
    cache = os.path.join(WS_CACHE, safe + ".txt")
    if os.path.exists(cache) and os.path.getsize(cache) > 0:
        return open(cache, encoding="utf-8").read()
    q = urllib.parse.urlencode({
        "action": "query", "prop": "extracts", "explaintext": 1,
        "redirects": 1, "format": "json", "titles": title})
    url = "https://ar.wikisource.org/w/api.php?" + q
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.load(r)
        pages = data.get("query", {}).get("pages", {})
        text = ""
        for p in pages.values():
            text = p.get("extract", "") or ""
        if text:
            open(cache, "w", encoding="utf-8").write(text)
            time.sleep(1.2)
            return text
    except Exception as e:
        print("wikisource error:", title, e)
    return None

def wikisource_subpages(prefix):
    q = urllib.parse.urlencode({
        "action": "query", "list": "allpages", "apprefix": prefix,
        "aplimit": 500, "format": "json"})
    url = "https://ar.wikisource.org/w/api.php?" + q
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.load(r)
        return [p["title"] for p in data.get("query", {}).get("allpages", [])]
    except Exception as e:
        print("wikisource list error:", e)
        return []

# ---------------------------------------------------------------- mapping ---
# kind: H = header, M = mentions
MAP = {
    # companions (Usd al-Ghaba biographies)
    "c-abu-bakr":      [("H", "U", r"^### \$ \d+- عبد الله بن عثمان أبو بكر الصديق")],
    "c-umar":          [("H", "U", r"^### \$ [0-9]+- عمر بن الخطاب$")],
    "c-uthman":        [("H", "U", r"^### \$ 3583- عثمان بن عفان")],
    "c-ali":           [("H", "U", r"^### \$ .*على بن أبى طالب")],
    "c-talha":         [("H", "U", r"^### \$ .*طلحة بن عبيد الله")],
    "c-zubayr":        [("H", "U", r"^### \$ 1732- الزبير بن العوام")],
    "c-abd-al-rahman": [("H", "U", r"^### \$ 3364- عبد الرحمن بن عوف")],
    "c-saad":          [("H", "U", r"^### \$ 2037- سعد بن مالك القرشي")],
    "c-abu-ubayda":    [("H", "U", r"^### \$ .*بن الجراح")],
    "c-said-bin-zayd": [("H", "U", r"^### \$ 2075- سعيد بن زيد القرشي")],
    "c-musab":         [("H", "U", r"^### \$ .*مصعب بن عمير")],
    "c-bilal":         [("H", "U", r"^### \$ .*بلال بن رباح")],
    # caliphate periods (Bidaya)
    "k-abu-bakr": [("H", "B", r"^### \|\| \[خلافة أبي بكر الصديق\]")],
    "k-umar":     [("H", "B", r"^### \|\|.*خلافة عمر بن الخطاب")],
    "k-uthman":   [("H", "B", r"^### \|\| \[خلافة أمير المؤمنين عثمان بن عفان\]")],
    "k-ali":      [("H", "B", r"^### \|\|.*خلافة علي بن أبي طالب")],
    # ghazawat
    "gz-01": [("H", "B", r"^### \|\| ذكر أول المغازي")],
    "gz-02": [("H", "B", r"^### \|\| \[غزوة بواط\]")],
    "gz-03": [("H", "B", r"^### \|\| \[غزوة بدر الأولى\]")],
    "gz-04": [("M", "S", r"العشيرة", 50), ("M", "B", r"غزوة العشيرة", 50)],
    "gz-05": [("H", "B", r"^### \|\| \[غزوة بدر العظمى\]")],
    "gz-06": [("H", "B", r"^### \|\| فصل في ذكر غزوة بني سليم")],
    "gz-07": [("H", "B", r"^### \|\| \[خبر يهود بني قينقاع\]")],
    "gz-08": [("H", "B", r"^### \|\| \[غزوة السويق\]")],
    "gz-09": [("H", "S", r"^### \|\| غزوة ذي أمر"), ("M", "B", r"غزوة نجد ويقال لها: غزوة ذي أمر", 60)],
    "gz-10": [("H", "B", r"^### \|\| \[غزوة الفرع\]")],
    "gz-11": [("H", "B", r"^### \|\| \[غزوة أحد\]")],
    "gz-12": [("H", "B", r"^### \|\|\| \[خروج النبي صلى الله عليه وسلم بأصحابه في أثر أبي سفيان\]")],
    "gz-13": [("H", "B", r"^### \|\| \[غزوة بني النضير\]")],
    "gz-14": [("M", "B", r"غزوة نجد", 60), ("H", "S", r"^### \|\| غزوة ذي أمر")],
    "gz-15": [("H", "B", r"^### \|\| \[غزوة بدر الآخرة\]")],
    "gz-16": [("H", "B", r"^### \|\| غزوة دومة الجندل")],
    "gz-17": [("H", "B", r"^### \|\| \[غزوة الخندق\]")],
    "gz-18": [("H", "B", r"^### \|\| \[غزوة بني قريظة\]")],
    "gz-19": [("H", "B", r"^### \|\| \[غزوة بني لحيان\]")],
    "gz-20": [("H", "B", r"^### \|\| \[غزوة بني المصطلق")],
    "gz-21": [("H", "B", r"^### \|\| \[غزوة الحديبية\]")],
    "gz-22": [("H", "B", r"^### \|\| غزوة ذي قرد")],
    "gz-23": [("H", "B", r"^### \|\| \[غزوة خيبر\]"), ("H", "B", r"^### \|\|\| فصل في مروره صلى الله عليه وسلم بوادي القرى")],
    "gz-24": [("H", "B", r"^### \|\| \[غزوة ذات الرقاع\]")],
    "gz-25": [("H", "B", r"^### \|\| \[غزوة الفتح الأعظم\]")],
    "gz-26": [("H", "B", r"^### \|\| \[غزوة هوازن يوم حنين\]")],
    "gz-27": [("H", "B", r"^### \|\| \[غزوة الطائف\]")],
    "gz-28": [("H", "B", r"^### \|\| ذكر غزوة تبوك")],
    # saraya
    "sr-01": [("H", "B", r"^### \|\|\| \[بعث حمزة بن عبد المطلب إلى سيف البحر\]"), ("H", "B", r"^### \|\|\| \[فصل في سرية حمزة")],
    "sr-02": [("H", "B", r"^### \|\|\| \[فصل في سرية عبيدة بن الحارث")],
    "sr-03": [("H", "B", r"^### \|\|\| \[فصل في عقد رسول الله.*لواء لسعد بن أبي وقاص\]")],
    "sr-04": [("H", "B", r"^### \|\| \[باب سرية عبد الله بن جحش\]")],
    "sr-05": [("H", "B", r"^### \|\| \[سرية زيد بن حارثة\]"), ("M", "B", r"القردة", 50)],
    "sr-06": [("M", "B", r"سرية أبي سلمة بن عبد الأسد", 60), ("M", "S", r"أبي سلمة بن عبد الأسد", 60)],
    "sr-07": [("H", "B", r"^### \|\| \[مقتل خالد بن سفيان")],
    "sr-08": [("H", "B", r"^### \|\| \[سرية بئر معونة\]")],
    "sr-09": [("H", "B", r"^### \|\| \[غزوة الرجيع\]")],
    "sr-10": [("M", "B", r"القرطاء", 60), ("M", "S", r"القرطاء", 60)],
    "sr-11": [("M", "S", r"سرية الغمر|الغمر", 50), ("M", "B", r"سرية الغمر", 50)],
    "sr-12": [("H", "B", r"^### \|\| \[خروج أبي بكر إلى ذي القصة\]"), ("M", "S", r"ذي القصة", 50)],
    "sr-13": [("H", "B", r"^### \|\| \[سرية أبي عبيدة بن الجراح إلى سيف البحر\]")],
    "sr-14": [("H", "B", r"^### \|\| \[سرية ابن أبي العوجاء السلمي إلى بني سليم\]")],
    "sr-15": [("M", "S", r"العيص", 60), ("M", "B", r"سرية.*العيص|العيص", 60)],
    "sr-16": [("W", "الطبقات الكبرى/الجزء الثاني", r"سرية عبد الله بن رواحة|الطرف"), ("M", "S", r"سرية عبد الله بن رواحة", 60)],
    "sr-17": [("M", "B", r"حسمى", 60), ("M", "S", r"حسمى", 60)],
    "sr-18": [("M", "S", r"وادي القرى", 60), ("M", "B", r"بعث.*وادي القرى|سرية.*وادي القرى", 60)],
    "sr-19": [("M", "B", r"عبد الرحمن بن عوف.*دومة|دومة الجندل.*عبد الرحمن", 60), ("M", "S", r"دومة الجندل", 60)],
}

def extract_wikisource(title, pat, ctx=60, maxhits=3, maxchars=30000):
    text = wikisource_fetch(title)
    if not text:
        return None
    lines = text.splitlines()
    rx = re.compile(pat)
    chunks = []
    for i, l in enumerate(lines):
        if rx.search(l):
            chunks.append("\n".join(lines[max(0, i - 3):i + ctx]))
            if len(chunks) >= maxhits:
                break
    if not chunks:
        return None
    return clean("\n\n-----\n\n".join(chunks))[:maxchars]

# Tabaqat (Ibn Sa'd) saraya headers appended to MAP
_T = {
 "sr-01": r"^### \|\|\| سرية حمزة", "sr-02": r"^### \|\|\| سرية عبيدة بن الحارث",
 "sr-03": r"^### \|\|\| سرية سعد بن أبي وقاص", "sr-04": r"^### \|\|\| سرية عبد الله بن جحش",
 "sr-05": r"^### \|\|\| سرية زيد بن حارثة «2»", "sr-06": r"^### \|\|\| سرية أبي سلمة",
 "sr-07": r"^### \|\|\| سرية عبد الله بن أنيس", "sr-08": r"^### \|\|\| سرية المنذر بن عمرو",
 "sr-09": r"^### \|\|\| سرية مرثد", "sr-10": r"^### \|\|\| سرية محمد بن مسلمة إلى القرطاء",
 "sr-11": r"^### \|\|\| سرية عكاشة بن محصن الأسدي إلى الغمر",
 "sr-12": r"^### \|\|\| سرية محمد بن مسلمة إلى ذي القصة",
 "sr-13": r"^### \|\|\| سرية أبي عبيدة بن الجراح إلى ذي القصة",
 "sr-14": r"^### \|\|\| سرية زيد بن حارثة إلى بني سليم بالجموم",
 "sr-15": r"^### \|\|\| سرية زيد بن حارثة إلى العيص", "sr-16": r"^### \|\|\| سرية زيد بن حارثة إلى الطرف",
 "sr-17": r"^### \|\|\| سرية زيد بن حارثة.*إلى حسمى", "sr-18": r"^### \|\|\| سرية زيد بن حارثة إلى وادي القرى",
 "sr-19": r"^### \|\|\| سرية عبد الرحمن بن عوف إلى دومة",
}
for _k,_v in _T.items():
    MAP[_k]=[x for x in MAP[_k] if x[0]=="H"]+[("H","T",_v)]

def run():
    report = {}
    for eid, steps in MAP.items():
        parts, provenance = [], []
        for step in steps:
            kind, key, pat = step[0], step[1], step[2]
            if kind == "H":
                t = extract_header(key, pat)
            elif kind == "W":
                t = extract_wikisource(key, pat)
                key_label = "الطبقات الكبرى لابن سعد (ويكي مصدر)"
                if t:
                    parts.append(t)
                    provenance.append(key_label)
                continue
            else:
                t = extract_mentions(key, pat, step[3] if len(step) > 3 else 45)
            if t:
                parts.append(t)
                provenance.append(FILES[key][1])
        if parts:
            head = "### المصادر: " + " + ".join(sorted(set(provenance))) + "\n\n"
            open(os.path.join(OUT, eid + ".txt"), "w", encoding="utf-8").write(head + "\n\n=====\n\n".join(parts))
            report[eid] = {"chars": sum(len(p) for p in parts), "sources": sorted(set(provenance))}
        else:
            report[eid] = {"chars": 0, "sources": []}
        print(eid, report[eid]["chars"])
    json.dump(report, open(os.path.join(OUT, "_report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    missing = [k for k, v in report.items() if v["chars"] == 0]
    print("MISSING:", missing)

if __name__ == "__main__":
    run()
