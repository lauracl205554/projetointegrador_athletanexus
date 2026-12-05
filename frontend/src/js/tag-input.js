/**
 * Tag input simples (sem dependências) para palavras-chave.
 * Valor armazenado como array de strings normalizadas.
 */
export function initTagInput(root) {
  const input = root.querySelector('[data-tag-input]');
  const tagsEl = root.querySelector('[data-tags]');
  const hiddenName = root.dataset.name;
  const max = Number(root.dataset.max || 20);
  let tags = [];

  function normalize(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .slice(0, 60);
  }

  function sync() {
    tagsEl.innerHTML = '';
    tags.forEach((tag, index) => {
      const pill = document.createElement('span');
      pill.className = 'tag-pill';
      pill.innerHTML = `<span>${escapeHtml(tag)}</span>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-pill__remove';
      btn.setAttribute('aria-label', `Remover ${tag}`);
      btn.textContent = '×';
      btn.addEventListener('click', () => {
        tags.splice(index, 1);
        sync();
      });
      pill.appendChild(btn);
      tagsEl.appendChild(pill);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function addFromString(raw) {
    const parts = String(raw || '').split(',');
    let changed = false;
    for (const part of parts) {
      const tag = normalize(part);
      if (!tag) continue;
      if (tags.includes(tag)) continue;
      if (tags.length >= max) break;
      tags.push(tag);
      changed = true;
    }
    if (changed) sync();
  }

  function removeLast() {
    if (!input.value && tags.length > 0) {
      tags.pop();
      sync();
    }
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addFromString(input.value);
      input.value = '';
    } else if (e.key === 'Backspace') {
      removeLast();
    }
  });

  input.addEventListener('blur', () => {
    if (input.value.trim()) {
      addFromString(input.value);
      input.value = '';
    }
  });

  // Cola lista separada por vírgula
  input.addEventListener('paste', (e) => {
    const text = e.clipboardData?.getData('text');
    if (text && text.includes(',')) {
      e.preventDefault();
      addFromString(text);
      input.value = '';
    }
  });

  return {
    name: hiddenName,
    getValues() { return [...tags]; },
    setValues(values) {
      tags = [];
      (Array.isArray(values) ? values : []).forEach((v) => addFromString(v));
      sync();
    },
    clear() { tags = []; sync(); input.value = ''; }
  };
}
