// History markers (David, 31 December 2026): a purple badge with the town's castle arms floats at places of
// interest; clicking it tells the story, in English or German. Facts checked against the English and German
// Wikipedia articles on Rothenburg; where the two differ the text stays on the safe side.
import * as THREE from './vendor/three.module.js';
import {lang, tr} from './i18n.js?v=51b29d15';

// x, z, height above the ground, then [title, text] in English and German
export const HISTORY = [
  [-222, 110, 5, ['The castle of the Hohenstaufen', 'In 1142 King Conrad III built an imperial castle on this spur high above the Tauber, where the Castle Garden is now. The town grew up beside it. The castle was badly damaged, perhaps destroyed, by the great earthquake of 1356, though historians still argue how much of its end was due to that.'],
    ['Die Burg der Staufer', 'Im Jahr 1142 ließ König Konrad III. auf diesem Sporn hoch über der Tauber eine Reichsburg bauen, dort wo heute der Burggarten liegt. Neben ihr wuchs die Stadt heran. Beim großen Erdbeben um 1356 wurde die Burg schwer beschädigt, vielleicht zerstört; wie groß dessen Anteil an ihrem Ende war, ist unter Historikern umstritten.']],
  [-272, 178, 7, ['St Blaise’s Chapel', 'The only building of the imperial castle still standing. It was once part of the living quarters, was made into a chapel around 1400, and is now a memorial to the dead of the two World Wars.'],
    ['Die Blasiuskapelle', 'Das einzige erhaltene Gebäude der Reichsburg. Sie gehörte einst zu den Wohnbauten, wurde um 1400 zur Kapelle umgebaut und ist heute Gedenkstätte für die Toten der beiden Weltkriege.']],
  [-206, 101, 9, ['The Castle Gate (Burgtor)', 'The tallest of the town’s gate towers guarded the way between the town and the old castle. The outer works in front of it were added in the 16th century. The mask above the arch is said to have been used to pour hot pitch on attackers.'],
    ['Das Burgtor', 'Der höchste Torturm der Stadt bewachte den Weg zwischen Stadt und alter Burg. Die Vorwerke davor kamen im 16. Jahrhundert hinzu. Durch die Maske über dem Bogen soll man heißes Pech auf Angreifer gegossen haben.']],
  [78, 45, 7, ['The birth of the town', 'The settlement beside the castle received town rights from the Emperor Frederick Barbarossa in 1172, with this market square at its heart. In 1274 King Rudolf of Habsburg made Rothenburg a Free Imperial City, answering to no lord but the Emperor. It stayed one until it became part of Bavaria in 1803.'],
    ['Die Geburt der Stadt', 'Im Jahr 1172 erhielt die Siedlung neben der Burg von Kaiser Friedrich Barbarossa das Stadtrecht; dieser Marktplatz war ihre Mitte. 1274 erhob König Rudolf von Habsburg Rothenburg zur Freien Reichsstadt, die nur dem Kaiser unterstand. Das blieb sie, bis sie 1803 an Bayern kam.']],
  [75, 57, 4, ['1525: judgement on the market place', 'In the Peasants’ War the town sided with the rebel peasants under Florian Geyer. After their defeat, Margrave Casimir of Brandenburg-Kulmbach held a court of blood here: seventeen of the leaders were beheaded in public, and the town had to pay heavily.'],
    ['1525: Blutgericht auf dem Markt', 'Im Bauernkrieg schloss sich die Stadt den aufständischen Bauern unter Florian Geyer an. Nach deren Niederlage hielt Markgraf Kasimir von Brandenburg-Kulmbach hier ein Blutgericht: Siebzehn Anführer wurden öffentlich enthauptet, und die Stadt musste hoch zahlen.']],
  [70, 36, 8, ['The Town Hall', 'Two buildings in one. The older Gothic part with its tall tower goes back to the 13th century. Its companion facing the square burned down in the early 1500s and was replaced between 1572 and 1578 by the Renaissance wing you see today.'],
    ['Das Rathaus', 'Zwei Bauten in einem. Der ältere gotische Teil mit dem hohen Turm reicht ins 13. Jahrhundert zurück. Sein Gegenstück zum Platz hin brannte Anfang des 16. Jahrhunderts ab und wurde 1572 bis 1578 durch den heutigen Renaissanceflügel ersetzt.']],
  [81, 28, 6, ['1631 and the “Master Draught”', 'In October 1631, in the Thirty Years’ War, Count Tilly’s imperial army besieged and took the Swedish-held town. Legend says the town was spared because the former mayor Georg Nusch emptied a huge tankard of over three litres of wine at one go. The story first appears long afterwards and historians do not believe it, but the town has celebrated it since 1881, and the figures beside this clock re-enact it.'],
    ['1631 und der „Meistertrunk“', 'Im Oktober 1631, im Dreißigjährigen Krieg, belagerte und eroberte das kaiserliche Heer unter Graf Tilly die von den Schweden besetzte Stadt. Der Sage nach wurde sie verschont, weil Altbürgermeister Georg Nusch einen Humpen mit über drei Litern Wein in einem Zug leerte. Die Geschichte taucht erst viel später auf, und Historiker halten sie für erfunden; gefeiert wird sie dennoch seit 1881, und die Figuren neben dieser Uhr stellen sie nach.']],
  [-4, -18.3, 8, ['St. Jakob', 'The town’s great church was built between 1311 and 1484, begun by the Teutonic Order and largely paid for by the citizens. Inside is the Altar of the Holy Blood, carved between 1500 and 1505 by Tilman Riemenschneider, one of the masterpieces of German late Gothic art.'],
    ['St. Jakob', 'Die große Stadtkirche entstand zwischen 1311 und 1484, begonnen vom Deutschen Orden und großenteils von den Bürgern bezahlt. Im Inneren steht der Heilig-Blut-Altar, den Tilman Riemenschneider 1500 bis 1505 schnitzte, ein Meisterwerk der deutschen Spätgotik.']],
  [-100, 96, 8, ['The Franciscan Church', 'Friars of St Francis settled here while the town was still young; their plain church, without a tower as their rule preferred, is among the oldest buildings in Rothenburg. Townspeople and knights of the surrounding country were buried in it.'],
    ['Die Franziskanerkirche', 'Die Franziskaner ließen sich schon in der jungen Stadt nieder; ihre schlichte Kirche, der Ordensregel gemäß ohne Turm, gehört zu den ältesten Bauten Rothenburgs. Bürger und Ritter des Umlands wurden hier bestattet.']],
  [-116.4, -93.7, 7, ['The Dominican convent', 'A house of Dominican nuns stood here from the middle of the 13th century. Its buildings later became the Imperial City Museum, now the RothenburgMuseum, with one of the oldest convent kitchens in Germany.'],
    ['Das Dominikanerinnenkloster', 'Seit der Mitte des 13. Jahrhunderts stand hier ein Kloster der Dominikanerinnen. Die Gebäude wurden später zum Reichsstadtmuseum, heute RothenburgMuseum, mit einer der ältesten Klosterküchen Deutschlands.']],
  [170, -60, 9, ['The White Tower and the first wall', 'When the settlement became a town it was given its first ring of walls. The White Tower and the Markus Tower are what remains of it: everything between them was once the whole of Rothenburg.'],
    ['Der Weiße Turm und die erste Mauer', 'Mit dem Stadtrecht erhielt Rothenburg seinen ersten Mauerring. Der Weiße Turm und der Markusturm sind davon geblieben: Alles dazwischen war einst die ganze Stadt.']],
  [162, -20, 5, ['The Jewish quarter', 'A Jewish community lived around this square in the Middle Ages; the scholar Rabbi Meir of Rothenburg (about 1220–1293) was its most famous son. In the Rintfleisch massacre of 1298 some 450 people were murdered, and the community was attacked again in 1349. In 1520 the Jews were driven out; their synagogue here was turned into a chapel, itself pulled down in the early 19th century.'],
    ['Das Judenviertel', 'Rund um diesen Platz lebte im Mittelalter eine jüdische Gemeinde; ihr berühmtester Sohn war der Gelehrte Rabbi Meir von Rothenburg (um 1220–1293). Beim Rintfleisch-Pogrom 1298 wurden etwa 450 Menschen ermordet, und 1349 wurde die Gemeinde erneut überfallen. 1520 wurden die Juden vertrieben; ihre Synagoge an dieser Stelle wurde zur Kapelle, die man Anfang des 19. Jahrhunderts abriss.']],
  [236, 54.3, 9, ['Markus Tower and Röder Arch', 'A gate of the first town wall, from around 1200. When the town outgrew that wall the arch was left standing inside it, and it has framed the way east ever since.'],
    ['Markusturm und Röderbogen', 'Ein Tor der ersten Stadtmauer aus der Zeit um 1200. Als die Stadt über diese Mauer hinauswuchs, blieb der Bogen mitten in ihr stehen und rahmt seither den Weg nach Osten.']],
  [172, 388, 9, ['The great enlargement', 'From about 1204 a new, much longer wall was built, with the Siebers Tower, the Kobolzell Gate, the Röder Gate and the Würzburg Gate. The town within it was three times the size of the old one, and most of that wall still stands.'],
    ['Die große Erweiterung', 'Ab etwa 1204 entstand eine neue, viel längere Mauer mit Siebersturm, Kobolzeller Tor, Rödertor und Würzburger Tor. Die Stadt darin war dreimal so groß wie die alte, und diese Mauer steht zum großen Teil noch.']],
  [190, 668, 8, ['The Hospital quarter', 'The Hospital of the Holy Ghost cared for the sick, the old and travellers outside the gates. In the 14th century it and its quarter were taken inside the town wall, which made the town’s southern tip.'],
    ['Das Spitalviertel', 'Das Heilig-Geist-Spital versorgte vor den Toren Kranke, Alte und Reisende. Im 14. Jahrhundert wurde es mit seinem Viertel in die Stadtmauer einbezogen und bildet seither die Südspitze der Stadt.']],
  [232, 728, 8, ['The Spital Bastion', 'The strongest of the town’s defences: a double ring of walls pierced by a winding way through, designed by the town architect Leonhard Weidmann in the 16th century, with room for cannon.'],
    ['Die Spitalbastei', 'Das stärkste Werk der Befestigung: ein doppelter Mauerring mit verwinkeltem Durchgang und Platz für Kanonen, im 16. Jahrhundert nach Plänen des Stadtbaumeisters Leonhard Weidmann errichtet.']],
  [-108, -272, 9, ['Klingen Gate and St Wolfgang', 'The church of St Wolfgang is built into the defences here, its outer wall part of the gate. During the siege of 1631 gunpowder exploded in the bastion, after which the defenders gave up the fight.'],
    ['Klingentor und St. Wolfgang', 'Die Kirche St. Wolfgang ist hier in die Befestigung eingebaut; ihre Außenwand ist Teil des Tors. Bei der Belagerung von 1631 explodierte in der Bastei Pulver, worauf die Verteidiger den Kampf aufgaben.']],
  [412, -206, 9, ['The Gallows Gate (Galgentor)', 'Also called the Würzburg Gate. The road through it led past the gallows outside the town, which gave the gate and the Galgengasse their name. Tilly’s guns bombarded the stretch of wall between here and the Klingen Gate in 1631.'],
    ['Das Galgentor', 'Auch Würzburger Tor genannt. Die Straße hindurch führte am Galgen vor der Stadt vorbei, der Tor und Galgengasse den Namen gab. 1631 beschossen Tillys Geschütze den Mauerabschnitt zwischen hier und dem Klingentor.']],
  [337, -110, 8, ['31 March 1945: the air raid', 'Sixteen American aircraft, unable to attack their target in fog, bombed Rothenburg instead. Between 37 and 39 people were killed. Hundreds of houses, mostly in this eastern part of the old town, were destroyed or badly damaged, with nine watchtowers and long stretches of the wall. The famous western part of the town was largely spared.'],
    ['31. März 1945: der Luftangriff', 'Amerikanische Flugzeuge, die ihr Ziel im Nebel nicht angreifen konnten, bombardierten stattdessen Rothenburg. 37 bis 39 Menschen kamen ums Leben. Hunderte Häuser, vor allem hier im Osten der Altstadt, wurden zerstört oder schwer beschädigt, dazu neun Wachtürme und lange Mauerstücke. Der berühmte Westteil der Stadt blieb weitgehend verschont.']],
  [416, 62, 9, ['Saved, and rebuilt', 'John J. McCloy, the American Assistant Secretary of War, who knew of Rothenburg’s beauty, intervened so that it would not be shelled by artillery, and the town was handed over on 17 April 1945. Rebuilding was helped by gifts from all over the world: the names of donors are set into the rebuilt stretches of the wall walk.'],
    ['Gerettet und wieder aufgebaut', 'John J. McCloy, stellvertretender US-Kriegsminister, der um Rothenburgs Schönheit wusste, setzte sich dafür ein, dass die Stadt nicht mit Artillerie beschossen wurde; am 17. April 1945 wurde sie übergeben. Spenden aus aller Welt halfen beim Wiederaufbau: Die Namen der Stifter stehen an den erneuerten Abschnitten des Wehrgangs.']],
  [70.1, 80.2, 4, ["St George’s Fountain", "Also called the Herterich Fountain. The twelve-sided basin with the figure of St George was made in 1608 by Christoph Körner and Hans Schweinsberger; Franz Herterich restored it in 1866."],
    ["Der Georgsbrunnen", "Auch Herterichbrunnen genannt. Das zwölfeckige Becken mit der Figur des heiligen Georg schufen Christoph Körner und Hans Schweinsberger 1608; Franz Herterich restaurierte es 1866."]],
  [-48.8, 78.7, 4, ["Herrnbrunnen, the old market fountain", "A stone basin with a fish-maiden on an ornamented column. A bronze plate is dated 1595, and the basin carries the dates 1615 and 1722."],
    ["Der Herrnbrunnen", "Der ehemalige Marktbrunnen: ein Steinbecken mit Fischweibchen auf einer verzierten Säule. Eine Bronzeplakette trägt die Jahreszahl 1595, das Becken die Zahlen 1615 und 1722."]],
  [293.5, 49.1, 4, ["The Röder Fountain", "A Baroque rectangular stone basin with a column, from the 17th century. The neo-Gothic ironwork round it was added in the late 19th century."],
    ["Der Röderbrunnen", "Ein barockes rechteckiges Steinbecken mit Brunnensäule aus dem 17. Jahrhundert. Die neugotische Eiseneinfassung kam im späten 19. Jahrhundert hinzu."]],
  [181.4, -31.7, 4, ["The Seelhaus Fountain", "A many-sided ornamented basin of 1626 with a wrought-iron grille. On its column stands Justice, with the arms of the town."],
    ["Der Seelhausbrunnen", "Ein vieleckiges, verziertes Becken von 1626 mit schmiedeeisernem Gitter. Auf der Säule steht die Justitia mit dem Stadtwappen."]],
  [129.6, 209.5, 4, ["The Eich (St John’s) Fountain", "A rectangular stone basin dated 1709, with a water-man on a Doric column. On its back is a small wall fountain with a basin for fish."],
    ["Der Eichbrunnen (Johannisbrunnen)", "Ein rechteckiges Steinbecken, bezeichnet 1709, mit einem Wassermann auf dorischer Säule. An der Rückseite sitzt ein Wandbrunnen mit Fischbecken."]],
  [-53.5, -147.2, 4, ["The Black Eagle Fountain", "A basin of tuff stone from about 1600, with a lion on its column dated 1704. A second basin joined to it is dated 1715 and 1830."],
    ["Der Schwarzadlerbrunnen", "Ein Becken aus Tuffstein um 1600, die Löwenfigur auf der Säule ist 1704 datiert. Ein zweites, angeschlossenes Becken trägt die Jahreszahlen 1715 und 1830."]],
  [-134.9, 101.5, 4, ["The Herring Fountain", "A long basin with a little shrine-like frame, dated 1784. In 1872 it was moved to the west wall of the Franciscan church."],
    ["Der Heringsbrunnen", "Ein langgezogenes Becken mit Ädikula, bezeichnet 1784. 1872 wurde es an die Westwand der Franziskanerkirche versetzt."]],
  [-103.6, -285.2, 4, ["Water for the upper town", "Rothenburg stands high above its river. A pumping mill in the Tauber valley, the Bronnenmühle, lifted water about 80 metres into a tank high in the Klingen Gate tower, which so served as a water tower too. A simple wall fountain with two stone basins stands on the inner side of the gate."],
    ["Wasser für die obere Stadt", "Rothenburg liegt hoch über seinem Fluss. Eine Pumpmühle im Taubertal, die Bronnenmühle, hob Wasser rund 80 Meter in ein Becken oben im Klingentorturm, der so auch als Wasserturm diente. Innen am Tor steht ein schlichter Wandbrunnen mit zwei Steinbecken."]],
  [161.3, 352.7, 4, ["The fountain at the Plönlein", "A six-sided ornamented basin with a column and iron railing, dated 1607, with a wall fountain in an arched niche beside it. The stone fish tanks are dated 1791."],
    ["Der Brunnen am Plönlein", "Ein sechseckiges, verziertes Becken mit Säule und Eisengitter, bezeichnet 1607, daneben ein Wandbrunnen in einer Bogennische. Die steinernen Fischbehälter sind 1791 datiert."]],
  [69.6, 106.8, 4, ["The Hofbronnen draw well", "A round well under a tent roof carried on pillars, partly late Gothic. Water was drawn here by hand."],
    ["Der Ziehbrunnen Hofbronnen", "Ein rundes Becken unter einem von Pfeilern getragenen Zeltdach, teilweise spätgotisch. Hier schöpfte man das Wasser von Hand."]],
  [86.6, -92.9, 4, ["The draw well in Sülzengäßchen", "Known as the Eckelesbrunnen: a round stone basin with a solid crowned superstructure, dated 1626."],
    ["Der Ziehbrunnen im Sülzengäßchen", "Der Eckelesbrunnen: ein rundes Steinbecken mit massivem, bekröntem Aufbau, bezeichnet 1626."]],
];

