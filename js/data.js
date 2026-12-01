
/* ------------------------------------------------------------
   1. 首页轮播图（4 张）
   ------------------------------------------------------------
   这个数组会被 carousel.js 的 renderSlides() 读走：
   - img   ：图片路径（相对本文件所在的上一级目录，也就是站点根目录）
   - title ：大标题（显示在图片左下角）
   - sub   ：副标题（一行说明文字）
   - link  ：点击整张图跳转到哪个页面
   ------------------------------------------------------------ */
var slideData = [
  { img: 'img/club-dance.png',        title: 'HIT Crew 街舞社 · 秋季招新', sub: '以舞会友，燃动校园 · 零基础也能加入', link: 'club.html' },
  { img: 'img/bike.jpg',     title: '二手好物 · 21 速山地自行车', sub: '¥320 · 附赠车锁与尾灯，支持当面验货', link: 'goods.html' },
  { img: 'img/campus-card.jpg',        title: '失物招领 · 校园卡待认领',     sub: '第一食堂拾到 · 携带学生证到招领处领取', link: 'lost.html' },
  { img: 'img/club-volunteer.jpg', title: '青年志愿者协会',             sub: '526 名成员 · 98 小时志愿时长 · 长期招新', link: 'club.html' }
];


/* ------------------------------------------------------------
   2. 校园分享（4 条）
   ------------------------------------------------------------
   字段说明：
   - title  ：笔记标题
   - summary：摘要（页面上最多显示两行，超出会省略）
   - author ：作者昵称
   - avatar ：作者头像图片
   - link   ：点击进入的详情页
   渲染函数：render.js → renderNotes(list)
   ------------------------------------------------------------ */
var notesData = [
  {
    title: '高数期末复习重点笔记整理，公式+题型全在这了！',
    summary: '期末临近，高数复习没有头绪？微积分、线性代数常考公式与题型我都整理成了思维导图式笔记，配合例题食用效果更佳，亲测考前突击够用。',
    author: '阿茶同学', avatar: 'img/avatar-acha.jpg', link: 'note.html'
  },
  {
    title: '今天的天空也太好看了吧，随手一拍都是壁纸',
    summary: '下午四点下课抬头，整片天空都是漫画蓝，云朵像棉花糖一样堆在图书馆楼顶，随手一拍都是壁纸，分享给没来得及看天的同学！',
    author: '木子同学', avatar: 'img/avatar-muzi.jpg', link: 'note.html'
  },
  {
    title: '听力从120到180的笨办法，坚持三个月真的有用',
    summary: '每天精听一套真题、跟读录音半小时、错题整理成小卡片反复听——方法很笨，但坚持三个月真的从 120 涨到了 180，四六级听力再也不慌。',
    author: '坤坤不困', avatar: 'img/avatar-kun.jpg', link: 'note.html'
  },
  {
    title: '宿舍幸福感神器分享！人均 30 元改造小窝',
    summary: '遮光床帘、桌面收纳盒、小夜灯、挂篮……都是宿舍党亲测好用的平价好物，人均 30 元就能把六人间住成自己的小窝，链接都放在评论区了。',
    author: '小悦同学', avatar: 'img/avatar-yue.jpg', link: 'note.html'
  }
];


/* ------------------------------------------------------------
   3. 二手市场（初始 6 条）
   ------------------------------------------------------------
   字段说明：
   - id    ：唯一编号，删除/修改都靠它定位（removeGoods(id)）
   - title ：商品名
   - price ：价格（数字，不要带“¥”符号，页面上会自动加）
   - cat   ：分类，必须和 goodsCats 里的某一项完全一致，否则筛选不到
   - img   ：封面图
   - bg    ：封面底色（图片没填满时的渐变背景）
   - desc  ：描述，搜索时会一起匹配（searchGoods 的关键词来源之一）
   - seller / sellerAvatar：卖家昵称与头像
   - sold  ：是否已售（false = 在售，true = 已售）。卡片上的「标记已售」按钮
             调用 updateGoods(id, { sold: ... }) 改的就是这个字段，
             改完 refreshGoods() 重渲染，卡片上的角标和按钮文字立刻跟着变。
   渲染函数：render.js → renderGoods(list)
   注意：页面上的“发布闲置”会往这个数组头部插入新对象（addGoods），
        但只存在内存里，刷新页面就回到这里的初始 6 条。
   ------------------------------------------------------------ */
