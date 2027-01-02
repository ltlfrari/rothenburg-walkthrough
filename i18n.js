// English / German (David, 31 December 2026: everything written should be readable in both).
// The pages are written in English. This file watches the page and swaps each piece of text for its German form,
// remembering the English so the flags can switch back and forth. Text drawn inside the 3D view (door and stall
// signs) asks tr() itself and redraws on the 'langchange' event.

export let lang = 'en';
try { lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('lang') || 'en'; } catch {}

const DE = {
  // page frame
  'Rothenburg • A medieval town in 3D': 'Rothenburg • Eine mittelalterliche Stadt in 3D',
  'Loading official terrain and building geometry…': 'Amtliche Gelände- und Gebäudedaten werden geladen…',
  'Fly': 'Fliegen', 'Walk': 'Gehen', 'Show street names': 'Straßennamen anzeigen',
  'Street names: off': 'Straßennamen: aus', 'Street names: facing you': 'Straßennamen: zu Ihnen gedreht',
  'Street names: along street': 'Straßennamen: längs der Straße', 'Street names: on ground': 'Straßennamen: am Boden',
  'Photo info': 'Fotoinfo', 'The photograph behind what you are looking at': 'Das Foto hinter dem, was Sie gerade sehen',
  'Contact us': 'Kontakt', 'About map data': 'Über die Kartendaten',
  'Mapped town': 'Kartierte Stadt', 'Surveyed terrain and photo surfaces': 'Vermessenes Gelände und Fotoflächen',
  'Hide places': 'Orte ausblenden', 'Hide map': 'Karte ausblenden', 'Map': 'Karte', 'Surface detail': 'Oberflächendetails', 'Places': 'Orte',
  'Photo-guided close-ups': 'Fotogeführte Nahansichten', 'Survey model (previous)': 'Vermessungsmodell (früher)',
  'Plönlein V18 multi-view scan (experimental)': 'Plönlein V18 Mehrbild-Scan (experimentell)',
  'Plönlein V15 measured scan (experimental)': 'Plönlein V15 Messscan (experimentell)',
  'Earlier registered scans (experimental)': 'Frühere registrierte Scans (experimentell)',
  'Loading photo-mapped surfaces…': 'Fotoflächen werden geladen…', 'Loading map data…': 'Kartendaten werden geladen…',
  'Official Bavarian survey data': 'Amtliche bayerische Vermessungsdaten',
  'AERIAL VIEW': 'LUFTANSICHT', 'STREET LEVEL': 'STRASSENANSICHT', 'Old town': 'Altstadt',
  'Explore the streets and roofs at their actual mapped positions.': 'Erkunden Sie Straßen und Dächer an ihren vermessenen Positionen.',
  'Explore the streets and roofs at their mapped positions.': 'Erkunden Sie Straßen und Dächer an ihren vermessenen Positionen.',
  'Ground elevation': 'Geländehöhe', 'Town map': 'Stadtplan', 'Interactive aerial town map': 'Interaktiver Stadtplan (Luftbild)',
  '● Landmarks': '● Sehenswürdigkeiten', '◆ Photo stations': '◆ Fotostandorte', 'Zoom in': 'Vergrößern', 'Zoom out': 'Verkleinern',
  'move': 'bewegen', 'Drag to turn': 'Ziehen zum Drehen', 'height': 'Höhe', 'Speed': 'Tempo', 'Overview': 'Übersicht', 'Full screen': 'Vollbild',
  'Street-level walk': 'Spaziergang', 'Actual terrain': 'Echtes Gelände', 'Close route': 'Route schließen', 'Route': 'Route',
  'Reverse': 'Umkehren', 'Elevation profile': 'Höhenprofil', 'Start walk': 'Los gehen', 'Reset': 'Zurücksetzen', 'Resume': 'Weiter',
  'Walk again': 'Noch einmal', 'Route progress': 'Fortschritt', 'Mapped street route · DGM1 elevation profile': 'Straßenroute · Höhenprofil aus DGM1',
  'Map data and accuracy': 'Kartendaten und Genauigkeit', 'Photo credits': 'Bildnachweise', 'Published model revision': 'Veröffentlichte Modellversion',
  'Real-coordinate 3D town model': '3D-Stadtmodell in echten Koordinaten', 'Close': 'Schließen',
  // contact form
  'Your name': 'Ihr Name', 'Your email, so we can reply': 'Ihre E-Mail-Adresse für die Antwort', 'Message': 'Nachricht', 'Send': 'Senden',
  'Your message is delivered by the Web3Forms service.': 'Ihre Nachricht wird über den Dienst Web3Forms zugestellt.',
  'Sending…': 'Wird gesendet…', 'Thank you, your message has been sent.': 'Vielen Dank, Ihre Nachricht wurde gesendet.',
  'Sorry, the message could not be sent. Please try again later.': 'Leider konnte die Nachricht nicht gesendet werden. Bitte versuchen Sie es später erneut.',
  // places
  'Market square': 'Der Marktplatz', 'The iconic fork': 'Die berühmte Gabelung', 'Lower medieval gate': 'Unteres mittelalterliches Tor',
  'Gate to Spital quarter': 'Tor zum Spitalviertel', 'Eastern city gate': 'Östliches Stadttor', 'Northern gate': 'Nördliches Tor',
  'Northern wall': 'Nördliche Stadtmauer', 'Castle gate': 'Tor zur Burg', 'Southern gate': 'Südliches Tor',
  'Church & nearby streets': 'Kirche und umliegende Gassen', 'Church entrance · walk in at the door': 'Kircheneingang · durch die Tür hineingehen',
  'Rödergasse 30 · original photographed façade': 'Rödergasse 30 · Originalfassade vom Foto',
  'Medieval inner-town gateway': 'Mittelalterliches Tor der Innenstadt', 'Historic shopfronts towards Marktplatz': 'Historische Ladenfronten Richtung Marktplatz',
  'Explore photographic reconstruction': 'Fotorekonstruktion ansehen', 'Jump to registered photo viewpoint': 'Zu einem Fotostandpunkt springen',
  'Jump to photo viewpoint…': 'Zum Fotostandpunkt springen…',
  // photo viewpoints
  'Plönlein from the north': 'Plönlein von Norden', 'Upper approach': 'Oberer Zugang', 'At the fork': 'An der Gabelung',
  'Lower lane entrance': 'Beginn der unteren Gasse', 'Downhill to Kobolzeller Tor': 'Bergab zum Kobolzeller Tor',
  'Cobblestones and retaining wall': 'Kopfsteinpflaster und Stützmauer', 'Upper Schmiedgasse approach': 'Zugang von der Oberen Schmiedgasse',
  'Plönlein in afternoon light': 'Plönlein im Nachmittagslicht', 'Sloping lane below Plönlein': 'Abschüssige Gasse unter dem Plönlein',
  'Towards Kobolzeller gate': 'Richtung Kobolzeller Tor', 'Upper street, closer view': 'Obere Straße, näher', 'Fleischhaus and fountain': 'Fleischhaus und Brunnen',
  'At the fountain': 'Am Brunnen', 'Market square, south side': 'Marktplatz, Südseite', 'Market facade from the square': 'Marktfassade vom Platz aus',
  'Across Marktplatz': 'Über den Marktplatz', 'Fleischhaus close-up': 'Fleischhaus aus der Nähe', 'South market frontage': 'Südfront am Markt',
  'Rathaus and market square': 'Rathaus und Marktplatz', 'Rathaus from the east': 'Rathaus von Osten', 'Rathaus, arcade and clock tower': 'Rathaus, Arkaden und Uhrturm',
  'Rödergasse — west towards Markusturm': 'Rödergasse — westwärts zum Markusturm', 'Rödergasse — evening shopfronts': 'Rödergasse — Läden am Abend',
  'Rödergasse — closer to Markusturm': 'Rödergasse — näher am Markusturm', 'Gasthof zum Breiterle — original frontage': 'Gasthof zum Breiterle — Originalfront',
  'Rödertor — inside the old town': 'Rödertor — von der Altstadtseite', 'Röderbogen — through the arch': 'Röderbogen — durch den Bogen',
  'Plönlein fork — Commons photograph': 'Plönlein-Gabelung — Commons-Foto', 'Fountain and lower lane — Commons photograph': 'Brunnen und untere Gasse — Commons-Foto',
  'Fork and bookshops — Commons photograph': 'Gabelung und Buchläden — Commons-Foto', 'Upper branch and tower — Commons photograph': 'Oberer Zweig und Turm — Commons-Foto',
  'Upper branch — street-level Commons photograph': 'Oberer Zweig — Commons-Foto von der Straße', 'Lower branch — bookshops and adjoining façades': 'Unterer Zweig — Buchläden und Nachbarfassaden',
  'Kobolzeller Steige 14 — approximate façade view': 'Kobolzeller Steige 14 — ungefähre Fassadenansicht',
  // status lines
  'Original surveyed buildings and materials': 'Ursprüngliche Vermessungsgebäude und Materialien',
  'Loading registered measurements…': 'Registrierte Messdaten werden geladen…', 'Loading photo-guided viewpoints…': 'Fotostandpunkte werden geladen…',
  'Loading photo textures…': 'Fototexturen werden geladen…', 'Photo layer unavailable; survey model retained': 'Fotoebene nicht verfügbar; Vermessungsmodell bleibt',
  'Photo viewpoint unavailable; mapped surfaces retained': 'Fotostandpunkt nicht verfügbar; kartierte Flächen bleiben',
  'Select a place for photo-guided close-ups': 'Wählen Sie einen Ort für fotogeführte Nahansichten',
  'Outside photo viewpoints · mapped surfaces retained': 'Außerhalb der Fotostandpunkte · kartierte Flächen bleiben',
  'Approximate registered position of the original photograph. Walk freely from here.': 'Ungefährer Standort der Originalaufnahme. Von hier aus frei weitergehen.',
  'Original photo aligned using surveyed building corners. Walk freely from here.': 'Originalfoto an vermessenen Gebäudeecken ausgerichtet. Von hier aus frei weitergehen.',
  'Could not open the mapped town. The original model and Photo scans are still available.': 'Die Stadt konnte nicht geladen werden. Das ursprüngliche Modell und die Fotoscans sind weiterhin verfügbar.',
  'Return to the original model': 'Zurück zum ursprünglichen Modell',
  // photo info panel
  'Loading photograph list…': 'Fotoliste wird geladen…', 'The photograph list could not be loaded.': 'Die Fotoliste konnte nicht geladen werden.',
  'LOOKING OVER': 'BLICK ÜBER', 'WHERE YOU ARE': 'IHR STANDORT', 'IN THE CENTRE OF YOUR VIEW': 'IN DER BILDMITTE', 'PLAN': 'PLAN',
  'The picture on this wall:': 'Das Bild auf dieser Wand:', 'Original photograph ↗': 'Originalfoto ↗', 'Open sky.': 'Freier Himmel.',
  'Stone or plaster sampled from a photograph; see the photo credits.': 'Stein oder Putz als Muster aus einem Foto; siehe Bildnachweise.',
  'Roof or ground: from the Bavarian survey aerial picture or a sampled material.': 'Dach oder Boden: aus dem Luftbild der bayerischen Vermessung oder einem Materialmuster.',
  'No photograph of this surface: shared house pieces, sampled stone or an estimated shape.': 'Von dieser Fläche gibt es kein Foto: allgemeine Hausbauteile, Steinmuster oder eine geschätzte Form.',
  'White: you and your view. Gold: walls with a photograph. Red: the one in view. Blue: where a photograph was taken.': 'Weiß: Sie und Ihr Blick. Gold: Wände mit Foto. Rot: die gerade betrachtete. Blau: wo ein Foto entstand.',
  'PHOTOGRAPHS AROUND THERE – CLICK TO FACE ONE': 'FOTOS IN DIESER GEGEND – ZUM ANSEHEN ANKLICKEN',
  'PHOTOGRAPHS AROUND YOU – CLICK TO FACE ONE': 'FOTOS IN IHRER NÄHE – ZUM ANSEHEN ANKLICKEN',
  'STAND WHERE A PHOTOGRAPH WAS TAKEN': 'AM STANDORT EINER AUFNAHME STEHEN', 'THE SURVEY BEHIND THE TOWN': 'DIE VERMESSUNG HINTER DER STADT',
  'Ground heights, building shapes and the aerial picture are open data of the Bavarian survey office (CC BY 4.0); streets and walls are from OpenStreetMap.': 'Geländehöhen, Gebäudeformen und Luftbild sind offene Daten der Bayerischen Vermessungsverwaltung (CC BY 4.0); Straßen und Mauern stammen von OpenStreetMap.',
  'Terrain model, 1 m (DGM1) ↗': 'Geländemodell, 1 m (DGM1) ↗', 'Building models (LoD2) ↗': 'Gebäudemodelle (LoD2) ↗', 'Aerial pictures (DOP20) ↗': 'Luftbilder (DOP20) ↗',
  'All photo credits': 'Alle Bildnachweise',
  // scenes and sound
  'Scene': 'Szene', 'Day': 'Tag', 'Summer dusk': 'Sommerabend', 'Christmas · snow': 'Weihnachten · Schnee', 'Christmas · no snow': 'Weihnachten · ohne Schnee',
  '♪ Sound on': '♪ Ton an', '♪ Sound off': '♪ Ton aus', 'Sounds of the town': 'Geräusche der Stadt',
  'Band, church organ, voices and footsteps in the snow': 'Kapelle, Kirchenorgel, Stimmen und Schritte im Schnee',
  'Shoppers, children, birds and pigeons; a murmur inside St. Jakob': 'Passanten, Kinder, Vögel und Tauben; Gemurmel in St. Jakob',
  'Diners around the Marktplatz, pigeons and wings': 'Gäste rund um den Marktplatz, Tauben und Flügelschlag',
  'No flying inside the church': 'In der Kirche kann man nicht fliegen',
  'Entrance': 'Eingang', 'Exit': 'Ausgang',
  // street finder
  'Find a street or place…': 'Straße oder Ort suchen…', 'Find a street or place': 'Straße oder Ort suchen',
  'Nothing like that found': 'Nichts Ähnliches gefunden', 'street': 'Straße', 'place': 'Ort', 'fountain': 'Brunnen', 'well': 'Ziehbrunnen',
  // history markers
  'History: on': 'Geschichte: an', 'Preparing the scene…': 'Szene wird vorbereitet…', 'History: off': 'Geschichte: aus', 'Show the history markers': 'Geschichtsmarken einblenden', 'Turn history off': 'Geschichte ausschalten', 'Go to a place of historical interest': 'Zu einem historischen Ort gehen',
  'History': 'Geschichte',
  // market stalls
  'Mulled wine · Punch': 'Glühwein · Punsch', 'Gingerbread': 'Lebkuchen', 'Tree decorations': 'Christbaumschmuck', 'Candles & wooden toys': 'Kerzen & Holzspielzeug',
  // credits pages
  'Photo credits · Rothenburg': 'Bildnachweise · Rothenburg', 'Rothenburg · Photo credits': 'Rothenburg · Bildnachweise',
  'Back to walkthrough': 'Zurück zum Rundgang', '← Return to the walkthrough': '← Zurück zum Rundgang',
  'Street fronts added in V23.4 and later': 'Straßenfronten seit V23.4', 'Photographs and source credits': 'Fotos und Quellenangaben',
  'Hotel to Marktplatz · Photograph credits': 'Hotel bis Marktplatz · Bildnachweise',
  'Rothenburg — Corridor photograph credits': 'Rothenburg — Bildnachweise zum Korridor',
  // credits page headings and lines
  'Town Hall arcade, upper floors and towers:': 'Rathaus: Arkaden, Obergeschosse und Türme:', 'Ratstrinkstube front and bell turret:': 'Ratstrinkstube: Front und Glockentürmchen:',
  'Town Hall side walls and south gable:': 'Rathaus: Seitenwände und Südgiebel:', 'Town Hall north gable on Grüner Markt (ground floor redrawn, estimated):': 'Rathaus: Nordgiebel am Grünen Markt (Erdgeschoss neu gezeichnet, geschätzt):',
  'Siebersturm north face and vault:': 'Siebersturm: Nordseite und Gewölbe:', 'Town wall arcade under the walk:': 'Stadtmauer: Arkaden unter dem Wehrgang:', 'Town wall stonework:': 'Mauerwerk der Stadtmauer:',
  'Rödertor outer arch and guard houses:': 'Rödertor: Außenbogen und Wachhäuschen:', 'Franciscan church stonework, windows and door:': 'Franziskanerkirche: Mauerwerk, Fenster und Tür:',
  'St Jakob stonework and windows:': 'St. Jakob: Mauerwerk und Fenster:', 'St Jakob spires and gallery:': 'St. Jakob: Turmhelme und Galerie:', 'Windows and doors on estimated walls:': 'Fenster und Türen an geschätzten Wänden:',
  'the red half-timbered gable on Marktplatz is taken from': 'der rote Fachwerkgiebel am Marktplatz stammt aus',
  '. It was cropped, perspective-corrected, colour-adjusted and combined with a V23 photograph; the combined texture is shared under the same licence.': '. Zugeschnitten, entzerrt, farblich angepasst und mit einem Foto aus V23 kombiniert; die Textur steht unter derselben Lizenz.',
  'Previous address-matched façades, street materials and paving': 'Frühere adressgenaue Fassaden, Straßenmaterialien und Pflaster',
  'Earlier Plönlein and Marktplatz reconstruction inputs': 'Frühere Vorlagen der Rekonstruktion von Plönlein und Marktplatz',
  'Rothenburg town hall and market square': 'Rathaus und Marktplatz in Rothenburg', 'Survey and mapping': 'Vermessung und Karten', 'and': 'und',
  '; processed, cropped and adapted. Street/wall mapping ©': '; verarbeitet, zugeschnitten und angepasst. Straßen- und Mauerdaten ©',
  'Original source links and authors are listed below. Photos are resized, projected or rectified for the model; the corresponding Creative Commons attribution and share-alike terms on the original file pages remain applicable. Some images were evaluated for registration but are not displayed as final texture patches.': 'Unten stehen die Originalquellen und Urheber. Die Fotos wurden für das Modell verkleinert, projiziert oder entzerrt; die Bedingungen der Creative-Commons-Lizenzen auf den Originalseiten gelten weiter. Einige Bilder wurden nur zur Ausrichtung geprüft und sind nicht als Textur zu sehen.',
  'Used for V17 street façade projection': 'Für die Straßenfassaden in V17 verwendet',
  'Wikimedia Commons source 109795484 is reused for the photo-mapped Gästehaus am Plönlein façade; David’s IMG_1847 supplies the yellow house across the lane. The new CPU splat reuses the credited V21 training photographs.': 'Die Commons-Quelle 109795484 dient erneut für die Fassade des Gästehauses am Plönlein; Davids IMG_1847 liefert das gelbe Haus gegenüber. Der neue CPU-Splat nutzt die genannten Trainingsfotos aus V21.',
  'Commons 109795506 supplies the repeated local masonry sample; 62390604 is the photographic reference for the approximate outer pointed arch. Both are included in the original image-source list.': 'Commons 109795506 liefert das wiederholte Mauerwerksmuster; 62390604 ist die Fotovorlage für den angenäherten äußeren Spitzbogen. Beide stehen in der Quellenliste.',
  'Earlier photogrammetry input; resized and used for camera/geometry estimation and/or textures.': 'Frühere Photogrammetrie-Vorlage; verkleinert und für Kamera-/Geometrieschätzung und/oder Texturen verwendet.',
  'David (site contributor)': 'David (Mitwirkender)', 'Contributor-supplied photo': 'Vom Mitwirkenden bereitgestelltes Foto',
  'Paving-only crop, perspective rectified, broad brightness correction, edge-blended, repeated at estimated stone scale. No full source image or people included.': 'Nur Pflasterausschnitt, entzerrt, Helligkeit angeglichen, Ränder überblendet, in geschätzter Steingröße wiederholt. Kein vollständiges Bild und keine Personen.',
  'Perspective-rectified upper-story window/plaster module, feathered edges, repeated on unidentified walls as an explicitly approximate material.': 'Entzerrter Fenster-/Putzausschnitt eines Obergeschosses, weiche Ränder, auf nicht zugeordneten Wänden als ausdrücklich angenähertes Material wiederholt.',
  'Wall-specific masonry sample cropped from the actual Markusturm; mirrored/repeated as an approximate material for obscured tower walls.': 'Mauerwerksmuster vom echten Markusturm; gespiegelt und wiederholt als Näherung für verdeckte Turmwände.',
  'Alter Keller 6 and 8, September 2026': 'Alter Keller 6 und 8, September 2026', 'by A Ellis, used with permission': 'von A Ellis, mit Genehmigung verwendet',
  'IMG_1973 — David’s evening photograph of Rödergasse': 'IMG_1973 — Davids Abendfoto der Rödergasse', 'IMG_1972 — David’s evening photograph of Rödergasse': 'IMG_1972 — Davids Abendfoto der Rödergasse',
  'Marktplatz paving crop from IMG_1929': 'Pflasterausschnitt vom Marktplatz aus IMG_1929',
  // photo-scan page
  'Explore surfaces reconstructed from overlapping photographs.': 'Aus überlappenden Fotos rekonstruierte Flächen erkunden.', 'Walk the scan': 'Den Scan begehen',
  'Explore the multi-view 3D reconstruction': 'Die 3D-Rekonstruktion aus mehreren Ansichten erkunden',
  'Fused depth from multiple photographs, with textures projected onto a shared surface.': 'Zusammengeführte Tiefen aus mehreren Fotos, mit Texturen auf einer gemeinsamen Fläche.',
  'How the photographs became 3D': 'Wie aus den Fotos 3D wurde',
};