// where to stand for a marker (by its place in the list) when the nearest clear spot is a poor one
// [x, z] to stand at, then optionally how far to turn left of the marker and how far to look up
const VIEWS = {6: [82, 60, .47, .27], 7: [-5.5, -12, 0, .2], 9: [-106.5, -93, .15, .16], 8: [-105, 88], 16: [-103, -264], 12: [223, 56.3, .34, .5], 20: [64, 85, .42, .02], 21: [-40, 78.7, .42, .02], 22: [300.5, 49.1, .42, .02], 23: [187, -26, .42, .02], 24: [120.5, 213, .42, .02], 25: [-53, -153.5, .42, .02], 26: [-139.5, 101.1, .42, .02], 27: [-109, -281, .42, .02], 28: [166, 346, .42, .02], 29: [73.8, 102.6, .42, .02], 30: [85.4, -97.2, .42, .02]};

// The signs over the gateway into the convent courtyard (gateway.py cuts the passage): where, facing which way,
// and what they say. Height: just above the sandstone arch.
const SIGNS = [[-117.26, -90.57, .975, -.221, ['Entry', 'Eingang']], [-128.84, -88.18, -.976, .219, ['Exit', 'Ausgang']]];
function gateSigns(api) {
  const signs = new THREE.Group();
  const draws = SIGNS.map(([x, z, nx, nz, words]) => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 192;
    const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({map: tex, fog: false}); mat.userData.noGrade = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .55), mat); m.position.set(x, 18.55, z); m.rotation.y = Math.atan2(nx, nz); signs.add(m);
    return () => {
      g.fillStyle = '#1f382f'; g.fillRect(0, 0, 768, 192); g.strokeStyle = '#d8b45f'; g.lineWidth = 8; g.strokeRect(12, 12, 744, 168);
      g.fillStyle = '#f5f0e2'; g.font = 'bold 110px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[lang === 'de' ? 1 : 0], 384, 102);
      tex.needsUpdate = true;
    };
  });
  const paint = () => { draws.forEach(d => d()); api.invalidate(); };
  window.addEventListener('langchange', paint); paint();
  api.scene.add(signs);                                              // a group, so walking is not measured against it
}

