// C · Login (Arij Abidi): POST /api/auth/login, keep the JWT, go back where the user came from.
import { post, session } from '/shared/api.js';

const form = document.querySelector('#login-form');
const error = document.querySelector('#login-error');
const button = document.querySelector('#login-button');
const params = new URLSearchParams(location.search);
// only same-site paths, never a full URL (no open redirect)
const next = /^\/[^/\\]/.test(params.get('next') || '') ? params.get('next') : '/overview/';

if (params.get('expired')) show('Session expirée, reconnectez-vous.');
else if (session.token) location.replace(next);

function show(message) {
  error.textContent = message;
  error.hidden = false;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  error.hidden = true;
  button.disabled = true;
  button.textContent = 'Connexion…';
  try {
    const login = await post('/api/auth/login', { email: form.email.value.trim(), password: form.password.value });
    session.save(login);
    location.replace(next);
  } catch (err) {
    show(err.code === 'INVALID_CREDENTIALS' ? 'E-mail ou mot de passe incorrect.' : err.message);
    button.disabled = false;
    button.textContent = 'Se connecter';
  }
});
