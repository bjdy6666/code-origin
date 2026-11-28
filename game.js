/* Scene director and interaction layer. */
(() => {
  'use strict';
  const {worlds,kinds} = OriginContent, E = OriginEngine, A = OriginArt;
  const app = document.querySelector('#app'), importFile = document.querySelector('#import-file');
  const statusLine = document.querySelector('#access-status');
  let storage;
  try { storage = localStorage; } catch { storage = null; }
  const loaded = storage ? E.load(storage,worlds) : {state:E.fresh(),status:'此浏览器限制本地存储，请在设置中导出存档。'};
  let s = loaded.state, page = 'intro', scene = '', selected = 0, run = null, q = null;
  let battle = null, notice = loaded.status, settingsMessage = '', resetArmed = false, archiveFilter = 'all';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => s.options.reduced || motion.matches;
  const world = () => worlds.find(w => w.id === s.world) || worlds[0];
  const seen = w => w.tasks.filter(q => s.stars[q.id]).length;
  const transmission = w => s.bosses[w.id] ? w.ending :
    seen(w) >= 10 ? '修复路线已贯通。核心守卫正在等待回应。' : w.reports[Math.floor(seen(w)/3)-1] || w.mission;
  const maxStar = () => Object.values(s.stars).reduce((a,b)=>a+b,0);
  const all = () => worlds.flatMap(w => [...w.tasks,...w.boss.phases]);
  const byId = id => all().find(task => task.id === id);
  const wFor = quest => worlds.find(w => w.id === quest.world);
  const found = () => E.total(s) + E.bosses(s) > 0 || Object.keys(s.seen).length > 0;
  const index = w => Math.min(10,seen(w));
  selected = index(world());
  const h = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const span = (cls,value) => '<span class="'+cls+'">'+h(value)+'</span>';
  const act = (label,action,cls='',key='',extra='') =>
    '<button type="button" class="'+cls+'" data-action="'+action+'"'+(key !== '' ? ' data-key="'+h(key)+'"' : '')+' '+extra+'>'+label+'</button>';
  const icons = {
    logo:'<path d="m3 8 9-5 9 5v8l-9 5-9-5zM8 9l-3 3 3 3m8-6 3 3-3 3m-3-8-2 10"/>',
    arrow:'<path d="M3 12h16m-6-6 6 6-6 6"/>', back:'<path d="M21 12H5m6 6-6-6 6-6"/>',
    lock:'<rect x="6" y="11" width="12" height="9"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    gear:'<path d="M9 3h6l1 3 3 1 2 4-2 2v4l-4 3-3-1-3 1-4-3v-4l-2-2 2-4 3-1z"/><circle cx="12" cy="12" r="3"/>',
    map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zm6-2v15m6-12v15"/>',
    skill:'<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7v5m-7 4v-4h14v4"/>',
    file:'<path d="M5 3h10l4 4v14H5zM8 11h8m-8 4h8"/>',
    hp:'<path d="M3 12h5l2-6 4 12 2-6h5"/>', coin:'<path d="m12 3 9 9-9 9-9-9z"/><path d="m12 8 4 4-4 4-4-4z"/>',
    sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9q4 3 0 6m2-9q6 6 0 12"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6"/>',
    full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>', heal:'<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
    sync:'<path d="M19 8a8 8 0 1 0 .5 7m0-12v6h-6"/>', check:'<path d="m4 12 5 5L20 6"/>',
    hint:'<path d="M8 14a6 6 0 1 1 8 0l-1 2H9zm1 6h6"/>',
    target:'<circle cx="12" cy="12" r="8"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>'
  };
  const icon = (id,size=17) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>';
  const badge = (label,accent=false) => span(accent?'badge active':'badge',label);
  const stars = (n=0) => '<span class="stars" aria-label="'+n+' 星">'+
    Array.from({length:3},(_,i)=>'<span class="'+(i<n?'on':'')+'">✦</span>').join('')+'</span>';
  const nav = [['map','战区地图','map'],['skills','能力网络','skill'],['archive','作战档案','file'],['settings','设置','gear']];
  const mastery = w => E.skills(s,w);
  const activeScene = () => page === 'task' || page === 'boss';
  const confirmStatus = () => notice ? '<div class="notice" role="status">'+h(notice)+act('关闭','clearNotice','bare')+'</div>' : '';
  function save(replace=false) {
    if (!(storage && E.persist(storage,s,worlds,replace)))
      notice = '自动保存未能写入。请通过设置导出本次进度。';
  }
  const backdrop=(id='world')=>'<canvas class="vista" data-vista="'+id+'" width="1280" height="720" aria-hidden="true"></canvas>';
  function hud() {
    const xp = s.xp % 100;
    return '<header class="hud"><div class="hud-brand">'+icon('logo',31)+'<b>CODE<span>:</span> ORIGIN</b></div>'+
      '<nav aria-label="场景">'+nav.map(([action,label,symbol])=>act(icon(symbol)+span('nav-text',label),action,'nav'+(page===action?' active-nav':''),'nav-'+action,
        (page===action?'aria-current="page" ':'')+'aria-label="'+label+'"')).join('')+
      (run&&!activeScene()?act('返回任务','resume','nav active-nav','resume'):'')+'</nav>'+
      '<div class="hud-stats"><div class="hp-stat" title="生命值">'+icon('hp',15)+'<div><div><b>'+s.hp+'</b> / 100 HP</div><i><em style="width:'+s.hp+'%"></em></i></div></div>'+
      '<div class="level-stat" title="经验值 '+xp+' / 100"><b>LV.'+String(E.level(s)).padStart(2,'0')+'</b><i><em style="width:'+xp+'%"></em></i></div>'+
      '<div class="credit-stat" title="合金币">'+icon('coin',15)+'<b>'+s.credits+'</b></div>'+
      act(icon(s.options.mute?'mute':'sound'),'mute','icon','audio','aria-label="'+(s.options.mute?'打开声音':'静音')+'"')+
      act(icon('full'),'fullscreen','icon','fullscreen','aria-label="切换全屏"')+'</div></header>';
  }
  function intro() {
    return '<main class="intro">'+backdrop('c')+'<div class="intro-shade"></div><div class="intro-grid"></div>'+
      '<div class="intro-top"><div class="hud-brand">'+icon('logo',32)+'<b>ORIGIN SYSTEMS</b></div><span><i class="online"></i> 离线终端</span></div>'+
      '<div class="intro-content"><p class="overline"><span></span> 文明核心失联</p>'+
      '<h1>CODE<span>:</span><br><strong>ORIGIN</strong></h1><p class="intro-name">代码纪元</p>'+
      '<p class="intro-story">当文明的最后一条指令失效，<br>你接到了重启它的任务。</p>'+
      '<div class="intro-actions">'+act((found()?'继续探索':'启动系统')+icon('arrow',20),'start','primary launch','start')+
      act(icon('gear')+' 设置','settings','secondary','intro-settings')+'</div></div>'+
      '<footer class="intro-foot"><span><kbd>Enter</kbd> 连接终端</span><span>C / PYTHON / JAVASCRIPT / JAVA</span></footer></main>';
  }
  const mapButton = (w,i,x,y) => {
    const isBoss=i===10, quest=w.tasks[i], won=isBoss ? s.bosses[w.id] : s.stars[quest.id];
    const locked=isBoss ? seen(w)<10 : !E.open(s,quest), on=i===selected;
    const face=isBoss ? icon('target',23) : locked ? icon('lock',14) : won ? icon('check',16) : h(String(i+1).padStart(2,'0'));
    const title=isBoss?w.boss.name:quest.title;
    return '<button type="button" class="node'+(locked?' locked':'')+(won?' done':'')+(on?' node-selected':'')+
      (isBoss?' boss-node':'')+'" data-action="select" data-value="'+i+'" data-key="node-'+i+
      '" style="--x:'+(x/8.5)+'%;--y:'+y+'%" title="'+h(title)+'" aria-label="'+h(title)+(locked?'，锁定':won?'，已完成':'，可进入')+
      '" aria-pressed="'+on+'"><span class="node-inner">'+face+'</span><span class="node-label">'+h(title)+'</span></button>';
  };
  function mapView() {
    const w=world(), count=seen(w), quest=w.tasks[selected], boss=selected===10;
    const playable=boss ? count===10 : E.open(s,quest);
    const name=boss?w.boss.name:quest.title;
    const progress=(E.total(s)+E.bosses(s))/44*100;
    const route=w.points.map(([,x,y])=>[x,y*4.3]);
    const wButtons = worlds.map((ww,i) =>
      act('<span class="world-glyph" style="--w:'+ww.accent+'">'+h(['C','Py','JS','J'][i])+'</span><span class="world-text"><b>'+ww.title+
      '</b><small>'+ww.lang.toUpperCase()+' <span>·</span> '+seen(ww)+'/10</small></span>'+(w.id===ww.id?'<span class="rail-arrow">›</span>':''),
      'world','world-button'+(w.id===ww.id?' current':''),'world-'+ww.id,'data-value="'+ww.id+'" '+(w.id===ww.id?'aria-current="true"':''))).join('');
    const hint = boss ? w.boss.mode+' · 三段作战' : kinds[quest.kind]+' · '+(['入门','基础','进阶','综合'][Math.min(3,Math.floor(selected/3))]);
    const disabledReason = boss ? '完成本世界的 10 项修复后开放。' : '修复上一个节点后开放。';
    return '<main class="map-layout"><aside class="world-rail"><div class="rail-head"><span class="smallcap">WORLD SELECT</span><h2>文明分区</h2></div>'+
      '<div class="world-list">'+wButtons+'</div><div class="chapter-status"><p><b>文明重启</b><span>'+Math.floor(progress)+'%</span></p><div class="line-meter"><i style="width:'+progress+'%"></i></div>'+
      '<small>'+E.bosses(s)+' / 4 核心签名已收集</small>'+(E.bosses(s)===4?act((s.endings?'回看结局':'重启文明核心')+icon('arrow'),'ending','primary end-rail','ending'):'')+'</div>'+
      act(icon('heal')+' 与营地同步','heal','secondary rail-heal','heal','title="将当前生命恢复至 100"')+'</aside>'+
      '<section class="map-content" aria-label="'+h(w.title)+'战区地图"><div class="map-frame">'+backdrop()+'<i class="map-brackets"></i><div class="map-scan"></div>'+
      '<div class="map-heading"><p class="overline"><span></span> SECTOR '+w.ch+' / '+h(w.lang.toUpperCase())+'</p><h1>'+h(w.title)+'</h1>'+
      '<p>'+h(w.region)+' <i></i> '+count+' / 10 已修复</p></div>'+
      '<div class="coord"><i class="online"></i> 传感器在线</div>'+
      '<svg class="map-route" viewBox="0 0 850 430" preserveAspectRatio="none" aria-hidden="true"><polyline class="route-shadow" points="'+route.map(p=>p.join(',')).join(' ')+'"/>'+
      '<polyline class="route-locked" points="'+route.map(p=>p.join(',')).join(' ')+'"/>'+
      '<polyline class="route-live" points="'+route.slice(0,Math.min(11,count+1)).map(p=>p.join(',')).join(' ')+'"/></svg>'+
      w.points.map(([i,x,y])=>mapButton(w,i,x,y)).join('')+
      '<div class="map-key"><span><i></i> 可进入</span><span><i></i> 待解锁</span><span><i></i> 首领</span></div></div>'+
      '<div class="dispatch"><div class="transmission"><span class="smallcap"><i class="online"></i> '+h(w.agent)+'</span><p>'+h(transmission(w))+'</p>'+
      act('读取通讯 '+icon('arrow',13),'story','text-action','story')+'</div>'+
      '<div class="objective"><span class="smallcap">'+(boss?'核心守卫':'修复节点 '+String(selected+1).padStart(2,'0'))+' <i></i> '+h(hint)+'</span>'+
      '<h2>'+h(name)+' '+(!boss?stars(s.stars[quest.id]):s.bosses[w.id]?span('clean','已击败'):'')+'</h2>'+
      (playable?'<div class="objective-actions">'+act((boss?'挑战守卫':'进入任务')+icon('arrow'),'enter','primary','enter')+
        (!boss?act('练习','practice','secondary','practice','data-value="'+quest.id+'"'):'')+'</div>':
        '<div class="objective-actions"><span class="locked-copy">'+icon('lock',15)+h(disabledReason)+'</span>'+
        (!boss?act('练习','practice','secondary compact','practice','data-value="'+quest.id+'"'):'')+'</div>')+
      '</div></div></section></main>';
  }
  function storyView() {
    const w=world();
    const logs=w.reports.slice(0,Math.min(3,Math.floor(seen(w)/3)));
    return '<main class="chapter-cine">'+backdrop()+'<div class="cine-shade"></div><section>'+
      '<p class="overline"><span></span> '+h(w.agent)+'</p><h1>'+h(w.title)+'</h1><p>'+h(w.story)+'</p>'+
      '<p>'+h(w.mission)+'</p>'+(logs.length?'<ol class="field-logs">'+logs.map((line,i)=>
        '<li><small>'+((i+1)*3)+' 节点</small><span>'+h(line)+'</span></li>').join('')+'</ol>':'')+
      (s.bosses[w.id]?'<p>'+h(w.ending)+'</p>':'')+
      act(icon('back')+' 返回地图','map','primary','back')+'</section></main>';
  }
  const syntax = (source,placeholder=false) => {
    const py=world().id==='python';
    const literals = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:int|void|char|size_t|const|let|var|function|return|for|while|if|else|elif|def|class|struct|try|except|catch|finally|boolean|static|public|extends|implements|interface|final|import|new|await|async|super|and|or|not)\b|\b(?:NULL|null|true|false|True|False)\b|\b\d+(?:\.\d+)?\b|◇/;
    const token = new RegExp((py? /#[^\n]*|\/\/|/.source : /\/\/[^\n]*|/.source)+literals.source,'g');
    let out='', end=0;
    for(const m of source.matchAll(token)){
      const t=m[0];
      out+=h(source.slice(end,m.index));
      const comment=(t.startsWith('//')&&!py)||t.startsWith('#');
      out+=t==='◇' && placeholder ? '<mark data-inlay>◇</mark>' :
        span(comment?'token-comment':/^["']/.test(t)?'token-string':/^\d|^(?:NULL|null|true|false|True|False)$/.test(t)?'token-number':'token-keyword',t);
      end=m.index+t.length;
    }
    return out+h(source.slice(end));
  };
  function mirrorExpression() {
    const text=run.text;
    const mirror=app.querySelector('#editor-mirror'), input=app.querySelector('#expression'), inlay=app.querySelector('[data-inlay]');
    if (!mirror||!input) return;
    const oneLine=text.trim().split(/[\r\n]/,1)[0];
    const expression=oneLine.replace(/^return\s+/,'').replace(/;$/,'').slice(0,160);
    if(inlay) inlay.innerHTML=expression?syntax(expression):'◇';
    mirror.innerHTML=syntax(text)+'\n';
    mirror.scrollTop=input.scrollTop; mirror.scrollLeft=input.scrollLeft;
  }
  const withLines = code => '<div class="code-grid">'+code.split('\n').map((line,i)=>{
    const n=String(i+1).padStart(2,'0'), debug=q.kind==='debug';
    const marked=run.debugLine===i;
    const lineNumber=debug?act(n,'flagLine','ln line-pick','line-'+(i+1),
      'data-value="'+i+'" aria-pressed="'+marked+'" aria-label="检查第 '+(i+1)+' 行" '+(run.solved?'disabled':'')):span('ln',n);
    const visible=debug&&(!marked||i!==q.fault) ? line.replace('◇',q.bad) : line;
    const locates=visible.includes('◇')||debug&&i===q.fault;
    return '<div class="code-line'+(locates?' cursor-line':'')+(marked?' marked-line':'')+'">'+lineNumber+'<code>'+
      syntax(visible,true)+'</code></div>';
  }).join('')+'</div>';
  function codePane() {
    const w = world(), isInput=['debug','fill','function'].includes(q.kind);
    const code=q.code || (q.kind==='order'?'':q.task);
    const defs=q.defs? q.defs+'\n\n':'';
    const filename={c:'repair.c',python:'repair.py',js:'repair.js',java:'Repair.java'}[w.id];
    const located=q.kind!=='debug'||run.debugLine!==undefined;
    const editor = isInput && located ?
      '<label class="editor-label" for="expression">'+(q.kind==='function'?'返回表达式':q.kind==='debug'?'第 '+(run.debugLine+1)+' 行补丁':'编辑标记处')+' <small>'+h(q.vars)+'</small></label>'+
      '<div class="editor"><pre aria-hidden="true" id="editor-mirror">'+syntax(run.text)+'\n</pre><textarea id="expression" data-key="expression" rows="2" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="250" aria-describedby="expr-help" placeholder="在此输入表达式" '+(run.solved?'readonly':'')+'>'+h(run.text)+'</textarea></div>'+
      '<p id="expr-help" class="tiny">有限验证 · 运算、比较、布尔表达式'+(q.kind==='function'?'；或输入一行 return':'')+'。'+
      (['js','java'].includes(w.id)?'数组支持索引与 length。':'')+(w.id==='python'?'支持 //、比较链和 if…else 表达式。':'')+'</p>' :
      q.kind==='debug'?'<p class="tiny line-guide">从故障复现开始，点选源码行号后编辑。</p>':'';
    const predict = q.kind==='predict' ? '<label for="prediction" class="editor-label">预测输出</label><input id="prediction" data-key="prediction" class="prediction" type="text" placeholder="多个输出用空格隔开" value="'+
      h(run.text)+'" autocomplete="off" spellcheck="false" maxlength="200" '+(run.solved?'readonly':'')+'><p class="tiny">提交预测后，可查看按步骤展开的模拟轨迹。</p>' : '';
    return '<div class="terminal"><div class="panel-bar"><i class="online"></i><span>'+filename+'</span><span class="bar-right">'+
      (isInput?'LIMITED EVALUATOR':'SIMULATION')+'</span></div><div class="terminal-body">'+
      (defs||code?withLines(defs+code):'<p class="work-note">从工作台取出指令，按可执行顺序拼接。</p>')+editor+predict+'</div></div>';
  }
  function orderPane() {
    const event=q.kind==='event';
    const waiting=id=>q.dependency && Object.hasOwn(q.dependency,id) && !run.order.includes(q.dependency[id]);
    const slots=run.order.map((id,i) => '<li><span class="sequence-n">'+String(i+1).padStart(2,'0')+'</span><code>'+syntax(q.pieces[id])+'</code>'+
      (run.solved?'':act('×','removePiece','icon tiny-icon','remove-'+id,'data-value="'+id+'" aria-label="移除此步骤"'))+'</li>').join('');
    const piece=(p,i)=>run.order.includes(i)?'':
      act((event?icon('coin',13):'<span class="grip">⠿</span>')+'<code>'+syntax(p)+'</code>','piece',
        'piece '+(event?'event-piece':''),'piece-'+i,'data-value="'+i+'"'+(waiting(i)?' disabled title="等待上游任务运行"':''));
    const available=q.pieces.map(piece).join('');
    const banks=event ? '<div class="lanes">'+[['sync','同步栈'],['micro','微任务'],['timer','计时器']].map(([lane,label])=>{
      const list=q.pieces.map((p,i)=>q.lanes[i]===lane?piece(p,i):'').join('');
      return '<section class="lane lane-'+lane+'"><b>'+label+'</b><div class="piece-bank">'+(list||'<span class="lane-empty">空</span>')+'</div></section>';
    }).join('')+'</div>' : '<div class="piece-bank">'+(available||'<p class="tiny">全部指令已就位。</p>')+'</div>';
    return '<div class="work-body order-work '+(event?'event-work':'')+'"><h3>'+ (event?'执行时间轴':'指令轨') +
      '<small>'+run.order.length+' / '+q.pieces.length+'</small></h3><ol class="sequence">'+(slots||'<li class="slot-empty">'+(event?'将下一条可执行的信号送入轨道':'点选下方片段来拼接程序')+'</li>')+
      '</ol><h3>'+(event?'待调度信号':'待接入片段')+'</h3>'+banks+
      (event&&Object.keys(q.dependency||{}).some(waiting)?'<p class="tiny lane-hint">暗下的信号要等上游任务运行后才能调度。</p>':'')+'</div>';
  }
  function memoryPane() {
    const pointed=run.cells[run.ptr];
    const grid=run.cells.map((c,i)=>act('<span class="cell-address">'+h(c.addr)+'</span><b>'+h(c.name)+'</b><strong>'+
      (c.freed?'×':h(c.value))+'</strong><small>'+ (c.freed?'已释放':c.heap?'HEAP':c.writable?'RAM':'只读')+'</small>',
      'point','cell'+(run.ptr===i?' cell-pointed':'')+(c.freed?' cell-freed':''),'point-'+i,'data-value="'+i+
      '" aria-pressed="'+(run.ptr===i)+'" '+(run.solved||c.freed?'disabled':''))).join('');
    const controls=q.values.map(v=>act('*p ← '+h(v),'write','secondary','write-'+v,'data-value="'+v+'"')).join('') +
      (q.cells.some(c=>c.heap)?act('free(p)','free','secondary','free'):'')+act('p ← NULL','null','secondary','null');
    return '<div class="work-body"><h3>地址空间<small>模拟内存</small></h3><div class="pointer"><b>int *p</b><i></i><code>'+
      h(pointed?.addr || 'NULL')+'</code>'+(pointed?.freed?span('warn','悬挂指针'):'')+'</div><div class="cells">'+grid+
      '</div>'+(!run.solved?'<p class="tiny">点击地址格改变 p 指向。通过下方指令操作当前地址。</p><div class="memory-controls">'+controls+
      act('撤销','undoMemory','text-action','undo',''+(!run.history.length?'disabled':''))+'</div>':'')+'</div>';
  }
  function algorithmPane() {
    const search=q.rule==='binary';
    const bars=run.arr.map((v,i)=>act('<span class="bar-val">'+v+'</span><i class="bar-fill" style="--bar:'+Math.max(15,v/Math.max(...run.arr)*100)+
      '%"></i><small>['+i+']</small>','algorithm','array-cell'+(run.chosen===i?' selected-cell':'')+
      (search && (i<run.lo||i>run.hi)?' excluded':'')+(search&&run.hit&&v===q.target?' needle':''),'a-'+i,
      'data-value="'+i+'" '+(run.solved||run.hit?'disabled':'')+' aria-label="索引 '+i+'，值 '+v+'"')).join('');
    return '<div class="work-body"><h3>'+(search?'根系探测阵列':'相邻交换阵列')+'<small>'+(search?'目标 '+q.target:'升序')+'</small></h3>'+
      '<div class="array">'+bars+'</div><p class="tiny">'+(search?'当前区间 ['+run.lo+', '+run.hi+'] · '+run.steps+' 次探测':
      '点击一对相邻格。已交换 '+run.steps+' 次。')+(run.hit?' · 已定位':'')+'</p></div>';
  }
  function workPane() {
    const body=q.kind==='memory'?memoryPane():q.kind==='algorithm'?algorithmPane():
      ['order','event'].includes(q.kind)?orderPane():
      '<div class="work-body teaching">'+(q.evidence?'<h3>故障复现</h3><p class="diagnostic">'+h(q.evidence)+'</p>':'')+
      '<h3>任务提示</h3><p>'+h(q.lesson)+'</p>'+
      (q.cases?'<h3>样例输入</h3><pre>'+h(Object.entries(q.cases[0][0]).map(([k,v])=>k+' = '+JSON.stringify(v)).join('\n'))+
      '\n→ '+h(q.cases[0][1])+'</pre>':'<p class="tiny">按语句执行顺序追踪变量，再记录程序实际打印的值。</p>')+'</div>';
    return '<section class="workstation"><div class="panel-bar"><i class="online"></i><span>'+
      (q.kind==='event'?'调度工作台':q.kind==='memory'?'内存视图':'调试工作台')+'</span><span class="bar-right">'+h(kinds[q.kind])+'</span></div>'+body+
      (run.mistake ? '<p class="inline-alert" role="status">'+h(run.mistake)+'</p>' : '')+
      (!run.solved && run.history.length ? '<div class="activity" aria-live="polite">'+icon('sync',13)+h(run.history.at(-1).label)+'</div>' : '')+
      '</section>';
  }
  function hints() {
    if (!run.hints) return '';
    let h2=q.explain;
    if (q.kind==='predict') h2=q.trace[0] + '。跟踪下一步状态，再查看打印语句。';
    if (q.kind==='order' || q.kind==='event') h2='首个片段是 '+q.pieces[q.answer[0]].trim()+'。先固定这一项，继续推断后续顺序。';
    if (q.kind==='memory') h2='目标状态：'+q.goal.values.map((v,i)=>v===null?'':q.cells[i].name+'='+v).filter(Boolean).join('，')+
      '。'+(q.goal.freed!==undefined?'先定位目标堆块，再释放。':'用 *p 写入当前地址。');
    if (q.kind==='algorithm') h2=q.rule==='binary'?'先探测区间中点 '+(run.lo+Math.floor((run.hi-run.lo)/2))+'。':
      '合法交换必须满足右格紧邻左格，而且左值比右值大。';
    return '<aside class="hint-box"><b>'+icon('hint',15)+' 提示 '+run.hints+' / 2</b><p>'+h(q.focus)+'</p>'+
      (run.hints>1?'<p>'+h(h2)+'</p>':'')+'</aside>';
  }
  function fight() {
    const w=world(), step=battle.stage, b=w.boss;
    const destroyed = battle.defeated ? 3 : step+(run.solved?1:0);
    const warning=E.counter(w,step,run);
    const beam=battle.effect ? '<div class="impact '+battle.effect+' '+w.id+' '+s.effect+'">'+
      Array.from({length:13},(_,i)=>'<i style="--a:'+(i*27.69)+'deg;--n:'+i+'"></i>').join('')+'</div>' : '';
    const heads = w.id==='python' ? '<div class="orbit-heads">'+Array.from({length:3},(_,i)=>
      '<i class="'+(i<destroyed&&!battle.failed?'gone':'')+'"></i>').join('')+'</div>' : '';
    return '<div class="arena '+w.id+(battle.failed?' counter':'')+(battle.defeated?' defeated':'')+
      '">'+backdrop()+'<div class="arena-shade"></div><div class="arena-name"><span class="smallcap">CORE GUARDIAN</span>'+
      '<h2>'+h(b.en)+'</h2><p>'+h(b.name)+'</p></div><div class="arena-model">'+heads+A.sigil(w.id)+beam+'</div>'+
      '<div class="boss-status"><div class="boss-health">'+b.modules.map((m,i)=>'<span class="'+(i<destroyed&&!battle.failed?'broken':i===step?'targeted':'')+
      '" title="'+h(m)+'"></span>').join('')+'</div><span>PHASE '+(step+1)+' / 3 <i></i> '+h(b.modules[step])+'</span>'+
      (!run.solved&&!battle.failed?'<small class="threat" title="'+h(warning.detail)+'">'+h(run.practice?'模拟反击':'预计反击')+
      ' · '+warning.damage+' HP</small>':'')+'</div></div>';
  }
  function feedback() {
    const f=run.feedback;
    if (!f) return '';
    if (f.incomplete) return '<section class="feedback compact-feedback" role="status">'+h(f.message)+'</section>';
    if (!f.ok) {
      const label = battle?.failed?'遭到反击':run.practice?'练习反馈':'修复未通过';
      return '<section class="feedback failure" role="status"><b>'+h(label)+(f.damage?' · -'+f.damage+' HP':'')+'</b><p>'+h(f.message)+'</p>'+
        (f.counter?'<p>'+h(f.counter)+'</p>':'')+(f.shield?'<p>'+h(f.shield)+'</p>':'')+'</section>';
    }
    const trace=(f.trace||[]).slice(-18);
    const manual=run.traceCursor!==undefined;
    const activeTrace=manual?trace.slice(0,run.traceCursor+1):trace;
    const result = run.payout?.xp ? ' +'+run.payout.xp+' XP · +'+run.payout.credits+' 合金币' :
      battle?.defeated && battle.paid ? ' +75 XP · +35 合金币' : '';
    return '<section class="feedback success"><div class="result-head"><b>'+icon('check',18)+' '+h(battle?.defeated?'守卫已击败':battle?'阶段突破':run.practice?'训练通过':'修复完成')+'</b>'+
      (run.payout?.stars?stars(run.payout.stars):'')+'<span>'+
      (battle?h(world().boss.modules[battle.stage])+' · 击破一层 ':'')+h(result)+(run.payout?.bonus?' · 连击加成':'')+'</span></div>'+
      '<p>'+h(q.explain)+'</p>'+(trace.length?'<details class="trace" open><summary>查看'+(q.cases?'有限测试':'模拟执行')+'轨迹</summary><ol>'+
      activeTrace.map((t,i)=>'<li class="'+(manual&&i===run.traceCursor?'active-step':'')+'" style="--step:'+(manual?0:i)+'">'+h(t)+'</li>').join('')+'</ol>'+
      (trace.length>1?'<div class="trace-controls">'+
        act(manual?'从头开始':'逐步回放','replayTrace','text-action','trace-replay')+
        (manual?act('下一步','stepTrace','secondary compact','trace-step',activeTrace.length===trace.length?'disabled':'')+
          act('显示全部','showTrace','text-action','trace-all')+'<small>'+activeTrace.length+' / '+trace.length+'</small>':'')+'</div>':'')+
      '</details>':'')+'</section>';
  }
  function taskView() {
    const w=world(), collapsed=!!battle?.failed||s.hp<=0&&!run.practice&&!run.solved, inBoss=page==='boss';
    const hintNode=mastery(w)[0] && run.hints;
    const action = battle?.failed ?
      act((s.hp===0&&!run.practice?'应急恢复并再战':'从第一阶段再战')+icon('sync'),'retryBoss','primary','retry-boss')+
      act('复习失败阶段','practice','secondary','review-boss','data-value="'+q.id+'"') :
      collapsed ? act(icon('heal')+' 应急恢复并重试','recover','primary','recover')+
        act('训练当前任务','practice','secondary','review-task','data-value="'+q.id+'"') :
      run.solved ? act((battle&&!battle.defeated?'下一阶段':battle?.defeated&&E.bosses(s)===4&&!s.endings?'启动文明核心':'返回地图')+icon('arrow'),
        battle&&!battle.defeated?'nextPhase':battle?.defeated&&E.bosses(s)===4&&!s.endings?'ending':'map','primary','after-task')+
        (!inBoss&&!run.practice&&q.num<10?act('继续下一节点','nextTask','secondary','next-task'):'') :
      act(icon('hint')+' '+(run.hints===2?'提示已用完':'提示 '+(run.hints+1)+'/2'),'hint','secondary','hint',run.hints===2?'disabled':'')+
      act('重置工作台','resetPuzzle','text-action','reset-puzzle')+act((inBoss?'发起攻击':'验证修复')+icon('arrow'),'submit','primary','submit');
    const topic=q.kind==='predict'?'读取结果':kinds[q.kind];
    return '<main class="mission '+(inBoss?'mission-boss':'')+'"><div class="mission-head"><div>'+
      act(icon('back')+' '+h(w.title),'map','text-action crumb','map-back')+'<span class="slash">/</span>'+badge(run.practice?'练习舱':inBoss?'守卫战':'节点 '+String(q.num).padStart(2,'0'),true)+
      '</div><p><kbd>Ctrl</kbd> + <kbd>Enter</kbd> 验证 <span>·</span> <kbd>Esc</kbd> 返回</p></div>'+
      (inBoss?fight():'')+'<div class="quest-title">'+(!inBoss?backdrop()+'<div class="quest-shade"></div>':'')+
      '<div class="quest-brief"><span class="smallcap">'+h(topic)+(q.phase&&run.practice?' · 守卫阶段 '+q.phase:'')+
      '</span><h1>'+h(q.title)+'</h1><p>'+h(q.task)+'</p></div>'+
      (!inBoss?'<div class="mission-insignia" aria-hidden="true">'+A.sigil(w.id)+'</div>':'')+'</div>'+
      (['order','event','memory','algorithm'].includes(q.kind)?'<p class="lesson-strip">'+icon('hint',16)+h(q.lesson)+'</p>':'')+
      '<div class="mission-grid'+(hintNode?' locator':'')+(collapsed?' inert-work':'')+'" '+(collapsed?'inert':'')+'>'+codePane()+workPane()+'</div>'+
      hints()+feedback()+'<div class="mission-actions">'+action+'</div></main>';
  }
  const achievements = () => [
    ['首束脉冲','首次修复正式节点',E.total(s)>=1],
    ['无损穿行','一个世界的十个节点均获得三星',worlds.some(w=>w.tasks.every(q=>s.stars[q.id]===3))],
    ['节拍同步','连续正确完成 6 项新任务',s.best>=6],
    ['回路复习','通过错题档案订正一道题',Object.keys(s.studied).length>0],
    ['守卫清除','击败四个核心守卫',E.bosses(s)===4],
    ['返航者','应急恢复后修复一个正式节点',!!s.seen.returned,true],
    ['完全校准','获得全部 120 颗星',maxStar()===120,true]
  ];
  function sideHeader(label,title,body) {
    return '<div class="side-head"><p class="overline"><span></span> '+h(label)+'</p><h1>'+h(title)+'</h1><p>'+h(body)+'</p></div>';
  }
  function skillsView() {
    const groups=worlds.map(w=>{
      const nodes=w.skills.map((skill,i)=>'<div class="skill-node '+(mastery(w)[i]?'unlocked':'')+'"><i>'+
        icon(mastery(w)[i]?'check':'lock',16)+'</i><b>'+h(skill)+'</b><small>节点 '+[2,5,8][i]+' · '+(mastery(w)[i]?'已激活':'待修复')+
        '</small><p>'+['使用提示时，在源码中标记待修复行；交互题标亮工作台。','验证错误时重显该题的概念定位，帮助找到失效边界。','普通关卡濒危时每次任务可触发一次保险，自救至 15 HP。'][i]+'</p></div>').join('');
      return '<section class="skill-branch" style="--branch:'+w.accent+'"><h2>'+h(w.title)+' <small>'+h(w.lang)+'</small></h2>'+nodes+'</section>';
    }).join('');
    const mods=E.prize.map(([id,type,name,cost,req])=>{
      const owned=s.owned.includes(id), equipped=s[type]===id;
      return '<div class="mod-row"><div><b>'+h(name)+'</b><small>'+({skin:'终端主题',effect:'战斗反馈',title:'作战称号'}[type])+
        (!owned?' · 修复 '+req+' 节点后可购买':'')+'</small></div>'+
        act(equipped?'装备中':owned?'装备':icon('coin',13)+cost,'equip','secondary compact','equip-'+id,
          'data-value="'+h(id)+'" '+(equipped||(!owned&&(s.credits<cost||E.total(s)<req))?'disabled':''))+'</div>';
    }).join('');
    return '<main class="side-page">'+sideHeader('MASTERY','能力网络',s.title+' · 等级 '+E.level(s)+' · '+s.xp+' XP')+
      '<div class="skills-layout"><div>'+groups+'</div><section class="mods"><div class="panel-bar"><i class="online"></i> 装备站<span class="bar-right">'+s.credits+' 合金币</span></div>'+mods+'</section></div></main>';
  }
  function archiveView() {
    const items=Object.entries(s.errors).filter(([,e])=>archiveFilter==='all'||!e.fixed);
    const timeline=items.length?items.map(([id,e])=>{
      const quest=byId(id);
      if(!quest)return '';
      return '<div class="archive-row"><div><b>'+h(quest.title)+'</b><small>'+h(wFor(quest).title)+' · '+h(kinds[quest.kind])+' · 失误 '+e.count+' 次</small></div>'+
      badge(e.fixed?'已订正':'待训练',!e.fixed)+act('定向训练','practice','secondary compact','train-'+id,'data-value="'+id+'"')+'</div>';
    }).join(''):'<p class="empty">暂无'+(archiveFilter==='all'?'错误记录':'待订正错误')+'。</p>';
    return '<main class="side-page">'+sideHeader('FLIGHT RECORD','作战档案',maxStar()+' / 120 星 · 当前连击 '+s.streak+' · 最高连击 '+s.best)+
      '<div class="archive-layout"><section class="records"><div class="panel-bar"><i class="online"></i> 错题档案<span class="bar-right">'+items.length+' 条记录</span></div>'+
      '<div class="filter">'+act('全部','filter','secondary compact'+(archiveFilter==='all'?' chosen':''),'filter-all','data-value="all"')+
      act('待订正','filter','secondary compact'+(archiveFilter==='open'?' chosen':''),'filter-open','data-value="open"')+'</div>'+
      timeline+'</section><section class="records"><div class="panel-bar"><i class="online"></i> 成就</div>'+
      achievements().map(([name,desc,done,secret])=>'<div class="archive-row achievement '+(done?'achieved':'')+'">'+
        icon(done?'check':secret?'lock':'target',18)+'<div><b>'+h(secret&&!done?'隐藏成就':name)+'</b><small>'+h(secret&&!done?'条件尚未发现':desc)+'</small></div></div>').join('')+
      '</section></div>'+(s.endings?'<div class="free-zone"><h2>自由挑战</h2><p>复演四场完整守卫战，或从地图任意节点进入免伤练习。</p><div>'+
      worlds.map(w=>act(h(w.boss.name),'freeBoss','secondary','free-'+w.id,'data-value="'+w.id+'"')).join('')+'</div></div>':'')+'</main>';
  }
  function settingsView() {
    return '<main class="side-page settings">'+sideHeader('SYSTEM','终端设置','音效、显示与本地存档')+
      '<div class="settings-grid"><section class="records"><div class="panel-bar"><i class="online"></i> 游玩偏好</div>'+
      '<div class="mod-row"><div><b>终端音效</b><small>环境音、交互与战斗</small></div>'+act(s.options.mute?'已静音':'已启用','mute','secondary compact','mute-settings','aria-pressed="'+s.options.mute+'"')+'</div>'+
      '<div class="mod-row"><div><b>减少动效</b><small>系统减少动效设置也会生效</small></div>'+act(s.options.reduced?'已启用':'跟随系统','motion','secondary compact','motion','aria-pressed="'+s.options.reduced+'"')+'</div>'+
      '<div class="mod-row"><div><b>显示模式</b><small>可使用 Esc 退出全屏</small></div>'+act('切换全屏','fullscreen','secondary compact','full-setting')+'</div>'+
      '<div class="settings-keys"><b>键盘</b><p><kbd>Tab</kbd> 选择控件 <kbd>Enter</kbd> 激活</p><p><kbd>←</kbd> <kbd>→</kbd> 选择地图节点 <kbd>Ctrl</kbd> + <kbd>Enter</kbd> 验证</p><p><kbd>Esc</kbd> 返回地图 <kbd>M</kbd> 静音</p></div></section>'+
      '<section class="records"><div class="panel-bar"><i class="online"></i> 本地存档<span class="bar-right">v'+E.VERSION+'</span></div>'+
      '<p class="storage-copy">正式进度和装备会自动写入当前浏览器。未提交的工作台编辑和守卫战中段可重新挑战。移动游戏文件前建议导出存档。</p>'+
      '<div class="settings-buttons">'+act('导出存档','export','secondary','export')+act('导入存档','import','secondary','import')+
      act('恢复备份','restore','secondary','restore')+act('重置存档','armReset','danger','arm')+'</div>'+
      (resetArmed?'<div class="reset-box"><b>重置会清除当前进度与浏览器备份。</b><p>如需保留进度，请先导出。</p>'+
      act('确认清空','reset','danger','confirm-reset')+act('取消','cancelReset','secondary','cancel-reset')+'</div>':'')+
      (settingsMessage?'<p class="settings-message" role="status">'+h(settingsMessage)+'</p>':'')+'</section></div>'+
      act(icon('back')+' 启动画面','intro','text-action settings-back','intro')+'</main>';
  }
  function endingView() {
    return '<main class="chapter-cine ending">'+backdrop('java')+'<div class="cine-shade"></div><section>'+
      '<p class="overline"><span></span> CIVILIZATION ONLINE</p><h1>文明重启</h1>'+
      '<p>名册重新可读，林地归还了记忆。列车穿过敞开的城门，四个世界终于对上了同一个时间。</p>'+
      '<p>核心没有恢复最初的规则。它留下了一项权限，允许下一位工程师继续修改它。</p>'+
      '<div class="ending-stats"><div><b>'+E.bosses(s)+' / 4</b><small>核心签名</small></div><div><b>'+E.total(s)+' / 40</b><small>修复节点</small></div><div><b>'+maxStar()+' / 120</b><small>任务评价</small></div><div><b>LV.'+E.level(s)+'</b><small>'+h(s.title)+'</small></div></div>'+
      '<div class="intro-actions">'+act('进入自由挑战'+icon('arrow'),'archive','primary','freemode')+act('返回地图','map','secondary','map-end')+'</div></section></main>';
  }
  function applyTheme() {
    const w=world();
    document.documentElement.style.setProperty('--accent',w.accent);
    document.documentElement.style.setProperty('--accent-rgb',w.rgb);
    document.documentElement.dataset.skin=s.skin;
    document.documentElement.dataset.reduced=reduce()?'yes':'no';
    A.mute(s.options.mute);
  }
  const views={intro,map:mapView,story:storyView,task:taskView,boss:taskView,skills:skillsView,archive:archiveView,settings:settingsView,ending:endingView};
  function render(focusTarget='') {
    const active=document.activeElement, oldKey=active?.dataset?.key;
    const position=active instanceof HTMLTextAreaElement||active instanceof HTMLInputElement ? active.selectionStart : null;
    const end=position!==null ? active.selectionEnd : null;
    const newScene=scene!==page;
    applyTheme();
    app.innerHTML=(page==='intro'?'':hud())+views[page]()+confirmStatus()+
      (page==='intro'?'':'<footer class="foot"><span><i class="online"></i> ORIGIN LINK</span><span>'+h(s.title)+' · '+(s.streak?'连击 ×'+s.streak:'终端就绪')+'</span><span>LOCAL / v1.0</span></footer>');
    if (newScene) {
      app.querySelector('main')?.classList.add('scene-in'); scene=page; window.scrollTo(0,0);
    }
    for(const canvas of app.querySelectorAll('[data-vista]')) A.paint(canvas,canvas.dataset.vista==='world'?world().id:canvas.dataset.vista);
    if (activeScene()&&run.text) mirrorExpression();
    const key=focusTarget||oldKey;
    if (key) {
      const element=app.querySelector('[data-key="'+CSS.escape(key)+'"]');
      if(element&&!element.disabled) {
        element.focus({preventScroll:true});
        if(position!==null && typeof element.setSelectionRange==='function' && key===oldKey) element.setSelectionRange(position,end);
      } else if (!newScene && oldKey) {
        const fallback=app.querySelector('[data-key="after-task"],[data-key="recover"],[data-key="retry-boss"],[data-key="submit"]');
        fallback?.focus({preventScroll:true});
      }
    }
  }
  function announce(message) { statusLine.textContent = message; }
  function sound(name='tap') { A.sound(name,world().id); }
  function setPage(next) {
    if (next !== 'settings') resetArmed=false;
    if (next === 'map'||next==='intro'||next==='ending') {run=null; battle=null; q=null;}
    page=next;
    render(next==='map'?'node-'+selected:'');
  }
  function goWorld(id) {
    const w=worlds.find(item=>item.id===id);
    if(!w)return;
    s.world=w.id; s.seen[w.id]=true; selected=index(w); save();
    page='map'; run=null; battle=null; q=null;
    sound('warp'); render('world-'+w.id);
  }
  function makeRun(task,practice) {
    q=task;
    run=Object.assign(E.setup(q),{practice,feedback:null,solved:false,shieldUsed:false});
  }
  function startMission(task,practice=false) {
    if (!task || (!practice && (task.phase || !E.open(s,task)))) return;
    battle=null; s.world=task.world;
    selected=task.num ? task.num-1 : 10;
    makeRun(task,practice); page='task';
    if (!practice) {s.seen[task.world]=true;save();}
    sound('warp');
    render(!practice&&s.hp===0?'recover':['fill','function'].includes(q.kind)?'expression':
      q.kind==='predict'?'prediction':q.kind==='debug'?'line-1':'map-back');
  }
  function startBoss(w,practice=false) {
    if ((!practice&&seen(w)!==10)||(practice&&!s.endings))return;
    s.world=w.id; selected=10;
    battle={stage:0,failed:false,defeated:false,effect:'',practice,paid:false};
    makeRun(w.boss.phases[0],practice);
    if (s.hp===0&&!practice) {
      battle.failed=true;
      run.feedback={incomplete:true,message:'生命已耗尽。应急恢复至 65 HP 后可从第一阶段开始。'};
    }
    page='boss';
    sound('warp'); render(battle.failed?'retry-boss':'map-back');
  }
  function submit() {
    if (!activeScene()||!run||run.solved||battle?.failed||(s.hp===0&&!run.practice))return;
    const f=E.judge(q,run);
    run.feedback=f; run.mistake='';
    if (f.incomplete) {render(); announce(f.message); return;}
    const w=world();
    if (f.ok) {
      run.solved=true;
      if (battle) {
        battle.effect='attack';
        if (battle.stage===2) {
          battle.defeated=true;
          battle.paid=E.bossReward(s,w.id,run.practice);
        }
        if (run.practice) E.reward(s,run);
      } else {
        run.payout=E.reward(s,run);
        if (!run.practice && s.seen.recovery) s.seen.returned=true;
      }
      sound(battle?.defeated?'finish':'hit');
    } else {
      const counter=battle?E.counter(w,battle.stage,run):null;
      const damage=counter?.damage??10;
      const former=s.hp;
      E.miss(s,run,damage); f.damage=former-s.hp;
      if (battle) {
        battle.failed=true; battle.effect='retaliate';
        f.counter=w.boss.counters[battle.stage]+' '+counter.detail+' 战斗将从第一阶段重新开始。';
      } else if (!run.practice && !s.hp && mastery(w)[2] && !run.shieldUsed) {
        run.shieldUsed=true; s.hp=15;
        f.shield='保险层已触发，恢复 15 HP。';
      }
      if(mastery(w)[1]) f.message+=' 定位 · '+q.focus;
      sound('wrong');
    }
    save();
    render(f.ok?'after-task':battle?.failed?'retry-boss':s.hp===0&&!run.practice?'recover':'');
    if (f.ok || s.hp===0 || battle?.failed) app.querySelector('.feedback')?.scrollIntoView({behavior:reduce()?'instant':'smooth',block:'nearest'});
    announce(f.ok?q.explain:f.message);
  }
  function retryBoss() {
    if (!battle || !battle.failed) return;
    if (!s.hp&&!battle.practice) {s.hp=65;save();}
    startBoss(world(),battle.practice);
    window.scrollTo(0,0);
  }
  function nextPhase() {
    if (!battle||!run?.solved||battle.defeated||battle.failed)return;
    battle.stage++; battle.effect='';
    makeRun(world().boss.phases[battle.stage],battle.practice);
    render('map-back'); window.scrollTo(0,0);
  }
  function puzzleOp(action,v) {
    if (!activeScene()||!run||run.solved||battle?.failed||(!run.practice&&s.hp===0)) return;
    run.mistake='';
    if (action==='piece' && !run.order.includes(v) && q.pieces?.[v] !== undefined &&
        (!Object.hasOwn(q.dependency||{},v)||run.order.includes(q.dependency[v]))) run.order.push(v);
    if (action==='removePiece') run.order=run.order.filter(n=>n!==v&&q.dependency?.[n]!==v);
    if (action==='algorithm' && q.kind==='algorithm') run.mistake=E.algorithm(q,run,v);
    if (q.kind==='memory' && ['point','write','free','null'].includes(action)) run.mistake=E.memory(q,run,action,v);
    if (action==='undoMemory' && run.history.length) {
      const previous=run.history.pop(); run.cells=previous.cells; run.ptr=previous.ptr;
    }
    if (action==='flagLine'&&q.kind==='debug') run.debugLine=v;
    if (action==='hint') run.hints=Math.min(2,run.hints+1);
    if (action==='resetPuzzle') {
      const {errors,hints,practice,shieldUsed}=run;
      run=Object.assign(E.setup(q),{errors,hints,practice,shieldUsed,feedback:null,solved:false});
    }
    sound();
    const nextPiece = action==='piece' ? q.pieces.findIndex((_,i)=>!run.order.includes(i)&&
      (!Object.hasOwn(q.dependency||{},i)||run.order.includes(q.dependency[i]))) : -1;
    render(action==='piece'?(nextPiece>=0?'piece-'+nextPiece:'submit'):action==='removePiece'?'piece-'+v:
      action==='flagLine'?'expression':'');
  }
  function downloadSave() {
    const blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob), anchor=document.createElement('a');
    anchor.href=url; anchor.download='CODE-ORIGIN-save-v'+E.VERSION+'.json';
    document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    settingsMessage='存档文件已交给浏览器下载。';render('export');
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else throw Error();
    } catch { notice='浏览器未能切换全屏。'; render(); }
  }
  const actions={
    start:()=>{s.seen[s.world]=true; save(); sound('warp');setPage('map');},
    intro:()=>setPage('intro'), map:()=>setPage('map'),
    world:goWorld,
    select:v=>{selected=Math.max(0,Math.min(10,Number(v)));sound();render('node-'+selected);},
    story:()=>setPage('story'),
    enter:()=>selected===10?startBoss(world()):startMission(world().tasks[selected]),
    practice:v=>startMission(byId(v),true),
    nextTask:()=>{const task=world().tasks[q.num]; if(run.solved&&task)startMission(task);},
    nextPhase,retryBoss,submit,
    replayTrace:()=>{if(run?.solved){run.traceCursor=0;render('trace-step');}},
    stepTrace:()=>{if(run?.solved&&run.traceCursor!==undefined){run.traceCursor++;render('trace-step');}},
    showTrace:()=>{if(run?.solved){delete run.traceCursor;render('trace-replay');}},
    recover:()=>{s.hp=65;s.seen.recovery=true;save();startMission(q,run.practice);},
    heal:()=>{s.hp=100;save();notice='营地同步完成，生命已恢复至 100。';sound('hit');render();},
    clearNotice:()=>{notice='';render();},
    skills:()=>setPage('skills'), archive:()=>setPage('archive'), settings:()=>setPage('settings'),
    resume:()=>{if(run)setPage(battle?'boss':'task');},
    filter:v=>{archiveFilter=v;render();}, freeBoss:v=>{const w=worlds.find(w=>w.id===v); if(w)startBoss(w,true);},
    equip:id=>{
      const item=E.prize.find(entry=>entry[0]===id);
      if(!item)return;
      const [,type,,cost,req]=item;
      if(!s.owned.includes(id)){
        if(s.credits<cost||E.total(s)<req)return;
        s.credits-=cost;s.owned.push(id);
      }
      s[type]=id; save(); sound('hit'); render();
    },
    ending:()=>{
      if(E.bosses(s)!==4)return;
      s.endings=true;save();sound('finish');setPage('ending');
    },
    mute:()=>{s.options.mute=!s.options.mute;save();render();if(!s.options.mute)sound();},
    motion:()=>{s.options.reduced=!s.options.reduced;save();render();},
    fullscreen,
    export:downloadSave, import:()=>importFile.click(),
    restore:()=>{
      try {const raw=storage.getItem(E.BACKUP); if(!raw)throw Error('当前没有可恢复的备份。');
        s=E.validate(JSON.parse(raw),worlds);selected=index(world());run=null;battle=null;q=null;
        settingsMessage='已恢复上一次有效存档。';save(true);
      } catch(e){settingsMessage=e.message||'无法读取备份。';}
      render('restore');
    },
    armReset:()=>{resetArmed=true;render('cancel-reset');},
    cancelReset:()=>{resetArmed=false;render('arm');},
    reset:()=>{
      if(!resetArmed)return;
      s=E.fresh(); selected=0; run=null; battle=null; q=null;
      resetArmed=false; notice=''; save(true);
      settingsMessage='存档已重置。';render();
    }
  };
  app.addEventListener('click',event=>{
    const b=event.target.closest('[data-action]');
    if(!b||b.disabled)return;
    const action=b.dataset.action,v=b.dataset.value;
    if (Object.hasOwn(actions,action)) actions[action](v);
    else puzzleOp(action,Number(v));
  });
  app.addEventListener('input',event=>{
    const el=event.target;
    if (!run||run.solved||!['expression','prediction'].includes(el.id))return;
    run.text=el.value;
    if (el.id==='expression') mirrorExpression();
  });
  app.addEventListener('scroll',event=>{
    const el=event.target;
    if(el.id==='expression') {
      const mirror=document.querySelector('#editor-mirror');
      mirror.scrollTop=el.scrollTop; mirror.scrollLeft=el.scrollLeft;
    }
  },true);
  importFile.addEventListener('change',async()=>{
    const file=importFile.files[0];
    if(!file)return;
    try {
      if(file.size>200000)throw Error('存档超过 200 KB。');
      s=E.validate(JSON.parse(await file.text()),worlds);selected=index(world());run=null;battle=null;q=null;
      settingsMessage='导入成功，当前进度已切换至这份存档。'; save();
    } catch(e){settingsMessage='导入失败。'+e.message;}
    importFile.value=''; render('import');
  });
  document.addEventListener('keydown',event=>{
    if (event.repeat || event.isComposing) return;
    const target=event.target;
    const typing=target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
    if (event.key==='Escape') {
      if(document.fullscreenElement||page==='intro') return;
      event.preventDefault();setPage('map');return;
    }
    if (event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&activeScene()) {
      event.preventDefault();submit();return;
    }
    if (typing) return;
    if (event.key.toLowerCase()==='m'&&!event.altKey&&!event.ctrlKey&&!event.metaKey) actions.mute();
    if (event.key==='Enter'&&page==='intro'&&target.tagName!=='BUTTON') {event.preventDefault();actions.start();}
    if (page==='map'&&['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault(); actions.select(selected+(event.key==='ArrowLeft'?-1:1));
    }
  });
  motion.addEventListener('change',applyTheme);
  render();
})();
