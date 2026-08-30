const MAX_NAME_LENGTH = 30;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_POSTS_RETURNED = 200;

const PAGE_HTML = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>みんなの掲示板</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    font-family: "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", system-ui, sans-serif;
    max-width: 720px;
    margin: 0 auto;
    padding: 16px;
    background: #f4f5f7;
    color: #222;
  }
  h1 {
    font-size: 1.5rem;
    margin: 12px 0 20px;
    text-align: center;
  }
  form {
    background: #fff;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 16px;
    margin-bottom: 24px;
  }
  label {
    display: block;
    font-size: 0.85rem;
    color: #555;
    margin-bottom: 4px;
  }
  input, textarea {
    width: 100%;
    padding: 8px 10px;
    font-size: 1rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    margin-bottom: 12px;
    font-family: inherit;
  }
  textarea {
    min-height: 90px;
    resize: vertical;
  }
  button {
    background: #2563eb;
    color: #fff;
    border: none;
    padding: 10px 20px;
    border-radius: 6px;
    font-size: 1rem;
    cursor: pointer;
  }
  button:disabled {
    background: #9ab6f0;
    cursor: not-allowed;
  }
  #status {
    font-size: 0.85rem;
    margin-top: 8px;
    min-height: 1.2em;
  }
  #status.error { color: #c0392b; }
  #status.ok { color: #2a9d4a; }
  ul#posts {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  ul#posts li {
    background: #fff;
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    padding: 12px 14px;
    margin-bottom: 10px;
  }
  .post-meta {
    display: flex;
    justify-content: space-between;
    font-size: 0.8rem;
    color: #777;
    margin-bottom: 6px;
  }
  .post-name {
    font-weight: bold;
    color: #2563eb;
  }
  .post-message {
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.5;
  }
  #empty {
    text-align: center;
    color: #888;
    padding: 20px 0;
  }
</style>
</head>
<body>
  <h1>みんなの掲示板</h1>

  <form id="postForm">
    <label for="name">お名前(省略可)</label>
    <input id="name" name="name" type="text" maxlength="${MAX_NAME_LENGTH}" placeholder="名無しさん">

    <label for="message">メッセージ</label>
    <textarea id="message" name="message" maxlength="${MAX_MESSAGE_LENGTH}" placeholder="ここに書き込む..." required></textarea>

    <button type="submit">書き込む</button>
    <div id="status"></div>
  </form>

  <ul id="posts"></ul>
  <div id="empty" hidden>まだ書き込みがありません。最初の投稿をしてみましょう。</div>

<script>
(function () {
  const postsEl = document.getElementById('posts');
  const emptyEl = document.getElementById('empty');
  const formEl = document.getElementById('postForm');
  const statusEl = document.getElementById('status');
  const nameEl = document.getElementById('name');
  const messageEl = document.getElementById('message');
  const submitBtn = formEl.querySelector('button[type="submit"]');

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
    } catch (e) {
      return iso;
    }
  }

  function renderPosts(posts) {
    postsEl.innerHTML = '';
    if (!posts.length) {
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;
    for (const post of posts) {
      const li = document.createElement('li');
      li.innerHTML =
        '<div class="post-meta">' +
          '<span class="post-name">' + escapeHtml(post.name || '名無しさん') + '</span>' +
          '<span class="post-date">' + escapeHtml(formatDate(post.created_at)) + '</span>' +
        '</div>' +
        '<div class="post-message">' + escapeHtml(post.message) + '</div>';
      postsEl.appendChild(li);
    }
  }

  async function loadPosts() {
    try {
      const res = await fetch('/api/posts');
      if (!res.ok) throw new Error('failed to load');
      const data = await res.json();
      renderPosts(data.posts);
    } catch (e) {
      statusEl.textContent = '読み込みに失敗しました。ページを再読み込みしてください。';
      statusEl.className = 'error';
    }
  }

  formEl.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    const name = nameEl.value.trim();
    const message = messageEl.value.trim();
    if (!message) {
      statusEl.textContent = 'メッセージを入力してください。';
      statusEl.className = 'error';
      return;
    }
    submitBtn.disabled = true;
    statusEl.textContent = '送信中...';
    statusEl.className = '';
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, message })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '投稿に失敗しました');
      }
      messageEl.value = '';
      statusEl.textContent = '投稿しました。';
      statusEl.className = 'ok';
      await loadPosts();
    } catch (e) {
      statusEl.textContent = e.message || '投稿に失敗しました。';
      statusEl.className = 'error';
    } finally {
      submitBtn.disabled = false;
    }
  });

  loadPosts();
  setInterval(loadPosts, 15000);
})();
</script>
</body>
</html>
`;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  });
}

async function handleGetPosts(env) {
  const { results } = await env.DB.prepare(
    'SELECT id, name, message, created_at FROM posts ORDER BY id DESC LIMIT ?'
  )
    .bind(MAX_POSTS_RETURNED)
    .all();
  return jsonResponse({ posts: results });
}

async function handleCreatePost(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: '不正なリクエストです。' }, 400);
  }

  let name = typeof body.name === 'string' ? body.name.trim() : '';
  let message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!message) {
    return jsonResponse({ error: 'メッセージを入力してください。' }, 400);
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse({ error: `メッセージは${MAX_MESSAGE_LENGTH}文字以内で入力してください。` }, 400);
  }
  if (name.length > MAX_NAME_LENGTH) {
    return jsonResponse({ error: `お名前は${MAX_NAME_LENGTH}文字以内で入力してください。` }, 400);
  }
  if (!name) {
    name = '名無しさん';
  }

  const createdAt = new Date().toISOString();
  const result = await env.DB.prepare(
    'INSERT INTO posts (name, message, created_at) VALUES (?, ?, ?)'
  )
    .bind(name, message, createdAt)
    .run();

  return jsonResponse(
    {
      post: {
        id: result.meta.last_row_id,
        name,
        message,
        created_at: createdAt
      }
    },
    201
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/posts') {
      if (request.method === 'GET') {
        return handleGetPosts(env);
      }
      if (request.method === 'POST') {
        return handleCreatePost(request, env);
      }
      return jsonResponse({ error: 'Method Not Allowed' }, 405);
    }

    if (url.pathname === '/' && request.method === 'GET') {
      return new Response(PAGE_HTML, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }

    return new Response('Not Found', { status: 404 });
  }
};
