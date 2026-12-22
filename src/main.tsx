import '@fontsource/bricolage-grotesque/latin-800.css';
import '@fontsource/instrument-sans/latin-500.css';
import '@fontsource/instrument-sans/latin-600.css';
import '@fontsource/instrument-sans/latin-700.css';
import './styles.css';
import { render } from 'preact';
import { ID } from '../shared/api';
import { Organiser } from './organiser';
import { Privacy } from './screens/privacy';
import { Viewer } from './screens/viewer';

const id = location.pathname.match(/^\/g\/([^/]+)\/?$/)?.[1];
render(
  id ? <Viewer id={ID.test(id) ? id : ''} /> : location.pathname.startsWith('/privacy') ? <Privacy /> : <Organiser />,
  document.getElementById('app')!,
);
