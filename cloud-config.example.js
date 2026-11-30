/* 공개 클라이언트에 전달하는 클라우드 설정의 예시를 제공한다. */

window.CBT_CLOUD_CONFIG = {
  enabled: true,
  supabaseUrl: 'https://YOUR_PROJECT.supabase.co',
  supabaseAnonKey: 'YOUR_PUBLIC_ANON_KEY',
  // Optional NestJS base for question banks, 3D assets and authenticated learning sync.
  // serviceApiUrl: "http://127.0.0.1:4331/api",
  analyticsFunction: 'cbt-analytics',
};
