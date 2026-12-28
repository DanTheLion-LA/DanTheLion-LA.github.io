import { bedien } from './bediening.js';
const taal = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'nl', L = (nl, en) => taal === 'en' ? en : nl;
document.documentElement.lang = taal;
document.title = L('Verhalentafel, demo', 'Story table, demo');
document.querySelector('#uitleg').textContent = L('Alles blijft op uw eigen computer. Er wordt niets verstuurd, en het verdwijnt als u dit tabblad sluit.', 'Everything stays on your own computer. Nothing is sent, and it disappears when you close this tab.');
bedien(document.querySelector('#vt'), { taal, start: true });
