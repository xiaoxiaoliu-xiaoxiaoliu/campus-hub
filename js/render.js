

/* ============================================================
   一、全局状态
   ------------------------------------------------------------
   这两个变量记录“用户当前的筛选条件”。
   分类筛选和关键词搜索会同时作用在商品列表上，
   所以必须把它们存成全局状态，刷新列表时一起读。
   ============================================================ */

/* 当前选中的二手分类，默认“全部” */
var currentCat = '全部';

/* 当前搜索关键词，默认为空（空字符串表示不筛选） */
var currentKeyword = '';


/* ============================================================
   二、两个小工具函数
   ============================================================ */

/**
 * 向上查找带有指定 class 的父节点
 * 用在事件委托里：点击事件落在子元素上时，往上找到真正要处理的那个容器/按钮。
 *
 * @param {Element} node      起点节点（通常是 e.target）
 * @param {String}  className 要找的类名，例如 'del-btn'
 * @return {Element|null}     找到返回该节点，一直到 document 都没找到返回 null
 */
function findParent(node, className) {
  // 逐层向上，直到 document（document 没有 classList，作为终点）
  while (node && node !== document) {
    if (node.classList && node.classList.contains(className)) {
      return node;
    }
    node = node.parentNode;
  }
  return null;
}

/**
 * 顶部轻提示（取代 alert）
 * 评分标准明确要求“不使用 alert 弹窗”，所以统一用页面上这个 toast 显示结果。
 *
 * @param {String}  msg 提示文字
 * @param {Boolean} ok  是否成功：true 显示绿色，false 显示深色（用于错误提示）
 * @return {Boolean}    是否显示成功（页面里没有 toast 容器时返回 false）
 */
function showToast(msg, ok) {
  var t = document.getElementById('toast');
  if (!t) return false;

  t.textContent = msg;
  // 加 show 让它淡入；ok 为真再加 ok 类变成成功色
  t.className = 'toast show' + (ok ? ' ok' : '');

  // 2.6 秒后自动收起；先把上一次的定时器清掉，避免连续操作时提示提前消失
  if (showToast.timer) clearTimeout(showToast.timer);
  showToast.timer = setTimeout(function () {
    t.className = 'toast';
  }, 2600);

  return true;
}


/* ============================================================
   三、列表渲染函数（五个）
   ------------------------------------------------------------
   共同套路：
   1) 找到容器 → 2) 清掉旧内容 → 3) 循环数据拼 HTML → 4) 一次性插入。
   用 DocumentFragment 批量插入，减少页面重排次数。
   每个函数都返回“渲染了多少条”，方便调用方拿去做提示文案。
   其中 renderGoodsStat 渲染的是二手市场的统计条，和商品列表吃同一个数组。
   ============================================================ */

/**
 * 渲染「校园分享」列表
 * @param {Array} list notesData 这样的数组
 * @return {Number} 渲染出的条数
 */
function renderNotes(list) {
  var feed = document.getElementById('notesFeed');
  if (!feed || !list) return 0;

  // 只删除上一次渲染出来的 .zh-item，保留容器里那个票根装饰（.ticket-hole）
  var old = feed.querySelectorAll('.zh-item');
  for (var i = old.length - 1; i >= 0; i--) {
    feed.removeChild(old[i]);
  }

  var frag = document.createDocumentFragment();
  var arr = list.slice();          // 复制一份，避免循环时直接改动原数组

  for (var j = 0; j < arr.length; j++) {
    var n = arr[j];

    var a = document.createElement('a');
    a.className = 'zh-item';
    a.href = n.link;              // 每条都能点进详情页

    // 用拼接字符串生成内部结构，类名和原来的 CSS 完全对应
    a.innerHTML =
      '<h3 class="zh-title">' + n.title + '</h3>' +
      '<p class="zh-summary">' + n.summary + '</p>' +
      '<div class="zh-meta">' +
        '<span class="zh-author"><img class="zh-avatar" src="' + n.avatar + '" alt="' + n.author + '">' + n.author + '</span>' +
      '</div>';

    frag.appendChild(a);
  }

  feed.appendChild(frag);
  return arr.length;
}

