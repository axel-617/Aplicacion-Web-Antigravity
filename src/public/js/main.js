'use strict';

const API_BASE = '/api/v1';

const ESTADO_BADGE_CLASS = {
  'Abierta': 'badge-estado-abierta',
  'En proceso': 'badge-estado-proceso',
  'Cerrada': 'badge-estado-cerrada'
};

const PRIORIDAD_BADGE_CLASS = {
  'Baja': 'badge-prioridad-baja',
  'Media': 'badge-prioridad-media',
  'Alta': 'badge-prioridad-alta'
};

const RESOURCE_LABELS = {
  incidencias: 'esta incidencia',
  usuarios: 'este usuario',
  tecnicos: 'este técnico',
  categorias: 'esta categoría'
};

let pendingDelete = null;

const dom = {
  navButtons: document.querySelectorAll('.nav-btn'),
  sections: document.querySelectorAll('.app-section'),
  feedbackBanner: document.getElementById('feedback-banner'),
  feedbackMessage: document.getElementById('feedback-message'),
  btnCerrarFeedback: document.getElementById('btn-cerrar-feedback'),

  filtroEstado: document.getElementById('filtro-estado'),
  filtroPrioridad: document.getElementById('filtro-prioridad'),
  filtroCategoria: document.getElementById('filtro-categoria'),
  btnLimpiarFiltros: document.getElementById('btn-limpiar-filtros'),

  selectIncidenciaUsuario: document.getElementById('incidencia-usuario'),
  selectIncidenciaTecnico: document.getElementById('incidencia-tecnico'),
  selectIncidenciaCategoria: document.getElementById('incidencia-categoria'),

  tbodyIncidencias: document.getElementById('tbody-incidencias'),
  tbodyUsuarios: document.getElementById('tbody-usuarios'),
  tbodyTecnicos: document.getElementById('tbody-tecnicos'),
  tbodyCategorias: document.getElementById('tbody-categorias'),

  formIncidencias: document.getElementById('form-incidencias'),
  formIncidenciasTitle: document.getElementById('form-incidencias-title'),
  incidenciaId: document.getElementById('incidencia-id'),
  incidenciaTitulo: document.getElementById('incidencia-titulo'),
  incidenciaDescripcion: document.getElementById('incidencia-descripcion'),
  incidenciaEstado: document.getElementById('incidencia-estado'),
  incidenciaPrioridad: document.getElementById('incidencia-prioridad'),
  incidenciaUsuario: document.getElementById('incidencia-usuario'),
  incidenciaTecnico: document.getElementById('incidencia-tecnico'),
  incidenciaCategoria: document.getElementById('incidencia-categoria'),
  btnGuardarIncidencia: document.getElementById('btn-guardar-incidencia'),
  btnCancelarIncidencia: document.getElementById('btn-cancelar-incidencia'),

  formUsuarios: document.getElementById('form-usuarios'),
  formUsuariosTitle: document.getElementById('form-usuarios-title'),
  usuarioId: document.getElementById('usuario-id'),
  usuarioNombre: document.getElementById('usuario-nombre'),
  usuarioEmail: document.getElementById('usuario-email'),
  usuarioDepartamento: document.getElementById('usuario-departamento'),
  btnGuardarUsuario: document.getElementById('btn-guardar-usuario'),
  btnCancelarUsuario: document.getElementById('btn-cancelar-usuario'),

  formTecnicos: document.getElementById('form-tecnicos'),
  formTecnicosTitle: document.getElementById('form-tecnicos-title'),
  tecnicoId: document.getElementById('tecnico-id'),
  tecnicoNombre: document.getElementById('tecnico-nombre'),
  tecnicoEmail: document.getElementById('tecnico-email'),
  tecnicoEspecialidad: document.getElementById('tecnico-especialidad'),
  btnGuardarTecnico: document.getElementById('btn-guardar-tecnico'),
  btnCancelarTecnico: document.getElementById('btn-cancelar-tecnico'),

  formCategorias: document.getElementById('form-categorias'),
  formCategoriasTitle: document.getElementById('form-categorias-title'),
  categoriaId: document.getElementById('categoria-id'),
  categoriaNombre: document.getElementById('categoria-nombre'),
  categoriaDescripcion: document.getElementById('categoria-descripcion'),
  btnGuardarCategoria: document.getElementById('btn-guardar-categoria'),
  btnCancelarCategoria: document.getElementById('btn-cancelar-categoria'),

  dialogConfirmarBorrado: document.getElementById('dialog-confirmar-borrado'),
  dialogMensaje: document.getElementById('dialog-mensaje'),
  btnCancelarBorrado: document.getElementById('btn-cancelar-borrado'),
  btnConfirmarBorrado: document.getElementById('btn-confirmar-borrado')
};

