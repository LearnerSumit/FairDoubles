import { KEEP_DAYS } from '../../shared/api';
import { Head } from '../ui';

export const Privacy = () => (
  <div class="app viewer">
    <Head title="Privacy">Short, because we keep very little.</Head>
    <main class="sheet prose">
      <h2>What is saved</h2>
      <p>Player names, matches, scores, times and the cost you enter. First names or nicknames are enough. There are no accounts, no tracking and no ads.</p>
      <h2>Where it is saved</h2>
      <p>On the organiser's phone, and on our server once round 1 starts, so the shared link can work. Cloudflare runs that server and handles the connection, including your IP address. Your own phone remembers which player you are.</p>
      <h2>Who can see it</h2>
      <p>Anyone who has the session's link. Only the organiser can change it.</p>
      <h2>When it is deleted</h2>
      <p>The server deletes a session {KEEP_DAYS} days after its last change. To clear what your phone remembers, delete this site's data in your browser settings.</p>
      <a class="mid" href="/">Plan your games</a>
    </main>
  </div>
);