/**
 * 渲染「二手市场」商品卡片
 * 若筛选结果为空，则渲染一段空状态提示（避免用户以为页面坏了）。
 *
 * @param {Array} list 商品数组（可能是全量，也可能是筛选后的子集）
 * @return {Number} 渲染出的卡片数（空列表返回 0）
 */
function renderGoods(list) {
  var grid = document.getElementById('goodsGrid');
  if (!grid || !list) return 0;

  grid.innerHTML = '';

  // 空结果：给一句引导文案，占满整行（.empty-tip 里有 grid-column:1/-1）
  if (list.length === 0) {
    var tip = document.createElement('p');
    tip.className = 'empty-tip';
    tip.innerHTML = '这个条件下没有找到闲置，换个分类看看，或者用下方表单发一条。';
    grid.appendChild(tip);
    return 0;
  }

  var frag = document.createDocumentFragment();

  for (var i = 0; i < list.length; i++) {
    var g = list[i];

    var card = document.createElement('article');   // 用 article 而不是 a，避免按钮嵌套在链接里
    // 已售的商品多一个 is-sold 类：价格加删除线、封面变淡（样式写在 components.css）
    card.className = g.sold ? 'goods-card is-sold' : 'goods-card';

    card.innerHTML =
      '<span class="ticket-hole"></span>' +
      // 删除按钮：带 data-id，事件委托靠它找到要删哪一条
      '<button class="del-btn" type="button" data-id="' + g.id + '" aria-label="删除这条闲置">×</button>' +
      // 已售角标：只有 sold 为 true 时才拼进 HTML，这本身就是“数据决定 DOM”
      (g.sold ? '<span class="sold-badge">已售</span>' : '') +
      // 封面本身是链接，点图进详情
      '<a class="goods-cover" href="' + (g.link || 'goods.html') + '" style="background:' + g.bg + ';">' +
        '<img src="' + g.img + '" alt="' + g.title + '">' +
      '</a>' +
      '<div class="goods-body">' +
        '<h4><a href="' + (g.link || 'goods.html') + '">' + g.title + '</a></h4>' +
        '<div class="goods-foot">' +
          '<span class="goods-price">¥' + g.price + '</span>' +
          '<a class="btn btn-ghost btn-sm" href="' + (g.link || 'goods.html') + '">看详情</a>' +
        '</div>' +
        // 修改入口：点一下把 sold 取反，数据变了卡片跟着变（updateGoods → refreshGoods）
        '<button class="sold-btn" type="button" data-id="' + g.id + '">' +
          (g.sold ? '恢复在售' : '标记已售') +
        '</button>' +
      '</div>';

    frag.appendChild(card);
  }

  grid.appendChild(frag);
  return list.length;
}

/**
 * 渲染二手市场的统计条（「共 N 条 · 在售 M 条」）
 * 它和商品列表吃的是同一个数组，所以只要数据一变，两处会一起变——
 * 答辩演示「改一处数据、页面随之更新」时，这一行比卡片更好看见。
 *
 * @param {Array} list 当前显示的商品数组
 * @return {String} 写进页面的文案（页面里没有统计容器时返回空字符串）
 */
function renderGoodsStat(list) {
  var box = document.getElementById('goodsStat');
  if (!box) return '';

  var total = list ? list.length : 0;
  var selling = 0;
  for (var i = 0; i < total; i++) {
    if (!list[i].sold) selling++;      // sold 为 false 才算在售
  }

  var text = '共 ' + total + ' 条 · 在售 ' + selling + ' 条';
  box.textContent = text;              // 用 textContent 写入，不拼 HTML
  return text;
}

/**
 * 渲染「社团风采」卡片
 * @param {Array} list clubsData
 * @return {Number} 渲染出的卡片数
 */
