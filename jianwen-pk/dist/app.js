const icons = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  home: '<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
  mountain: '<path d="m2 19 7-11 4 6 3-5 6 10z"/><circle cx="16" cy="5" r="1"/>',
  message: '<path d="M4 4h16v12H9l-5 4zM8 9h8m-8 3h5"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'
};
document.querySelectorAll('[data-icon]').forEach((element) => {
  element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[element.dataset.icon] + '</svg>';
});

const categories = [...document.querySelectorAll('.categories a')];
const feed = document.querySelector('.feed');
const detail = document.querySelector('.detail');
const commentsPanel = detail.querySelector('.comments');
const dialog = document.querySelector('dialog');
const postList = document.querySelector('.post-list');
const statusLine = document.querySelector('.feed-status');
const searchBox = document.querySelector('[role=search] input');
const feature = document.querySelector('.feature');
const topic = document.querySelector('.topic');
const layout = document.querySelector('.layout');
const masthead = document.querySelector('.masthead');
const siteBrand = masthead.querySelector('.brand');
const originalBrand = document.createDocumentFragment();
const brandDot = document.createElement('span');
brandDot.setAttribute('aria-hidden', 'true');
brandDot.textContent = '·';
originalBrand.append('知乎 ', brandDot, ' 演示');
const originalSearchLabel = searchBox.getAttribute('aria-label');
const dock = document.querySelector('.dock');
const sidebarWidth = window.matchMedia('(min-width: 861px)');
const channels = {热榜:'hot', 故事:'stories', 知识:'knowledge', 圈子:'circles'};
let feedRoute = '推荐';
let selectedPost;
let pending;
let sidebarLoaded = false;
let topicDetailBack = '#推荐';
const pkListRoute = 'PK';
const pkTopics = debates.map(round => {
  const key = round.route.split('/').pop();
  const demo = reviewCopy[key];
  return {...round, review: demo, votes: demo.demoVotes, recommended: key === 'red' ? round.posts[3] : round.recommended};
});
const campNames = ['正方', '反方', '不确定'];
const pkModeKey = 'jianwen.pk.display-mode';
const duelList = document.querySelector('.duels');
const pkModeButtons = document.querySelectorAll('[data-pk-mode-choice]');

function setPkMode(mode) {
  const displayMode = mode === 'pk' ? 'pk' : 'spectator';
  feature.dataset.pkMode = displayMode;
  duelList.dataset.pkMode = displayMode;
  for (const button of pkModeButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.pkModeChoice === displayMode));
  }
}

try { setPkMode(localStorage.getItem(pkModeKey)); } catch {}
for (const button of pkModeButtons) {
  button.onclick = () => {
    setPkMode(button.dataset.pkModeChoice);
    try { localStorage.setItem(pkModeKey, feature.dataset.pkMode); } catch {}
  };
}
const roundByPost = new Map(pkTopics.flatMap(round => round.posts.map(post => [post.id, round])));
const favoritePrefix = 'jianwen.review.favorite:';
const legacyFollowPrefix = 'jianwen.pk.follow/';
const topicLikesPrefix = 'jianwen.review.like:';
const pkFavoritesRoute = pkListRoute + '/收藏';

function isRoundSaved(round) {
  const saved = localStorage.getItem(favoritePrefix + round.route);
  if (saved !== null) return saved === 'true';
  const previousKey = legacyFollowPrefix + encodeURIComponent(round.route) + '/' + encodeURIComponent(round.roundId);
  return localStorage.getItem(previousKey) === '1';
}

window.addEventListener('storage', event => {
  if (!topic.hidden && (event.key === null || pkTopics.some(round => event.key === ballotKey(round)))) {
    refreshVotes();
  }
  if (event.key !== null && ![favoritePrefix, legacyFollowPrefix, topicLikesPrefix].some(prefix => event.key.startsWith(prefix))) return;
  if (!duelList.hidden) renderTopicList(isPkFavoritesRoute(decodeURIComponent(location.hash.slice(1))));
  if (!topic.hidden) {
    const round = pkTopics.find(item => item.route === decodeURIComponent(location.hash));
    if (round) renderTopicControls(round);
  }
});

function isPkFavoritesRoute(route) {
  return [pkFavoritesRoute, 'PK/关注', '见闻PK/关注', '关注'].includes(route);
}

