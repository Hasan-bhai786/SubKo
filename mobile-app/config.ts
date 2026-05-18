// Platform-aware API URL
// Android emulator: 10.0.2.2 maps to host machine's localhost
// iOS simulator / web: localhost works directly
// Physical devices: replace with your machine's local IP (e.g., 'http://192.168.1.X:5000')
const isWeb = typeof document !== 'undefined';
export const API_URL: string = isWeb ? 'http://localhost:5000' : 'http://10.0.2.2:5000';
export const SUPABASE_URL: string = 'https://utcihkzlfrhppltrwiua.supabase.co';
export const SUPABASE_ANON_KEY: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV0Y2loa3psZnJocHBsdHJ3aXVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTIyMTIsImV4cCI6MjA5MDUyODIxMn0.1VARvG74oggHgot9nfZx7OHjxGVq079CNShXJmXhtDo';
