function voteKey(round) {
  return 'jianwen.pk.vote/' + encodeURIComponent(round.route) + '/' + encodeURIComponent(round.roundId);
}

// Keep the prior key for comment storage, but require explicit confirmation in this ballot.
function ballotKey(round) {
  return voteKey(round) + '/confirmed';
}

function selectedVote(round) {
  const value = localStorage.getItem(ballotKey(round));
  return round.votes.findIndex((_, i) => String(i) === value);
}

function roundStats(round) {
  let selected = -1;
  try { selected = selectedVote(round); } catch { /* Storage can be unavailable in private mode. */ }
  const votes = round.votes.map((count, i) => count + Number(i === selected));
  const total = votes.reduce((sum,count) => sum+count, 0);
  const exact = votes.map(count => total ? count * 100 / total : 0);
  const shares = exact.map(Math.floor);
  const remainderOrder = shares.map((share, index) => index)
    .sort((a,b) => (exact[b] - shares[b]) - (exact[a] - shares[a]));
  const remainder = total ? 100 - shares.reduce((sum,share) => sum + share, 0) : 0;
  for (const index of remainderOrder.slice(0, remainder)) shares[index]++;
  return {selected, votes, shares, total};
}

function setupVoting(entries, round) {
  const results = document.querySelector('.debate-results');
  const bars = results.querySelector('.debate-bars');
  const totalLabel = results.querySelector('.review-participant-total');
  const feedback = document.querySelector('.vote-status');
  feedback.textContent = '';
  const discussion = setupDiscussion(round);
  let previousScore;
  const voteLabels = entries.map(({button}) => button.textContent);
  const segments = entries.map((_, index) => element('span', 'review-vote-segment camp-' + index));
  bars.replaceChildren(segments[0], segments[2], segments[1]);

  function refresh() {
    const {selected, votes, shares, total} = roundStats(round);
    results.hidden = selected < 0;
    if (selected === previousScore) return;
    previousScore = selected;
    totalLabel.textContent = selected < 0 ? '' : total.toLocaleString('zh-CN') + ' 人参与';
    entries.forEach(({card, button, myVote}, index) => {
      const chosen = index === selected;
      if (card) {
        card.classList.toggle('is-voted', chosen);
        button.textContent = chosen ? '已投票' : voteLabels[index];
      }
      if (myVote) myVote.hidden = !chosen;
      button.setAttribute('aria-pressed', String(chosen));
      if (selected < 0) return;
      const segment = segments[index];
      segment.textContent = campNames[index] + ' ' + shares[index] + '%';
      segment.title = campNames[index] + ' · ' + votes[index].toLocaleString('zh-CN') + ' 票';
      segment.style.flexGrow = shares[index];
    });
    feedback.textContent = '';
    discussion.render();
  }

  entries.forEach(({button, reply}, index) => {
    if (reply) reply.onclick = () => discussion.replyToCamp(index);
    button.onclick = async () => {
      try {
        const key = ballotKey(round);
        const save = () => localStorage.setItem(key, String(index));
        if (navigator.locks) await navigator.locks.request(key, save);
        else save();
        refresh();
      } catch {
        feedback.textContent = '浏览器未能保存这一票，请重试。';
      }
    };
  });
  return refresh;
}
function renderPostBody(container, body) {
  for (const line of body.split('\n')) {
    const quoted = line.startsWith('> ');
    const paragraph = element(quoted ? 'blockquote' : 'p', '');
    const text = quoted ? line.slice(2) : line;
    let last = 0;
    for (const match of text.matchAll(/\*\*([^*]+)\*\*/g)) {
      paragraph.append(text.slice(last, match.index), element('strong', '', match[1]));
      last = match.index + match[0].length;
    }
    paragraph.append(text.slice(last) || (last === 0 ? '\u00a0' : ''));
    container.append(paragraph);
  }
}

