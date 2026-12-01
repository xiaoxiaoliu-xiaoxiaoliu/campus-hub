


/* ============================================================
   一、三条正则表达式
   ============================================================ */

var RE_PHONE = /^1[3-9]\d{9}$/;//手机号
var RE_EMAIL = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;
var RE_PRICE = /^\d+(\.\d{1,2})?$/;


/* ============================================================
   二、单字段校验
   ============================================================ */

/**
 * 校验一个字段
 * 返回值统一成 { ok, msg } 结构：
 *   ok  = true  通过（msg 为空字符串）
 *   ok  = false 不通过（msg 是要显示给用户看的具体原因）
 * 这样外层不用关心具体字段，直接遍历结果就行。
 *
 * @param {String} name  字段名：title / price / phone / email / desc
 * @param {String} value 用户输入的值
 * @return {Object} { ok: Boolean, msg: String }
 */
function checkField(name, value) {
  // 统一转成字符串再 trim，避免 null / undefined / 数字类型出问题
  var v = String(value === null || value === undefined ? '' : value).trim();

  /* ---- 名称：必填，2~30 字 ---- */
  if (name === 'title') {
    if (v === '') return { ok: false, msg: '请填写闲置名称' };
    if (v.length < 2) return { ok: false, msg: '名称至少 2 个字' };
    if (v.length > 30) return { ok: false, msg: '名称请控制在 30 字以内' };
    return { ok: true, msg: '' };
  }

  /* ---- 价格：必填，纯数字，最多两位小数，要大于 0 ---- */
  if (name === 'price') {
    if (v === '') return { ok: false, msg: '请填写价格' };
    if (!RE_PRICE.test(v)) return { ok: false, msg: '价格只能填数字，最多两位小数' };
    if (Number(v) <= 0) return { ok: false, msg: '价格要大于 0' };
    if (Number(v) > 100000) return { ok: false, msg: '价格超出合理范围，请检查' };
    return { ok: true, msg: '' };
  }

  /* ---- 手机号：必填，11 位，正则校验 ---- */
  if (name === 'phone') {
    if (v === '') return { ok: false, msg: '请填写手机号，方便同学联系你' };
    if (!RE_PHONE.test(v)) return { ok: false, msg: '手机号应为 11 位，以 1 开头，第 2 位是 3~9' };
    return { ok: true, msg: '' };
  }

  /* ---- 邮箱：选填；填了就按正则校验，不填算通过 ---- */
  if (name === 'email') {
    if (v === '') return { ok: true, msg: '' };
    if (!RE_EMAIL.test(v)) return { ok: false, msg: '邮箱格式不对，示例：name@example.com' };
    return { ok: true, msg: '' };
  }

  /* ---- 描述：选填，限长 120 字 ---- */
  if (name === 'desc') {
    if (v.length > 120) return { ok: false, msg: '描述请控制在 120 字以内（当前 ' + v.length + ' 字）' };
    return { ok: true, msg: '' };
  }

  // 未知字段默认通过，保证函数永远有返回值
  return { ok: true, msg: '' };
}


/* ============================================================
   三、整表校验
   ============================================================ */

/**
 * 校验整个表单
 * @return {Object} {
 *   ok:      Boolean  是否全部通过
 *   errors:  Array    不通过的字段列表 [{ name, msg }]
 *   values:  Object   各字段的当前值，提交成功时直接拿来用
 * }
 */
function checkForm() {
  var form = document.getElementById('publishForm');
  if (!form) return { ok: false, errors: [], values: {} };

  // 参与校验的字段名（顺序无关紧要）
  var names = ['title', 'price', 'phone', 'email', 'desc'];
  var values = {};
  var errors = [];

  for (var i = 0; i < names.length; i++) {
    var input = form.elements[names[i]];        // form.elements 可以按 name 取值
    var val = input ? input.value : '';

    values[names[i]] = val;

    var res = checkField(names[i], val);
    if (!res.ok) errors.push({ name: names[i], msg: res.msg });
  }

  return { ok: errors.length === 0, errors: errors, values: values };
}


/* ============================================================
   四、把校验结果显示到页面上
   ============================================================ */

/**
 * 单个字段的状态绘制
 * 三种状态：
 *   有错误 → .has-err 红边 + 下方红字
 *   已填写且通过 → .is-ok 绿边
 *   空着且非必填 → 恢复普通样式
 *
 * @param {String} name 字段名（对应 .field[data-name]）
 * @param {Object} res  checkField 的返回值
 * @return {Boolean} 是否绘制成功
 */