function badge() {                                                   // purple, with the white castle of the town arms
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fillStyle = '#6b2a8f'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff';
  const tower = x => { g.fillRect(x, 88, 46, 104); for (const m of [x-4, x+15, x+34]) g.fillRect(m, 70, 16, 22); g.beginPath(); g.moveTo(x-2, 72); g.lineTo(x+23, 40); g.lineTo(x+48, 72); g.fill(); };
  tower(52); tower(158);
  g.fillRect(96, 130, 64, 62); for (const m of [96, 120, 144]) g.fillRect(m, 116, 16, 16); g.fillRect(44, 188, 168, 16);
  g.fillStyle = '#6b2a8f'; g.beginPath(); g.arc(128, 172, 17, Math.PI, 0); g.lineTo(145, 204); g.lineTo(111, 204); g.fill();
  for (const x of [68, 174]) g.fillRect(x, 112, 14, 26);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function init(api) {
  const group = new THREE.Group(), map = badge();
  const mat = new THREE.SpriteMaterial({map, transparent: true, fog: false, toneMapped: false});
  mat.userData.noGrade = true;                                       // the same colour by day and night
  const marks = HISTORY.map(([x, z, h, en, de], i) => {
    const s = new THREE.Sprite(mat);
    for (let r = 0; r < 14 && (api.occupied(x, z) || api.wallDistance(x, z) < 1.2); r += .5)          // out into the open
      for (let a = 0; a < 6.28; a += .35) { const px = x+Math.cos(a)*(r+.5), pz = z+Math.sin(a)*(r+.5); if (!api.occupied(px, pz) && api.wallDistance(px, pz) >= 1.2) { x = px; z = pz; break; } }
    s.userData.low = api.terrain(x, z)+2.3; s.userData.high = h+16;     // just above eye level
    s.position.set(x, s.userData.low, z); s.userData.home = [x, z]; s.userData.noCover = true; s.userData.story = {en, de}; s.renderOrder = 8;
    const rim = /Fountain|market fountain|Water for/.test(en[0]) && (/George/.test(en[0]) ? 3.9 : 2.6);
    if (rim) s.userData.well = [HISTORY[i][0], HISTORY[i][1], rim];   // round the basin, on the viewer's side
    s.userData.view = VIEWS[i]; group.add(s); return s;
  });
  api.scene.add(group);
  gateSigns(api);

  const css = document.createElement('style');
  css.textContent = `#historyButton{white-space:nowrap}#historyButton[hidden],#historySelect[hidden]{display:none}#historySelect{background:#d8b45f;border:1px solid #d8b45f;color:#1d2a27;font:inherit;font-size:.82rem;font-weight:650;border-radius:6px;padding:.45em .4em;width:9.5em;cursor:pointer}#historySelect option{background:#1f2f2c;color:#e9eee9;font-weight:400}#historyCard{position:fixed;left:50%;top:84px;transform:translateX(-50%);width:min(430px,calc(100% - 30px));max-height:calc(100vh - 170px);overflow:auto;z-index:5;background:#1f302df7;border:2px solid #9a58bd;border-radius:12px;padding:1.1rem 1.3rem;line-height:1.55;box-shadow:0 10px 30px #0007;cursor:move;user-select:none;touch-action:none}
#historyCard h2{font:1.45rem Georgia,serif;margin:0 1.8rem .5rem 0}#historyCard small{color:#d9a8f0;letter-spacing:.12em;text-transform:uppercase}#historyCard p{margin:.2rem 0 0;font-size:.95rem}#historyCard button{position:absolute;right:.6rem;top:.6rem}`;
  document.head.append(css);
  const card = document.createElement('section'); card.id = 'historyCard'; card.hidden = true; card.dataset.noi18n = '';
  document.body.append(card);
  let open = null;
  function show(story) {
    open = story;
    if (target && story !== target.userData.story) pick(null);
    card.hidden = !story;
    if (!story) return;
    const [title, text] = story[lang] || story.en;
    const kind = document.createElement('small'), h = document.createElement('h2'), p = document.createElement('p'), x = document.createElement('button');
    kind.textContent = tr('History'); h.textContent = title; p.textContent = text; x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', tr('Close'));
    x.onclick = () => { x.blur(); show(null); };      // a focused button would swallow the walking keys
    card.replaceChildren(x, kind, h, p); card.scrollTop = 0;
    if (spot) place(...spot);
  }
  // the box can be dragged; it then opens where it was left
  let spot = null, grab = null;
  try { const s = JSON.parse(localStorage.getItem('historyPos')); if (Number.isFinite(s?.[0]) && Number.isFinite(s?.[1])) spot = s; } catch {}
  function place(x, y) {                                           // never off the screen
    const left = Math.max(0, Math.min(x, innerWidth-card.offsetWidth)), top = Math.max(0, Math.min(y, innerHeight-60));
    card.style.left = left+'px'; card.style.top = top+'px'; card.style.transform = 'none';
    card.style.maxHeight = `max(180px, calc(100vh - ${top+20}px))`;
  }
  card.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button') || e.offsetX > e.target.clientWidth && e.target === card) return;
    const box = card.getBoundingClientRect(); grab = [e.clientX-box.left, e.clientY-box.top];
    card.setPointerCapture(e.pointerId); e.preventDefault();
  });
  card.addEventListener('pointermove', e => { if (grab) place(e.clientX-grab[0], e.clientY-grab[1]); });
  const drop = () => {
    if (!grab) return;
    grab = null; const box = card.getBoundingClientRect(); spot = [box.left, box.top];
    try { localStorage.setItem('historyPos', JSON.stringify(spot)); } catch {}
  };
  card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);
  window.addEventListener('resize', () => { if (spot && !card.hidden) place(...spot); });
  window.addEventListener('langchange', () => show(open));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') show(null); });

  let on = true;
  try { on = localStorage.getItem('history') !== 'off'; } catch {}
  // off: the "History: off" button, which turns the markers on. On: a drop-down list of them.
  const button = document.createElement('button'); button.type = 'button'; button.id = 'historyButton'; button.title = 'Show the history markers';
  const list = document.createElement('select'); list.id = 'historySelect'; list.dataset.noi18n = '';
  function fill() {
    const head = new Option(tr('History: on'), ''); head.disabled = head.hidden = true;
    list.replaceChildren(head, new Option(tr('Turn history off'), 'off'), ...HISTORY.map((m, i) => new Option((lang === 'de' ? m[4] : m[3])[0], i)));
    list.value = ''; list.title = tr('Go to a place of historical interest');
  }
  const paint = () => { button.textContent = 'History: off'; button.hidden = on; list.hidden = !on; group.visible = on; seen = ''; if (!on) show(null); api.invalidate(); };
  const turn = v => { on = v; try { localStorage.setItem('history', on ? 'on' : 'off'); } catch {} paint(); };
  button.onclick = () => { button.blur(); turn(true); };
  list.onchange = () => {
    const v = list.value; list.value = ''; list.blur();
    if (v === 'off') turn(false); else { const m = marks[+v]; visit(m); show(m.userData.story); pick(m); }
  };
  window.addEventListener('langchange', fill);
  // stand a few steps from a marker, in the open with a clear view of it (on a street if there is one), facing it
  function visit(mark) {
    const [mx, mz] = mark.userData.well || mark.userData.home, roads = api.data().roads.flatMap(r => r.p);
    const free = (x, z) => !api.occupied(x, z) && api.wallDistance(x, z) > .8;
    let best = mark.userData.view && {x: mark.userData.view[0], z: mark.userData.view[1]};
    for (let d = 5; !mark.userData.view && d <= 24; d++) for (let a = 0; a < 6.28; a += .2) {
      const x = mx+Math.cos(a)*d, z = mz+Math.sin(a)*d, rise = Math.abs(api.terrain(x, z)-api.terrain(mx, mz));
      if (!free(x, z) || rise > 3) continue;
      let clear = true; for (let t = 1; t < d && clear; t += .5) clear = !api.occupied(mx+(x-mx)*t/d, mz+(z-mz)*t/d);
      if (!clear) continue;
      const street = roads.reduce((m, p) => Math.min(m, Math.hypot(x-p[0], z-p[1])), 30);
      const score = Math.abs(d-9) + street*.5 + rise*2;
      if (!best || score < best.score) best = {x, z, score};
    }
    const {x, z} = best || {x: mx, z: mz+6};
    api.stop(); api.walk();
    api.position.set(x, api.terrain(x, z)+1.72, z); const [, , aside = 0, up = .04] = mark.userData.view || [];    // the clock stands clear of the story box
    api.turn(Math.atan2(x-mx, z-mz)+aside, up); api.invalidate(); document.activeElement?.blur?.();   // W A S D work at once
  }
  document.querySelector('header nav').prepend(button, list);
  fill(); paint();

  // keep the badges readable: the same size on screen far off, never huge close by. The one just travelled to
  // swells gently twice and then is the same size as the rest (David did not like it big and throbbing).
  var target = null;                                               // var: show() looks at it before this line runs
  var seen = '', arrived = null, beat = 0;
  function pick(mark) {
    target = mark; arrived = mark && api.camera.position.clone(); cancelAnimationFrame(beat); seen = '';
    if (!mark) return;
    arrived.copy(api.position);
    const began = performance.now();
    let alone;
    const throb = now => {
      // no need to point it out when it is the only marker in view (looked at once, when the view has settled)
      if (alone === undefined) alone = !othersInView(mark);
      if (alone) return;
      const t = Math.max(0, now-began)/1000;                            // two gentle swells, a second each
      seen = ''; size(t < 2 ? 1 + .3*Math.sin(t*Math.PI)**2 : 1);
      if (t < 2) beat = requestAnimationFrame(throb);
    };
    beat = requestAnimationFrame(throb);
  }
  function size(pulse) {
    const c = api.camera.position;
    if (target && Math.hypot(api.position.x-arrived.x, api.position.z-arrived.z) > 4) pick(null);
    const key = c.x.toFixed(0)+c.y.toFixed(0)+c.z.toFixed(0)+!!api.indoor?.();
    if (key !== seen) {
      seen = key;
      const high = c.y - api.terrain(c.x, c.z) > 30;                 // seen from above they ride over the roofs
      for (const s of marks) {
        if (on && s.userData.well && Math.hypot(c.x-s.userData.well[0], c.z-s.userData.well[1]) < 60) {  // never inside the column (only near: the test costs)
          const [wx, wz, rim] = s.userData.well, dx = c.x-wx, dz = c.z-wz, l = Math.hypot(dx, dz) || 1, r = Math.min(rim, l*.8);
          const hx = wx+dx/l*r, hz = wz+dz/l*r;
          const side = Math.round(Math.atan2(dz, dx)*4);           // asked once for each side, then remembered
          const shut = rim < 3 && ((s.userData.shut ??= {})[side] ??= api.occupied(hx, hz));  // St George stands free
          s.userData.home = shut ? [wx, wz] : [hx, hz];
          s.position.x = s.userData.home[0]; s.position.z = s.userData.home[1];
        }
        s.position.y = s.userData.low + (high ? s.userData.high : 0);
        const d = s.position.distanceTo(c);
        let k = Math.min(16, Math.max(.8, d*.032));
        if (s === target) k *= pulse || 1;
        s.scale.set(k, k, 1); s.visible = d < 900 && !api.indoor?.();
      }
      api.invalidate();
    }
  }
  size(); setInterval(() => size(), 120);

  // not through a house: is anything drawn in front, along this line of sight? (the same test the screen makes,
  // so a badge that can be seen can be clicked)
  const sight = new THREE.Raycaster();
  function blocked(from, dir, far) {
    sight.set(from, dir); sight.far = Math.max(0, far-.4); sight.camera = api.camera;
    const solid = api.scene.children.filter(o => o !== group && o.visible && !o.isSprite && !(o.material && o.material.transparent));
    return sight.intersectObjects(solid, true).some(h => h.object.isMesh && h.object.visible && !h.object.material.transparent);
  }
  function hidden(s) {
    const from = api.camera.position, dir = s.position.clone().sub(from), far = dir.length();
    return blocked(from, dir.normalize(), far);
  }
  function othersInView(mark) {
    api.camera.updateMatrixWorld();
    return marks.some(s => {
      if (s === mark || !s.visible) return false;
      const v = s.position.clone().project(api.camera);
      return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 && !hidden(s);
    });
  }

  const el = api.renderer.domElement, ray = new THREE.Raycaster();
  function under(e) {
    if (!on || api.indoor?.()) return null;
    const box = el.getBoundingClientRect();
    api.camera.updateMatrixWorld();
    ray.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2 - 1, 1 - (e.clientY-box.top)/box.height*2), api.camera);
    const hit = ray.intersectObjects(marks.filter(s => s.visible))[0];
    if (!hit) return null;
    if (blocked(ray.ray.origin, ray.ray.direction, hit.distance)) return null;
    return hit.object;
  }
  let from = null;
  el.addEventListener('pointerdown', e => { from = e.button === 0 ? [e.clientX, e.clientY] : null; });
  el.addEventListener('pointerup', e => {
    if (!from || Math.hypot(e.clientX-from[0], e.clientY-from[1]) > 6) return;
    const s = under(e);
    if (s) show(s.userData.story);
  });
  let looked = 0;
  el.addEventListener('pointermove', e => {
    if (e.buttons || e.timeStamp - looked < 120) return;
    looked = e.timeStamp;
    if (under(e)) el.style.cursor = 'pointer';
  });
  window.__history = {tidy: () => { seen = ''; size(); }, target: () => marks.indexOf(target), go: i => { list.value = i; list.onchange(); }, marks, show: i => show(marks[i].userData.story), count: marks.length, seen: i => !hidden(marks[i]), others: () => othersInView(marks[window.__history.target()]), scale: () => marks[window.__history.target()].scale.x};
}
