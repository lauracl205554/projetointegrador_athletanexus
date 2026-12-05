import '../styles/main.css';
import { initMenu } from './menu.js';
import { initCtaFeedback } from './cta.js';

function setCurrentYear() {
  const el = document.getElementById('ano-atual');
  if (el) el.textContent = String(new Date().getFullYear());
}

function init() {
  setCurrentYear();
  initMenu();
  initCtaFeedback();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
