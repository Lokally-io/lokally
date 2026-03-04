/* ─────────────────────────────────────────────────────────────────────────────
   notes-widget.js  —  Reusable Notes Panel
   Works for both customer and owner dashboards
───────────────────────────────────────────────────────────────────────────── */

const NotesWidget = {

  // ── Render notes panel HTML ──────────────────────────────────────────────
  renderPanel(containerId, { shopId = null, customerId = null, bookingId = null, title = 'My Notes' } = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="table-card" style="padding:1.5rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;">
          <h3 style="font-size:1rem;margin:0;">📝 ${title}</h3>
          <button class="btn btn-ghost" style="font-size:.82rem;padding:.4rem .9rem;" onclick="NotesWidget.showAdd('${containerId}',${JSON.stringify({ shopId, customerId, bookingId })})">
            + Add Note
          </button>
        </div>

        <!-- Add note form (hidden by default) -->
        <div id="note-form-${containerId}" style="display:none;margin-bottom:1.25rem;
          background:rgba(123,92,245,.08);border:1px solid rgba(123,92,245,.2);
          border-radius:14px;padding:1.25rem;">
          <textarea id="note-text-${containerId}" class="form-input form-textarea" rows="3"
            placeholder="Write your note here... e.g. 'Customer prefers senior stylist' or 'Ask for Rahul'"></textarea>
          <div style="display:flex;gap:.5rem;margin-top:.75rem;flex-wrap:wrap;">
            <input id="note-tags-${containerId}" class="form-input" style="flex:1;min-width:140px;"
              placeholder="Tags (comma separated): vip, allergy, preference"/>
            <button class="btn btn-glow" style="padding:.6rem 1.2rem;font-size:.85rem;"
              onclick="NotesWidget.saveNote('${containerId}',${JSON.stringify({ shopId, customerId, bookingId })})">
              💾 Save
            </button>
            <button class="btn btn-ghost" style="padding:.6rem 1rem;font-size:.85rem;"
              onclick="NotesWidget.hideAdd('${containerId}')">Cancel</button>
          </div>
          <div id="note-alert-${containerId}" style="margin-top:.75rem;"></div>
        </div>

        <!-- Notes list -->
        <div id="notes-list-${containerId}">
          <div class="spinner" style="width:22px;height:22px;margin:1.5rem auto;"></div>
        </div>
      </div>
    `;

    NotesWidget.loadNotes(containerId, { shopId, customerId });
  },

  showAdd(containerId) {
    document.getElementById(`note-form-${containerId}`).style.display = 'block';
    document.getElementById(`note-text-${containerId}`).focus();
  },

  hideAdd(containerId) {
    document.getElementById(`note-form-${containerId}`).style.display = 'none';
    document.getElementById(`note-text-${containerId}`).value = '';
    document.getElementById(`note-tags-${containerId}`).value = '';
  },

  async loadNotes(containerId, { shopId = null, customerId = null } = {}) {
    const list = document.getElementById(`notes-list-${containerId}`);
    try {
      let url = '/api/notes/my';
      if (shopId) url += `?shopId=${shopId}`;

      const data  = await apiRequest('GET', url);
      const notes = data.notes || [];

      if (!notes.length) {
        list.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--text3);font-size:.88rem;">
          No notes yet. Add your first note above! 📝</div>`;
        return;
      }

      list.innerHTML = notes.map(n => `
        <div id="note-item-${n._id}" style="
          background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.07);
          border-radius:12px; padding:1rem; margin-bottom:.75rem; position:relative;">
          <p style="margin:0 0 .6rem;font-size:.9rem;color:rgba(240,239,255,.85);line-height:1.55;">${n.text}</p>
          <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;">
            ${(n.tags||[]).map(t => `
              <span style="background:rgba(123,92,245,.15);color:#A78BFA;border:1px solid rgba(123,92,245,.25);
                border-radius:100px;padding:.15rem .6rem;font-size:.7rem;font-weight:700;">#${t}</span>`).join('')}
            <span style="margin-left:auto;color:var(--text3);font-size:.75rem;">
              ${new Date(n.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
            </span>
            <button onclick="NotesWidget.deleteNote('${n._id}','${containerId}',${JSON.stringify({ shopId, customerId })})"
              style="background:none;border:none;cursor:pointer;color:rgba(239,68,68,.5);font-size:.85rem;
              padding:.15rem .3rem;transition:color .2s;" title="Delete note">✕</button>
          </div>
          ${n.shop ? `<div style="font-size:.75rem;color:var(--text3);margin-top:.4rem;">🏪 ${n.shop.name}</div>` : ''}
          ${n.booking ? `<div style="font-size:.75rem;color:var(--text3);margin-top:.2rem;">📅 ${n.booking.date} ${n.booking.slot}</div>` : ''}
        </div>`).join('');
    } catch(e) {
      list.innerHTML = `<div style="color:rgba(239,68,68,.7);font-size:.85rem;padding:1rem;">Failed to load notes.</div>`;
    }
  },

  async saveNote(containerId, { shopId, customerId, bookingId }) {
    const text = document.getElementById(`note-text-${containerId}`).value.trim();
    const tagsRaw = document.getElementById(`note-tags-${containerId}`).value;
    const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : [];

    if (!text) {
      showAlert(`note-alert-${containerId}`, 'Please write something!');
      return;
    }

    try {
      await apiRequest('POST', '/notes', { text, shopId, customerId, bookingId, tags });
      NotesWidget.hideAdd(containerId);
      NotesWidget.loadNotes(containerId, { shopId, customerId });
      showToast('Note saved! 📝', 'success');
    } catch(e) {
      showAlert(`note-alert-${containerId}`, e.message);
    }
  },

  async deleteNote(id, containerId, opts) {
    if (!confirm('Delete this note?')) return;
    try {
      await apiRequest('DELETE', `/notes/${id}`);
      NotesWidget.loadNotes(containerId, opts);
      showToast('Note deleted.', 'success');
    } catch(e) {
      showToast(e.message, 'error');
    }
  }
};
