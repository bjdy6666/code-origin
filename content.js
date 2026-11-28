/* Mission scripts and native-language reference cases. */
(() => {
  'use strict';
  const make = (kind,title,task,lesson,focus,explain,data) => ({kind,title,task,lesson,focus,explain,...data});
  const predict = (title,task,lesson,focus,explain,code,answer,trace,defs='') =>
    make('predict',title,task,lesson,focus,explain,{code,answer,trace,defs});
  const expr = (kind,title,task,lesson,focus,explain,code,answer,cases,vars,sample=null) =>
    make(kind,title,task,lesson,focus,explain,{code,answer,cases,vars,sample});
  const order = (kind,title,task,lesson,focus,explain,pieces,answer,code='',native=null,trace=null) =>
    make(kind,title,task,lesson,focus,explain,{pieces,answer,code,native,trace});
  const mem = (title,task,lesson,focus,explain,cells,ptr,values,goal,actions,code,native) =>
    make('memory',title,task,lesson,focus,explain,{cells,ptr,values,goal,actions,code,native});
  const alg = (title,task,lesson,focus,explain,rule,array,target,code,native) =>
    make('algorithm',title,task,lesson,focus,explain,{rule,array,target,code,native});
  const cell = (name,addr,value,{writable=true,heap=false,addressable=true}={}) => ({name,addr,value,writable,heap,addressable});
  const native = (code,out,defs='') => ({code,out,defs});
  const cNum = (x, expected) => [{n:x}, expected];
  const pyNum = (x, expected) => [{x}, expected];

  const c = [
    predict('电压复位','恢复升压站的读数。写出终端会输出的电压。','变量是一格带名字的存储空间。= 把右侧算出的结果写进左侧。','两次赋值后 v 各是多少？','v 从 4 变为 7，随后打印 7。',
      'int v = 4;\nv = v + 3;\nprintf("%d\\n", v);','7',['v = 4','v = 4 + 3 → 7','stdout ← 7']),
    expr('fill','低温闸门','温度低于 5 时打开闸门。补全 if 条件。','比较运算产生真或假。C 的 if 把 0 当假，把非零值当真。','5 度是边界。此时必须关门。','t < 5 仅在严格低于阈值时成立。',
      'if (◇) {\n    gate = 1;\n}', 't < 5', [[{t:2},1],[{t:5},0],[{t:7},0],[{t:-4},1],[{t:4},1],[{t:6},0]],'t · int',
      't - 5 < 0'),
    order('order','脉冲泵站','修复程序。泵站必须只发送 0、1、2 三次脉冲。','for 的三个部分依次是初始化、继续迭代的条件和迭代后的步进。','先打开 for 循环的语法块，再发送信号，最后关上块。','i 从 0 开始，条件 i < 3 排除了 3。',
      ['    printf("%d\\n", i);','}','for (int i = 0; i < 3; i++) {'],[2,0,1],'',native('for (int i=0; i<3; i++) printf("%d\\n", i);','0 1 2')),
    expr('debug','轨道越界','修复扫描上限。遍历索引 0 到 len - 1。','长度为 len 的数组下标范围是 [0, len)。负下标和 len 都不在范围内。','i 等于 len 的时候，循环必须停止。','严格上界同时覆盖空序列和最后一个有效下标。',
      'int a[] = { 6, 4, 8 };\nint len = sizeof a / sizeof a[0];\nfor (int i = 0; ◇; i++) {\n    printf("%d\\n", a[i]);\n}','i < len',[[{i:0,len:3},1],[{i:2,len:3},1],[{i:3,len:3},0],[{i:0,len:0},0],[{i:4,len:3},0],[{i:0,len:1},1],[{i:1,len:1},0]],'i、len · int','len > i'),
    predict('静默终止符','读取标识牌在内存里的实际字节数。','字符串以空字符 \\0 结尾。数组本身也会存储该字符。','数一数可见字符，再加上终止符。','四个字母后还有一个空字符，因此整个数组占五个 char。',
      'char tag[] = "CORE";\nprintf("%zu\\n", sizeof tag);','5',['tag[0..3] = C O R E','tag[4] = \\0','sizeof tag → 5']),
    expr('function','电荷换算','完成 boost(n)。返回输入电荷的两倍，再加 1。','函数把参数映射到结果。return 会把结果交给调用者。','先放大 n，再增加固定偏移。','2 * n + 1 对零、正数和负数都应用同一换算。',
      'int boost(int n) {\n    return ◇;\n}','2*n+1',[cNum(0,1),cNum(2,5),cNum(-3,-5),cNum(17,35),cNum(-10,-19)],'n · int','n+n+1'),
    mem('地址桥接','让 p 指向 B，并把 B 写为 9。保留 A 的值。','&x 取得 x 的地址。p 存储一个地址；*p 访问该地址上的数据。','先重定向 p，再通过 *p 写入。','改变 p 不会移动数据。写入 *p 只修改 p 当前指向的 B。',
      [cell('A','0x10',3),cell('B','0x14',5),cell('ROM','0x18',2,{writable:false})],0,[0,9],
      {values:[3,9,2],ptr:1},[['point',1],['write',9]],
      'int A = 3, B = 5;\nint *p = &A;',
      native('int A=3,B=5; int *p=&A; p=&B; *p=9; printf("%d %d %d\\n", A,B,p==&B);','3 9 1')),
    predict('装甲构件','计算装甲加电后的读数。','结构体可把多个字段保存在一个值中。拿到结构体指针后，可以用 -> 访问字段。','p->shield 与 unit.shield 指向同一个字段。','用指针修改 shield 后，原结构体中的 shield 也变为 6。',
      'struct Unit { int hp; int shield; };\nstruct Unit unit = {10, 2};\nstruct Unit *p = &unit;\np->shield += 4;\nprintf("%d %d\\n", unit.hp, unit.shield);','10 6',['unit = { hp:10, shield:2 }','p → unit','shield ← 6','stdout ← 10 6']),
    mem('堆区清理','释放缓存 BUF，并将 p 置空。保持仪表数据不变。','malloc 在堆上申请空间。free 归还空间；指针变量本身需要手动置空。','先归还 BUF，再切断地址引用。','free(p) 后 p 原来的地址不能再解引用。置空后可在后续操作前判断 p。',
      [cell('仪表','0x20',8),cell('BUF','0x80',13,{heap:true})],1,[],{values:[8,null],ptr:-1,freed:1},[['free'],['null']],
      'int *p = malloc(sizeof *p);\nif (p != NULL) { *p = 13; }',
      native('int meter=8; int *p=malloc(sizeof *p); if(!p) return 2; *p=13; free(p); p=NULL; printf("%d %d\\n",meter,p==NULL);','8 1')),
    alg('矿道阵列','只交换相邻的逆序元素，把整列矿车按读数升序排列。','局部交换会消除一对逆序关系。重复比较与交换就能整理整个数组。','任选一对相邻的左大右小的数，再重复。','每次合法交换减少一个逆序。全部邻居满足左值 ≤ 右值时数组整体有序。',
      'sort',[7,2,5,1,4,3],null,
      'if (a[i] > a[i+1]) {\n    int t = a[i];\n    a[i] = a[i+1];\n    a[i+1] = t;\n}',
      native('int a[]={7,2,5,1,4,3}; for(int k=5;k>0;k--) for(int i=0;i<k;i++) if(a[i]>a[i+1]){int t=a[i];a[i]=a[i+1];a[i+1]=t;} for(int i=0;i<6;i++) printf("%d ",a[i]);','1 2 3 4 5 7'))
  ];
  const cb = [
    mem('定位伪地址','把 p 从损坏指针改接到耦合器 COIL，并写入 12。','NULL 没有关联有效对象。先给 p 一个可写对象的地址。','COIL 可写。晶片只读。','这次攻击必须通过指向 COIL 的有效指针送出。',
      [cell('ROM','0x00',31,{writable:false}),cell('COIL','0x40',2),cell('FUSE','0x44',8)],-1,[12,8],{values:[31,12,8],ptr:1},[['point',1],['write',12]],
      'int *p = NULL;\nint COIL = 2, FUSE = 8;',
      native('int coil=2,fuse=8; int *p=NULL; p=&coil; *p=12; printf("%d %d\\n",coil,fuse);','12 8')),
    expr('debug','切断越界光束','数组有 n 格。只有安全索引才允许读取。','检查下界和上界。&& 要求左右两边都成立。','负索引和 n 本身都必须被排除。','i >= 0 && i < n 拦住两侧的越界请求。',
      'int read_or_zero(const int *buffer, int n, int i) {\n    if (◇) {\n        return buffer[i];\n    }\n    return 0;\n}', 'i >= 0 && i < n',
      [[{i:-1,n:4},0],[{i:0,n:4},1],[{i:3,n:4},1],[{i:4,n:4},0],[{i:0,n:0},0],[{i:7,n:4},0],[{i:-3,n:0},0]],'i、n · int','0 <= i && n > i'),
    mem('回收虚空核心','解除外层缓存的所有权。释放 CORE，清空 p，并保留备用阵列。','释放前要定位正确的堆块。释放后要避免再次使用原指针。','p 当前指向备用阵列。先换到 CORE。','仅 CORE 被归还，备用阵列保持可用。p 置空后不会指向已释放区。',
      [cell('备用','0x54',6),cell('CORE','0xA0',17,{heap:true}),cell('门禁','0xB0',7,{writable:false})],
      0,[],{values:[6,null,7],ptr:-1,freed:1},[['point',1],['free'],['null']],
      'int aux = 6;\nint *core = malloc(sizeof *core);\nint *p = &aux;',
      native('int aux=6; int *core=malloc(sizeof *core); if(!core) return 2; int *p=&aux; p=core; free(p); p=NULL; printf("%d %d\\n",aux,p==NULL);','6 1'))
  ];

  const python = [
    predict('晨芽变量','读出培育台当前的种子总数。','Python 的变量可通过赋值绑定到值。整数相加得到新的整数。','seed 经历一次增加。','seed 绑定到 4 + 2 的结果 6。',
      'seed = 4\nseed = seed + 2\nprint(seed)','6',['seed ← 4','seed ← 6','stdout ← 6']),
    order('order','苔原继电器','组装三行程序。湿度达到阈值时输出 GROW。','冒号引入代码块，缩进说明哪一行受条件控制。','先赋值，再检查变量；缩进的 print 属于 if。','7 满足 water >= 5，缩进块执行一次。',
      ['    print("GROW")','water = 7','if water >= 5:'],[1,2,0],'',native('water = 7\nif water >= 5:\n    print("GROW")','GROW')),
    predict('末端果实','从列表里取出最后一个读数。','列表从零开始索引；-1 代表最后一个元素。','列表尾部的数是多少？','pod[-1] 是最后一个元素 11。',
      'pod = [3, 7, 11]\nprint(pod[-1])','11',['pod[0]=3 · pod[1]=7 · pod[2]=11','pod[-1] → pod[2]','stdout ← 11']),
    predict('树冠名册','更新孢子的字典条目。预测 moss 和 fern 的读数。','字典把键映射到值。d.get(k, fallback) 在键不存在时返回备用值。','moss 被覆盖；fern 键缺失。','moss 更新为 8。字典没有 fern，因此 get 返回 0。',
      'bed = {"moss": 4}\nbed["moss"] += 4\nprint(bed["moss"], bed.get("fern", 0))','8 0',['bed["moss"] ← 4','moss ← 8','fern 缺失 → 0','stdout ← 8 0']),
    expr('fill','孢子配额','仅为 2 至 6 粒（包括两端）开启喷头。','条件可用 a <= x <= b 表示闭区间，也可以用 and 连接两次比较。','检查两个端点以及区间外的 1 和 7。','闭区间包含 2 和 6。',
      'if ◇:\n    spray()', '2 <= x <= 6', [pyNum(1,false),pyNum(2,true),pyNum(5,true),pyNum(6,true),pyNum(7,false),pyNum(-2,false)],'x · int','x >= 2 and x <= 6'),
    expr('function','成对分拣','编写 pairs(x)，返回 x 粒种子可凑出的完整对数。','// 表示向下取整除法。用普通除号时 Python 会得到浮点数。','余下的一粒不能构成新的一对。','x // 2 舍去不足一对的种子。',
      'def pairs(x):\n    return ◇', 'x // 2', [pyNum(0,0),pyNum(1,0),pyNum(2,1),pyNum(9,4),pyNum(16,8),pyNum(25,12)],'x · 非负 int','(x - x % 2) // 2'),
    order('order','腐蚀样本','组装容错读取器。遇到无效整数时输出 BAD。','try 中的语句可能引发异常。except 只处理所列类型。','把转换放进 try。把应对策略放进 except ValueError。','int("fern") 抛出 ValueError，由对应处理器输出 BAD。',
      ['    print("BAD")','except ValueError:','    print(int(sample))','try:'],[3,2,1,0],'sample = "fern"',
      native('sample = "fern"\ntry:\n    print(int(sample))\nexcept ValueError:\n    print("BAD")','BAD')),
    predict('树灵实例','追踪两个树灵各自存储的脉冲数。','self 表示接收方法调用的对象。实例字段属于具体实例。','a.ping() 只修改 a 内的字段。','a 的计数递增一次，b 保留初始的 0。',
      'class Spirit:\n    def __init__(self):\n        self.n = 0\n    def ping(self):\n        self.n += 1\na, b = Spirit(), Spirit()\na.ping()\nprint(a.n, b.n)','1 0',['a.n ← 0 · b.n ← 0','a.ping() → a.n = 1','输出 a.n、b.n']),
    alg('根系监听','只探测当前闭区间的中点，在已排序的根系中定位值 29。','有序序列上，二分查找比较中点，每一步排除一半不可能的位置。','mid = lo + (hi - lo) // 2。读数比目标小时保留右半。','25 < 29 后缩到右边；35 > 29 后收回左边，随后探测 29。',
      'binary',[3,7,11,18,25,29,35,41,63],29,
      'mid = lo + (hi - lo) // 2\nif a[mid] < goal:\n    lo = mid + 1\nelif a[mid] > goal:\n    hi = mid - 1',
      native('a=[3,7,11,18,25,29,35,41,63]\nlo,hi=0,len(a)-1\nwhile lo<=hi:\n    mid=lo+(hi-lo)//2\n    print(mid)\n    if a[mid]<29: lo=mid+1\n    elif a[mid]>29: hi=mid-1\n    else: break','4 6 5')),
    expr('function','林地校验','返回两个读数中较大的一个。输入只包含非负整数。','Python 的条件表达式是「真值 if 条件 else 假值」。整个表达式产生一个结果。','在严格大于时取较大的读数，平手可以取任意一个。','a > b 时返回 a，否则返回 b。平手时两种结果相同。',
      'def stronger(a, b):\n    return ◇','a if a > b else b',
      [[{a:6,b:2},6],[{a:1,b:5},5],[{a:0,b:0},0],[{a:7,b:7},7],[{a:0,b:1},1],[{a:8,b:0},8],[{a:1,b:100},100]],'a、b · 非负 int','a >= b and a or b')
  ];
  const pyb = [
    alg('搜寻主神经','九头蛇将感应点埋在有序根系里。用二分探测找到 47。','每步先找当前中点，通过大小关系决定下一段区间。','从索引 4 开始。目标比该读数大。','比较次序为索引 4、6。根系失去相互定位能力。',
      'binary',[2,9,15,19,28,34,47,50,71],47,'mid = lo + (hi - lo) // 2',
      native('a=[2,9,15,19,28,34,47,50,71]\nlo,hi=0,len(a)-1\nwhile lo<=hi:\n    mid=lo+(hi-lo)//2\n    print(mid)\n    if a[mid]<47: lo=mid+1\n    elif a[mid]>47: hi=mid-1\n    else: break','4 6')),
    order('order','隔离腐蚀样本','让损坏输入触发安全回退。组装 parse，捕获转换错误。','函数体需要整体缩进。except 与 try 同一层。','try 和 except 都缩进四格，两个 return 再缩进四格。','非法整数文本触发 ValueError，函数随后交回 -1。',
      ['    except ValueError:','        return -1','def parse(raw):','        return int(raw)','    try:'],[2,4,3,0,1],
      'raw = "venom"',native('def parse(raw):\n    try:\n        return int(raw)\n    except ValueError:\n        return -1\nprint(parse("venom"), parse("9"))','-1 9')),
    expr('function','封闭再生区','函数返回 True，仅当活跃头数在 1 到 3 之间，且冷却剩余时间为 0。','多条件可组合成谓词。先确定各条件，再将它们用 and 串联。','要同时检查头数的两端与冷却时间。','头数和冷却三个条件必须全部成立才能封闭。',
      'def seal(heads, cooldown):\n    return ◇','1 <= heads <= 3 and cooldown == 0',
      [[{heads:0,cooldown:0},false],[{heads:1,cooldown:0},true],[{heads:3,cooldown:0},true],[{heads:4,cooldown:0},false],[{heads:2,cooldown:1},false],[{heads:2,cooldown:0},true],[{heads:4,cooldown:1},false]],
      'heads、cooldown · 非负 int','heads > 0 and heads < 4 and not cooldown')
  ];

  const js = [
    predict('霓虹作用域','恢复双层招牌信号。预测两行读数。','let 的作用域是所在代码块。内层同名变量会遮住外层变量。','花括号内的读数来自内层 let。','先输出内层 8，再输出外层 3。',
      'let n = 3;\n{\n  let n = 8;\n  console.log(n);\n}\nconsole.log(n);','8 3',['外部 n ← 3','进入块：内部 n ← 8','输出 8','离开块后输出 3']),
    expr('fill','信号尾包','补全数组索引，取得任意非空信号流最后一个包。','数组长度是元素数目。首个下标是 0。','length 比最后一个下标大 1。','a[a.length - 1] 能取得任意非空数组的尾包。',
      'const packet = a[◇];','a.length - 1',[[{a:[7]},0],[{a:[1,3,8]},2],[{a:[0,0]},1],[{a:[1,2,3,4,5]},4]],'a · 非空数组','(a.length)-(1)'),
    predict('终端身份','找出角色引用在两次写入之间的变化。','对象赋值可让两个变量保存同一个对象的引用。通过任一引用改属性都会影响该对象。','b 和 a 引用同一终端。','b.active = false 后，经 a 读取同一属性会看到 false。',
      'const a = { active: true };\nconst b = a;\nb.active = false;\nconsole.log(a.active);','false',['a → 对象 #1','b → 对象 #1','对象 #1.active ← false','输出 false']),
    expr('function','脉冲归零','实现 wrap(x)，返回非负序号除以 4 的余数。','% 返回余数。题目限定非负整数，结果会在 0 至 3 之间。','4 和 8 都应回到第一格。','用 x % 4 周期性地得到 0、1、2、3。',
      'function wrap(x) {\n  return ◇;\n}','x % 4',[pyNum(0,0),pyNum(3,3),pyNum(4,0),pyNum(17,1),pyNum(10,2),pyNum(19,3)],'x · 非负整数','x % (2 + 2)'),
    order('order','记忆货梯','重组闭包。make(4) 返回能给输入加 4 的函数。','闭包可以访问它声明时所在的词法环境。内部函数离开 make 后仍然能读 offset。','先打开 make 定义，在里面返回箭头函数，再调用。','add4 捕获 offset 为 4。add4(6) 得到 10。',
      ['console.log(add4(6));','  return x => x + offset;','const add4 = make(4);','function make(offset) {','}'],
      [3,1,4,2,0],'',native('function make(offset){return x=>x+offset;}\nconst add4=make(4);\nconsole.log(add4(6));','10')),
    order('event','路口调度','依照事件循环，把三个信号移入执行轨。','当前脚本的同步语句先运行，随后清空微任务，再取下一项计时器任务。','先执行同步输出；Promise 回调进微队列，setTimeout 回调是后续任务。','SYNC 在脚本内发出。脚本结束后，MICRO 先于 TIMER。',
      ['TIMER · 定时器任务','SYNC · 当前脚本','MICRO · Promise 回调'],[1,2,0],
      'setTimeout(() => console.log("TIMER"), 0);\nPromise.resolve().then(() => console.log("MICRO"));\nconsole.log("SYNC");',
      native('setTimeout(()=>console.log("TIMER"),0);\nPromise.resolve().then(()=>console.log("MICRO"));\nconsole.log("SYNC");','SYNC MICRO TIMER')),
    order('event','微队列换乘','按次序触发 S、A、B、C。C 是在 A 内部入队的新微任务。','微任务遵循队列顺序。运行 A 时加入的 C 排在已入队的 B 后。','当 A 开始时，B 已经等在队列里。','S 完成后先执行 A，A 将 C 放到 B 后面，最终输出 S A B C。',
      ['C · A 新增','A · 微任务','S · 主线程','B · 微任务'],[2,1,3,0],
      'queueMicrotask(() => {\n  console.log("A");\n  queueMicrotask(() => console.log("C"));\n});\nqueueMicrotask(() => console.log("B"));\nconsole.log("S");',
      native('queueMicrotask(()=>{console.log("A");queueMicrotask(()=>console.log("C"));});\nqueueMicrotask(()=>console.log("B"));\nconsole.log("S");','S A B C')),
    predict('接续回声','两段 Promise 回调依次运行。预测终端打印的数。','then 回调的返回值会成为后续 Promise 的兑现值。','第一段返回 3+2，第二段接到这个结果。','第一个回调返回 5。第二个回调打印 5。',
      'Promise.resolve(3)\n  .then(n => n + 2)\n  .then(n => console.log(n));','5',['兑现值 = 3','回调 #1 → 5','回调 #2 收到 5','stdout ← 5']),
    order('event','等待线回路','在时间轴上重放 await 前后与主脚本的信号。','async 函数调用后先执行到 await。其余部分在等待值可用后续跑。','PRE 在 await 前。POST 要等当前同步代码结束。','PRE 立即输出，接着主脚本输出 MAIN，恢复执行时输出 POST。',
      ['POST · 等待后','MAIN · 主脚本','PRE · 等待前'],[2,1,0],
      'async function send() {\n  console.log("PRE");\n  await 0;\n  console.log("POST");\n}\nsend();\nconsole.log("MAIN");',
      native('async function send(){console.log("PRE");await 0;console.log("POST");}\nsend();\nconsole.log("MAIN");','PRE MAIN POST')),
    expr('debug','双路门禁','为数组读取校验索引。i 是整数，a 可为空。','&& 短路。i 在合法范围时两个比较同时为真。','0 是合法起点。a.length 刚好越过最末格。','下界防止负位置，上界防止访问不存在的包。',
      'function dispatch(a, i) {\n  if (◇) {\n    console.log(a[i]);\n  }\n}', 'i >= 0 && i < a.length',
      [[{i:-1,a:[7]},false],[{i:0,a:[7]},true],[{i:1,a:[7]},false],[{i:0,a:[]},false],[{i:2,a:[3,4,5]},true],[{i:3,a:[3,4,5]},false]],'i · 整数，a · 数组','0 <= i && a.length > i')
  ];
  const jsb = [
    order('event','中断谱线','同步、await、Promise 与计时器同时争夺信道。按顺序释放数据包。','调用 async 会运行到 await。这里 await 0 的恢复工作先于随后注册的 Promise 回调入队。','A 主动挂起，S 输出后再读微队列。','A、S 都属于初始调用栈。微任务恢复 B 后运行 C，最后是计时器 T。',
      ['T · 计时器','B · await 恢复','S · 主脚本','C · Promise','A · async 入口'],[4,2,1,3,0],
      'async function pulse() {\n  console.log("A"); await 0;\n  console.log("B");\n}\npulse();\nPromise.resolve().then(() => console.log("C"));\nsetTimeout(() => console.log("T"), 0);\nconsole.log("S");',
      native('async function pulse(){console.log("A");await 0;console.log("B");}\npulse();\nPromise.resolve().then(()=>console.log("C"));\nsetTimeout(()=>console.log("T"),0);\nconsole.log("S");','A S B C T')),
    predict('双影闭包','预测两个闭包的三次回声，识别真正的幻影。','每次调用工厂函数会创建自己的 n。两个内部函数可以各自捕获一份状态。','只对 a 调用了两次。b 从另一份初值递增。','a 依次得到 1 与 2，b 第一次得到 1。',
      'function make() {\n  let n = 0;\n  return () => ++n;\n}\nconst a = make(), b = make();\nconsole.log(a(), a(), b());','1 2 1',
      ['创建 A.n = 0 与 B.n = 0','a() → A.n = 1','a() → A.n = 2','b() → B.n = 1']),
    order('event','熄灭分裂时钟','排列两个计时器和首个计时器内部投递的微任务。','一次计时器回调结束后，微任务会在下一计时器回调前执行。本题的两个计时器按注册先后就绪。','U 是 T1 执行时投递的，它先于下一个任务 T2。','先同步 S，然后 T1，清空 U，再运行 T2。',
      ['T2 · 第二计时器','S · 初始化','U · T1 新增','T1 · 第一计时器'],[1,3,2,0],
      'setTimeout(() => {\n  console.log("T1");\n  queueMicrotask(() => console.log("U"));\n}, 0);\nsetTimeout(() => console.log("T2"), 0);\nconsole.log("S");',
      native('setTimeout(()=>{console.log("T1");queueMicrotask(()=>console.log("U"));},0);\nsetTimeout(()=>console.log("T2"),0);\nconsole.log("S");','S T1 U T2'))
  ];

  js[4].orders = [[3,1,4,2,0],[2,3,1,4,0],[2,0,3,1,4]];
  js[5].lanes = ['timer','sync','micro'];
  js[6].lanes = ['micro','micro','sync','micro'];
  js[6].dependency = {0:1};
  js[8].lanes = ['micro','sync','sync'];
  jsb[0].lanes = ['timer','micro','sync','micro','sync'];
  jsb[2].lanes = ['timer','sync','micro','timer'];
  jsb[2].dependency = {2:3};

  const java = [
    predict('钟塔配额','计算塔钟每个整周期的配额。','Java 使用静态类型。两个 int 做除法时，结果截断到整数，朝零取整。','除法左右两侧都是 int。','7 / 2 得到 int 3，整数除法舍掉 0.5。',
      'int total = 7;\nint slots = 2;\nSystem.out.println(total / slots);','3',['total:int = 7','slots:int = 2','7 / 2 → 3']),
    order('order','铸造守卫','组装舱内指令。执行一次，创建守卫并输出状态。','对象由 new 构造。局部变量必须先声明、初始化，然后才能用来取字段。','开块，实例化，读取属性，关块。','new Guard() 调用默认构造器，字段 light 在对象初始化时设为 7。',
      ['    System.out.println(g.light);','}','do {','    Guard g = new Guard();'],[2,3,0,1],
      'static class Guard { int light = 7; }',native('do {\n    Guard g = new Guard();\n    System.out.println(g.light);\n} while (false);','7','static class Guard { int light = 7; }')),
    expr('fill','先检再读','装配保护条件。只读数组有效位置。','Java 数组的 length 是长度属性。&& 的右操作数在左侧为真时才会求值。','同时验证非负和严格小于长度。','合规范围是 0 到 data.length - 1。两个边界缺一不可。',
      'if (◇) {\n    return data[i];\n}', 'i >= 0 && i < data.length',
      [[{i:-1,data:[1]},false],[{i:0,data:[1]},true],[{i:1,data:[1]},false],[{i:2,data:[1,2,3]},true],[{i:0,data:[]},false],[{i:3,data:[1,2,3]},false]],
      'i · int，data · int[]','data.length > i && 0 <= i'),
    expr('function','封装能量槽','完成 charge(amount, cap)，返回限制在 0 到 cap 之间的入槽值。cap ≥ 0。','封装把内部状态藏在方法后。三元表达式 condition ? yes : no 可按条件返回一个值。','先拦负值，再拦高于 cap 的输入。','低于 0 取 0，高于 cap 取 cap，其余保留原值。',
      'static int charge(int amount, int cap) {\n    return ◇;\n}',
      'amount < 0 ? 0 : (amount > cap ? cap : amount)',
      [[{amount:-1,cap:8},0],[{amount:0,cap:8},0],[{amount:5,cap:8},5],[{amount:8,cap:8},8],[{amount:9,cap:8},8],[{amount:6,cap:0},0],[{amount:16,cap:2},2]],
      'amount、cap · int','amount > cap ? cap : (amount >= 0 ? amount : 0)'),
    predict('皇庭谱系','叠加子类装甲。预测总装甲厚度。','extends 建立继承关系。super.m() 可显式调用父类的实现。','父类返回 4，子类加 3。','Elite.plate() 调用父类版本后返回 7。',
      'System.out.println(new Elite().plate());','7',['Elite.plate() 开始','super.plate() → 4','4 + 3 → 7'],
      'static class Guard { int plate() { return 4; } }\nstatic class Elite extends Guard {\n    @Override int plate() { return super.plate() + 3; }\n}'),
    predict('镜面换岗','同一静态类型的两台机器上报不同信号。预测读数。','实例方法重写由运行时对象类型决定。引用的静态类型用来做编译期检查。','b 声明为 Guard，但对象由 new Elite() 构造。','a.on() 调用 Guard 的实现，b.on() 调用 Elite 的重写。',
      'Guard a = new Guard();\nGuard b = new Elite();\nSystem.out.println(a.on() + " " + b.on());','1 9',
      ['a → Guard','b → Elite','Guard.on() → 1','Elite.on() → 9'],
      'static class Guard { int on() { return 1; } }\nstatic class Elite extends Guard { @Override int on() { return 9; } }'),
    order('order','接口协议','按声明顺序定义 Signal 协议与实现，随后连接一个信号实例。','implements 表示类实现接口。Java 接口的普通抽象方法是 public，实现时也需 public。','先组装接口，再组装类，最后创建连接。','Pulse 提供了接口要求的 public id() 方法。Signal 引用可接收 Pulse 对象。',
      ['final class Pulse implements Signal {','    public int id() { return 4; }','interface Signal { int id(); }','Signal link = new Pulse();','}'],
      [2,0,1,4,3],'',
      native('interface Signal { int id(); }\nfinal class Pulse implements Signal { public int id() { return 4; } }\nSignal link = new Pulse();\nSystem.out.println(link.id());','4')),
    order('order','异常仲裁','组装仲裁器，遇到无法解析的许可编号时发出 FALLBACK。','catch 接收匹配类型。Integer.parseInt 遇到非法文本就抛出 NumberFormatException。','先尝试解析，再捕获明确的异常类型。','异常使 try 块提前结束，控制跳转到匹配的 catch。',
      ['} catch (NumberFormatException ex) {','    System.out.println("FALLBACK");','    System.out.println(Integer.parseInt(raw));','try {','}'],
      [3,2,0,1,4],'String raw = "LOCK";',native('String raw="LOCK";\ntry { System.out.println(Integer.parseInt(raw)); } catch(NumberFormatException ex) { System.out.println("FALLBACK"); }','FALLBACK')),
    predict('集合档案馆','更新两条记录。预测 List 的首个值与元素总量。','List 维护元素顺序。set 替换已有位置；add 添加元素，长度用 size()。','set(0,9) 只替换，不增加长度。','首项更新为 9，三个元素仍是三项。',
      'List<Integer> ids = new ArrayList<>(Arrays.asList(1, 2));\nids.add(7);\nids.set(0, 9);\nSystem.out.println(ids.get(0) + " " + ids.size());',
      '9 3',['[1, 2]','add(7) → [1, 2, 7]','set(0, 9) → [9, 2, 7]','get(0) → 9 · size() → 3']),
    expr('debug','核心权限窗','修复授权逻辑。许可有效且能量阈值达到 5 时准入。','boolean 与 int 是不同类型。用 && 把布尔变量和比较结果相与。','grant 本身是 boolean。阈值允许刚好等于 5。','只有 grant 为 true 且 charge ≥ 5 时表达式才为 true。',
      'static boolean admit(boolean grant, int charge) {\n    boolean allowed = ◇;\n    return allowed;\n}','grant && charge >= 5',
      [[{grant:true,charge:0},false],[{grant:true,charge:5},true],[{grant:false,charge:8},false],[{grant:false,charge:4},false],[{grant:true,charge:6},true],[{grant:true,charge:4},false]],
      'grant · boolean，charge · int','charge > 4 && grant')
  ];
  java[1].pieces[1] = '} while (false);';
  java[6].orders = [[2,0,1,4,3]];

  const jb = [
    predict('代理巡航','护盾启用了同一接口的两种实现。预测组合信号。','接口引用可以指向不同实现，调用时执行对象类的实例方法。','分别跟踪 Gate 和 Crown 的 power()。','Gate 返回 2，Crown 返回 8，相加之后破开类型护盾。',
      'Node a = new Gate();\nNode b = new Crown();\nSystem.out.println(a.power() + b.power());','10',
      ['a:Node → Gate','b:Node → Crown','Gate.power() = 2 · Crown.power() = 8','输出 10'],
      'interface Node { int power(); }\nstatic class Gate implements Node { public int power() { return 2; } }\nstatic class Crown implements Node { public int power() { return 8; } }'),
    order('order','逆转仲裁层','组装安全解析。遇到异常时还要执行最终清理，预期打印 SAFE、CLOSE。','finally 在 try/catch 离开时执行，可用于保证清理动作。','将 CLOSE 排入 finally；SAFE 只放进对应 catch。','解析失败后先处理异常，再执行 finally 固定动作。',
      ['    System.out.println("CLOSE");','try {','} catch (NumberFormatException ex) {','    System.out.println("SAFE");','} finally {','    System.out.println(Integer.parseInt("VOID"));','}'],
      [1,5,2,3,4,0,6],'',
      native('try { System.out.println(Integer.parseInt("VOID")); } catch(NumberFormatException ex) { System.out.println("SAFE"); } finally { System.out.println("CLOSE"); }','SAFE CLOSE')),
    expr('function','撤销皇权','仅当认证生效、能量在 4 至 9（含）并且警报未触发时返回 true。','将多个布尔条件连接起来，取反用 !。','把身份、上下界、警报分别验证。','认证、能量区间和无警报必须同时满足，任一失效即拒绝。',
      'static boolean release(boolean valid, int power, boolean alarm) {\n    return ◇;\n}',
      'valid && power >= 4 && power <= 9 && !alarm',
      [[{valid:true,power:4,alarm:false},true],[{valid:true,power:9,alarm:false},true],[{valid:false,power:5,alarm:false},false],[{valid:true,power:3,alarm:false},false],[{valid:true,power:10,alarm:false},false],[{valid:true,power:5,alarm:true},false],[{valid:false,power:10,alarm:true},false]],
      'valid、alarm · boolean，power · int','!alarm && valid && power > 3 && power < 10')
  ];

  const world = (id,lang,title,region,ch,accent,rgb,agent,mission,story,ending,skills,tasks,boss,points) => {
    tasks.forEach((q,i) => Object.assign(q,{world:id,num:i+1,id:id+'-'+(i+1)}));
    boss.phases.forEach((q,i) => Object.assign(q,{world:id,phase:i+1,id:id+'-boss-'+(i+1)}));
    return {id,lang,title,region,ch,accent,rgb,agent,mission,story,ending,skills,tasks,boss,points};
  };
  const worlds = [
    world('c','C','底层核心','铸造断层','01','#ff944d','255,148,77','维修中继 · 铁砧',
      '热交换站下有一枚仍发光的存储单元。沿泵站和轨道修好它，把失控的回收机引出井道。',
      '铁砧发来的第一个信号只有三个字节：「还活着」。夹在废弃内存里的居民名册仍可读取。',
      '收割者在断电前交出了第一份签名。名册指向一片无人照料的逻辑林地。',
      ['边界探针','地址眼','保险闸'], c,
      {name:'虚空收割者',en:'NULL REAPER',mode:'指针光束',phases:cb,modules:['地址锁','边界阵列','堆栈心脏'],attacks:[18,22,26],
        counters:['刃轨锁住了错误地址。','越界光束穿过保险闸。','回收核心引发反冲。']},
      [[0,72,76],[1,146,68],[2,206,76],[3,281,57],[4,338,68],[5,414,45],[6,475,57],[7,553,34],[8,620,45],[9,689,24],[10,791,33]]),
    world('python','Python','逻辑森林','根系保育区','02','#9ce36e','156,227,110','培育员 · 山葵',
      '树根承载着居民记忆。重新接通水泵和孢子档案，沿有序根系搜寻腐蚀源。',
      '系统停摆后，培育员把数据寄存在每一棵树上。很快，树开始长出彼此冲突的副本。',
      '最年轻的树恢复了声音。它唱出一条破碎的长波信号，来源是异步都市。',
      ['叶脉标记','索引听诊','孢子护罩'],python,
      {name:'逻辑九头蛇',en:'LOGIC HYDRA',mode:'再生反噬',phases:pyb,modules:['主神经','腐蚀样本','再生区'],attacks:[14,20,24],
        counters:['根脉误触，三枚蛇头重新长成。','腐蚀样本回流。','冷却失步，九头蛇再生。']},
      [[0,66,73],[1,136,52],[2,216,38],[3,280,49],[4,348,63],[5,425,71],[6,503,55],[7,565,39],[8,630,23],[9,700,38],[10,786,22]]),
    world('js','JavaScript','异步都市','午夜换乘网','03','#ca9aff','202,154,255','交通控制 · 纱线',
      '列车已抵达，站台却还在等待发车前的信号。修复作用域、回调与时钟，恢复交通顺序。',
      '纱线记录下最后一次准点抵达。整座城此后同时收到两个互相矛盾的「现在」。',
      '幻影停止复制时钟。凌晨四点，列车第一次在同一个时间抵达每个站台。',
      ['作用域标线','微队列监听','时序锚'],js,
      {name:'异步幻影',en:'ASYNC PHANTOM',mode:'双相回声',phases:jsb,modules:['同步锚','闭包镜像','分裂时钟'],attacks:[16,20,28],
        counters:['幻影发出两次延迟回声。','镜像截取了同一个时间戳。','分裂时钟将两次冲击叠在一起。']},
      [[0,58,62],[1,140,62],[2,204,41],[3,285,41],[4,346,61],[5,425,61],[6,484,38],[7,550,38],[8,619,18],[9,699,18],[10,788,38]]),
    world('java','Java','秩序帝国','中轴法庭','04','#ffd77b','255,215,123','城档保管员 · 铂',
      '皇权系统封存了每个能改写自己的程序。穿过钟塔、代理岗与接口法庭，撤销最后一道许可。',
      '所有城门都遵循正确的协议。城门接收不到的，是曾经允许协议被修改的那条指令。',
      '铂把核心签名录入开放档案。城门第一次允许重建协议通过。',
      ['类型透镜','签名比对','授权护层'],java,
      {name:'类之主宰',en:'CLASS OVERLORD',mode:'契约审判',phases:jb,modules:['接口屏障','仲裁屏障','权限屏障'],attacks:[20,24,28],
        counters:['接口屏障弹回了错误的类型信号。','仲裁装置撤销了当前通行权。','权限屏障复位，执行终局反击。']},
      [[0,66,80],[1,129,66],[2,204,77],[3,270,57],[4,338,63],[5,399,47],[6,477,55],[7,548,36],[8,620,44],[9,686,24],[10,786,27]])
  ];
  const reports = {
    c: ['泵站的三次脉冲都回来了。井下的搬运车却在同一格轨道上来回倒车。',
        '换算器收到一条旧地址。铁砧在标识牌背面找到了耦合器的接线图。',
        '备用缓存已经安全转移。控制井里还有一列乱序的矿车挡着回收机。'],
    python: ['苗床恢复了灌溉。山葵发现有些孢子的名字相同，记录却各不相同。',
        '分拣线完成首批配对。一支装着损坏读数的试管被送进主根系。',
        '你已定位被篡改的根系。两路传感器仍在争夺主神经的连接。'],
    js: ['第一块招牌重新点亮了。时刻表和调度终端还在引用同一份旧记录。',
        '路口已经能区分同步和微任务。纱线喊住了开往错误站台的列车。',
        '等待中的信号赶回了站台。幻影开始复制它们发出的时间戳。'],
    java: ['钟塔和岗哨重新上线。铂在例行检查中找到了上一任守卫留下的类谱。',
        '临时代理已经切入。主宰要求每一条新指令都经过接口法庭。',
        '档案馆接受了重新登记。尽头的授权窗仍在为无许可请求开门。']
  };
  for (const w of worlds) w.reports=reports[w.id];
  const failures = [
    [c[3],'i <= len','len = 3 时程序仍尝试读取 a[3]。模拟器在读取前拦截了它。'],
    [cb[1],'i < n','n = 4、i = -1 时，读取器仍进入了读取分支。'],
    [js[9],'i <= a.length','a 只有一个包时，i = 1 的请求仍进入发送分支。'],
    [java[9],'grant || charge >= 5','grant 为 false、charge 为 8 时，请求仍被准入。']
  ];
  for(const [q,bad,evidence] of failures) {
    q.bad=bad;
    q.evidence=evidence;
    q.fault=q.code.split('\n').findIndex(line=>line.includes('◇'));
  }
  const kinds = {predict:'执行预测',fill:'代码填补',order:'代码重构',debug:'故障修复',
    function:'函数构建',memory:'内存迷宫',algorithm:'算法挑战',event:'事件控制'};
  const api = {worlds,kinds};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.OriginContent = api;
})();
