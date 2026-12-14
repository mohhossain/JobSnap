import 'server-only';
import { parseServerEnv } from '@jobsnap/validation';
import { getPublicEnv } from './public';

export function getServerEnv() {
  return parseServerEnv({
    ...getPublicEnv(),
    supabaseSecretKey: process.env.SUPABASE_SECRET_KEY,
    r2AccountId: process.env.R2_ACCOUNT_ID,
    r2AccessKeyId: process.env.R2_ACCESS_KEY_ID,
    r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    r2Bucket: process.env.R2_BUCKET,
  });
}
