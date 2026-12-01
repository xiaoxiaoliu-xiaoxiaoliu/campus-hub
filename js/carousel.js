//轮播图

/* 当前显示第几张（从 0 开始） */
var carIndex = 0;

/* 自动播放的定时器 id；null 表示当前没有在自动播放 */
var carTimer = null;

/* 自动播放间隔：3500 毫秒 = 3.5 秒，改这个数字就能调速度 */
var CAR_INTERVAL = 3500;


/* ============================================================
   二、渲染函数（把数组变成 DOM）
   ============================================================ */

/**
 * 渲染所有轮播图片
 * @param {Array} list slideData 数组
 * @return {Number} 渲染出的张数
 */
function renderSlides(list) {
  var track = document.getElementById('carTrack');
  if (!track || !list) return 0;

  track.innerHTML = '';

  for (var i = 0; i < list.length; i++) {
    var s = list[i];

    // 每张图本身就是一个链接，点了能跳到对应页面
    var slide = document.createElement('a');
    slide.className = 'car-slide';
    slide.href = s.link;

    slide.innerHTML =
      '<img src="' + s.img + '" alt="' + s.title + '">' +
      '<div class="car-cap"><b>' + s.title + '</b><span>' + s.sub + '</span></div>';

    track.appendChild(slide);
  }

  return list.length;
}

/**
 * 渲染底部圆点
 * @param {Number} total 图片总张数
 * @return {Number} 生成的圆点数量
 */
function renderDots(total) {
  var dots = document.getElementById('carDots');
  if (!dots || !total) return 0;

  dots.innerHTML = '';

  for (var i = 0; i < total; i++) {
    var dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'car-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('data-i', i);                       // 点击时读这个下标
    dot.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
    dots.appendChild(dot);
  }

  return total;
}


/* ============================================================
   三、切换逻辑
   ============================================================ */

/**
 * 同步圆点状态：只有当前这张对应的圆点加 active（会变宽变白）
 * @param {Number} i 当前下标
 * @return {Number} 回传下标，方便链式理解
 */
function syncDots(i) {
  var dots = document.getElementById('carDots');
  if (!dots) return i;

  var list = dots.querySelectorAll('.car-dot');
  for (var k = 0; k < list.length; k++) {
    list[k].className = k === i ? 'car-dot active' : 'car-dot';
  }
  return i;
}

/**
 * 切换到第 n 张
 * 核心是这一行：(n + total) % total
 * —— 当 n 为 -1（点左箭头到第一张再往前）时，结果为 total-1（跳到最后一张）；
 * —— 当 n 为 total（最后一张再往后）时，结果为 0（回到第一张）。
 * 所以不需要写 if 判断“到头了要回绕”。
 *
 * @param {Number} n 目标下标，可以是负数，也可以超出范围
 * @return {Number} 实际生效的下标（0 ~ total-1）
 */
function showSlide(n) {
  var total = slideData.length;
  if (total === 0) return 0;                 // 没有图片就不做任何事，避免报错

  carIndex = (n + total) % total;

  var track = document.getElementById('carTrack');
  if (track) {
    // 位移用百分比：轨道里每张都是 100% 宽，所以第 i 张就位移 -i × 100%
    track.style.transform = 'translateX(-' + carIndex * 100 + '%)';
  }

  syncDots(carIndex);
  return carIndex;
}


/* ============================================================
   四、自动播放控制
   ============================================================ */

/**
 * 开始自动播放
 * 注意顺序：先 stopAuto() 清掉旧定时器，再开新的。
 * 如果漏了这一步，每点一次箭头就会多一个定时器，画面会出现“越点越快”。
 *
 * @return {Number} 新定时器的 id
 */
function startAuto() {
  stopAuto();
  carTimer = setInterval(function () {
    showSlide(carIndex + 1);                 // 每 3.5 秒自动往后一张
  }, CAR_INTERVAL);
  return carTimer;
}

/**
 * 停止自动播放
 * @return {Boolean} 真的停掉了一个定时器返回 true，本来就没在播返回 false
 */
function stopAuto() {
  if (carTimer !== null) {
    clearInterval(carTimer);
    carTimer = null;
    return true;
  }
  return false;
}


/* ============================================================
   五、绑定交互（事件）
   ------------------------------------------------------------
   四类事件：
   - 箭头 click
   - 圆点 click（绑在容器上做事件委托）
   - 鼠标移入 mouseenter（暂停）
   - 鼠标移出 mouseleave（继续）
   ============================================================ */

/**
 * 初始化轮播图：渲染 + 绑定 + 启动自动播放
 * @return {Boolean} 初始化成功返回 true
 */
function bindCarousel() {
  var carousel = document.getElementById('carousel');
  var prev = document.getElementById('carPrev');
  var next = document.getElementById('carNext');
  var dots = document.getElementById('carDots');

  // 缺少任何一个节点就直接退出，避免后面的代码报错（防白屏）
  if (!carousel || !prev || !next || !dots) return false;

  /* 1) 先把图渲染出来，并按张数生成圆点 */
  var total = renderSlides(slideData);
  renderDots(total);
  showSlide(0);            // 初始化到第一张，圆点也同步到第一个

  /* 2) 左箭头：往前一张，同时重置自动播放计时 */
  prev.addEventListener('click', function () {
    showSlide(carIndex - 1);
    startAuto();
  });

  /* 3) 右箭头：往后一张 */
  next.addEventListener('click', function () {
    showSlide(carIndex + 1);
    startAuto();
  });

  /* 4) 圆点：绑在 #carDots 容器上（事件委托）
        点击时用 findParent 找到被点的那个 .car-dot，再读它的 data-i */
  dots.addEventListener('click', function (e) {
    var dot = findParent(e.target, 'car-dot');
    if (!dot) return;

    showSlide(Number(dot.getAttribute('data-i')));
    startAuto();
  });

  /* 5) 鼠标移入暂停，移出恢复自动播放 */
  carousel.addEventListener('mouseenter', function () {
    stopAuto();
  });
  carousel.addEventListener('mouseleave', function () {
    startAuto();
  });

  /* 6) 页面打开就自动开始播放 */
  startAuto();
  return true;
}

/* 页面加载时执行 */
bindCarousel();