function renderClubs(list) {
  var grid = document.getElementById('clubGrid');
  if (!grid || !list) return 0;

  grid.innerHTML = '';
  var frag = document.createDocumentFragment();

  for (var i = 0; i < list.length; i++) {
    var c = list[i];

    var card = document.createElement('article');
    card.className = 'club-card';

    card.innerHTML =
      '<span class="ticket-hole"></span>' +
      // bannerClass 是 g1~g5 的底色类，从数据里带出来
      '<div class="club-banner ' + c.bannerClass + '"><img src="' + c.img + '" alt="' + c.name + '"></div>' +
      '<div class="club-body">' +
        '<h4>' + c.name + '</h4>' +
        '<p class="slogan">' + c.slogan + '</p>' +
        '<div class="club-meta">' +
          '<span><b>' + c.members + '</b> 成员</span>' +
          '<span><b>' + c.metaValue + '</b> ' + c.metaLabel + '</span>' +
        '</div>' +
        '<a class="btn btn-primary btn-sm" href="' + c.link + '">加入社团</a>' +
      '</div>';

    frag.appendChild(card);
  }

  grid.appendChild(frag);
  return list.length;
}

/**
 * 渲染「失物招领」卡片
 * @param {Array} list lostData
 * @return {Number} 渲染出的卡片数
 */
function renderLost(list) {
  var grid = document.getElementById('lostGrid');
  if (!grid || !list) return 0;

  grid.innerHTML = '';
  var frag = document.createDocumentFragment();

  for (var i = 0; i < list.length; i++) {
    var l = list[i];

    var card = document.createElement('article');
    card.className = 'club-card';       // 复用社团卡片的外壳样式

    card.innerHTML =
      '<span class="ticket-hole"></span>' +
      // lost-banner 是失物专属的横幅尺寸（比社团高），照片整张铺满
      '<div class="club-banner lost-banner ' + l.bannerClass + '"><img src="' + l.img + '" alt="' + l.name + '"></div>' +
      '<div class="club-body">' +
        '<h4>' + l.name + '</h4>' +
        '<div class="club-meta"><span>' + l.place + '</span><span>' + l.status + '</span></div>' +
        '<a class="btn btn-ghost btn-sm" href="' + l.link + '">查看详情</a>' +
      '</div>';

    frag.appendChild(card);
  }

  grid.appendChild(frag);
  return list.length;
}

/**
 * 渲染「分类条」按钮
 * 分类不是写死在 HTML 里的，而是按 goodsCats 数组生成，
 * 这样以后加分类只改 data.js 一处。
 *
 * @return {Number} 生成的按钮数量
 */
function renderCatBar() {
  var bar = document.getElementById('catBar');
  if (!bar) return 0;

  bar.innerHTML = '';

  for (var i = 0; i < goodsCats.length; i++) {
    var btn = document.createElement('button');
    btn.type = 'button';
    // 当前选中的分类加 active 类，呈现实心蓝底
    btn.className = 'cat-item' + (goodsCats[i] === currentCat ? ' active' : '');
    btn.setAttribute('data-cat', goodsCats[i]);   // 点击时读这个属性
    btn.textContent = goodsCats[i];
    bar.appendChild(btn);
  }

  return goodsCats.length;
}


/* ============================================================
   四、数据操作函数：查询 / 筛选 / 增 / 删 / 改
   ------------------------------------------------------------
   这一组函数只负责“动数据”，不碰页面；
   页面刷新统一交给 refreshGoods()。
   这样做的好处是：数据逻辑和界面逻辑分开，后面加新页面也能复用。
   ============================================================ */

/**
 * 按关键词搜索商品（标题、分类、描述都会参与匹配）
 * @param {String} keyword 关键词，空字符串表示不筛选
 * @param {Array}  list    可选，指定在哪个数组里搜；不传就用全量 goodsData
 * @return {Array} 命中的商品数组
 */
function searchGoods(keyword, list) {
  var source = list || goodsData;
  var kw = (keyword || '').trim().toLowerCase();   // 统一转小写，做到大小写不敏感
  if (!kw) return source.slice();

  var result = [];
  for (var i = 0; i < source.length; i++) {
    var g = source[i];
    var text = (g.title + ' ' + g.cat + ' ' + g.desc).toLowerCase();

    // indexOf 返回 -1 表示没找到
    if (text.indexOf(kw) !== -1) result.push(g);
  }
  return result;
}

