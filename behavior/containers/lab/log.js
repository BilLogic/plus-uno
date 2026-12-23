export const log = (name, detail) => { window.ran.push(detail === undefined ? name : `${name}:${detail}`); };
