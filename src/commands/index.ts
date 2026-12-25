import createRegistry from '../shell/registry';
import files from './files';
import fun from './fun';
import info from './info';
import system from './system';
import terminal from './terminal';

export default createRegistry(
  {
    'About me': info,
    Session: terminal,
    Files: files,
    System: system,
    Extras: fun,
  },
  {
    ll: ['ls', '-la'],
    la: ['ls', '-a'],
    '..': ['cd', '..'],
  },
);