/**
 * 按分类筛选商品
 * @param {String} cat  分类名；“全部”或空值表示不过滤
 * @param {Array}  list 可选，指定数据源
 * @return {Array} 该分类下的商品数组
 */
function filterByCat(cat, list) {
  var source = list || goodsData;
  if (!cat || cat === '全部') return source.slice();

  var result = [];
  for (var i = 0; i < source.length; i++) {
    if (source[i].cat === cat) result.push(source[i]);
  }
  return result;
}

/**
 * 新增一条闲置（表单提交成功后调用）
 * 新数据插到数组最前面，页面上就会显示在第一张。
 *
 * @param {Object} item 至少包含 title 和 price，其余字段有默认值
 * @return {Number} 新分配的 id
 */
function addGoods(item) {
  // 先找出当前最大 id，再 +1，保证 id 不重复
  var maxId = 0;
  for (var i = 0; i < goodsData.length; i++) {
    if (goodsData[i].id > maxId) maxId = goodsData[i].id;
  }
  var newId = maxId + 1;

  goodsData.unshift({
    id: newId,
    title: item.title,
    price: item.price,
    cat: item.cat || '生活家电',
    img: item.img || 'img/ico-exchange.png',
    bg: item.bg || 'linear-gradient(135deg, #EFF6FF, #DBEAFE)',
    desc: item.desc || '',
    seller: item.seller || '我',
    sellerAvatar: item.sellerAvatar || 'img/ico-user.png'
  });

  return newId;
}

/**
 * 按 id 取出一条商品（只读查询，不改数据）
 * 修改状态前先用它读出“改之前是什么”，改完才能给出正确的提示文案。
 *
 * @param {Number} id 商品 id
 * @return {Object|null} 找到返回数据对象，找不到返回 null
 */
function findGoods(id) {
  for (var i = 0; i < goodsData.length; i++) {
    if (goodsData[i].id === id) return goodsData[i];
  }
  return null;
}

/**
 * 删除一条闲置
 * @param {Number} id 商品 id（来自删除按钮的 data-id）
 * @return {Boolean} 删除成功返回 true，找不到返回 false
 */
function removeGoods(id) {
  for (var i = 0; i < goodsData.length; i++) {
    if (goodsData[i].id === id) {
      goodsData.splice(i, 1);   // 从第 i 个位置删掉 1 条
      return true;
    }
  }
  return false;
}

/**
 * 修改一条闲置的字段（本页面暂未做“编辑”入口，但函数已封装好，可随时接按钮）
 * @param {Number} id    商品 id
 * @param {Object} patch 要改的字段，例如 { price: 300, title: '新标题' }
 * @return {Boolean} 修改成功返回 true
 */
function updateGoods(id, patch) {
  for (var i = 0; i < goodsData.length; i++) {
    if (goodsData[i].id === id) {
      // 只覆盖 patch 里给出的字段，其他字段保持原样
      for (var key in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, key)) {
          goodsData[i][key] = patch[key];
        }
      }
      return true;
    }
  }
  return false;
}

/**
 * 按当前“分类 + 关键词”重新渲染商品列表
 * 这是二手市场唯一的刷新出口：增、删、改、筛选、搜索最后都走到这里，
 * 所以只要动过数据，调用一次就能保证页面和数据完全一致。
 *
 * @return {Number} 最终显示的条数
 */
function refreshGoods() {
  var list = filterByCat(currentCat);          // 第一步：先按分类筛
  list = searchGoods(currentKeyword, list);    // 第二步：在筛选结果里再按关键词筛
  renderGoodsStat(list);                       // 第三步：统计条用的也是这个 list
  return renderGoods(list);                    // 第四步：列表
}


/* ============================================================
   五、事件绑定（重点：事件委托）
   ------------------------------------------------------------
   商品卡片和分类按钮都是 JS 动态生成的：
   如果给每个按钮单独 addEventListener，每次重新渲染都会丢事件。
   所以统一绑在父容器上，利用事件冒泡，用 e.target 判断到底点了谁。
   ============================================================ */

/**
 * 绑定二手市场的点击事件（分类条 + 删除按钮）
 * @return {Boolean} 绑定完成返回 true
 */