function citationReference(post, number) {
  const group = element('span', 'review-reference');
  const trigger = element('button', 'review-ref-button', '[' + number + ']');
  trigger.type = 'button';
  trigger.setAttribute('aria-label', '预览出处 ' + number);
  trigger.setAttribute('aria-expanded', 'false');
  const pop = element('span', 'review-source');
  pop.hidden = true;
  const close = element('button', 'review-source-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', '收起出处预览');
  const meta = [post.author, Number.isInteger(post.votes) ? '赞同 ' + post.votes : '', post.published].filter(Boolean).join(' · ');
  const external = element('a', 'review-source-link', '查看原帖 ↗');
  external.href = post.url;
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  const snippet = post.id === 'ai-2084197375736820843'
    ? '但老板确实会因为AI能编程所以暂缓新程序员的招聘。'
    : (post.sourceSummary ? post.summary : (post.paragraphs.find(text => text.length > 28) ?? post.summary));
  const label = post.sourceSummary ? '内容摘要' : '原文节选';
  pop.append(element('strong','review-source-label','[' + number + '] ' + label), close,
    element('span','review-source-title',post.title));
  if (meta) pop.append(element('span','review-source-meta',meta));
  pop.append(element('span','review-source-text',snippet), external);
  const show = (value) => {
    pop.hidden = !value;
    trigger.setAttribute('aria-expanded', String(value));
    if (value) pop.classList.toggle('review-source-left', trigger.getBoundingClientRect().right + 328 > innerWidth);
  };
  group.addEventListener('mouseenter', () => show(true));
  group.addEventListener('mouseleave', () => { if (!group.matches(':focus-within')) show(false); });
  group.addEventListener('focusout', event => { if (!group.contains(event.relatedTarget)) show(false); });
  group.addEventListener('keydown', event => { if (event.key === 'Escape') { trigger.focus(); show(false); } });
  trigger.onclick = () => show(true);
  close.onclick = () => { trigger.focus(); show(false); };
  group.append(trigger, pop);
  return group;
}

function renderDebateSide(round, side, index, interactive = false) {
  const card = element('section', 'debate-side camp-' + index);
  const header = element('div', 'camp-header');
  const myVote = element('span', 'camp-my-vote', '我的投票');
  myVote.hidden = true;
  header.append(element('strong', 'camp-name', campNames[index]),
    element(interactive ? 'h3' : 'p', 'debate-stance', round.review?.stances?.[index] ?? side.stance), myVote);
  card.append(header);
  if (!interactive) {
    card.append(element('p', 'review-list-reason', round.review.listReasons[index]));
    return card;
  }
  const points = element('ul', 'debate-points');
  for (const [i, [point, post]] of side.points.entries()) {
    const number = index * 2 + i + 1;
    const [title, argument] = round.review?.points?.[number - 1] ?? [point, post.reason ?? post.summary];
    const item = element('li', '');
    item.append(element('strong','review-point-title',title + '。'), document.createTextNode(' ' + argument + ' '),
      citationReference(post, number));
    points.append(item);
  }
  card.append(points);
  const button = element('button', 'camp-vote', '投' + campNames[index]);
  button.type = 'button';
  const actions = element('div', 'pk-stance-actions');
  const reply = element('button', 'pk-stance-reply', '回应' + campNames[index]);
  reply.type = 'button';
  actions.append(button, reply);
  card.append(actions);
  return {card, myVote, button, reply};
}

function reviewControls(round, comment, count, inList = false) {
  const tools = element('div','review-controls');
  const discuss = recommendationAction('comment', count.toLocaleString('zh-CN') + ' 条评论').button;
  discuss.onclick = comment;
  if (inList) discuss.setAttribute('aria-expanded', 'false');

  const save = recommendationAction('favorite', '收藏');
  function updateSaved(saved) {
    const label = saved ? '取消收藏' : '收藏';
    const total = (round.review.demoFavorites + Number(saved)).toLocaleString('zh-CN');
    save.button.setAttribute('aria-pressed', String(saved));
    save.button.setAttribute('aria-label', inList ? label + '，' + total + ' 次收藏' : label);
    save.button.title = label;
    save.text.textContent = inList ? total : saved ? '已收藏' : '收藏';
  }
  updateSaved(isRoundSaved(round));
  save.button.onclick = () => {
    const saved = !isRoundSaved(round);
    localStorage.setItem(favoritePrefix + round.route, String(saved));
    updateSaved(saved);
    if (!saved && inList && isPkFavoritesRoute(decodeURIComponent(location.hash.slice(1)))) renderTopicList(true);
  };

  const share = recommendationAction('share', '分享').button;
  share.onclick = () => showReviewShare(round);
  tools.append(discuss, save.button);
  if (inList) {
    const like = recommendationAction('like', '喜欢');
    const key = topicLikesPrefix + round.route;
    function updateLiked(liked) {
      const label = liked ? '取消喜欢' : '喜欢';
      const total = (round.review.demoLikes + Number(liked)).toLocaleString('zh-CN');
      like.button.setAttribute('aria-pressed', String(liked));
      like.button.setAttribute('aria-label', label + '，' + total + ' 次喜欢');
      like.button.title = label;
      like.text.textContent = total;
    }
    updateLiked(localStorage.getItem(key) === 'true');
    like.button.onclick = () => {
      const liked = localStorage.getItem(key) !== 'true';
      localStorage.setItem(key, String(liked));
      updateLiked(liked);
    };
    tools.append(like.button);
  }
  tools.append(share);
  if (inList) {
    const menu = element('details', 'review-more');
    const trigger = element('summary', 'recommend-action', '···');
    trigger.setAttribute('aria-label', '更多操作');
    const copy = element('button', '', '复制对决链接');
    copy.type = 'button';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(new URL(round.route, location.href).href);
        copy.textContent = '已复制链接';
      } catch {
        menu.open = false;
        showReviewShare(round);
      }
    };
    menu.addEventListener('toggle', () => { if (!menu.open) copy.textContent = '复制对决链接'; });
    menu.append(trigger, copy);
    tools.append(menu);
  }
  return tools;
}

