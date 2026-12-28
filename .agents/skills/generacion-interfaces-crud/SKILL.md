---
name: generacion-interfaces-crud
description: Define cómo crear o modificar las interfaces de gestión (formularios de creación y edición, tablas de registros y borrado con confirmación) en src/public/ con HTML, CSS y Vanilla JS. Úsala cuando haya que añadir o cambiar el CRUD de un recurso en la interfaz.
---

# Generación de Interfaces CRUD (`src/public/`)

Esta skill define las convenciones, instrucciones paso a paso, ejemplo de uso y reglas de trabajo para construir o modificar las interfaces de gestión en `src/public/` usando HTML5 semántico, CSS3 y Vanilla JavaScript (ES6+).

## 1. Instrucciones

Sigue estos pasos para implementar o modificar el CRUD de un recurso (`incidencias`, `usuarios`, `tecnicos`, `categorias`) en la interfaz web:

1. **Formularios:** Usar un solo formulario por recurso para crear y editar, con campo oculto de `id` (`<input type="hidden">`) y botón `"Cancelar edición"`.
2. **Tablas:** Rellenar las tablas con funciones reutilizables, usando `textContent` (nunca `innerHTML`), con botones de acciones y una fila de `"sin resultados"`. Toda tabla debe mantener siempre la primera celda de `ID` (oculta por CSS en `styles.css`) y su `colSpan` correspondiente en `renderEmptyRow`.
3. **Borrado:** Solicitar siempre confirmación explícita en el `<dialog>` (`#dialog-confirmar-borrado`) antes de ejecutar la petición `DELETE`, cerrando el diálogo explícitamente con `.close()` al cancelar o confirmar.
4. **Mensajes:** Mostrar los mensajes de éxito y error en `#feedback-banner`, presentando el texto `{"error": "..."}` devuelto por la API.
5. **Validación:** Aplicar validación HTML5 (`required`, `type="email"`, etc.) y validación en JavaScript antes de enviar la petición; enviar los campos opcionales vacíos como `null`.
6. **Reutilización:** Usar las funciones que ya existen en `src/public/js/main.js` (`apiRequest`, `showFeedback`, `createTextCell`, `createActionsCell`, `populateSelect`) en vez de repetir código.
7. **Recarga tras cada operación:** Tras crear, editar o eliminar un registro, recargar las tablas y los desplegables.

## 2. Ejemplo de uso

> **Nota:** Ejemplo breve basado en el código real de `src/public/index.html` y `src/public/js/main.js` para el flujo de borrado de un recurso con confirmación en `<dialog>`.

```js
// Referencias reales del <dialog> definidas en src/public/index.html
const dialog = document.getElementById('dialog-confirmar-borrado');
const dialogMensaje = document.getElementById('dialog-mensaje');
const btnCancelarBorrado = document.getElementById('btn-cancelar-borrado');
const btnConfirmarBorrado = document.getElementById('btn-confirmar-borrado');

const RESOURCE_LABELS = {
  incidencias: 'esta incidencia',
  usuarios: 'este usuario',
  tecnicos: 'este técnico',
  categorias: 'esta categoría'
};

let pendingDelete = null;

// 1. Al pulsar cualquier botón de eliminar (creado por createActionsCell) en las tablas:
document.querySelector('.app-main').addEventListener('click', (event) => {
  const deleteBtn = event.target.closest('button[data-action="delete"]');
  if (!deleteBtn) return;

  pendingDelete = {
    resource: deleteBtn.dataset.resource,
    id: deleteBtn.dataset.id
  };

  const label = RESOURCE_LABELS[pendingDelete.resource] || 'este registro';
  // Uso obligatorio de textContent (nunca innerHTML)
  dialogMensaje.textContent = `¿Seguro que deseas eliminar ${label}?`;
  dialog.showModal();
});

// 2. Cancelar eliminación (se cierra con .close() porque los botones son type="button")
btnCancelarBorrado.addEventListener('click', () => {
  pendingDelete = null;
  dialog.close();
});

// 3. Confirmar y ejecutar DELETE /api/v1/<recurso>/:id
btnConfirmarBorrado.addEventListener('click', async () => {
  if (!pendingDelete) return;

  const { resource, id } = pendingDelete;
  pendingDelete = null;
  dialog.close();

  try {
    await apiRequest(`/${resource}/${id}`, { method: 'DELETE' }); // Maneja 204 sin cuerpo
    showFeedback('Registro eliminado correctamente.', 'success');
    await loadAllData(); // Recarga tablas y desplegables
  } catch (err) {
    // Muestra el {"error": "..."} de la API (ej. 409 si tiene incidencias asociadas)
    showFeedback(err.message, 'error');
  }
});
```

## 3. Reglas de trabajo

- **Un recurso por petición:** Implementar un solo recurso por petición y parar para pedir confirmación antes de continuar con el siguiente.
- **Consultar ante dudas:** Ante cualquier duda o ambigüedad no resuelta en `PLAN.md` o en esta Skill, preguntar al usuario antes de decidir por cuenta propia.
- **Alcance estricto:** Seguir estrictamente el alcance definido en `PLAN.md` sin añadir campos, rutas ni dependencias fuera del plan.