/**
 * Realiza una petición a la API REST (/api/v1).
 * Lee el JSON, maneja respuestas 204 sin cuerpo y propaga {"error": "..."}.
 * @param {string} endpoint
 * @param {RequestInit} [options={}]
 * @returns {Promise<any>}
 */
async function apiRequest(endpoint, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return null;
  }

  const rawText = await response.text();
  let data = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : `Error en la petición (HTTP ${response.status})`;
    throw new Error(message);
  }

  return data;
}

/**
 * Muestra un mensaje de éxito o error en #feedback-banner.
 * @param {string} message
 * @param {'success'|'error'} [type='success']
 */
function showFeedback(message, type = 'success') {
  dom.feedbackBanner.classList.remove('is-success', 'is-error');
  dom.feedbackBanner.classList.add(type === 'error' ? 'is-error' : 'is-success');
  dom.feedbackMessage.textContent = message;
  dom.feedbackBanner.hidden = false;
}

/**
 * Oculta el banner de mensajes y limpia sus clases de estado.
 */
function hideFeedback() {
  dom.feedbackBanner.hidden = true;
  dom.feedbackBanner.classList.remove('is-success', 'is-error');
  dom.feedbackMessage.textContent = '';
}

/**
 * Cambia la sección visible desde el menú de navegación.
 * @param {string} sectionKey
 */
function switchSection(sectionKey) {
  dom.navButtons.forEach((btn) => {
    const isActive = btn.dataset.section === sectionKey;
    btn.classList.toggle('is-active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  dom.sections.forEach((section) => {
    section.hidden = section.id !== `section-${sectionKey}`;
  });
}

/**
 * Crea una celda <td> con texto plano usando textContent.
 * @param {string|number} text
 * @param {string} [className]
 * @returns {HTMLTableCellElement}
 */
function createTextCell(text, className = '') {
  const td = document.createElement('td');
  td.textContent = String(text);
  if (className) {
    td.className = className;
  }
  return td;
}

/**
 * Crea una celda <td> con un badge de estado o prioridad.
 * @param {string} label
 * @param {string} variantClass
 * @returns {HTMLTableCellElement}
 */
function createBadgeCell(label, variantClass) {
  const td = document.createElement('td');
  const span = document.createElement('span');
  span.classList.add('badge');
  if (variantClass) {
    span.classList.add(variantClass);
  }
  span.textContent = label;
  td.appendChild(span);
  return td;
}

/**
 * Crea un elemento SVG usando createElementNS (sin innerHTML).
 * @param {Array<{ tag: string, attrs: Record<string, string> }>} shapes
 * @returns {SVGSVGElement}
 */
function createSvgIcon(shapes) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  shapes.forEach(({ tag, attrs }) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => {
      el.setAttribute(key, value);
    });
    svg.appendChild(el);
  });

  return svg;
}

/**
 * Formatea una fecha textual de la API (ej. "2026-12-09 10:06:38") a dd/mm/aaaa
 * sin usar new Date() para evitar desplazamientos de zona horaria.
 * @param {string} rawDate
 * @returns {string}
 */
