/**
 * CLAVE Hub — Aplicación principal
 */
(function () {
  'use strict';

  const COLUMNS = [
    { id: 'idea', label: 'Idea', color: '#9d4eff' },
    { id: 'produccion', label: 'En producción / Edición', color: '#facc15' },
    { id: 'revision', label: 'Revisión', color: '#38bdf8' },
    { id: 'listo', label: 'Listo / Publicado', color: '#34d399' }
  ];

  const SECTION_META = {
    pizarra: { title: 'Pizarra / Storyboard', subtitle: 'Flujo de producción de piezas creativas', action: '+ Nueva pieza' },
    metas: { title: 'Metas y Objetivos', subtitle: 'Seguimiento semanal, mensual y trimestral', action: '+ Nueva meta' },
    calendario: { title: 'Calendario de Organización', subtitle: 'Rodajes, entregas, publicaciones y reuniones', action: '+ Nuevo evento' },
    clientes: { title: 'Clientes', subtitle: 'Directorio estratégico y carga de trabajo', action: '+ Nuevo cliente' },
    referencias: { title: 'Banco de Referencias y Archivos', subtitle: 'Recursos visuales, links y entregables del equipo', action: '+ Subir archivo' }
  };

  let state = {
    storyboard: [],
    metas: [],
    eventos: [],
    clientes: [],
    referencias: []
  };

  let activeSection = 'pizarra';
  let activeGoalPeriod = 'todas';
  let calDate = new Date();
  let draggedCardId = null;

  // ---------- Utilidades ----------
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatDateEs(iso) {
    if (!iso) return 'Sin fecha';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function showToast(msg, type) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 3200);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  function getClientById(id) {
    return state.clientes.find(function (c) { return c.id === id; }) || null;
  }

  // ---------- Datos iniciales (solo si la base está vacía) ----------
  function createSeedData() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');

    const c1 = {
      id: 'cli_aura',
      name: 'Aura Studio',
      color: '#9d4eff',
      status: 'Activo',
      services: ['Reels mensuales', 'Motion Graphics', 'Estrategia'],
      notes: 'Estética minimalista oscura, transiciones rápidas y foco en producto.'
    };
    const c2 = {
      id: 'cli_kinetix',
      name: 'Kinetix Lab',
      color: '#facc15',
      status: 'Activo',
      services: ['Podcast', 'Carruseles', 'Paid Media'],
      notes: 'Tono técnico pero cercano. Priorizar clips verticales de 45s.'
    };
    const c3 = {
      id: 'cli_nomada',
      name: 'Nómada Café',
      color: '#34d399',
      status: 'Prospecto',
      services: ['Branding', 'Reels lanzamiento'],
      notes: 'Propuesta enviada para campaña de apertura.'
    };

    return {
      clientes: [c1, c2, c3],
      storyboard: [
        {
          id: 'sb_1',
          title: 'Reel lanzamiento colección cápsula',
          clientId: c1.id,
          format: 'Reel',
          status: 'idea',
          priority: 'Alta',
          owner: 'Sofía',
          targetDate: y + '-' + m + '-22',
          script: 'Hook visual de 2s con cambio de iluminación + 3 planos detalle.',
          links: ['https://www.instagram.com/']
        },
        {
          id: 'sb_2',
          title: 'Motion 3D intro episodio #14',
          clientId: c2.id,
          format: 'Motion Graphics',
          status: 'produccion',
          priority: 'Media',
          owner: 'Marcos',
          targetDate: y + '-' + m + '-20',
          script: 'Mantener paleta amarilla sobre fondo negro, duración 6s.',
          links: []
        },
        {
          id: 'sb_3',
          title: 'Carrusel: 5 errores de pauta orgánica',
          clientId: c2.id,
          format: 'Carrusel',
          status: 'revision',
          priority: 'Alta',
          owner: 'Lucía',
          targetDate: y + '-' + m + '-19',
          script: '8 slides con tipografía bold y CTA final a DM.',
          links: []
        },
        {
          id: 'sb_4',
          title: 'Podcast Ep. 13 — Corte vertical',
          clientId: c2.id,
          format: 'Podcast',
          status: 'listo',
          priority: 'Baja',
          owner: 'Marcos',
          targetDate: y + '-' + m + '-15',
          script: 'Subtítulos dinámicos amarillos aprobados por cliente.',
          links: []
        },
        {
          id: 'sb_5',
          title: 'Teaser campaña apertura Nómada',
          clientId: c3.id,
          format: 'Reel',
          status: 'idea',
          priority: 'Media',
          owner: 'Sofía',
          targetDate: y + '-' + m + '-27',
          script: 'Sonido ambiente de espresso + ritmo rápido.',
          links: []
        }
      ],
      metas: [
        {
          id: 'meta_1',
          title: 'Entregar 12 Reels mensuales sin retrasos',
          period: 'Mensual',
          deadline: y + '-' + m + '-28',
          description: 'Cumplir el calendario editorial de cuentas activas.',
          subtasks: [
            { id: 'st_1', text: 'Aprobar guiones de Aura Studio', done: true },
            { id: 'st_2', text: 'Grabar B-roll en estudio', done: true },
            { id: 'st_3', text: 'Cerrar edición de 4 piezas pendientes', done: false }
          ]
        },
        {
          id: 'meta_2',
          title: 'Ordenar banco de referencias Q4',
          period: 'Semanal',
          deadline: y + '-' + m + '-21',
          description: 'Clasificar moodboards y transiciones por formato.',
          subtasks: [
            { id: 'st_4', text: 'Subir referencias de Motion 3D', done: true },
            { id: 'st_5', text: 'Etiquetar links de Reels virales', done: false }
          ]
        },
        {
          id: 'meta_3',
          title: 'Cerrar 2 nuevos retainers trimestrales',
          period: 'Trimestral',
          deadline: y + '-' + m + '-30',
          description: 'Convertir prospectos clave con demo reels.',
          subtasks: [
            { id: 'st_6', text: 'Presentar deck a Nómada Café', done: false },
            { id: 'st_7', text: 'Actualizar reel comercial de CLAVE', done: false }
          ]
        }
      ],
      eventos: [
        {
          id: 'ev_1',
          title: 'Rodaje Aura Studio',
          type: 'Grabación',
          date: y + '-' + m + '-18',
          time: '10:00',
          clientId: c1.id,
          notes: 'Estudio B, llevar estabilizador y luz LED.'
        },
        {
          id: 'ev_2',
          title: 'Entrega Carrusel Kinetix',
          type: 'Entrega',
          date: y + '-' + m + '-19',
          time: '16:00',
          clientId: c2.id,
          notes: 'Enviar exportados en 1080x1350.'
        },
        {
          id: 'ev_3',
          title: 'Publicación Reel Cápsula',
          type: 'Publicación',
          date: y + '-' + m + '-22',
          time: '19:00',
          clientId: c1.id,
          notes: 'Publicar en collab con cuenta principal.'
        },
        {
          id: 'ev_4',
          title: 'Reunión creativa semanal',
          type: 'Reunión',
          date: y + '-' + m + '-21',
          time: '11:00',
          clientId: '',
          notes: 'Revisión de pizarra y prioridades.'
        }
      ],
      referencias: [
        {
          id: 'ref_1',
          kind: 'link',
          title: 'Moodboard iluminación neón violeta',
          url: 'https://www.pinterest.com/',
          category: 'Diseño / Moodboard',
          tags: ['iluminación', 'violeta', 'estudio'],
          createdAt: new Date().toISOString()
        },
        {
          id: 'ref_2',
          kind: 'link',
          title: 'Carpeta maestra de brandbooks',
          url: 'https://drive.google.com/',
          category: 'Drive / Carpeta',
          tags: ['brandbook', 'clientes'],
          createdAt: new Date().toISOString()
        }
      ]
    };
  }

  // ---------- Persistencia ----------
  async function saveItem(collection, item) {
    const idx = state[collection].findIndex(function (x) { return x.id === item.id; });
    if (idx >= 0) {
      state[collection][idx] = item;
    } else {
      state[collection].push(item);
    }
    renderAll();
    try {
      await window.ClaveSync.upsertItem(collection, item, state);
    } catch (err) {
      showToast('Guardado en local; error al sincronizar: ' + err.message, 'warn');
    }
  }

  async function removeItem(collection, id) {
    state[collection] = state[collection].filter(function (x) { return x.id !== id; });
    renderAll();
    try {
      await window.ClaveSync.deleteItem(collection, id, state);
    } catch (err) {
      showToast('Eliminado en local; error al sincronizar: ' + err.message, 'warn');
    }
  }

  // ---------- Navegación ----------
  function switchSection(section) {
    activeSection = section;
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.section === section);
    });
    document.querySelectorAll('.view-section').forEach(function (sec) {
      sec.classList.toggle('active', sec.id === 'section-' + section);
    });

    const meta = SECTION_META[section];
    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.subtitle;
    document.getElementById('primary-action-btn').textContent = meta.action;

    // Cerrar drawer móvil
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('open');
  }

  // ---------- Renderizado de selects de clientes ----------
  function populateClientSelects() {
    const selects = [
      { id: 'kanban-filter-client', emptyLabel: 'Todos los clientes' },
      { id: 'card-client', emptyLabel: 'Sin cliente asignado' },
      { id: 'event-client', emptyLabel: 'Sin cliente específico' }
    ];
    selects.forEach(function (cfg) {
      const el = document.getElementById(cfg.id);
      if (!el) return;
      const prev = el.value;
      el.innerHTML = '<option value="">' + cfg.emptyLabel + '</option>';
      state.clientes.forEach(function (c) {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        el.appendChild(opt);
      });
      el.value = prev;
    });
  }

  // ---------- SECCIÓN 1: PIZARRA / STORYBOARD ----------
  function renderKanban() {
    const board = document.getElementById('kanban-board');
    const search = (document.getElementById('kanban-search').value || '').trim().toLowerCase();
    const filterClient = document.getElementById('kanban-filter-client').value;
    const filterFormat = document.getElementById('kanban-filter-format').value;

    const filtered = state.storyboard.filter(function (card) {
      if (filterClient && card.clientId !== filterClient) return false;
      if (filterFormat && card.format !== filterFormat) return false;
      if (search) {
        const hay = [card.title, card.owner, card.script, card.format].join(' ').toLowerCase();
        if (hay.indexOf(search) === -1) return false;
      }
      return true;
    });

    board.innerHTML = '';

    COLUMNS.forEach(function (col) {
      const cards = filtered.filter(function (c) { return c.status === col.id; });
      const colEl = document.createElement('div');
      colEl.className = 'kanban-col';
      colEl.dataset.status = col.id;

      colEl.innerHTML =
        '<div class="kanban-col-header">' +
          '<div class="kanban-col-title">' +
            '<span class="col-accent" style="background:' + col.color + '"></span>' +
            '<span>' + escapeHtml(col.label) + '</span>' +
          '</div>' +
          '<span class="col-count">' + cards.length + '</span>' +
        '</div>' +
        '<div class="kanban-list"></div>';

      const listEl = colEl.querySelector('.kanban-list');

      if (cards.length === 0) {
        listEl.innerHTML = '<div class="empty-col">Arrastra tarjetas aquí</div>';
      } else {
        cards.forEach(function (card) {
          const client = getClientById(card.clientId);
          const prioClass = card.priority === 'Alta' ? 'badge-red' : (card.priority === 'Media' ? 'badge-yellow' : 'badge-muted');

          const cardEl = document.createElement('article');
          cardEl.className = 'kanban-card';
          cardEl.draggable = true;
          cardEl.dataset.id = card.id;

          cardEl.innerHTML =
            '<div class="card-top">' +
              '<span class="card-client-pill">' +
                '<span class="client-dot" style="background:' + (client ? client.color : '#6e6e85') + '"></span>' +
                escapeHtml(client ? client.name : 'Interno') +
              '</span>' +
              '<span class="badge ' + prioClass + '">' + escapeHtml(card.priority || 'Media') + '</span>' +
            '</div>' +
            '<div class="card-title">' + escapeHtml(card.title) + '</div>' +
            '<div class="card-meta">' +
              '<span class="badge badge-violet">' + escapeHtml(card.format || 'Otro') + '</span>' +
              (card.links && card.links.length ? '<span class="badge badge-muted">' + card.links.length + ' ref.</span>' : '') +
            '</div>' +
            '<div class="card-footer">' +
              '<span>' + escapeHtml(card.owner || 'Sin asignar') + '</span>' +
              '<span>' + formatDateEs(card.targetDate) + '</span>' +
            '</div>';

          cardEl.addEventListener('dragstart', function (e) {
            draggedCardId = card.id;
            cardEl.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', card.id);
          });

          cardEl.addEventListener('dragend', function () {
            draggedCardId = null;
            cardEl.classList.remove('dragging');
            document.querySelectorAll('.kanban-col.drag-over').forEach(function (c) {
              c.classList.remove('drag-over');
            });
          });

          cardEl.addEventListener('click', function () {
            openCardModal(card);
          });

          listEl.appendChild(cardEl);
        });
      }

      // Drop handlers en la columna completa
      colEl.addEventListener('dragover', function (e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        colEl.classList.add('drag-over');
      });

      colEl.addEventListener('dragleave', function (e) {
        if (!colEl.contains(e.relatedTarget)) {
          colEl.classList.remove('drag-over');
        }
      });

      colEl.addEventListener('drop', function (e) {
        e.preventDefault();
        colEl.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/plain') || draggedCardId;
        if (!id) return;
        const card = state.storyboard.find(function (c) { return c.id === id; });
        if (!card || card.status === col.id) return;
        const updated = Object.assign({}, card, { status: col.id });
        saveItem('storyboard', updated);
        showToast('Movido a "' + col.label + '"', 'success');
      });

      board.appendChild(colEl);
    });
  }

  function openCardModal(card) {
    document.getElementById('form-card-error').textContent = '';
    document.getElementById('modal-card-title').textContent = card ? 'Editar pieza' : 'Nueva pieza';
    document.getElementById('card-id').value = card ? card.id : '';
    document.getElementById('card-title').value = card ? card.title : '';
    document.getElementById('card-client').value = card ? (card.clientId || '') : '';
    document.getElementById('card-format').value = card ? (card.format || 'Reel') : 'Reel';
    document.getElementById('card-status').value = card ? (card.status || 'idea') : 'idea';
    document.getElementById('card-priority').value = card ? (card.priority || 'Media') : 'Media';
    document.getElementById('card-owner').value = card ? (card.owner || '') : '';
    document.getElementById('card-date').value = card ? (card.targetDate || '') : '';
    document.getElementById('card-script').value = card ? (card.script || '') : '';
    document.getElementById('card-links').value = card && Array.isArray(card.links) ? card.links.join('\n') : '';
    document.getElementById('delete-card-btn').hidden = !card;
    openModal('modal-card');
  }

  // ---------- SECCIÓN 2: METAS Y OBJETIVOS ----------
  function computeGoalProgress(goal) {
    const subs = Array.isArray(goal.subtasks) ? goal.subtasks : [];
    if (subs.length === 0) return 0;
    const doneCount = subs.filter(function (s) { return s.done; }).length;
    return Math.round((doneCount / subs.length) * 100);
  }

  function renderGoals() {
    const grid = document.getElementById('goals-grid');
    const summaryEl = document.getElementById('goals-summary');

    const list = state.metas.filter(function (g) {
      return activeGoalPeriod === 'todas' || g.period === activeGoalPeriod;
    });

    const avg = list.length
      ? Math.round(list.reduce(function (acc, g) { return acc + computeGoalProgress(g); }, 0) / list.length)
      : 0;
    summaryEl.textContent = list.length + ' meta(s) · Progreso promedio: ' + avg + '%';

    grid.innerHTML = '';
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty-col">No hay metas en esta vista. Crea una nueva meta para comenzar.</div>';
      return;
    }

    list.forEach(function (goal) {
      const pct = computeGoalProgress(goal);
      const card = document.createElement('article');
      card.className = 'goal-card';

      const periodBadge = goal.period === 'Semanal' ? 'badge-violet' : (goal.period === 'Mensual' ? 'badge-yellow' : 'badge-blue');

      card.innerHTML =
        '<div class="goal-header">' +
          '<div>' +
            '<span class="badge ' + periodBadge + '">' + escapeHtml(goal.period) + '</span>' +
            '<h3 class="goal-title" style="margin-top:8px">' + escapeHtml(goal.title) + '</h3>' +
          '</div>' +
          '<button class="icon-btn edit-goal-btn" type="button" title="Editar meta">✎</button>' +
        '</div>' +
        (goal.description ? '<p class="goal-desc">' + escapeHtml(goal.description) + '</p>' : '') +
        '<div class="progress-row">' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<span class="progress-pct">' + pct + '%</span>' +
        '</div>' +
        '<div class="subtask-list"></div>' +
        (goal.deadline ? '<div class="muted-text">Fecha límite: ' + formatDateEs(goal.deadline) + '</div>' : '');

      card.querySelector('.edit-goal-btn').addEventListener('click', function () {
        openGoalModal(goal);
      });

      const subListEl = card.querySelector('.subtask-list');
      (goal.subtasks || []).forEach(function (sub) {
        const label = document.createElement('label');
        label.className = 'subtask-item' + (sub.done ? ' done' : '');
        label.innerHTML =
          '<input type="checkbox" ' + (sub.done ? 'checked' : '') + ' />' +
          '<span>' + escapeHtml(sub.text) + '</span>';

        label.querySelector('input').addEventListener('change', function (e) {
          const updatedSubs = goal.subtasks.map(function (s) {
            return s.id === sub.id ? Object.assign({}, s, { done: e.target.checked }) : s;
          });
          saveItem('metas', Object.assign({}, goal, { subtasks: updatedSubs }));
        });
        subListEl.appendChild(label);
      });

      grid.appendChild(card);
    });
  }

  function addSubtaskEditorRow(sub) {
    const container = document.getElementById('goal-subtasks-editor');
    const row = document.createElement('div');
    row.className = 'subtask-edit-row';
    row.dataset.id = (sub && sub.id) ? sub.id : uid('st');
    row.dataset.done = (sub && sub.done) ? '1' : '0';
    row.innerHTML =
      '<input type="text" class="subtask-input" placeholder="Descripción de la subtarea..." value="' + escapeHtml(sub ? sub.text : '') + '" />' +
      '<button type="button" class="icon-btn remove-sub-btn" title="Quitar">✕</button>';
    row.querySelector('.remove-sub-btn').addEventListener('click', function () {
      row.remove();
    });
    container.appendChild(row);
  }

  function openGoalModal(goal) {
    document.getElementById('form-goal-error').textContent = '';
    document.getElementById('modal-goal-title').textContent = goal ? 'Editar meta' : 'Nueva meta';
    document.getElementById('goal-id').value = goal ? goal.id : '';
    document.getElementById('goal-title').value = goal ? goal.title : '';
    document.getElementById('goal-period').value = goal ? goal.period : 'Mensual';
    document.getElementById('goal-deadline').value = goal ? (goal.deadline || '') : '';
    document.getElementById('goal-desc').value = goal ? (goal.description || '') : '';
    document.getElementById('delete-goal-btn').hidden = !goal;

    const editor = document.getElementById('goal-subtasks-editor');
    editor.innerHTML = '';
    if (goal && Array.isArray(goal.subtasks) && goal.subtasks.length > 0) {
      goal.subtasks.forEach(addSubtaskEditorRow);
    } else {
      addSubtaskEditorRow(null);
    }
    openModal('modal-goal');
  }

  // ---------- SECCIÓN 3: CALENDARIO ----------
  function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('cal-month-label');
    const year = calDate.getFullYear();
    const month = calDate.getMonth();

    const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));
    label.textContent = monthName;

    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Lunes = 0
    const startDate = new Date(year, month, 1 - startWeekday);
    const todayIso = toIsoDate(new Date());

    grid.innerHTML = '';
    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const iso = toIsoDate(cellDate);
      const isCurrentMonth = cellDate.getMonth() === month;

      const cell = document.createElement('div');
      cell.className = 'cal-cell' + (isCurrentMonth ? '' : ' other-month') + (iso === todayIso ? ' is-today' : '');
      cell.innerHTML =
        '<div class="cal-day-num">' + cellDate.getDate() + '</div>' +
        '<div class="cal-events"></div>';

      const eventsWrap = cell.querySelector('.cal-events');
      const dayEvents = state.eventos
        .filter(function (ev) { return ev.date === iso; })
        .sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });

      dayEvents.forEach(function (ev) {
        const pill = document.createElement('div');
        pill.className = 'cal-event-pill type-' + ev.type;
        pill.title = (ev.time ? ev.time + ' — ' : '') + ev.title;

        pill.innerHTML =
          '<span class="cal-event-title">' +
            (ev.time ? '<strong>' + escapeHtml(ev.time) + '</strong> ' : '') +
            escapeHtml(ev.title) +
          '</span>' +
          '<button type="button" class="cal-event-del" title="Eliminar evento" aria-label="Eliminar evento">×</button>';

        // Forma 1 de eliminar: botón rápido "×" al pasar el cursor
        pill.querySelector('.cal-event-del').addEventListener('click', function (e) {
          e.stopPropagation();
          removeItem('eventos', ev.id);
          showToast('Evento eliminado', 'success');
        });

        // Clic en el evento abre modal de edición (donde está la Forma 2)
        pill.addEventListener('click', function (e) {
          e.stopPropagation();
          openEventModal(ev, iso);
        });

        eventsWrap.appendChild(pill);
      });

      cell.addEventListener('click', function () {
        openEventModal(null, iso);
      });

      grid.appendChild(cell);
    }
  }

  function openEventModal(ev, defaultDate) {
    document.getElementById('form-event-error').textContent = '';
    document.getElementById('modal-event-title').textContent = ev ? 'Editar evento' : 'Nuevo evento';
    document.getElementById('event-id').value = ev ? ev.id : '';
    document.getElementById('event-title').value = ev ? ev.title : '';
    document.getElementById('event-type').value = ev ? ev.type : 'Grabación';
    document.getElementById('event-date').value = ev ? ev.date : (defaultDate || toIsoDate(new Date()));
    document.getElementById('event-time').value = ev ? (ev.time || '') : '';
    document.getElementById('event-client').value = ev ? (ev.clientId || '') : '';
    document.getElementById('event-notes').value = ev ? (ev.notes || '') : '';
    document.getElementById('delete-event-btn').hidden = !ev;
    openModal('modal-event');
  }

  // ---------- SECCIÓN 4: CLIENTES ----------
  function renderClients() {
    const grid = document.getElementById('clients-grid');
    const search = (document.getElementById('clients-search').value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('clients-filter-status').value;

    const list = state.clientes.filter(function (c) {
      if (statusFilter && c.status !== statusFilter) return false;
      if (search) {
        const hay = [c.name, (c.services || []).join(' '), c.notes].join(' ').toLowerCase();
        if (hay.indexOf(search) === -1) return false;
      }
      return true;
    });

    grid.innerHTML = '';
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty-col">No se encontraron clientes.</div>';
      return;
    }

    list.forEach(function (c) {
      const activePieces = state.storyboard.filter(function (card) {
        return card.clientId === c.id && card.status !== 'listo';
      }).length;
      const totalPieces = state.storyboard.filter(function (card) {
        return card.clientId === c.id;
      }).length;

      const statusBadge = c.status === 'Activo' ? 'badge-green' : (c.status === 'Prospecto' ? 'badge-yellow' : 'badge-muted');

      const card = document.createElement('article');
      card.className = 'client-card';
      card.style.borderTopColor = c.color || '#9d4eff';

      card.innerHTML =
        '<div class="client-card-head">' +
          '<div class="client-name">' +
            '<span class="client-dot" style="background:' + escapeHtml(c.color || '#9d4eff') + '"></span>' +
            '<span>' + escapeHtml(c.name) + '</span>' +
          '</div>' +
          '<span class="badge ' + statusBadge + '">' + escapeHtml(c.status) + '</span>' +
        '</div>' +
        '<div class="client-services">' +
          (c.services || []).map(function (srv) {
            return '<span class="badge badge-violet">' + escapeHtml(srv) + '</span>';
          }).join('') +
        '</div>' +
        (c.notes ? '<p class="client-notes">' + escapeHtml(c.notes) + '</p>' : '') +
        '<div class="client-footer">' +
          '<span><strong style="color:var(--yellow-400)">' + activePieces + '</strong> piezas activas (' + totalPieces + ' total)</span>' +
          '<button class="btn btn-ghost btn-sm edit-client-btn" type="button">Editar</button>' +
        '</div>';

      card.querySelector('.edit-client-btn').addEventListener('click', function () {
        openClientModal(c);
      });

      grid.appendChild(card);
    });
  }

  function openClientModal(client) {
    document.getElementById('form-client-error').textContent = '';
    document.getElementById('modal-client-title').textContent = client ? 'Editar cliente' : 'Nuevo cliente';
    document.getElementById('client-id').value = client ? client.id : '';
    document.getElementById('client-name').value = client ? client.name : '';
    document.getElementById('client-status').value = client ? client.status : 'Activo';
    document.getElementById('client-color').value = client ? (client.color || '#9d4eff') : '#9d4eff';
    document.getElementById('client-services').value = client && Array.isArray(client.services) ? client.services.join(', ') : '';
    document.getElementById('client-notes').value = client ? (client.notes || '') : '';
    document.getElementById('delete-client-btn').hidden = !client;
    openModal('modal-client');
  }

  // ---------- SECCIÓN 5: REFERENCIAS Y ARCHIVOS ----------
  function renderRefs() {
    const grid = document.getElementById('refs-grid');
    const search = (document.getElementById('refs-search').value || '').trim().toLowerCase();
    const filterType = document.getElementById('refs-filter-type').value;
    const filterCat = document.getElementById('refs-filter-category').value;

    const list = state.referencias.filter(function (r) {
      if (filterType && r.kind !== filterType) return false;
      if (filterCat && r.category !== filterCat) return false;
      if (search) {
        const hay = [r.title, r.category, (r.tags || []).join(' '), r.fileName || ''].join(' ').toLowerCase();
        if (hay.indexOf(search) === -1) return false;
      }
      return true;
    });

    grid.innerHTML = '';
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty-col">No hay archivos ni enlaces que coincidan con el filtro.</div>';
      return;
    }

    list.forEach(function (ref) {
      const card = document.createElement('article');
      card.className = 'ref-card';

      const isImage = ref.kind === 'file' && ref.mimeType && ref.mimeType.indexOf('image/') === 0;
      const isVideo = ref.kind === 'file' && ref.mimeType && ref.mimeType.indexOf('video/') === 0;
      const previewSrc = ref.previewUrl || ref.url;

      let thumbHtml = '';
      if (isImage) {
        thumbHtml = '<img src="' + escapeHtml(previewSrc) + '" alt="' + escapeHtml(ref.title) + '" loading="lazy" />';
      } else if (isVideo && previewSrc.indexOf('data:') === 0) {
        thumbHtml = '<video src="' + escapeHtml(previewSrc) + '" muted playsinline></video>';
      } else if (ref.kind === 'file') {
        thumbHtml = '<div class="ref-file-icon"><span>📄</span><span>' + escapeHtml((ref.mimeType || 'Archivo').split('/').pop().toUpperCase()) + '</span></div>';
      } else {
        thumbHtml = '<div class="ref-file-icon"><span>🔗</span><span>' + escapeHtml(ref.category || 'Enlace') + '</span></div>';
      }

      const tagsHtml = (ref.tags || []).map(function (t) {
        return '<span class="badge badge-muted">#' + escapeHtml(t) + '</span>';
      }).join('');

      const downloadUrl = ref.downloadUrl || ref.url;

      card.innerHTML =
        '<div class="ref-thumb">' + thumbHtml + '</div>' +
        '<div class="ref-body">' +
          '<div><span class="badge badge-violet">' + escapeHtml(ref.category || (ref.kind === 'file' ? 'Archivo' : 'Enlace')) + '</span></div>' +
          '<div class="ref-title">' + escapeHtml(ref.title) + '</div>' +
          (tagsHtml ? '<div class="ref-tags">' + tagsHtml + '</div>' : '') +
          '<div class="ref-actions">' +
            (ref.kind === 'file'
              ? '<a class="btn btn-secondary btn-sm" href="' + escapeHtml(downloadUrl) + '" download="' + escapeHtml(ref.fileName || ref.title) + '" target="_blank" rel="noopener">Descargar</a>'
              : '<a class="btn btn-secondary btn-sm" href="' + escapeHtml(ref.url) + '" target="_blank" rel="noopener">Abrir enlace</a>') +
            '<button class="btn btn-danger btn-sm del-ref-btn" type="button">Eliminar</button>' +
          '</div>' +
        '</div>';

      card.querySelector('.ref-thumb').addEventListener('click', function () {
        if (ref.kind === 'file') {
          openPreviewModal(ref);
        } else {
          window.open(ref.url, '_blank', 'noopener');
        }
      });

      card.querySelector('.del-ref-btn').addEventListener('click', async function () {
        if (ref.fileId) {
          window.ClaveSync.deleteFile(ref.fileId);
        }
        await removeItem('referencias', ref.id);
        showToast('Elemento eliminado', 'success');
      });

      grid.appendChild(card);
    });
  }

  function openPreviewModal(ref) {
    const body = document.getElementById('modal-preview-body');
    const titleEl = document.getElementById('modal-preview-title');
    const metaEl = document.getElementById('modal-preview-meta');
    const dlEl = document.getElementById('modal-preview-download');

    titleEl.textContent = ref.title;
    metaEl.textContent = (ref.mimeType || 'Archivo') + (ref.size ? ' · ' + Math.round(ref.size / 1024) + ' KB' : '');
    dlEl.href = ref.downloadUrl || ref.url;
    dlEl.setAttribute('download', ref.fileName || ref.title);

    const src = ref.previewUrl || ref.url;
    if (ref.mimeType && ref.mimeType.indexOf('image/') === 0) {
      body.innerHTML = '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(ref.title) + '" />';
    } else if (ref.mimeType && ref.mimeType.indexOf('video/') === 0 && src.indexOf('data:') === 0) {
      body.innerHTML = '<video src="' + escapeHtml(src) + '" controls autoplay></video>';
    } else if (src.indexOf('drive.google.com') !== -1) {
      body.innerHTML = '<iframe src="' + escapeHtml(src) + '" allow="autoplay"></iframe>';
    } else {
      body.innerHTML = '<div class="muted-text">Vista previa no disponible para este formato. Usa el botón Descargar.</div>';
    }
    openModal('modal-preview');
  }

  async function handleFilesUpload(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      showToast('Subiendo "' + file.name + '"...', 'info');
      try {
        const res = await window.ClaveSync.uploadFile(file);
        const refItem = {
          id: uid('ref'),
          kind: 'file',
          title: file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: res.size || file.size,
          fileId: res.fileId || null,
          url: res.url,
          previewUrl: res.previewUrl || res.url,
          downloadUrl: res.downloadUrl || res.url,
          category: 'Archivo',
          tags: [file.type ? file.type.split('/')[0] : 'doc'],
          createdAt: new Date().toISOString()
        };
        await saveItem('referencias', refItem);
        showToast('"' + file.name + '" guardado', 'success');
      } catch (err) {
        showToast('Error con "' + file.name + '": ' + err.message, 'error');
      }
    }
  }

  // ---------- SECCIÓN 6: COMPARTIR / SINCRONIZACIÓN ----------
  function updateSyncUI(info) {
    const statusMap = {
      local: { label: 'Modo local', cls: 'status-local', badge: 'badge-yellow' },
      connected: { label: 'Conectado', cls: 'status-connected', badge: 'badge-green' },
      syncing: { label: 'Sincronizando...', cls: 'status-syncing', badge: 'badge-violet' },
      error: { label: 'Error de red', cls: 'status-error', badge: 'badge-red' }
    };
    const meta = statusMap[info.status] || statusMap.local;

    const pill = document.getElementById('sidebar-sync-pill');
    const topBtn = document.getElementById('topbar-sync-btn');
    pill.className = 'sync-pill ' + meta.cls;
    pill.querySelector('.sync-label').textContent = meta.label;
    topBtn.className = 'sync-status-btn ' + meta.cls;
    document.getElementById('topbar-sync-text').textContent = meta.label;

    const shareBadge = document.getElementById('share-sync-badge');
    shareBadge.className = 'badge ' + meta.badge;
    shareBadge.textContent = meta.label;

    const lastSyncEl = document.getElementById('share-last-sync');
    lastSyncEl.textContent = info.lastSyncAt
      ? new Date(info.lastSyncAt).toLocaleTimeString('es-ES')
      : '—';

    const helpEl = document.getElementById('share-mode-help');
    if (!info.isRemote) {
      helpEl.textContent = 'Estás trabajando en Modo local (localStorage). Para compartir en tiempo real con tu equipo, pega la URL de Apps Script en config.js.';
    } else if (info.status === 'error') {
      helpEl.textContent = 'No se pudo conectar con Google Apps Script: ' + (info.lastError || 'verifica permisos de la Web App.');
    } else {
      helpEl.textContent = 'Sincronizado con Google Sheets y Google Drive. Los cambios se actualizan automáticamente para todo el equipo.';
    }
  }

  function openShareModal() {
    const urlInput = document.getElementById('share-url-input');
    const fallbackUrl = (window.CLAVE_CONFIG && window.CLAVE_CONFIG.PUBLIC_URL) || window.location.href;
    urlInput.value = window.location.protocol === 'file:' ? fallbackUrl : window.location.href;
    updateSyncUI(window.ClaveSync.getStatus());
    openModal('modal-share');
  }

  // ---------- Render global ----------
  function renderAll() {
    populateClientSelects();
    renderKanban();
    renderGoals();
    renderCalendar();
    renderClients();
    renderRefs();
  }

  // ---------- Listeners e inicialización ----------
  function bindEvents() {
    // Navegación sidebar
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSection(btn.dataset.section);
      });
    });

    // Drawer móvil
    document.getElementById('open-sidebar-btn').addEventListener('click', function () {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.add('open');
    });
    document.getElementById('close-sidebar-btn').addEventListener('click', function () {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebar-backdrop').classList.remove('open');
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', function () {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebar-backdrop').classList.remove('open');
    });

    // Botón principal dinámico
    document.getElementById('primary-action-btn').addEventListener('click', function () {
      if (activeSection === 'pizarra') openCardModal(null);
      else if (activeSection === 'metas') openGoalModal(null);
      else if (activeSection === 'calendario') openEventModal(null, toIsoDate(new Date()));
      else if (activeSection === 'clientes') openClientModal(null);
      else if (activeSection === 'referencias') document.getElementById('file-input').click();
    });

    // Cerrar modales
    document.querySelectorAll('.modal-close').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.dataset.close);
      });
    });
    document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) overlay.hidden = true;
      });
    });

    // Filtros Kanban
    ['kanban-search', 'kanban-filter-client', 'kanban-filter-format'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', renderKanban);
      document.getElementById(id).addEventListener('change', renderKanban);
    });
    document.getElementById('kanban-clear-filters').addEventListener('click', function () {
      document.getElementById('kanban-search').value = '';
      document.getElementById('kanban-filter-client').value = '';
      document.getElementById('kanban-filter-format').value = '';
      renderKanban();
    });

    // Form Kanban
    document.getElementById('form-card').addEventListener('submit', async function (e) {
      e.preventDefault();
      const title = document.getElementById('card-title').value.trim();
      const errEl = document.getElementById('form-card-error');
      if (!title) {
        errEl.textContent = 'El título de la pieza es obligatorio.';
        return;
      }
      const linksRaw = document.getElementById('card-links').value.trim();
      const links = linksRaw
        ? linksRaw.split(/[\n,]+/).map(function (s) { return s.trim(); }).filter(Boolean)
        : [];

      const item = {
        id: document.getElementById('card-id').value || uid('sb'),
        title: title,
        clientId: document.getElementById('card-client').value,
        format: document.getElementById('card-format').value,
        status: document.getElementById('card-status').value,
        priority: document.getElementById('card-priority').value,
        owner: document.getElementById('card-owner').value.trim(),
        targetDate: document.getElementById('card-date').value,
        script: document.getElementById('card-script').value.trim(),
        links: links
      };
      closeModal('modal-card');
      await saveItem('storyboard', item);
      showToast('Pieza guardada', 'success');
    });

    document.getElementById('delete-card-btn').addEventListener('click', async function () {
      const id = document.getElementById('card-id').value;
      if (!id) return;
      closeModal('modal-card');
      await removeItem('storyboard', id);
      showToast('Pieza eliminada', 'success');
    });

    // Tabs Metas
    document.querySelectorAll('#goals-period-tabs .tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('#goals-period-tabs .tab-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        activeGoalPeriod = btn.dataset.period;
        renderGoals();
      });
    });

    document.getElementById('add-subtask-btn').addEventListener('click', function () {
      addSubtaskEditorRow(null);
    });

    document.getElementById('form-goal').addEventListener('submit', async function (e) {
      e.preventDefault();
      const title = document.getElementById('goal-title').value.trim();
      const errEl = document.getElementById('form-goal-error');
      if (!title) {
        errEl.textContent = 'El título de la meta es obligatorio.';
        return;
      }
      const subtasks = [];
      document.querySelectorAll('#goal-subtasks-editor .subtask-edit-row').forEach(function (row) {
        const text = row.querySelector('.subtask-input').value.trim();
        if (text) {
          subtasks.push({
            id: row.dataset.id || uid('st'),
            text: text,
            done: row.dataset.done === '1'
          });
        }
      });

      const item = {
        id: document.getElementById('goal-id').value || uid('meta'),
        title: title,
        period: document.getElementById('goal-period').value,
        deadline: document.getElementById('goal-deadline').value,
        description: document.getElementById('goal-desc').value.trim(),
        subtasks: subtasks
      };
      closeModal('modal-goal');
      await saveItem('metas', item);
      showToast('Meta guardada', 'success');
    });

    document.getElementById('delete-goal-btn').addEventListener('click', async function () {
      const id = document.getElementById('goal-id').value;
      if (!id) return;
      closeModal('modal-goal');
      await removeItem('metas', id);
      showToast('Meta eliminada', 'success');
    });

    // Calendario
    document.getElementById('cal-prev-btn').addEventListener('click', function () {
      calDate = new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1);
      renderCalendar();
    });
    document.getElementById('cal-next-btn').addEventListener('click', function () {
      calDate = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1);
      renderCalendar();
    });
    document.getElementById('cal-today-btn').addEventListener('click', function () {
      calDate = new Date();
      renderCalendar();
    });

    document.getElementById('form-event').addEventListener('submit', async function (e) {
      e.preventDefault();
      const title = document.getElementById('event-title').value.trim();
      const date = document.getElementById('event-date').value;
      const errEl = document.getElementById('form-event-error');
      if (!title || !date) {
        errEl.textContent = 'Completa el título y la fecha del evento.';
        return;
      }
      const item = {
        id: document.getElementById('event-id').value || uid('ev'),
        title: title,
        type: document.getElementById('event-type').value,
        date: date,
        time: document.getElementById('event-time').value,
        clientId: document.getElementById('event-client').value,
        notes: document.getElementById('event-notes').value.trim()
      };
      closeModal('modal-event');
      await saveItem('eventos', item);
      showToast('Evento guardado', 'success');
    });

    // Forma 2 de eliminar evento: botón dentro del modal
    document.getElementById('delete-event-btn').addEventListener('click', async function () {
      const id = document.getElementById('event-id').value;
      if (!id) return;
      closeModal('modal-event');
      await removeItem('eventos', id);
      showToast('Evento eliminado', 'success');
    });

    // Clientes
    document.getElementById('clients-search').addEventListener('input', renderClients);
    document.getElementById('clients-filter-status').addEventListener('change', renderClients);
    document.querySelectorAll('.swatch').forEach(function (sw) {
      sw.addEventListener('click', function () {
        document.getElementById('client-color').value = sw.dataset.color;
      });
    });

    document.getElementById('form-client').addEventListener('submit', async function (e) {
      e.preventDefault();
      const name = document.getElementById('client-name').value.trim();
      const servicesRaw = document.getElementById('client-services').value.trim();
      const errEl = document.getElementById('form-client-error');
      if (!name || !servicesRaw) {
        errEl.textContent = 'Nombre y servicios contratados son obligatorios.';
        return;
      }
      const services = servicesRaw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      const item = {
        id: document.getElementById('client-id').value || uid('cli'),
        name: name,
        status: document.getElementById('client-status').value,
        color: document.getElementById('client-color').value,
        services: services,
        notes: document.getElementById('client-notes').value.trim()
      };
      closeModal('modal-client');
      await saveItem('clientes', item);
      showToast('Cliente guardado', 'success');
    });

    document.getElementById('delete-client-btn').addEventListener('click', async function () {
      const id = document.getElementById('client-id').value;
      if (!id) return;
      closeModal('modal-client');
      await removeItem('clientes', id);
      showToast('Cliente eliminado', 'success');
    });

    // Referencias y archivos
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');

    document.getElementById('select-files-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      fileInput.click();
    });
    dropzone.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      handleFilesUpload(fileInput.files);
      fileInput.value = '';
    });
    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', function () {
      dropzone.classList.remove('drag-over');
    });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      handleFilesUpload(e.dataTransfer.files);
    });

    document.getElementById('quick-link-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const title = document.getElementById('ref-link-title').value.trim();
      const url = document.getElementById('ref-link-url').value.trim();
      const errEl = document.getElementById('quick-link-error');
      errEl.textContent = '';

      if (!title || !url) {
        errEl.textContent = 'Ingresa título y URL válidos.';
        return;
      }
      if (!/^https?:\/\//i.test(url)) {
        errEl.textContent = 'La URL debe comenzar con http:// o https://';
        return;
      }
      const tagsRaw = document.getElementById('ref-link-tags').value.trim();
      const tags = tagsRaw ? tagsRaw.split(',').map(function (t) { return t.trim(); }).filter(Boolean) : [];

      const item = {
        id: uid('ref'),
        kind: 'link',
        title: title,
        url: url,
        category: document.getElementById('ref-link-category').value,
        tags: tags,
        createdAt: new Date().toISOString()
      };
      e.target.reset();
      await saveItem('referencias', item);
      showToast('Enlace guardado', 'success');
    });

    ['refs-search', 'refs-filter-type', 'refs-filter-category'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', renderRefs);
      document.getElementById(id).addEventListener('change', renderRefs);
    });

    // Compartir / Sync
    document.getElementById('open-share-btn').addEventListener('click', openShareModal);
    document.getElementById('topbar-sync-btn').addEventListener('click', openShareModal);
    document.getElementById('manual-sync-btn').addEventListener('click', async function () {
      const remote = await window.ClaveSync.syncNow();
      if (remote) {
        state = remote;
        renderAll();
        showToast('Sincronización completada', 'success');
      }
    });
    document.getElementById('copy-share-url-btn').addEventListener('click', async function () {
      const val = document.getElementById('share-url-input').value;
      try {
        await navigator.clipboard.writeText(val);
        showToast('Enlace copiado al portapapeles', 'success');
      } catch (err) {
        document.getElementById('share-url-input').select();
        document.execCommand('copy');
        showToast('Enlace copiado', 'success');
      }
    });
  }

  async function bootstrap() {
    bindEvents();

    window.ClaveSync.onStatusChange(updateSyncUI);
    window.ClaveSync.onRemoteData(function (remoteState) {
      state = remoteState;
      renderAll();
    });

    state = await window.ClaveSync.init(createSeedData);
    renderAll();
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
