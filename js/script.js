// Simple blog logic: posts are stored in-memory and persisted to localStorage where relevant.
(function(){
  // --- Sample posts (you can add more) ---
  const SAMPLE_POSTS = [
    {
      id: 'p1',
      title: 'Welcome to Unified Mentors',
      date: '2025-10-03',
      excerpt: 'An introduction to this small static blog. Learn how it works and how to extend it.',
      content: `<p>This is a demo blog built with plain HTML, CSS and JavaScript. It emphasizes being local-first, fast, and easy to extend.</p>
                <h3>Features</h3>
                <ul><li>Search and tag filters</li><li>Local post creation</li><li>Comments stored in your browser</li></ul>`,
      tags: ['intro','meta']
    },
    {
      id: 'p2',
      title: 'Tips for web projects in your final year',
      date: '2025-09-20',
      excerpt: 'A short list of practical tips to keep projects manageable and presentable.',
      content: `<p>Keep things small, document your decisions, and focus on delivering working features rather than shiny but incomplete ideas.</p>` ,
      tags: ['project','tips']
    }
  ];

  const PER_PAGE = 6;
  let posts = loadPosts();
  let state = { query: '', tag: '', page: 1 };

  // Elements
  const postsEl = document.getElementById('posts');
  const searchEl = document.getElementById('search');
  const tagFilter = document.getElementById('tag-filter');
  const tagList = document.getElementById('tag-list');
  const paginationEl = document.getElementById('pagination');
  const postModal = document.getElementById('post-modal');
  const modalContent = document.getElementById('modal-content');
  const closeModalBtn = document.getElementById('close-modal');
  const commentsEl = document.getElementById('comments');
  const commentForm = document.getElementById('comment-form');
  const newPostBtn = document.getElementById('new-post-btn');
  const newPostModal = document.getElementById('new-post-modal');
  const closeNewPost = document.getElementById('close-new-post');
  const newPostForm = document.getElementById('new-post-form');
  const toggleTheme = document.getElementById('toggle-theme');

  // bindings
  searchEl.addEventListener('input', e=>{ state.query = e.target.value; state.page = 1; render(); });
  tagFilter.addEventListener('change', e=>{ state.tag = e.target.value; state.page = 1; render(); });
  closeModalBtn.addEventListener('click', ()=>closeModal());
  closeNewPost.addEventListener('click', ()=>toggleNewPost(false));
  newPostBtn.addEventListener('click', ()=>toggleNewPost(true));
  commentForm.addEventListener('submit', onCommentSubmit);
  newPostForm.addEventListener('submit', onNewPostSubmit);
  toggleTheme.addEventListener('click', toggleColorTheme);

  // initial render
  render();

  // --- functions ---
  function loadPosts(){
    try{
      const raw = localStorage.getItem('um_posts');
      if(raw){
        return JSON.parse(raw);
      }
    }catch(e){console.warn('Could not parse stored posts',e)}
    // start with sample posts
    const start = JSON.parse(JSON.stringify(SAMPLE_POSTS));
    savePosts(start);
    return start;
  }

  function savePosts(list){
    localStorage.setItem('um_posts', JSON.stringify(list));
  }

  function allTags(){
    const s = new Set();
    posts.forEach(p=> (p.tags||[]).forEach(t=>s.add(t)));
    return Array.from(s).sort();
  }

  function filtered(){
    const q = state.query.trim().toLowerCase();
    return posts.filter(p=>{
      if(state.tag && !(p.tags||[]).includes(state.tag)) return false;
      if(!q) return true;
      return p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q) || (p.content||'').toLowerCase().includes(q);
    });
  }

  function render(){
    // tags
    renderFilters();
    const list = filtered();
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total/PER_PAGE));
    if(state.page>pages) state.page = pages;
    const start = (state.page-1)*PER_PAGE;
    const pageItems = list.slice(start, start+PER_PAGE);

    // posts
    postsEl.innerHTML = pageItems.map(renderCard).join('') || `<p class="muted">No posts found.</p>`;

    // attach click handlers
    document.querySelectorAll('.card').forEach(el=>{
      el.addEventListener('click',()=>openPost(el.dataset.id));
    });

    renderPagination(pages);
  }

  function renderCard(p){
    const tagsHtml = (p.tags||[]).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join(' ');
    return `
      <article class="card" data-id="${p.id}">
        <div class="meta"><time>${p.date}</time><div style="flex:1"></div><div class="muted">${tagsHtml}</div></div>
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.excerpt)}</p>
      </article>
    `;
  }

  function renderFilters(){
    // select list
    const tags = allTags();
    tagFilter.innerHTML = `<option value="">All tags</option>` + tags.map(t=>`<option value="${t}" ${t===state.tag? 'selected':''}>${t}</option>`).join('');
    tagList.innerHTML = tags.map(t=>`<button class="tag ${t===state.tag? 'active':''}" data-tag="${t}">${t}</button>`).join('');
    tagList.querySelectorAll('.tag').forEach(b=>b.addEventListener('click', ()=>{ state.tag = b.dataset.tag; state.page=1; render(); }));
  }

  function renderPagination(pages){
    if(pages<=1){ paginationEl.innerHTML = ''; return }
    let html = '';
    for(let i=1;i<=pages;i++){
      html += `<button class="btn ${i===state.page? 'btn-outline':''}" data-page="${i}">${i}</button>`;
    }
    paginationEl.innerHTML = html;
    paginationEl.querySelectorAll('button').forEach(b=>b.addEventListener('click', ()=>{ state.page = Number(b.dataset.page); render(); }));
  }

  function openPost(id){
    const p = posts.find(x=>x.id===id);
    if(!p) return;
    modalContent.innerHTML = `
      <h2>${escapeHtml(p.title)}</h2>
      <div class="meta"><time>${p.date}</time></div>
      <div class="post-body">${p.content}</div>
    `;
    postModal.setAttribute('aria-hidden','false');
    loadComments(id);
    // set current post id on comment form
    commentForm.dataset.postId = id;
  }

  function closeModal(){
    postModal.setAttribute('aria-hidden','true');
    modalContent.innerHTML = '';
    commentsEl.innerHTML = '';
    commentForm.dataset.postId = '';
  }

  function onCommentSubmit(e){
    e.preventDefault();
    const id = commentForm.dataset.postId;
    if(!id) return;
    const author = document.getElementById('comment-author').value.trim();
    const text = document.getElementById('comment-text').value.trim();
    if(!author || !text) return;
    const key = `comments_${id}`;
    const arr = JSON.parse(localStorage.getItem(key)||'[]');
    arr.push({author,text,date:new Date().toISOString()});
    localStorage.setItem(key,JSON.stringify(arr));
    commentForm.reset();
    loadComments(id);
  }

  function loadComments(id){
    const key = `comments_${id}`;
    const arr = JSON.parse(localStorage.getItem(key)||'[]');
    if(!arr.length){ commentsEl.innerHTML = '<p class="muted">No comments yet.</p>'; return }
    commentsEl.innerHTML = arr.map(c=>`<div class="comment"><div class="who">${escapeHtml(c.author)}</div><div class="when muted">${new Date(c.date).toLocaleString()}</div><div class="what">${escapeHtml(c.text)}</div></div>`).join('');
  }

  function onNewPostSubmit(e){
    e.preventDefault();
    const title = document.getElementById('post-title').value.trim();
    const excerpt = document.getElementById('post-excerpt').value.trim();
    const content = document.getElementById('post-content').value.trim();
    const tags = document.getElementById('post-tags').value.split(',').map(s=>s.trim()).filter(Boolean);
    if(!title || !content) return;
    const id = 'p' + Date.now();
    const date = new Date().toISOString().slice(0,10);
    const post = {id,title,date,excerpt,content:escapeHtmlToHtml(content),tags};
    posts.unshift(post);
    savePosts(posts);
    toggleNewPost(false);
    newPostForm.reset();
    state.page = 1;
    render();
    // open the new post
    setTimeout(()=>openPost(id),200);
  }

  function toggleNewPost(show){
    newPostModal.setAttribute('aria-hidden', show? 'false':'true');
  }

  function escapeHtml(str){
    return String(str)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#39;');
  }

  function escapeHtmlToHtml(str){
    // convert line breaks to paragraphs for simple content authoring
    const lines = escapeHtml(str).split(/\n{2,}/).map(s=>`<p>${s.replace(/\n/g,'<br>')}</p>`);
    return lines.join('');
  }

  function toggleColorTheme(){
    const root = document.documentElement;
    const isLight = root.classList.toggle('light');
    toggleTheme.textContent = isLight? '🌞':'🌙';
  }

})();
