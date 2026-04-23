const KEY = "pdfFiller";

const keyOf = (name) => `${KEY}.${name}`;

const safe = (fn, fallback) => {
  try { return fn(); } catch { return fallback; }
};

export const read = (name, fallback = null) =>
  safe(() => JSON.parse(localStorage.getItem(keyOf(name))) ?? fallback, fallback);

export const write = (name, value) => {
  safe(() => localStorage.setItem(keyOf(name), JSON.stringify(value)));
};

export const remove = (name) => {
  safe(() => localStorage.removeItem(keyOf(name)));
};

export const debounce = (fn, ms = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};