const WINDS = {north: 'Norden', 'north-east': 'Nordosten', east: 'Osten', 'south-east': 'Südosten', south: 'Süden', 'south-west': 'Südwesten', west: 'Westen', 'north-west': 'Nordwesten'};
const PHASE = {'Full moon': 'Vollmond', 'New moon': 'Neumond', 'First quarter': 'Erstes Viertel', 'Last quarter': 'Letztes Viertel', 'Waxing gibbous': 'Zunehmender Dreiviertelmond',
  'Waxing crescent': 'Zunehmende Sichel', 'Waning gibbous': 'Abnehmender Dreiviertelmond', 'Waning crescent': 'Abnehmende Sichel'};
const num = s => s.replace(/(\d),(\d{3})/g, '$1.$2');
const RULES = [
  [/^Photo-mapped streets · (.*)$/, m => `Fotostraßen · ${m[1]}`],
  [/^([\d,]+) m² mapped photos · (\d+) corridor façades · (\d+) modeled openings$/, m => `${num(m[1])} m² Fotoflächen · ${m[2]} Fassaden · ${m[3]} modellierte Öffnungen`],
  [/^([\d,]+) mapped buildings · 1 m terrain$/, m => `${num(m[1])} kartierte Gebäude · Gelände in 1 m`],
  [/^Building ([\d,]+) surveyed roof and wall models…$/, m => `${num(m[1])} vermessene Dach- und Wandmodelle werden aufgebaut…`],
  [/^([\d,]+) cross-view-consistent triangles · experimental, not a survey$/, m => `${num(m[1])} mehrfach bestätigte Dreiecke · experimentell, keine Vermessung`],
  [/^([\d,]+) filtered measured triangles · approximate alignment$/, m => `${num(m[1])} gefilterte Messdreiecke · ungefähre Ausrichtung`],
  [/^Near (.*)$/, m => `Nahe ${tr(m[1])}`],
  [/^(\d+) m above the ground, facing (.*)$/, m => `${m[1]} m über dem Boden, Blick nach ${WINDS[m[2]] || m[2]}`],
  [/^Ground ([\d.]+) m above sea level, facing (.*)$/, m => `Boden ${m[1]} m über dem Meer, Blick nach ${WINDS[m[2]] || m[2]}`],
  [/^Moon now: (.*?), (\d+)% lit, (?:(\d+)° up in the (.*)|below the horizon just now)$/, m => `Mond jetzt: ${PHASE[m[1]] || m[1]}, ${m[2]} % beleuchtet, ` + (m[3] ? `${m[3]}° hoch im ${WINDS[m[4]] || m[4]}` : 'derzeit unter dem Horizont')],
  [/^(\d+) m away(?:, wall about (.*) m high)?$/, m => `${m[1]} m entfernt` + (m[2] ? `, Wand etwa ${m[2]} m hoch` : '')],
  [/^Picture used on (.*)$/, m => `Bild an ${m[1]}`],
  [/^Photograph by (.*) \(original not published\)$/, m => `Foto von ${m[1]} (Original nicht veröffentlicht)`],
  [/^([\d.]+) m start$/, m => `${m[1]} m Start`], [/^([\d.]+) m end$/, m => `${m[1]} m Ende`], [/^([+-]?[\d.]+) m net elevation$/, m => `${m[1]} m Höhenunterschied`],
  [/^(N|NE|E|SE|S|SW|W|NW) · (\d+)°$/, m => `${({NE: 'NO', E: 'O', SE: 'SO'})[m[1]] || m[1]} · ${m[2]}°`],
  [/^(.*) to (.*)$/, m => DE[m[1]] || /tor|turm|platz|Jakob|lein|Breiterle|gasse/i.test(m[1]) ? `${m[1]} nach ${m[2]}` : null],
  [/^Plönlein V15–V16 — Wikimedia Commons photographs (\d+)$/, m => `Plönlein V15–V16 — Fotos von Wikimedia Commons ${m[1]}`],
  [/^(.*?) · (CC [^·]*|Public domain[^·]*) · (.*)$/, m => `${m[1]} · ${m[2]} · ${m[3].split(/(?<=\.) /).map(x => tr(x)).join(' ')}`],
  [/^Resized (?:for SfM \/ alignment|JPEG); (.*)\.$/, m => `Verkleinert; ${m[1].replace('perspective projected, cropped and compressed as façade texture', 'perspektivisch projiziert, zugeschnitten und als Fassadentextur komprimiert')
    .replace('used for matching overlapping photographs and stereo-depth estimation', 'zum Abgleich überlappender Fotos und zur Tiefenschätzung verwendet')
    .replace('mapped by hand to surveyed wall planes; perspective projection and cropping by UV', 'von Hand auf vermessene Wandflächen gelegt; perspektivisch projiziert und zugeschnitten')
    .replace('projected onto the surveyed gateway geometry with aperture alignment; UV cropping', 'auf die vermessene Torgeometrie projiziert und an den Öffnungen ausgerichtet; zugeschnitten')}.`],
  [/^Some historical façade imagery retains pedestrians or period colours\.$/, () => 'Einige ältere Fassadenbilder zeigen noch Passanten oder damalige Farben.'],
  [/^Cropped and projectively rectified paving sample;.*$/, () => 'Zugeschnittenes, entzerrtes Pflastermuster; Helligkeit angeglichen, Ränder überblendet und zu einem durchgehenden Näherungsmaterial wiederholt.'],
  [/^User-supplied photograph; not independently licensed$/, () => 'Vom Nutzer bereitgestelltes Foto; nicht gesondert lizenziert'],
  [/^by (.*)$/, m => `von ${m[1]}`],
];
// pieces of running lines, mostly on the credits pages
const PIECES = [[/(^|[\s:])by (?=\S)/g, '$1von '], [/, used with permission/g, ', mit Genehmigung verwendet'], [/September 2026/g, 'September 2026']];

