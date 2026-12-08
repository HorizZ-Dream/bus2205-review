/* BUS2205 复习站 — 双语层
 * 语言：'both'（英文正文 + 中文小字 + 中文界面，默认）、'en'（全英文）、'zh'（全中文）
 * 内容翻译来自 content/zh/*.zh.json，由 build.cjs 合并进 DATA.zh（英文原句 → 中文）。
 */
(function () {
  'use strict';
  const App = window.App;
  const D = () => window.DATA || {};

  /* ---------------- 语言状态 ---------------- */
  const LANGS = ['both', 'en', 'zh'];
  App.lang = App.store.get('lang', 'both');
  if (!LANGS.includes(App.lang)) App.lang = 'both';
  App.isZh = () => App.lang === 'zh';

  /** 静态壳文案（顶部导航与页脚）随语言切换 */
  function syncShellLang() {
    const isEn = App.lang === 'en';
    const navMap = {
      home: 'Home', types: 'Types', formulas: 'Frameworks', flashcards: 'Cards',
      practice: 'Practice', papers: 'Papers', tools: 'Tools', progress: 'Progress', plan: 'Plan',
    };
    document.querySelectorAll('.nav a[data-view]').forEach(a => {
      if (!a.dataset.zh) a.dataset.zh = a.textContent;
      a.textContent = isEn ? (navMap[a.dataset.view] || a.dataset.zh) : a.dataset.zh;
    });
    const brandB = document.querySelector('.brand-text b');
    if (brandB) {
      if (!brandB.dataset.zh) brandB.dataset.zh = brandB.textContent;
      brandB.textContent = isEn ? 'BUS2205 Exam Sprint' : brandB.dataset.zh;
    }
    const skip = document.querySelector('a.skip');
    if (skip) {
      if (!skip.dataset.zh) skip.dataset.zh = skip.textContent;
      skip.textContent = isEn ? 'Skip to content' : skip.dataset.zh;
    }
    const footIn = document.querySelector('.foot-in');
    if (footIn) {
      if (!footIn.dataset.zhHtml) footIn.dataset.zhHtml = footIn.innerHTML;
      footIn.innerHTML = isEn
        ? '<div><b>BUS2205 Marketing Management</b> · Runs locally in your browser; progress never leaves this device. '
          + '<span class="muted">Past papers and course materials belong to Lingnan University and course instructors; this site is for personal revision only and does not host original PDFs.</span></div>'
          + '<div class="muted small">Shortcuts: <kbd>/</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd> search · <kbd>Esc</kbd> close dialog · <a href="#/about">About &amp; usage</a></div>'
        : footIn.dataset.zhHtml;
    }
  }

  App.applyLang = function () {
    document.documentElement.setAttribute('data-lang', App.lang);
    document.documentElement.lang = App.lang === 'en' ? 'en' : 'zh-CN';
    const b = document.getElementById('btn-lang');
    if (b) {
      b.textContent = App.lang === 'both' ? 'EN+中' : App.lang === 'en' ? 'EN' : '中';
      b.title = App.lang === 'both'
        ? '中英对照：英文正文 + 中文小字（点击切换）'
        : App.lang === 'en'
          ? 'English only (click to switch)'
          : '仅中文（点击切换）';
    }
    syncShellLang();
  };
  App.setLang = function (l) { App.lang = l; App.store.set('lang', l); App.applyLang(); App.render(); };
  App.cycleLang = function () { App.setLang(LANGS[(LANGS.indexOf(App.lang) + 1) % LANGS.length]); };

  /** 二元字符串：中文时返回 zh，否则返回 en */
  App.L = (zh, en) => (App.lang === 'zh' ? zh : en);

  /* ---------------- 内容翻译 ---------------- */
  App.tr = function (s) {
    const dict = D().i18n;
    if (!dict || s == null) return null;
    const k = String(s);
    return Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : null;
  };

  /** 把中文全角标点换成英文标点（公式段 $...$ 内不动） */
  App.enPunct = function (s) {
    const parts = String(s == null ? '' : s).split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g);
    const map = { '，': ', ', '、': ', ', '；': '; ', '：': ': ', '（': ' (', '）': ') ', '。': '. ', '！': '! ', '？': '? ', '“': '"', '”': '"', '‘': "'", '’': "'", '《': '"', '》': '"' };
    return parts.map((p, k) => (k % 2 ? p : p.replace(/[，、；：（）。“”‘’《》！？]/g, ch => map[ch] || ch))).join('');
  };

  /** 中文字典：英文原句 → 中文（本课程内容为英文） */
  App.zhTr = function (s) {
    const dict = (window.DATA && window.DATA.zh) || null;
    if (!dict || s == null) return null;
    const k = String(s);
    return Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : null;
  };

  /** 取当前语言的一句话（不生成双语块，适合卡片摘要/搜索） */
  App.pick = function (s) {
    if (s == null) return '';
    s = String(s);
    if (App.lang === 'zh') return App.zhTr(s) || App.tr(s) || s;
    return App.tr(s) || s;
  };

  /** 正文：英文优先，中文辅助（both 模式下英文在上、中文小字在下；相同文本不重复渲染） */
  App.bmd = function (s) {
    if (s == null) return '';
    s = String(s);
    const en = App.tr(s), zh = App.zhTr(s);
    if (App.lang === 'zh') return App.md(zh || s);
    if (App.lang === 'en') return App.md(en || s);
    const primary = en || s, secondary = en ? s : zh;
    if (!secondary || secondary === primary) return App.md(primary);
    return `<div class="bi"><div class="bi-en">${App.md(primary)}</div><div class="bi-zh">${App.md(secondary)}</div></div>`;
  };

  /** 标题/行内标签：英文 + 小号中文 */
  App.bt = function (s) {
    if (s == null) return '';
    s = String(s);
    const en = App.tr(s), zh = App.zhTr(s);
    if (App.lang === 'zh') return App.md(zh || s);
    if (App.lang === 'en') return App.md(en || s);
    const primary = en || s, secondary = en ? s : zh;
    if (!secondary || secondary === primary) return App.md(primary);
    return `${App.md(primary)} <span class="zh-alt">${App.md(secondary)}</span>`;
  };

  /* ---------------- UI 文案（中文界面 → 英文模式） ---------------- */
  const UI_EN = {
    // 导航 / 外壳
    '首页': 'Home', '题型': 'Types', '知识点': 'Topics', '框架': 'Frameworks', '公式': 'Frameworks', '闪卡': 'Flashcards',
    '刷题': 'Practice', '试卷': 'Papers', '工具': 'Tools', '进度': 'Progress', '计划': 'Plan',
    'BUS2205 考前复习': 'BUS2205 Exam Sprint',
    '跳到正文': 'Skip to content',
    '搜索（Ctrl+K 或 /）': 'Search (Ctrl+K or /)',
    '切换深色/浅色': 'Toggle theme',
    '菜单': 'Menu', '回到首页': 'Home', '主导航': 'Main navigation',
    '关于与使用说明': 'About & usage',
    '快捷键：按 / 或 Ctrl+K 可随时搜框架和真题': 'Tip: press / or Ctrl+K anytime to search frameworks and past questions.',
    // 搜索
    '搜索知识点、框架、术语、题目、试卷…（例如：STP、4Ps、PLC、SWOT）': 'Search topics, frameworks, terms, questions, papers… (e.g. STP, 4Ps, PLC, SWOT)',
    '输入关键词搜索全站（↑↓ 选择，Enter 直达，Esc 关闭）。': 'Type to search across the site (↑↓ pick, Enter open, Esc close).',
    '没有匹配结果，换个英文缩写或更短的关键词试试。': 'No matches — try an abbreviation or a shorter keyword.',
    // 通用按钮与标签
    '全部': 'All', '全部主题': 'All topics', '全部 →': 'All →', '开始': 'Start', '保存': 'Save',
    '关闭': 'Close', '取消': 'Cancel', '确定': 'OK', '请确认': 'Please confirm', '打印': 'Print',
    '复制 TeX': 'Copy TeX', '复制按键': 'Copy keys', '按键流水': 'Keystrokes', '防错：': 'Tip: ', '已复制': 'Copied', '看解析': 'Show solution', '对答案': 'Check',
    '跳过': 'Skip', '下一题 →': 'Next →', '看结果': 'See results', '再来一组': 'Another set',
    '重做': 'Redo', '移除': 'Remove', '清空': 'Clear', '导入进度': 'Import', '导出进度': 'Export',
    '清空记录': 'Reset data', '标记已掌握': 'Mark mastered', '✓ 已掌握': '✓ Mastered',
    '已取消标记': 'Unmarked', '已标记掌握': 'Marked as mastered',
    '展开步骤与答案': 'Show steps & answer', '收起': 'Collapse',
    '显示答案与过程': 'Show outline & steps', '收起答案': 'Hide outline',
    '全部展开': 'Expand all', '全部收起': 'Collapse all',
    '刷本主题题': 'Drill this topic', '做 10 题': 'Take 10-Q check', '测 10 道题': 'Take 10-Q check',
    '刷本主题闪卡': 'Topic flashcards', '速过闪卡': 'Quick flashcards', '去学下一节': 'Next section',
    '开始刷题': 'Start practice', '复习计划': 'Study plan', '框架速查': 'Frameworks',
    '历年真题': 'Past papers', '错题本': 'Mistake log', '随机 10 题': '10 random Qs',
    '5 道单选': '5 MCQs', '调整计划 →': 'Edit plan →',
    '判断': 'T/F', '单选': 'MCQ', '计算': 'Calc', '论述': 'Essay', '难': 'Exam',
    '正确 True': 'True', '错误 False': 'False', '输入数值': 'Enter value',
    '精解': 'Model', '官方': 'Official', '闭卷': 'Closed-book', '2 小时': '2 hours', '100 分': '100 marks',
    // 首页
    'BUS2205 营销管理 · 考前冲刺': 'BUS2205 Marketing Management · Exam Sprint',
    '2 小时闭卷、100 分全论述（Section A 案例必答 + Section B 4 选 2）。从 16 个高频题型切入，用框架与案例证据直接写高分骨架。':
      '2-hour closed-book final, 100 marks, all essays (Section A compulsory cases + Section B 2 of 4). Drill the 16 recurring types to write framework-backed outlines fast.',
    '已到考试时间': 'Exam time passed',
    '（可在「计划」页修改考期）': ' (update your exam date in Plan)',
    '闭卷 120 分钟 · Section A 案例 2 题 + Section B 4 选 2 · 全论述无计算器':
      'Closed-book 120 min · Section A 2 cases + Section B 2 of 4 essays · no calculator',
    '天': 'd', '小时': 'h', '分': 'm',
    '距期末考试': 'Until final', '知识点进度': 'Sections mastered', '节（在主题页勾选）': 'sections (tick inside topics)',
    '可练题量': 'Practice pool', '自测题 + 历年真题': 'drills + past paper items',
    '累计正确率': 'Overall accuracy', '尚未开始作答': 'No attempts yet',
    '考前捷径': 'Fast track', '题型通关': 'Question Types', '立即通关 →': 'Start now →',
    '今天做什么': "Today's focus", '待过小节': 'Up next',
    '全部小节已勾选掌握，现在把时间留给题型通关、8 份历年卷写提纲和错题扫雷。':
      'All sections ticked off — put your remaining time into Question Types, timed outlines on the 8 past papers, and your mistake log.',
    '今日刷题': 'Daily drill',
    '保持判题直觉：每天至少刷 10 道概念判断与框架单选，再抽 1 道真题口头或手写列出答题骨架。':
      'Stay sharp: run at least 10 concept T/F and framework MCQs daily, then sketch an answer outline for one past-paper question.',
    '暂未加载主题内容': 'No topics loaded', '请检查数据文件后刷新页面。': 'Check the data bundle and refresh the page.',
    '历年期末真题': 'Past Final Papers',
    // 知识点与主题页
    '知识点总览': 'Topics',
    '怎么看最省时间：先扫完「要点 + 核心框架」勾选掌握，再用闪卡默背英文术语定义，最后刷 10 道框架选择与判断题，确保看到案例就会套模型。':
      'Fastest workflow: skim key points and core frameworks, tick off mastered sections, drill English definitions with flashcards, then run 10 framework MCQs and T/Fs so you map cases on sight.',
    '未找到该主题': 'Topic not found', '返回知识点': 'Back to topics',
    '本主题目录': 'On this page', '术语表': 'Glossary', '易错点': 'Watch out', '框架选择表': 'Framework picker',
    '主题易错点': 'Topic pitfalls', '核心框架': 'Core frameworks', '案例拆解': 'Worked cases', '解题步骤': 'Steps',
    'English': 'English', '中文': 'Chinese', '说明': 'Definition', '卷次': 'Paper',
    '看到题干出现这些情境或关键词，直接套对应营销框架：': 'Match these case cues or keywords directly to the right marketing framework:',
    '题目情境 / 关键词': 'Cue / scenario', '选用框架': 'Framework to use',
    '这一章过完了？趁热检验一下': 'Done with this topic? Lock it in now',
    '立刻做 10 道本主题自测题，检验概念区分与框架套用，错题会自动收进错题本。':
      'Take a 10-question check on this topic to lock in concept boundaries and framework selection — misses auto-save to your mistake log.',
    // 核心框架速查页
    '核心框架速查': 'Core Frameworks',
    '集中收录 8 大主题全部高频营销框架与分析工具（STP、4Ps、PLC、SWOT、消费者决策五阶段、IMC 等）。考场全论述无参考表，考前务必背熟框架维度与适用场景。':
      'All high-frequency marketing frameworks across the 8 topics (STP, 4Ps, PLC, SWOT, 5-stage consumer decision process, IMC, and more). No reference sheet is provided in the exam — memorize every dimension and when to use it.',
    '搜框架名、术语或用途（如 STP、4Ps、PLC、SWOT）…': 'Filter by framework, term, or use (e.g. STP, 4Ps, PLC, SWOT)…',
    '没有找到相关框架': 'No matching frameworks',
    '换个关键词（如 STP、4Ps、PLC、SWOT 或中文术语），或点「全部」重置筛选。': 'Try another keyword (like STP, 4Ps, PLC, or SWOT), or click "All" to reset.',
    // 闪卡页
    '闪卡速背': 'Flashcards',
    '正面 · 点击或按空格翻面': 'Prompt · click or press Space',
    '背面 · 参考答案': 'Answer',
    '空格 / Y 翻面 · 1 不会 · 2 模糊 · 3 会 · ← → 切卡': 'Space / Y flip · 1 No · 2 Unsure · 3 Yes · ← → navigate',
    '当前筛选下没有闪卡': 'No flashcards in this filter',
    '点「全部主题」或切换别的主题继续刷卡。': 'Select "All topics" or pick another topic to keep going.',
    '✗ 不会': '✗ No', '~ 模糊': '~ Unsure', '✓ 会': '✓ Yes', '跳过 →': 'Skip →',
    // 题型通关
    '继续通关': 'Continue', '从第 1 型开始': 'Start with Type 1',
    'Section A · 案例分析': 'Section A · Case Analysis',
    'Section B · 专题论述': 'Section B · Essay Topics',
    '每型约 5–8 分钟': '~5–8 min per type',
    '题型清单暂未加载': 'No question types loaded',
    '请确认已打包题型数据后刷新页面。': 'Make sure the question-type bundle is built, then refresh.',
    '按考试顺序逐型突破': 'Walkthrough order',
    '✓ 已通关': '✓ Cleared',
    '← 全部题型': '← All types', '← 上一型': '← Prev type', '下一型 →': 'Next type →',
    '一眼识别：': 'How to spot it:',
    '新案例答题骨架': 'New-case answer outline',
    '✓ 答对了，这型稳了': "✓ Spot on — you've got this type.",
    '✗ 选错了，正确答案是 ': '✗ Not quite — correct answer: ',
    '答案': 'Answer', '输入数字（保留 4 位小数）': 'Enter value (4 d.p.)',
    '请先把所有空填完再交卷': 'Fill in every blank before checking.',
    '✓ 算对了（在容差范围内）': '✓ Correct (within tolerance).',
    '✗ 没对上，参考值：': '✗ Off target — expected: ',
    '提交判分': 'Check answer',
    '轮到你做': 'Your turn',
    '新案例演练 · 选分析路径': 'New case · pick the angle',
    '新案例演练': 'New-case drill',
    '直接看骨架': 'Show outline',
    '全部题型都过完了': 'All question types cleared',
    '回列表复查薄弱题型，或挑一份历年卷限时 2 小时练写提纲。': 'Review weaker types from the list, or practise timed 2-hour outlines on a past paper.',
    '重标未过': 'Mark not cleared', '通关并进下一型 →': 'Clear & next →', '返回题型列表': 'Back to list',
    // 刷题 / 试卷 / 错题本
    '专项刷题': 'Practice Drills',
    '按 BUS2205 考点整理的 144 道原创自测题：概念判断（T/F）与情境框架单选（MCQ）。每题附答题思路，错题自动收进错题本。':
      '144 original drills aligned to BUS2205 exam themes: concept True/False and scenario framework MCQs. Every item includes rationale, and misses auto-save to your mistake log.',
    '主题': 'Topic', '题型': 'Type', '难度': 'Level', '题数': 'Count',
    '混合': 'Mixed', '判断题': 'True/False', '不限': 'Any', '基础': 'Basic', '中等': 'Medium', '考试难度': 'Exam level',
    '当前为「专刷错题」模式，将只从错题本抽题，做对后可在错题本手动移除。':
      'Mistakes-only mode: drawing strictly from your mistake log. Remove items there once you solve them cleanly.',
    '本组结果': 'Set results', '正确率': 'Accuracy', '对 / 总': 'Correct / total', '错题': 'Missed questions',
    '概念和框架判断都很稳。直接切「考试难度」加压，或挑一份历年期末卷限时 2 小时练写完整答题提纲。':
      'Strong grasp of concepts and frameworks. Step up to Exam level or sketch full outlines on a past paper under a 2-hour timer.',
    '基础已经站稳，但细节还有混淆。点开下面错题，核对相近概念的边界与框架适用条件。':
      'Solid footing, with a few blurred boundaries. Review the misses below to separate look-alike concepts and framework criteria.',
    '这组错得偏多，先别硬刷。回对应主题重读核心框架与案例拆解，或去「题型通关」顺一遍答题套路。':
      "Too many misses to push blindly. Revisit the topic's core frameworks and worked cases, or walk through Question Types first.",
    '这个筛选组合下暂时没有题': 'No questions match these filters',
    '放宽主题、题型或难度筛选再试一次。': 'Broaden the topic, type, or difficulty filter and try again.',
    '没有找到这道题': 'Question not found',
    '历年期末试卷': 'Past Final Papers',
    '8 份期末真题（2022-23 至 2025-26）逐小题拆解，标有原卷页码与分值。先盖住答案自己列框架与要点，再展开核对高分骨架与常见失分点。':
      '8 past final exams (2022-23 to 2025-26) broken down subquestion by subquestion with original page numbers and marks. Sketch your own framework and points first, then reveal the model outline and common pitfalls.',
    '暂未加载试卷数据': 'No past papers loaded', '数据打包完成后会显示在这里。': 'They will appear here once the data bundle is built.',
    '含官方解答': 'Official solutions', '逐题精解': 'Model outlines', '打开 →': 'Open →',
    '考前实战建议：挑最近两年的卷子，限时 2 小时模拟 Section A（2 题必答）+ Section B（4 选 2），用英文写出框架维度与案例证据提纲再逐题对照；薄弱题型直接回「题型通关」补漏。':
      'Exam drill tip: sit a 2-hour mock on the two most recent papers (Section A compulsory cases + Section B 2 of 4 essays), outline your framework dimensions and case evidence in English, then compare against the model outlines and patch weak spots in Question Types.',
    '未找到该份试卷': 'Paper not found', '返回试卷列表': 'Back to papers',
    '原始题面 PDF': 'Question PDF', '官方解答 PDF': 'Solution PDF',
    '专刷错题': 'Drill all mistakes',
    '确认清空全部错题记录？清空后无法恢复。': 'Clear your entire mistake log? This cannot be undone.',
    '错题本还是空的': 'Your mistake log is empty',
    '先去刷一组判断或框架单选题，做错的题目会自动收进来方便考前扫雷。': 'Run a set of T/F or framework MCQs first — any misses land here automatically for pre-exam cleanup.',
    '去刷第一组题': 'Start your first set',
    // 辅助工具页
    '辅助工具': 'Reference Tools',
    '保留常用统计与调研样本量速算工具，供课下理解市场调研数据参考；BUS2205 期末考试全为案例分析与论述题，不涉及计算器。':
      'Handy statistical and market-research sample-size calculators for coursework reference. The BUS2205 final is 100% case analysis and essays — no calculator required.',
    '提示：BUS2205 期末考试全为案例分析与论述题，考前冲刺请优先使用「题型通关」「核心框架」「历年试卷」与「闪卡」。':
      'Note: the BUS2205 final is all case analysis and essays — focus your sprint on Question Types, Core Frameworks, Past Papers, and Flashcards.',
    '描述统计': 'Descriptive stats', '概率分布': 'Distributions', '计数与排列': 'Counting',
    '区间估计': 'Confidence intervals', '假设检验': 'Hypothesis tests', '线性回归': 'Linear regression', '临界值': 'Critical values',
    '粘贴一列数据 → 均值/中位数/标准差/四分位': 'Paste a list of numbers → mean / median / SD / quartiles',
    '正态 / 二项 / 泊松 / 超几何 / 指数 / 均匀': 'Normal / binomial / Poisson / hypergeometric / exponential / uniform',
    'nCr、nPr、阶乘': 'nCr, nPr, factorials', '均值/比例的置信区间与样本量': 'CIs and sample sizes for means and proportions',
    'z/t 检验、比例检验、p 值': 'z/t tests, proportion tests, p-values', '最小二乘、R²、预测区间': 'Least squares, R², prediction intervals',
    'z、t、χ²、F 查表值': 'z, t, χ², F critical values',
    '数据': 'Data', '分母：': 'Denominator:', '样本（n−1）': 'Sample (n−1)', '总体（n）': 'Population (n)',
    '至少输入 2 个数。': 'Enter at least 2 numbers.', '分布': 'Distribution',
    '均值 μ': 'Mean μ', '标准差 σ': 'SD σ', '区间下限 a（可空）': 'Lower bound a (optional)', '区间上限 b（可空）': 'Upper bound b (optional)',
    '试验次数 n': 'Trials n', '成功概率 p': 'Success prob p', 'λ（均值）': 'λ (mean)',
    '总体 N': 'Population N', '总体中成功数 K': 'Successes K', '抽取 n': 'Draw n', '率 λ（=1/均值）': 'Rate λ (=1/mean)',
    '下限 a': 'Lower a', '上限 b': 'Upper b', '均值 CI': 'Mean CI', '比例 CI': 'Proportion CI',
    '样本量（均值）': 'Sample size (mean)', '样本量（比例）': 'Sample size (prop)',
    '样本均值 x̄': 'Sample mean x̄', '样本标准差 s': 'Sample SD s', '样本量 n': 'Sample size n', '置信水平（0.95）': 'Confidence (0.95)',
    'σ 已知（用 z）': 'σ known (z)', '样本比例 p̂（0.35）': 'Sample prop p̂ (0.35)', '总体标准差 σ': 'Population SD σ',
    '允许误差 E': 'Margin E', '估计比例 p（保守用 0.5）': 'Est. p (0.5 conservative)', '允许误差 E（0.03）': 'Margin E (0.03)',
    '备择假设': 'Alternative', '显著性水平 α': 'Significance α', 'H₀ 的 μ₀': 'Null μ₀', 'σ 已知（z 检验）': 'σ known (z test)',
    '样本比例 p̂（0.42）': 'Sample prop p̂ (0.42)', 'H₀ 的 p₀（0.35）': 'Null p₀ (0.35)',
    '双侧 H₁: ≠': 'Two-sided H₁: ≠', '右尾 H₁: >': 'Right-tailed H₁: >', '左尾 H₁: <': 'Left-tailed H₁: <',
    'x 数据（逗号或空格分隔）': 'x values (comma or space separated)', 'y 数据（数量与 x 相同）': 'y values (same length as x)',
    '预测点 x₀': 'Predict at x₀', 'x 与 y 数量要相同且至少 3 对。': 'x and y need the same length (at least 3 pairs).',
    '上侧概率 p（0.05）': 'Upper-tail p (0.05)', '自由度 df': 'df', '分子 df₁': 'Numerator df₁', '分母 df₂': 'Denominator df₂',
    '尾数 1 或 2': 'Tails (1 or 2)', 'α（0.05）': 'α (0.05)', '临界值 z': 'Critical z', '临界值 t': 'Critical t',
    'χ² 临界值': 'Critical χ²', 'F 临界值': 'Critical F', '标准误': 'Standard error', '标准误 SE': 'SE', '误差限 ME': 'Margin of error',
    '下限': 'Lower', '上限': 'Upper', '自由度': 'df', '临界值': 'Critical value', 'p 值': 'p-value', '结论': 'Conclusion',
    '拒绝 H₀': 'Reject H₀', '不拒绝 H₀': 'Do not reject H₀',
    '总和 Σx': 'Sum Σx', '中位数': 'Median', '众数': 'Mode', '极差': 'Range',
    '样本方差 s²': 'Sample var s²', '总体方差 σ²': 'Pop var σ²', '总体标准差 σ': 'Pop SD σ',
    '变异系数 CV': 'CV', 'IQR = Q3 − Q1': 'IQR = Q3 − Q1', '最小值 / 最大值': 'Min / max',
    // 进度页
    '复习进度': 'Progress',
    '所有勾选、作答与错题记录都只保存在当前浏览器（localStorage）。换设备或清理缓存前，记得在底部导出备份。':
      "All ticked sections, drill scores, and mistakes stay strictly in this browser's localStorage. Export a backup below before switching devices or clearing site data.",
    '知识点掌握': 'Sections mastered', '累计做题': 'Total attempts', '连续学习': 'Study streak',
    '标记「会」/ 已过': 'Known / reviewed', '去看看 →': 'Open →',
    '分主题': 'By topic', '掌握': 'Mastered', '做题': 'Attempts', '练 10 题': 'Drill 10',
    '最近做题': 'Recent activity',
    '已导入进度': 'Progress imported', '导入失败：不是有效的进度文件': 'Import failed: invalid backup JSON', '已清空': 'Data cleared',
    '确认清空全部学习记录（掌握进度、作答、错题、闪卡）？已导出的备份不受影响。':
      'Reset all study data (mastered sections, scores, mistakes, flashcards)? Exported backup files are unaffected.',
    '导出的 JSON 文件可以传到另一台设备，点「导入进度」原样恢复。':
      'Copy the exported JSON to another device and click "Import" to restore your progress.',
    // 计划页
    '考前计划': 'Study Plan',
    '把你还没掌握的小节均摊到考前每一天；在主题页勾选「已掌握」后，清单会自动缩减并重算节奏。':
      'Spreads your remaining sections across the days left until the exam. Tick sections off inside each topic to auto-update the daily pace.',
    '考试时间': 'Exam date & time',
    '默认日期为占位（2 小时闭卷），请改成你本学期的真实考试时间':
      'Placeholder date (2-hour closed-book final) — update this to your actual exam slot.',
    '已更新考试时间': 'Exam date updated',
    '距考试': 'Days left', '剩余知识点': 'Sections left', '建议每天': 'Daily target', '全部节数': 'Total sections',
    '接下来 7 天': 'Next 7 days', '待掌握清单': 'Remaining sections',
    '全部小节已勾选掌握，去刷历年卷和错题吧。': 'All sections are mastered — focus on past-paper outlines and mistakes now.',
    '机动 / 补漏': 'Buffer / catch-up', '（没有剩余节，刷题即可）': '(No sections left — run drills)',
    '今天': 'Today', '明天': 'Tomorrow',
    '考前 3 天冲刺建议：': 'Final 3-day sprint playbook:',
    '先用 1 天走完「题型通关」16 个高频题型，确保 Section A 案例分析和 Section B 各类论述都知道起手定义、框架维度与落地写法。':
      'Spend Day 1 clearing all 16 Question Types so you know the opening definition, framework dimensions, and case-evidence angle for both Section A and Section B.',
    '每天掐表 2 小时模拟 1 份近期期末真题（Section A 必答 + Section B 4 选 2，用英文写清定义、框架与案例证据），当场对照骨架补漏。':
      'Sit one recent past paper per day under a strict 2-hour timer (Section A compulsory cases + Section B 2 of 4 essays), write English outlines with definitions, frameworks, and case evidence, then review immediately.',
    '考前最后一晚不再开新内容：集中清零「错题本」、默背高频框架全称与维度（4Ps、STP、PLC、SWOT、消费者决策五阶段、五大环境力量），睡前速过一遍闪卡。':
      'Skip new topics on the final night: clear your Mistake Log, recite core framework dimensions from memory (4Ps, STP, PLC, SWOT, 5-stage consumer decision process, five environmental forces), and sweep flashcards.',
    // 关于页
    '课程': 'Course', '中文名': 'Chinese title', '开课院系': 'Department', '考试形式': 'Exam format',
    '2 小时 · 100 分 · Section A 案例 2 题 + Section B 4 选 2 · 全论述':
      '2 hours · 100 marks · Section A 2 cases + Section B 2 of 4 essays · all essays',
    '考场全英文作答、无计算器、全部为案例分析与论述题。平时练习务必按「先下定义 → 拆框架维度 → 紧扣案例证据 → 给出建议或结论」的结构拿稳得分点。':
      'Written entirely in English with no calculator, consisting solely of case analysis and essay questions. Practise structuring every answer as: define the concept → unpack framework dimensions → tie to case evidence → close with a clear recommendation.',
    '内容怎么来的': 'How the content is organized',
    '全站考点紧扣 2022-23 至 2025-26 四个学年的 8 份 BUS2205 期末真题整理，按 Section A 案例分析与 Section B 专题论述拆成 16 个高频题型与 8 大核心主题。':
      'Built directly around 8 BUS2205 final papers (2022-23 through 2025-26), distilled into 16 recurring question types and 8 core topics covering Section A case analysis and Section B essay topics.',
    '历年卷题面以精简要点呈现，并保留原卷页码索引（L1–L8 对应 8 份试卷）；因试卷未附官方评分标准及考场独立案例正文，每题均提供可直接套用的答题骨架、得分要点与常见失分提醒。':
      'Past paper items are condensed to their core prompts with original page references (L1–L8). Because official marking keys and separate exam case handouts are not bundled, each item provides a ready-to-adapt answer outline, grading cues, and common pitfalls.',
    '144 道原创自测题与 192 张闪卡围绕真题高频框架与易混概念重新设计情境，帮助快速巩固英文术语与框架选择。':
      'The 144 original drills and 192 flashcards test high-frequency frameworks and look-alike concepts in fresh marketing scenarios to sharpen English terminology and framework selection.',
    '右上角「EN+中 / EN / 中」可随时切换显示：默认英文为主、中文小字对照，方便熟悉英文考题表述的同时快速抓住思路。':
      'Use the top-right "EN+中 / EN / 中" toggle anytime: English with compact Chinese cues is on by default so you stay comfortable with exam phrasing while reading fast.',
    '版权说明：BUS2205 历年期末试卷及课程资料的版权归 Lingnan University 及相关授课教师所有。本站仅保留个人备考用的考点梳理、答题骨架与独立练习，不包含亦不传播原始试卷 PDF。':
      'Copyright notice: past exam papers and course materials belong to Lingnan University and course instructors. This site contains only personal study notes, answer outlines, and original practice items, and does not host or distribute original PDFs.',
    '核心主题': 'Topics', '知识小节': 'Sections', '原创自测题': 'Original drills',
    '速背闪卡': 'Flashcards', '真题小题': 'Past paper items',
    '中文对照词条': 'Chinese support entries', '更新时间': 'Last built',
    '全部内容静态打包，打开网页即可直接使用，无需联网请求后端。':
      'Everything is statically bundled — open the page and study offline with zero backend dependency.',
    '使用说明': 'How to use',
    '零依赖运行：打开网页即可离线使用，刷题、背闪卡与查框架均在浏览器本地执行。':
      'Offline-ready: drills, flashcards, and framework lookup all run locally in your browser.',
    '本地存储：掌握进度、作答记录、错题本与自定义考期保存在浏览器 localStorage（键名 bus2205-review-v1），换设备请前往「进度」页导出或导入。':
      'Local storage: mastery ticks, drill history, mistake log, and your custom exam date live in localStorage (key bus2205-review-v1). Transfer across devices via Progress → Export / Import.',
    '语言与主题：右上角可切换「EN+中 / EN / 中」三种对照模式以及浅色／深色主题，适配不同复习环境。':
      'Display modes: switch between EN+中, EN, and 中 or toggle light/dark mode from the top bar.',
    '常用快捷键：按 / 或 Ctrl+K 随时站内搜索；闪卡页按空格翻面、1/2/3 标记熟练度、左右方向键切卡；Esc 关闭弹窗。':
      'Shortcuts: / or Ctrl+K to search; on flashcards, Space flips, 1/2/3 rate confidence, ←/→ switch cards; Esc closes dialogs.',
  };

  /** 动态文案：数字/变量拼出来的句子 */
  const PATTERNS = [
    [/^按 8 份历年期末卷高频考点拆成 (\d+) 类题型：.*$/, m => `${m[1]} recurring exam types distilled from 8 past papers: study one worked outline, then pick the best angle on a fresh case — no textbook detour.`],
    [/^按 8 份历年期末卷出题规律拆成 (\d+) 个高频题型：.*$/, m => `${m[1]} high-frequency question types ordered like the 8 past papers: review one worked past-paper outline, then choose the right approach on a new case. Start here if short on time.`],
    [/^按营销管理核心模块整理成 (\d+) 个主题、(\d+) 个小节与 (\d+) 道自测题：.*$/, m => `${m[1]} marketing topics, ${m[2]} sections, and ${m[3]} drills — core frameworks, worked exam cases, and common pitfalls only.`],
    [/^合上笔记自己说出英文术语定义和框架维度，.*共 (\d+) 张卡.*$/, m => `Active recall beats passive re-reading. ${m[1]} cards shuffled each run — mark "No" to see a card again right away until definitions and frameworks stick.`],
    [/^刷题时做错的题会自动归档到这里（当前 (\d+) 道）。.*$/, m => `Every missed drill lands here automatically (${m[1]} currently). Re-work them before exam day and remove an item only once the concept and framework are clear.`],
    [/^已通关 (\d+)\/(\d+)$/, m => `Cleared ${m[1]}/${m[2]}`],
    [/^已答 (\d+) 题$/, m => `${m[1]} attempted`],
    [/^今日目标 (\d+) 节$/, m => `Target: ${m[1]} today`],
    [/^其余 (\d+) 节排在「计划」页$/, m => `${m[1]} more scheduled in Plan`],
    [/^已练 (\d+) 题 · 对 (\d+)$/, m => `${m[1]} done · ${m[2]} right`],
    [/^(\d+) 大核心主题$/, m => `${m[1]} Core Topics`],
    [/^真题拆解 · (.+)$/, m => `Worked past question · ${m[1]}`],
    [/^([\d–-]+) 分$/, m => `${m[1]} marks`],
    [/^编号「(.+)」暂无对应内容，.*$/, m => `No content found for topic "${m[1]}". Go back and pick another topic.`],
    [/^题号 (.+) 不存在，.*$/, m => `Question ID ${m[1]} was not found. Start a fresh set from the question bank.`],
    [/^试卷编号 (.+) 不存在。$/, m => `Paper ID ${m[1]} was not found.`],
    [/^部分主题仍在整理中：(.+)。已上线主题均可直接使用。$/, m => `Still being compiled: ${m[1]}. All other topics are ready to use.`],
    [/^掌握 (\d+)\/(\d+) 节 · 正确率 (—|\d+%)$/, m => `${m[1]}/${m[2]} sections · accuracy ${m[3]}`],
    [/^掌握 (\d+)\/(\d+) 节$/, m => `${m[1]}/${m[2]} sections`],
    [/^(\d+) 框架 · (\d+) 题$/, m => `${m[1]} frameworks · ${m[2]} Qs`],
    [/^(\d+) 公式 · (\d+) 题$/, m => `${m[1]} frameworks · ${m[2]} Qs`],
    [/^正确率 (—|\d+%)$/, m => `Accuracy ${m[1]}`],
    [/^最近 (\d+) 天刷题记录，颜色越深题量越多$/, m => `Last ${m[1]} days — darker squares mean more drills completed`],
    [/^(\d+) 天$/, m => `${m[1]} days`],
    [/^(\d+) 节$/, m => `${m[1]} sections`],
    [/^(\d+) 个框架$/, m => `${m[1]} frameworks`],
    [/^(\d+) 个公式$/, m => `${m[1]} frameworks`],
    [/^(\d+) 小题$/, m => `${m[1]} items`],
    [/^已掌握 (\d+) 节，还剩 (\d+) 节；按当前考期每天需过 (\d+) 节。.*$/, m => `${m[1]} mastered, ${m[2]} left — ${m[3]} sections/day needed. Tight schedule: prioritize Question Types and high-frequency Section A/B frameworks.`],
    [/^已掌握 (\d+) 节，还剩 (\d+) 节；每天推进 (\d+) 节即可。.*$/, m => `${m[1]} mastered, ${m[2]} left — ${m[3]} sections/day keeps you on track. Reserve the last 1–2 days for past-paper outlines and mistakes.`],
    [/^未来 7 天按每天 (\d+) 节可安排 (\d+) 节，其余 (\d+) 节顺延在后；.*$/, m => `The next 7 days fit ${m[2]} sections at ${m[1]}/day (${m[3]} follow after). Short on time? Focus on Section A 4Ps/STP cases and high-weight Section B essay types.`],
    [/^今天 · (.+)$/, m => `Today · ${m[1]}`],
    [/^明天 · (.+)$/, m => `Tomorrow · ${m[1]}`],
    [/^周([日一二三四五六]) · (.+)$/, m => `${({ 日: 'Sun', 一: 'Mon', 二: 'Tue', 三: 'Wed', 四: 'Thu', 五: 'Fri', 六: 'Sat' })[m[1]]} · ${m[2]}`],
    [/^本组对 (\d+)$/, m => `${m[1]} right`],
    [/^错 (\d+) 次$/, m => `missed ${m[1]}×`],
    [/^今日 (\d+) 题$/, m => `${m[1]} today`],
    [/^全部主题（(\d+) 题）$/, m => `All topics (${m[1]})`],
    [/^(.+)（(\d+)）$/, m => `${m[1]} (${m[2]})`],
    [/^全部 (\d+)$/, m => `All ${m[1]}`],
    [/^判断 (\d+)$/, m => `T/F ${m[1]}`],
    [/^单选 (\d+)$/, m => `MCQ ${m[1]}`],
    [/^计算 (\d+)$/, m => `Calc ${m[1]}`],
    [/^论述 (\d+)$/, m => `Essay ${m[1]}`],
    [/^答案 (\d+)$/, m => `Answer ${m[1]}`],
    [/^题 p\.(\d+)$/, m => `Q p.${m[1]}`],
    [/^解 p\.(\d+)$/, m => `Sol. p.${m[1]}`],
    [/^ (\d+) 页$/, m => ` ${m[1]} pp.`],
  ];

  /** UI 文本：默认 both / zh 模式保留中文界面；en 模式切换为英文界面 */
  App.trText = function (s) {
    if (s == null || App.lang !== 'en') return s;
    const str = String(s);
    if (Object.prototype.hasOwnProperty.call(UI_EN, str)) return UI_EN[str];
    for (let i = 0; i < PATTERNS.length; i++) {
      const m = str.match(PATTERNS[i][0]);
      if (m) return PATTERNS[i][1](m, str);
    }
    return str;
  };

  /** 由外部补充词条 */
  App.addUI = function (dict) { Object.assign(UI_EN, dict); };

  App.applyLang();
})();
