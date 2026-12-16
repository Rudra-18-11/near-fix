const ENV_META = {
  development: {
    name: 'NearFix Dev',
    scheme: 'nearfix-dev',
    packageSuffix: '.dev',
  },
  staging: {
    name: 'NearFix Staging',
    scheme: 'nearfix-staging',
    packageSuffix: '.staging',
  },
  production: {
    name: 'NearFix Customer',
    scheme: 'nearfix',
    packageSuffix: '',
  },
};

function resolveAppEnv() {
  const raw = String(
    process.env.APP_ENV || process.env.EXPO_PUBLIC_APP_ENV || 'development',
  )
    .trim()
    .toLowerCase();

  if (raw === 'prod' || raw === 'production') return 'production';
  if (raw === 'stage' || raw === 'staging' || raw === 'preview') return 'staging';
  return 'development';
}

module.exports = ({ config }) => {
  const appEnv = resolveAppEnv();
  const meta = ENV_META[appEnv];
  const basePackage = config.android?.package || 'com.nearfix.customer';
  const baseBundleId = config.ios?.bundleIdentifier || 'com.nearfix.customer';

  return {
    ...config,
    name: meta.name,
    scheme: meta.scheme,
    ios: {
      ...config.ios,
      bundleIdentifier: `${baseBundleId}${meta.packageSuffix}`,
    },
    android: {
      ...config.android,
      package: `${basePackage}${meta.packageSuffix}`,
    },
    extra: {
      ...(config.extra || {}),
      appEnv,
    },
  };
};
