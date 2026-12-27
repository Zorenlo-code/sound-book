// The amp gallery. `trim` levels the captures; `skin` picks an original front-panel look.
export const AMPS = [
  {id: 'jcm', brand: 'Marshall', model: 'JCM800', cab: 'celestion', trim: 0, skin: 'brass'},
  {id: 'jcm2000', brand: 'Marshall', model: 'JCM2000', cab: 'celestion', trim: -3, skin: 'sand'},
  {id: 'jcm900', brand: 'Marshall', model: 'JCM900', cab: 'celestion', trim: 16, skin: 'brass'},
  {id: 'jvm', brand: 'Marshall', model: 'JVM lead', cab: 'mesa', trim: 2.5, skin: 'oxblood'},
  {id: 'deluxe-a2', brand: 'Fender', model: 'Deluxe Reverb', cab: 'eminence', trim: 0, skin: 'silver'},
  {id: 'twin', brand: 'Fender', model: 'Twin Reverb', cab: 'eminence', trim: 22, skin: 'ivory'},
  {id: 'ac10', brand: 'Vox', model: 'AC10', cab: 'celestion', trim: 0, skin: 'burgundy'},
  {id: 'ac15', brand: 'Vox', model: 'AC15', cab: 'celestion', trim: 1, skin: 'burgundy'},
  {id: 'peavey5150', brand: 'Peavey', model: '5150', cab: 'mesa', trim: 4.5, skin: 'graphite'},
  {id: 'jsx', brand: 'Peavey', model: 'JSX (Satriani)', cab: 'mesa', trim: 2, skin: 'steel'},
  {id: 'shirley', brand: 'Friedman', model: 'Dirty Shirley', cab: 'celestion', trim: -8, skin: 'oxblood'},
  {id: 'mesa4', brand: 'Mesa/Boogie', model: 'Mark IV', cab: 'mesa', trim: -8, skin: 'steel'},
  {id: 'engl', brand: 'ENGL', model: 'Savage', cab: 'mesa', trim: 7.5, skin: 'graphite'},
  {id: 'orange', brand: 'Orange', model: 'Rockerverb', cab: 'celestion', trim: 2, skin: 'rust'},
  {id: 'laney', brand: 'Laney', model: 'GH100S', cab: 'celestion', trim: -2, skin: 'forest'},
  {id: 'mig50', brand: 'Sovtek', model: 'MIG50', cab: 'celestion', trim: 3.5, skin: 'olive'},
  {id: 'dumble', brand: 'Dumble', model: 'Overdrive Special', cab: 'celestion', trim: 0, skin: 'walnut'},
  {id: '5153', brand: 'EVH', model: '5150 III', cab: 'mesa', trim: -0.5, skin: 'ivory'},
  {id: 'jc', brand: 'Roland', model: 'JC-120', cab: 'eminence', trim: 0, skin: 'steel'},
];
export const ampById = id => AMPS.find(a => a.id === id);
