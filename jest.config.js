const rnPreset = require('react-native/jest-preset');

module.exports = {
  preset: 'react-native',
  transform: {
    ...rnPreset.transform,
    '^.+\\.(wav|mp3|m4a)$': require.resolve(
      'react-native/jest/assetFileTransformer.js',
    ),
  },
};
