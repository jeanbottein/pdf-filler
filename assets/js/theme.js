import { read, write } from "./storage.js";

const MODES = ["auto", "light", "dark"];

const capitalize = (s) => s[0].toUpperCase() + s.slice(1);

const applyTheme = (mode) => {
  const root = document.documentElement;
  if (mode === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", mode);
};

const nextMode = (current) => MODES[(MODES.indexOf(current) + 1) % MODES.length];

export const currentMode = () => read("theme", "auto");

export const themeLabel = (mode) => capitalize(mode);

export const loadTheme = () => {
  applyTheme(currentMode());
};

export const cycleTheme = () => {
  const next = nextMode(currentMode());
  write("theme", next);
  applyTheme(next);
};