function renderTopicControls(round) {
  document.querySelector('.review-utility').replaceChildren(reviewControls(round,
    () => document.querySelector('.discussion').scrollIntoView({block:'start',behavior:'smooth'}),
    round.review.demoComments + reviewDiscussionMessages(round).filter(message => !message.example).length));
}

function reviewDiscussionMessages(round) {
  const prefix = 'jianwen.pk.discussion/' + voteKey(round) + '/';
  return Object.keys(localStorage).filter(key => key.startsWith(prefix)).flatMap(key => {
    try {
      const message = JSON.parse(localStorage.getItem(key));
      return message?.body && !message.title ? [message] : [];
    } catch { return []; }
  });
}

function renderRoundCard(round) {
  const card = element('article', 'duel-card');
  const title = element('h2', '');
  const link = element('a', '', round.title);
  link.href = round.route;
  title.append(link);
  const heading = element('header', 'review-list-topic-heading');
  const participants = element('span', 'review-list-participants');
  participants.append(element('strong', '', roundStats(round).total.toLocaleString('zh-CN')),
    element('span', '', '人参与投票'));
  heading.append(title, participants);
  const sides = element('div', 'debate-sides');
  sides.append(...round.sides.map((side,index) => renderDebateSide(round,side,index)));
  const comments = element('div','review-list-comments');
  comments.hidden = true;
  const remarks = reviewDiscussionMessages(round);
  if (remarks.length) {
    if (remarks.some(message => message.example)) comments.append(element('small', 'review-list-sample', '下方含模拟评论示例'));
    for (const message of remarks) comments.append(element('p','',message.author + '：' + message.body));
  } else {
    comments.append(element('p','','还没有收录评论'));
  }
  const actions = element('div','review-list-actions');
  const controls = reviewControls(round, event => {
    comments.hidden = !comments.hidden;
    event.currentTarget.setAttribute('aria-expanded', String(!comments.hidden));
  }, round.review.demoComments + remarks.filter(message => !message.example).length, true);
  const view = element('a','review-view','查看对决 ›');
  view.href = round.route;
  actions.append(controls,view);
  card.append(heading,sides,actions,comments);
  return card;
}
function renderTopicList(savedOnly) {
  duelList.classList.toggle('duels-index', !savedOnly);
  duelList.querySelector('h1').textContent = savedOnly ? '我的收藏' : '观点对决';
  duelList.querySelector('.my-duels').hidden = savedOnly;
  duelList.querySelector('.duels-back').hidden = !savedOnly;
  const rounds = pkTopics.filter(round => !savedOnly || isRoundSaved(round));
  const list = duelList.querySelector('.duel-list');
  list.replaceChildren(...rounds.map(renderRoundCard));
  if (!rounds.length) list.append(element('p','duel-empty','还没有收藏的 PK。点击话题下方的星标即可收藏。'));
}
function highlightCategory(route) {
  for (const link of categories) {
    if (link.hash === '#' + encodeURIComponent(route)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
const topicPosts = new Map([...nvidiaPosts, ...stagePosts, ...pkTopics.flatMap(round => round.posts)]
  .map(post => [post.id, post]));
const postsByUrl = new Map([...topicPosts.values()].map(post => [post.url, post]));

function matchTopicPost(post) {
  try {
    const url = new URL(post.url);
    return postsByUrl.get(url.origin + url.pathname.replace(/\/$/, '')) ?? post;
  } catch {
    return post;
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function detailHref(post) {
  return post.id ? '#帖子详情/' + post.id : '#帖子详情';
}

function topicPostLink(post, label) {
  const link = element('a', '', label);
  link.href = detailHref(post);
  link.addEventListener('click', () => {
    topicDetailBack = roundByPost.get(post.id)?.route ?? '#推荐';
  });
  return link;
}

function renderDebateDivider() {
  const divider = element('div', 'pk-versus');
  divider.append(element('b', '', 'VS'));
  return divider;
}

function renderRelatedPosts(round) {
  const list = document.querySelector('.related-post-list');
  const posts = [...new Map(round.posts.map(post => [post.url, post])).values()];
  // Use the end of a known year when the source only supplies a publication year.
  const sortDate = post => post.published || post.edited || (post.publishedYear ? post.publishedYear + '-12-31' : '9999-12-31');
  posts.sort((first, second) => sortDate(first).localeCompare(sortDate(second)));
  list.replaceChildren(...posts.map(post => {
    const item = element('li', 'related-post');
    item.append(topicPostLink(post, post.title));
    const date = post.published || post.publishedYear || post.edited;
    if (post.author || date) {
      const meta = element('p', 'related-post-meta');
      if (post.author) meta.append(post.author);
      if (date) {
        if (post.author) meta.append(' · ');
        const time = element('time', '', post.edited && !post.published ? '编辑于 ' + date : String(date));
        time.dateTime = String(date);
        meta.append(time);
      }
      item.append(meta);
    }
    return item;
  }));
}

function renderTopic(round) {
  const viewpoints = document.querySelector('.viewpoints');
  const entries = round.sides.map((side, index) => renderDebateSide(round, side, index, true));
  const neutral = element('button', 'camp-vote neutral-vote', '不确定');
  neutral.type = 'button';
  const neutralRow = element('div', 'review-neutral-row');
  neutralRow.append(neutral);
  viewpoints.replaceChildren(entries[0].card, renderDebateDivider(), entries[1].card, neutralRow);
  document.querySelector('.topic-title').textContent = round.title;
  const insight = document.querySelector('.review-insight');
  insight.hidden = !round.review?.insight;
  if (!insight.hidden) insight.replaceChildren(element('strong','','✦  AI 洞察'), element('p','',round.review.insight));
  renderTopicControls(round);
  renderRelatedPosts(round);
  return setupVoting([...entries, {button: neutral}], round);
}

function renderCommentList(remarks) {
  const list = element('ul', 'comment-list');
  for (const remark of remarks) {
    const data = typeof remark === 'string' ? {content: remark} : remark;
    const item = element('li', 'comment-floor');
    const metadata = [
      data.date,
      Number.isInteger(data.likes) ? '赞同 ' + data.likes.toLocaleString('zh-CN') : ''
    ].filter(Boolean).join(' · ');
    if (data.author) item.append(element('strong', 'comment-author', data.author));
    item.append(element('p', 'comment-text', data.content));
    if (metadata) item.append(element('p', 'comment-meta', metadata));
    if (data.replies?.length) item.append(renderCommentList(data.replies));
    list.append(item);
  }
  return list;
}

function countRemarks(remarks) {
  return remarks.reduce((count, remark) => count + 1 + countRemarks(remark.replies ?? []), 0);
}

function renderComments(post, panel = commentsPanel, interactions = detail.querySelector('.detail-interactions'), toolbar = null) {
  const container = panel.querySelector('.comment-content');
  const collected = panel.querySelector('.comment-count');
  interactions.replaceChildren();
  panel.open = false;
  container.replaceChildren();
  const remarks = post?.remarks ?? [];
  const count = countRemarks(remarks);
  collected.textContent = '已收录 ' + count + ' 条';

  if (!toolbar && Number.isInteger(post?.votes)) {
    interactions.append(element('span', 'interaction-votes', '赞同 ' + post.votes.toLocaleString('zh-CN')));
  }
  const toggle = toolbar?.comment ?? element('button', 'interaction-comments');
  const commentText = toolbar?.commentText ?? toggle;
  const updateCommentLabel = (total) => {
    commentText.textContent = panel.open ? '收起评论' :
      Number.isInteger(total) ? total.toLocaleString('zh-CN') + ' 条评论' : '查看评论';
    toggle.setAttribute('aria-expanded', String(panel.open));
  };
  let commentTotal = post?.comments;
  if (toolbar) toolbar.setCommentTotal = (total) => {
    commentTotal = total;
    updateCommentLabel(commentTotal);
  };
  updateCommentLabel(commentTotal);
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', panel.id);
  toggle.onclick = () => { panel.open = !panel.open; };
  panel.ontoggle = () => updateCommentLabel(commentTotal);
  if (!toolbar) interactions.append(toggle);

  if (!count) {
    container.append(element('p', 'comment-empty', '本 Demo 暂未收录评论'));
    return;
  }
  container.append(renderCommentList(remarks));
}

function readingText(post) {
  const reading = element('div', 'reading-text');
  for (const paragraph of post.paragraphs) reading.append(element('p', '', paragraph));
  return reading;
}

function authorLine(post, note) {
  const byline = element('div', 'reader-byline');
  if (post.avatar) {
    const image = element('img', 'reader-avatar');
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => image.remove();
    image.src = post.avatar;
    byline.append(image);
  }
  byline.append(element('strong', '', post.author), element('span', '', note));
  return byline;
}

const recommendationIcons = {
  up: 'M12 5l8 13H4z',
  down: 'M4 6h16l-8 13z',
  comment: 'M12 3a9 9 0 0 0-5 16.5L11 22v-2h1a8.5 8.5 0 0 0 0-17z',
  favorite: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  like: 'M12 21 3.5 13A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 8.5 7z',
  share: 'M22 11 13 3v5C7 8 3 13 2 20c3-4 6-6 11-6v5z'
};

function recommendationAction(kind, label) {
  const button = element('button', 'recommend-action');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', recommendationIcons[kind]);
  icon.append(path);
  const text = element('span', '', label);
  button.append(icon, text);
  return {button, text};
}

function recommendationToolbar(post, panel) {
  const row = element('div', 'recommend-actions');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', '帖子互动');
  const up = recommendationAction('up', '赞同');
  const down = recommendationAction('down', '反对');
  const comment = recommendationAction('comment', '评论');
  const favorite = recommendationAction('favorite', '收藏');
  const like = recommendationAction('like', '喜欢');
  const share = recommendationAction('share', '分享');
  up.button.classList.add('recommend-vote');
  down.button.classList.add('recommend-vote', 'recommend-down');
  down.text.classList.add('visually-hidden');
  const key = 'jianwen-recommend:' + post.id;
  let reactions = {};
  try { reactions = JSON.parse(localStorage.getItem(key)) ?? {}; } catch {}
  const buttons = {up: up.button, down: down.button, favorite: favorite.button, like: like.button};
  const updateReactions = () => {
    for (const [kind, button] of Object.entries(buttons)) {
      button.setAttribute('aria-pressed', String(Boolean(reactions[kind])));
    }
  };
  for (const [kind, button] of Object.entries(buttons)) {
    button.onclick = () => {
      reactions[kind] = !reactions[kind];
      if (reactions[kind] && kind === 'up') reactions.down = false;
      if (reactions[kind] && kind === 'down') reactions.up = false;
      try { localStorage.setItem(key, JSON.stringify(reactions)); } catch {}
      updateReactions();
    };
  }
  updateReactions();

  const shareLink = element('input', 'recommend-share-link');
  shareLink.readOnly = true;
  shareLink.hidden = true;
  shareLink.setAttribute('aria-label', '帖子链接');
  const feedback = element('span', 'visually-hidden');
  feedback.setAttribute('role', 'status');
  share.button.onclick = async () => {
    const url = new URL(detailHref(post), location.href);
    url.search = '';
    try {
      if (navigator.share) await navigator.share({title: post.title, url: url.href});
      else await navigator.clipboard.writeText(url.href);
      shareLink.hidden = true;
      if (!navigator.share) {
        share.text.textContent = '已复制链接';
        feedback.textContent = '已复制帖子链接';
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
      shareLink.value = url.href;
      shareLink.hidden = false;
      shareLink.select();
    }
  };

  const toolbar = {comment: comment.button, commentText: comment.text};
  renderComments(post, panel, row, toolbar);
  row.append(up.button, down.button, comment.button, favorite.button, like.button, share.button);
  const setCount = (action, name, value, prefix = '') => {
    const label = Number.isSafeInteger(value) && value >= 0 ?
      prefix + value.toLocaleString('zh-CN') : name;
    action.text.textContent = label;
    action.button.setAttribute('aria-label', label === name ? name : name + ' ' + value.toLocaleString('zh-CN'));
  };
  const updateMetrics = (metrics) => {
    setCount(up, '赞同', metrics.votes ?? post.votes, '赞同 ');
    setCount(favorite, '收藏', metrics.favorites ?? post.favorites);
    setCount(like, '喜欢', metrics.likes ?? post.likes);
    toolbar.setCommentTotal(metrics.comments ?? post.comments);
  };
  updateMetrics(post);

  return [row, shareLink, feedback];
}

const feedPreviews = new WeakMap();

function fitFeedPreview(preview) {
  const content = feedPreviews.get(preview);
  if (!content || preview.hidden || !preview.clientWidth) return;
  const {textNode, text} = content;
  const maxHeight = Number.parseFloat(getComputedStyle(preview).lineHeight) * 2;
  textNode.data = text + ' ';
  if (preview.getBoundingClientRect().height <= maxHeight + 1) return;

  const chars = Array.from(text);
  let fit = 0;
  let end = chars.length;
  while (fit < end) {
    const middle = Math.ceil((fit + end) / 2);
    textNode.data = chars.slice(0, middle).join('').trimEnd() + '… ';
    if (preview.getBoundingClientRect().height <= maxHeight + 1) fit = middle;
    else end = middle - 1;
  }
  textNode.data = chars.slice(0, fit).join('').trimEnd() + '… ';
}

function updateFeedPreviews() {
  for (const preview of postList.querySelectorAll('.recommend-card .summary')) fitFeedPreview(preview);
}

let feedPreviewWidth;
new ResizeObserver(([entry]) => {
  const width = entry.contentRect.width;
  if (width === feedPreviewWidth) return;
  feedPreviewWidth = width;
  updateFeedPreviews();
}).observe(postList);
document.fonts.ready.then(updateFeedPreviews);

function appendRecommendation(card, post) {
  card.classList.add('recommend-card');
  const title = element('h2', 'post-title');
  const link = element('a', '', post.title);
  link.href = detailHref(post);
  link.onclick = () => { topicDetailBack = '#推荐'; };
  title.append(link);
  const round = roundByPost.get(post.id);
  const preview = element('p', 'summary');
  const author = post.author ? post.author + '：' : '';
  const text = (round.review?.readingPreview ?? post.paragraphs.join(' ')).replace(/\s+/g, ' ').trim();
  if (author) preview.append(element('span', 'review-feed-author', author));
  const textNode = document.createTextNode(text + ' ');
  preview.append(textNode);
  feedPreviews.set(preview, {textNode, text});
  const prompt = element('div', 'review-feed-prompt');
  if (round.review?.counter) {
    const more = element('a','review-view','查看对决 ›');
    more.href = round.route;
    prompt.append(element('strong','','✦  看山发现不同观点'),element('p','',round.review.counter),more);
  }
  const body = readingText(post);
  body.prepend(element('p', 'article-credit', post.credit ?? '整理自知乎'));
  body.hidden = true;
  body.id = 'reading-' + post.id;
  const expand = element('button', 'expand-reading', '阅读全文');
  expand.type = 'button';
  expand.setAttribute('aria-controls', body.id);
  expand.setAttribute('aria-expanded', 'false');
  const excerpt = element('div', 'recommend-excerpt');
  expand.onclick = () => {
    const opening = body.hidden;
    body.hidden = !opening;
    preview.hidden = opening;
    expand.textContent = opening ? '收起全文' : '阅读全文';
    expand.setAttribute('aria-expanded', String(opening));
    if (opening) excerpt.append(expand);
    else {
      preview.append(expand);
      fitFeedPreview(preview);
      title.scrollIntoView({block:'nearest'});
    }
    expand.focus({preventScroll:true});
  };
  preview.append(expand);
  const panel = commentsPanel.cloneNode(true);
  panel.id = 'comments-' + post.id;
  excerpt.append(preview, body);
  card.append(title, excerpt);
  queueMicrotask(() => fitFeedPreview(preview));
  if (prompt.childElementCount) card.append(prompt);
  card.append(...recommendationToolbar(post, panel), panel);
}

function appendPost(container, post, detailView = false) {
  if (!post) return;
  const text = document.createElement('div');
  const heading = element('h2', 'post-title');
  if (detailView) {
    heading.textContent = post.title;
  } else {
    const link = element('a', '', post.title);
    link.href = detailHref(post);
    link.addEventListener('click', () => {
      if (post.id) topicDetailBack = '#' + encodeURIComponent(feedRoute);
      else selectedPost = post;
    });
    heading.append(link);
  }
  text.append(heading);
  if ((!detailView || !post.paragraphs) && post.summary) {
    text.append(element('p', 'summary', post.summary.replace(/<\/?em>/gi, '')));
  }
  const metadata = [
    post.author,
    detailView ? post.published : '',
    !detailView && Number.isInteger(post.votes) ? '赞同 ' + post.votes.toLocaleString('zh-CN') : '',
    !detailView && Number.isInteger(post.comments) ? '评论 ' + post.comments.toLocaleString('zh-CN') : ''
  ].filter(Boolean).join(' · ');
  if (detailView && post.paragraphs) text.append(authorLine(post, post.published));
  else if (metadata) text.append(element('p', 'metadata', metadata));
  if (detailView && post.paragraphs) {
    text.append(element('p', 'article-credit', post.credit ?? '整理自知乎'), readingText(post));
  }
  if (detailView && (!post.paragraphs || post.sourceSummary)) {
    const original = element('a', 'detail-link', '查看知乎原文');
    original.href = post.url;
    original.target = '_blank';
    original.rel = 'noopener noreferrer';
    text.append(original);
  }
  container.append(text);
  if (post.image) {
    const image = element('img', 'post-image');
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => image.remove());
    image.src = post.image;
    container.append(image);
  }
}

function searchDemoPosts(feeds, query) {
  const keywords = query.toLowerCase().split(/\s+/);
  const posts = [...topicPosts.values(), ...Object.values(feeds).flat()];
  const seen = new Set();
  return posts.filter(post => {
    const url = new URL(post.url);
    const key = url.origin + url.pathname;
    if (seen.has(key)) return false;
    const text = [post.title, post.summary, post.author].filter(Boolean).join(' ').toLowerCase();
    if (!keywords.every(keyword => text.includes(keyword))) return false;
    seen.add(key);
    return true;
  }).slice(0, 30);
}

async function loadFeed(channel, query) {
  const request = new AbortController();
  pending = request;
  statusLine.textContent = '正在加载';
  statusLine.hidden = false;
  try {
    const feeds = demoFeeds;
    const items = channel === 'search' ? searchDemoPosts(feeds, query) : (feeds[channel] ?? []);
    if (pending !== request) return;
    for (const item of items) {
      const card = element('article', 'post-card');
      appendPost(card, matchTopicPost(item));
      postList.append(card);
    }
    postList.classList.toggle('empty-feed', items.length === 0);
    statusLine.textContent = '演示帖子中没有找到匹配内容';
    statusLine.hidden = channel !== 'search' || items.length > 0;
  } catch {
    if (pending !== request) return;
    statusLine.textContent = '暂时无法加载';
  }
}

async function loadSidebar() {
  if (sidebarLoaded || !sidebarWidth.matches) return;
  sidebarLoaded = true;
  try {
    const {hot: items = []} = demoFeeds;
    const list = document.querySelector('.side-hot');
    for (const result of items.slice(0, 5)) {
      const post = matchTopicPost(result);
      const item = document.createElement('li');
      const link = element('a', '', post.title);
      link.href = detailHref(post);
      link.addEventListener('click', () => {
        if (post.id) topicDetailBack = '#' + encodeURIComponent(feedRoute);
        else selectedPost = post;
        if (!detail.hidden) syncRoute();
      });
      item.append(link);
      list.append(item);
    }
  } catch {
    sidebarLoaded = false;
  }
}

function syncRoute() {
  let route;
  try { route = decodeURIComponent(location.hash.slice(1)); } catch { route = ''; }
  if (route === '见闻PK') route = pkListRoute;
  const currentRound = pkTopics.find(item => item.route === '#' + route);
  const onTopic = Boolean(currentRound);

  const onFeature = onTopic;
  const savedOnly = isPkFavoritesRoute(route);
  const listing = route === pkListRoute || savedOnly;
  duelList.hidden = !listing;
  topic.hidden = !onTopic;
  feature.hidden = !onFeature;
  masthead.hidden = onFeature && !onTopic;
  layout.hidden = onFeature || listing;
  dock.hidden = onFeature && !onTopic;
  const isRecommendation = !route || route === '推荐' ||
    (!currentRound && !listing && !route.startsWith('搜索:') && !route.startsWith('帖子详情') &&
      !categories.some(link => decodeURIComponent(link.hash.slice(1)) === route));
  const reviewDesign = onTopic || listing || isRecommendation;
  document.body.classList.toggle('review-design', reviewDesign);
  siteBrand.replaceChildren(reviewDesign ? '见闻' : originalBrand.cloneNode(true));
  const searchLabel = reviewDesign ? '搜索演示帖子' : originalSearchLabel;
  searchBox.placeholder = searchLabel;
  searchBox.setAttribute('aria-label', searchLabel);
  document.title = onFeature ? '见闻' : '知乎 · 演示';
  if (listing) {
    highlightCategory(savedOnly ? pkFavoritesRoute : pkListRoute);
    renderTopicList(savedOnly);
    return;
  }
  if (onFeature) {
    highlightCategory(pkListRoute);
    refreshVotes(currentRound);
    const back = document.querySelector('#feature-back');
    back.href = '#' + pkListRoute;
    back.textContent = '返回 PK 列表';
    return;
  }
  const topicPost = route.startsWith('帖子详情/') ? topicPosts.get(route.slice('帖子详情/'.length)) : undefined;
  const onDetail = Boolean(topicPost) || route === '帖子详情';
  if (!onDetail) {
    const query = route.startsWith('搜索:') ? route.slice(3).trim().slice(0, 100) : '';
    feedRoute = query ? '搜索:' + query : categories.some(link => decodeURIComponent(link.hash.slice(1)) === route) ? route : '推荐';
    highlightCategory(feedRoute);
    pending?.abort();
    pending = undefined;
    statusLine.hidden = true;
    postList.replaceChildren();
    postList.classList.add('empty-feed');
    document.querySelector('#section-title').textContent = query ? '搜索结果 · ' + query : feedRoute;
    document.querySelector('#section-title').classList.toggle('visually-hidden', !query);

    if (query) searchBox.value = query;
    const channel = query ? 'search' : channels[feedRoute];
    if (channel) void loadFeed(channel, query);
    if (feedRoute === '推荐') {
      for (const round of pkTopics) {
        const card = element('article', 'post-card');
        appendRecommendation(card, round.recommended);
        postList.append(card);
      }
      postList.classList.remove('empty-feed');
    }
  } else {
    highlightCategory(feedRoute === pkListRoute ? '推荐' : feedRoute);
    const article = document.querySelector('.article-body');
    article.replaceChildren();
    const post = topicPost ?? selectedPost;
    appendPost(article, post, true);
    renderComments(post);

    const back = document.querySelector('#back');
    back.href = topicPost ? topicDetailBack : '#' + encodeURIComponent(feedRoute);
    back.textContent = topicPost && topicDetailBack === roundByPost.get(topicPost.id)?.route ? '返回 PK' : '返回栏目';
  }
  feed.hidden = onDetail;
  document.querySelector('.feed-compose').hidden = onDetail || feedRoute !== '推荐';
  detail.hidden = !onDetail;
  void loadSidebar();
}

document.querySelectorAll('[data-panel]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelector('#panel-title').textContent = button.dataset.panel;
    dialog.showModal();
  });
});
document.querySelector('[role=search]').addEventListener('submit', (event) => {
  event.preventDefault();
  const query = searchBox.value.trim();
  if (!query) return;
  const hash = '#' + encodeURIComponent('搜索:' + query);
  if (location.hash === hash) syncRoute();
  else location.hash = hash;
});
window.addEventListener('hashchange', () => {
  syncRoute();
  window.scrollTo(0, 0);
});
sidebarWidth.addEventListener('change', loadSidebar);
let activeRound;
let updateScores;
function refreshVotes(round = activeRound) {
  if (!round) return;
  if (activeRound !== round) {
    activeRound = round;
    updateScores = renderTopic(round);
  }
  updateScores();
}
window.addEventListener('pageshow', () => {
  if (!topic.hidden) refreshVotes();
});
syncRoute();

const sharePanel = document.querySelector('#share-panel');
const shareStatus = sharePanel.querySelector('[role=status]');
const nativeShare = sharePanel.querySelector('.native-share');
const manualCopy = sharePanel.querySelector('textarea');
let invitation;
function showReviewShare(round) {
  if (!round) return;
  const url = new URL(location.pathname, location.origin);
  url.hash = round.route;
  invitation = {text: round.title + '。来 PK 说说你站哪边。', url: url.href};
  sharePanel.querySelector('.invite-text').textContent = invitation.text;
  manualCopy.value = invitation.text + '\n' + invitation.url;
  manualCopy.hidden = true;
  shareStatus.textContent = '';
  nativeShare.hidden = !navigator.share || (navigator.canShare && !navigator.canShare(invitation));
  sharePanel.showModal();
}
sharePanel.querySelector('.copy-invite').onclick = async () => {
  try {
    await navigator.clipboard.writeText(manualCopy.value);
  } catch {
    manualCopy.hidden = false;
    manualCopy.focus();
    manualCopy.select();
    if (!document.execCommand('copy')) {
      shareStatus.textContent = '请手动复制上方选中的文案和链接';
      return;
    }
    manualCopy.hidden = true;
  }
  shareStatus.textContent = '已复制，可粘贴到微信好友或群聊';
};
nativeShare.onclick = async () => {
  try { await navigator.share(invitation); }
  catch (error) {
    if (error.name !== 'AbortError') shareStatus.textContent = '请使用「复制邀请文案和链接」分享';
  }
};
window.addEventListener('hashchange', () => { if (sharePanel.open) sharePanel.close(); });
