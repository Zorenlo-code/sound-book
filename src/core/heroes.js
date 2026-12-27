// Seven more guitarists. The gear is what published sources report; the dial positions are our own
// starting points, not yet judged by ear.
import {extraDefaults} from './stompboxes.js';

const pedals = (active, settings) => {
  const stomp = extraDefaults().stomp;
  if (active) stomp[active] = {...stomp[active], ...settings};
  return {...stomp, active};
};
const reverb = (type, mix, decay) => ({type, mix, on: true, decay});
const half = 'accordage un demi-ton plus bas (Mi♭)';

// Levels matched to the other sounds, measured by test/levels.py.
const TRIMS = {'cob-verse': 6.3, 'cob-chorus': -12, 'cob-come': 6.6, 'angus-bib': 0.5, 'angus-highway': 1, 'srv-flood': 2.7, 'edge-streets': 2.6,
  'nb-funk': 0.6, 'nb-dance': -2.8, 'nb-words': 4.5, 'th-riff': 4.6, 'bm-rhapsody': 4.7, 'bm-tie': 3.9, 'bm-brighton': 2.5, 'san-magic': -3.2, 'san-europa': 1.8, 'san-smooth': 2.5, 'satch-surf': 1.7, 'satch-clean': 12.5, 'evh-eruption': 3.3, 'evh-love': 3.3, 'jimi-machine': 1.4, 'gd-basket': 0.3, 'gd-idiot': 2.4, 'gd-boulevard': 4.5, 'ec-woman': -4, 'ec-beano': -2.2, 'ec-layla': -1, 'off-play': 0.9, 'off-esteem': 0.8, 'off-far': 1.8, 'lk-way': -1.3, 'lk-fly': 0.5, 'lk-american': -2.6};
// Billie Joe Armstrong: modified Marshall 1959 heads and no dirt pedal for the rhythm parts (Premier Guitar rig rundown).