var goodsData = [
  {
    id: 1, title: '21速山地自行车 · 骑了半年', price: 320, cat: '运动户外',
    img: 'img/bike.jpg', bg: 'linear-gradient(135deg, #E0F2FE, #BAE6FD)',
    desc: '去年春天购入，通勤用车，里程约 2000 公里，刹车变速已保养，附赠车锁与尾灯。',
    seller: '王同学', sellerAvatar: 'img/avatar-wang.jpg',
    sold: false
  },
  {
    id: 2, title: '高数 / 线代 / 大物教材全套', price: 45, cat: '图书教材',
    img: 'img/textbook-used.webp', bg: 'linear-gradient(135deg, #FEF3C7, #FDE68A)',
    desc: '大一大二用过的三科教材，重点章节有笔记，适合新生提前预习。',
    seller: '阿茶同学', sellerAvatar: 'img/avatar-acha.jpg',
    sold: false
  },
  {
    id: 3, title: '宿舍小冰箱 · 毕业出闲置', price: 150, cat: '生活家电',
    img: 'img/dorm-fridge.jpg', bg: 'linear-gradient(135deg, #E0F2FE, #CFFAFE)',
    desc: '单门小冰箱，制冷正常，适合宿舍放饮料水果，毕业离校前出手。',
    seller: '木子同学', sellerAvatar: 'img/avatar-muzi.jpg',
    sold: false
  },
  {
    id: 4, title: '民谣吉他 · 入门款带琴包', price: 280, cat: '乐器',
    img: 'img/guitar.jpg', bg: 'linear-gradient(135deg, #FCE7F3, #FBCFE8)',
    desc: '41 寸民谣吉他，送琴包、变调夹和一包备用弦，音准正常。',
    seller: '坤坤不困', sellerAvatar: 'img/avatar-kun.jpg',
    sold: false
  },
  {
    id: 5, title: '蓝牙耳机 · 双耳带充电仓', price: 88, cat: '数码',
    img: 'img/earbuds.jpg', bg: 'linear-gradient(135deg, #E0E7FF, #C7D2FE)',
    desc: '双耳蓝牙耳机，续航正常，充电仓有轻微使用痕迹，音质没问题。',
    seller: '小悦同学', sellerAvatar: 'img/avatar-yue.jpg',
    sold: true
  },
  {
    id: 6, title: '移动电源 10000mAh', price: 35, cat: '数码',
    img: 'img/powerbank.jpg', bg: 'linear-gradient(135deg, #DCFCE7, #BBF7D0)',
    desc: '10000mAh 充电宝，可给手机充两次左右，带原装数据线。',
    seller: '木子同学', sellerAvatar: 'img/avatar-muzi.jpg',
    sold: false
  }
];

/* 二手市场的分类按钮：renderCatBar() 直接按这个数组生成按钮，
   点哪个按钮，就用按钮上的 data-cat 去 filterByCat() 筛数据。
   这里的字符串必须和 goodsData 里的 cat 完全对应。 */
var goodsCats = ['全部', '数码', '图书教材', '生活家电', '运动户外', '乐器'];


/* ------------------------------------------------------------
   4. 社团风采（4 个）
   ------------------------------------------------------------
   字段说明：
   - name        ：社团名
   - slogan      ：一句话口号
   - members     ：成员数
   - metaLabel   ：第二个数据项的名称（舞种组 / 次月拍 / 项目 / 志愿时）
   - metaValue   ：第二个数据项的数值
   - img         ：横幅照片
   - bannerClass ：横幅底色类名（g1~g5，定义在 home.css 里）
   - link        ：点击进入社团详情页
   渲染函数：render.js → renderClubs(list)
   ------------------------------------------------------------ */
var clubsData = [
  { name: 'HIT Crew 街舞社',      slogan: '以舞会友，燃动校园',        members: 286, metaLabel: '舞种组', metaValue: 3,  img: 'img/club-dance.png',        bannerClass: 'g1', link: 'club.html' },
  { name: '摄影协会',             slogan: '记录光影，定格青春',        members: 342, metaLabel: '次月拍', metaValue: 12, img: 'img/club-photography.jpg',      bannerClass: 'g2', link: 'club.html' },
  { name: '编程协会 CodeCampus',  slogan: '用代码改变校园',            members: 218, metaLabel: '项目',   metaValue: 26, img: 'img/club-coding.webp',      bannerClass: 'g5', link: 'club.html' },
  { name: '青年志愿者协会',       slogan: '奉献 · 友爱 · 互助 · 进步', members: 526, metaLabel: '志愿时', metaValue: 98, img: 'img/club-volunteer.jpg', bannerClass: 'g3', link: 'club.html' }
];


/* ------------------------------------------------------------
   5. 失物招领（8 条）
   ------------------------------------------------------------
   字段说明：
   - name        ：物品名
   - place       ：拾到/丢失地点
   - status      ：状态，只有两种取值（渲染时会自动变成绿色/橙色小标签）
                   「待认领」= 有人捡到等认领；「寻找中」= 失主在找
   - img         ：实物照片
   - bannerClass ：底色类名
   - link        ：点击进入失物详情页
   渲染函数：render.js → renderLost(list)
   ------------------------------------------------------------ */
var lostData = [
  { name: '蓝色保温杯',           place: '大学生活动中心', status: '待认领', img: 'img/thermos.jpg',   bannerClass: 'g2', link: 'lost.html' },
  { name: '校园卡',               place: '第一食堂',       status: '待认领', img: 'img/campus-card.jpg',   bannerClass: 'g1', link: 'lost.html' },
  { name: '黑色蓝牙耳机（单耳）', place: '教学楼 B 座',    status: '待认领', img: 'img/earbuds.jpg', bannerClass: 'g3', link: 'lost.html' },
  { name: '灰色折叠雨伞',         place: '图书馆',         status: '待认领', img: 'img/umbrella.webp', bannerClass: 'g5', link: 'lost.html' },
  { name: '黑色双肩包（内有平板）', place: '教学楼 B 座',  status: '寻找中', img: 'img/backpack.webp',   bannerClass: 'g3', link: 'lost.html' },
  { name: '宿舍房卡',             place: '3 号宿舍楼',     status: '寻找中', img: 'img/dorm-key.jpg', bannerClass: 'g1', link: 'lost.html' },
  { name: '银色充电宝',           place: '东区操场',       status: '寻找中', img: 'img/powerbank.jpg',   bannerClass: 'g5', link: 'lost.html' },
  { name: '学生证',               place: '第一食堂',       status: '寻找中', img: 'img/student-card.jpg',   bannerClass: 'g2', link: 'lost.html' }
];
