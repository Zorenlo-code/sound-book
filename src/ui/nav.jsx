// The side menu: a strip of masking tape with pencil-drawn icons. Unfolded, a wider scrap is stuck beside it with the names.
import {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import stripPaper from '../../assets/carnet/menu-strip.webp';
import flapPaper from '../../assets/carnet/menu-flap.webp';
import barPaper from '../../assets/carnet/menu-bar.webp';
import chevron from '../../assets/carnet/ico-chevron.webp';
import sons from '../../assets/carnet/ico-note.webp';
import pedales from '../../assets/carnet/ico-pedales.webp';
import boucles from '../../assets/carnet/ico-boucles.webp';
import carte from '../../assets/carnet/ico-carte.webp';
import rec from '../../assets/carnet/ico-rec.webp';
import play from '../../assets/carnet/ico-play.webp';
import stop from '../../assets/carnet/ico-stop.webp';
import accordeur from '../../assets/carnet/ico-accordeur.webp';
import reglages from '../../assets/carnet/ico-reglages.webp';
import power from '../../assets/carnet/ico-power.webp';

for (const [name, url] of [['strip', stripPaper], ['flap', flapPaper], ['bar', barPaper], ['ico-power', power]])
  document.documentElement.style.setProperty('--' + name, `url(${url})`);

const load = () => { try { return localStorage.getItem('sg.side'); } catch { return null; } };
const save = v => { try { localStorage.setItem('sg.side', v); } catch { /* storage unavailable */ } };

function Sidebar() {
  const [view, setView] = useState('sons');
  const [open, setOpen] = useState(() => load() === 'open');
  const [t, setT] = useState({count: '—', recording: false, running: false, filled: 0});

  useEffect(() => { document.body.dataset.view = view; scrollTo({top: 0}); }, [view]);
  useEffect(() => { document.body.dataset.side = open ? 'open' : 'closed'; save(open ? 'open' : 'closed'); }, [open]);
  useEffect(() => {
    const onStatus = e => setT(e.detail);
    addEventListener('sg:status', onStatus);
    return () => removeEventListener('sg:status', onStatus);
  }, []);

  const item = (id, label, icon, {badge, ...props} = {}) => (
    <button type="button" className="item" data-item={id} aria-label={label} title={open ? undefined : label} {...props}>
      <img src={icon} alt="" draggable="false" />
      <span className="label">{label}</span>
      {badge ? <em className="badge-count">{badge}</em> : null}
    </button>
  );
  const page = (id, label, icon) => item(id, label, icon, {onClick: () => setView(id), 'data-tab': id,
    'aria-current': view === id ? 'page' : undefined, badge: id === 'boucles' ? t.filled : 0});
  const click = id => () => document.getElementById(id).click();

  return (
    <>
      <div className="strip" aria-hidden="true" />
      <div className="flap" aria-hidden="true" />
      {item('chevron', open ? 'Replier le menu' : 'Déplier le menu', chevron, {onClick: () => setOpen(!open), 'aria-expanded': open})}
      <nav>
        {item('sons', 'Les sons', sons, {onClick: () => { setView('sons'); dispatchEvent(new Event('sg:home')); }, 'data-tab': 'sons',
          'aria-current': view === 'sons' ? 'page' : undefined})}
        {item('carte', 'Carte pop-up', carte, {onClick: () => { setView('carte'); dispatchEvent(new Event('sg:carte')); }, 'data-tab': 'carte',
          'aria-current': view === 'carte' ? 'page' : undefined})}
        {page('pedales', 'Pédalier', pedales)}
        {page('boucles', 'Boucles', boucles)}
        {page('accordeur', 'Accordeur', accordeur)}
        {/* The loop's counter is not a button: it shows only during the count-in and while a loop runs. */}
        <div className="item" data-item="count" hidden={t.count === '—'}>
          <output>{t.count}</output>
          <span className="label">Mesure · temps</span>
        </div>
        {item('rec', 'Enregistrer', rec, {onClick: click('rec'), 'data-rec': t.recording || undefined})}
        {item('play', 'Lire', play, {onClick: click('play'), 'data-live': (t.running && !t.recording) || undefined})}
        {item('stop', 'Stop', stop, {onClick: click('stop')})}
        {page('reglages', 'Réglages', reglages)}
      </nav>
    </>
  );
}

createRoot(document.getElementById('nav-root')).render(<Sidebar />);
