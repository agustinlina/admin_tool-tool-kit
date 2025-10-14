document.addEventListener('DOMContentLoaded', () => {
  function showDolarMsg(text, type = 'success') {
    const el = document.getElementById('dolarMsg');
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = text;
    setTimeout(() => { el.className = ''; el.textContent = ''; }, 3000);
  }

  function renderDolarUI({ valor, updatedAt }) {
    const valueEl = document.getElementById('dolarValueText');
    const timeEl  = document.getElementById('dolarUpdatedAt');
    const formEl  = document.getElementById('dolarForm');
    const editBtn = document.getElementById('editDolarBtn');

    const v = Number(valor) || 0;
    if (valueEl) valueEl.textContent = v.toFixed(2);

    if (timeEl) {
      timeEl.textContent = updatedAt
        ? `(actualizado: ${new Date(updatedAt).toLocaleString()})`
        : '(sin actualización previa)';
    }

    // Si no hay valor -> muestro form. Si hay -> oculto form y muestro "Editar"
    if (formEl) formEl.classList.toggle('d-none', v > 0);
    if (editBtn) editBtn.classList.toggle('d-none', !(v > 0));
  }

  async function fetchDolar() {
    try {
      const res = await fetch('/api/dolar', { method: 'GET' });
      const data = await res.json();
      renderDolarUI({
        valor: typeof data?.valor === 'number' ? data.valor : 0,
        updatedAt: data?.updatedAt || null
      });
    } catch (err) {
      console.error('Error obteniendo dólar:', err);
      showDolarMsg('Error obteniendo el dólar', 'danger');
      renderDolarUI({ valor: 0, updatedAt: null });
    }
  }

  async function saveDolar(valor) {
    const res = await fetch('/api/dolar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ valor })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'No se pudo guardar el dólar');
    return data;
  }

  function openConfirmModal(valor, onConfirm) {
    const span = document.getElementById('confirmDolarValue');
    if (span) span.textContent = Number(valor).toFixed(2);

    const modalEl = document.getElementById('confirmDolarModal');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    const acceptBtn = document.getElementById('confirmDolarAccept');
    const newAcceptBtn = acceptBtn.cloneNode(true); // evita listeners duplicados
    acceptBtn.parentNode.replaceChild(newAcceptBtn, acceptBtn);

    newAcceptBtn.addEventListener('click', async () => {
      try {
        await onConfirm();
        modal.hide();
      } catch (err) {
        console.error(err);
        showDolarMsg(err.message || 'Error al guardar', 'danger');
      }
    }, { once: true });

    modal.show();
  }

  const dolarForm = document.getElementById('dolarForm');
  if (dolarForm) {
    dolarForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('dolarInput');
      const raw = input ? String(input.value).trim() : '';
      const valor = Number(raw.replace(',', '.'));
      if (!Number.isFinite(valor) || valor <= 0) {
        showDolarMsg('Ingresá un valor numérico válido (> 0)', 'danger');
        return;
      }

      openConfirmModal(valor, async () => {
        const data = await saveDolar(valor);
        showDolarMsg('Dólar guardado ✅', 'success');
        renderDolarUI({ valor: data.valor, updatedAt: data.updatedAt });
        if (location.search) history.replaceState(null, '', location.pathname);
      });
    });
  }

  const editBtn = document.getElementById('editDolarBtn');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      const formEl = document.getElementById('dolarForm');
      const input  = document.getElementById('dolarInput');
      const valueEl = document.getElementById('dolarValueText');
      if (!formEl || !input || !valueEl) return;

      const willShow = formEl.classList.contains('d-none');
      formEl.classList.toggle('d-none');
      if (willShow) {
        const current = parseFloat(String(valueEl.textContent).replace(',', '.'));
        if (Number.isFinite(current)) input.value = current.toFixed(2);
        input.focus();
        input.select();
      }
    });
  }

  fetchDolar();
});
