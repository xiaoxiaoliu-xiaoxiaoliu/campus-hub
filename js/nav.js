

/* 导航与快捷入口能跳到的四个区块（顺序要和页面里的先后一致） */
var NAV_KEYS = ['notes', 'market', 'clubs', 'lost'];

/* 记住上一次点亮的区块 key：
   滚动事件一秒能触发几十次，值没变就不必重写 DOM，省性能也避免闪烁 */
var navLastKey = '__none__';

/* 滚动处理是否「正在排队」的标志，配合 requestAnimationFrame 做节流 */
var navTicking = false;


/* ============================================================
   一、排他核心（三个小工具函数，其它逻辑都调用它们）
   ============================================================ */

/**
 * 读出一个链接指向哪个区块
 * 把 href 变成统一的 key：'index.html' → ''（首页），'#notes' → 'notes'
 * @param {Element} el 一个 <a>
 * @return {String} 区块 key
 */
function keyOf(el) {
  var href = el.getAttribute('href') || '';
  var i = href.indexOf('#');
  // 没有 # 说明不是页内锚点，就是首页（或详情页，详情页不带本脚本）
  return i === -1 ? '' : href.slice(i + 1);
}

/**
 * 排他：把一组元素里「除了 keep」以外的选中类名全部去掉
 * @param {NodeList|Array} list 这一组元素
 * @param {Element|null} keep 要保留的那一个（可以传 null，表示整组都不选）
 * @param {String} cls 选中类名
 * @return {Number} 被清掉类名的元素个数
 */
function clearActive(list, keep, cls) {
  var cleared = 0;
  for (var i = 0; i < list.length; i++) {
    // 跳过要保留的那个，其余只要带着类名就摘掉
    if (list[i] !== keep && list[i].classList.contains(cls)) {
      list[i].classList.remove(cls);
      cleared++;
    }
  }
  return cleared;
}

/**
 * 按区块 key 点亮两处 UI（顶部导航 + 快捷入口）
 * 内部就是标准排他：先 clearActive 清全场，再给命中的那个 add
 * @param {String} key 区块 key，'' 表示顶部首页
 * @return {Number} 本次被点亮的元素个数（正常是 0、1 或 2）
 */
function syncActive(key) {
  // 两处一起处理，规则完全一样，只是选择器不同
  var groups = [
    document.querySelectorAll('.nav a'),      // 顶部导航 5 项
    document.querySelectorAll('.quick-item')  // 四宫格 4 项
  ];

  var lit = 0;

  for (var g = 0; g < groups.length; g++) {
    var list = groups[g];
    var matched = null;

    // ① 在这一组里找出 key 对应的那一个
    for (var i = 0; i < list.length; i++) {
      if (keyOf(list[i]) === key) {
        matched = list[i];
        break;
      }
    }

    // ② 排他：其他元素全部取消选中
    clearActive(list, matched, 'active');

    // ③ 给命中的这个加上选中类名
    if (matched) {
      matched.classList.add('active');
      lit++;
    }
    // 没命中（比如滚动到最顶部，key 为 ''，四宫格里没有首页这一项）
    // matched 保持 null，整组自然全灭，不会残留旧高亮
  }

  return lit;
}

/**
 * 判断「页面现在滚到哪个区块了」
 * 用 getBoundingClientRect().top 判断每个区块是否已经顶到头部下方，
 * 取最后一个满足条件的 —— 就是当前屏幕里正在看的区块
 * @return {String} 区块 key；还在首屏时返回 ''
 */
function currentSectionKey() {
  var offset = 150;   // 头部 70px 左右 + 一点余量，避免刚碰到边界就切
  var key = '';

  for (var i = 0; i < NAV_KEYS.length; i++) {
    var sec = document.getElementById(NAV_KEYS[i]);
    if (sec && sec.getBoundingClientRect().top <= offset) {
      key = NAV_KEYS[i];   // 继续往后找，后面的会把前面的覆盖掉
    }
  }

  return key;
}


/* ============================================================
   二、点击时的排他（点了立刻亮，不等滚动）
   ============================================================ */

/**
 * 给一组静态链接绑定点击排他
 * @param {String} sel CSS 选择器
 * @return {Number} 成功绑定事件的元素个数
 */
function bindClickExclusive(sel) {
  var list = document.querySelectorAll(sel);

  for (var i = 0; i < list.length; i++) {
    list[i].addEventListener('click', function () {
      // 普通函数里的 this 指向「当前绑定的那个元素」，
      // 所以这里不需要闭包也不会拿到循环里的最后一个
      var key = keyOf(this);

      syncActive(key);        // 点谁亮谁，其余全灭 —— 排他
      navLastKey = key;       // 同步记录，紧接着的滚动事件就不会重复刷

      // 手机端点完菜单顺手收起抽屉（桌面端这个 checkbox 不影响布局）
      var toggle = document.getElementById('menu-toggle');
      if (toggle && toggle.checked) toggle.checked = false;
    });
  }

  return list.length;
}


/* ============================================================
   三、滚动时的排他（页面滚到哪，哪一项才亮）
   ------------------------------------------------------------
   只做点击排他会有一个小毛病：手动滚动页面时高亮还停在原来那一项。
   所以再加一个滚动监听，让高亮始终跟着「当前区块」走。
   ============================================================ */

/**
 * 挂滚动监听：用 requestAnimationFrame 节流，一帧最多算一次
 * @return {Number} 固定返回 1，表示监听已挂上
 */
function bindScrollExclusive() {
  window.addEventListener('scroll', function () {
    if (navTicking) return;   // 上一帧还没处理完，这次直接丢掉

    navTicking = true;

    window.requestAnimationFrame(function () {
      var key = currentSectionKey();

      // 值没变就不动 DOM：这是滚动监听不卡的关键
      if (key !== navLastKey) {
        navLastKey = key;
        syncActive(key);
      }

      navTicking = false;     // 处理完，允许下一帧再算
    });
  });

  return 1;
}


/* ============================================================
   四、入口
   ============================================================ */

/**
 * 初始化：两处点击排他 + 一处滚动排他，并把首屏状态先对一次
 * @return {Boolean} 初始化完成返回 true
 */
function initNav() {
  bindClickExclusive('.nav a');        // 顶部导航
  bindClickExclusive('.quick-item');   // 四宫格快捷入口
  bindScrollExclusive();               // 滚动同步

  // 刷新页面时浏览器可能停在中间位置，先按当前位置点一次亮
  navLastKey = currentSectionKey();
  syncActive(navLastKey);

  return true;
}
initNav();
