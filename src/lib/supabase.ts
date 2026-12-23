import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { config } from './config';
import { sessionStorage } from './secure-storage';

/**
 * Used for sign-in only: same accounts as the website. All business data goes through the
 * website's mobile API (src/lib/api.ts), which applies the same rules as the website.
 */
export const supabase = createClient(config.supabaseUrl || 'https://invalid.local', config.supabasePublishableKey || 'missing', {
  auth: {
    storage: sessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Refresh the login only while the app is on screen (Supabase's guidance for React Native).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
