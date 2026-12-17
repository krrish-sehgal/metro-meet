import { JoinCodeForm } from '@/components/JoinCodeForm';
import { Screen } from '@/components/Screen';
import s from './join.module.css';

export const metadata = { title: 'Join a game · Metro Meet' };

export default function JoinPage() {
  return (
    <Screen title="Join a game" back={{ label: 'Back to home', href: '/' }}>
      <p className={s.lead}>Type the 5-character code, or paste the invite link.</p>
      <JoinCodeForm autoFocus />
    </Screen>
  );
}
