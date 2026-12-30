import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 콘솔에 등록할 앱 이름(영문)과 반드시 같아야 해요. 등록한 뒤에는 바꿀 수 없어요.
  appName: 'moni-econ',
  permissions: [],
  navigationBar: { withBackButton: true, withTitle: true, theme: 'light' },
  webView: { bounces: false, pullToRefreshEnabled: false, overScrollMode: 'never' },
  webBundleDir: 'dist',
});