function setupDiscussion(round) {
  const panel = document.querySelector('.discussion');
  const form = panel.querySelector('form');
  const input = form.querySelector('input');
  const cancel = form.querySelector('.cancel-reply');
  const target = form.querySelector('.reply-target');
  const list = panel.querySelector('.talk-list');
  const personalPosts = document.querySelector('.my-topic-post-list');
  const status = panel.querySelector('.talk-status');
  const count = panel.querySelector('.pk-comment-count');
  const sortButtons = [...panel.querySelectorAll('[data-pk-sort]')];
  const prefix = 'jianwen.pk.discussion/' + voteKey(round) + '/';
  let parent = null;
  let replyCamp = null;
  let sort = 'default';
  const likeKey = 'jianwen.pk.likes/' + voteKey(round);

  function replyTo(message, camp = null) {
    parent = message?.id ?? null;
    replyCamp = camp;
    const showTarget = parent !== null || replyCamp !== null;
    cancel.hidden = target.hidden = !showTarget;
    target.textContent = parent ? '回复 ' + message.author : campNames[camp] ? '正在回应 ' + campNames[camp] : '';
    form.querySelector('[type=submit]').textContent = showTarget ? '发表回复' : '发表';
  }

  function replyToCamp(camp) {
    replyTo(null, camp);
    input.focus();
  }

  for (const button of sortButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.pkSort === sort));
    button.onclick = () => {
      sort = button.dataset.pkSort;
      for (const control of sortButtons) control.setAttribute('aria-pressed', String(control === button));
      render();
    };
  }

  function likedIds() {
    try { return new Set(JSON.parse(localStorage.getItem(likeKey) ?? '[]')); }
    catch { return new Set(); }
  }
  input.value = status.textContent = '';
  replyTo(null);
  cancel.onclick = () => { replyTo(null); input.focus(); };
  function render() {
    const messages = [];
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(prefix)) messages.push(JSON.parse(localStorage.getItem(key)));
      }
    } catch { status.textContent = '当前浏览器未能读取讨论记录'; }
    if (round.route === '#见闻/fish') {
      const examples = [
        {id:'preview-lin',parent:null,author:'小林',camp:0,likes:12,example:true,body:'它有次把报错修没了。后来我才发现，它把报错的那段代码删了。',time:Date.UTC(2026,10,28,12)},
        {id:'preview-cen',parent:'preview-lin',author:'阿岑',camp:1,likes:5,example:true,body:'我也碰过。后来只让它帮我找排查方向，确实快了不少。',time:Date.UTC(2026,10,29,12)}
      ];
      const present = new Set(messages.map(message => message.id));
      messages.unshift(...examples.filter(message => !present.has(message.id)));
    }
    const openPosts = new Set([...personalPosts.querySelectorAll('details[open]')].map(post => post.dataset.postId));
    list.replaceChildren();
    personalPosts.replaceChildren();
    const liked = likedIds();
    const dateFormat = new Intl.DateTimeFormat('zh-CN', {month:'2-digit',day:'2-digit',timeZone:'Asia/Shanghai'});
    const ids = new Set(messages.map(item=>item.id));
    const threads = new Map();
    const roots = [];
    for (const message of messages) {
      if (!ids.has(message.parent)) roots.push(message);
      else {
        const children = threads.get(message.parent) ?? [];
        children.push(message);
        threads.set(message.parent, children);
      }
    }
    const likes = message => (message.likes || 0) + Number(liked.has(message.id));
    roots.sort(sort === 'latest' ? (a,b) => b.time - a.time :
      (a,b) => likes(b) - likes(a) || a.time - b.time);

    function append(message, container, depth) {
      const row = element('article', depth ? 'talk-row reply' : 'talk-row');
      const avatar = element('span', 'pk-talk-avatar camp-' + message.camp, message.author[0]);
      avatar.setAttribute('aria-hidden', 'true');
      const main = element('div', 'pk-talk-main');
      const head = element('div', 'talk-head');
      head.append(element('strong','',message.author));
      if (campNames[message.camp]) head.append(element('span','side-label side-'+message.camp,message.camp === 2 ? '不确定' : '站' + campNames[message.camp]));
      if (message.example) head.append(element('span','pk-comment-example','示例'));
      if (campNames[message.targetCamp]) head.append(element('small','','回应 ' + campNames[message.targetCamp]));
      main.append(head);
      if (message.title) {
        const article = element('details', 'debate-long-post');
        article.dataset.postId = message.id;
        article.open = openPosts.has(message.id);
        const content = element('div', 'debate-post-body');
        renderPostBody(content, message.body);
        article.append(element('summary', '', message.title), content);
        main.append(article);
      } else main.append(element('p', '', message.body));

      const foot = element('div', 'pk-talk-foot');
      const date = new Date(message.time);
      if (!Number.isNaN(date.getTime())) {
        const time = element('time', '', dateFormat.format(date).replace('/', '-'));
        time.dateTime = date.toISOString();
        foot.append(time);
      }
      const actions = element('div', 'pk-comment-actions');
      const reply = element('button','talk-reply','回复');
      reply.type = 'button';
      reply.onclick = () => { replyTo(message); input.focus(); };
      const like = element('button', 'pk-comment-like');
      like.type = 'button';
      function updateLike() {
        like.textContent = (liked.has(message.id) ? '♥ ' : '♡ ') + likes(message);
        like.setAttribute('aria-pressed', String(liked.has(message.id)));
        like.setAttribute('aria-label', '点赞 ' + message.author + '的评论，' + likes(message) + ' 个赞');
      }
      updateLike();
      like.onclick = () => {
        const next = likedIds();
        if (next.has(message.id)) next.delete(message.id);
        else next.add(message.id);
        try {
          localStorage.setItem(likeKey, JSON.stringify([...next]));
          liked.clear();
          for (const id of next) liked.add(id);
          updateLike();
        } catch { status.textContent = '浏览器未能保存点赞'; }
      };
      actions.append(reply,like);
      foot.append(actions);
      main.append(foot);
      row.append(avatar,main);
      container.append(row);

      const children = threads.get(message.id);
      if (children?.length) {
        const thread = element('div', 'pk-comment-thread');
        for (const child of [...children].sort((a,b)=>a.time-b.time)) append(child,thread,depth+1);
        main.append(thread);
      }
    }
    const ownPosts = [];
    for (const message of roots) {
      if (message.title && message.author === '我') ownPosts.push(message);
      else append(message,list,0);
    }
    for (const message of ownPosts.sort((a,b) => b.time - a.time)) append(message,personalPosts,0);

    const commentCount = list.querySelectorAll('.talk-row').length;
    const total = round.review.demoComments + list.querySelectorAll('.talk-row:not(:has(.pk-comment-example))').length;
    const label = total.toLocaleString('zh-CN') + ' 条评论';
    count.textContent = label;
    const footerComment = document.querySelector('.review-utility .review-controls button:first-child');
    footerComment.querySelector('span').textContent = label;
    footerComment.setAttribute('aria-label', label);
    footerComment.title = label;
    if (!commentCount) list.append(element('p','talk-empty','本场暂未收录评论示例，欢迎说说你的理由'));
    if (!ownPosts.length) personalPosts.append(element('p','talk-empty','你还没在本场 PK 发过帖子。'));
  }

  function save(body, title) {
    const id = crypto.randomUUID();
    localStorage.setItem(prefix + id, JSON.stringify({
      id, parent: title ? null : parent, author: '我', title, body,
      camp: selectedVote(round), targetCamp: title ? null : replyCamp, time: Date.now()
    }));
    render();
  }
  form.onsubmit = event => {
    event.preventDefault();
    const body = input.value.trim();
    if (!body) return;
    try { save(body); }
    catch { status.textContent = '未能保存讨论，请重试'; return; }
    input.value = status.textContent = '';
    replyTo(null);
  };
  const composer = document.querySelector('#debate-post');
  const postForm = composer.querySelector('.debate-post-form');
  const postStatus = postForm.querySelector('[role=status]');
  const titleField = postForm.elements.namedItem('title');
  const bodyField = postForm.elements.namedItem('body');
  const editor = postForm.querySelector('.debate-editor-fields');
  const preview = postForm.querySelector('.debate-editor-preview');
  const toggle = postForm.querySelector('.debate-preview-toggle');
  const draftKey = 'jianwen.pk.draft/' + voteKey(round);
  if (composer.open) composer.close();

  function showPreview(active) {
    editor.hidden = active;
    preview.hidden = !active;
    toggle.textContent = active ? '继续编辑' : '预览';
    toggle.setAttribute('aria-pressed', String(active));
    if (active) {
      preview.replaceChildren(element('h3', '', titleField.value.trim() || '未填写标题'));
      const content = element('div', 'debate-post-body');
      renderPostBody(content, bodyField.value.trim() || '未填写正文');
      preview.append(content);
    }
  }

  function saveDraft() {
    try {
      if (titleField.value || bodyField.value) {
        localStorage.setItem(draftKey, JSON.stringify({title: titleField.value, body: bodyField.value}));
        postStatus.textContent = '草稿已保存';
      } else {
        localStorage.removeItem(draftKey);
        postStatus.textContent = '';
      }
    } catch {
      postStatus.textContent = '当前浏览器无法保存草稿';
    }
  }

  document.querySelector('#open-debate-post').onclick = () => {
    postForm.reset();
    showPreview(false);
    postForm.querySelector('.debate-post-context').textContent = round.title;
    postStatus.textContent = '';
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey));
      if (draft) {
        titleField.value = draft.title;
        bodyField.value = draft.body;
        postStatus.textContent = '已恢复草稿';
      }
    } catch {}
    composer.showModal();
    titleField.focus();
  };
  postForm.oninput = saveDraft;
  toggle.onclick = () => showPreview(preview.hidden);
  for (const button of postForm.querySelectorAll('[data-format]')) {
    button.onclick = () => {
      const start = bodyField.selectionStart;
      const end = bodyField.selectionEnd;
      const selected = bodyField.value.slice(start, end);
      const bold = button.dataset.format === 'bold';
      const from = bold ? start : bodyField.value.slice(0, start).lastIndexOf('\n') + 1;
      const selection = bold ? selected : bodyField.value.slice(from, end);
      const insert = bold ? '**' + (selection || '加粗文字') + '**' : '> ' + selection;
      if (bodyField.value.length - (end - from) + insert.length > bodyField.maxLength) return;
      bodyField.setRangeText(insert, from, end);
      bodyField.focus();
      bodyField.setSelectionRange(from + 2, from + insert.length - (bold ? 2 : 0));
      saveDraft();
    };
  }
  postForm.onsubmit = event => {
    event.preventDefault();
    const title = titleField.value.trim();
    const body = bodyField.value.trim();
    if (!title || !body) {
      showPreview(false);
      postStatus.textContent = '请填写标题和正文。';
      (title ? bodyField : titleField).focus();
      return;
    }
    try { save(body, title); }
    catch { postStatus.textContent = '未能保存帖子，请重试。'; return; }
    postForm.reset();
    saveDraft();
    composer.close();
  };
  window.addEventListener('hashchange', () => { if (composer.open) composer.close(); }, {once: true});
  panel.onDiscussionStorage = key => { if (!key || key.startsWith(prefix) || key === likeKey) render(); };
  return {render, replyToCamp};
}
window.addEventListener('storage', event => document.querySelector('.discussion').onDiscussionStorage?.(event.key));
