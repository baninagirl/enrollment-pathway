/* Child history (Dec 23) — what an absent child's record looked like when they stopped, for the Retention page.
   The level ladder, the study plan maths (compute / viewStartInfo / forwardStatus / statusOf) are copied from student.html,
   and the ASHR qualifying tables and tierFor from ashr.html, so the numbers match those pages. */
window.ChildHistory = (function(){
  "use strict";
  let AS_OF = null, histRows = [];
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  const LADDER = {
    Math: ["6A","5A","4A","3A","2A","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O"],
    Reading: ["7A","6A","5A","4A","3A","2A","AI","AII","BI","BII","CI","CII","DI","DII","EI","EII","FI","FII","GI","GII","HI","HII","I-I","I-II","J","K","L"]
  };
  const LEVEL_ALIAS = { Reading: { "G":"GI", "H":"HI", "II":"I-I", "III":"I-II", "I":"I-I", "I-1":"I-I", "I-2":"I-II" } };
  const TOPICS = {
    Math: { "6A":"Counting, Number Reading Exercises, Number of Dots", "5A":"Number Reading Exercises and Sequence of Numbers",
      "4A":"Number Reading and Writing Exercises", "3A":"Number Reading and Writing Exercises, Introduction to Addition", "2A":"Addition",
      "A":"Addition and Subtraction I", "B":"Addition and Subtraction II", "C":"Elementary Multiplication and Division",
      "D":"Multiplication and Division, Introduction to Fractions", "E":"Operations on Fractions and Decimals", "F":"Order of Operations",
      "G":"Positive and Negative Numbers, Elementary Algebraic Expressions", "H":"Simultaneous Linear Equations in Two, Three, or Four Variables, Linear Functions",
      "I":"Factorization, Quadratic Equations", "J":"Advanced Factorization, Quadratic Equations" },
    Reading: { "7A":"Connecting Words to familiar Objects, Saying Words with the same Sound, Putting Words Together",
      "6A":"Recognizing Familiar Words, Saying Rhyming Words and Phrases", "5A":"Saying the Sounds of Letters, Putting Sounds Together",
      "4A":"Consonant Combinations, Changing Letter Sounds", "3A":"Sound Patterns, Compound Words", "2A":"Word Puzzles, Function of Words",
      "AI":"Simple Sentences, Basic Expressions, Sentence Topics, Thought Sequence", "AII":"Simple Sentences, Basic Expressions, Sentence Topics, Thought Sequence",
      "BI":"Subject and Predicate, Expressions in the Past, Modifiers, Defining Words, Identifying Ideas, Comparing and Contrasting",
      "BII":"Subject and Predicate, Expressions in the Past, Modifiers, Defining Words, Identifying Ideas, Comparing and Contrasting",
      "CI":"Parts of a Sentence, Expressions of Language, Elements of Statements, Organizing Information, Synthesizing Ideas",
      "CII":"Parts of a Sentence, Expressions of Language, Elements of Statements, Organizing Information, Synthesizing Ideas",
      "DI":"Combining Sentences, Statements from Paragraphs, Topic, Main Idea, Understanding Paragraphs",
      "DII":"Combining Sentences, Statements from Paragraphs, Topic, Main Idea, Understanding Paragraphs" }
  };
  const READING_CURVES = {"kis":{"PK3":[40,41.67,43.33,45,46.67,48.33,50,51.67,53.33,55,56.67,58.33,60,61.67,63.33,65,66.67,68.33,70,71.67,73.33,75,76.67,78.33,80,81.67,83.33,85,86.67,88.33,90],"PK2":[60,61.67,63.33,65,66.67,68.33,70,71.67,73.33,75,76.67,78.33,80,81.67,83.33,85.0,86.67,88.33,90.0,91.67,93.33,95.0,96.67,98.33,100,101.67,103.33,105,106.67,108.33,110],"PK1":[80,81.67,83.33,85,86.67,88.33,90,91.67,93.33,95,96.67,98.33,100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120,121.67,123.33,125,126.67,128.33,130],"K":[100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120,121.67,123.33,125,126.67,128.33,130,131.67,133.33,135,136.67,138.33,140,141.67,143.33,145,146.67,148.33,150],"P1":[120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220],"P2":[160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260],"P3":[200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300],"P4":[240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340],"P5":[280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,363.33,366.67,370,373.33,376.67,380.0],"P6":[320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,363.33,366.67,370,373.33,376.67,380,383.33,386.67,390,393.33,396.67,400,403.33,406.67,410,413.33,416.67,420.0],"P7":[360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405.0,406.67,408.33,410.0],"P8":[380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425.0,426.67,428.33,430.0],"P9":[400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425,426.67,428.33,430,431.67,433.33,435,436.67,438.33,440,441.67,443.33,445.0,446.67,448.33,450.0]},"bronze":{"PK3":[50,51.67,53.33,55,56.67,58.33,60,61.67,63.33,65,66.67,68.33,70,71.67,73.33,75,76.67,78.33,80,81.67,83.33,85,86.67,88.33,90.0,91.67,93.33,95.0,96.67,98.33,100],"PK2":[70,71.67,73.33,75,76.67,78.33,80,81.67,83.33,85,86.67,88.33,90.0,91.67,93.33,95.0,96.67,98.33,100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120],"PK1":[90,91.67,93.33,95,96.67,98.33,100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160],"K":[110,111.67,113.33,115,116.67,118.33,120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200],"P1":[140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240],"P2":[180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280],"P3":[220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320],"P4":[260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360.0],"P5":[300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380],"P6":[340,343.33,346.67,350,353.33,356.67,360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400],"P7":[360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405.0,406.67,408.33,410.0],"P8":[380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425.0,426.67,428.33,430.0],"P9":[400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425,426.67,428.33,430,431.67,433.33,435,436.67,438.33,440,441.67,443.33,445.0,446.67,448.33,450.0]},"silver":{"PK3":[80,81.67,83.33,85,86.67,88.33,90,91.67,93.33,95,96.67,98.33,100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120,123.33,126.67,130,133.33,136.67,140],"PK2":[100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180],"PK1":[120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220],"K":[160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260],"P1":[200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300],"P2":[240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340],"P3":[280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,361.67,363.33,365,366.67,368.33,370],"P4":[320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390],"P5":[360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405.0,406.67,408.33,410.0],"P6":[380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425.0,426.67,428.33,430.0],"P7":[380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425.0,426.67,428.33,430.0],"P8":[400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425,426.67,428.33,430,431.67,433.33,435,436.67,438.33,440,441.67,443.33,445.0,446.67,448.33,450.0],"P9":[420,421.67,423.33,425,426.67,428.33,430,431.67,433.33,435,436.67,438.33,440,441.67,443.33,445,446.67,448.33,450,451.67,453.33,455,456.67,458.33,460,461.67,463.33,465.0,466.67,468.33,470.0]},"gold":{"PK3":[100,101.67,103.33,105,106.67,108.33,110,111.67,113.33,115,116.67,118.33,120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180],"PK2":[120,123.33,126.67,130,133.33,136.67,140,143.33,146.67,150,153.33,156.67,160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220],"PK1":[160,163.33,166.67,170,173.33,176.67,180,183.33,186.67,190,193.33,196.67,200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260],"K":[200,203.33,206.67,210,213.33,216.67,220,223.33,226.67,230,233.33,236.67,240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300],"P1":[240,243.33,246.67,250,253.33,256.67,260,263.33,266.67,270,273.33,276.67,280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340],"P2":[280,283.33,286.67,290,293.33,296.67,300,303.33,306.67,310,313.33,316.67,320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,361.67,363.33,365,366.67,368.33,370],"P3":[320,323.33,326.67,330,333.33,336.67,340,343.33,346.67,350,353.33,356.67,360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390],"P4":[360,361.67,363.33,365,366.67,368.33,370,371.67,373.33,375,376.67,378.33,380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405.0,406.67,408.33,410.0],"P5":[380,381.67,383.33,385,386.67,388.33,390,391.67,393.33,395,396.67,398.33,400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425.0,426.67,428.33,430.0],"P6":[400,401.67,403.33,405,406.67,408.33,410,411.67,413.33,415,416.67,418.33,420,421.67,423.33,425,426.67,428.33,430,431.67,433.33,435,436.67,438.33,440,441.67,443.33,445.0,446.67,448.33,450.0],"P7":[420,421.67,423.33,425,426.67,428.33,430,431.67,433.33,435,436.67,438.33,440,441.67,443.33,445,446.67,448.33,450,451.67,453.33,455,456.67,458.33,460,461.67,463.33,465.0,466.67,468.33,470.0],"P8":[440,441.67,443.33,445,446.67,448.33,450,451.67,453.33,455,456.67,458.33,460,461.67,463.33,465,466.67,468.33,470,471.67,473.33,475,476.67,478.33,480,481.67,483.33,485.0,486.67,488.33,490.0],"P9":[460,461.67,463.33,465,466.67,468.33,470,471.67,473.33,475,476.67,478.33,480,481.67,483.33,485,486.67,488.33,490,491.67,493.33,495,496.67,498.33,500,501.67,503.33,505.0,506.67,508.33,510.0]}};     // {kis|bronze|silver|gold: {grade: [31 monthly values from the school-year start]}}
  // Grade order as the sheet has it (PK3 is the youngest there).
  const GRADES = ["PK3","PK2","PK1","K","P1","P2","P3","P4","P5","P6","P7","P8","P9","P10","P11","P12"];
  const gradeIdx = g => GRADES.indexOf(g) + 1;      // PK3 = 1 … P1 = 5 … P5 = 9
  const DEFAULTS = { Math: { rate: 3, ppd: 10 }, Reading: { rate: 2, ppd: 10 } };
  const MS_DAY = 86400e3;

  function normGrade(g){
    const t = String(g || "").trim().toUpperCase().replace(/\s+/g, " ");
    if(!t) return "";
    let m = t.match(/^(?:GRADE ?|GR\.? ?|G ?)?(\d{1,2})(?:ST|ND|RD|TH)?(?: GRADE)?$/); if(m) return "P" + Number(m[1]);
    m = t.match(/^P ?(\d{1,2})$/); if(m) return "P" + Number(m[1]);
    m = t.match(/^PK ?(\d)$/); if(m) return "PK" + m[1];
    if(/^(K|KG|KINDER|KINDERGARTEN|KINDER ?\d?)$/.test(t)) return "K";
    return t;
  }
  function normLevel(subject, lv){
    let t = String(lv || "").trim().toUpperCase().replace(/\s+/g, "");
    if(!t) return "";
    const al = LEVEL_ALIAS[subject] || {};
    if(al[t]) t = al[t];
    return t;
  }
  function levelIndex(subject, lv){ return (LADDER[subject] || []).indexOf(normLevel(subject, lv)); }
  function yOf(subject, lv, page){
    const i = levelIndex(subject, lv); if(i < 0) return null;
    const p = Math.max(0, Math.min(200, parseInt(page, 10) || 0));
    return i * 20 + p / 10;
  }
  // LWC is free text ("3A 80", "3A80", "BII-200") → { level, page } or null.
  function parseLwc(subject, txt){
    const m = String(txt || "").replace(/[\s,;]*\bZ\s*I{1,2}(?![A-Za-z]).*$/i, "").split(/[,;]/)[0].trim().match(/^(.*?[A-Za-z])\s*[-–]?\s*(\d{1,3})$/);   // "AI 70, ZII 100": the Zunzun part after the comma is not the Reading level
    if(!m || levelIndex(subject, m[1]) < 0) return null;
    return { level: normLevel(subject, m[1]), page: m[2] };
  }
  // Where a row says the child is: the roster's Current level/page or the report's LWC — whichever is further along.
  function bestPos(subject, row){
    const a = yOf(subject, row.current_level, row.current_page);
    const l = parseLwc(subject, row.lwc), b = l ? yOf(subject, l.level, l.page) : null;
    if(b != null && (a == null || b > a)) return { y: b, txt: `${l.level} ${l.page}`, src: "lwc" };
    if(a != null) return { y: a, txt: `${row.current_level} ${row.current_page || ""}`.trim(), src: "level" };
    return null;
  }
  function bandName(subject, y){
    const L = LADDER[subject] || [];
    const i = Math.max(0, Math.min(L.length - 1, Math.floor((y + 1e-9) / 20)));
    return L[i] || "";
  }
  function levelAndPage(subject, y){
    const L = LADDER[subject] || [];
    let i = Math.floor((y + 1e-9) / 20), p = Math.round((y - i * 20) * 10);
    if(p === 0 && i > 0){ i -= 1; p = 200; }
    if(i >= L.length) return (L[L.length-1] || "") + " 200";
    return (L[Math.max(0,i)] || "") + " " + Math.max(1, p);
  }

  /* dates (ISO yyyy-mm-dd, worked out in UTC so nothing shifts by a day) */
  const T = iso => Date.parse(iso + "T00:00:00Z");
  const iso = t => new Date(t).toISOString().slice(0,10);
  const addDays = (s, n) => iso(T(s) + Math.round(n) * MS_DAY);
  // Same as the database: Jan 31 + 1 month = Feb 28/29 (the last day of a shorter month), never Mar 3.
  function addMonths(s, n){
    const d = new Date(T(s)), day = d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
    return iso(d.getTime());
  }
  function realToday(){ return new Date(Date.now() + 8*3600e3).toISOString().slice(0,10); }
  function todayISO(){ return AS_OF || realToday(); }   // "today" = the day they stopped, while working out their history   // Philippine date
  function fmtDate(s, o){ if(!s) return "—"; return new Date(T(s)).toLocaleDateString("en-US", Object.assign({ timeZone:"UTC", month:"short", day:"numeric", year:"numeric" }, o||{})); }
  function fmtMonth(s){ return new Date(T(s)).toLocaleDateString("en-US", { timeZone:"UTC", month:"short", year:"numeric" }); }
  // A tuition payment's month, named the way Payments names it: the report month before the month it covers
  // (covers_month 2026-12-01 = December tuition, due Nov 25 → "Nov 2026").
  function fmtBillMonth(s){ const d = new Date(T(String(s).slice(0,7) + "-01")); d.setUTCMonth(d.getUTCMonth() - 1); return d.toLocaleDateString("en-US", { timeZone:"UTC", month:"short", year:"numeric" }); }
  const monthsBetween = (a, b) => (T(b) - T(a)) / (30.4375 * MS_DAY);
  function syStartFor(date){ const y = Number(date.slice(0,4)); return (date.slice(5) >= "06-01" ? y : y - 1) + "-06-01"; }
  function standardLines(subject, grade, sy){
    const gi = gradeIdx(grade);
    if(!gi) return null;
    if(subject === "Math"){
      const base = 20 * gi;
      const kis = d => base + monthsBetween(sy, d) * 5 / 3;
      return { kis, bronze: d => kis(d) + 10, silver: d => kis(d) + 40, gold: d => kis(d) + 60 };
    }
    const curve = (key) => {
      let arr = READING_CURVES[key][grade], shift = 0;
      if(!arr){ arr = READING_CURVES[key]["P9"]; shift = 20 * (gi - gradeIdx("P9")); }   // the sheet stops at P9
      return d => {
        const m = monthsBetween(sy, d), n = arr.length - 1;
        if(m <= 0) return arr[0] + (arr[1] - arr[0]) * m + shift;
        if(m >= n) return arr[n] + (arr[n] - arr[n-1]) * (m - n) + shift;
        const k = Math.floor(m); return arr[k] + (arr[k+1] - arr[k]) * (m - k) + shift;
      };
    };
    return { kis: curve("kis"), bronze: curve("bronze"), silver: curve("silver"), gold: curve("gold") };
  }

  /* the whole projection, worked out */
  function compute(p, enr){
    const subject = p.subject, L = LADDER[subject] || [];
    const si = levelIndex(subject, p.start_level);
    const out = { ok: si >= 0, rows: [], proj: [], actual: [], lines: null, subject };
    if(!out.ok) return out;
    const startPage = Math.max(1, Math.min(200, parseInt(p.start_page, 10) || 1));
    const over = new Map((p.levels || []).map(r => [r.level, r]));
    let t = p.start_date;
    out.proj.push({ d: p.start_date, y: si * 20 + Math.floor((startPage - 1) / 10) });
    for(let k = 0; k < (p.level_count || 8) && si + k < L.length; k++){
      const lv = L[si + k], o = over.get(lv) || {};
      const rate = Number(o.rate) || Number(p.default_rate) || 1, ppd = Number(o.ppd) || Number(p.default_ppd) || 10;
      const total = (k === 0 ? (200 - (startPage - 1)) : 200) * rate;
      const months = Math.ceil(total / ppd / 30 * 10 - 1e-9) / 10;
      t = addDays(t, months * 30);
      out.rows.push({ level: lv, topic: (TOPICS[subject] || {})[lv] || "", rate, ppd, total, months, target: t, endY: (si + k + 1) * 20,
                      rateSet: o.rate != null, ppdSet: o.ppd != null });
      out.proj.push({ d: t, y: (si + k + 1) * 20 });
    }
    // Actual: starts at the starting point (on its date), then every closed-out month (Monthly History) and
    // today's level on the roster.
    out.actual.push({ d: p.start_date, y: out.proj[0].y, label: p._view ? `Plan start (${fmtDate(p.start_date)})` : "Starting point", start: true, txt: `${normLevel(subject, p.start_level)} ${startPage}` });
    if(enr){
      const hist = histRows.filter(h => h.subject_enrollment_id === enr.id && h.cycle_key).sort((a,b) => a.cycle_key < b.cycle_key ? -1 : 1);
      for(const h of hist){
        const b = bestPos(subject, h); if(!b) continue;
        const d = h.cycle_key + "-20";
        if(d <= p.start_date) continue;
        out.actual.push({ d, y: b.y, label: (h.cycle_label || fmtMonth(d)) + " close-out", txt: b.txt });
      }
      const b = bestPos(subject, enr);
      const td = todayISO();
      if(b && td > p.start_date && (!out.actual.length || out.actual[out.actual.length-1].d < td)) out.actual.push({ d: td, y: b.y, label: "LWC today", txt: b.txt });
    }
    // Dec 21: copied from the Projection page, so levels finished by hand count here too.
    out.rows.forEach(r => {
      const i = out.actual.findIndex(x => !x.start && x.y >= r.endY - 1e-9);
      const a = i >= 0 ? out.actual[i] : null, prev = i > 0 ? out.actual[i - 1] : null;
      r.actual = a ? a.d : null; r.actualLabel = a ? a.label : "";
      r.actualKnown = !!(a && prev && prev.y >= r.endY - 20 - 1e-9 && (T(a.d) - T(prev.d)) / MS_DAY <= 40);
      r.autoActual = r.actual; r.autoKnown = r.actualKnown;
      // Typed in by hand (saved with the plan as levels[].done) — always wins over the automatic date.
      const o = over.get(r.level) || {};
      if(o.done && /^\d{4}-\d{2}-\d{2}$/.test(o.done)){ r.actual = o.done; r.actualKnown = true; r.actualLabel = "Entered by hand"; r.doneSet = true; }
    });
    // A completion date typed in by hand is a real point on the Actual line (Nov 19): finished that level on that date.
    // Later points never sit below it, so today's dot catches up even if the LWC hasn't been updated yet.
    const hand = out.rows.filter(r => r.doneSet && r.actual > p.start_date).map(r => ({ d: r.actual, y: r.endY, label: `Finished ${r.level}, entered by hand`, txt: `Started ${(LADDER[p.subject] || [])[(LADDER[p.subject] || []).indexOf(r.level) + 1] || r.level + " done"}`, hand: true }));
    if(hand.length){
      out.actual = out.actual.concat(hand).sort((a, b) => a.start ? -1 : b.start ? 1 : (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.hand ? -1 : 1)));
      let top = -Infinity;
      for(const q of out.actual){
        if(q.y < top){ q.y = top; if(!q.hand && !q.start) q.label = (q.label || "") + " · at least as far as the completion entered by hand"; }
        top = Math.max(top, q.y);
      }
    }
    out.lines = standardLines(subject, p.grade, p.sy_start);
    return out;
  }
  function projAt(c, d){
    const P = c.proj; if(!P.length) return null;
    if(d <= P[0].d) return P[0].y;
    for(let i = 1; i < P.length; i++) if(d <= P[i].d){ const a = P[i-1], b = P[i]; return a.y + (b.y - a.y) * (T(d) - T(a.d)) / Math.max(1, T(b.d) - T(a.d)); }
    return P[P.length-1].y;
  }
  function projDateFor(c, y){
    const P = c.proj; if(P.length < 2) return null;
    if(y <= P[0].y) return P[0].d;
    for(let i = 1; i < P.length; i++) if(y <= P[i].y){ const a = P[i-1], b = P[i]; return iso(T(a.d) + (T(b.d) - T(a.d)) * (y - a.y) / Math.max(1e-9, b.y - a.y)); }
    const a = P[P.length-2], b = P[P.length-1];
    return iso(T(b.d) + (T(b.d) - T(a.d)) * (y - b.y) / Math.max(1e-9, b.y - a.y));
  }
  /* ---- Study projection card (Nov 30): 6 months from this month — the level the plan expects + one skill per month ---- */
  function viewStartInfo(p, enr){
    if(!p || !enr) return null;
    if(p.mf_date && levelIndex(p.subject, p.mf_level) >= 0){
      if(p.mf_date <= p.start_date) return null;
      return { level: normLevel(p.subject, p.mf_level), page: Math.max(1, Math.min(200, Number(p.mf_page) || 1)), date: p.mf_date, src: "saved" };
    }
    const today = todayISO();
    let d = p.created_at ? String(p.created_at).slice(0, 10) : today;
    if(d > today) d = today;
    if(d <= p.start_date) return null;   // on or before their first day: that's the Historical view
    const sp = levelIndex(p.subject, p.start_level);
    const pts = [];
    if(sp >= 0) pts.push({ d: p.start_date, y: sp * 20 + (Math.max(1, Number(p.start_page) || 1) - 1) / 10, src: "start" });
    for(const h of histRows){
      if(h.subject_enrollment_id !== enr.id || !h.cycle_key) continue;
      const b = bestPos(p.subject, h); if(!b) continue;
      const [yy, mm] = h.cycle_key.split("-").map(Number);
      pts.push({ d: iso(Date.UTC(yy, mm - 1, 21)), y: b.y, src: "closeout", key: h.cycle_key });   // a close-out (report month ends the 20th) = where they start the next report cycle, the 21st
    }
    const now = bestPos(p.subject, enr); if(now) pts.push({ d: today, y: now.y, src: "lwc" });
    pts.sort((x, z) => x.d < z.d ? -1 : x.d > z.d ? 1 : 0);
    for(let i = 1; i < pts.length; i++) if(pts[i].y < pts[i-1].y) pts[i].y = pts[i-1].y;   // positions only go forward
    if(!pts.length) return null;
    let before = null, after = null;
    for(const q of pts){ if(q.d <= d) before = q; else { after = q; break; } }
    let y, src;
    if(before && before.d === d){ y = before.y; src = before.src; }
    else if(before && after){ y = before.y + (after.y - before.y) * (T(d) - T(before.d)) / Math.max(1, T(after.d) - T(before.d)); src = "estimate"; }
    else if(before){ y = before.y; src = before.src; }
    else { y = after.y; src = after.src; }
    const L = LADDER[p.subject] || [];
    let i = Math.floor((y + 1e-9) / 20), page = Math.round((y - i * 20) * 10) + (src === "start" ? 1 : 1);   // last page done → they start on the next
    if(page > 200){ i++; page = 1; }
    if(i >= L.length){ i = L.length - 1; page = 200; }
    return { level: L[i], page: Math.max(1, Math.min(200, page)), date: d, src };
  }
  function forwardStatus(p, e){
    if(!p) return null;
    const v = viewStartInfo(p, e);
    const fp = v ? Object.assign({}, p, { start_level: v.level, start_page: v.page, start_date: v.date, _view: v }) : p;
    return statusOf(compute(fp, e));
  }
  // Ahead / on track / behind: when the projection expected them to reach the level they're at now, vs when they got there.
  function statusOf(c){
    if(!c.ok) return { key:"bad", label:"Unknown starting point" };
    const last = c.actual[c.actual.length - 1];
    if(c.actual.length < 2) return { key:"new", label:"No progress recorded yet" };
    const exp = projDateFor(c, last.y);
    const diff = (T(last.d) - T(exp)) / MS_DAY;
    const mo = Math.abs(diff) / 30.4375;
    const txt = mo >= 1 ? `${mo.toFixed(1).replace(/\.0$/,"")} month${mo >= 1.05 ? "s" : ""}` : `${Math.round(Math.abs(diff))} days`;
    if(diff <= -15) return { key:"ahead", label:`Ahead by ${txt}`, diff };
    if(diff >= 15) return { key:"behind", label:`Behind by ${txt}`, diff };
    return { key:"ontrack", label:"On track", diff };
  }


  // Chart colours: the page uses the theme's CSS colours; a saved JPEG / PDF uses fixed light colours.
  const TIERS = ["KIS","Bronze","Silver","Gold","ASF"];
  const MATH_LV = ["7A","6A","5A","4A","3A","2A","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O"];
  const READ_LV = ["7A","6A","5A","4A","3A","2A","AI","AII","BI","BII","CI","CII","DI","DII","EI","EII","FI","FII","GI","GII","HI","HII","I-I","I-II","J","K","L","M","N","O"];
  // Qualifying tables, from the flyers (same as the original hub's lib/ashr.js). null = not given at that grade.
  const MATH_Q = {
    August: {
      PK3:["5A1","5A150","3A50","2A50","B50"], PK2:["4A1","4A150","2A50","A50","C50"], PK1:["3A1","3A150","A50","B50","D50"], K:["2A1","2A150","B50","C50","E50"],
      P1:["A1","A150","C50","D50","F50"], P2:["B1","B150","D50","E50","G50"], P3:["C1","C150","E50","F50","H50"], P4:["D1","D150","F50","G50","I50"],
      P5:["E1","E150","G50","H50","J50"], P6:["F1","F150","H50","I50","K50"], P7:["G1","G150","I50","J50","L50"], P8:["H1","H150","J50","K50","M50"],
      P9:["I1","I150","K50","L50","N50"], P10:["J1","K100",null,null,"O50"], P11:["K1","M100",null,null,null] },
    February: {
      PK2:["4A1","3A50","2A150","A150","C150"], PK1:["3A1","2A50","A150","B150","D150"], K:["2A1","A50","B150","C150","E150"],
      P1:["A1","B50","C150","D150","F150"], P2:["B1","C50","D150","E150","G150"], P3:["C1","D50","E150","F150","H150"], P4:["D1","E50","F150","G150","I150"],
      P5:["E1","F50","G150","H150","J150"], P6:["F1","G50","H150","I150","K150"], P7:["G1","H50","I150","J150","L150"], P8:["H1","I50","J150","K150","M150"],
      P9:["I1","J50","K150","L150","N150"], P10:["J1","L100",null,null,null], P11:["K1","N100",null,null,null] }
  };
  const READ_Q = {
    August: {
      PK2:["4A1","4A150","2A50","AI100","CI100"], PK1:["3A1","3A150","AI100","BI100","DI100"], K:["2A1","2A150","BI100","CI100","EI100"],
      P1:["AI1","AII100","CI100","DI100","FI100"], P2:["BI1","BII100","DI100","EI100","GI100"], P3:["CI1","CII100","EI100","FI100","HI100"],
      P4:["DI1","DII100","FI100","GI100","I-I100"], P5:["EI1","EII100","GI100","HI100","J100"], P6:["FI1","FII100","HI100","I-I100","K100"],
      P7:["GI1","GII100","I-I100","J100","L100"], P8:["HI1","HII100","J100","K50","M100"], P9:["I-I1","I-II100","K100","L50","N100"] },
    February: {
      PK2:["4A1","3A50","2A150","AII100","CII100"], PK1:["3A1","2A50","AII150","BII100","DII100"], K:["2A1","AI100","BII100","CII100","EII100"],
      P1:["AI1","BI100","CII100","DII100","FII100"], P2:["BI1","CI100","DII100","EII100","GII100"], P3:["CI1","DI100","EII100","FII100","HII100"],
      P4:["DI1","EI100","FII100","GII100","I-II100"], P5:["EI1","FI100","GII100","HII100","J100"], P6:["FI1","GI100","HII100","I-II100","K100"],
      P7:["GI1","HI100","I-II100","J150","L100"], P8:["HI1","I-I100","J150","K150",null], P9:["I-I1","J50","K150","L150",null] }
  };
  function normGradeA(raw){
    const g = String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
    if(!g) return null;
    if(g === "1ST") return "P1";
    if(g === "PK") return "K";
    if(/^(PK[123]|K)$/.test(g)) return g;
    const m = g.match(/^(?:P|G|GRADE)?(\d{1,2})$/); if(m) return "P" + parseInt(m[1], 10);
    return g;
  }
  // "D 72", "2A90", "AI 80", "A1 80" (=AI), "I-II 100", "CII 200, ZII 100" (Zunzun ignored) → { idx, page, label }
  function parseLevel(subject, raw){
    let s = String(raw || "").toUpperCase().split(/[,;&\/]/)[0].trim();
    if(!s) return null;
    s = s.replace(/\s+/g, " ");
    if(subject === "Math"){
      const m = s.replace(/\s/g, "").match(/^(\d?A|[A-O])(\d*)$/); if(!m) return null;
      const i = MATH_LV.indexOf(m[1]); if(i < 0) return null;
      return { idx:i, page: m[2] ? +m[2] : 1, token:m[1] };
    }
    const t = s.replace(/\s/g, "");
    let m = t.match(/^([2-7]A)(\d*)$/); if(m) return { idx: READ_LV.indexOf(m[1]), page: m[2] ? +m[2] : 1, token:m[1] };
    m = t.match(/^([J-O])(\d*)$/); if(m) return { idx: READ_LV.indexOf(m[1]), page: m[2] ? +m[2] : 1, token:m[1] };
    m = s.match(/^([A-I])\s*-?\s*(II|I)\s*(\d*)$/) || s.match(/^([A-I])([12])\s+(\d+)$/);   // "DI 190" or the "D1 190" shorthand
    if(m){ const sub = (m[2] === "II" || m[2] === "2") ? "II" : "I"; const tok = m[1] === "I" ? "I-" + sub : m[1] + sub; const i = READ_LV.indexOf(tok); if(i < 0) return null; return { idx:i, page: m[3] ? +m[3] : 1, token:tok }; }
    return null;
  }
  const cmpPos = (a, b) => a.idx - b.idx || a.page - b.page;
  const fmtLevel = (subject, code) => { const p = parseLevel(subject, code); return p ? `${p.token} ${p.page}` : code; };
  // The cutoff day: the last day of February / August.
  function cutoffDate(cycle){ const y = +cycle.slice(0,4), m = +cycle.slice(5); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0,10); }
  function cutoffOf(cycle){ return cycle.slice(5) === "02" ? "February" : "August"; }
  function cycleLabel(cycle){ return `${cutoffOf(cycle)} ${cycle.slice(0,4)}`; }
  function prevCycle(c){ const y = +c.slice(0,4); return c.slice(5) === "02" ? `${y-1}-08` : `${y}-02`; }
  function nextCycle(c){ const y = +c.slice(0,4); return c.slice(5) === "02" ? `${y}-08` : `${y+1}-02`; }
  function defaultCycle(){ const d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1; return m <= 2 ? `${y}-02` : m <= 8 ? `${y}-08` : `${y+1}-02`; }
  // Highest tier reached, the next tier and its level, for one subject.
  function tierFor(subject, cycle, grade, lwc){
    const g = normGradeA(grade);
    const table = (subject === "Math" ? MATH_Q : READ_Q)[cutoffOf(cycle)];
    if(!g) return { tier:null, why:"No grade" };
    const row = table && table[g];
    if(!row) return { tier:null, why:"Grade not on the table" };
    const pos = parseLevel(subject, lwc);
    if(!pos) return { tier:null, why: lwc ? "LWC not readable" : "No LWC yet" };
    let tier = "N/A", next = null;
    TIERS.forEach((name, i) => {
      if(!row[i]) return;
      const th = parseLevel(subject, row[i]);
      if(cmpPos(pos, th) >= 0) tier = name;
      else if(!next) next = { name, code: row[i], th };
    });
    let away = "";
    if(next){
      const lv = next.th.idx - pos.idx;
      away = lv <= 0 ? `${Math.max(1, next.th.page - pos.page)} pages away` : `${lv} level${lv === 1 ? "" : "s"} away`;
    }
    return { tier, next, away, pos };
  }
  const TIER_TITLE = { NONE:"None", KIS:"KIS", BRONZE:"Bronze", SILVER:"Silver", GOLD:"Gold", ASF:"ASF", COMPLETER:"Completer", "DOUBLE AWARD":"Double award", "N/A":"N/A" };
  const normTier = t => t ? (TIER_TITLE[String(t).trim().toUpperCase()] || String(t).trim()) : "";

  /* ---------------- the Retention view ---------------- */
  const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const short = d => new Date(T(d)).toLocaleDateString("en-US", { timeZone:"UTC", month:"short", day:"numeric" });
  const shortDay = d => new Date(T(d)).toLocaleDateString("en-US", { timeZone:"UTC", weekday:"short", month:"short", day:"numeric" });
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const lv = n => { const r = Math.round(n * 10) / 10; return `${r} level${r === 1 ? "" : "s"}`; };
  const pagesTxt = y => { const p = Math.round(y * 10); return plural(p, "page"); };
  // a week's Monday (weeks are saved by the Sunday or the Monday they start on)
  const monday = wk => new Date(T(wk)).getUTCDay() === 0 ? addDays(wk, 1) : wk;
  const mondayOf = d => { const w = new Date(T(d)).getUTCDay(); return addDays(d, w === 0 ? -6 : 1 - w); };

  // Where a subject was the day they stopped: the LWC (or the level marked finished on the projection, if further).
  function stopPos(e, p){
    let b = bestPos(e.subject, e);
    if(p && Array.isArray(p.levels)){
      let best = -1; for(const r of p.levels) if(r && r.done && /^\d{4}-\d{2}-\d{2}$/.test(r.done)) best = Math.max(best, levelIndex(e.subject, r.level));
      if(best >= 0 && (!b || (best + 1) * 20 > b.y)){ const Lx = LADDER[e.subject] || []; if(Lx[best + 1]) b = { y: (best + 1) * 20, txt: `${Lx[best + 1]} 1` }; }
    }
    return b;
  }
  function codeY(subject, code){ const q = parseLevel(subject, code); if(!q) return null; const i = levelIndex(subject, q.token); return i < 0 ? null : i * 20 + q.page / 10; }

  /* Attendance: the 10 weeks up to the week they stopped. A week nobody at the center ticked anything is "not tracked". */
  function attendance(ctx){
    const ids = new Set(ctx.enrollments.map(e => e.id));
    const scheds = (ctx.schedules || []).filter(sc => ids.has(sc.subject_enrollment_id) || !sc.subject_enrollment_id);
    const slotDays = new Set(); scheds.forEach(sc => (sc.slots || []).forEach(s => { if(s && DAYS.includes(s.day)) slotDays.add(s.day); }));
    const perWeek = slotDays.size;
    const sid = new Set(scheds.map(s => s.id));
    const att = (ctx.attendance || []).filter(r => sid.has(r.schedule_id));
    const contacts = new Map();   // date -> { came, picked }
    for(const r of att){
      const di = DAYS.indexOf(r.day); if(di < 0 || !r.week_start) continue;
      const d = addDays(monday(r.week_start), di), c = contacts.get(d) || { came:false, picked:false };
      if(r.arrived) c.came = true; if(r.picked_up) c.picked = true; contacts.set(d, c);
    }
    const dates = [...contacts.keys()].sort();
    const lastCame = [...dates].reverse().find(d => contacts.get(d).came) || null;
    const lastContact = dates.length ? dates[dates.length - 1] : null;
    const end = mondayOf(ctx.stopDate), tracked = new Set((ctx.trackedWeeks || []).map(monday)), closed = new Set(ctx.closedDays || []);
    const weeks = [];
    for(let w = 9; w >= 0; w--){
      const mon = addDays(end, -7 * w);
      let n = 0, exp = 0;
      for(const day of slotDays){ const d = addDays(mon, DAYS.indexOf(day)); if(closed.has(d)) continue; exp++; const c = contacts.get(d); if(c && c.came) n++; }
      // a make-up on another day still counts as coming
      for(const [d, c] of contacts) if(c.came && d >= mon && d < addDays(mon, 7) && !slotDays.has(DAYS[(new Date(T(d)).getUTCDay() + 6) % 7])) n++;
      weeks.push({ mon, n: Math.min(n, Math.max(exp, n)), exp, tracked: tracked.has(mon) });
    }
    // longest stretch without coming or picking up worksheets, inside the tracked weeks
    let gap = null;
    const tw = weeks.filter(w => w.tracked);
    if(tw.length){
      const from = tw[0].mon, to = [ctx.stopDate, addDays(tw[tw.length - 1].mon, 6)].sort()[0];
      const pts = [from, ...dates.filter(d => d >= from && d <= to), to];
      for(let i = 1; i < pts.length; i++){ const days = Math.round((T(pts[i]) - T(pts[i-1])) / MS_DAY); if(!gap || days > gap.days) gap = { days, from: pts[i-1], to: pts[i] }; }
    }
    return { weeks, perWeek, lastCame, lastContact, gap };
  }

  function build(ctx){
    histRows = ctx.history || [];
    const out = { subjects: [], signals: [], reasons: [], att: null, timeline: [] };
    const cycle = ctx.ashrCycle || defaultCycle(), grade = ctx.student.age_grade;
    AS_OF = ctx.stopDate;
    try{
      for(const e of ctx.enrollments){
        const p = (ctx.projections || []).find(x => x.subject_enrollment_id === e.id) || null;
        const pos = stopPos(e, p);
        const S = { e, p, pos, status: null, chart: null, tier: null, gradeGap: null, pace: null, monthsOnLevel: null };
        if(p){
          S.status = forwardStatus(p, e);
          const v = viewStartInfo(p, e), fp = v ? Object.assign({}, p, { start_level: v.level, start_page: v.page, start_date: v.date, _view: v }) : p;
          S.chart = compute(fp, e); S.chartFull = compute(p, e);
        }
        if(pos){
          const lwcTxt = (e.lwc && String(e.lwc).trim()) ? e.lwc : pos.txt;
          S.tier = tierFor(e.subject, cycle, grade, lwcTxt);
          const row = ((e.subject === "Math" ? MATH_Q : READ_Q)[cutoffOf(cycle)] || {})[normGradeA(grade)];
          const ky = row && row[0] ? codeY(e.subject, row[0]) : null;
          if(ky != null) S.gradeGap = (pos.y - ky) / 20;
          // pace: from the plan's starting point (or the first closed month) to where they stopped
          let s0 = null;
          if(p && levelIndex(e.subject, p.start_level) >= 0) s0 = { d: p.start_date, y: levelIndex(e.subject, p.start_level) * 20 + (Math.max(1, Number(p.start_page) || 1) - 1) / 10, txt: `${normLevel(e.subject, p.start_level)} ${p.start_page || 1}` };
          const h0 = histRows.filter(h => h.subject_enrollment_id === e.id && h.cycle_key).sort((a, b) => a.cycle_key < b.cycle_key ? -1 : 1)[0];
          if(!s0 && h0){ const b = bestPos(e.subject, h0); if(b) s0 = { d: h0.cycle_key + "-20", y: b.y, txt: b.txt }; }
          if(s0 && s0.d < ctx.stopDate){ const mo = monthsBetween(s0.d, ctx.stopDate); if(mo >= 1) S.pace = { from: s0.txt, months: mo, levels: (pos.y - s0.y) / 20, perMonth: (pos.y - s0.y) * 10 / mo }; }
        }
        const hm = histRows.filter(h => h.subject_enrollment_id === e.id && Number(h.no_of_months_current_level) > 0).sort((a, b) => a.cycle_key < b.cycle_key ? 1 : -1)[0];
        if(hm) S.monthsOnLevel = Number(hm.no_of_months_current_level);
        out.subjects.push(S);
      }
    } finally { AS_OF = null; }

    /* ---- signals: what happened before they stopped ---- */
    const sig = (tone, title, detail) => out.signals.push({ tone, title, detail });
    const A = attendance(ctx); out.att = A;
    const tw = A.weeks.filter(w => w.tracked && w.exp);
    if(tw.length >= 4){
      const half = Math.floor(tw.length / 2), early = tw.slice(0, half), late = tw.slice(half);
      const rate = ws => { const e = ws.reduce((s, w) => s + w.exp, 0), n = ws.reduce((s, w) => s + Math.min(w.n, w.exp), 0); return { e, n, r: e ? n / e : 1 }; };
      const a = rate(early), b = rate(late);
      if(b.r < 0.75 && b.r < a.r - 0.15) sig("bad", "Came less often", `Last ${late.length} weeks: ${b.n} of ${b.e} classes. The ${early.length} weeks before: ${a.n} of ${a.e}.`);
      else if(b.r < 0.6) sig("bad", "Often missed class", `Last ${late.length} weeks: came to ${b.n} of ${b.e} classes.`);
    }
    if(A.gap && A.gap.days >= 10) sig("bad", `Went ${A.gap.days} days without worksheets at home`, `${short(A.gap.from)} – ${short(A.gap.to)}: didn't come or pick up worksheets.`);
    for(const S of out.subjects){
      if(S.status && S.status.key === "behind") sig("warn", `${S.e.subject}: ${S.status.label.toLowerCase()} on the study plan`, `When they stopped, at ${S.pos ? S.pos.txt : "—"}.`);
      if(S.monthsOnLevel >= 3) sig("warn", `${S.e.subject}: ${S.monthsOnLevel} months on ${S.pos ? bandName(S.e.subject, S.pos.y) : "the same level"}`, "Stuck on one level for a long time can make a child lose interest.");
      if(S.gradeGap != null && S.gradeGap <= -0.5) sig("warn", `${S.e.subject}: ${lv(-S.gradeGap)} below grade level`, `Kumon's grade level (KIS) for ${grade || "their grade"} is further along.`);
    }
    const ptc = (ctx.ptc || []).filter(x => x.date && x.date <= addDays(ctx.stopDate, 14)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if(ptc && ["invited","cant","no_show","confirmed","draft"].includes(ptc.status)){
      const why = { invited: "invited, no reply", cant: "the parent couldn't come", no_show: "booked, but they didn't come", confirmed: "booked, not marked done", draft: "not invited" }[ptc.status];
      sig("muted", "PTC not held", `${short(ptc.date)}: ${why}.`);
    }
    if(!out.signals.length) sig("muted", "No warning signs in the Hub", "Attendance, progress and PTCs looked normal before they stopped — the reason may be outside Kumon (cost, schedule, a move). Ask the parent.");

    /* ---- reasons to come back ---- */
    const rsn = (title, detail) => out.reasons.push({ title, detail });
    for(const S of out.subjects){
      const subj = S.e.subject, t = S.tier;
      if(t && t.next && t.away) rsn(`${subj} is ${t.away} from ${t.next.name} in the ${cycleLabel(cycle)} ASHR`, `Cutoff: ${fmtDate(cutoffDate(cycle))}. ${t.tier && t.tier !== "N/A" ? `Already at ${t.tier} level.` : ""}`.trim());
      else if(t && t.tier && t.tier !== "N/A") rsn(`${subj} is at ${t.tier} level for the ${cycleLabel(cycle)} ASHR`, `Coming back before ${fmtDate(cutoffDate(cycle))} keeps it.`);
      if(S.gradeGap != null && S.gradeGap >= 0.5) rsn(`${subj} is ${lv(S.gradeGap)} ahead of grade level`, "A long break is what usually loses that lead.");
      if(S.gradeGap != null && S.gradeGap <= -0.5) rsn(`${subj} is ${lv(-S.gradeGap)} below grade level`, "Kumon is how they close that gap — a break makes it wider.");
      if(S.pace && S.pace.levels >= 0.5) rsn(`${subj}: from ${S.pace.from} to ${S.pos.txt} in ${plural(Math.max(1, Math.round(S.pace.months)), "month")}`, `About ${plural(Math.round(S.pace.perMonth), "page")} a month — the progress the parent paid for.`);
      if(S.status && (S.status.key === "ahead" || S.status.key === "ontrack")) rsn(`${subj} was ${S.status.key === "ahead" ? S.status.label.toLowerCase() : "on track"} with the study plan`, "They were doing well when they stopped.");
    }
    const away = Math.max(0, Math.floor(monthsBetween(ctx.stopDate, realToday())));
    const pace = out.subjects.filter(S => S.pace && S.pace.perMonth > 0);
    if(away >= 1 && pace.length) rsn(`${plural(away, "month")} away so far`, pace.map(S => `${S.e.subject}: about ${plural(Math.round(S.pace.perMonth * away), "page")} they would have done`).join(" · "));

    /* ---- timeline: PTCs, milestones, SOAs ---- */
    for(const x of (ctx.ptc || [])) if(x.date) out.timeline.push({ d: x.date, kind: "PTC" + (x.status ? ` · ${({ done:"done", cant:"couldn't come", no_show:"didn't come", invited:"invited", confirmed:"booked", draft:"not invited" })[x.status] || x.status}` : ""), text: x.note || "" });
    for(const m of (ctx.milestones || [])) if(m.status === "done" && m.done_on && !m.ptc_session_id) out.timeline.push({ d: m.done_on, kind: `PTC · month ${m.month_no}`, text: m.note || "" });
    for(const s of (ctx.soas || [])) if(s.done_at) out.timeline.push({ d: String(s.done_at).slice(0, 10), kind: `SOA ${s.soa} sent`, text: `${fmtBillMonth(s.bill_month + "-01")} SOA${s.done_by ? " · " + String(s.done_by).split("@")[0] : ""}` });
    out.timeline.sort((a, b) => a.d < b.d ? 1 : -1);
    return out;
  }

  /* ---- drawing ---- */
  function chartSvg(S, stopDate){
    const c = S.chart; if(!c || !c.ok || c.actual.length < 1) return "";
    const pts = c.actual.filter(a => a.d <= stopDate);
    const x0d = c.proj[0].d, x1d = addMonths(stopDate, 1);
    const plan = c.proj.filter(q => q.d <= addMonths(x1d, 2));
    const ys = pts.map(q => q.y).concat(plan.filter(q => q.d <= x1d).map(q => q.y), [projAt(c, x1d)]);
    let y0 = Math.floor(Math.min(...ys) / 20) * 20, y1 = Math.ceil(Math.max(...ys) / 20) * 20; if(y1 - y0 < 20) y1 = y0 + 20;
    const W = 480, H = 190, l = 44, r = 10, t = 12, b = 26;
    const X = d => l + (W - l - r) * (T(d) - T(x0d)) / Math.max(1, T(x1d) - T(x0d)), Y = y => t + (H - t - b) * (1 - (y - y0) / (y1 - y0));
    const Lx = LADDER[S.e.subject] || [];
    let g = "";
    for(let y = y0; y <= y1; y += 20){ g += `<line x1="${l}" x2="${W - r}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--border)"/><text x="${l - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="11" fill="var(--ink-muted)">${esc(Lx[y / 20] || "")}</text>`; }
    for(let m = addMonths(x0d.slice(0, 7) + "-01", 1); m <= x1d; m = addMonths(m, 1)) g += `<text x="${X(m)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--ink-muted)">${new Date(T(m)).toLocaleDateString("en-US", { timeZone:"UTC", month:"short" })}</text>`;
    const planPts = []; for(let d = x0d; d <= x1d; d = addDays(d, 10)) planPts.push(`${X(d).toFixed(1)},${Y(Math.min(y1, projAt(c, d))).toFixed(1)}`);
    const act = pts.map(q => `${X(q.d).toFixed(1)},${Y(q.y).toFixed(1)}`).join(" ");
    const last = pts[pts.length - 1];
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(S.e.subject)} level by month against the study plan">${g}
      <polyline points="${planPts.join(" ")}" fill="none" stroke="var(--ink-faint)" stroke-width="2" stroke-dasharray="5 5"/>
      <polyline points="${act}" fill="none" stroke="var(--accent)" stroke-width="3"/>
      ${pts.map(q => `<circle cx="${X(q.d).toFixed(1)}" cy="${Y(q.y).toFixed(1)}" r="3.5" fill="var(--accent)"><title>${esc(q.label || "")} ${esc(q.txt || "")}</title></circle>`).join("")}
      ${last ? `<line x1="${X(last.d)}" x2="${W - r}" y1="${Y(last.y)}" y2="${Y(last.y)}" stroke="var(--bad)" stroke-width="2" stroke-dasharray="2 4"/><text x="${Math.min(X(last.d) + 8, W - 150)}" y="${Y(last.y) - 7}" font-size="11" fill="var(--bad)">stopped at ${esc(S.pos ? S.pos.txt : "")}</text>` : ""}
    </svg><div class="ch-legend"><span><i style="background:var(--accent)"></i>where they got to</span><span><i class="dash"></i>study plan</span></div>`;
  }

  function html(ctx, R){
    const subjTabs = R.subjects.map((S, i) => `<button type="button" class="ch-tab${i === 0 ? " on" : ""}" data-action="ch-tab" data-ch-tab="${i}">${esc(S.e.subject)}</button>`).join("");
    const subjPanels = R.subjects.map((S, i) => {
      const facts = [
        { v: S.pos ? S.pos.txt : "—", l: `${S.e.subject} when they stopped` },
        S.gradeGap != null ? { v: (S.gradeGap >= 0 ? "+" : "−") + lv(Math.abs(S.gradeGap)), l: S.gradeGap >= 0 ? "ahead of grade level" : "below grade level", tone: S.gradeGap >= 0 ? "good" : "bad" } : null,
        S.status ? { v: S.status.key === "ontrack" ? "On track" : S.status.label.replace(/^(Ahead|Behind) by /, ""), l: S.status.key === "ahead" ? "ahead of the study plan" : S.status.key === "behind" ? "behind the study plan" : "with the study plan", tone: S.status.key === "behind" ? "bad" : S.status.key === "ahead" ? "good" : "" } : { v: "—", l: "no study plan yet" }
      ].filter(Boolean);
      const t = S.tier;
      return `<div class="ch-panel" data-ch-panel="${i}"${i === 0 ? "" : " hidden"}>
        ${S.chart ? `<div class="ch-card">${chartSvg(S, ctx.stopDate)}</div>` : `<div class="ch-card ch-muted">No study plan for ${esc(S.e.subject)} — add one on the Projection page to see the chart.</div>`}
        <div class="ch-facts">${facts.map(f => `<div class="ch-fact"><b class="${f.tone || ""}">${esc(f.v)}</b><span>${esc(f.l)}</span></div>`).join("")}</div>
        <div class="ch-fact-line">ASHR ${esc(cycleLabel(ctx.ashrCycle || defaultCycle()))}: <b>${t && t.tier ? (t.tier === "N/A" ? "not yet" : esc(t.tier)) : "—"}</b>${t && t.next ? ` · ${esc(t.next.name)} was ${esc(t.away)}` : ""}${t && !t.tier && t.why ? ` · ${esc(t.why)}` : ""}${S.monthsOnLevel ? ` · ${plural(S.monthsOnLevel, "month")} on this level` : ""}</div>
      </div>`;
    }).join("");
    const A = R.att, weeks = A.weeks.map(w => {
      const cls = !w.tracked || !w.exp ? "none" : w.n >= w.exp ? "good" : w.n === 0 ? "bad" : "warn";
      return `<div class="ch-wk"><div class="ch-wk-n ${cls}" title="${w.tracked ? `Came ${w.n} of ${w.exp}` : "Nobody ticked attendance that week"}">${w.tracked && w.exp ? w.n : "—"}</div><span>${esc(short(w.mon))}</span></div>`;
    }).join("");
    const left = `
      <section><h4>Before they stopped</h4><p class="ch-dek">What the Hub saw in the weeks before ${esc(shortDay(ctx.stopDate))} — the likely reasons.</p>
        <div class="ch-list">${R.signals.map(s => `<div class="ch-sig"><i class="${s.tone}"></i><div><b>${esc(s.title)}</b><span>${esc(s.detail)}</span></div></div>`).join("")}</div></section>
      <section><div class="ch-row"><h4>Progress</h4><div class="ch-tabs">${R.subjects.length > 1 ? subjTabs : ""}</div></div>${subjPanels || `<div class="ch-muted">No subjects found.</div>`}</section>
      <section><h4>Attendance · 10 weeks before they stopped</h4>
        ${A.perWeek ? `<div class="ch-weeks">${weeks}</div><p class="ch-dek">Classes they came to each week, out of ${A.perWeek}. ${A.lastCame ? `Last came: ${esc(shortDay(A.lastCame))}.` : "No arrivals ticked."}</p>` : `<div class="ch-muted">No class days on their schedule.</div>`}</section>`;
    const right = `
      <section class="ch-reasons"><h4>Reasons to come back</h4><p class="ch-dek">Talking points for the call with the parent.</p>
        ${R.reasons.length ? R.reasons.map(r => `<div class="ch-reason"><b>${esc(r.title)}</b>${r.detail ? `<span>${esc(r.detail)}</span>` : ""}</div>`).join("") : `<div class="ch-reason"><span>Not enough in the Hub yet — add a level and a study plan to get talking points.</span></div>`}</section>
      ${R.timeline.length ? `<section><h4>PTCs and SOAs</h4><div class="ch-tl">${R.timeline.slice(0, 8).map(x => `<div><span>${esc(short(x.d))}</span><div><b>${esc(x.kind)}</b>${x.text ? `<p>${esc(x.text)}</p>` : ""}</div></div>`).join("")}</div></section>` : ""}`;
    return { left, right };
  }

  return { build, html, todayISO: realToday };
})();
