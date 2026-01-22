import { quizQuestions } from './data.js';
import { isValidEmail } from './validation.js';

function escapeHtml(string) {
  return String(string)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderProgress(step) {
  const labels = ['Question 1', 'Question 2', 'Email', 'Done'];
  return `
    <div class="progress" aria-label="Progress">
      ${labels
        .map((l, i) => {
          const active = i === step ? 'is-active' : '';
          const done = i < step ? 'is-done' : '';
          return `<div class="progress__item ${active} ${done}">${escapeHtml(l)}</div>`;
        })
        .join('')}
    </div>
  `;
}

export function renderHeader(headerElement, step) {
  headerElement.innerHTML = renderProgress(step);
}

function renderQuestion(state, questionIndex) {
  const question = quizQuestions[questionIndex];
  const chosen = state.answers[questionIndex];
  const answered = chosen !== null;

  const options = question.options
    .map((option, index) => {
      const classes = ['option'];
      const isChosen = chosen === index;

      if (answered) {
        const isCorrect = index === question.answer;
        if (isCorrect) classes.push('is-correct');
        if (isChosen) classes.push('is-chosen');
        if (isChosen && !isCorrect) classes.push('is-wrong');
      }

      return `
        <button
          type="button"
          class="${classes.join(' ')}"
          data-action="choose-answer"
          data-q="${questionIndex}"
          data-a="${index}"
          ${answered ? 'disabled' : ''}
        >
          <span class="option__letter">${String.fromCharCode(65 + index)}</span>
          <span class="option__text">${escapeHtml(option)}</span>
        </button>
      `;
    })
    .join('');

  return `
    <section class="screen" aria-labelledby="title">
      <h1 id="title" class="title">${escapeHtml(question.title)}</h1>

      <div class="options">
        ${options}
      </div>

      <p class="hint" role="status">
        ${answered ? 'Answer locked. Correct option is highlighted.' : 'Choose one option.'}
      </p>
    </section>
  `;
}

function renderEmail(state) {
  const email = state.email ?? '';
  const emailValid = isValidEmail(email);

  return `
    <section class="screen" aria-labelledby="title">
      <h1 id="title" class="title">Enter your email</h1>

      <form class="form" data-action="submit-email" novalidate>
        <label class="label" for="email">Email</label>
        <input
          id="email"
          class="input"
          name="email"
          type="email"
          inputmode="email"
          autocomplete="email"
          placeholder="name@example.com"
          value="${escapeHtml(email)}"
          aria-invalid="${email ? String(!emailValid) : 'false'}"
        />

        <div class="actions">
          <button id="emailSubmit" class="btn" type="submit" ${emailValid ? '' : 'disabled'}>Submit</button>
        </div>

        <p id="emailHint" class="hint" role="status">
          ${email ? (emailValid ? 'Looks good.' : 'Please enter a valid email.') : 'We’ll show it on the final screen.'}
        </p>
      </form>
    </section>
  `;
}

function renderFinal(state) {
  const rows = quizQuestions
    .map((question, index) => {
      const chosenIndex = state.answers[index];
      const chosenText =
        chosenIndex === null ? '—' : question.options[chosenIndex];
      const correctText =
        question.options[question.answer] ?? 'Correct answer not found';
      const isCorrect = chosenIndex === question.answer;

      return `
        <div class="result-row">
          <div class="result-row__q">${escapeHtml(question.title)}</div>
          <div class="result-row__a">
            <span class="pill ${isCorrect ? 'pill--correct' : 'pill--bad'}">${isCorrect ? 'Correct' : 'Wrong'}</span>
            <div class="result-row__is-correct">
              <div><strong>Your answer:</strong> ${escapeHtml(chosenText)}</div>
              <div><strong>Correct:</strong> ${escapeHtml(correctText)}</div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <section class="screen" aria-labelledby="title">
      <h1 id="title" class="title">Results</h1>

      <div class="summary">
        <div class="summary__item"><strong>Email:</strong> ${escapeHtml(state.email || '—')}</div>
      </div>

      <div class="results">
        ${rows}
      </div>

      <div class="actions">
        <button class="btn btn--secondary" type="button" data-action="reset">Start over</button>
      </div>
    </section>
  `;
}

export function render(appElement, state) {
  const active = document.activeElement;
  const wasEmailFocused = active && active.id === 'email';
  const selectionStart = wasEmailFocused ? active.selectionStart : null;
  const selectionEnd = wasEmailFocused ? active.selectionEnd : null;

  let screen = '';

  if (state.step === 0) screen = renderQuestion(state, 0);
  else if (state.step === 1) screen = renderQuestion(state, 1);
  else if (state.step === 2) screen = renderEmail(state);
  else screen = renderFinal(state);

  appElement.innerHTML = `
    <div class="layout">
      ${screen}
    </div>
  `;

  if (wasEmailFocused && state.step === 2) {
    const input = appElement.querySelector('#email');
    if (input) {
      input.focus();
      const position = selectionStart ?? input.value.length;
      input.setSelectionRange(position, selectionEnd ?? position);
    }
  }
}