export function tr(s) {
  if (lang !== 'de' || !s) return s;
  const key = s.replace(/\s+/g, ' ').trim();
  if (!key) return s;
  const [a, b] = [s.match(/^\s*/)[0], s.match(/\s*$/)[0]];
  if (Object.hasOwn(DE, key)) return a + DE[key] + b;
  if (key.startsWith('· ')) return a + '· ' + tr(key.slice(2)) + b;
  for (const [re, f] of RULES) { const m = key.match(re); if (m) { const out = f(m); if (out != null) return a + out + b; } }
  if (key.includes(' · ')) { const parts = key.split(' · '), out = parts.map(p => tr(p)); if (out.some((p, i) => p !== parts[i])) return a + out.join(' · ') + b; }
  let out = s; for (const [re, to] of PIECES) out = out.replace(re, to);
  return out;
}

// Long paragraphs with links inside are swapped whole: [how the English begins, the German]
const BLOCKS = [];
export const addBlocks = list => BLOCKS.push(...list);

const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
const texts = new WeakMap(), attrs = new WeakMap(), blocks = new WeakMap();
const skip = el => !el || el.closest('script,style,[data-noi18n]');

function block(el) {                                              // true when the element is handled as a whole
  let k = blocks.get(el);
  if (!k) {
    const start = el.textContent.replace(/\s+/g, ' ').trim();
    const hit = BLOCKS.find(b => start.startsWith(b[0]));
    if (!hit) return false;
    blocks.set(el, k = {en: el.innerHTML, de: hit[1], now: 'en'});
  }
  if (k.now !== lang) { k.now = lang; el.innerHTML = k[lang]; }
  return true;
}
function oneText(n) {
  if (skip(n.parentElement)) return;
  let k = texts.get(n);
  if (!k || n.data !== k.out) k = {src: n.data};
  k.out = lang === 'de' ? tr(k.src) : k.src;
  texts.set(n, k);
  if (n.data !== k.out) n.data = k.out;
}
function oneAttrs(el) {
  if (skip(el)) return;
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const v = el.getAttribute(a), all = attrs.get(el) || {};
    let k = all[a];
    if (!k || v !== k.out) k = {src: v};
    k.out = lang === 'de' ? tr(k.src) : k.src;
    all[a] = k; attrs.set(el, all);
    if (v !== k.out) el.setAttribute(a, k.out);
  }
}
function walk(root) {
  if (root.nodeType === 3) { if (!root.parentElement?.closest('p,li') || !blocks.has(root.parentElement.closest('p,li'))) oneText(root); return; }
  if (root.nodeType !== 1 || skip(root)) return;
  if (root.matches('p,h1,h2') && block(root)) return;
  oneAttrs(root);
  for (const c of [...root.childNodes]) walk(c);
}

