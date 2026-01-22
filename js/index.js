import { createStore } from './store.js';
import { render, renderHeader } from './render.js';
import { isValidEmail } from './validation.js';

const appElement = document.getElementById('app');
const headerElement = document.getElementById('header');
const store = createStore();
let prevStep = store.getState().step;
let transitionTimer = null;

render(appElement, store.getState());
renderHeader(headerElement, store.getState().step);

store.subscribe((state) => {
  if (state.step === prevStep) return;

  const from = prevStep;
  const to = state.step;

  const showAnswerFeedback =
    (from === 0 && to === 1) || (from === 1 && to === 2);

  if (showAnswerFeedback && !transitionTimer) {
    render(appElement, { ...state, step: from });
    renderHeader(headerElement, from);

    transitionTimer = setTimeout(() => {
      prevStep = to;
      transitionTimer = null;
      render(appElement, state);
      renderHeader(headerElement, state.step);
    }, 600);

    return;
  }

  prevStep = to;
  render(appElement, state);
  renderHeader(headerElement, state.step);
});

appElement.addEventListener('click', (e) => {
  const element = e.target.closest('[data-action]');
  if (!element) return;

  const action = element.dataset.action;

  if (action === 'choose-answer') {
    const questionIndex = Number(element.dataset.q);
    const answerIndex = Number(element.dataset.a);
    store.setState((prev) => {
      if (prev.answers[questionIndex] !== null) return prev;

      const answers = [...prev.answers];
      answers[questionIndex] = answerIndex;

      return { answers };
    });

    return;
  }

  if (action === 'reset') {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    store.reset();
    prevStep = store.getState().step;
    render(appElement, store.getState());
    renderHeader(headerElement, store.getState().step);
  }
});

appElement.addEventListener('input', (e) => {
  const input = e.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (input.name !== 'email') return;

  const email = input.value;

  store.setState({
    email,
    emailSubmitted: false,
  });

  updateEmailControls(email);
});

appElement.addEventListener('submit', (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (form.dataset.action !== 'submit-email') return;

  e.preventDefault();

  const email = store.getState().email.trim();
  if (!isValidEmail(email)) return;

  store.setState({
    email,
    emailSubmitted: true,
  });
});

function updateEmailControls(email) {
  const submit = appElement.querySelector('#emailSubmit');
  const hint = appElement.querySelector('#emailHint');
  const input = appElement.querySelector('#email');

  if (!submit || !hint || !input) return;

  const emailValid = isValidEmail(email);

  submit.disabled = !emailValid;
  input.setAttribute('aria-invalid', email ? String(!emailValid) : 'false');

  hint.textContent = email
    ? emailValid
      ? 'Looks good.'
      : 'Please enter a valid email.'
    : 'We’ll show it on the final screen.';
}
