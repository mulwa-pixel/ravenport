// RAVENPORT — lightweight interactions

// Mobile nav toggle
const toggle = document.querySelector('.mobile-toggle');
const navLinks = document.querySelector('.nav-links');
const navActions = document.querySelector('.nav-actions');

if (toggle) {
  toggle.addEventListener('click', () => {
    const isOpen = navLinks.style.display === 'flex';
    navLinks.style.display = isOpen ? 'none' : 'flex';
    navActions.style.display = isOpen ? 'none' : 'flex';
    if (!isOpen) {
      navLinks.style.flexDirection = 'column';
      navLinks.style.position = 'absolute';
      navLinks.style.top = '68px';
      navLinks.style.left = '0';
      navLinks.style.right = '0';
      navLinks.style.background = 'var(--bg)';
      navLinks.style.padding = '20px';
      navLinks.style.borderBottom = '1px solid var(--border)';
      navLinks.style.gap = '16px';
      navActions.style.flexDirection = 'column';
      navActions.style.position = 'absolute';
      navActions.style.top = '220px';
      navActions.style.left = '0';
      navActions.style.right = '0';
      navActions.style.background = 'var(--bg)';
      navActions.style.padding = '0 20px 20px';
      navActions.style.borderBottom = '1px solid var(--border)';
    }
  });
}

// Filter chips
document.querySelectorAll('.filter-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
  });
});

// Simple form validation feedback
document.querySelectorAll('form').forEach(form => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    if (btn) {
      const original = btn.textContent;
      btn.textContent = '✓ Done';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = original;
        btn.disabled = false;
        alert('This is a demo. In the full RAVENPORT platform this action would be processed.');
      }, 800);
    }
  });
});