export function heroes(P) {
  const H = (page, amp, cab) => (id, name, song, pickup, hint, o) => P(id, name, song, pickup, {page, amp, cab, hint, trim: TRIMS[id] ?? 0, ...o});
  const cobain = H('cobain', 'twin', 'celestion'), angus = H('angus', 'jcm', 'celestion'), srv = H('srv', 'deluxe-a2', 'eminence'),
    edge = H('edge', 'ac15', 'celestion'), satriani = H('satriani', 'jcm', 'celestion'), evh = H('vanhalen', 'jcm', 'celestion'),
    hendrix = H('hendrix', 'jcm', 'celestion');
  // Eric Clapton: there is no Bluesbreaker combo nor tweed Champ among the amps; the MIG50 and the Deluxe stand in.
  const clapton = H('clapton', 'mig50', 'celestion');
  const room = mix => reverb('room', mix, 1);
  // The Offspring: one Mesa/Boogie Mark IV shared in the studio for Smash. Knob positions are not published.
  const noodles = H('offspring', 'mesa4', 'mesa');
  // Lenny Kravitz: rhythm parts are guitar straight into the amp; the Deluxe stands in for the small Gibson Skylark, the JCM800 for a Park.
  const kravitz = H('kravitz', 'deluxe-a2', 'eminence');
  // Tim Henson, "Impassion" (Polyphia, EP Inspire, 2013): Ibanez RG, drop D, 150 BPM. The band used a POD Farm
  // then, and no settings are published: these three are our own, built around a high-gain amp.
  const henson = H('henson', 'jcm2000', 'mesa'), dropD = 'accordage Drop D (corde grave en Ré)';
  // Carlos Santana: a Fender Twin turned right up on the first albums, then Mesa/Boogie (the Mark IV stands in for
  // the Mark I). Dial positions are our own.
  const santana = H('santana', 'mesa4', 'mesa');
  // Brian May: Red Special into a treble booster and a Vox AC30 flat out, with little else (Guitar World, 2021).
  // The AC15 stands in for the AC30 and a TS9 for the booster; dial positions are our own.
  const may = H('may', 'ac15', 'celestion'), boost = level => pedals('ts9', {input: -3, level});
  // Nuno Bettencourt, Pornograffitti (1990): an ADA MP-1 preamp into a McIntosh power amp and Marshall cabinet,
  // half a step down. No MP-1 here: a JCM900 with a TS9 stands in; dial positions are our own.
  const nuno = H('nuno', 'jcm900', 'celestion');
  const chorus = {type: 'chorus', rate: 1.2, depth: 0.75, mix: 0.45};
  const ds1 = (pos, level = 0) => pedals('ds1', {pos, tone: 0.4, level});
  const greenday = H('greenday', 'jcm', 'celestion'), punk = {bass: 1.2, mid: 2.4, treble: 1.2};
  return [
    clapton('ec-woman', 'Woman tone', 'Sunshine of Your Love, 1967', 'Manche', 'Micro manche, tonalité de la guitare à 2', {inputDb: 10.8, eq: {bass: 2.4, mid: 4.8, treble: -2.4}, hiCut: 4000, reverb: room(0.08)}),
    clapton('ec-beano', 'Beano', 'Hideaway, 1966', 'Chevalet', 'Micro chevalet, tonalité de la guitare à 8, attaque franche', {inputDb: 9, eq: {bass: 0, mid: 4.8, treble: 2.4}, hiCut: 7000, reverb: room(0.1)}),
    clapton('ec-layla', 'Layla', 'Layla, 1970', 'Intermédiaire', 'Micro intermédiaire, tonalité de la guitare à 10', {amp: 'deluxe-a2', cab: 'eminence', inputDb: 7.2, eq: {bass: 0, mid: 2.4, treble: 2.4}, hiCut: 8000, reverb: room(0.12)}),
    noodles('off-play', 'Come Out and Play', 'Smash, 1994', 'Chevalet', 'Micro chevalet, étouffé de la paume sur le riff', {inputDb: -1, eq: {bass: 0, mid: 2.4, treble: 1.2}, reverb: reverb('room', 0.06, 0.8)}),
    noodles('off-esteem', 'Self Esteem', 'Smash, 1994', 'Chevalet', 'Micro chevalet ; baissez le volume de la guitare pour les couplets', {inputDb: 3, eq: {bass: 1.2, mid: 1.2, treble: 1.2}, reverb: reverb('room', 0.06, 0.8)}),
    noodles('off-far', 'You’re Gonna Go Far', 'Rise and Fall, Rage and Grace, 2008', 'Chevalet', 'Micro chevalet, attaque serrée', {inputDb: 0, stomp: pedals('ts9', {input: -6, level: 3}), eq: {bass: -1.2, mid: 1.2, treble: 2.4}, loCut: 90, reverb: reverb('room', 0.05, 0.7)}),
    kravitz('lk-way', 'Go My Way', 'Are You Gonna Go My Way, 1993', 'Chevalet', 'Micro chevalet, volume à fond, aucune pédale', {inputDb: 10, eq: {bass: 0, mid: 2.4, treble: 2.4}, reverb: reverb('room', 0.08, 0.8)}),
    kravitz('lk-fly', 'Fly Away', '5, 1998', 'Chevalet', 'Micro chevalet, attaque franche', {amp: 'jcm', cab: 'celestion', inputDb: 1, eq: {bass: 0, mid: 4.8, treble: 2.4}, reverb: reverb('room', 0.06, 0.8)}),
    kravitz('lk-american', 'American Woman', 'Reprise de The Guess Who, 1999', 'Manche', 'Micro manche, jeu posé', {amp: 'mig50', cab: 'celestion', inputDb: 5, eq: {bass: 2.4, mid: 2.4, treble: -1.2}, hiCut: 6000, reverb: reverb('room', 0.1, 1)}),
    henson('th-theme', 'Impassion · thème', 'Impassion, 2013', 'Chevalet', 'Micro chevalet · ' + dropD + ' · écho calé sur 150 à la noire', {inputDb: 2, gate: -58, stomp: pedals('ts9', {input: -6, level: 3}),
      eq: {bass: -1.2, mid: 2.4, treble: 1.2}, loCut: 90, hiCut: 8000, delay: {on: true, time: 400, feedback: 0.28, mix: 0.2}, reverb: reverb('hall', 0.12, 1.6)}),
    henson('th-riff', 'Impassion · riffs', 'Impassion, 2013', 'Chevalet', 'Micro chevalet, étouffé de la paume · ' + dropD, {amp: 'peavey5150', inputDb: -2, gate: -55, stomp: pedals('ts9', {input: -8, level: 3}),
      eq: {bass: 0, mid: 1.2, treble: 2.4}, loCut: 100, reverb: reverb('room', 0.05, 0.7)}),
    henson('th-tap', 'Impassion · tapping', 'Impassion, 2013', 'Manche', 'Micro manche, tapping léger · ' + dropD, {inputDb: 0, gate: -60, compOn: true, comp: 0.45,
      eq: {bass: -1.2, mid: 1.2, treble: 2.4}, loCut: 100, delay: {on: true, time: 300, feedback: 0.3, mix: 0.22}, reverb: reverb('hall', 0.18, 2)}),
    santana('san-magic', 'Black Magic Woman', 'Abraxas, 1970', 'Manche', 'Micro manche, tonalité de la guitare à 7, notes tenues', {amp: 'twin', cab: 'eminence', inputDb: 6, stomp: pedals('ts9', {input: -2, level: 3}),
      eq: {bass: 0, mid: 3.6, treble: 0}, hiCut: 6500, reverb: reverb('spring', 0.2, 1.8)}),
    santana('san-europa', 'Europa', 'Amigos, 1976', 'Manche', 'Micro manche, volume à fond, vibrato lent', {inputDb: 6, compOn: true, comp: 0.3, eq: {bass: 0, mid: 3.6, treble: -1.2}, hiCut: 6000,
      delay: {on: true, time: 420, feedback: 0.25, mix: 0.15}, reverb: reverb('hall', 0.16, 2.2)}),
    santana('san-smooth', 'Smooth', 'Supernatural, 1999', 'Chevalet', 'Micro chevalet, tonalité de la guitare à 8', {inputDb: 3, stomp: pedals('ts9', {input: -6, level: 3}), eq: {bass: -1.2, mid: 2.4, treble: 1.2}, hiCut: 7500,
      delay: {on: true, time: 380, feedback: 0.22, mix: 0.14}, reverb: reverb('room', 0.1, 1)}),
    may('bm-rhapsody', 'Bohemian Rhapsody', 'A Night at the Opera, 1975', 'Manche', 'Micro manche ou position manche + milieu, notes chantées', {inputDb: 7, stomp: boost(4),
      eq: {bass: -2.4, mid: 3.6, treble: 1.2}, loCut: 130, hiCut: 7000, reverb: reverb('room', 0.12, 1.2)}),
    may('bm-tie', 'Tie Your Mother Down', 'A Day at the Races, 1976', 'Chevalet', 'Micro chevalet, attaque franche', {inputDb: 9, stomp: boost(5),
      eq: {bass: -1.2, mid: 2.4, treble: 2.4}, loCut: 110, reverb: reverb('room', 0.07, 0.8)}),
    may('bm-brighton', 'Brighton Rock', 'Sheer Heart Attack, 1974', 'Intermédiaire', 'Jouez une phrase : elle revient 800 ms puis 1,6 s plus tard et fait les harmonies', {inputDb: 6, stomp: boost(3),
      eq: {bass: -1.2, mid: 2.4, treble: 1.2}, loCut: 120, delay: {on: true, time: 800, feedback: 0.45, mix: 0.6}, reverb: reverb('room', 0.08, 1)}),
    nuno('nb-funk', 'Get the Funk Out', 'Pornograffitti, 1990', 'Chevalet', 'Micro chevalet, attaque sèche · ' + half + ' · activez le phaser pour l’intro', {inputDb: 0, gate: -58, stomp: pedals('ts9', {input: -6, level: 3}),
      eq: {bass: 0, mid: -1.2, treble: 1.2}, loCut: 90, hiCut: 8000, reverb: reverb('room', 0.05, 0.7)}),
    nuno('nb-dance', 'Decadence Dance', 'Pornograffitti, 1990', 'Chevalet', 'Micro chevalet, étouffé de la paume · ' + half, {inputDb: 2, gate: -55, stomp: pedals('ts9', {input: -3, level: 3}),
      eq: {bass: 0, mid: 0, treble: 2.4}, loCut: 90, reverb: reverb('room', 0.07, 0.8)}),
    nuno('nb-words', 'More Than Words', 'Pornograffitti, 1990', 'Manche', 'Version électrique claire (l’original est acoustique) · ' + half, {amp: 'twin', cab: 'eminence', inputDb: -4, compOn: true, comp: 0.55,
      eq: {bass: -1.2, mid: -1.2, treble: 3.6}, loCut: 100, reverb: reverb('room', 0.16, 1.4)}),
    greenday('gd-basket', 'Basket Case', 'Dookie, 1994', 'Chevalet', 'Micro chevalet · ' + half, {inputDb: 3, eq: punk, reverb: reverb('room', 0.06, 0.8)}),
    greenday('gd-idiot', 'American Idiot', 'American Idiot, 2004', 'Chevalet', 'Micro chevalet, étouffé de la paume', {amp: 'jcm900', eq: {bass: 0, mid: 1.2, treble: 1.2}, reverb: reverb('room', 0.06, 0.8)}),
    greenday('gd-boulevard', 'Boulevard', 'Boulevard of Broken Dreams', 'Chevalet', 'Capo case 1, trémolo calé sur 83 à la noire ; coupez la modulation au refrain', {inputDb: 4, eq: punk,
      mod: {type: 'tremolo', rate: 5.5, depth: 0.9}, reverb: reverb('room', 0.14, 1.2)}),
    cobain('cob-verse', 'Couplet', 'Smells Like Teen Spirit', 'Chevalet', 'Micro chevalet, attaque douce', {mod: chorus, reverb: reverb('room', 0.12, 0.9)}),
    cobain('cob-chorus', 'Refrain', 'Smells Like Teen Spirit', 'Chevalet', 'Micro chevalet, tout à fond', {stomp: ds1(0), reverb: reverb('room', 0.1, 0.9)}),
    cobain('cob-come', 'Come As You Are', 'Nevermind, 1991', 'Manche', 'Micro manche · accordage un ton plus bas (Ré)', {mod: chorus, reverb: reverb('room', 0.14, 1)}),
    angus('angus-bib', 'Back in Black', 'Back in Black, 1980', 'Chevalet', 'Micro chevalet, aucune pédale', {inputDb: 2, eq: {bass: 0, mid: 2.4, treble: 1.2}, reverb: reverb('room', 0.08, 0.8)}),
    angus('angus-highway', 'Highway to Hell', 'Highway to Hell, 1979', 'Chevalet', 'Micro chevalet ; baissez le volume de la guitare pour les couplets', {inputDb: -1, eq: {bass: 0, mid: 2.4, treble: 1.2}, reverb: reverb('room', 0.08, 0.8)}),
    srv('srv-pride', 'Pride and Joy', 'Texas Flood, 1983', 'Manche', 'Micro manche ou intermédiaire · ' + half, {inputDb: 2, stomp: pedals('ts9', {input: -3, level: 2}), eq: {bass: 1.2, mid: 1.2, treble: 1.2}, reverb: reverb('spring', 0.18, 1.6)}),
    srv('srv-flood', 'Texas Flood', 'Texas Flood, 1983', 'Manche', 'Micro manche · ' + half, {amp: 'dumble', cab: 'celestion', inputDb: 4, stomp: pedals('ts9', {input: 0}), reverb: reverb('spring', 0.22, 2)}),
    edge('edge-streets', 'Streets', 'Where the Streets Have No Name', 'Chevalet', 'Micro chevalet, croches régulières vers 125 à la noire', {compOn: true, comp: 0.3, eq: {bass: -2.4, mid: 0, treble: 2.4}, loCut: 110,
      delay: {on: true, time: 360, feedback: 0.42, mix: 0.45}, reverb: reverb('hall', 0.2, 2.6)}),
    satriani('satch-surf', 'Thème', 'Surfing with the Alien', 'Chevalet', 'Micro chevalet (le wah est au Pédalier)', {stomp: ds1(1), eq: {bass: 0, mid: 2.4, treble: 0}, hiCut: 7000,
      delay: {on: true, time: 420, feedback: 0.3, mix: 0.22}, reverb: reverb('hall', 0.16, 2)}),
    satriani('satch-clean', 'Clair', 'Surfing with the Alien, 1987', 'Manche', 'Le son clair sur Roland JC-120', {amp: 'jc', mod: {type: 'chorus', rate: 0.8, depth: 0.45, mix: 0.3},
      delay: {on: true, time: 420, feedback: 0.25, mix: 0.18}, reverb: reverb('hall', 0.18, 2.2)}),
    evh('evh-eruption', 'Eruption', 'Van Halen, 1978', 'Chevalet', 'Micro chevalet, volume à fond · ' + half, {inputDb: 9, eq: {bass: 0, mid: 1.2, treble: 1.2},
      mod: {type: 'phaser', rate: 0.5, depth: 0.55}, tape: {on: true, time: 320, feedback: 0.3, mix: 0.22}, reverb: reverb('plate', 0.2, 1.8)}),
    evh('evh-love', 'Ain’t Talkin’', 'Ain’t Talkin’ ’Bout Love', 'Chevalet', 'Micro chevalet · ' + half, {inputDb: 6, eq: {bass: 0, mid: 1.2, treble: 1.2},
      mod: {type: 'phaser', rate: 0.45, depth: 0.45}, reverb: reverb('room', 0.12, 1)}),
    hendrix('jimi-haze', 'Purple Haze', 'Are You Experienced, 1967', 'Chevalet', 'Micro chevalet ; l’octave aiguë d’origine (Octavia) n’est pas dans l’application', {face: {on: true, amount: 0.65, level: 0}, hiCut: 6000, reverb: reverb('room', 0.14, 1)}),
    hendrix('jimi-machine', 'Machine Gun', 'Band of Gypsys, 1970', 'Manche', 'Micro manche · ' + half, {face: {on: true, amount: 0.7, level: 0}, vibe: {on: true, rate: 2.2, depth: 0.75}, hiCut: 5500, reverb: reverb('hall', 0.14, 1.8)}),
  ];
}
