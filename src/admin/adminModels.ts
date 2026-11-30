/* 관리 화면에서 사용하는 서버 응답과 화면 모델 형식을 정의한다. */

export interface LoginModel {
  busy: boolean;
  error: string;
  submit: (name: string, password: string) => void;
}

export interface ReviewAccess {
  url: string;
  token: () => Promise<string>;
}
