import { quizQuestions } from './data.js';

const STORAGE_KEY = 'mini-quiz-state';
const STATE_VERSION = 1;

function getInitialState() {
  return {
    version: STATE_VERSION,
    answers: Array(quizQuestions.length).fill(null),
    email: '',
    emailSubmitted: false,
  };
}

function calculateStep(state) {
  const unansweredIndex = state.answers.findIndex((answer) => answer === null);
  if (unansweredIndex !== -1) return unansweredIndex;
  if (!state.emailSubmitted) return 2;
  return 3;
}

function normalizeState(state) {
  return {
    ...state,
    step: calculateStep(state),
  };
}

function isStateOk(state) {
  if (!state || typeof state !== 'object') return false;
  if (state.version !== STATE_VERSION) return false;

  if (
    !Array.isArray(state.answers) ||
    state.answers.length !== quizQuestions.length
  )
    return false;

  for (let i = 0; i < state.answers.length; i++) {
    const value = state.answers[i];
    if (value === null) continue;
    if (
      !Number.isInteger(value) ||
      value < 0 ||
      value >= quizQuestions[i].options.length
    )
      return false;
  }

  if (typeof state.email !== 'string') return false;
  if (typeof state.emailSubmitted !== 'boolean') return false;

  return true;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeState(getInitialState());

    const parsed = JSON.parse(raw);
    if (!isStateOk(parsed)) return normalizeState(getInitialState());
    return normalizeState(parsed);
  } catch {
    return normalizeState(getInitialState());
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function createStore() {
  let state = loadState();
  const listeners = new Set();

  function getState() {
    return state;
  }

  function setState(next) {
    const patch = typeof next === 'function' ? next(state) : next;

    state = normalizeState({ ...state, ...patch });
    saveState(state);
    for (const fn of listeners) fn(state);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function reset() {
    state = normalizeState(getInitialState());
    saveState(state);
    for (const fn of listeners) fn(state);
  }

  return { getState, setState, subscribe, reset };
}
