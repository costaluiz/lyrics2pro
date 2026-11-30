// ---------- interface language: PT (source) / EN / ES ----------
// The page is written in Portuguese. Text nodes, placeholders and titles are translated in place,
// and a MutationObserver translates anything the app writes later (toasts, previews, dialogs).
(function () {
  const D = {
    // header / tabs
    'Cole a letra e gere o .pro e outros arquivos': ['Paste the lyrics and create the .pro and other files', 'Pega la letra y genera el .pro y otros archivos'],
    '🎵 Letra': ['🎵 Lyrics', '🎵 Letra'],
    '🖼 Imagens': ['🖼 Images', '🖼 Imágenes'],
    'Título da música': ['Song title', 'Título de la canción'],
    'Título da apresentação': ['Presentation title', 'Título de la presentación'],
    'Autor / Artista (opcional)': ['Author / Artist (optional)', 'Autor / Artista (opcional)'],
    'Ex.: Nome da Música': ['E.g.: Song Name', 'Ej.: Nombre de la canción'],
    'Ex.: Ministério...': ['E.g.: Ministry...', 'Ej.: Ministerio...'],
    // images card
    'Imagens (cada uma vira um slide 16:9)': ['Images (each one becomes a 16:9 slide)', 'Imágenes (cada una es una diapositiva 16:9)'],
    '➕ Fotos/Imagens': ['➕ Photos/Images', '➕ Fotos/Imágenes'],
    'Ajuste para 16:9': ['Fit to 16:9', 'Ajuste a 16:9'],
    'Esticar (stretch)': ['Stretch to fill', 'Estirar (stretch)'],
    'Encaixar + desfocado': ['Fit + blurred', 'Encajar + desenfocado'],
    'Encaixar + preto': ['Fit + black', 'Encajar + negro'],
    'Cortar': ['Crop', 'Recortar'],
    'Ou escolha por aqui (pode repetir: cada escolha': ['Or pick here (you can repeat: each pick', 'O elige aquí (puedes repetir: cada elección'],
    'adiciona': ['adds', 'agrega'],
    'à lista):': ['to the list):', 'a la lista):'],
    'Arraste imagens ou PDFs aqui, ou toque em ➕ Adicionar.': ['Drag images or PDFs here, or tap ➕ Photos/Images.', 'Arrastra imágenes o PDFs aquí, o toca ➕ Fotos/Imágenes.'],
    'A 1ª imagem vira o Slide 1, a 2ª o Slide 2… Cada página de PDF e cada slide de PowerPoint vira um slide.': ['The 1st image becomes Slide 1, the 2nd Slide 2… Each PDF page and each PowerPoint slide becomes a slide.', 'La 1ª imagen es la diapositiva 1, la 2ª la 2… Cada página de PDF y cada diapositiva de PowerPoint se vuelve una diapositiva.'],
    'Use ▲ ▼ para mudar a ordem e ✕ para remover. O arquivo gerado é um pacote': ['Use ▲ ▼ to reorder and ✕ to remove. The output is a', 'Usa ▲ ▼ para cambiar el orden y ✕ para quitar. El archivo generado es un paquete'],
    '(o .pro junto com as imagens): no ProPresenter, use File → Import → File… ou dê dois cliques nele.': ['bundle (the .pro plus the images): in ProPresenter use File → Import → File… or double-click it.', '(el .pro junto con las imágenes): en ProPresenter usa File → Import → File… o haz doble clic.'],
    // lyrics card
    'Letra': ['Lyrics', 'Letra'],
    '🏷 Grupo': ['🏷 Group', '🏷 Grupo'],
    '📄 Importar PDF': ['📄 Import PDF', '📄 Importar PDF'],
    'Corretor': ['Spell check', 'Corrector'],
    'Remover cifras (acordes) automaticamente': ['Remove chords automatically', 'Quitar acordes automáticamente'],
    'PDF:': ['PDF:', 'PDF:'],
    'baixe o PDF "Lyrics" da música no Planning Center e toque em Importar PDF. Nos apps de Mac, Windows e Android, o botão 🗓 Planning Center busca direto do culto.': ['download the song\'s "Lyrics" PDF from Planning Center and tap Import PDF. In the Mac, Windows and Android apps, the 🗓 Planning Center button pulls it straight from the service plan.', 'descarga el PDF "Lyrics" de la canción en Planning Center y toca Importar PDF. En las apps de Mac, Windows y Android, el botón 🗓 Planning Center lo trae directo del servicio.'],
    'Automático:': ['Automatic:', 'Automático:'],
    'cole a letra inteira, com uma linha em branco entre as estrofes. O app acha o refrão (a parte que se repete), versos, pré-refrão, ponte e final. Corrija qualquer parte na pré-visualização.': ['paste the whole song with a blank line between stanzas. The app finds the chorus (the part that repeats), verses, pre-chorus, bridge and ending. Fix any part in the preview.', 'pega la canción completa con una línea en blanco entre estrofas. La app encuentra el coro (la parte que se repite), versos, pre-coro, puente y final. Corrige cualquier parte en la vista previa.'],
    'Grupos:': ['Groups:', 'Grupos:'],
    'clique com o botão direito numa estrofe (ou num slide) e escolha Verse 1, Chorus, Bridge… No celular, coloque o cursor na estrofe e toque em 🏷 Grupo.': ['right-click a stanza (or a slide) and pick Verse 1, Chorus, Bridge… On a phone, put the cursor in the stanza and tap 🏷 Group.', 'haz clic derecho en una estrofa (o una diapositiva) y elige Verse 1, Chorus, Bridge… En el celular, pon el cursor en la estrofa y toca 🏷 Grupo.'],
    'Quebra de slide:': ['Slide break:', 'Salto de diapositiva:'],
    'uma linha com': ['a line with', 'una línea con'],
    'força um slide novo sem criar outra parte.': ['forces a new slide without starting a new part.', 'fuerza una diapositiva nueva sin crear otra parte.'],
    'Manual (opcional):': ['Manual (optional):', 'Manual (opcional):'],
    'use': ['use', 'usa'],
    '[Verso 1]': ['[Verse 1]', '[Verso 1]'],
    '[Refrão]': ['[Chorus]', '[Coro]'],
    '… e a linha em branco vira novo slide.': ['… and a blank line becomes a new slide.', '… y la línea en blanco se vuelve nueva diapositiva.'],
    // options
    'Linhas por slide': ['Lines per slide', 'Líneas por diapositiva'],
    'Linha em branco': ['Blank line', 'Línea en blanco'],
    'Nova parte': ['New part', 'Nueva parte'],
    'Novo slide': ['New slide', 'Nueva diapositiva'],
    'Cada estrofe vira uma parte, cortada em slides conforme "Linhas por slide".': ['Each stanza becomes a part, split into slides by "Lines per slide".', 'Cada estrofa es una parte, dividida en diapositivas según "Líneas por diapositiva".'],
    'Cada bloco vira um slide, do tamanho que você deixar. Deixe 2 linhas em branco (ou um título como [Refrão]) para começar outra parte. "Linhas por slide" não é usado.': ['Each block becomes one slide, exactly as you typed it. Leave 2 blank lines (or a title like [Chorus]) to start another part. "Lines per slide" is not used.', 'Cada bloque es una diapositiva, tal como lo dejes. Deja 2 líneas en blanco (o un título como [Coro]) para empezar otra parte. "Líneas por diapositiva" no se usa.'],
    'Tamanho da fonte': ['Font size', 'Tamaño de letra'],
    'Cor do texto': ['Text color', 'Color del texto'],
    'Negrito': ['Bold', 'Negrita'],
    'MAIÚSCULAS': ['UPPERCASE', 'MAYÚSCULAS'],
    'Pasta para salvar': ['Save folder', 'Carpeta para guardar'],
    'Escolher…': ['Choose…', 'Elegir…'],
    'Os arquivos .pro são salvos aqui. O app lembra a pasta escolhida.': ['.pro files are saved here. The app remembers this folder.', 'Los archivos .pro se guardan aquí. La app recuerda la carpeta.'],
    // preview
    'Pré-visualização': ['Preview', 'Vista previa'],
    'Toque num slide para editar ou excluir.': ['Tap a slide to edit or delete it.', 'Toca una diapositiva para editarla o borrarla.'],
    'Cole uma letra para ver os slides': ['Paste lyrics to see the slides', 'Pega una letra para ver las diapositivas'],
    '✨ Divisão automática': ['✨ Automatic split', '✨ División automática'],
    'desfazer ajustes': ['undo changes', 'deshacer ajustes'],
    '✍️ Títulos manuais': ['✍️ Manual titles', '✍️ Títulos manuales'],
    'Verso': ['Verse', 'Verso'],
    'Pré-Refrão': ['Pre-Chorus', 'Pre-Coro'],
    'Refrão': ['Chorus', 'Coro'],
    'Ponte': ['Bridge', 'Puente'],
    'Final': ['Ending', 'Final'],
    '↑ Unir ao anterior': ['↑ Join previous', '↑ Unir al anterior'],
    // bottom bar / save
    'Limpar': ['Clear', 'Limpiar'],
    'Gerar arquivo .pro': ['Create .pro file', 'Generar archivo .pro'],
    'Salvar arquivo .pro': ['Save .pro file', 'Guardar archivo .pro'],
    'Gerar pacote .probundle': ['Create .probundle', 'Generar paquete .probundle'],
    'Preparando imagens…': ['Preparing images…', 'Preparando imágenes…'],
    'Toque aqui para baixar o .pro': ['Tap here to download the .pro', 'Toca aquí para descargar el .pro'],
    'Toque aqui para baixar o .probundle': ['Tap here to download the .probundle', 'Toca aquí para descargar el .probundle'],
    'Abrir pasta': ['Open folder', 'Abrir carpeta'],
    'Download cancelado': ['Download canceled', 'Descarga cancelada'],
    'Adicione pelo menos uma imagem': ['Add at least one image', 'Agrega al menos una imagen'],
    // dialogs
    'Fechar': ['Close', 'Cerrar'],
    'Editar slide': ['Edit slide', 'Editar diapositiva'],
    '✂️ Dividir aqui': ['✂️ Split here', '✂️ Dividir aquí'],
    'Coloque o cursor onde o novo slide deve começar e toque em Dividir aqui. Uma linha em branco também divide.': ['Put the cursor where the new slide should start and tap Split here. A blank line also splits.', 'Pon el cursor donde debe empezar la nueva diapositiva y toca Dividir aquí. Una línea en blanco también divide.'],
    'Excluir': ['Delete', 'Borrar'],
    'Cancelar': ['Cancel', 'Cancelar'],
    'Salvar': ['Save', 'Guardar'],
    'Apagar título e letra?': ['Clear title and lyrics?', '¿Borrar título y letra?'],
    'Apagar': ['Clear', 'Borrar'],
    'Slide atualizado': ['Slide updated', 'Diapositiva actualizada'],
    'Slide excluído': ['Slide deleted', 'Diapositiva borrada'],
    'Não achei esse trecho na letra — edite no campo de texto': ['Couldn\'t find that part in the lyrics — edit it in the text box', 'No encontré esa parte en la letra — edítala en el cuadro de texto'],
    'Coloque o cursor no meio do texto, onde quer dividir': ['Put the cursor inside the text, where you want to split', 'Pon el cursor dentro del texto, donde quieras dividir'],
    // group menu
    'Grupo desta parte': ['Group for this part', 'Grupo de esta parte'],
    'Outro nome… (Enter)': ['Other name… (Enter)', 'Otro nombre… (Enter)'],
    'Remover título': ['Remove title', 'Quitar título'],
    'Título removido': ['Title removed', 'Título quitado'],
    'Cole uma letra primeiro': ['Paste lyrics first', 'Pega una letra primero'],
    // chords / pdf
    'Nenhuma cifra encontrada': ['No chords found', 'No se encontraron acordes'],
    'Lendo…': ['Reading…', 'Leyendo…'],
    'PDF importado com os títulos das partes': ['PDF imported with the part titles', 'PDF importado con los títulos de las partes'],
    'PDF importado — divisão automática': ['PDF imported — automatic split', 'PDF importado — división automática'],
    // Planning Center window
    'Carregando…': ['Loading…', 'Cargando…'],
    'Buscando os cultos…': ['Loading services…', 'Buscando los servicios…'],
    'Buscando as músicas…': ['Loading songs…', 'Buscando las canciones…'],
    'Abrindo a música…': ['Opening the song…', 'Abriendo la canción…'],
    'Escolha o tipo de culto': ['Choose the service type', 'Elige el tipo de servicio'],
    '🔑 Trocar token': ['🔑 Change token', '🔑 Cambiar token'],
    '🔑 Trocar token do Planning Center': ['🔑 Change Planning Center token', '🔑 Cambiar token de Planning Center'],
    '← Voltar': ['← Back', '← Volver'],
    '← Cultos': ['← Services', '← Servicios'],
    '← Músicas': ['← Songs', '← Canciones'],
    'Próximos cultos': ['Upcoming services', 'Próximos servicios'],
    'Anteriores': ['Previous', 'Anteriores'],
    'Nenhum culto futuro': ['No upcoming services', 'No hay servicios próximos'],
    'Sem data': ['No date', 'Sin fecha'],
    'Nenhuma música neste culto': ['No songs in this service', 'No hay canciones en este servicio'],
    '📝 Usar a letra do Planning Center': ['📝 Use the lyrics from Planning Center', '📝 Usar la letra de Planning Center'],
    'PDF anexado': ['Attached PDF', 'PDF adjunto'],
    'Essa música não tem letra no editor nem PDF anexado no Planning Center.': ['This song has no lyrics in the editor and no attached PDF in Planning Center.', 'Esta canción no tiene letra en el editor ni PDF adjunto en Planning Center.'],
    'Este item não está ligado a uma música da biblioteca': ['This item is not linked to a library song', 'Este elemento no está vinculado a una canción de la biblioteca'],
    'Para o app ler os cultos, crie um': ['For the app to read your services, create a', 'Para que la app lea los servicios, crea un'],
    'no Planning Center (uma vez só):': ['in Planning Center (just once):', 'en Planning Center (una sola vez):'],
    'Entre em': ['Go to', 'Entra a'],
    'com sua conta.': ['and sign in.', 'con tu cuenta.'],
    'Clique em': ['Click', 'Haz clic en'],
    '(qualquer descrição, ex.: “lyrics2pro”).': ['(any description, e.g. “lyrics2pro”).', '(cualquier descripción, ej.: “lyrics2pro”).'],
    'Copie o': ['Copy the', 'Copia el'],
    'e o': ['and the', 'y el'],
    'e cole aqui.': ['and paste them here.', 'y pégalos aquí.'],
    'O token fica salvo só neste computador e dá ao app as mesmas permissões da sua conta.': ['The token is saved only on this computer and gives the app the same permissions as your account.', 'El token se guarda solo en esta computadora y le da a la app los mismos permisos que tu cuenta.'],
    'Salvar e conectar': ['Save and connect', 'Guardar y conectar'],
    'Conectando…': ['Connecting…', 'Conectando…'],
    'Cole o Application ID e o Secret': ['Paste the Application ID and the Secret', 'Pega el Application ID y el Secret'],
    'Planning Center conectado': ['Planning Center connected', 'Planning Center conectado'],
    '⬆ Enviar o .pro para o Planning Center': ['⬆ Send the .pro to Planning Center', '⬆ Enviar el .pro a Planning Center'],
    'Enviando…': ['Sending…', 'Enviando…'],
    '✓ Enviado ao Planning Center': ['✓ Sent to Planning Center', '✓ Enviado a Planning Center'],
    '⬆ Tentar enviar de novo': ['⬆ Try sending again', '⬆ Intentar enviar de nuevo'],
    'Programa de projeção': ['Presentation software', 'Programa de proyección'],
    '⬆ Enviar o arquivo para o Planning Center': ['⬆ Send the file to Planning Center', '⬆ Enviar el archivo a Planning Center'],
    'Arquivo .pro do ProPresenter 7. O FreeShow também abre este arquivo.': ['ProPresenter 7 .pro file. FreeShow opens this file too.', 'Archivo .pro de ProPresenter 7. FreeShow también abre este archivo.'],
    'Arquivo .txt com os títulos das partes (Verse 1, Chorus…). No EasyWorship: crie uma música nova e use Importar. Também serve para Proclaim e MediaShout.': ['.txt file with the part titles (Verse 1, Chorus…). In EasyWorship: create a new song and use Import. Also works with Proclaim and MediaShout.', 'Archivo .txt con los títulos de las partes (Verse 1, Chorus…). En EasyWorship: crea una canción nueva y usa Importar. También sirve para Proclaim y MediaShout.'],
    'Arquivo OpenLyrics (.xml). No OpenLP: Arquivo → Importar → Música → OpenLyrics. O FreeShow também importa este formato.': ['OpenLyrics file (.xml). In OpenLP: File → Import → Song → OpenLyrics. FreeShow imports this format too.', 'Archivo OpenLyrics (.xml). En OpenLP: Archivo → Importar → Canción → OpenLyrics. FreeShow también importa este formato.'],
    'Compartilhar': ['Share', 'Compartir'],
    'Toque em Instalar na janela do Android': ['Tap Install in the Android window', 'Toca Instalar en la ventana de Android'],
    'Os arquivos ficam na pasta Download/lyrics2pro do celular. Depois de salvar, toque em Compartilhar para mandar para o WhatsApp, Drive ou e-mail.': ['Files go to the phone\'s Download/lyrics2pro folder. After saving, tap Share to send them to WhatsApp, Drive or email.', 'Los archivos quedan en la carpeta Download/lyrics2pro del celular. Después de guardar, toca Compartir para enviarlos a WhatsApp, Drive o correo.'],
    'Atualizar agora': ['Update now', 'Actualizar ahora'],
    'Tentar de novo': ['Try again', 'Intentar de nuevo'],
    'Baixando e instalando a atualização…': ['Downloading and installing the update…', 'Descargando e instalando la actualización…'],
    'Atualizado! Reabrindo o app…': ['Updated! Reopening the app…', '¡Actualizado! Reabriendo la app…'],
    'Nenhum arquivo recebido': ['No file received', 'No se recibió ningún archivo'],
    'Nenhum arquivo recebido — tente escolher de novo': ['No file received — try picking again', 'No se recibió ningún archivo — intenta elegir de nuevo'],
  };
  // substring rules for messages built with numbers and names (applied in order)
  const P = [
    [/^Nova versão (\S+) disponível \(você tem (\S+)\)/, (m, a, b) => [`New version ${a} available (you have ${b})`, `Nueva versión ${a} disponible (tienes ${b})`]],
    [/^Erro na atualização: /, ['Update error: ', 'Error en la actualización: ']],
    [/nenhuma versão nova/, ['no new version', 'no hay versión nueva']],
    [/sem conexão com o GitHub/, ['no connection to GitHub', 'sin conexión con GitHub']],
    [/(\d+) grupos? · (\d+) slides?/g, (m, a, b) => [`${a} group${a > 1 ? 's' : ''} · ${b} slide${b > 1 ? 's' : ''}`, `${a} grupo${a > 1 ? 's' : ''} · ${b} diapositiva${b > 1 ? 's' : ''}`]],
    [/^Ordem: /, ['Order: ', 'Orden: ']],
    [/^Grupo: /, ['Group: ', 'Grupo: ']],
    [/^Salvo: /, ['Saved: ', 'Guardado: ']],
    [/^Pronto! /, ['Done! ', '¡Listo! ']],
    [/\. Abra o \.zip para tirar o \.(\w+)/, (m, e) => [`. Open the .zip to get the .${e}`, `. Abre el .zip para sacar el .${e}`]],
    [/^Pasta: /, ['Folder: ', 'Carpeta: ']],
    [/^Erro ao salvar: /, ['Error saving: ', 'Error al guardar: ']],
    [/^Erro: /, ['Error: ', 'Error: ']],
    [/^Não foi possível gerar: /, ['Could not create: ', 'No se pudo generar: ']],
    [/^Não consegui ler o PDF: /, ['Could not read the PDF: ', 'No pude leer el PDF: ']],
    [/^Não consegui enviar: /, ['Could not send: ', 'No pude enviar: ']],
    [/^Não consegui abrir: /, ['Could not open: ', 'No pude abrir: ']],
    [/(\d+) adicionada\(s\)\. Não consegui abrir: /, (m, a) => [`${a} added. Could not open: `, `${a} agregada(s). No pude abrir: `]],
    [/(\d+) slides? adicionados?/, (m, a) => [`${a} slide${a > 1 ? 's' : ''} added`, `${a} diapositiva${a > 1 ? 's' : ''} agregada${a > 1 ? 's' : ''}`]],
    [/(\d+) slide\(s\) adicionado\(s\)/, (m, a) => [`${a} slide(s) added`, `${a} diapositiva(s) agregada(s)`]],
    [/(\d+) linhas? de cifra removidas?/g, (m, a) => [`${a} chord line${a > 1 ? 's' : ''} removed`, `${a} línea${a > 1 ? 's' : ''} de acordes quitada${a > 1 ? 's' : ''}`]],
    [/(\d+) linha\(s\) de cifra removida\(s\)/g, (m, a) => [`${a} chord line(s) removed`, `${a} línea(s) de acordes quitada(s)`]],
    [/^Carregando (\d+) de (\d+)…/, (m, a, b) => [`Loading ${a} of ${b}…`, `Cargando ${a} de ${b}…`]],
    [/^Carregando (\d+) arquivos?…/, (m, a) => [`Loading ${a} file${a > 1 ? 's' : ''}…`, `Cargando ${a} archivo${a > 1 ? 's' : ''}…`]],
    [/^Recebi (\d+) arquivo\(s\)/, (m, a) => [`Received ${a} file(s)`, `Recibí ${a} archivo(s)`]],
    [/^Abrindo (\d+) de (\d+): /, (m, a, b) => [`Opening ${a} of ${b}: `, `Abriendo ${a} de ${b}: `]],
    [/^Convertendo (.*)… pode levar alguns segundos/, (m, a) => [`Converting ${a}… this may take a few seconds`, `Convirtiendo ${a}… puede tardar unos segundos`]],
    [/ — letra do Planning Center/, [' — lyrics from Planning Center', ' — letra de Planning Center']],
    [/^(.*) anexado em "(.*)" no Planning Center$/, (m, a, b) => [`${a} attached to "${b}" in Planning Center`, `${a} adjuntado en "${b}" en Planning Center`]],
    [/^Anexa "(.*)" aos arquivos de "(.*?)"/, (m, a, b) => [`Attaches "${a}" to the files of "${b}"`, `Adjunta "${a}" a los archivos de "${b}"`]],
    [/^\(aparece (\d+)× — muda em todas\)/, (m, a) => [`(appears ${a}× — changes all)`, `(aparece ${a}× — cambia todas)`]],
    [/^Texto do editor Lyrics & Chords \((\d+) linhas\)/, (m, a) => [`Text from the Lyrics & Chords editor (${a} lines)`, `Texto del editor Lyrics & Chords (${a} líneas)`]],
    [/ itens$/, [' items', ' elementos']],
    [/ \(trocar tipo de culto\)/, [' (change service type)', ' (cambiar tipo de servicio)']],
    [/^Músicas — /, ['Songs — ', 'Canciones — ']],
    [/^Baixando (.*)…/, (m, a) => [`Downloading ${a}…`, `Descargando ${a}…`]],
    [/^Salvar arquivo \.(\w+)$/, (m, e) => [`Save .${e} file`, `Guardar archivo .${e}`]],
    [/^Gerar arquivo \.(\w+)$/, (m, e) => [`Create .${e} file`, `Generar archivo .${e}`]],
    [/^Toque aqui para baixar o \.(\w+)/, (m, e) => [`Tap here to download the .${e}`, `Toca aquí para descargar el .${e}`]],
    [/ \(auto\)$/, [' (auto)', ' (auto)']],
    // messages from the desktop apps
    [/token do Planning Center não configurado/, ['Planning Center token not set', 'token de Planning Center no configurado']],
    [/token inválido \(401\) — confira o Application ID e o Secret/, ['invalid token (401) — check the Application ID and Secret', 'token inválido (401) — revisa el Application ID y el Secret']],
    [/sem permissão para isso no Planning Center \(403\)/, ['no permission for this in Planning Center (403)', 'sin permiso para esto en Planning Center (403)']],
    [/sem conexão com o Planning Center/, ['no connection to Planning Center', 'sin conexión con Planning Center']],
    [/Planning Center respondeu/, ['Planning Center replied', 'Planning Center respondió']],
    [/nenhum programa para abrir PowerPoint encontrado/, ['no program found to open PowerPoint', 'no se encontró un programa para abrir PowerPoint']],
    [/não achei texto nesse PDF \(pode ser uma imagem\)/, ['no text found in this PDF (it may be an image)', 'no encontré texto en este PDF (puede ser una imagen)']],
    [/nenhum texto encontrado \(PDF pode ser imagem\)/, ['no text found (the PDF may be an image)', 'no se encontró texto (el PDF puede ser una imagen)']],
    [/formato HEIC não suportado neste aparelho/, ['HEIC format not supported on this device', 'formato HEIC no compatible con este dispositivo']],
    [/formato de imagem não suportado/, ['image format not supported', 'formato de imagen no compatible']],
    [/o aparelho não conseguiu abrir esta imagem/, ['this device could not open the image', 'el dispositivo no pudo abrir esta imagen']],
    [/^Aqui no navegador não dá para converter PowerPoint\..*$/, ['PowerPoint can\'t be converted in the browser. Use the Mac or Windows app, or open the file in PowerPoint/Keynote/Google Slides, export it as PDF and add the PDF.', 'En el navegador no se puede convertir PowerPoint. Usa la app de Mac o Windows, o abre el archivo en PowerPoint/Keynote/Google Slides, expórtalo como PDF y agrega el PDF.']],
  ];
  const LANGS = { pt: -1, en: 0, es: 1 };
  let lang = 'pt';
  try { lang = localStorage.getItem('lp_lang') || ''; } catch (e) {}
  if (!LANGS.hasOwnProperty(lang)) {
    const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
    lang = nav === 'pt' ? 'pt' : nav === 'es' ? 'es' : 'en';
  }
  function tr(s) {
    if (lang === 'pt' || !s) return s;
    const i = LANGS[lang];
    const core = s.trim();
    if (!core) return s;
    const lead = s.slice(0, s.indexOf(core)), trail = s.slice(s.indexOf(core) + core.length);
    if (D[core]) return lead + D[core][i] + trail;
    let out = core;
    for (const [re, rep] of P) {
      if (!re.test(out)) { re.lastIndex = 0; continue; }
      re.lastIndex = 0;
      out = out.replace(re, (...m) => { const r = typeof rep === 'function' ? rep(...m) : rep; return r[i]; });
    }
    return lead + out + trail;
  }
  window.tr = tr;
  const ATTRS = ['placeholder', 'title'];
  let busy = false;
  function doText(n) {
    if (n.parentNode && n.parentNode.closest && n.parentNode.closest('script,style,textarea')) return;
    const v = n.nodeValue;
    if (n.__tr !== undefined && v === n.__tr) return;      // our own translation
    n.__pt = v;
    const t = tr(v);
    n.__tr = t;
    if (t !== v) n.nodeValue = t;
  }
  function doEl(el) {
    for (const a of ATTRS) {
      if (!el.hasAttribute || !el.hasAttribute(a)) continue;
      const v = el.getAttribute(a), k = '__' + a;
      if (el[k + 'tr'] !== undefined && v === el[k + 'tr']) continue;
      el[k + 'pt'] = v;
      let t = v;
      if (a === 'placeholder' && el.id === 'lyrics' && lang !== 'pt') {
        t = lang === 'en' ? '[Verse 1]\nFirst line of the verse\nSecond line of the verse\n\n[Chorus]\nChorus line\nAnother chorus line\n\n[Verse 2]\n...\n\n[Chorus]'
          : '[Verso 1]\nPrimera línea de la estrofa\nSegunda línea de la estrofa\n\n[Coro]\nLínea del coro\nOtra línea del coro\n\n[Verso 2]\n...\n\n[Coro]';
      } else t = tr(v);
      el[k + 'tr'] = t;
      if (t !== v) el.setAttribute(a, t);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doEl(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
  }
  function restore(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (n.__pt !== undefined && n.nodeValue === n.__tr) n.nodeValue = n.__pt; n.__tr = undefined; }
      else for (const a of ATTRS) { const k = '__' + a; if (n[k + 'pt'] !== undefined && n.getAttribute(a) === n[k + 'tr']) n.setAttribute(a, n[k + 'pt']); n[k + 'tr'] = undefined; }
    }
  }
  const mo = new MutationObserver(list => {
    if (busy) return;
    busy = true;
    try {
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doEl(m.target);
        else m.addedNodes.forEach(walk);
      }
    } finally { busy = false; }
  });
  function setLang(l) {
    busy = true;
    restore(document.body);
    lang = l;
    try { localStorage.setItem('lp_lang', l); } catch (e) {}
    document.documentElement.lang = l === 'pt' ? 'pt-BR' : l;
    walk(document.body);
    busy = false;
    document.querySelectorAll('#langSw button').forEach(b => b.classList.toggle('on', b.dataset.v === l));
  }
  window.setLang = setLang;
  window.addEventListener('DOMContentLoaded', () => {
    const sw = document.getElementById('langSw');
    if (sw) sw.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLang(b.dataset.v); });
    setLang(lang);
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  });
})();
