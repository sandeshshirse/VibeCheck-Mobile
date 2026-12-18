module.exports = ({ config }) => {
  const plugins = [...(config.plugins || [])];
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim();
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();

  // Native Google sign-in needs its config plugin in a development build.
  plugins.push(iosUrlScheme
    ? ['@react-native-google-signin/google-signin', { iosUrlScheme }]
    : '@react-native-google-signin/google-signin');

  // EAS file variables resolve to a temporary path on the build worker.
  // Keep the Firebase Android config out of source control and the upload archive.
  const android = { ...(config.android || {}) };
  if (googleServicesFile) android.googleServicesFile = googleServicesFile;

  const baseUrl = process.env.EXPO_WEB_BASE_URL?.trim();
  const experiments = { ...(config.experiments || {}) };
  if (baseUrl) experiments.baseUrl = baseUrl;

  return { ...config, android, experiments, plugins };
};