function bindMarket() {

  /* ---- 分类条：点哪个按钮就切到哪个分类 ---- */
  var bar = document.getElementById('catBar');
  if (bar) {
    bar.addEventListener('click', function (e) {
      // 从点击位置向上找带 cat-item 类的元素（点中按钮里的文字也能找到按钮）
      var btn = findParent(e.target, 'cat-item');
      if (!btn) return;

      currentCat = btn.getAttribute('data-cat') || '全部';

      // 把这一排按钮的 active 状态重刷一遍
      var items = bar.querySelectorAll('.cat-item');
      for (var i = 0; i < items.length; i++) {
        items[i].className = items[i] === btn ? 'cat-item active' : 'cat-item';
      }

      var n = refreshGoods();
      showToast('「' + currentCat + '」共 ' + n + ' 条闲置', true);
    });
  }

  /* ---- 商品卡片：一个监听器同时管「删除 ×」和「修改（标记已售）」两类动态按钮 ---- */
  var grid = document.getElementById('goodsGrid');
  if (grid) {
    grid.addEventListener('click', function (e) {

      /* 1) 删除：点右上角 × */
      var delBtn = findParent(e.target, 'del-btn');
      if (delBtn) {
        e.preventDefault();                                  // 阻止跳转到卡片链接
        var delId = Number(delBtn.getAttribute('data-id'));
        if (removeGoods(delId)) {
          var left = refreshGoods();                         // 数据变了，列表重渲染
          showToast('已删除这条闲置，列表同步更新，还剩 ' + left + ' 条', true);
        }
        return;
      }

      /* 2) 修改：点卡片底部的「标记已售 / 恢复在售」 */
      var soldBtn = findParent(e.target, 'sold-btn');
      if (!soldBtn) return;

      e.preventDefault();
      var id = Number(soldBtn.getAttribute('data-id'));

      var item = findGoods(id);
      if (!item) return;

      // 先把改之前的状态存下来：updateGoods 改的就是这个对象，
      // 改完再读 item.sold 读到的已经是新值，提示文案就会错。
      var wasSold = item.sold;

      updateGoods(id, { sold: !wasSold });   // 只改一个字段
      var n = refreshGoods();                // 角标、价格样式、统计条一起重渲染

      showToast(
        (wasSold ? '已恢复在售' : '已标记为已售') + '，卡片与统计条已同步（当前共 ' + n + ' 条）',
        true
      );
    });
  }

  return true;
}

/**
 * 绑定顶部搜索框（点按钮或按回车都能搜）
 * @return {Boolean} 绑定完成返回 true
 */
function bindSearch() {
  var input = document.getElementById('searchInput');
  var btn = document.getElementById('searchBtn');
  if (!input || !btn) return false;

  function doSearch() {
    currentKeyword = input.value.trim();
    var n = refreshGoods();

    // 搜完把页面滚动到二手市场，让用户直接看到结果
    var market = document.getElementById('market');
    if (market && market.scrollIntoView) market.scrollIntoView();

    showToast(
      currentKeyword === '' ? '已显示全部 ' + n + ' 条闲置' : '「' + currentKeyword + '」找到 ' + n + ' 条闲置',
      true
    );
  }

  btn.addEventListener('click', doSearch);

  // 键盘事件：按回车等于点搜索（注意要 preventDefault，否则可能触发表单提交）
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      doSearch();
    }
  });

  return true;
}


/* ============================================================
   六、首次渲染入口
   ------------------------------------------------------------
   HTML 里四个列表容器都是空的，全靠这里在页面加载时填满。
   script 标签放在 </body> 前面，执行到这里时 DOM 已经存在，可以直接取节点。
   ============================================================ */
function initRender() {
  renderCatBar();              // 分类按钮
  renderNotes(notesData);      // 校园分享
  renderClubs(clubsData);      // 社团风采
  renderLost(lostData);        // 失物招领
  refreshGoods();              // 二手市场（默认全部分类）
  bindMarket();                // 分类切换 + 删除
  bindSearch();                // 顶部搜索
  return true;
}

/* 页面加载时立刻跑一次 */
initRender();
