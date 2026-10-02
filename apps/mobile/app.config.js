module.exports = ({ config }) => {
  const plugins = [...(config.plugins || [])];
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim();

  // Configure the native Google callback only after Firebase/OAuth account setup.
  if (iosUrlScheme) {
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme },
    ]);
  }

  return { ...config, plugins };
};
