// Ett spår är en lista över nivåer. skills: [] betyder att nivån inte är byggd än.
export const TRACKS = {
  hp: {
    name: 'Högskoleprovet',
    levels: [
      { name: 'Tal', about: 'Plus, minus, gånger, delat och räkneordning', skills: ['tal.addsub', 'tal.mult', 'tal.div', 'tal.order'] },
      { name: 'Bråk och decimaltal', about: 'Förkorta, jämföra, räkna och omvandla', skills: [] },
      { name: 'Procent', about: 'Andelar och förändringar', skills: [] },
      { name: 'Potenser och ekvationer', about: 'Negativa tal, potenser, rötter och ekvationer', skills: [] },
      { name: 'HP-utmaning', about: 'Överslag och jämförelser i provets tempo', skills: [] },
    ],
  },
};
