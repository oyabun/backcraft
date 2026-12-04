/* Puntos de enganche de la plataforma. En el navegador valen los de aquí; la app de escritorio (desktop.js) los sustituye. */
export const platform = {
  desktop: false,
  fetch: (url, init) => fetch(url, init),   // el agente; en escritorio sale por Rust, sin CORS
  saveFile: null,      // (nombre, datos) -> diálogo nativo de guardar
  saveProject: null,   // () -> guarda en el archivo abierto o pregunta dónde
  openProject: null,   // () -> diálogo nativo de abrir
  secrets: null,       // { get(nombre), set(nombre, valor) }: llavero del sistema
  docLoaded: null,     // se llama cada vez que loadDoc sustituye el documento
};
