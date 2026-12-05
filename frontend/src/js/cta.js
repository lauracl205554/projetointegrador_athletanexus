export function initCtaFeedback() {
  const feedback = document.getElementById('cta-feedback');
  const buttons = document.querySelectorAll('[data-action]');
  if (!feedback || buttons.length === 0) return;

  const messages = {
    'criar-conta': 'Cadastro será implementado nas próximas etapas (RF1). Base do projeto pronta.',
    entrar: 'Login será implementado nas próximas etapas. Base do projeto pronta.'
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.getAttribute('data-action');
      feedback.textContent = messages[action] || 'Ação registrada.';
    });
  });
}
