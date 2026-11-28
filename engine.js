/* Progress, the bounded expression language, and puzzle rules. No player code is evaluated by JavaScript. */
(() => {
  'use strict';
  const VERSION = 2, KEY = 'code-origin-v2', BACKUP = KEY + ':backup';
  const clone = data => JSON.parse(JSON.stringify(data));
  const fresh = () => ({
    version: VERSION, hp: 100, xp: 0, credits: 0, stars: {}, bosses: {},
    errors: {}, streak: 0, best: 0, studied: {}, skin: 'signal', effect: 'spark',
    title: '修复员', owned: ['signal', 'spark', '修复员'], seen: {}, endings: false,
    options: { mute: false, reduced: false }, world: 'c'
  });
  const level = s => 1 + Math.floor(s.xp / 100);
  const total = s => Object.keys(s.stars).length;
  const bosses = s => Object.keys(s.bosses).length;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const number = (n, max = 99999) => Number.isSafeInteger(n) ? clamp(n, 0, max) : 0;
  const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const prize = [
    ['signal','skin','信标绿',0,0], ['ice','skin','冷光蓝',55,5],
    ['ember','skin','灼热琥珀',80,12], ['violet','skin','幽紫终端',105,20],
    ['spark','effect','离子火花',0,0], ['ring','effect','扩散环',45,4],
    ['shard','effect','晶体散射',90,16], ['修复员','title','修复员',0,0],
    ['环路行者','title','环路行者',35,8], ['核心守望者','title','核心守望者',80,30]
  ];
  function validate(input, pack) {
    if (!input || typeof input !== 'object' || ![1, VERSION].includes(input.version)
        || !record(input.stars) || !record(input.bosses))
      throw Error('存档格式或版本不受支持。');
    const s = fresh();
    for (const w of pack) {
      for (const q of w.tasks) {
        const n = input.stars[q.id];
        if (Number.isInteger(n) && n >= 1 && n <= 3) {
          if (q.num > 1 && !s.stars[w.id + '-' + (q.num - 1)]) break;
          s.stars[q.id] = n;
        }
      }
      if (input.bosses[w.id] === true && w.tasks.every(q => s.stars[q.id])) s.bosses[w.id] = true;
      if (input.seen?.[w.id] === true) s.seen[w.id] = true;
      for (const q of [...w.tasks, ...w.boss.phases]) {
        const e = input.errors?.[q.id];
        if (e && number(e.count)) s.errors[q.id] = {count:number(e.count), fixed:e.fixed === true};
        if (input.studied?.[q.id] === true) s.studied[q.id] = true;
      }
    }
    s.hp = Number.isInteger(input.hp) ? number(input.hp, 100) : 100;
    s.xp = number(input.xp);
    s.credits = number(input.credits);
    s.streak = number(input.streak);
    s.best = Math.max(s.streak,number(input.best));
    s.world = pack.some(w => w.id === input.world) ? input.world : s.world;
    s.endings = bosses(s) === 4 && input.endings === true;
    for (const marker of ['recovery','returned']) {
      if (input.seen?.[marker] === true) s.seen[marker] = true;
    }
    s.owned = prize.filter(([id, , , cost, req]) => cost === 0 ||
      (total(s) >= req && Array.isArray(input.owned) && input.owned.includes(id))).map(p => p[0]);
    for (const kind of ['skin','effect','title']) {
      if (prize.some(p => p[1] === kind && p[0] === input[kind] && s.owned.includes(p[0]))) s[kind] = input[kind];
    }
    s.options = {mute: input.options?.mute === true, reduced:input.options?.reduced === true};
    return s;
  }
  function load(storage, pack) {
    let invalid = false;
    for (const key of [KEY, BACKUP]) {
      try {
        const raw = storage.getItem(key);
        if (raw) return {state:validate(JSON.parse(raw), pack), status:key === BACKUP ? '已从上一次备份恢复存档。' : ''};
      } catch { invalid = true; }
    }
    return {state:fresh(), status:invalid ? '现有存档无法读取。可导入备份。' : ''};
  }
  function persist(storage, s, pack, replace = false) {
    try {
      const raw = JSON.stringify(s);
      if (replace) storage.setItem(BACKUP, raw);
      else {
        const prior = storage.getItem(KEY);
        if (prior) {
          try {
            validate(JSON.parse(prior), pack);
            storage.setItem(BACKUP, prior);
          } catch { /* Preserve the last valid backup. */ }
        }
      }
      storage.setItem(KEY, raw);
      return true;
    } catch { return false; }
  }
  const open = (s,q) => q.num === 1 || !!s.stars[q.world + '-' + (q.num - 1)];
  const skills = (s,w) => [2,5,8].map(i => !!s.stars[w.id + '-' + i]);
  function miss(s,run,damage) {
    run.errors++;
    if (run.practice) return;
    s.hp = Math.max(0,s.hp - damage);
    s.streak = 0;
    const entry = s.errors[run.id] || {count:0};
    entry.count++;
    entry.fixed = false;
    s.errors[run.id] = entry;
  }
  function reward(s, run) {
    if (run.practice) {
      if (s.errors[run.id]) {
        s.errors[run.id].fixed = true;
        s.studied[run.id] = true;
      }
      return {stars:0, xp:0, credits:0, bonus:0};
    }
    const stars = run.errors === 0 && run.hints === 0 ? 3 : run.errors <= 1 && run.hints <= 1 ? 2 : 1;
    const first = !s.stars[run.id];
    s.stars[run.id] = Math.max(stars,s.stars[run.id] || 0);
    const before = level(s);
    if (first) {
      s.streak = run.errors ? 0 : s.streak + 1;
      s.best = Math.max(s.best,s.streak);
      const bonus = s.streak && s.streak % 3 === 0 ? 10 : 0;
      s.xp += 25;
      s.credits += 10 + bonus;
      if (level(s) > before) s.hp = Math.min(100,s.hp + 10);
      return {stars,xp:25,credits:10 + bonus,bonus};
    }
    return {stars,xp:0,credits:0,bonus:0};
  }
  function bossReward(s, id, practice) {
    if (practice || s.bosses[id]) return false;
    s.bosses[id] = true;
    s.xp += 75;
    s.credits += 35;
    s.hp = Math.min(100,s.hp + 25);
    return true;
  }
  const eq = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  function compute(expression, env, language) {
    if (typeof expression !== 'string' || expression.length > 230) throw Error('请将表达式控制在 230 字符内。');
    const tokens = language === 'python'
      ? /(?:\d+\.\d+|\d+)|[a-zA-Z_]\w*|\/\/|\*\*|<=|>=|==|!=|\S/g
      : /(?:\d+\.\d+|\d+)|[a-zA-Z_]\w*|\+\+|--|\/\/|\*\*|===|!==|<=|>=|==|!=|&&|\|\||\S/g;
    const parts = expression.trim().match(tokens) || [];
    if (parts.length > 55) throw Error('表达式过长。');
    let i = 0;
    const py = language === 'python', js = language === 'js', integer = language === 'c' || language === 'java';
    const priority = {
      '||':1, or:1, '&&':2, and:2,
      '===':3, '!==':3, '==':3, '!=':3, '<':4, '>':4, '<=':4, '>=':4,
      '+':5, '-':5, '*':6, '/':6, '//':6, '%':6, '**':8
    };
    const rank = op => py && priority[op] >= 3 && priority[op] <= 4 ? 3 : priority[op];
    const check = value => {
      if (Array.isArray(value) || typeof value === 'boolean') return value;
      if (!Number.isFinite(value) || Math.abs(value) > 100000000) throw Error('本关只支持有限范围的数值。');
      return value;
    };
    const allowed = op => py ? !['||','&&','===','!==','!'].includes(op)
      : !['or','and','not','//'].includes(op) && (js || !['===','!==','**'].includes(op));
    const read = min => {
      const next = parts[i++];
      let node;
      if ((next === '!' || next === 'not' && min <= 3 || next === '+' || next === '-') && allowed(next)) {
        node = ['unary',next,read(next === 'not' ? 3 : js ? 9 : 8)];
      } else if (next === '(') {
        node = ['group',read(1)];
        if (parts[i++] !== ')') throw Error('缺少右括号。');
      } else if (/^\d+(\.\d+)?$/.test(next || '')) {
        let n = Number(next);
        if (next.includes('.') && integer) throw Error('此处只支持整数常量。');
        if (!next.includes('.') && /^0\d/.test(next)) {
          if (integer && /^0[0-7]+$/.test(next)) n = parseInt(next, 8);
          else if (!(py && /^0+$/.test(next))) throw Error('请检查数字常量的前导零。');
        }
        node = ['literal',n];
      } else if (Object.hasOwn(env, next)) {
        node = ['literal', env[next]];
      } else if ((py && ['True','False'].includes(next)) || (!py && ['true','false'].includes(next))) {
        if (language === 'c') throw Error('此处使用 C 的整数条件。');
        node = ['literal', next.toLowerCase() === 'true'];
      } else {
        throw Error('无法识别“' + (next || '行尾') + '”。检查变量与允许的运算符。');
      }
      while (parts[i] === '[' || parts[i] === '.') {
        if (parts[i++] === '[') {
          node = ['index',node,read(1)];
          if (parts[i++] !== ']') throw Error('缺少右方括号。');
        } else {
          if (!js && language !== 'java') throw Error('此处不支持属性访问。');
          if (parts[i++] !== 'length') throw Error('此处只支持 length 属性。');
          node = ['length',node];
        }
      }
      let op = parts[i];
      while (rank(op) >= min && allowed(op)) {
        if (js && op === '**' && node[0] === 'unary') throw Error('幂运算左侧的一元表达式需要括号。');
        i++;
        const right = read(rank(op) + (op === '**' ? 0 : 1));
        if (py && rank(op) === 3) {
          if (node[0] === 'compare') node.push(op, right);
          else node = ['compare', node, op, right];
        } else node = ['binary',op,node,right];
        op = parts[i];
      }
      if (parts[i] === '?' && min === 1 && !py) {
        i++;
        const yes = read(1);
        if (parts[i++] !== ':') throw Error('三元表达式缺少冒号。');
        node = ['choose',node,yes,read(1)];
      }
      if (parts[i] === 'if' && min === 1 && py) {
        i++;
        const condition = read(2);
        if (parts[i++] !== 'else') throw Error('条件表达式缺少 else。');
        node = ['choose',condition,node,read(1)];
      }
      return node;
    };
    const javaType = node => {
      const [type,a,b,c] = node;
      const bad = () => { throw Error('Java 表达式的 int、boolean 或数组类型不匹配。'); };
      if (type === 'literal') return Array.isArray(a) ? 'array' : typeof a;
      if (type === 'group') return javaType(a);
      if (type === 'unary') {
        const want = a === '!' ? 'boolean' : 'number';
        return javaType(b) === want ? want : bad();
      }
      if (type === 'choose') {
        const yes = javaType(b), no = javaType(c);
        return javaType(a) === 'boolean' && yes === no ? yes : bad();
      }
      if (type === 'length' || type === 'index')
        return javaType(a) === 'array' && (type === 'length' || javaType(b) === 'number') ? 'number' : bad();
      const left = javaType(b), right = javaType(c);
      if (a === '==' || a === '!=') return left === right && left !== 'array' ? 'boolean' : bad();
      if (a === '&&' || a === '||') return left === 'boolean' && right === 'boolean' ? 'boolean' : bad();
      if (left !== 'number' || right !== 'number') return bad();
      return ['<','>','<=','>='].includes(a) ? 'boolean' : 'number';
    };
    const calculate = (op,a,b) => {
      if (op === '+' || op === '-' || op === '*' || op === '/' || op === '//' || op === '%' || op === '**') {
        if (language === 'java' && (typeof a !== 'number' || typeof b !== 'number')) throw Error('Java 的布尔值不能参与算术。');
        if ((op === '/' || op === '//' || op === '%') && b === 0) throw Error('除数不能为 0。');
      }
      switch (op) {
        case '+': return Number(a) + Number(b);
        case '-': return a - b;
        case '*': return a * b;
        case '/': return integer ? Math.trunc(a / b) : a / b;
        case '//': return Math.floor(a / b);
        case '%': return py ? a - Math.floor(a / b) * b : a % b;
        case '**': return a ** b;
        case '==': return js ? a == b : Number(a) === Number(b);
        case '!=': return js ? a != b : Number(a) !== Number(b);
        case '===': return a === b;
        case '!==': return a !== b;
        case '>': return a > b;
        case '<': return a < b;
        case '>=': return a >= b;
        case '<=': return a <= b;
        default: throw Error('不支持的运算。');
      }
    };
    const walk = node => {
      const [type,a,b,c] = node;
      if (type === 'literal') return check(a);
      if (type === 'group') return walk(a);
      if (type === 'unary') {
        const value = walk(b);
        return a === '!' || a === 'not' ? !value : check(a === '-' ? -value : +value);
      }
      if (type === 'choose') return walk(walk(a) ? b : c);
      if (type === 'compare') {
        let left = walk(a);
        for (let j = 2; j < node.length; j += 2) {
          const right = walk(node[j + 1]);
          if (!calculate(node[j], left, right)) return false;
          left = right;
        }
        return true;
      }
      if (type === 'length') {
        const list = walk(a);
        if (!Array.isArray(list)) throw Error('length 需要数组。');
        return list.length;
      }
      if (type === 'index') {
        const list = walk(a), index = walk(b);
        const pos = py && index < 0 && Array.isArray(list) ? list.length + index : index;
        if (!Array.isArray(list) || !Number.isInteger(pos) || pos < 0 || pos >= list.length) throw Error('数组索引越界。');
        return list[pos];
      }
      const left = walk(b);
      if (a === '&&' || a === 'and') return js || py ? (left ? walk(c) : left) : !!left && !!walk(c);
      if (a === '||' || a === 'or') return js || py ? (left || walk(c)) : !!left || !!walk(c);
      return check(calculate(a,left,walk(c)));
    };
    const tree = read(1);
    if (i !== parts.length) throw Error('表达式后有多余内容，或用了本关不支持的语法。');
    if (language === 'java') javaType(tree);
    return walk(tree);
  }

  function setup(q) {
    return { id:q.id, errors:0, hints:0, text:'', order:[], steps:0, chosen:null,
      arr:q.array?.slice(), lo:0, hi:q.array?.length - 1, hit:false,
      cells:clone(q.cells || []), ptr:q.ptr ?? -1, history:[], mistake:'', muted:false };
  }
  function memory(q, run, op, value) {
    const cell = run.cells[run.ptr];
    if (op === 'point' && (!Number.isInteger(value) || !run.cells[value]?.addressable || run.cells[value].freed))
      return '这个位置没有可取用的有效地址。';
    if (op === 'write' && (!cell || cell.freed || !cell.writable))
      return '当前指针为空、已释放或指向只读区域，无法写入。';
    if (op === 'free' && (!cell?.heap || cell.freed))
      return '只有仍在分配状态的堆块可以释放。';
    if (op === 'write' && !q.values.includes(value)) return '请选择可用的写入值。';
    if (!['point','write','free','null'].includes(op)) return '无法识别该操作。';
    run.history.push({cells:clone(run.cells), ptr:run.ptr, label:
      op === 'point' ? 'p ← &' + run.cells[value].name : op === 'write' ? '*p ← ' + value :
        op === 'free' ? 'free(p)' : 'p ← NULL'});
    if (op === 'point') run.ptr = value;
    if (op === 'write') cell.value = value;
    if (op === 'free') cell.freed = true;
    if (op === 'null') run.ptr = -1;
    return '';
  }
  function algorithm(q,run,index) {
    if (q.rule === 'binary') {
      if (run.hit) return '';
      if (index < run.lo || index > run.hi) return '该格已排除。请选择当前区间的中点。';
      const middle = run.lo + Math.floor((run.hi - run.lo) / 2);
      if (index !== middle) return '当前中点是索引 ' + middle + '。二分搜索每次只比较中点。';
      const current = run.arr[index];
      run.steps++;
      run.history.push({label:'探测 [' + index + '] = ' + current});
      if (current === q.target) run.hit = true;
      if (current < q.target) run.lo = index + 1;
      if (current > q.target) run.hi = index - 1;
      return '';
    }
    if (run.chosen === null || run.chosen === index) {
      run.chosen = run.chosen === index ? null : index;
      return '';
    }
    const left = Math.min(index, run.chosen), right = Math.max(index, run.chosen);
    run.chosen = null;
    if (right - left !== 1) return '只能交换相邻格。';
    if (run.arr[left] <= run.arr[right]) return '这一对已按升序排列。找一对左大右小的邻居。';
    [run.arr[left],run.arr[right]] = [run.arr[right],run.arr[left]];
    run.steps++;
    run.history.push({label:'交换 [' + left + '] ↔ [' + right + ']'});
    return '';
  }

  function counter(w, stage, run) {
    const base = w.boss.attacks[stage];
    if (w.id === 'c') {
      const badPointer = run.cells.length && (run.ptr < 0 || run.cells[run.ptr].freed);
      return {damage:base+(badPointer?6:0), detail:badPointer?'地址未接地，反冲增加 6 HP。':'光束冲击 · '+base+' HP'};
    }
    if (w.id === 'python') {
      const heads = 3 - stage;
      return {damage:base + heads * 2, detail:'剩余 '+heads+' 个蛇头，每个追加 2 HP。'};
    }
    if (w.id === 'js') {
      const first = Math.floor(base / 2);
      return {damage:base, detail:'同步冲击 '+first+' HP → 延迟回声 '+(base-first)+' HP。'};
    }
    const layers = 3 - stage;
    return {damage:base+layers*3, detail:'剩余 '+layers+' 层契约盾，每层反射 3 HP。'};
  }

  function judge(q,run) {
    const fail = message => ({ok:false, message});
    const incomplete = message => ({ok:false, incomplete:true, message});
    const pass = trace => ({ok:true,trace});
    if (q.kind === 'fill' || q.kind === 'debug' || q.kind === 'function') {
      if (q.kind === 'debug') {
        if (run.debugLine === undefined) return incomplete('先点击源码左侧的行号，标记要修复的行。');
        if (run.debugLine !== q.fault)
          return fail('第 '+(run.debugLine+1)+' 行没有导致故障。回到执行条件或许可的计算位置。');
      }
      let expr = run.text.trim();
      if (!expr) return incomplete('输入这一行的表达式后再验证。');
      if (/[\r\n]/.test(expr)) return fail('此处只支持单行表达式或单行返回语句。');
      if (q.kind === 'function') {
        const match = expr.match(/^return\s+([^;\n]+?)\s*;?$/);
        if (match) {
          const hasSemicolon = /;\s*$/.test(expr);
          if (q.world === 'python' && hasSemicolon) return fail('这里使用单行 Python 返回语句，去掉末尾分号。');
          if (['c','java'].includes(q.world) && !hasSemicolon) return fail('返回语句需要以分号结束，也可以直接填写一个表达式。');
          expr = match[1].trim();
        }
      }
      const trace = [];
      try {
        for (const [env,want] of q.cases) {
          const got = compute(expr,env,q.world);
          const condition = q.kind !== 'function' && q.world === 'c' ||
            q.world === 'js' && q.kind === 'debug' || q.world === 'python' && q.kind === 'fill';
          const value = q.world === 'c' ? condition ? +Boolean(got) : Number(got) :
            condition && q.world !== 'java' ? Boolean(got) : got;
          const context = Object.entries(env).map(([k,v]) => k + '=' + JSON.stringify(v)).join('，');
          trace.push(context + ' → ' + value);
          if (value !== want) return fail(context + ' 时得到 ' + value + '，任务要求 ' + want + '。');
        }
      } catch (e) { return fail(e.message); }
      return pass(trace);
    }
    if (q.kind === 'predict') {
      const words = run.text.trim().split(/[\s,，;；]+/).filter(Boolean);
      if (!words.length) return incomplete('输入你预测的输出。');
      const expected = String(q.answer).trim().split(/\s+/);
      return eq(words,expected) ? pass(q.trace) : fail('输出序列的第 ' +
        (words.findIndex((v,i) => v !== expected[i]) + 1 || words.length + 1) +
        ' 项不符。按代码逐步追踪 ' + q.focus + '。');
    }
    if (q.kind === 'order' || q.kind === 'event') {
      if (run.order.length !== q.pieces.length) return incomplete('还有 ' + (q.pieces.length - run.order.length) + ' 个片段待处理。');
      const answer = (q.orders || [q.answer]).find(order => eq(run.order,order));
      if (!answer) {
        const n = run.order.findIndex((_, index) =>
          !(q.orders || [q.answer]).some(order => eq(run.order.slice(0,index+1),order.slice(0,index+1))));
        return fail('第 ' + (n+1) + ' 个动作偏离目标。' + q.focus);
      }
      return pass(q.trace || run.order.map(i => q.pieces[i]));
    }
    if (q.kind === 'memory') {
      const changed = q.goal.values.findIndex((value,i) => value !== null && run.cells[i].value !== value);
      if (changed >= 0) return fail(run.cells[changed].name + ' 当前是 ' + run.cells[changed].value + '。' + q.focus);
      if (q.goal.ptr !== undefined && run.ptr !== q.goal.ptr) return fail('p 的最终指向不满足任务。' + q.focus);
      if (q.goal.freed !== undefined && !run.cells[q.goal.freed].freed) return fail('目标堆块仍处在分配状态。');
      return pass(run.history.map(s => s.label));
    }
    if (q.kind === 'algorithm') {
      const ok = q.rule === 'binary' ? run.hit : run.arr.every((v,i,arr) => !i || v >= arr[i-1]);
      return ok ? pass(run.history.map(s => s.label)) :
        fail(q.rule === 'binary' ? '还未探测到目标。依据最新比较结果继续收缩区间。' : '序列中仍有左大右小的邻居。');
    }
    return incomplete('该任务无法加载。');
  }
  const api = {KEY,BACKUP,VERSION,fresh,validate,load,persist,level,total,bosses,prize,
    open,skills,miss,reward,bossReward,compute,setup,memory,algorithm,counter,judge};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.OriginEngine = api;
})();
