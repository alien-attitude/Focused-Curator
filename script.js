 // State
    let tasks = [
    {
        id: 1,
        title: "Review Q1 Marketing Strategy",
        desc: "Finalize the social media calendar and budget allocation for the next quarter. Ensure alignment with the new editorial vision.",
        priority: "high",
        status: "pending",
        due: "2026-03-01",
        tags: ["work", "urgent"],
        completed: false
    }
    ];

    let editingId = null;

    // Helpers
    function formatDue(dateStr) {
    if (!dateStr) return null;
    const due = new Date(dateStr + "T00:00:00");
    const now = new Date();
    now.setHours(0,0,0,0);
    const diff = Math.round((due - now) / 86400000);
    if (diff === 0) return { label: "Due today", overdue: false };
    if (diff < 0)  return { label: `${Math.abs(diff)}d overdue`, overdue: true };
    if (diff === 1) return { label: "Due tomorrow", overdue: false };
    return { label: `Due in ${diff} days`, overdue: false };
}

    function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' }).toUpperCase();
}

    function badgeClass(priority) {
    return { high:'badge-high', medium:'badge-medium', low:'badge-low' }[priority] || 'badge-pending';
}

    function statusBadgeClass(status) {
    return { pending:'badge-pending', 'in-progress':'badge-in-progress', done:'badge-done' }[status] || 'badge-pending';
}

    // Render
    function renderTasks() {
    const list = document.getElementById('taskList');
    const active = tasks.filter(t => !t.completed);

    if (!active.length) {
    list.innerHTML = `<div class="empty">No tasks yet — add one to get started ✦</div>`;
    return;
}

    list.innerHTML = active.map(t => taskCardHTML(t)).join('');
    attachCardEvents(list);
}

    function taskCardHTML(t) {
    const dueInfo = formatDue(t.due);
    const tagsHTML = t.tags.map(tag =>
    `<span class="tag ${tag.toLowerCase()==='urgent'?'urgent':''}">${tag}</span>`
    ).join('');

    return `
      <div class="task-card ${t.completed?'completed':''}" data-id="${t.id}">
        <div class="card-top">
          <div class="badge-row">
            <span class="badge ${badgeClass(t.priority)}">${t.priority}</span>
            <span class="badge ${statusBadgeClass(t.status)}">${t.status}</span>
          </div>
          <div class="card-actions">
            <button class="card-btn edit-btn" data-id="${t.id}" title="Edit">
              <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="card-btn delete delete-btn" data-id="${t.id}" title="Delete">
              <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </div>

        <div class="card-body">
          <div class="task-checkbox ${t.completed?'checked':''}" data-id="${t.id}"></div>
          <div class="task-content">
            <p class="task-title">${t.title}</p>
            ${t.desc ? `<p class="task-desc">${t.desc}</p>` : ''}
          </div>
        </div>

        <div class="card-footer">
          <div class="due-block">
            ${t.due ? `<span class="due-label">Due ${formatDate(t.due)}</span>` : ''}
            ${dueInfo ? `<span class="due-relative ${dueInfo.overdue?'overdue':''}">${dueInfo.label}</span>` : ''}
          </div>
          <div class="tag-row">${tagsHTML}</div>
        </div>
      </div>
    `;
}

    function attachCardEvents(container) {
    container.querySelectorAll('.task-checkbox').forEach(cb => {
        cb.addEventListener('click', () => toggleTask(+cb.dataset.id));
    });
    container.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => openEdit(+btn.dataset.id));
});
    container.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteTask(+btn.dataset.id));
});
}

    function renderFocus() {
    const focusEl = document.getElementById('focusTask');
    const high = tasks.filter(t => !t.completed && t.priority === 'high');
    const pick = high[0] || tasks.filter(t => !t.completed)[0];
    if (!pick) {
    focusEl.innerHTML = `<div class="empty">All clear — no pending tasks! 🎉</div>`;
    return;
}
    focusEl.innerHTML = taskCardHTML(pick);
    attachCardEvents(focusEl);
}

    function renderHistory() {
    const list = document.getElementById('historyList');
    const done = tasks.filter(t => t.completed);
    if (!done.length) {
    list.innerHTML = `<div class="empty">No completed tasks yet.</div>`;
    return;
}
    list.innerHTML = done.map(t => taskCardHTML(t)).join('');
    attachCardEvents(list);
}

    // Actions
    function toggleTask(id) {
    const t = tasks.find(x => x.id === id);
    if (t) { t.completed = !t.completed; renderAll(); }
}

    function deleteTask(id) {
    tasks = tasks.filter(x => x.id !== id);
    renderAll();
}

    function renderAll() {
    renderTasks(); renderFocus(); renderHistory();
}

    // Modal
    const overlay   = document.getElementById('modalOverlay');
    const modalTitle = document.getElementById('modalTitle');
    const titleInput = document.getElementById('taskTitle');
    const descInput  = document.getElementById('taskDesc');
    const priorityInput = document.getElementById('taskPriority');
    const statusInput   = document.getElementById('taskStatus');
    const dueInput   = document.getElementById('taskDue');
    const tagsInput  = document.getElementById('taskTags');

    function openModal() {
    editingId = null;
    modalTitle.textContent = 'New Task';
    titleInput.value = '';
    descInput.value  = '';
    priorityInput.value = 'high';
    statusInput.value   = 'pending';
    dueInput.value   = '';
    tagsInput.value  = '';
    overlay.classList.add('open');
    titleInput.focus();
}

    function openEdit(id) {
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    editingId = id;
    modalTitle.textContent = 'Edit Task';
    titleInput.value = t.title;
    descInput.value  = t.desc;
    priorityInput.value = t.priority;
    statusInput.value   = t.status;
    dueInput.value   = t.due || '';
    tagsInput.value  = t.tags.join(', ');
    overlay.classList.add('open');
    titleInput.focus();
}

    function closeModal() { overlay.classList.remove('open'); }

    function saveTask() {
    const title = titleInput.value.trim();
    if (!title) { titleInput.focus(); return; }

    const tags = tagsInput.value.split(',').map(s => s.trim()).filter(Boolean);

    if (editingId !== null) {
    const t = tasks.find(x => x.id === editingId);
    Object.assign(t, {
    title, desc: descInput.value.trim(),
    priority: priorityInput.value,
    status: statusInput.value,
    due: dueInput.value,
    tags
});
} else {
    tasks.unshift({
    id: Date.now(),
    title, desc: descInput.value.trim(),
    priority: priorityInput.value,
    status: statusInput.value,
    due: dueInput.value,
    tags,
    completed: false
});
}
    closeModal();
    renderAll();
}

    document.getElementById('openModalBtn').addEventListener('click', openModal);
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    document.getElementById('saveBtn').addEventListener('click', saveTask);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

    // Tabs
    document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        const tab = link.dataset.tab;
        document.querySelectorAll('.nav-links a').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        document.getElementById('tasks-view').classList.toggle('hidden', tab !== 'tasks');
        document.getElementById('focus-view').classList.toggle('active', tab === 'focus');
        document.getElementById('history-view').classList.toggle('active', tab === 'history');
        if (tab === 'focus') renderFocus();
        if (tab === 'history') renderHistory();
    });
});

    // Keyboard shortcut
    document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); openModal(); }
});

    // Init
    renderTasks();
