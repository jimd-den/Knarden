import * as Crypto from 'expo-crypto';

import type { IdGenerator } from '../../application/ports/system';

export const expoIds: IdGenerator = {
  newId: () => Crypto.randomUUID(),
};
