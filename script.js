(function(){
    'use strict';

    /* ── State ──────────────────────────────────── */
    const COLLAPSE_CHARS = 140;

    let tasks = [
        {
            id: 1,
            title: 'Review Q1 Marketing Strategy',
            desc: 'Finalize the social media calendar and budget allocation for the next quarter. Ensure alignment with the new editorial vision outlined in the brand refresh document. Coordinate with the content team on scheduling.',
            priority: 'High',
            status: 'Pending',
            due: offset(-2),   // 2 days ago — overdue demo
            tags: ['work','urgent'],
        },
        {
            id: 2,
            title: 'Set up CI/CD pipeline',
            desc: 'Configure GitHub Actions for automated testing and deployment to staging.',
            priority: 'Medium',
            status: 'In Progress',
            due: offset(5),
            tags: ['dev'],
        }
    ];

    // per-card UI state lives here, not in the task objects
    const ui = {};

    function getUI(id) {
        if (!ui[id]) ui[id] = { expanded: false, editing: false, snap: null };
        return ui[id];
    }

    function offset(days) {
        const d = new Date();
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0,10);
    }

    /* ── Time helpers ───────────────────────────── */
    function fmtDate(iso) {
        if (!iso) return '';
        const d = new Date(iso + 'T00:00:00');
        return 'DUE ' + d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}).toUpperCase();
    }

    function timeInfo(iso, status) {
        if (status === 'Done') return { text:'Completed', cls:'is-done', overdue:false };
        if (!iso) return { text:'', cls:'', overdue:false };
        const diff  = new Date(iso + 'T00:00:00').getTime() - Date.now();
        const abs   = Math.abs(diff);
        const mins  = Math.floor(abs / 60000);
        const hours = Math.floor(abs / 3600000);
        const days  = Math.floor(abs / 86400000);
        if (diff < 0) {
            const txt = mins < 60
                ? `Overdue by ${mins} minute${mins!==1?'s':''}`
                : hours < 24
                    ? `Overdue by ${hours} hour${hours!==1?'s':''}`
                    : `Overdue by ${days} day${days!==1?'s':''}`;
            return { text:txt, cls:'is-overdue', overdue:true };
        }
        const txt = mins < 60
            ? `Due in ${mins} minute${mins!==1?'s':''}`
            : hours < 24
                ? `Due in ${hours} hour${hours!==1?'s':''}`
                : `Due in ${days} day${days!==1?'s':''}`;
        return { text:txt, cls:'', overdue:false };
    }

    function esc(s) {
        return String(s||'')
            .replace(/&/g,'&amp;').replace(/</g,'&lt;')
            .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    /* ── Card HTML ──────────────────────────────── */
    function cardHTML(t) {
        const u    = getUI(t.id);
        const ti   = timeInfo(t.due, t.status);
        const long = t.desc && t.desc.length > COLLAPSE_CHARS;
        const clss = [
            t.status==='Done'        ? 'is-done'        : '',
            ti.overdue               ? 'is-overdue'     : '',
            t.status==='In Progress' ? 'is-in-progress' : '',
        ].filter(Boolean).join(' ');

        const tags = t.tags.map(g =>
            `<span class="tag ${g.toLowerCase()==='urgent'?'urgent':''}">${esc(g)}</span>`
        ).join('');

        return `
    <article data-testid="test-todo-card" data-id="${t.id}" class="${clss}" role="listitem" aria-label="Task: ${esc(t.title)}">

      <div data-testid="test-todo-priority-indicator" data-priority="${esc(t.priority)}" aria-hidden="true"></div>

      <div class="card-view">
        <div class="card-top">
          <input type="checkbox" data-testid="test-todo-checkbox" id="cb-${t.id}" data-id="${t.id}"
            ${t.status==='Done'?'checked':''} aria-label="Mark as done"/>

          <div class="title-area">
            <h3 data-testid="test-todo-title">${esc(t.title)}</h3>
          </div>

          <div class="card-actions">
            <button data-testid="test-todo-edit-button" class="card-btn edit-btn" data-id="${t.id}"
              aria-label="Edit task" aria-expanded="${u.editing}" title="Edit">
              <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
            <button data-testid="test-todo-delete-button" class="card-btn delete delete-btn" data-id="${t.id}"
              aria-label="Delete task" title="Delete">
              <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="badge-row" role="group" aria-label="Task metadata">
          <span data-testid="test-todo-priority-badge" data-priority="${esc(t.priority)}"
            class="badge" aria-label="Priority: ${esc(t.priority)}">${esc(t.priority)}</span>
          <span data-testid="test-todo-status-badge" data-status="${esc(t.status)}"
            class="badge" aria-label="Status: ${esc(t.status)}">${esc(t.status)}</span>
          <span data-testid="test-todo-overdue-indicator"
            class="badge${ti.overdue?' visible':''}"
            role="status" aria-label="${ti.overdue?'Task is overdue':''}">Overdue</span>
        </div>

        ${t.desc ? `
        <div class="desc-wrap">
          <div data-testid="test-todo-collapsible-section" id="col-${t.id}"
            class="${long && !u.expanded ? 'collapsed' : 'expanded'}">
            <p data-testid="test-todo-description">${esc(t.desc)}</p>
          </div>
          ${long ? `
          <button data-testid="test-todo-expand-toggle" data-id="${t.id}"
            aria-expanded="${u.expanded}" aria-controls="col-${t.id}"
            aria-label="${u.expanded?'Collapse description':'Expand description'}">
            <span class="toggle-chevron" aria-hidden="true">▾</span>
            <span class="toggle-label">${u.expanded?'Show less':'Show more'}</span>
          </button>` : ''}
        </div>` : ''}

        <div class="card-footer">
          <div class="time-block">
            <span data-testid="test-todo-due-date" aria-label="Due date">${fmtDate(t.due)}</span>
            <span data-testid="test-todo-time-remaining" class="${ti.cls}"
              aria-live="polite" aria-atomic="true">${ti.text}</span>
          </div>
          <div data-testid="test-todo-tags" aria-label="Tags">${tags}</div>
        </div>
      </div>

      <div class="status-row" role="group" aria-label="Change status">
        <span class="status-row-label" id="sl-${t.id}">Status</span>
        <select data-testid="test-todo-status-control" data-id="${t.id}" aria-labelledby="sl-${t.id}">
          <option value="Pending"     ${t.status==='Pending'    ?'selected':''}>Pending</option>
          <option value="In Progress" ${t.status==='In Progress'?'selected':''}>In Progress</option>
          <option value="Done"        ${t.status==='Done'       ?'selected':''}>Done</option>
        </select>
      </div>

      <form data-testid="test-todo-edit-form" data-id="${t.id}"
        class="${u.editing?'open':''}" novalidate aria-label="Edit task form">
        <p class="edit-form-title">Edit Task</p>
        <div class="edit-grid">
          <div class="edit-group full">
            <label for="et-${t.id}">Title</label>
            <input data-testid="test-todo-edit-title-input" id="et-${t.id}"
              class="edit-input" type="text" value="${esc(t.title)}" autocomplete="off"/>
          </div>
          <div class="edit-group full">
            <label for="ed-${t.id}">Description</label>
            <textarea data-testid="test-todo-edit-description-input" id="ed-${t.id}"
              class="edit-textarea">${esc(t.desc||'')}</textarea>
          </div>
          <div class="edit-group">
            <label for="ep-${t.id}">Priority</label>
            <select data-testid="test-todo-edit-priority-select" id="ep-${t.id}" class="edit-select">
              <option value="High"   ${t.priority==='High'  ?'selected':''}>High</option>
              <option value="Medium" ${t.priority==='Medium'?'selected':''}>Medium</option>
              <option value="Low"    ${t.priority==='Low'   ?'selected':''}>Low</option>
            </select>
          </div>
          <div class="edit-group">
            <label for="edu-${t.id}">Due Date</label>
            <input data-testid="test-todo-edit-due-date-input" id="edu-${t.id}"
              class="edit-input" type="date" value="${t.due||''}"/>
          </div>
        </div>
        <div class="edit-actions">
          <button type="button" data-testid="test-todo-cancel-button" data-id="${t.id}">Cancel</button>
          <button type="submit" data-testid="test-todo-save-button"   data-id="${t.id}">Save changes</button>
        </div>
      </form>

    </article>`;
    }

    /* ── Render ─────────────────────────────────── */
    function renderTo(elId, items) {
        const el = document.getElementById(elId);
        el.innerHTML = items.length
            ? items.map(t => cardHTML(t)).join('')
            : '<div class="empty">No tasks here yet ✦</div>';
    }

    function renderTasks()   { renderTo('taskList',  tasks.filter(t => t.status !== 'Done')); }
    function renderFocus()   {
        const pick = tasks.find(t => t.status !== 'Done' && t.priority === 'High')
            || tasks.find(t => t.status !== 'Done');
        renderTo('focusTask',  pick ? [pick] : []);
    }
    function renderHistory() { renderTo('historyList', tasks.filter(t => t.status === 'Done')); }
    function renderAll()     { renderTasks(); renderFocus(); renderHistory(); }

    /* ── Time ticker — every 30 s ───────────────── */
    setInterval(() => {
        document.querySelectorAll('[data-testid="test-todo-card"]').forEach(card => {
            const t  = tasks.find(x => x.id === +card.dataset.id);
            if (!t) return;
            const ti = timeInfo(t.due, t.status);
            const tr = card.querySelector('[data-testid="test-todo-time-remaining"]');
            const ov = card.querySelector('[data-testid="test-todo-overdue-indicator"]');
            if (tr) { tr.textContent = ti.text; tr.className = ti.cls; }
            if (ov) ov.classList.toggle('visible', ti.overdue);
            card.classList.toggle('is-overdue',     ti.overdue);
            card.classList.toggle('is-done',        t.status === 'Done');
            card.classList.toggle('is-in-progress', t.status === 'In Progress');
        });
    }, 30000);

    /* ── Event delegation ───────────────────────── */
    function onCardEvent(e) {
        /* checkbox */
        const cb = e.target.closest('[data-testid="test-todo-checkbox"]');
        if (cb) {
            const t = tasks.find(x => x.id === +cb.dataset.id);
            if (t) { t.status = cb.checked ? 'Done' : 'Pending'; renderAll(); }
            return;
        }
        /* status control - only handle on 'change' so clicking the select can open */
        if (e.type === 'change') {
            const sc = e.target.closest('[data-testid="test-todo-status-control"]');
            if (sc) {
                const t = tasks.find(x => x.id === +sc.dataset.id);
                if (t) { t.status = sc.value; renderAll(); }
                return;
            }
        }
        /* edit button */
        const eb = e.target.closest('[data-testid="test-todo-edit-button"]');
        if (eb) {
            const id = +eb.dataset.id;
            const t  = tasks.find(x => x.id === id);
            if (!t) return;
            const u = getUI(id);
            u.editing = true;
            u.snap = { ...t };
            renderAll();
            setTimeout(() => {
                const f = document.querySelector(`form[data-testid="test-todo-edit-form"][data-id="${id}"]`);
                if (f) f.querySelector('[data-testid="test-todo-edit-title-input"]')?.focus();
            }, 40);
            return;
        }
        /* cancel button */
        const cnb = e.target.closest('[data-testid="test-todo-cancel-button"]');
        if (cnb) {
            const id = +cnb.dataset.id;
            const u  = getUI(id);
            if (u.snap) Object.assign(tasks.find(x => x.id === id), u.snap);
            u.editing = false; u.snap = null;
            renderAll();
            setTimeout(() => {
                document.querySelector(`[data-testid="test-todo-edit-button"][data-id="${id}"]`)?.focus();
            }, 40);
            return;
        }
        /* expand toggle */
        const tog = e.target.closest('[data-testid="test-todo-expand-toggle"]');
        if (tog) {
            const id  = +tog.dataset.id;
            const u   = getUI(id);
            u.expanded = !u.expanded;
            // patch DOM in-place for snappy UX
            const card = tog.closest('[data-testid="test-todo-card"]');
            const sec  = card.querySelector('[data-testid="test-todo-collapsible-section"]');
            const lbl  = tog.querySelector('.toggle-label');
            sec.classList.toggle('collapsed', !u.expanded);
            sec.classList.toggle('expanded',   u.expanded);
            tog.setAttribute('aria-expanded', String(u.expanded));
            tog.setAttribute('aria-label', u.expanded ? 'Collapse description' : 'Expand description');
            if (lbl) lbl.textContent = u.expanded ? 'Show less' : 'Show more';
            return;
        }
        /* delete */
        const db = e.target.closest('[data-testid="test-todo-delete-button"]');
        if (db) {
            const id   = +db.dataset.id;
            const card = db.closest('[data-testid="test-todo-card"]');
            card.style.cssText += 'transition:opacity .25s,transform .25s;opacity:0;transform:scale(.97)';
            setTimeout(() => { tasks = tasks.filter(x => x.id !== id); delete ui[id]; renderAll(); }, 250);
        }
    }

    function onFormSubmit(e) {
        const form = e.target.closest('form[data-testid="test-todo-edit-form"]');
        if (!form) return;
        e.preventDefault();
        const id   = +form.dataset.id;
        const t    = tasks.find(x => x.id === id);
        if (!t) return;
        const tIn = form.querySelector('[data-testid="test-todo-edit-title-input"]');
        if (!tIn.value.trim()) { tIn.focus(); return; }
        t.title    = tIn.value.trim();
        t.desc     = form.querySelector('[data-testid="test-todo-edit-description-input"]').value.trim();
        t.priority = form.querySelector('[data-testid="test-todo-edit-priority-select"]').value;
        t.due      = form.querySelector('[data-testid="test-todo-edit-due-date-input"]').value;
        const u    = getUI(id);
        u.editing  = false; u.snap = null; u.expanded = false;
        renderAll();
        setTimeout(() => {
            document.querySelector(`[data-testid="test-todo-edit-button"][data-id="${id}"]`)?.focus();
        }, 40);
    }

    /* focus trap */
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            const open = document.querySelector('form[data-testid="test-todo-edit-form"].open');
            if (open) { open.querySelector('[data-testid="test-todo-cancel-button"]').click(); return; }
            closeModal();
            return;
        }
        if (e.key !== 'Tab') return;
        const form = e.target.closest('form[data-testid="test-todo-edit-form"].open');
        if (!form) return;
        const els  = Array.from(form.querySelectorAll('input,textarea,select,button')).filter(el => !el.hidden);
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    ['taskList','focusTask','historyList'].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener('click',  onCardEvent);
        el.addEventListener('change', onCardEvent);
        el.addEventListener('submit', onFormSubmit);
    });

    /* ── Add-task modal ─────────────────────────── */
    const overlay = document.getElementById('modalOverlay');

    function openModal() {
        ['mTitle','mDesc','mTags'].forEach(id => document.getElementById(id).value = '');
        document.getElementById('mPriority').value = 'High';
        document.getElementById('mDue').value      = '';
        overlay.classList.add('open');
        setTimeout(() => document.getElementById('mTitle').focus(), 50);
    }
    function closeModal() { overlay.classList.remove('open'); }

    function saveNew() {
        const title = document.getElementById('mTitle').value.trim();
        if (!title) { document.getElementById('mTitle').focus(); return; }
        tasks.unshift({
            id:       Date.now(),
            title,
            desc:     document.getElementById('mDesc').value.trim(),
            priority: document.getElementById('mPriority').value,
            status:   'Pending',
            due:      document.getElementById('mDue').value,
            tags:     document.getElementById('mTags').value.split(',').map(s=>s.trim()).filter(Boolean),
        });
        closeModal();
        renderAll();
    }

    document.getElementById('openModalBtn').addEventListener('click', openModal);
    document.getElementById('modalCancelBtn').addEventListener('click', closeModal);
    document.getElementById('modalSaveBtn').addEventListener('click', saveNew);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

    document.addEventListener('keydown', e => {
        if ((e.metaKey||e.ctrlKey) && e.key==='k') { e.preventDefault(); openModal(); }
    });

    /* ── Tabs ───────────────────────────────────── */
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const tab = link.dataset.tab;
            document.querySelectorAll('.nav-links a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            document.getElementById('tasks-view').classList.toggle('hidden',   tab !== 'tasks');
            document.getElementById('focus-view').classList.toggle('active',   tab === 'focus');
            document.getElementById('history-view').classList.toggle('active', tab === 'history');
            if (tab === 'focus')   renderFocus();
            if (tab === 'history') renderHistory();
        });
    });

    /* ── Init ───────────────────────────────────── */
    renderTasks();
})();
