// Builds SmartParking-demo.postman_collection.json (no secret inside).
// With SIM_KEY set, also writes SmartParking-demo.local.postman_collection.json with the key
// filled in: that one is ignored by git, import it in Postman and press Send.
const fs = require('fs');
const path = require('path');

const js = (s) => s.trim().split('\n').map((l) => l.trim());
const ok = (code = 200) => `pm.test('HTTP ${code}', () => pm.response.to.have.status(${code}));\nconst d = pm.response.json();`;

function req(name, method, route, { auth, body, test = ok(), description } = {}) {
  const header = [];
  if (auth === 'sim') header.push({ key: 'x-sim-key', value: '{{simKey}}' });
  if (auth === 'phone') header.push({ key: 'X-Session-Id', value: '{{sessionId}}' });
  if (auth === 'admin') header.push({ key: 'Authorization', value: 'Bearer {{adminToken}}' });
  const request = { method, header, url: `{{baseUrl}}${route}`, description };
  if (body) {
    header.push({ key: 'Content-Type', value: 'application/json' });
    request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  }
  return { name, request, event: [{ listen: 'test', script: { type: 'text/javascript', exec: js(test) } }] };
}
const keep = (key, expr) => `pm.collectionVariables.set('${key}', ${expr});`;

const phone = [
  req('Session - entrer le code (comme sur le téléphone)', 'POST', '/api/login', {
    body: { code: '{{code}}' }, test: `${ok()}\n${keep('sessionId', 'd.sessionId')}`,
    description: 'Inutile si le code a été tapé sur le vrai téléphone : un code ne sert qu\'une fois.' }),
  req('Session - choisir 1 h', 'POST', '/api/session/plan', { auth: 'phone', body: { minutes: 60 } }),
  req('Session - voir', 'GET', '/api/session', { auth: 'phone' }),
  req('Session - recharger 10 DT (simulé)', 'POST', '/api/recharge', { auth: 'phone', body: { montant: 10 } }),
  req('Session - quitter le parking', 'POST', '/api/sortie', { auth: 'phone', body: {},
    test: `${ok()}\npm.test('la barrière de sortie s\\'ouvre', () => pm.expect(d.barriere).to.eql('ouverture'));` }),
];

const collection = {
  info: {
    name: 'Smart Parking - démo (scan, téléphone, dashboard)',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    description: 'Joue la borne ESP32 sans le matériel. Commencer par « 1. SCANNER LA CARTE », puis taper le code dans l\'app mobile.',
  },
  variable: [
    { key: 'baseUrl', value: 'https://smartparking.reinersbot.space' },
    { key: 'simKey', value: '' },
    { key: 'adminUser', value: 'reiner' },
    { key: 'adminPassword', value: '' },
    { key: 'code', value: '' }, { key: 'sessionId', value: '' }, { key: 'adminToken', value: '' },
  ],
  item: [
    { name: 'A. Démo avec le vrai téléphone', item: [
      req('0. Remettre la carte démo à zéro (20 DT)', 'POST', '/api/sim/reset', { auth: 'sim' }),
      req('1. SCANNER LA CARTE (donne le code)', 'POST', '/api/sim/scan', { auth: 'sim', body: {},
        test: `${ok()}\npm.test(d.action === 'ENTRY' ? 'CODE : ' + d.code : d.message, () => pm.expect(d.allow).to.eql(true));\nif (d.code) ${keep('code', 'd.code')}`,
        description: '1er envoi = entrée et code à 6 chiffres (valable 2 min). 2e envoi = sortie facturée. Autre carte : { "uid": "B2:4D:9F:0B" }.' }),
      req('2. La voiture se gare en place 1', 'POST', '/api/sim/slots', { auth: 'sim', body: { place1: true } }),
      req('3. Il pleut', 'POST', '/api/sim/slots', { auth: 'sim', body: { rain: true } }),
      req('4. Il ne pleut plus', 'POST', '/api/sim/slots', { auth: 'sim', body: { rain: false } }),
      req('5. La voiture quitte la place 1', 'POST', '/api/sim/slots', { auth: 'sim', body: { place1: false } }),
      req('6. SCANNER ENCORE (sortie, si pas déjà quitté sur le téléphone)', 'POST', '/api/sim/scan', { auth: 'sim', body: {} }),
    ] },
    { name: 'B. Même parcours sans téléphone', item: [
      req('Remettre à zéro', 'POST', '/api/sim/reset', { auth: 'sim' }),
      req('Scanner la carte', 'POST', '/api/sim/scan', { auth: 'sim', body: {},
        test: `${ok()}\npm.test('entrée avec code', () => pm.expect(d.code).to.match(/^\\d{6}$/));\n${keep('code', 'd.code')}` }),
      ...phone,
    ] },
    { name: 'C. Ce que voit le dashboard', item: [
      req('Dernière carte scannée', 'GET', '/api/status', {
        test: `${ok()}\npm.test('dernière carte : ' + d.cardReads[0].uid, () => pm.expect(d.cardReads[0].uid).to.eql('04:5A:C3:7E'));` }),
      req('État du parking', 'GET', '/api/etat'),
      req('État du simulateur', 'GET', '/api/sim', { auth: 'sim' }),
    ] },
    { name: 'D. Modifier la carte (mot de passe admin requis)', item: [
      req('Connexion admin', 'POST', '/api/login', { body: { username: '{{adminUser}}', password: '{{adminPassword}}' },
        test: `${ok()}\n${keep('adminToken', 'd.token')}` }),
      req('Changer le nom et le solde', 'POST', '/api/cards/04:5A:C3:7E', { auth: 'admin', body: { owner: 'Nouveau nom', balance: 50 } }),
      req('Voir la carte', 'GET', '/api/cards', { auth: 'admin' }),
    ] },
    { name: 'E. Fin de démo', item: [
      req('Remettre à zéro', 'POST', '/api/sim/reset', { auth: 'sim' }),
      req('Arrêter le simulateur', 'POST', '/api/sim/stop', { auth: 'sim' }),
    ] },
  ],
};

const write = (name, data) => { fs.writeFileSync(path.join(__dirname, name), JSON.stringify(data, null, 2) + '\n'); console.log(name); };
write('SmartParking-demo.postman_collection.json', collection);
if (process.env.SIM_KEY) {
  const local = JSON.parse(JSON.stringify(collection));
  local.info.name += ' [clé incluse]';
  local.variable.find((v) => v.key === 'simKey').value = process.env.SIM_KEY;
  write('SmartParking-demo.local.postman_collection.json', local);
}
