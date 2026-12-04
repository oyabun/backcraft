/* ---------- ajustes, tema e idioma ---------- */
/* El texto fuente de la interfaz está en español. En inglés se traduce en el DOM: cada nodo de texto y cada atributo
   title/aria-label/placeholder se busca en EN (frase exacta) o en PAT (frases con datos). Un MutationObserver aplica lo mismo
   a lo que el inspector vuelve a pintar. Lo que escribe la persona (nombres de capas y tintas) no se toca. */
export const EN = {
  // barra superior y herramientas
  'reversos de naipe': 'card-back editor', 'Deshacer': 'Undo', 'Rehacer': 'Redo', 'Deshacer (Ctrl+Z)': 'Undo (Ctrl+Z)', 'Rehacer (Ctrl+Mayús+Z)': 'Redo (Ctrl+Shift+Z)',
  'Rejilla': 'Grid', 'Mostrar la rejilla y ajustar los puntos a ella': 'Show the grid and snap points to it', 'Paso de la rejilla': 'Grid step',
  '0,25 mm': '0.25 mm', '0,5 mm': '0.5 mm', 'Imán': 'Snap', 'Ajustar a nodos existentes, a sus copias y a los ejes': 'Snap to existing nodes, their copies and the axes',
  'Guías': 'Guides', 'Sangrado, margen de seguridad y ejes de simetría': 'Bleed, safe margin and symmetry axes',
  'Vista previa': 'Preview', 'Ver la carta cortada, sin guías': 'See the trimmed card, without guides',
  'Alejar': 'Zoom out', 'Acercar': 'Zoom in', 'Encajar': 'Fit', 'Encajar la carta en la ventana (Ctrl+0)': 'Fit the card to the window (Ctrl+0)',
  'Plantillas': 'Templates', 'Mover la barra de herramientas': 'Move the toolbar', 'Arrastra para mover la barra (doble clic: restablecer)': 'Drag to move the toolbar (double-click: reset)', 'Editar nodos': 'Edit nodes', 'Intro': 'Enter', 'Muestra los nodos del trazado para moverlos y curvarlos (Intro)': 'Shows the path nodes so you can move and curve them (Enter)',
  'Arrastra las esquinas o los lados para cambiar el tamaño (Mayús: proporcional, Alt: desde el centro) y el punto superior para girar. Arrastra la forma para moverla. Trazados: doble clic o Intro para editar nodos.': 'Drag the corners or sides to resize (Shift: proportional, Alt: from the center) and the top point to rotate. Drag the shape to move it. Paths: double-click or Enter to edit nodes.', 'Duplicar, ordenar, alinear, convertir y combinar formas: menús Editar y Objeto.': 'Duplicate, arrange, align, convert and combine shapes: Edit and Object menus.', 'Mostrar los objetos de la capa': 'Show the objects in the layer', '¿Empezar un diseño nuevo?': 'Start a new design?', 'Descartar y empezar': 'Discard and start', 'Cancelar': 'Cancel',
  'El lienzo tiene contenido y se descartará. Ctrl+Z lo recupera mientras no cierres la página; guarda el proyecto antes si quieres conservarlo.': 'The canvas has content and it will be discarded. Ctrl+Z brings it back as long as you do not close the page; save the project first if you want to keep it.', 'Girar (Mayús: pasos de 15°)': 'Rotate (Shift: 15° steps)', 'Agrupar': 'Group', 'Ctrl+Mayús+G': 'Ctrl+Shift+G', 'Formas agrupadas. Se seleccionan y se mueven juntas.': 'Shapes grouped. They select and move together.', 'Hecho. Las dos formas se han combinado en un motivo.': 'Done. The two shapes were combined into a motif.', 'Girar': 'Rotate', 'Girar 90° a la derecha': 'Rotate 90° clockwise', 'Girar 90° a la izquierda': 'Rotate 90° counterclockwise', 'Girar 180°': 'Rotate 180°', 'Girar 45° a la derecha': 'Rotate 45° clockwise', 'Girar 45° a la izquierda': 'Rotate 45° counterclockwise', 'Voltear horizontalmente': 'Flip horizontally', 'Voltear verticalmente': 'Flip vertically', 'Ordenar': 'Arrange', 'Alinear': 'Align', 'Booleanas': 'Boolean', 'Convertir': 'Convert', 'Operaciones booleanas': 'Boolean operations',
  'Alinear a la izquierda': 'Align left', 'Centrar horizontalmente': 'Center horizontally', 'Alinear a la derecha': 'Align right', 'Alinear arriba': 'Align top', 'Centrar verticalmente': 'Center vertically', 'Alinear abajo': 'Align bottom', 'Agente': 'Agent', 'Nueva': 'New', 'Empezar una conversación nueva': 'Start a new conversation', 'Describe la carta que quieres…': 'Describe the card you want…', 'Mensaje para el agente': 'Message for the agent',
  'Imagen': 'Image', 'Enviar': 'Send', 'Parar': 'Stop', 'El agente está trabajando…': 'The agent is working…', 'Trabajando…': 'Working…', 'Detenido.': 'Stopped.', 'Quitar imagen': 'Remove image',
  'Añadir imágenes de ejemplo (también puedes pegarlas o arrastrarlas aquí)': 'Add example images (you can also paste or drop them here)', 'Máximo 4 imágenes por mensaje.': 'At most 4 images per message.', 'No se pudo leer esa imagen.': 'Could not read that image.',
  'Configura el agente en Ajustes.': 'Set up the agent in Settings.', 'Describe la carta que quieres y la construyo en el lienzo. Puedes adjuntar imágenes de ejemplo.': 'Describe the card you want and I will build it on the canvas. You can attach example images.',
  'Prueba: «Un reverso art déco en azul marino y oro con una roseta central y marco fino».': 'Try: “An art deco card back in navy and gold with a central rosette and a thin frame”.',
  'Para empezar, elige un proveedor (Claude, OpenAI, Gemini o un modelo local) y su clave en Ajustes.': 'To start, pick a provider (Claude, OpenAI, Gemini or a local model) and its key in Settings.', 'Abrir ajustes': 'Open settings',
  'Proveedor': 'Provider', 'Con quién habla el agente.': 'Who the agent talks to.', 'Clave de API': 'API key', 'Modelo': 'Model', 'Enviar la vista previa de la carta al modelo (necesita visión)': 'Send the card preview to the model (needs vision)',
  'Probar conexión': 'Test connection', 'Probando…': 'Testing…', '(opcional)': '(optional)',
  'La clave se guarda solo en este navegador y se envía directamente al proveedor elegido. Con un modelo local, activa CORS en su servidor (por ejemplo OLLAMA_ORIGINS).': 'The key is stored only in this browser and sent straight to the chosen provider. With a local model, enable CORS on its server (for example OLLAMA_ORIGINS).', 'Cambiar el ancho del panel izquierdo': 'Resize the left panel', 'Cambiar el ancho del panel derecho': 'Resize the right panel', 'Activar curva suave': 'Turn on smooth curve', 'Convierte las líneas rectas en una curva que pasa por todos los nodos': 'Turns the straight lines into a curve through all the nodes',
  'Con la curva suave activada, cada nodo muestra dos tiradores para curvarla.': 'With smooth curve on, each node shows two handles to shape it.', 'Arrastra los puntos redondos junto al nodo para curvar el trazado.': 'Drag the round points next to the node to curve the path.',
  'Tangente automática': 'Automatic tangent', 'Descarta el tirador manual y vuelve a la tangente automática': 'Drops the manual handle and goes back to the automatic tangent',
  'Doble clic sobre la línea añade un nodo; doble clic sobre un nodo lo alterna entre suave y esquina. Alt+clic en un nodo o Supr lo borra.': 'Double-click the line to add a node; double-click a node to switch it between smooth and corner. Alt+click a node or Del deletes it.',
  'Arrastra un nodo para moverlo y los puntos redondos para curvar. Doble clic en la línea añade un nodo; doble clic en un nodo lo alterna entre suave y esquina. Alt+clic o Supr lo borra. Clic derecho: más opciones.': 'Drag a node to move it and the round points to curve. Double-click the line to add a node; double-click a node to switch it between smooth and corner. Alt+click or Del deletes it. Right-click: more options.',
  'Añadir nodo aquí': 'Add node here', 'Nodo suave': 'Smooth node', 'Nodo en esquina': 'Corner node', 'Nodo suave o esquina': 'Smooth or corner node', 'Cortar el trazado en el nodo': 'Cut the path at the node', 'Unir con otra forma': 'Unite with another shape', 'Restar otra forma': 'Subtract another shape', 'Intersecar con otra forma': 'Intersect with another shape', 'Excluir con otra forma': 'Exclude overlap with another shape', 'Excluir': 'Exclude', 'Para excluir, las dos formas tienen que ser cerradas.': 'To exclude, both shapes must be closed.', 'Cambiar nombre': 'Rename', 'Mostrar': 'Show', 'Ocultar': 'Hide', 'Bloquear': 'Lock', 'Desbloquear': 'Unlock', 'Añadir al grupo': 'Add to group', 'Nuevo grupo': 'New group',
  'Quitar del grupo': 'Remove from group', 'Desagrupar': 'Ungroup', 'Doble clic para cambiar el nombre': 'Double-click to rename', 'Plegar o desplegar el grupo': 'Collapse or expand the group', 'Editar': 'Edit', 'Objeto': 'Object', 'Cortar': 'Cut', 'Copiar': 'Copy', 'Pegar': 'Paste', 'Borrar': 'Delete', 'Quitar la selección': 'Deselect', 'Supr': 'Del', 'Ctrl+Mayús+Z': 'Ctrl+Shift+Z',
  'Traer al frente': 'Bring to front', 'Subir un puesto': 'Raise one step', 'Bajar un puesto': 'Lower one step', 'Enviar al fondo': 'Send to back', 'Ctrl+Mayús+]': 'Ctrl+Shift+]', 'Ctrl+Mayús+[': 'Ctrl+Shift+[',
  'Centrar en la carta': 'Center on the card', 'Duplicar la capa': 'Duplicate layer', 'Subir la capa': 'Raise layer', 'Bajar la capa': 'Lower layer', 'Eliminar la capa': 'Delete layer', 'Importar SVG': 'Import SVG', 'Convierte uno o varios archivos .svg en motivos de «Mis motivos»': 'Turns one or more .svg files into motifs under “My motifs”', 'Mis motivos': 'My motifs',
  'Aquí aparecen los motivos que importes de un SVG (también puedes arrastrarlo al lienzo) o guardes desde una selección.': 'Motifs you import from an SVG (you can also drop it onto the canvas) or save from a selection appear here.',
  'Guardar como motivo': 'Save as motif', 'Guarda este trazado en «Mis motivos» para reutilizarlo': 'Saves this shape under “My motifs” so you can reuse it', 'Capa a motivo': 'Layer to motif',
  'Guarda todo lo que hay en la capa como un solo motivo en «Mis motivos»': 'Saves everything in the layer as a single motif under “My motifs”', 'Quitar de Mis motivos': 'Remove from My motifs',
  'Motivo guardado en «Mis motivos».': 'Motif saved to “My motifs”.', 'La capa no tiene nada que guardar.': 'The layer has nothing to save.', 'Ese SVG es demasiado complejo para un motivo.': 'That SVG is too complex for a motif.',
  'No se pudo leer ese SVG: no tiene formas que se puedan convertir.': 'Could not read that SVG: it has no shapes that can be converted.', 'Vista': 'View', 'Menú principal': 'Main menu', 'Rejilla, imán, guías y vista previa': 'Grid, snapping, guides and preview', 'Paneles': 'Panels', 'Panel lateral': 'Side panel', 'Motivos': 'Motifs', 'Buscar motivos': 'Search motifs', 'Nodos': 'Nodes', 'Añadir nodo': 'Add node', 'Borrar nodo': 'Delete node', 'Cortar aquí': 'Cut here', 'Unir con otro trazado': 'Join with another path', 'Tensión de la curva': 'Curve tension',
  'Inserta un nodo en el punto medio del tramo que sigue al nodo elegido': 'Inserts a node at the midpoint of the segment after the selected node', 'Quita el nodo elegido (Supr)': 'Removes the selected node (Del)',
  'Une este trazado abierto con otro por los extremos más cercanos': 'Joins this open path to another one at their nearest ends', 'Supr borra el nodo elegido.': 'Del deletes the selected node.',
  'Solo se pueden unir trazados abiertos.': 'Only open paths can be joined.', 'Trazados unidos.': 'Paths joined.', 'Para quitarlo entero, bórralo.': 'To remove it entirely, delete the path.', 'Haz clic sobre el otro trazado, sobre su línea.': 'Click the other path, on its line.',
  'Haz clic en el otro trazado abierto para unirlo con este por los extremos más cercanos. Esc cancela.': 'Click the other open path to join it to this one at their nearest ends. Esc cancels.', 'Biblioteca': 'Library', 'Capas y biblioteca': 'Layers and library', 'Cartas de ejemplo para partir de ellas. Se pueden deshacer.': 'Example cards to start from. They can be undone.', 'Cargar una plantilla': 'Load a template', 'Cartas de ejemplo para partir de ellas': 'Example cards to start from',
  'Nuevo': 'New', 'Empezar un diseño en blanco (se puede deshacer)': 'Start a blank design (can be undone)',
  'Abrir': 'Open', 'Abrir un proyecto .json guardado con Backcraft': 'Open a .json project saved with Backcraft',
  'Guardar': 'Save', 'Guardar el proyecto editable como .json': 'Save the editable project as .json', 'Exportar': 'Export',
  'Ajustes': 'Settings', 'Cambiar entre tema claro y oscuro': 'Switch between light and dark theme',
  'Herramientas': 'Tools', 'Seleccionar y editar nodos (V)': 'Select and edit nodes (V)', 'Seleccionar': 'Select',
  'Pluma: trazado por puntos (P)': 'Pen: draw point by point (P)', 'Pluma': 'Pen', 'Mano alzada (B)': 'Freehand (B)', 'Mano alzada': 'Freehand',
  'Línea (L)': 'Line (L)', 'Línea': 'Line', 'Rectángulo (R)': 'Rectangle (R)', 'Rectángulo': 'Rectangle', 'Círculo y elipse (E)': 'Circle and ellipse (E)', 'Círculo': 'Circle',
  'Polígono y estrella (G)': 'Polygon and star (G)', 'Polígono': 'Polygon', 'Trama de rombos (T)': 'Diamond lattice (T)', 'Trama': 'Lattice',
  'Añadir un marco centrado en la carta': 'Add a frame centerd on the card', 'Añadir marco': 'Add frame',
  'Mover la vista (H o Espacio)': 'Pan the view (H or Space)', 'Mover la vista': 'Pan the view',
  'Lienzo de la carta': 'Card canvas', 'Inspector': 'Inspector', 'Ejemplo': 'Example', 'Empezar en blanco': 'Start blank',
  // secciones
  'Capas': 'Layers', 'Simetría de la capa': 'Layer symmetry', 'Relleno con patrón': 'Pattern fill', 'Máscara de la capa': 'Layer mask',
  'Trazo y forma': 'Stroke and shape', 'Biblioteca de motivos': 'Motif library', 'Tintas': 'Inks', 'Carta': 'Card', 'Imagen para calcar': 'Tracing image',
  // exportar
  'Exportar para imprenta': 'Export for print', 'Incluir el sangrado': 'Include the bleed', 'Marcas de corte': 'Crop marks',
  'Línea de troquel con las esquinas redondeadas (tinta plana «Troquel» en el PDF, magenta en el SVG)': 'Die-cut line with rounded corners (spot ink “Troquel” in the PDF, magenta in the SVG)',
  'PDF vectorial CMYK': 'Vector CMYK PDF', 'PNG 600 ppp': 'PNG 600 dpi', 'Copiar SVG': 'Copy SVG', 'Para pegar en Figma, Illustrator o Affinity': 'To paste into Figma, Illustrator or Affinity',
  'Código SVG para copiar': 'SVG code to copy',
  'Cada copia de simetría sale como un trazado real, en milímetros y sin transformaciones. Los grosores se exportan como trazo: si la imprenta pide contornos, expándelos en Illustrator o Affinity antes de enviar.':
    'Each symmetry copy is exported as a real path, in millimeters and without transforms. Line widths are exported as strokes: if your printer asks for outlines, expand them in Illustrator or Affinity before sending.',
  'Cerrar': 'Close',
  // ajustes
  'Idioma': 'Language', 'Automático': 'Automatic', 'Tema': 'Theme', 'Sistema': 'System', 'Claro': 'Light', 'Oscuro': 'Dark',
  'Al abrir el editor': 'When the editor opens', 'Paso de la rejilla inicial': 'Initial grid step', 'Imán activado': 'Snapping on', 'Guías visibles': 'Guides visible',
  'Restablecer ajustes': 'Reset settings', 'Los ajustes se guardan en este navegador. No afectan al diseño ni a lo que exportas.': 'Settings are saved in this browser. They do not affect your design or what you export.',
  'Cambia el idioma de la interfaz.': 'Changes the interface language.', 'Elige el aspecto del editor.': 'Chooses how the editor looks.',
  // ayudas del lienzo
  'Clic para seleccionar, arrastra para mover. Arrastra un nodo para editarlo; doble clic sobre un trazado añade un nodo. Supr borra.': 'Click to select, drag to move. Drag a node to edit it; double-click a path to add a node. Del deletes.',
  'Clic para añadir puntos. Doble clic o Intro para terminar; clic en el primer punto para cerrar. Mayús: ángulos de 15°.': 'Click to add points. Double-click or Enter to finish; click the first point to close. Shift: 15° angles.',
  'Arrastra para dibujar a mano alzada. El trazo se suaviza al soltar.': 'Drag to draw freehand. The stroke is smoothed when you let go.',
  'Arrastra para trazar una línea. Mayús: ángulos de 15°.': 'Drag to draw a line. Shift: 15° angles.',
  'Arrastra de esquina a esquina. Mayús: cuadrado. Alt: desde el centro.': 'Drag corner to corner. Shift: square. Alt: from the center.',
  'Arrastra desde el centro para un círculo. Mayús: elipse libre.': 'Drag from the center for a circle. Shift: free ellipse.',
  'Arrastra desde el centro; la dirección orienta el primer vértice. Mayús: pasos de 15°.': 'Drag from the center; the direction sets the first vertex. Shift: 15° steps.',
  'Arrastra el área que ocupará la trama. Separación y ángulo en el inspector.': 'Drag the area the lattice will fill. Spacing and angle are in the inspector.',
  'Arrastra para mover la vista. Ctrl o ⌘ + rueda para hacer zoom.': 'Drag to pan the view. Ctrl or ⌘ + wheel to zoom.',
  'Haz clic en el lienzo para fijar el centro radial. Esc cancela.': 'Click the canvas to set the radial center. Esc cancels.',
  'Haz clic donde quieras colocar el motivo original. Esc cancela.': 'Click where you want the original motif. Esc cancels.',
  'Arrastra el rectángulo del área. Esc cancela.': 'Drag the area rectangle. Esc cancels.',
  'Haz clic en una forma para usar su silueta. Esc cancela.': 'Click a shape to use its outline. Esc cancels.',
  'Haz clic en la otra forma, la que une, resta o interseca. Esc cancela.': 'Click the other shape, the one to unite, subtract or intersect. Esc cancels.',
  // capas
  'Capa': 'Layer', 'Capa visible': 'Layer visible', 'Mostrar u ocultar': 'Show or hide', 'Nombre de la capa': 'Layer name',
  'Simetría y patrón de la capa': 'Layer symmetry and pattern', 'Trazados en la capa': 'Paths in the layer', 'Capa bloqueada': 'Layer locked', 'Bloquear o desbloquear': 'Lock or unlock',
  'Añadir capa': 'Add layer', 'Libre': 'Free', 'Longitudinal': 'Lengthwise', 'Transversal': 'Crosswise', '4 esquinas': '4 corners', 'Giro 180°': '180° turn', 'Radial': 'Radial', 'Patrón': 'Pattern',
  'Duplicar': 'Duplicate', 'Subir': 'Raise', 'Bajar': 'Lower', 'Eliminar': 'Delete',
  // simetría
  'Simetría en la carta': 'Symmetry on the card', 'Repetición radial alrededor de un centro': 'Radial repeat around a center', 'Sectores': 'Sectors', 'Centro X': 'Center X', 'Centro Y': 'Center Y',
  'Espejo dentro de cada sector (caleidoscopio)': 'Mirror inside each sector (kaleidoscope)', 'Elegir centro en el lienzo': 'Pick center on the canvas', 'Al centro de la carta': 'To the card center',
  'Dibuja en cualquier zona; las copias aparecen al momento.': 'Draw anywhere; the copies appear instantly.',
  'Dibuja el motivo dentro de la celda marcada en magenta.': 'Draw the motif inside the cell marked in magenta.', 'Se repetirá por toda el área.': 'It will repeat across the whole area.',
  'Sin simetría: lo que dibujes queda tal cual.': 'No symmetry: what you draw stays as it is.', 'Las coordenadas se miden desde el centro de la carta.': 'Coordinates are measured from the center of the card.',
  // patrón
  'Rejilla': 'Grid', 'Ladrillo': 'Brick', 'Panal': 'Honeycomb', 'Azar en rejilla': 'Jittered grid', 'Azar libre': 'Free scatter',
  'Repetir lo que hay en la capa como relleno': 'Repeat the layer contents as a fill',
  'El contenido de la capa pasa a ser el motivo y se repite por el área que elijas, en rejilla o al azar. También puedes seleccionar un trazado y pulsar «Repetir como patrón».':
    'The layer contents become the motif and repeat across the area you choose, on a grid or at random. You can also select a path and press “Repeat as pattern”.',
  'Distribución de las copias': 'Copy layout', 'Distancia mínima entre copias': 'Minimum distance between copies', 'Paso entre copias': 'Step between copies', 'Paso X': 'Step X', 'Paso Y': 'Step Y',
  'Desfase entre filas': 'Row offset', 'Desorden sobre la rejilla': 'Scatter off the grid', 'Copias': 'Copies', 'Todas iguales': 'All the same', 'Alternas, giradas 180°': 'Alternate, turned 180°',
  'Alternas, en espejo': 'Alternate, mirrored', 'Giro al azar': 'Random rotation', 'Giro al azar de 90 en 90': 'Random rotation in 90° steps', 'Giro máximo a cada lado': 'Maximum rotation each way',
  'Variación de tamaño': 'Size variation', 'Huecos al azar': 'Random gaps', 'Otra tirada': 'Reshuffle', 'Área que rellena': 'Area to fill', 'Toda la carta': 'Whole card', 'Zona segura': 'Safe zone',
  'Dibujar rectángulo': 'Draw rectangle', 'Usar una forma': 'Use a shape', 'Cortar las copias en el borde del área': 'Clip copies at the edge of the area',
  'Centrar el motivo en el área': 'Center the motif in the area', 'Mover el motivo': 'Move the motif',
  'El original es el de la celda marcada en magenta: lo que edites ahí cambia en todas.': 'The original is the one in the cell marked in magenta: whatever you edit there changes in all of them.',
  'Sin corte, solo entran las copias cuyo centro cae dentro del área.': 'Without clipping, only copies whose center falls inside the area are kept.',
  // máscara
  'Sin máscara': 'No mask', 'Invertir: ocultar lo que cae dentro': 'Invert: hide what falls inside',
  'Es una copia de la forma: si la original cambia, vuelve a elegirla.': 'It is a copy of the shape: if the original changes, pick it again.',
  'Recorta todo el contenido de la capa con un rectángulo o con la silueta de cualquier forma. No borra nada y se quita cuando quieras.': 'Clips all the layer content with a rectangle or the outline of any shape. It deletes nothing and can be removed any time.',
  // biblioteca
  'Un clic inserta el motivo en la capa activa y hereda su simetría o su patrón. Son dibujos propios del editor: cámbiales tamaño, giro, trazo o relleno, y combínalos con Unir, Restar e Intersecar.':
    'One click inserts the motif into the active layer and inherits its symmetry or pattern. They are the editor’s own drawings: change their size, rotation, stroke or fill, and combine them with Unite, Subtract and Intersect.',
  'Palos': 'Suits', 'Rosetas': 'Rosettes', 'Florales': 'Floral', 'Volutas': 'Scrolls', 'Geométricos': 'Geometric', 'Cenefas': 'Borders', 'Marcos': 'Frames',
  'Corazón': 'Heart', 'Pica': 'Spade', 'Trébol': 'Club', 'Diamante': 'Diamond', 'Roseta de 8': '8-petal rosette', 'Roseta de 12': '12-petal rosette', 'Estrella de 8': '8-point star',
  'Destello': 'Sparkle', 'Sol de rayos': 'Sunburst', 'Rueda': 'Wheel', 'Estrella de 5': '5-point star', 'Luna': 'Moon', 'Hoja': 'Leaf', 'Hoja curva': 'Curved leaf', 'Flor de 5': '5-petal flower',
  'Margarita': 'Daisy', 'Capullo': 'Bud', 'Ramita': 'Sprig', 'Trifolio': 'Trefoil', 'Espiral': 'Spiral', 'Voluta en S': 'S-scroll', 'Voluta de esquina': 'Corner scroll', 'Lazo': 'Bow', 'Gancho': 'Hook',
  'Flecha': 'Arrow', 'Cheurón doble': 'Double chevron', 'Rombos anidados': 'Nested diamonds', 'Hexágonos': 'Hexagons', 'Cuadrifolio': 'Quatrefoil', 'Perla': 'Pearl', 'Nudo cuadrado': 'Square knot',
  'Greca': 'Fret', 'Onda': 'Wave', 'Festón': 'Festoon', 'Zigzag': 'Zigzag', 'Cuerda': 'Rope', 'Cadena': 'Chain', 'Cinta': 'Ribbon', 'Cartela': 'Cartouche', 'Medallón de cuentas': 'Beaded medallion',
  'Escudo': 'Shield', 'Corona': 'Crown', 'Óvalo doble': 'Double oval',
  // trazo y forma
  'Trazado': 'Path', 'Círculo o elipse': 'Circle or ellipse', 'Motivo': 'Motif', 'Para lo próximo que dibujes': 'For whatever you draw next',
  'Curva suave por los puntos': 'Smooth curve through the points', 'Cerrar el trazado': 'Close the path', 'Redondeo de esquinas': 'Corner rounding', 'Radio de esquinas': 'Corner radius',
  'Lados o puntas': 'Sides or points', 'Estrella': 'Star', 'Radio interior': 'Inner radius', 'Redondeo': 'Rounding', 'Separación': 'Spacing', 'Ángulo': 'Angle',
  'Cruzada, en rombos': 'Crossed, in diamonds', 'Voltear en espejo': 'Flip as mirror', 'Ancho': 'Width', 'Alto': 'Height', 'Radio X': 'Radius X', 'Radio Y': 'Radius Y', 'Radio': 'Radius', 'Tamaño': 'Size',
  'Ninguno': 'None', 'Trazo': 'Stroke', 'Relleno': 'Fill', 'Grosor': 'Weight', 'Redondos': 'Round', 'Rectos': 'Butt', 'Cuadrados': 'Square', 'Redondas': 'Round', 'Biseladas': 'Bevel',
  'Extremos': 'Ends', 'En punta': 'Miter', 'Uniones': 'Joins', 'Quitar': 'Remove', 'En uso': 'In use', 'copia': 'copy', 'Interfaz': 'Interface', 'Giro': 'Rotation', 'Nodo X': 'Node X', 'Nodo Y': 'Node Y', 'Nodo en esquina: la curva se quiebra aquí': 'Corner node: the curve breaks here',
  'Cortar el trazado en este nodo': 'Cut the path at this node', 'Abre un trazado cerrado o parte en dos uno abierto': 'Opens a closed path or splits an open one in two',
  'Clic en un nodo para moverlo, afinarlo o cortar por él. Doble clic sobre el trazado añade un nodo.': 'Click a node to move it, fine-tune it or cut at it. Double-click the path to add a node.',
  'Centrar': 'Center', 'Al frente': 'Bring to front', 'Al fondo': 'Send to back', 'Repetir como patrón': 'Repeat as pattern',
  'Pasa este trazado a una capa nueva que lo repite como relleno': 'Moves this path to a new layer that repeats it as a fill',
  'Convertir en nodos': 'Convert to nodes', 'Lo convierte en un trazado con nodos que puedes mover uno a uno': 'Turns it into a path with nodes you can move one by one',
  'Convertir en motivo': 'Convert to motif', 'Lo convierte en un motivo que se puede girar y escalar entero': 'Turns it into a motif you can rotate and scale as a whole',
  'Combinar con otra forma': 'Combine with another shape', 'Unir': 'Unite', 'Restar': 'Subtract', 'Intersecar': 'Intersect', 'Pasar a la capa': 'Move to layer',
  // tintas y carta
  'Color en pantalla': 'On-screen color', 'Nombre de la tinta': 'Ink name', 'Calcular el CMYK a partir del color de pantalla': 'Calculate CMYK from the on-screen color', 'Auto': 'Auto',
  'Añadir tinta': 'Add ink', 'Fondo de la carta': 'Card background', 'Papel': 'Paper', 'Azul': 'Blue', 'Rojo': 'Red', 'Tinta': 'Ink',
  'Cambiar una tinta recolorea todo lo que la usa. El color de pantalla es orientativo: el PDF lleva los valores CMYK de aquí.': 'Changing an ink recolors everything that uses it. The on-screen color is only a guide: the PDF carries the CMYK values from here.',
  'Póker, 63,5 × 88,9': 'Poker, 63.5 × 88.9', 'Bridge, 57,15 × 88,9': 'Bridge, 57.15 × 88.9', 'Tarot, 70 × 120': 'Tarot, 70 × 120', 'Mini, 44,45 × 63,5': 'Mini, 44.45 × 63.5', 'A medida': 'Custom',
  'Formato': 'Format', 'Radio de las esquinas': 'Corner radius', 'Sangrado por lado': 'Bleed per side', 'Margen de seguridad': 'Safe margin',
  'Línea continua: corte. Rojo discontinuo: sangrado, lleva el fondo hasta ahí. Azul punteado: margen de seguridad para lo que no deba cortarse.': 'Solid line: trim. Dashed red: bleed, extend the background to it. Dotted blue: safe margin for anything that must not be cut.',
  'Elegir imagen de referencia': 'Choose a reference image', 'Mostrar sobre el diseño': 'Show over the design', 'Opacidad': 'Opacity', 'Escala': 'Scale', 'Quitar imagen': 'Remove image',
  'Sirve de guía para calcar. No se exporta ni se guarda con el proyecto.': 'It is only a guide for tracing. It is not exported or saved with the project.',
  // avisos
  'Hace falta trazo o relleno para que se vea.': 'It needs a stroke or a fill to be visible.',
  'Dibuja el motivo dentro de la celda marcada en magenta: se repetirá por toda el área.': 'Draw the motif inside the cell marked in magenta: it will repeat across the whole area.',
  'Elige un nodo intermedio: por un extremo no hay nada que cortar.': 'Pick a middle node: there is nothing to cut at an end.', 'Trazado partido en dos.': 'Path split in two.',
  'Convertido en motivo: arrastra su tirador para girarlo y escalarlo.': 'Converted to a motif: drag its handle to rotate and scale it.',
  'Elige otra o desbloquéala.': 'Pick another one or unlock it.',
  'Capa de patrón creada. Ajusta la distribución en «Relleno con patrón».': 'Pattern layer created. Adjust the layout under “Pattern fill”.', 'Capa eliminada.': 'Layer deleted.', 'Ctrl+Z la recupera.': 'Ctrl+Z brings it back.',
  'No se pudo cargar el módulo de recorte. Comprueba la conexión y repite.': 'Could not load the clipping module. Check your connection and try again.',
  'Para unir, las dos formas tienen que ser cerradas.': 'To unite, both shapes must be closed.', 'Las formas no se solapan: no quedaría nada.': 'The shapes do not overlap: nothing would be left.',
  'No quedaría nada del trazado.': 'Nothing would be left of the path.', 'Hecho.': 'Done.', 'El resultado es un motivo: se mueve, gira y escala entero.': 'The result is a motif: it moves, rotates and scales as a whole.',
  'La otra forma sigue en su sitio.': 'The other shape stays where it was.', 'Marco': 'Frame', 'Marco añadido.': 'Frame added.', 'Arrastra una esquina con Alt para cambiar el margen por igual.': 'Alt-drag a corner to change the margin evenly.',
  'Una trama de líneas no delimita un área. Elige una forma cerrada.': 'A line lattice does not bound an area. Pick a closed shape.', 'Ahí no hay ninguna forma. Haz clic sobre su contorno o su relleno.': 'There is no shape there. Click its outline or its fill.',
  'Esta app no puede guardar archivos. Abre el editor en un navegador de escritorio.': 'This app cannot save files. Open the editor in a desktop browser.',
  'Las descargas no están disponibles en esta vista. Usa Copiar SVG.': 'Downloads are not available in this view. Use Copy SVG.', 'No se pudo generar el PNG en este navegador.': 'Could not generate the PNG in this browser.',
  'La otra forma tiene que ser cerrada para poder unir, restar o intersecar con ella.': 'The other shape must be closed to unite, subtract or intersect with it.',
  'No se pudo calcular el recorte de estas dos formas.': 'Could not compute the clip of these two shapes.',
  'Haz clic sobre la otra forma, en su contorno o en su relleno.': 'Click the other shape, on its outline or its fill.',
  'Ya hay una descarga en curso.': 'A download is already in progress.', 'Espera un momento y repite.': 'Wait a moment and try again.',
  'No se pudo guardar el archivo.': 'Could not save the file.', 'Prueba con Copiar SVG.': 'Try Copy SVG.',
  'Ctrl+Z recupera lo anterior.': 'Ctrl+Z restores the previous design.', 'Diseño en blanco.': 'Blank design.', 'Ctrl+Z recupera el anterior.': 'Ctrl+Z restores the previous one.', 'Ctrl+Z recupera el ejemplo.': 'Ctrl+Z restores the example.',
  'SVG copiado.': 'SVG copied.', 'Pégalo en Figma, Illustrator o Affinity.': 'Paste it into Figma, Illustrator or Affinity.', 'Copia el código con Ctrl+C.': 'Copy the code with Ctrl+C.',
  'Proyecto abierto.': 'Project opened.', 'Ese archivo no es un proyecto de Backcraft. Abre un .json guardado desde aquí.': 'That file is not a Backcraft project. Open a .json saved from here.',
  // plantillas
  'Barroco': 'Baroque', 'Arcano': 'Arcane', 'Lacería': 'Interlace', 'Trama y medallón': 'Lattice and medallion', 'Filigrana': 'Filigree', 'Jardín': 'Garden', 'Cielo': 'Sky',
  'Fondo': 'Background', 'Esquinas': 'Corners', 'Centro': 'Center', 'Fondo y marcos': 'Background and frames', 'Cenefa y esquinas': 'Border and corners', 'Medallón, base': 'Medallion, base', 'Medallón': 'Medallion',
  'Patrón de cuadrifolios': 'Quatrefoil pattern', 'Greca, arriba y abajo': 'Fret, top and bottom', 'Greca, lados': 'Fret, sides', 'Destellos al azar': 'Random sparkles', 'Estrellas al azar': 'Random stars',
  'Órbita': 'Orbit', 'Lunas': 'Moons', 'Punteado': 'Dotted', 'Cenefa de volutas, arriba y abajo': 'Scroll border, top and bottom', 'Cenefa de volutas, lados': 'Scroll border, sides',
  'Perlas, arriba y abajo': 'Pearls, top and bottom', 'Perlas, lados': 'Pearls, sides', 'Florón': 'Fleuron', 'Medallón, perlas': 'Medallion, pearls', 'Medallón, festones': 'Medallion, festoons',
  'Medallón, rayos': 'Medallion, rays', 'Medallón, pétalos': 'Medallion, petals', 'Reverso de naipe': 'Card back',
  'Cenefa': 'Border', 'Cenefa, nervios': 'Border, veins', 'Roleos, hojas': 'Scrollwork, leaves', 'Roleos, tallos': 'Scrollwork, stems', 'Roleos, nervios': 'Scrollwork, veins',
  'Florones': 'Fleurons', 'Medallón, roseta': 'Medallion, rosette', 'Verde botella': 'Bottle green', 'Cenefa de glifos': 'Glyph border', 'Estrellas': 'Stars', 'Llaves': 'Keys',
  'Ojo en triángulo': 'Eye in triangle', 'Círculo, base': 'Circle, base', 'Círculo, glifos': 'Circle, glyphs', 'Círculo, separadores': 'Circle, dividers', 'Círculo, limbo': 'Circle, rim',
  'Círculo, puntas': 'Circle, points', 'Negro violeta': 'Violet black', 'Red de estrellas': 'Star net', 'Marco del panel': 'Panel frame', 'Trenza': 'Braid', 'Trenza, raíles': 'Braid, rails',
  'Trenza, perlas': 'Braid, pearls', 'Roseta': 'Rosette', 'Roseta, perlas': 'Rosette, pearls', 'Roseta, rombos': 'Rosette, diamonds', 'Almagre': 'Red ochre',
  /* app de escritorio */
  'Archivo': 'File', 'Abrir…': 'Open…', 'Guardar como…': 'Save As…', 'Exportar…': 'Export…', 'Ajustes…': 'Settings…', 'Ventana': 'Window', 'Salir': 'Quit',
  'Seleccionar todo': 'Select All', 'Acerca de Backcraft': 'About Backcraft', 'No se pudo abrir el archivo.': 'Could not open the file.',
  'No se pudo guardar la clave en el llavero del sistema.': 'Could not save the key in the system keychain.',
  'La clave se guarda en el llavero del sistema y se envía directamente al proveedor elegido.': 'The key is stored in the system keychain and sent directly to the chosen provider.'
};
export const PAT = [
  [/^(.*): (\d+) (copia|copias) por trazo$/, (n, k, w) => `${n}: ${k} ${w === 'copia' ? 'copy' : 'copies'} per stroke`],
  [/^Tirada n\.º (\d+)$/, k => `Shuffle no. ${k}`],
  [/^(.+) seleccionado$/, n => `${tr(n) || n} selected`],
  [/^Cada trazo de «(.*)» se repite (\d+) veces\.$/, (n, k) => `Each stroke on “${n}” is repeated ${k} times.`],
  [/^(\d+) copias del motivo\.?$/, k => `${k} copies of the motif.`],
  [/^Se ha llegado al máximo de (\d+): aumenta el paso para cubrir toda el área\.?$/, k => `The maximum of ${k} was reached: increase the step to cover the whole area.`],
  [/^La capa «(.*)» está (bloqueada|oculta)\.$/, (n, s) => `The layer “${n}” is ${s === 'oculta' ? 'hidden' : 'locked'}.`],
  [/^Plantilla «(.*)» cargada\.$/, n => `Template “${tr(n) || n}” loaded.`],
  [/^x ([-−\d,]+) · y ([-−\d,]+) mm$/, (a, b) => `x ${a.replace(',', '.')} · y ${b.replace(',', '.')} mm`],
  [/^Un trazado necesita al menos (\d) nodos\.$/, k => `A path needs at least ${k} nodes.`],
  [/^Motivos importados: (\d+)\.$/, k => `Motifs imported: ${k}.`], [/^Mi motivo (\d+)$/, k => `My motif ${k}`],
  [/^Grupo (\d+)$/, k => `Group ${k}`], [/^Añadir a «(.*)»$/, n => `Add to “${n}”`],
  [/^(\d+) operaciones aplicadas(?: · (\d+) con errores)?$/, (n, e) => `${n} operations applied${e ? ` · ${e} with errors` : ''}`], [/^Conexión correcta: (.*)$/, r => `Connection OK: ${r}`],
  [/^(\d+) formas seleccionadas$/, n => `${n} shapes selected`],
  [/^Giro (-?\d+)°$/, a => `Rotation ${a}°`],
  [/^Tamaño (\d+) % × (\d+) %$/, (a, b) => `Size ${a}% × ${b}%`],
  [/^Guardado: (.*)$/, n => `Saved: ${n}`],
  [/^Capa (\d+)$/, k => `Layer ${k}`], [/^Tinta (\d+)$/, k => `Ink ${k}`], [/^(.*) copia$/, n => `${n} copy`],
  [/^Carta de (.+) × (.+) mm\. Archivo de (.+) × (.+) mm(?:, con (.+) mm de sangrado por lado|, sin sangrado)\. (\d+) trazados\.$/,
    (w, h, aw, ah, b, c) => `Card of ${w} × ${h} mm. File of ${aw} × ${ah} mm${b ? `, with ${b} mm of bleed per side` : ', without bleed'}. ${c} paths.`],
  [/^La capa solo se ve (dentro|fuera) de la silueta punteada en magenta\.$/, s => `The layer is only visible ${s === 'fuera' ? 'outside' : 'inside'} the outline dotted in magenta.`]
];
export const sentences = s => s.split(/(?<=[.!?»])\s+(?=[A-ZÁÉÍÓÚ¿¡⌘0-9])/);
export const trMemo = new Map();
export function tr(src) { let v = trMemo.get(src); if (v === undefined) { v = tr0(src); if (trMemo.size > 4000) trMemo.clear(); trMemo.set(src, v); } return v; }
export function tr0(src) {
  const k = src.trim(); if (!k) return null;
  const one = x => { if (EN[x] !== undefined) return EN[x]; for (const [re, fn] of PAT) { const m = x.match(re); if (m) return fn(...m.slice(1)); } return null; };
  let r = one(k);
  if (r === null) { const parts = sentences(k); if (parts.length > 1) { const out = parts.map(one); if (out.every(x => x !== null)) r = out.join(' '); } }
  return r === null ? null : src.replace(k, () => r);
}

export const SETTINGS_KEY = 'backcraft.settings.v1', SETTINGS0 = { lang: 'auto', theme: 'system', step: 1, magnet: true, guides: true };
export let settings = { ...SETTINGS0 }, lang = 'es';
export const T = s => lang === 'en' ? (tr(s) || s) : s;
export const es = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('.', lang === 'en' ? '.' : ',').replace('-', '−');
export const localDoc = d => { if (lang === 'en') { d.layers.forEach(l => { l.name = EN[l.name] || l.name; }); d.swatches.forEach(w => { w.name = EN[w.name] || w.name; }); } return d; };   // plantillas y ejemplo con nombres en el idioma elegido   // nombres que la app da a capas y tintas nuevas
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) {}
export const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} };
export const autoLang = () => /^es\b/i.test(navigator.language || '') ? 'es' : 'en';
lang = settings.lang === 'auto' ? autoLang() : settings.lang;
export const darkMq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;

/* asignaciones desde otros módulos (un import no se puede reasignar) */
export function setSettings(v) { return settings = v; }
export function setLang(v) { return lang = v; }
