// Each guitarist's manner: a key, a tempo, a scale and short phrases written in his spirit (none is taken from a song).
//
// A lick is a string of notes « step/beats » followed by how it is played. `step`: semitones above the root, `_` for a rest,
// `+n+n` stacks a chord on it. `beats`: a number, or T (a third of a beat), L (two thirds).
// How: b1 b2 = bend up, r = and let it down, v = vibrato, s = slurred (no new pick), g = slid into, m = palm-muted,
// d7 = dive with the bar by that many semitones.
const lines = text => text.trim().split('\n').map(line => line.trim());

export const STYLES = {
  // Laid-back blues, answering itself.
  clapton: {root: 57, scale: [0, 3, 5, 6, 7, 10], bpm: [72, 88], vibrato: {depth: 0.55, hz: 5.2}, sounds: ['ec-woman', 'ec-beano', 'ec-layla'],
    ask: lines(`3/L 5/T 7/2v
      10/L 12/T 10/Ls 7/T 10/2b2v
      12/Lg 15/T 12/L 10/T 12/2v
      7/L 10/T 12/1.5v _/0.5 15/L 17/2b2v
      5/Lb2 3/Ts 0/L 3/T 5/L 6/Ts 7/2v
      15/1.5b2r 12/0.5 10/L 12/T 15/2v
      0/T 3/T 5/T 7/L 10/T 7/1.5v`),
    answer: lines(`10/L 7/T 5/L 3/T 5/Lb1r 3/Ts 0/2.5v
      17/1b2v 15/L 12/T 10/L 12/2.5v
      7/L 6/Ts 5/Ls 3/T 0/L -2/T 0/2.5v
      15/L 12/T 15/L 12/T 10/L 7/T 10/Lb2 12/2.5gv
      3/1b1 3/L 0/T -2/L 0/Ts 3/L 0/2.5v
      12/L 10/T 7/1v _/L 5/T 3/L 5/Ts 0/2.5v`)},

  // Fingerpicked: short, dry notes, quick little double stops.
  money: {root: 55, scale: [0, 2, 3, 5, 6, 7, 10], bpm: [96, 110], vibrato: {depth: 0.3, hz: 5.5}, sounds: ['money'],
    ask: lines(`0/.5m 0/.25m 3/.25 5/.5 _/.5 7+5/.5 7+5/.25m 10/.75b1r 7/1v
      12/.5 10/.25s 7/.25 _/.5 10/.5g 7/.25 5/.25s 3/.5 5/1v
      7+5/.5 _/.25 7+5/.25 _/.5 10+5/.75 12/.25 10/.5m 7/.5m 5/.5 7/1v
      3/.25 5/.25s 7/.5 0/.5m 12/.5 _/.5 10/.5b2 7/1.5v`),
    answer: lines(`12/.5 10/.5 7/.5m 5/.25 3/.25s 5/.5 3/.5 0/2v
      7+5/.5 5+4/.5 _/.5 3/.25 5/.25s 3/.5m 2/.25 0/1.75v
      15/.5g 12/.25 10/.25 7/.5 _/.5 5/.5b1 3/.5 0/2
      0/.25m 0/.25m 7/.5 5/.5 _/.5 10/.25 7/.25s 5/.5 3/.5b1 0/2v`)},

  // Slow and wide: long bends, and time between the notes.
  gilmour: {root: 59, scale: [0, 2, 3, 5, 7, 10], bpm: [60, 70], vibrato: {depth: 0.6, hz: 4.6}, sounds: ['shine', 'wall', 'numb'],
    ask: lines(`7/1g 10/2.5b2v
      12/2v _/.5 10/.5 7/.5 8/.5b2 10/1v
      0/.5 3/.5 7/1 10/.5b2r 7/.5s 5/1.5v
      15/1.5b2v 12/.5 10/1 12/1.5v`),
    answer: lines(`10/1b2r 7/.5 5/.5 3/1 2/.5s 0/2.5v
      5/1.5b2v 3/.5 0/.5 -2/.5 0/3v
      12/.5 15/1.5b2v 12/.5 10/.5 12/2.5v
      7/1v 5/.5 3/.5s 5/1b2r 3/.5 0/2.5v`)},

  // Lydian singing lines, liquid runs and the bar.
  vai: {root: 64, scale: [0, 2, 4, 6, 7, 9, 11], bpm: [68, 82], vibrato: {depth: 0.7, hz: 6}, sounds: ['love'],
    ask: lines(`0/.5 4/.5s 6/.5s 7/1.5v 11/.5g 12/2v
      7/.25 9/.25s 11/.25s 12/.25s 14/.25s 16/.25s 18/2bv
      12/1.5gv 11/.5s 7/.5 6/.5s 4/.5 6/2v
      16/2d5 _/.5 11/.5 12/.5 14/1.5v`),
    answer: lines(`19/.5 18/.25s 16/.25s 14/.5 11/.5 12/2.5v
      14/.25 12/.25s 11/.25 9/.25s 7/.5 6/.5 4/1v 0/2v
      6/1.5v 7/.5 4/.5 2/.5 0/3d12
      11/.5g 12/1b2v 12/.5 11/.5s 7/.5 12/2.5v`)},

  // Melodic rock solo: minor lines that climb and sing.
  slash: {root: 57, scale: [0, 2, 3, 5, 7, 8, 10], bpm: [74, 88], vibrato: {depth: 0.65, hz: 5.6}, sounds: ['door-chorus', 'door-solo'],
    ask: lines(`12/.5 15/.5 17/2b2v
      7/.5 8/.5s 12/1v _/.5 15/.5 14/.5s 12/.5 15/1.5b2v
      12/T 14/Ts 15/T 17/1v 19/.5 17/.5s 15/1.5v
      0/.5 3/.5 7/.5 12/1.5gv 10/.5 12/1.5v`),
    answer: lines(`17/.5b2r 15/.5 14/.5s 12/.5 10/.5 7/.5 12/2.5v
      15/.5 12/.5 10/.5 8/.5s 7/.5 3/.5 0/2.5v
      19/1b1v 17/.5 15/.5 14/.5 15/.5s 12/2.5v
      10/.5b2 8/.5 7/.5 5/.5 3/.5 2/.5s 0/2.5v`)},

  // Fast punk: muted eighths, then open power chords.
  greenday: {root: 45, scale: [0, 2, 4, 5, 7, 9, 10, 11], bpm: [156, 172], vibrato: {depth: 0.2, hz: 5}, sounds: ['gd-basket', 'gd-idiot', 'gd-boulevard'],
    ask: lines(`0+7/.5m 0+7/.5m 0+7/.5m 0+7/.5m 5+7/1.5 7+7/1.5 0+7/.5m 0+7/.5m 5+7/2
      0+7+12/1.5 7+7+12/1.5 9+7/1 5+7+12/3
      0+7/.5 0+7/.5m 0+7/.5m 2+7/.5 4+7/1 5+7/1 7+7/1 7+7/.5m 7+7/1.5
      12/.5 11/.5 12/.5 7/.5 9/.5 7/.5 5/1 4/.5 5/.5 7/2`),
    answer: lines(`5+7/.5m 5+7/.5m 5+7/1 7+7/.5m 7+7/.5m 7+7/1 0+7+12/3
      9+7/1.5 5+7/1.5 7+7/1 0+7+12/3
      7/.5 9/.5 11/.5 12/1 11/.5 9/.5 7/.5 0+7+12/3
      5+7+12/1 4+7/1 2+7/1 0+7/.5m 0+7/.5m 0+7+12/3`)},

  // Grunge: heavy, lurching power chords and a sour melody.
  cobain: {root: 40, scale: [0, 1, 3, 5, 6, 7, 8, 10], bpm: [106, 118], mirror: true, vibrato: {depth: 0.45, hz: 4.2}, sounds: ['cob-verse', 'cob-chorus', 'cob-come'],
    ask: lines(`0+7/1 0+7/.5m 3+7/1 0+7/.5m 8+7/1.5 6+7/1.5
      5+7/.5 5+7/.5m 8+7/1 1+7/.5 1+7/.5m 3+7/2
      12/.5 13/.5 12/.5 15/1.5b1 12/.5 10/.5 7/2v
      0+7+12/1.5 1+7+12/1.5 0+7/.25m 0+7/.25m 10+7/.5 6+7/2`),
    answer: lines(`8+7/1 6+7/1 5+7/1 3+7/1 0+7+12/3
      0+7/.5m 0+7/.5m 3+7/1 5+7/1 1+7/1 0+7+12/3
      19/1v 18/.5s 15/.5 13/1 12/2.5v
      3+7/.75 3+7/.25m 8+7/1 7+7/.5 1+7/.5 0+7+12/3d2`)},

  // Riffs that breathe, open chords and a rock'n'roll lead.
  angus: {root: 57, scale: [0, 2, 3, 4, 5, 6, 7, 9, 10], bpm: [108, 124], vibrato: {depth: 0.6, hz: 6.4}, sounds: ['angus-bib', 'angus-highway'],
    ask: lines(`-12+7+12/1 _/.5 -2+7/.5 -2+7/.5 _/.5 -7+7+12/1.5 -12+7/.5m -12+7/.5m -9+7/1
      12+5/.5 12+5/.5 _/.5 15/.5b1 12/.5 10/.5 12/1.5v
      7/.5 10/.5b2 10/.5b2r 7/.5 10/.5b2 7/.5 12/1.5v
      -5+7/.75 -5+7/.75 -7+7/.75 _/.25 -12+7+12/1 3/.5b1 3/.5 0/1`),
    answer: lines(`15/.5b2 12/.5 10/.5 12/.5 10/.5 7/.5 5/.5 3/.5b1 0/2v
      -2+7/.5 -2+7/.5 -7+7/1 _/.5 -5+7/.5 -12+7+12/2.5
      12/.25 15/.25 12/.25 10/.25 12/.25 15/.25 12/.25 10/.25 15/1b2v 12/2v
      7+5/.5 7+5/.5 5+4/.5 3+4/.5 0+4/.5 -12+7+12/2.5`)},

  // Texas shuffle: raked blues, double stops, hard vibrato.
  srv: {root: 52, scale: [0, 2, 3, 4, 5, 6, 7, 9, 10], bpm: [102, 122], vibrato: {depth: 0.7, hz: 6}, sounds: ['srv-pride', 'srv-flood'],
    ask: lines(`0/Lm 4/T 7/L 9/T 10/L 9/T 7/1v
      12+4/L 12+4/T _/L 12+4/T 15/Lb2 12/T 15/Lb2 12/T 12/1v
      3/Lb1 4/T 0/L 3/T 5/L 6/Ts 7/L 10/T 12/1.5v
      12+7/L 12+7/T 12+7/L 10+7/T 9+7/1 7+7/1v`),
    answer: lines(`15/Lb2r 12/T 10/L 7/T 6/L 5/T 3/Lb1 0/T 0/2v
      12/L 10/T 9/L 7/T 4/L 3/Ts 0/L -2/T 0/2v
      7+5/L 7+5/T 6+5/L 5+5/T 3+4/L 4+3/T 0/2.5v
      10/Lb2 10/T 7/L 5/T 7/Lb1 5/T 3/L 4/Ts 0/2.5v`)},

  // Chiming picked patterns that the echo completes.
  edge: {root: 62, scale: [0, 2, 4, 5, 7, 9, 11], bpm: [112, 128], tail: 2.2, vibrato: {depth: 0.2, hz: 5}, sounds: ['edge-streets'],
    ask: lines(`0/.75 7/.75 12/.5 0/.75 7/.75 12/.5 -3/.75 7/.75 12/.5
      12/.75 7/.75 9/.5 12/.75 7/.75 9/.5 14/1.5
      7/.75 7/.25m 12/.5 16/.5 7/.75 7/.25m 12/.5 14/.5 12/1
      4+3/.75 7/.75 4+3/.5 5+4/.75 9/.75 5+4/.5`),
    answer: lines(`-7/.75 0/.75 5/.5 -5/.75 2/.75 7/.5 0+7+12/3
      16/.75 12/.75 14/.5 11/.75 12/.75 7/.5 12/2.5
      5/.75 9/.75 12/.5 7/.75 11/.75 14/.5 12+7/3
      14/.75 9/.75 11/.5 12/.75 7/.75 4/.5 0+7+12/3`)},

  // Smooth legato melodies with a bright, floating colour.
  satriani: {root: 57, scale: [0, 2, 4, 6, 7, 9, 10, 11], bpm: [96, 112], vibrato: {depth: 0.6, hz: 5.8}, sounds: ['satch-surf', 'satch-clean'],
    ask: lines(`0/.5 4/.5 7/.5 9/.5s 11/.5s 12/2.5v
      12/.25 14/.25s 16/.25s 14/.25s 12/.5 11/.5 9/.5 11/1b1r 7/2v
      7/.5g 12/1.5v 11/.5 9/.5 6/.5s 7/2v
      4/.25 6/.25s 7/.25 9/.25s 11/.25 12/.25s 14/.25 16/.25s 18/.5 19/2v`),
    answer: lines(`16/1v 14/.5 12/.5s 9/.5 11/.5 12/3v
      19/.5 18/.5s 16/.5 12/.5 14/.5 11/.5 12/3d7
      9/.5 7/.5s 6/.5 4/.5 2/.5s 4/.5 0/3v
      14/.5b2 12/.5 11/.5 7/.5 9/.5 11/.5s 12/3v`)},

  // Tapped triplets, screaming bends and dives.
  vanhalen: {root: 52, scale: [0, 2, 3, 4, 5, 6, 7, 9, 10], bpm: [118, 136], vibrato: {depth: 0.7, hz: 6.6}, sounds: ['evh-eruption', 'evh-love'],
    ask: lines(`24/T 19/Ts 15/Ts 24/T 19/Ts 15/Ts 24/T 19/Ts 16/Ts 24/T 19/Ts 16/Ts 24/2v
      0+7/.5 0/.25m 0/.25m 3+7/.5 0/.25m 0/.25m 5+7/.5 7+7/1.5
      12/.25 14/.25 15/.25 14/.25 12/.25 14/.25 15/.25 17/.25 19/.25 17/.25 19/.25 21/.25 22/2b2v
      12/.25 12/.25 12/.25 12/.25 15/.25 15/.25 15/.25 15/.25 17/.25 17/.25 17/.25 17/.25 19/2v`),
    answer: lines(`22/T 17/Ts 14/Ts 21/T 17/Ts 14/Ts 19/T 16/Ts 12/Ts 19/T 16/Ts 12/Ts 24/2.5d12
      15/1b1 12/.5 10/.5 7/.5 6/.5s 5/.5 3/.5b1 0/2.5d12
      0+7/.5 0/.25m 0/.25m 10+7/.5 9+7/.5 5+7/.5 0+7+12/3v
      19/.25 17/.25s 16/.25 14/.25s 12/.25 10/.25s 9/.25 7/.25s 12/3d7`)},

  // Chords that sing with their ornaments, then wild bends.
  hendrix: {root: 52, scale: [0, 2, 3, 4, 5, 6, 7, 9, 10], bpm: [80, 100], mirror: true, vibrato: {depth: 0.75, hz: 5}, sounds: ['jimi-haze', 'jimi-machine'],
    ask: lines(`0+4+10+15/1 _/.5 0+4+10+15/.25m 0+4+10+15/.25m 3+7/.5 5+4/.25 7+3/.25s 5+4/1.5
      7+5/.5 9+5/.25s 7+5/.25s 4+5/.5 2+5/.25 4+5/.25s 0+7/2
      12/.5 15/1b2v 12/.5 10/.5 12/.5s 15/.5b2r 12/1.5v
      3/.5b1 5/.5 7/.5 10/.5 12/.5 15/2.5b2v`),
    answer: lines(`15/.5b2 15/.5b2r 12/.5 10/.5 7/.5 6/.5s 5/.5 3/.5b1 0/2v
      10+5/.5 7+5/.5 5+4/.5 3+4/.5 0+4+10+15/2.5
      19/1.5b2v 15/.5 12/.5 10/.5 12/.5 0+4+10+15/2.5
      12/.5 10/.25 7/.25s 10/.5 7/.25 5/.25s 7/.5 3/.5b1 0/2.5d5`)},

  // Driving punk with a minor, eastern-tinged lead line.
  offspring: {root: 52, scale: [0, 1, 3, 4, 5, 7, 8, 10], bpm: [150, 166], vibrato: {depth: 0.35, hz: 5.4}, sounds: ['off-play', 'off-esteem', 'off-far'],
    ask: lines(`12/.5 13/.5 16/1 13/.5 12/.5 13/.5 12/.5 8/1 7/2
      0+7/.5m 0+7/.5m 0+7/.5m 0+7/.5m 1+7/.5 0+7/.5m 8+7/1 7+7/1 0+7/.5m 0+7/.5m 1+7/2
      0+7+12/1.5 8+7/1.5 3+7/1 10+7/1.5 8+7/.5 7+7/2
      7/.5 7/.5m 8/.5 7/.5 5/.5 4/.5 5/1 4/.5 1/.5 4/2`),
    answer: lines(`8+7/1 7+7/1 5+7/1 1+7/1 0+7+12/3
      16/.5 17/.5 16/.5 13/.5 12/1 8/.5 7/.5 12/3v
      0+7/.5m 0+7/.5m 10+7/.5 0+7/.5m 8+7/.5 0+7/.5m 7+7/1 0+7+12/3
      13/.5 12/.5 10/.5 8/.5 7/.5 4/.5 1/1 0+7/3`)},

  // Fat funky fuzz riffs.
  kravitz: {root: 52, scale: [0, 3, 5, 6, 7, 10], bpm: [114, 128], vibrato: {depth: 0.5, hz: 5}, sounds: ['lk-way', 'lk-fly', 'lk-american'],
    ask: lines(`0/.5 0/.25m 0/.25m 12/.5 10/.5 0/.5m 7/.5 10/.25 7/.25s 5/.5 3/.5b1 0/.5 _/.5 5/1v
      0+7/.75 0+7/.25m _/.5 3+7/.5 5+7/1 0/.25m 0/.25m 10/.5 12/1.5v
      7/.5 7/.25m 7/.25m 10/.5 7/.5 5/.5 6/.25 5/.25s 3/.5 0/.5 3/.5 5/1v
      12/.5 15/.5b2 12/.5 10/.5 12/.5 7/.5 10/1.5v`),
    answer: lines(`10/.5 7/.5 10/.5 12/1 _/.5 7/.5 5/.5 3/.5 0+7+12/2
      0/.5 3/.5 5/.5 6/.25 5/.25s 3/.5 -2/.5 0/.5m 0/.5m 0+7+12/2
      15/1b2v 12/.5 10/.5 7/.5 5/.5 3/.5b1 0/2.5v
      5+7/.5 5+7/.25m _/.25 3+7/.5 3+7/.25m _/.25 0+7+12/3`)},

  // Crisp, intricate arpeggios and two-hand tapping.
  henson: {root: 50, scale: [0, 2, 3, 5, 7, 8, 10], bpm: [96, 112], vibrato: {depth: 0.3, hz: 5.5}, sounds: ['th-theme', 'th-riff', 'th-tap'],
    ask: lines(`12/.25 19/.25 24/.25 27/.25s 24/.25 19/.25 15/.5g 14/.25 15/.25s 19/.5 24/1.5v
      0/.25m 0/.25m 12/.25 0/.25m 15/.25 14/.25s 12/.25 0/.25m 10/.5 8/.25 7/.25s 12/1.5
      19/T 24/Ts 27/Ts 19/T 24/Ts 27/Ts 17/T 22/Ts 26/Ts 24/1.5v
      12/.25 14/.25s 15/.25s 19/.25 _/.25 19/.25 17/.25s 15/.25 20/.5g 19/.5 12/1.5v`),
    answer: lines(`27/.25 26/.25s 24/.25 19/.25 20/.25 19/.25s 17/.25 15/.25s 14/.5 15/.5 12/2.5v
      8/.25 12/.25 15/.25 19/.25 10/.25 14/.25 17/.25 22/.25 24/3v
      19/.5g 17/.25 15/.25s 14/.25 10/.25 8/.25 7/.25s 12/2.5v
      0/.25m 12/.25 0/.25m 10/.25 0/.25m 8/.25 7/.5 3/.5 2/.5s 0/2.5`)},

  // Sustained, vocal dorian lines over a latin lilt.
  santana: {root: 57, scale: [0, 2, 3, 5, 7, 9, 10], bpm: [92, 108], vibrato: {depth: 0.5, hz: 5}, sounds: ['san-magic', 'san-europa', 'san-smooth'],
    ask: lines(`7/.5 9/.5 12/2.5v _/.5 10/.5 12/1.5v
      12/.75 12/.25 10/.5 9/.5 7/.5 9/.5s 10/1.5v
      0/.5 3/.5 5/.5 7/.75 7/.25 9/.5 7/2v
      14/1b1 15/3v`),
    answer: lines(`10/.5 9/.5 7/.5 5/.5 3/.5 2/.5s 0/2.5v
      15/.5 14/.5 12/.75 12/.25 10/.5 9/.5 12/3v
      7/.75 5/.25 3/.5 5/.5s 3/.5 -2/.5 0/3v
      12/.5 10/.25 9/.25s 7/1v _/.5 5/.5 2/.5 0/3v`)},

  // Orchestral harmony lines, played as if in two or three parts.
  may: {root: 57, scale: [0, 2, 4, 5, 7, 9, 11], bpm: [84, 100], tail: 1.6, vibrato: {depth: 0.55, hz: 5.2}, sounds: ['bm-rhapsody', 'bm-tie', 'bm-brighton'],
    ask: lines(`0+4/.5 2+3/.5 4+3/.5 5+4/.5 7+4/2.5
      7+5/1 9+3/.5 11+3/.5 12+4/1.5 9+3/.5 7+4/1.5
      12/.5 11/.5s 12/.5 14/.5 16/2v 14/.5 12/1.5v
      4+3/.75 4+3/.25 7+5/1 5+4/.75 5+4/.25 9+3/1.5`),
    answer: lines(`12+4/.5 11+3/.5 9+3/.5 7+4/.5 5+4/.5 4+3/.5 0+4+7/2.5
      16/1b1v 14/.5 12/.5 11/.5 14/.5 12+4+7/3
      5+4/1 7+4/.5 9+3/.5 11+3/1 12+4/3
      9/.5 7/.5s 5/.5 4/.5 2/.5 -1/.5 0+4+7/3`)},

  // Percussive funk-rock sixteenths and fast, clean runs.
  nuno: {root: 52, scale: [0, 2, 3, 5, 6, 7, 10], bpm: [96, 110], vibrato: {depth: 0.6, hz: 6}, sounds: ['nb-funk', 'nb-dance'],
    ask: lines(`0/.25m 0/.25m 12+4/.25 0/.25m _/.25 10/.25 0/.25m 12/.25 0/.25m 0/.25m 3+7/.5 5+7/1
      0/.25m 7/.25 10/.25 0/.25m 12/.5b1 0/.25m 7/.25 6/.25 5/.25s 3/.25 5/.25 7/1v
      12/.25 15/.25s 17/.25 15/.25s 12/.25 15/.25s 17/.25 18/.25s 19/.5 17/.5 19/1.5v
      0+7/.25m 0+7/.25m _/.25 0+7/.25m 10+7/.5 0+7/.25m 0+7/.25m 3+7/.5 5+7/1`),
    answer: lines(`19/.25 17/.25s 15/.25 12/.25s 17/.25 15/.25s 12/.25 10/.25s 15/.25 12/.25s 10/.25 7/.25s 12/2.5v
      0/.25m 0/.25m 10/.25 7/.25s 0/.25m 6/.25 5/.25s 3/.25 0/.25m 0/.25m 0+7+12/2.5
      15/1b2v 12/.5 10/.5 7/.25 6/.25s 5/.25 3/.25s 0/2.5v
      12+4/.5 10+5/.25 _/.25 7+5/.5 5+5/.25 _/.25 3+7/.5 0+7+12/3`)},
};

const BEATS = {T: 1 / 3, L: 2 / 3};
const FLAG = /([brvsgmd])(\d*)/g;
// « 10+5/.5m » -> {step: 10, chord: [5], beats: 0.5, how: {m: 1}}
export function note(token) {
  const found = /^(_|-?\d+)((?:\+\d+)*)\/(\d*\.?\d+|[TL])([a-z0-9]*)$/.exec(token);
  if (!found) throw new Error(`Unreadable note: ${token}`);
  const [, step, chord, beats, flags] = found, how = {};
  for (const [, key, value] of flags.matchAll(FLAG)) how[key] = value ? Number(value) : 1;
  return {step: step === '_' ? null : Number(step), chord: chord.split('+').slice(1).map(Number), beats: BEATS[beats] ?? Number(beats), how};
}
export const lick = text => text.split(/\s+/).map(note);
