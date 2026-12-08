/* BUS2205 复习站 — 练习与试卷页面 */
(function () {
  'use strict';
  const App = window.App;
  const h = App.h;
  const UI = App.ui;

  /* 题目索引（qid → 题目 + 所属主题） */
  function qIndex() {
    if (App._qIndex) return App._qIndex;
    const map = {};
    UI.topics().forEach(t => (t.questions || []).forEach(q => { map[q.id] = Object.assign({ _topic: t.id, _kind: 'topic' }, q); }));
    UI.papers().forEach(p => (p.problems || []).forEach(pr => { map[pr.id] = Object.assign({ _paper: p.id, _kind: 'paper' }, pr); }));
    App._qIndex = map;
    return map;
  }

  /* =========================================================
   * 刷题
   * ======================================================= */
  App.views.practice = function (args, query) {
    const page = h('div', { class: 'page' });
    const arena = h('div', { class: 'mt2' });
    const topicsWithQ = UI.topics().filter(t => (t.questions || []).length);

    let opts = {
      topic: query.topic || '',
      type: query.type || 'mix',
      level: query.level || 'any',
      n: Math.max(1, Math.min(50, Number(query.n) || 10)),
      wrongOnly: query.wrong === '1',
    };

    page.append(h('h1', null, '专项刷题'),
      h('p', { class: 'muted' }, '按 BUS2205 考点整理的 144 道原创自测题：概念判断（T/F）与情境框架单选（MCQ）。每题附答题思路，错题自动收进错题本。'));

    /* ---- 设置面板 ---- */
    const panel = h('div', { class: 'card mt1' });
    function paintPanel() {
      panel.innerHTML = '';
      const chips = h('div', { class: 'chips' },
        h('button', { class: 'chip' + (opts.topic ? '' : ' on'), onclick: () => { opts.topic = ''; paintPanel(); } }, `全部主题（${topicsWithQ.reduce((a, t) => a + t.questions.length, 0)} 题）`),
        topicsWithQ.map(t => h('button', {
          class: 'chip' + (opts.topic === t.id ? ' on' : ''),
          onclick: () => { opts.topic = opts.topic === t.id ? '' : t.id; paintPanel(); },
        }, `${App.topicName(t.id)}（${t.questions.length}）`)));

      const typeSeg = App.seg([
        { value: 'mix', label: '混合' }, { value: 'tf', label: '判断题' }, { value: 'mcq', label: '单选' },
      ], opts.type, v => { opts.type = v; paintPanel(); });
      const levelSeg = App.seg([
        { value: 'any', label: '不限' }, { value: '1', label: '基础' }, { value: '2', label: '中等' }, { value: '3', label: '考试难度' },
      ], opts.level, v => { opts.level = v; paintPanel(); });
      const nInput = h('input', { class: 'input', type: 'number', min: 1, max: 50, value: opts.n, style: { width: '80px' } });
      nInput.addEventListener('change', () => { opts.n = Math.max(1, Math.min(50, Number(nInput.value) || 10)); });

      panel.append(
        h('div', { class: 'field-label' }, '主题'), chips,
        h('div', { class: 'row mt2', style: { gap: '1.2rem', alignItems: 'flex-end', flexWrap: 'wrap' } },
          h('div', null, h('div', { class: 'field-label mb1' }, '题型'), typeSeg),
          h('div', null, h('div', { class: 'field-label mb1' }, '难度'), levelSeg),
          h('label', { class: 'field' }, h('span', { class: 'field-label' }, '题数'), nInput),
          h('button', { class: 'btn primary', onclick: () => start() }, '开始')));
      if (opts.wrongOnly) panel.append(h('div', { class: 'callout warn mt1' }, '当前为「专刷错题」模式，将只从错题本抽题，做对后可在错题本手动移除。'));
    }

    /* ---- 会话 ---- */
    let session = null, idx = 0, results = [];

    function collect() {
      if (opts.wrongOnly) {
        const wrong = App.store.get('wrong', {});
        const map = qIndex();
        return Object.keys(wrong).map(id => map[id]).filter(q => q && q._kind === 'topic');
      }
      let arr = [];
      const ts = opts.topic ? [UI.topic(opts.topic)] : topicsWithQ;
      ts.forEach(t => (t && t.questions ? t.questions : []).forEach(q => arr.push(Object.assign({ _topic: t.id }, q))));
      if (opts.type !== 'mix') arr = arr.filter(q => q.type === opts.type);
      if (opts.level !== 'any') arr = arr.filter(q => String(q.level) === opts.level);
      return arr;
    }
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

    function drawRun() {
      arena.innerHTML = '';
      const q = session[idx];
      if (!q) return drawSummary();
      const head = h('div', { class: 'progress-line' },
        h('span', { class: 'small muted nowrap' }, `${idx + 1} / ${session.length}`),
        UI.meter(idx / session.length, 'thin'),
        h('span', { class: 'small muted nowrap' }, `本组对 ${results.filter(r => r).length}`));
      const meta = h('div', { class: 'q-meta' },
        UI.topicBadge(q._topic), UI.typeBadge(q.type), UI.level(q.level),
        q.lec ? h('span', { class: 'muted small' }, 'Lec ' + q.lec) : null);
      let nextBtn = null;
      const card = h('div', { class: 'q-card' },
        meta,
        h('div', { class: 'q-text', html: App.bmd(q.q) }),
        UI.answerBox(q, {
          onGraded: ok => { results[idx] = ok; if (nextBtn) { nextBtn.disabled = false; nextBtn.focus(); } },
        }),
        h('div', { class: 'btn-row mt1' },
          nextBtn = h('button', {
            class: 'btn primary', disabled: true,
            onclick: () => { idx++; drawRun(); },
          }, idx === session.length - 1 ? '看结果' : '下一题 →'),
          h('button', { class: 'btn ghost', onclick: () => { idx++; drawRun(); } }, '跳过')));
      arena.append(head, card);
    }

    function drawSummary() {
      arena.innerHTML = '';
      const n = session.length, ok = results.filter(Boolean).length;
      const pct = n ? ok / n : 0;
      const wrongOnes = session.filter((q, i) => results[i] === false);
      arena.append(h('div', { class: 'card' },
        h('h2', null, '本组结果'),
        h('div', { class: 'row', style: { gap: '2rem', alignItems: 'baseline' } },
          h('div', null, h('div', { class: 'muted small' }, '正确率'), h('b', { style: { fontSize: '2rem', fontFamily: 'var(--font-serif)' } }, UI.fmtPct(pct))),
          h('div', null, h('div', { class: 'muted small' }, '对 / 总'), h('b', { style: { fontSize: '1.4rem' } }, `${ok} / ${n}`)),
          h('div', { class: 'spacer' }),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn primary', onclick: () => start() }, '再来一组'),
            h('a', { class: 'btn', href: '#/wrong' }, '错题本'))),
        pct >= 0.9 ? h('div', { class: 'callout good mt2' }, '概念和框架判断都很稳。直接切「考试难度」加压，或挑一份历年期末卷限时 2 小时练写完整答题提纲。')
          : pct >= 0.7 ? h('div', { class: 'callout warn mt2' }, '基础已经站稳，但细节还有混淆。点开下面错题，核对相近概念的边界与框架适用条件。')
            : h('div', { class: 'callout bad mt2' }, '这组错得偏多，先别硬刷。回对应主题重读核心框架与案例拆解，或去「题型通关」顺一遍答题套路。'),
        wrongOnes.length ? h('div', { class: 'mt2' },
          h('h3', null, '错题'),
          h('div', { class: 'stack' }, wrongOnes.map(q => h('div', { class: 'card tight' },
            h('div', { class: 'row between' },
              h('div', { class: 'q-meta' }, UI.topicBadge(q._topic), UI.typeBadge(q.type)),
              h('button', {
                class: 'btn small', onclick: () => { session = [q]; idx = 0; results = []; drawRun(); },
              }, '重做')),
            h('div', { class: 'small', style: { marginTop: '.3rem' }, html: App.bmd(q.q) }),
            h('div', { class: 'muted small', html: '答案：' + App.md(UI.answerText(q)) }))))) : null));
    }

    function start() {
      let pool = collect();
      if (!pool.length) { arena.innerHTML = ''; arena.append(UI.empty('这个筛选组合下暂时没有题', '放宽主题、题型或难度筛选再试一次。')); return; }
      if (opts.n >= pool.length) session = shuffle(pool.slice());
      else session = shuffle(pool.slice()).slice(0, opts.n);
      idx = 0; results = [];
      drawRun();
      arena.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    page.append(panel, arena);
    paintPanel();

    if (query.qid) {
      const q = qIndex()[query.qid];
      if (q) { session = [q]; idx = 0; results = []; arena.innerHTML = ''; drawRun(); }
      else arena.append(UI.empty('没有找到这道题', `题号 ${query.qid} 不存在，请从题库重新开始。`));
    }
    return page;
  };

  /* =========================================================
   * 试卷列表
   * ======================================================= */
  App.views.papers = function () {
    const page = h('div', { class: 'page' });
    page.append(h('h1', null, '历年期末试卷'),
      h('p', { class: 'muted' }, '8 份期末真题（2022-23 至 2025-26）逐小题拆解，标有原卷页码与分值。先盖住答案自己列框架与要点，再展开核对高分骨架与常见失分点。'));
    const ps = UI.papers();
    if (!ps.length) { page.append(UI.empty('暂未加载试卷数据', '数据打包完成后会显示在这里。')); return page; }
    page.append(h('div', { class: 'grid wide' }, ps.map(p => {
      const probs = p.problems || [];
      const byType = probs.reduce((m, x) => (m[x.type] = (m[x.type] || 0) + 1, m), {});
      return h('a', { class: 'card card-hover card-link', href: '#/paper/' + p.id },
        h('div', { class: 'row between' }, h('h2', { class: 'mb0' }, p.title), h('span', { class: 'badge accent' }, probs.length + ' 小题')),
        p.coverage ? h('p', { class: 'muted small mt1', html: App.bmd(p.coverage) }) : null,
        h('div', { class: 'chips' },
          (p.format || []).map(f => h('span', { class: 'badge' }, f)),
          Object.keys(byType).map(t => h('span', { class: 'badge' }, `${UI.typeName(t)} ${byType[t]}`))),
        h('div', { class: 'row between mt1' },
          h('span', { class: 'small muted' }, p.official ? '含官方解答' : '逐题精解'),
          h('span', { class: 'small' }, '打开 →')));
    })));
    page.append(h('div', { class: 'callout tip mt2' }, '考前实战建议：挑最近两年的卷子，限时 2 小时模拟 Section A（2 题必答）+ Section B（4 选 2），用英文写出框架维度与案例证据提纲再逐题对照；薄弱题型直接回「题型通关」补漏。'));
    return page;
  };

  /* =========================================================
   * 单份试卷
   * ======================================================= */
  App.views.paper = function (args, query) {
    const p = UI.paper(args[0]);
    if (!p) return h('div', { class: 'page' }, UI.empty('未找到该份试卷', `试卷编号 ${args[0]} 不存在。`, h('a', { class: 'btn', href: '#/papers' }, '返回试卷列表')));
    const page = h('div', { class: 'page' });
    const probs = p.problems || [];
    let filter = query.type || 'all';
    const listBox = h('div', { class: 'stack mt2' });

    page.append(h('div', { class: 'card' },
      h('div', { class: 'row between' },
        h('div', null,
          h('a', { class: 'small muted', href: '#/papers' }, '试卷'),
          h('h1', { style: { margin: '.15rem 0' } }, p.title),
          p.coverage ? h('div', { class: 'muted', html: App.bmd(p.coverage) }) : null),
        h('div', { class: 'btn-row' },
          p.files && p.files.question ? h('a', { class: 'btn small', href: App.fileHref(p.files.question, 1), target: '_blank', rel: 'noopener' }, '原始题面 PDF') : null,
          p.files && p.files.solution && p.files.solution !== p.files.question ? h('a', { class: 'btn small', href: App.fileHref(p.files.solution, 1), target: '_blank', rel: 'noopener' }, '官方解答 PDF') : null)),
      h('div', { class: 'chips mt1' }, (p.format || []).map(f => h('span', { class: 'badge' }, f)))));

    let showAll = false;
    const filterBar = h('div', { class: 'chips' });
    const filters = [['all', `全部 ${probs.length}`]].concat(['tf', 'mcq', 'calc', 'essay'].map(t => {
      const n = probs.filter(x => x.type === t).length;
      return n ? [t, `${UI.typeName(t)} ${n}`] : null;
    }).filter(Boolean));
    function paint() {
      filterBar.innerHTML = '';
      filters.forEach(([v, label]) => filterBar.append(h('button', {
        class: 'chip' + (filter === v ? ' on' : ''),
        onclick: () => { filter = v; paint(); },
      }, label)));
      listBox.innerHTML = '';
      probs.filter(x => filter === 'all' || x.type === filter).forEach(pr => listBox.append(UI.problemCard(pr, { showAnswer: showAll })));
    }
    page.append(h('div', { class: 'row between mt2' }, filterBar,
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn small', onclick: () => { showAll = true; paint(); } }, '全部展开'),
        h('button', { class: 'btn small ghost', onclick: () => { showAll = false; paint(); } }, '全部收起'),
        h('button', { class: 'btn small ghost', onclick: () => window.print() }, '打印'))));
    page.append(listBox);
    paint();
    return page;
  };

  /* =========================================================
   * 错题本
   * ======================================================= */
  App.views.wrong = function () {
    const page = h('div', { class: 'page' });
    const wrong = App.store.get('wrong', {});
    const map = qIndex();
    const ids = Object.keys(wrong).sort((a, b) => (wrong[b].last || 0) - (wrong[a].last || 0));
    const valid = ids.filter(id => map[id]);

    page.append(h('div', { class: 'row between' },
      h('div', null,
        h('h1', null, '错题本'),
        h('p', { class: 'muted' }, `刷题时做错的题会自动归档到这里（当前 ${valid.length} 道）。考前逐道重做，确认不再混淆概念和框架后再点「移除」。`)),
      h('div', { class: 'btn-row' },
        valid.length ? h('a', { class: 'btn primary', href: '#/practice?wrong=1&n=20' }, '专刷错题') : null,
        valid.length ? h('button', {
          class: 'btn ghost', onclick: () => App.confirm(App.trText('确认清空全部错题记录？清空后无法恢复。'), () => { App.store.set('wrong', {}); App.render(); }, App.trText('清空')),
        }, '清空') : null)));

    if (!valid.length) {
      page.append(UI.empty('错题本还是空的', '先去刷一组判断或框架单选题，做错的题目会自动收进来方便考前扫雷。', h('a', { class: 'btn primary mt1', href: '#/practice' }, '去刷第一组题')));
      return page;
    }

    page.append(h('div', { class: 'stack mt2' }, valid.map(id => {
      const w = wrong[id], q = map[id];
      const topicName = q._kind === 'paper' ? (UI.paper(q._paper) || {}).title : App.topicName(q._topic);
      return h('div', { class: 'card' },
        h('div', { class: 'row between' },
          h('div', { class: 'q-meta' },
            h('span', { class: 'badge' }, topicName || ''),
            q._kind === 'paper' ? h('span', { class: 'badge gold' }, '试卷') : UI.typeBadge(q.type),
            h('span', { class: 'badge bad' }, `错 ${w.n} 次`)),
          h('div', { class: 'btn-row' },
            h('button', {
              class: 'btn small', onclick: () => {
                if (q._kind === 'paper') App.go(`#/paper/${q._paper}?at=${q.id}`);
                else App.go(`#/practice?qid=${q.id}`);
              },
            }, '重做'),
            h('button', {
              class: 'btn small ghost', onclick: () => {
                App.store.update('wrong', o => { delete o[id]; });
                App.render();
              },
            }, '移除'))),
        h('div', { class: 'small mt1', html: App.bmd(q.q || q.brief || '') }),
        h('div', { class: 'muted small', html: '答案：' + App.md(UI.answerText(q)) }),
        q.explain ? h('div', { class: 'callout mt1', html: App.bmd(q.explain) }) : null);
    })));
    return page;
  };
})();