const FLAGS = {
  en: '<svg viewBox="0 0 60 36" width="26" height="16"><path fill="#012169" d="M0 0h60v36H0z"/><path stroke="#fff" stroke-width="7" d="M0 0l60 36M60 0L0 36"/><path stroke="#c8102e" stroke-width="3" d="M0 0l60 36M60 0L0 36"/><path stroke="#fff" stroke-width="12" d="M30 0v36M0 18h60"/><path stroke="#c8102e" stroke-width="7" d="M30 0v36M0 18h60"/></svg>',
  de: '<svg viewBox="0 0 60 36" width="26" height="16"><path fill="#000" d="M0 0h60v12H0z"/><path fill="#d00" d="M0 12h60v12H0z"/><path fill="#ffce00" d="M0 24h60v12H0z"/></svg>'
};
export function setLang(next) {
  lang = next;
  try { localStorage.setItem('lang', next); } catch {}
  document.documentElement.lang = next;
  document.title = next === 'de' ? tr(TITLE) : TITLE;
  walk(document.body);
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === next));
  window.dispatchEvent(new CustomEvent('langchange', {detail: next}));
}
let TITLE = '';
export function start() {
  if (TITLE) return;
  TITLE = document.title;
  const css = document.createElement('style');
  css.textContent = '#flags{display:inline-flex;gap:.25rem;align-items:center}#flags button{padding:3px;line-height:0;background:transparent;border:2px solid transparent;border-radius:5px;cursor:pointer;opacity:.55}#flags button[aria-pressed="true"]{border-color:#d8b45f;opacity:1}';
  document.head.append(css);
  const flags = document.createElement('span'); flags.id = 'flags'; flags.dataset.noi18n = '';
  flags.innerHTML = `<button type="button" data-lang="en" title="English" aria-label="English">${FLAGS.en}</button><button type="button" data-lang="de" title="Deutsch" aria-label="Deutsch">${FLAGS.de}</button>`;
  flags.querySelectorAll('button').forEach(b => b.onclick = () => { b.blur(); setLang(b.dataset.lang); });
  const photo = document.querySelector('#photoHere');
  if (photo) photo.after(flags); else document.querySelector('header, body > header, body').append(flags);
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') oneText(m.target);
      else oneAttrs(m.target);
    }
  }).observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS});
  setLang(lang);
}
