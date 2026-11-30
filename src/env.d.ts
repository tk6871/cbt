/* 웹 빌드 변수와 자산 가져오기에 필요한 TypeScript 선언을 공유한다. */

/// <reference types="vite/client" />

type CloudConfig = {
  enabled: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
  analyticsFunction?: string;
  reviewApiUrl?: string;
  serviceApiUrl?: string;
};

type AnalyticsResult = {
  qualificationKey?: string;
  qualification?: string;
  roundId?: string;
  title?: string;
  mode?: string;
  score: number;
  correct: number;
  total: number;
  unanswered: number;
  durationSeconds?: number;
  subjects?: Array<{
    subject: string;
    correct: number;
    total: number;
    score: number;
  }>;
};

interface Window {
  CBT_CLOUD_CONFIG?: CloudConfig;
  CBTAnalytics?: {
    trackAttempt: () => void;
    trackResult: (payload: AnalyticsResult) => void;
    trackNavigation: (view: string) => void;
    consent: () => string;
    revokeConsent: () => void;
  };
}
