// C · Visits page: filters and live refresh every 5 s.
import { mountLayout, h, loading, errorBox } from '/shared/layout.js';
import * as model from './visits.model.js';
import * as view from './visits.view.js';

const { main } = mountLayout({ page: 'visits', title: 'Visites', subtitle: 'Entrées, sorties facturées et refus enregistrés par la borne.' });
const state = { status: '', uid: new URLSearchParams(location.search).get('uid') || '', live: true };
const stats = h('div');
const content = h('div');
let timer;

main.append(stats,
  view.toolbar({ ...state,
    onFilter: (s) => { state.status = s; load(true); },
    onSearch: (u) => { state.uid = u.trim(); load(true); },
    onLive: (on) => { state.live = on; schedule(); } }),
  content);

async function load(showSpinner = false) {
  if (showSpinner) content.replaceChildren(loading());
  try {
    const visits = await model.listVisits(state);
    stats.replaceChildren(view.summary(visits));
    content.replaceChildren(view.visitsTable(visits));
  } catch (err) {
    content.replaceChildren(errorBox(err, () => load(true)));
  }
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (state.live) timer = setTimeout(load, 5000);
}

load(true);
