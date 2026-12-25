import { useState, useSyncExternalStore } from 'react';
import commands from '../commands';
import { banner } from '../commands/info';
import profile from '../data/profile';
import createHome from '../filesystem/home';
import type { Switches } from '../shell/command';
import Session, { type Screen } from '../shell/session';

export function useShell(switches: Switches): [Session, Screen] {
  const [session] = useState(
    () =>
      new Session({ commands, fs: createHome(), user: profile.user, welcome: banner(switches) }),
  );
  return [session, useSyncExternalStore(session.subscribe, session.read)];
}