function paintField(name, res) {
  var field = document.querySelector('.field[data-name="' + name + '"]');
  if (!field) return false;

  var tip = field.querySelector('.field-err');
  if (tip) tip.textContent = res.ok ? '' : res.msg;   // 错误文字写在输入框下方

  if (!res.ok) {
    field.className = 'field has-err';
  } else {
    var input = field.querySelector('input, textarea, select');
    var hasValue = input && String(input.value).trim() !== '';
    // 只有真的填了内容才给绿边，空着的选填项不加绿边，避免满屏绿框
    field.className = hasValue ? 'field is-ok' : 'field';
  }

  return true;
}

/**
 * 清空所有字段的提示状态（配合“清空重填”按钮）
 * @return {Number} 清理的字段数量
 */
function resetFields() {
  var fields = document.querySelectorAll('#publishForm .field');

  for (var i = 0; i < fields.length; i++) {
    fields[i].className = 'field';
    var tip = fields[i].querySelector('.field-err');
    if (tip) tip.textContent = '';
  }

  return fields.length;
}


/* ============================================================
   五、绑定表单事件
   ------------------------------------------------------------
   用到三类事件：
   - input  ：边打字边校验，错误提示实时出现（标准要求）
   - blur   ：离开输入框时再校验一次（防止粘贴后没触发 input）
   - submit ：提交时做整表校验，不通过就拦住
   ============================================================ */

/**
 * 初始化表单交互
 * @return {Boolean} 成功返回 true
 */
function bindForm() {
  var form = document.getElementById('publishForm');
  if (!form) return false;

  var names = ['title', 'price', 'phone', 'email', 'desc'];

  /* ---- 1) 给每个字段绑 input / blur ---- */
  for (var i = 0; i < names.length; i++) {
    // 用立即执行函数把 fieldName 锁住，
    // 否则循环结束后所有回调拿到的都是最后一个字段名
    (function (fieldName) {
      var input = form.elements[fieldName];
      if (!input) return;

      input.addEventListener('input', function () {
        paintField(fieldName, checkField(fieldName, input.value));
      });

      input.addEventListener('blur', function () {
        paintField(fieldName, checkField(fieldName, input.value));
      });
    })(names[i]);
  }

  /* ---- 2) 提交 ---- */
  form.addEventListener('submit', function (e) {
    // 关掉浏览器默认提交行为，否则页面会刷新，数据全丢
    e.preventDefault();

    var result = checkForm();
    var firstBad = null;

    // 每个字段都重绘一次，让红字同时出现在所有没填好的框下面
    for (var i = 0; i < names.length; i++) {
      var one = checkField(names[i], result.values[names[i]]);
      paintField(names[i], one);
      if (!one.ok && !firstBad) firstBad = names[i];
    }

    // 有错误：提示 + 聚焦第一个出错字段，然后 return 阻止提交
    if (!result.ok) {
      showToast('还有 ' + result.errors.length + ' 处没填好，请看输入框下面的红字', false);
      if (firstBad) {
        var badInput = form.elements[firstBad];
        if (badInput && badInput.focus) badInput.focus();
      }
      return;
    }

    // 全部通过：把表单内容变成一个对象，交给 addGoods 存进商品数组
    var catSelect = form.elements['cat'];
    var newId = addGoods({
      title: result.values['title'].trim(),
      price: Number(result.values['price']),
      desc: result.values['desc'].trim(),
      cat: catSelect ? catSelect.value : '生活家电',
      seller: '我发布的',
      sellerAvatar: 'img/ico-user.png'
    });

    // 新增后把筛选条件重置为“全部 + 无关键词”，保证新商品一定能看到
    currentCat = '全部';
    currentKeyword = '';
    renderCatBar();
    var shown = refreshGoods();

    // 清空表单和红字
    form.reset();
    resetFields();

    showToast('发布成功！新闲置已加入列表（编号 ' + newId + '，当前共 ' + shown + ' 条）', true);

    // 滚动回二手市场，让用户看到自己刚发布的那条
    var market = document.getElementById('market');
    if (market && market.scrollIntoView) market.scrollIntoView();
  });

  /* ---- 3) 清空重填：浏览器 reset 只清值不清提示，所以要手动清一次提示 ---- */
  form.addEventListener('reset', function () {
    setTimeout(function () {
      resetFields();
    }, 0);
  });

  return true;
}

/* 页面加载时执行 */
bindForm();
