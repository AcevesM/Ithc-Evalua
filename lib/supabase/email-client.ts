import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

/**
 * Client used ONLY to send sign-up confirmation and magic-link emails.
 *
 * @supabase/ssr always uses the PKCE flow, whose email links only work in the same
 * browser that requested them (the code verifier lives there). Students often open the
 * email on their phone, so those links failed. With the implicit flow the link carries
 * the session in the URL fragment and /auth/confirm stores it — works on any device,
 * with Supabase's default email templates.
 */
export function getEmailAuthClient(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: {
        flowType: 'implicit',
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: 'itch-evalua-email-auth',
      },
    });
  }
  return client;
}
