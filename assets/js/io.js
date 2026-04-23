export const readFileAsText = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });

export const readFileAsBytes = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });

export const readJson = async (file) => JSON.parse(await readFileAsText(file));

const triggerAnchor = (href, filename) => {
  const a = document.createElement("a");
  a.href = href; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  triggerAnchor(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const downloadJson = (obj, filename) => {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  downloadBlob(blob, filename);
};

export const fetchBytes = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch failed: ${url}`);
  return new Uint8Array(await res.arrayBuffer());
};

export const fetchJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch failed: ${url}`);
  return res.json();
};
