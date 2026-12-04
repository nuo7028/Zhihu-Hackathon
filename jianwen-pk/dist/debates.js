function debateSource(id, url, title, author, summary, dates = {}) {
  return {id, url, title, author, summary, paragraphs: [summary], credit: '出处摘要', sourceSummary: true, ...dates};
}

const redPosts = [
  debateSource('red-market', 'https://zhuanlan.zhihu.com/p/669572019', '短剧行业深度报告', '慧博', '短剧用短时长讲连续故事，适合通勤、吃饭等碎片时间。', {publishedYear: '2023'}),
  debateSource('red-format', 'https://www.zhihu.com/tardis/zm/art/684747560', '2024 年短剧行业专题报告合集', '', '小程序短剧通常在每集末尾留悬念，吸引用户解锁下一集。', {publishedYear: '2024'}),
  debateSource('red-attention', 'https://zhuanlan.zhihu.com/p/2029635748005955218', '字节成立“红果电商”', '', '文章讨论短剧如何靠快节奏和密集反转吸引持续观看。'),
  debateSource('red-relax', 'https://www.zhihu.com/en/answer/110443597083', '红果短剧的观看体验', '简朴曲奇', '答主说，下班累了就找部轻松的短剧看，可以不买会员。')
];

const debates = [
  {
    route: '#见闻/programmers', title: 'AI 出来，程序员就没活路了', posts: programmerPosts, recommended: programmerPosts[0],
    votes: [69, 30],
    sides: [
      {stance: 'AI 能干这活，公司就会少招人。', points: [
        ['公司先用 AI 顶上，少招新人', programmerPosts[0]],
        ['简单的开发活最先被替代', debateSource('ai-entry', 'https://zhuanlan.zhihu.com/p/2036111978007983132', '2026 年，不会 AI 的程序员真的会被淘汰吗？', 'AI技能研究所', '文章认为低复杂度的软件交付最容易被 AI 接手。')]
      ]},
      {stance: 'AI 会写代码，活儿还得有人做。', points: [
        ['搞清需求、检查代码还得靠人', debateSource('ai-old', 'https://www.zhihu.com/en/answer/148934031', 'DeepCoder 出来后，程序员还要做什么？', '圆角骑士魔理沙', '早期讨论预测 AI 会帮助写代码，需求描述和人工审核仍由人负责。', {edited: '2022-05-13'})],
        ['开发变便宜，会有更多项目开工', programmerPosts[1]]
      ], archive: [0, '旧帖 · 那时就有人说，生成代码还得有人检查']}
    ]
  },
  {
    route: '#见闻/red', title: '红果是毒药', posts: redPosts, recommended: redPosts[2], votes: [42, 37],
    sides: [
      {stance: '说好看一集，一刷就是一晚上。', points: [
        ['每集卡在最想看下去的地方', redPosts[1]],
        ['反转太密，一集接一集', redPosts[2]]
      ], archive: [0, '2024 年旧帖 · 每集结尾为什么都要留悬念']},
      {stance: '我就下班看个乐，哪有那么严重？', points: [
        ['下班累了，免费刷几集就能放松', redPosts[3]],
        ['等车吃饭那几分钟，正好够看一集', redPosts[0]]
      ], archive: [1, '2023 年旧帖 · 有人就靠这几分钟放松']}
    ]
  },
  {
    route: '#见闻/gta6', title: 'GTA 6 就是一款女权游戏', posts: gtaPosts, recommended: gtaPosts[1], votes: [35, 44],
    sides: [
      {stance: '这回 GTA 就是在搞女权。', points: [
        ['给男主安排家务，有意改写老 GTA 的男主形象', gtaPosts[1]],
        ['开场花不少篇幅讲家务和恋爱', gtaPosts[2]]
      ], archive: [1, '知乎旧帖 · 《战地 5》也曾为女性角色吵过', debateSource('gta-old', 'https://www.zhihu.com/en/answer/904323728', '如何评价《战地 5》太平洋战场？', 'Stephen Murry', '答主比较了女性士兵设置和战场氛围对沉浸感的影响。', {edited: '2019-11-21'})]},
      {stance: '女主角当主角，怎么就叫女权游戏？', points: [
        ['家务戏让两个人的关系更可信', gtaPosts[2]],
        ['犯罪和劫案仍然是剧情重点', gtaPosts[4]]
      ]}
    ]
  },
  {
    route: '#见闻/fish', title: '大肥鱼就是在吃白饭', posts: fishPosts, recommended: fishPosts[1], votes: [36, 43],
    sides: [
      {stance: 'Token 吃了，活还得我干。', points: [
        ['代码只写了一半，还得自己收尾', fishPosts[2]],
        ['梗图很火，使用中的问题还在', fishPosts[1]]
      ]},
      {stance: '能帮我干活，也能陪我聊。', points: [
        ['卡文没灵感时，可以帮忙出思路', debateSource('fish-write', 'https://www.zhihu.com/question/11518426159/answer/130593856841', '如何利用 DeepSeek 辅助网文创作？', '', '回答分享了用 DeepSeek 帮忙想题材、搭框架和处理卡文的思路。')],
        ['聊天和二创本身也有乐趣', fishPosts[0]]
      ], archive: [1, '2014 年旧帖 · 十多年前，我们就在群里和 AI 聊天', debateSource('fish-old', 'https://www.zhihu.com/en/answer/26461057', '如何看待微信封杀小冰？', '冯宝宝', '讨论记录了微软小冰进入微信群早期遇到的不回复和答非所问。', {edited: '2014-06-05'})]}
    ]
  },
  {
    route: '#见闻/riemann', title: 'AI 一旦证明黎曼猜想，数学家的研究就失去意义了', posts: riemannPosts, recommended: riemannPosts[2], votes: [33, 46],
    sides: [
      {stance: 'AI 都能解了，还研究什么？', points: [
        ['借助 AI，新手也能参与攻克高难度问题', debateSource('math-students', 'https://zhuanlan.zhihu.com/p/2082466297514817279', '两名高中生用 AI 参与证明数学难题', '新智元', '报道介绍了两名高中生在博士后和 AI 辅助下参与解决一个数学问题。')],
        ['写证明、查证明，机器都可以帮忙', debateSource('math-check', 'https://zhuanlan.zhihu.com/p/2087931088555488096', '庞加莱猜想的机器验证', '新智元', '文章讨论利用 AI 将已有证明写成形式化代码，再通过计算机检查。')]
      ]},
      {stance: '解出一道题，不等于做完了数学。', points: [
        ['找出关键思路，才知道怎么用到下一题', riemannPosts[2]],
        ['解出猜想，还会冒出新的问题', riemannPosts[3]]
      ], archive: [1, '2019 年旧帖 · 四色定理，人怎么和计算机一起证明', debateSource('math-old', 'https://www.zhihu.com/en/answer/792074245', '有哪些难题是用计算机解决或验证的？', '一GS一', '答主以四色定理为例，说明如何由人归约问题，再由计算机逐个检查。', {edited: '2019-08-17'})]}
    ]
  }
].map(round => ({
  ...round,
  roundId: 'debate-1',
  posts: [...new Map([...round.posts, ...round.sides.flatMap(side =>
    [...side.points.map(([,post]) => post), ...(side.archive?.[2] ? [side.archive[2]] : [])]
  )].map(post => [post.id, post])).values()]
}));