function formatDate(rawDate) {
  if (!rawDate || typeof rawDate !== 'string') {
    return '';
  }
  const [datePart] = rawDate.trim().split(/[\sT]/);
  const parts = datePart.split('-');
  if (parts.length !== 3) {
    return rawDate;
  }
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

/**
 * Crea una celda <td> con los botones de acción Editar y Eliminar usando iconos SVG.
 * @param {string} resource
 * @param {number} id
 * @returns {HTMLTableCellElement}
 */
function createActionsCell(resource, id) {
  const td = document.createElement('td');
  const container = document.createElement('div');
  container.className = 'table-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-secondary btn-sm';
  editBtn.dataset.action = 'edit';
  editBtn.dataset.resource = resource;
  editBtn.dataset.id = String(id);
  editBtn.setAttribute('aria-label', 'Editar');
  editBtn.title = 'Editar';
  editBtn.appendChild(
    createSvgIcon([
      { tag: 'path', attrs: { d: 'M12 20h9' } },
      { tag: 'path', attrs: { d: 'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z' } }
    ])
  );

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger btn-sm';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.dataset.resource = resource;
  deleteBtn.dataset.id = String(id);
  deleteBtn.setAttribute('aria-label', 'Eliminar');
  deleteBtn.title = 'Eliminar';
  deleteBtn.appendChild(
    createSvgIcon([
      { tag: 'polyline', attrs: { points: '3 6 5 6 21 6' } },
      {
        tag: 'path',
        attrs: { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }
      },
      { tag: 'line', attrs: { x1: '10', y1: '11', x2: '10', y2: '17' } },
      { tag: 'line', attrs: { x1: '14', y1: '11', x2: '14', y2: '17' } }
    ])
  );

  container.append(editBtn, deleteBtn);
  td.appendChild(container);
  return td;
}

/**
 * Renderiza una fila única con mensaje vacío cuando no hay resultados.
 * @param {HTMLTableSectionElement} tbody
 * @param {number} colspan
 * @param {string} message
 */
function renderEmptyRow(tbody, colspan, message) {
  tbody.replaceChildren();
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = colspan;
  td.className = 'empty-state';
  td.textContent = message;
  tr.appendChild(td);
  tbody.appendChild(tr);
}

/**
 * Rellena un <select> manteniendo únicamente su primera opción por defecto.
 * @param {HTMLSelectElement} selectElement
 * @param {Array<object>} items
 * @param {(item: object) => string} getLabel
 */
function populateSelect(selectElement, items, getLabel) {
  const previousValue = selectElement.value;
  const firstOption = selectElement.options[0];
  selectElement.replaceChildren();
  if (firstOption) {
    selectElement.appendChild(firstOption);
  }

  items.forEach((item) => {
    const option = document.createElement('option');
    option.value = String(item.id);
    option.textContent = getLabel(item);
    selectElement.appendChild(option);
  });

  if (previousValue && Array.from(selectElement.options).some((opt) => opt.value === previousValue)) {
    selectElement.value = previousValue;
  }
}

/**
 * Renderiza el listado de incidencias en #tbody-incidencias.
 * @param {Array<object>} incidencias
 */
function renderIncidencias(incidencias) {
  if (!incidencias.length) {
    renderEmptyRow(dom.tbodyIncidencias, 10, 'No hay incidencias que coincidan con los filtros.');
    return;
  }

  const fragment = document.createDocumentFragment();

  incidencias.forEach((inc) => {
    const tr = document.createElement('tr');

    const tecnicoCell = inc.tecnico_nombre
      ? createTextCell(inc.tecnico_nombre)
      : createTextCell('Sin asignar', 'text-muted');

    tr.append(
      createTextCell(inc.id),
      createTextCell(inc.titulo),
      createTextCell(inc.descripcion),
      createBadgeCell(inc.estado, ESTADO_BADGE_CLASS[inc.estado] || ''),
      createBadgeCell(inc.prioridad, PRIORIDAD_BADGE_CLASS[inc.prioridad] || ''),
      createTextCell(inc.usuario_nombre),
      tecnicoCell,
      createTextCell(inc.categoria_nombre),
      createTextCell(formatDate(inc.fecha_creacion)),
      createActionsCell('incidencias', inc.id)
    );

    fragment.appendChild(tr);
  });

  dom.tbodyIncidencias.replaceChildren(fragment);
}

/**
 * Renderiza el listado de usuarios en #tbody-usuarios.
 * @param {Array<object>} usuarios
 */
function renderUsuarios(usuarios) {
  if (!usuarios.length) {
    renderEmptyRow(dom.tbodyUsuarios, 5, 'No hay usuarios registrados.');
    return;
  }

  const fragment = document.createDocumentFragment();

  usuarios.forEach((usuario) => {
    const tr = document.createElement('tr');
    tr.append(
      createTextCell(usuario.id),
      createTextCell(usuario.nombre),
      createTextCell(usuario.email),
      createTextCell(usuario.departamento),
      createActionsCell('usuarios', usuario.id)
    );
    fragment.appendChild(tr);
  });

  dom.tbodyUsuarios.replaceChildren(fragment);
}

/**
 * Renderiza el listado de técnicos en #tbody-tecnicos.
 * @param {Array<object>} tecnicos
 */
function renderTecnicos(tecnicos) {
  if (!tecnicos.length) {
    renderEmptyRow(dom.tbodyTecnicos, 5, 'No hay técnicos registrados.');
    return;
  }

  const fragment = document.createDocumentFragment();

  tecnicos.forEach((tecnico) => {
    const tr = document.createElement('tr');
    tr.append(
      createTextCell(tecnico.id),
      createTextCell(tecnico.nombre),
      createTextCell(tecnico.email),
      createTextCell(tecnico.especialidad),
      createActionsCell('tecnicos', tecnico.id)
    );
    fragment.appendChild(tr);
  });

  dom.tbodyTecnicos.replaceChildren(fragment);
}

/**
 * Renderiza el listado de categorías en #tbody-categorias.
 * @param {Array<object>} categorias
 */
function renderCategorias(categorias) {
  if (!categorias.length) {
    renderEmptyRow(dom.tbodyCategorias, 4, 'No hay categorías registradas.');
    return;
  }

  const fragment = document.createDocumentFragment();

  categorias.forEach((categoria) => {
    const tr = document.createElement('tr');
    const descripcionCell = categoria.descripcion
      ? createTextCell(categoria.descripcion)
      : createTextCell('Sin descripción', 'text-muted');

    tr.append(
      createTextCell(categoria.id),
      createTextCell(categoria.nombre),
      descripcionCell,
      createActionsCell('categorias', categoria.id)
    );
    fragment.appendChild(tr);
  });

  dom.tbodyCategorias.replaceChildren(fragment);
}

/**
 * Construye la query string a partir de los filtros actuales de incidencias.
 * @returns {string}
 */
function buildIncidenciasQuery() {
  const params = new URLSearchParams();

  if (dom.filtroEstado.value) {
    params.set('estado', dom.filtroEstado.value);
  }
  if (dom.filtroPrioridad.value) {
    params.set('prioridad', dom.filtroPrioridad.value);
  }
  if (dom.filtroCategoria.value) {
    params.set('id_categoria', dom.filtroCategoria.value);
  }

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Carga las incidencias aplicando los filtros activos.
 */
async function loadIncidencias() {
  const query = buildIncidenciasQuery();
  const incidencias = await apiRequest(`/incidencias${query}`);
  renderIncidencias(incidencias);
}

/**
 * Carga usuarios, técnicos y categorías, actualizando sus tablas y los desplegables.
 */
async function loadCatalogos() {
  const [usuarios, tecnicos, categorias] = await Promise.all([
    apiRequest('/usuarios'),
    apiRequest('/tecnicos'),
    apiRequest('/categorias')
  ]);

  renderUsuarios(usuarios);
  renderTecnicos(tecnicos);
  renderCategorias(categorias);

  populateSelect(
    dom.selectIncidenciaUsuario,
    usuarios,
    (u) => `${u.nombre} (${u.departamento})`
  );
  populateSelect(
    dom.selectIncidenciaTecnico,
    tecnicos,
    (t) => `${t.nombre} (${t.especialidad})`
  );
  populateSelect(dom.selectIncidenciaCategoria, categorias, (c) => c.nombre);
  populateSelect(dom.filtroCategoria, categorias, (c) => c.nombre);
}

/**
 * Carga inicial completa de catálogos e incidencias.
 */
async function loadAllData() {
  try {
    await Promise.all([loadCatalogos(), loadIncidencias()]);
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Restablece un formulario CRUD al modo creación.
 * @param {object} config
 */
function resetResourceForm(config) {
  config.form.reset();
  config.idInput.value = '';
  config.titleEl.textContent = config.defaultTitle;
  config.submitBtn.textContent = config.defaultSubmitText;
  config.cancelBtn.hidden = true;
}

/**
 * Activa el modo edición en un formulario CRUD.
 * @param {object} config
 * @param {number|string} id
 */
function activateEditForm(config, id) {
  config.idInput.value = String(id);
  config.titleEl.textContent = config.editTitle;
  config.submitBtn.textContent = config.editSubmitText;
  config.cancelBtn.hidden = false;
}

/**
 * Maneja el envío reutilizable (POST / PUT) de un formulario CRUD.
 * @param {SubmitEvent} event
 * @param {object} options
 */
async function submitResourceForm(event, options) {
  event.preventDefault();

  if (!options.form.reportValidity()) {
    return;
  }

  const payload = options.buildPayload();
  if (!payload) {
    return;
  }

  const id = options.idInput.value;
  const isEditing = Boolean(id);

  try {
    if (isEditing) {
      await apiRequest(`${options.endpoint}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      showFeedback(options.updateMessage, 'success');
    } else {
      await apiRequest(options.endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showFeedback(options.createMessage, 'success');
    }

    options.onReset();
    await loadAllData();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

/**
 * Registra la delegación de eventos Editar/Eliminar en una tabla.
 * @param {HTMLTableSectionElement} tbody
 * @param {string} expectedResource
 * @param {(id: string) => void} onEdit
 */
function bindTableActions(tbody, expectedResource, onEdit) {
  tbody.addEventListener('click', (event) => {
    const actionBtn = event.target.closest('button[data-action]');
    if (!actionBtn) {
      return;
    }

    const { action, resource, id } = actionBtn.dataset;
    if (resource !== expectedResource) {
      return;
    }

    if (action === 'edit') {
      onEdit(id);
    } else if (action === 'delete') {
      openDeleteDialog(resource, id);
    }
  });
}

const CATEGORIA_FORM_CONFIG = {
  form: dom.formCategorias,
  idInput: dom.categoriaId,
  titleEl: dom.formCategoriasTitle,
  defaultTitle: 'Nueva categoría',
  editTitle: 'Editar categoría',
  submitBtn: dom.btnGuardarCategoria,
  defaultSubmitText: 'Guardar categoría',
  editSubmitText: 'Actualizar categoría',
  cancelBtn: dom.btnCancelarCategoria
};

const USUARIO_FORM_CONFIG = {
  form: dom.formUsuarios,
  idInput: dom.usuarioId,
  titleEl: dom.formUsuariosTitle,
  defaultTitle: 'Nuevo usuario',
  editTitle: 'Editar usuario',
  submitBtn: dom.btnGuardarUsuario,
  defaultSubmitText: 'Guardar usuario',
  editSubmitText: 'Actualizar usuario',
  cancelBtn: dom.btnCancelarUsuario
};

const TECNICO_FORM_CONFIG = {
  form: dom.formTecnicos,
  idInput: dom.tecnicoId,
  titleEl: dom.formTecnicosTitle,
  defaultTitle: 'Nuevo técnico',
  editTitle: 'Editar técnico',
  submitBtn: dom.btnGuardarTecnico,
  defaultSubmitText: 'Guardar técnico',
  editSubmitText: 'Actualizar técnico',
  cancelBtn: dom.btnCancelarTecnico
};

const INCIDENCIA_FORM_CONFIG = {
  form: dom.formIncidencias,
  idInput: dom.incidenciaId,
  titleEl: dom.formIncidenciasTitle,
  defaultTitle: 'Nueva incidencia',
  editTitle: 'Editar incidencia',
  submitBtn: dom.btnGuardarIncidencia,
  defaultSubmitText: 'Guardar incidencia',
  editSubmitText: 'Actualizar incidencia',
  cancelBtn: dom.btnCancelarIncidencia
};

/**
 * Valida nombre y email compartidos entre usuarios y técnicos.
 * @param {HTMLInputElement} nombreInput
 * @param {HTMLInputElement} emailInput
 * @returns {{ nombre: string, email: string }|null}
 */
function validateNombreYEmail(nombreInput, emailInput) {
  const nombre = nombreInput.value.trim();
  if (!nombre) {
    showFeedback('El campo nombre es obligatorio', 'error');
    nombreInput.focus();
    return null;
  }

  const email = emailInput.value.trim().toLowerCase();
  if (!email) {
    showFeedback('El campo email es obligatorio', 'error');
    emailInput.focus();
    return null;
  }
  if (!EMAIL_REGEX.test(email)) {
    showFeedback('El formato del email no es válido', 'error');
    emailInput.focus();
    return null;
  }

  return { nombre, email };
}

/**
 * Restablece el formulario de categorías al modo creación.
 */
function resetCategoriaForm() {
  resetResourceForm(CATEGORIA_FORM_CONFIG);
}

/**
 * Carga una categoría en el formulario para editarla.
 * @param {string} id
 */
async function startEditCategoria(id) {
  try {
    const categoria = await apiRequest(`/categorias/${id}`);
    activateEditForm(CATEGORIA_FORM_CONFIG, categoria.id);
    dom.categoriaNombre.value = categoria.nombre;
    dom.categoriaDescripcion.value = categoria.descripcion || '';
    dom.categoriaNombre.focus();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

/**
 * Valida y construye el payload de categorías (descripcion vacía -> null).
 * @returns {{ nombre: string, descripcion: string|null }|null}
 */
function buildCategoriaPayload() {
  const nombre = dom.categoriaNombre.value.trim();
  if (!nombre) {
    showFeedback('El campo nombre es obligatorio', 'error');
    dom.categoriaNombre.focus();
    return null;
  }

  const rawDescripcion = dom.categoriaDescripcion.value.trim();
  return {
    nombre,
    descripcion: rawDescripcion === '' ? null : rawDescripcion
  };
}

/**
 * Restablece el formulario de usuarios al modo creación.
 */
function resetUsuarioForm() {
  resetResourceForm(USUARIO_FORM_CONFIG);
}

/**
 * Carga un usuario en el formulario para editarlo.
 * @param {string} id
 */
async function startEditUsuario(id) {
  try {
    const usuario = await apiRequest(`/usuarios/${id}`);
    activateEditForm(USUARIO_FORM_CONFIG, usuario.id);
    dom.usuarioNombre.value = usuario.nombre;
    dom.usuarioEmail.value = usuario.email;
    dom.usuarioDepartamento.value = usuario.departamento;
    dom.usuarioNombre.focus();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

/**
 * Valida y construye el payload de usuarios antes de enviarlo a la API.
 * @returns {{ nombre: string, email: string, departamento: string }|null}
 */
function buildUsuarioPayload() {
  const base = validateNombreYEmail(dom.usuarioNombre, dom.usuarioEmail);
  if (!base) {
    return null;
  }

  const departamento = dom.usuarioDepartamento.value.trim();
  if (!departamento) {
    showFeedback('El campo departamento es obligatorio', 'error');
    dom.usuarioDepartamento.focus();
    return null;
  }

  return { ...base, departamento };
}

/**
 * Restablece el formulario de técnicos al modo creación.
 */
function resetTecnicoForm() {
  resetResourceForm(TECNICO_FORM_CONFIG);
}

/**
 * Carga un técnico en el formulario para editarlo.
 * @param {string} id
 */
async function startEditTecnico(id) {
  try {
    const tecnico = await apiRequest(`/tecnicos/${id}`);
    activateEditForm(TECNICO_FORM_CONFIG, tecnico.id);
    dom.tecnicoNombre.value = tecnico.nombre;
    dom.tecnicoEmail.value = tecnico.email;
    dom.tecnicoEspecialidad.value = tecnico.especialidad;
    dom.tecnicoNombre.focus();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

/**
 * Valida y construye el payload de técnicos antes de enviarlo a la API.
 * @returns {{ nombre: string, email: string, especialidad: string }|null}
 */
function buildTecnicoPayload() {
  const base = validateNombreYEmail(dom.tecnicoNombre, dom.tecnicoEmail);
  if (!base) {
    return null;
  }

  const especialidad = dom.tecnicoEspecialidad.value.trim();
  if (!especialidad) {
    showFeedback('El campo especialidad es obligatorio', 'error');
    dom.tecnicoEspecialidad.focus();
    return null;
  }

  return { ...base, especialidad };
}

/**
 * Restablece el formulario de incidencias al modo creación.
 */
function resetIncidenciaForm() {
  resetResourceForm(INCIDENCIA_FORM_CONFIG);
}

/**
 * Carga una incidencia en el formulario para editarla.
 * @param {string} id
 */
async function startEditIncidencia(id) {
  try {
    const incidencia = await apiRequest(`/incidencias/${id}`);
    activateEditForm(INCIDENCIA_FORM_CONFIG, incidencia.id);
    dom.incidenciaTitulo.value = incidencia.titulo;
    dom.incidenciaDescripcion.value = incidencia.descripcion;
    dom.incidenciaEstado.value = incidencia.estado;
    dom.incidenciaPrioridad.value = incidencia.prioridad;
    dom.incidenciaUsuario.value = String(incidencia.id_usuario);
    dom.incidenciaTecnico.value =
      incidencia.id_tecnico !== null ? String(incidencia.id_tecnico) : '';
    dom.incidenciaCategoria.value = String(incidencia.id_categoria);
    dom.incidenciaTitulo.focus();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

/**
 * Valida y construye el payload de incidencias (id_tecnico vacío -> null).
 * @returns {object|null}
 */
function buildIncidenciaPayload() {
  const titulo = dom.incidenciaTitulo.value.trim();
  if (!titulo) {
    showFeedback('El campo título es obligatorio', 'error');
    dom.incidenciaTitulo.focus();
    return null;
  }

  const descripcion = dom.incidenciaDescripcion.value.trim();
  if (!descripcion) {
    showFeedback('El campo descripción es obligatorio', 'error');
    dom.incidenciaDescripcion.focus();
    return null;
  }

  const estado = dom.incidenciaEstado.value;
  if (!estado) {
    showFeedback('Debes seleccionar un estado', 'error');
    dom.incidenciaEstado.focus();
    return null;
  }

  const prioridad = dom.incidenciaPrioridad.value;
  if (!prioridad) {
    showFeedback('Debes seleccionar una prioridad', 'error');
    dom.incidenciaPrioridad.focus();
    return null;
  }

  const idUsuario = Number(dom.incidenciaUsuario.value);
  if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
    showFeedback('Debes seleccionar un usuario', 'error');
    dom.incidenciaUsuario.focus();
    return null;
  }

  const rawTecnico = dom.incidenciaTecnico.value;
  const idTecnico = rawTecnico === '' ? null : Number(rawTecnico);

  const idCategoria = Number(dom.incidenciaCategoria.value);
  if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
    showFeedback('Debes seleccionar una categoría', 'error');
    dom.incidenciaCategoria.focus();
    return null;
  }

  return {
    titulo,
    descripcion,
    estado,
    prioridad,
    id_usuario: idUsuario,
    id_tecnico: idTecnico,
    id_categoria: idCategoria
  };
}

const FORM_RESETTERS = {
  incidencias: { idInput: dom.incidenciaId, reset: resetIncidenciaForm },
  usuarios: { idInput: dom.usuarioId, reset: resetUsuarioForm },
  tecnicos: { idInput: dom.tecnicoId, reset: resetTecnicoForm },
  categorias: { idInput: dom.categoriaId, reset: resetCategoriaForm }
};

/**
 * Abre el diálogo modal de confirmación antes de ejecutar DELETE.
 * @param {string} resource
 * @param {string} id
 */
function openDeleteDialog(resource, id) {
  pendingDelete = { resource, id };
  const label = RESOURCE_LABELS[resource] || 'este registro';
  dom.dialogMensaje.textContent = `¿Seguro que deseas eliminar ${label}?`;
  dom.dialogConfirmarBorrado.showModal();
}

/**
 * Cierra el diálogo de confirmación limpiando el borrado pendiente.
 */
function closeDeleteDialog() {
  pendingDelete = null;
  dom.dialogConfirmarBorrado.close();
}

/**
 * Ejecuta el borrado confirmado en el <dialog> y recarga tablas y desplegables.
 */
async function confirmPendingDelete() {
  if (!pendingDelete) {
    return;
  }

  const { resource, id } = pendingDelete;
  closeDeleteDialog();

  try {
    await apiRequest(`/${resource}/${id}`, { method: 'DELETE' });

    const targetForm = FORM_RESETTERS[resource];
    if (targetForm && targetForm.idInput.value === id) {
      targetForm.reset();
    }

    showFeedback('Registro eliminado correctamente.', 'success');
    await loadAllData();
  } catch (err) {
    showFeedback(err.message, 'error');
  }
}

/**
 * Registra los listeners de navegación, filtros, banner, diálogo y CRUD activos.
 */
function initEventListeners() {
  dom.navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchSection(btn.dataset.section);
    });
  });

  dom.btnCerrarFeedback.addEventListener('click', hideFeedback);

  const handleFilterChange = async () => {
    try {
      await loadIncidencias();
    } catch (err) {
      showFeedback(err.message, 'error');
    }
  };

  dom.filtroEstado.addEventListener('change', handleFilterChange);
  dom.filtroPrioridad.addEventListener('change', handleFilterChange);
  dom.filtroCategoria.addEventListener('change', handleFilterChange);

  dom.btnLimpiarFiltros.addEventListener('click', async () => {
    dom.filtroEstado.value = '';
    dom.filtroPrioridad.value = '';
    dom.filtroCategoria.value = '';
    await handleFilterChange();
  });

  dom.formCategorias.addEventListener('submit', (event) =>
    submitResourceForm(event, {
      endpoint: '/categorias',
      form: dom.formCategorias,
      idInput: dom.categoriaId,
      buildPayload: buildCategoriaPayload,
      onReset: resetCategoriaForm,
      createMessage: 'Categoría creada correctamente.',
      updateMessage: 'Categoría actualizada correctamente.'
    })
  );
  dom.btnCancelarCategoria.addEventListener('click', resetCategoriaForm);
  bindTableActions(dom.tbodyCategorias, 'categorias', startEditCategoria);

  dom.formUsuarios.addEventListener('submit', (event) =>
    submitResourceForm(event, {
      endpoint: '/usuarios',
      form: dom.formUsuarios,
      idInput: dom.usuarioId,
      buildPayload: buildUsuarioPayload,
      onReset: resetUsuarioForm,
      createMessage: 'Usuario creado correctamente.',
      updateMessage: 'Usuario actualizado correctamente.'
    })
  );
  dom.btnCancelarUsuario.addEventListener('click', resetUsuarioForm);
  bindTableActions(dom.tbodyUsuarios, 'usuarios', startEditUsuario);

  dom.formTecnicos.addEventListener('submit', (event) =>
    submitResourceForm(event, {
      endpoint: '/tecnicos',
      form: dom.formTecnicos,
      idInput: dom.tecnicoId,
      buildPayload: buildTecnicoPayload,
      onReset: resetTecnicoForm,
      createMessage: 'Técnico creado correctamente.',
      updateMessage: 'Técnico actualizado correctamente.'
    })
  );
  dom.btnCancelarTecnico.addEventListener('click', resetTecnicoForm);
  bindTableActions(dom.tbodyTecnicos, 'tecnicos', startEditTecnico);

  dom.formIncidencias.addEventListener('submit', (event) =>
    submitResourceForm(event, {
      endpoint: '/incidencias',
      form: dom.formIncidencias,
      idInput: dom.incidenciaId,
      buildPayload: buildIncidenciaPayload,
      onReset: resetIncidenciaForm,
      createMessage: 'Incidencia creada correctamente.',
      updateMessage: 'Incidencia actualizada correctamente.'
    })
  );
  dom.btnCancelarIncidencia.addEventListener('click', resetIncidenciaForm);
  bindTableActions(dom.tbodyIncidencias, 'incidencias', startEditIncidencia);

  dom.btnCancelarBorrado.addEventListener('click', closeDeleteDialog);
  dom.btnConfirmarBorrado.addEventListener('click', confirmPendingDelete);
  dom.dialogConfirmarBorrado.addEventListener('cancel', () => {
    pendingDelete = null;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  loadAllData();
});
