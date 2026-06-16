import { Platform, NativeModules } from 'react-native';

const isWeb = Platform.OS === 'web';

const getWebApiUrl = (): string => {
  if (!isWeb) {
    // 1. Try to parse from the loaded Metro bundler bundle URL
    const scriptURL = NativeModules.SourceCode?.scriptURL || '';
    const match = scriptURL.match(/http:\/\/([^:\/]+)/);
    if (match && match[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
      return `http://${match[1]}:5000`;
    }
    // 2. Direct exact PC local IP address on Wi-Fi (Jio/Airtel private hot-spots)
    // IMPORTANT: If you are building the APK for production, replace this with your actual hosted backend URL!
    // Example: return 'https://api.subko.app';
    if (!__DEV__) {
      // PRODUCTION URL PLACEHOLDER - Change this to your live server before deploying!
      return 'http://10.55.93.229:5000'; 
    }
    
    return 'http://10.55.93.229:5000';
  }
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  const port = window.location.port;

  // If served directly by the backend Express server on port 5000 or production port
  if (port === '5000' || !port) {
    return `${protocol}//${hostname}${port ? `:${port}` : ''}`;
  }
  // If served by Expo dev server (port 8081 / 19006 etc.), connect to host's port 5000
  return `${protocol}//${hostname}:5000`;
};

export const API_URL: string = getWebApiUrl();
export const SUPABASE_URL: string = 'https://utcihkzlfrhppltrwiua.supabase.co';
export const SUPABASE_ANON_KEY: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0Y2loa3psZnJocHBsdHJ3aXVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTIyMTIsImV4cCI6MjA5MDUyODIxMn0.1VARvG74oggHgot9nfZx7OHjxGVq079CNShXJmXhtDo';

