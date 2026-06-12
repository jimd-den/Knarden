// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // eslint-config-expo already registers eslint-plugin-import.
    rules: {
      // Clean-architecture dependency rule:
      //   domain -> nothing; application -> domain;
      //   infrastructure/presentation -> application + domain;
      //   only composition wires infrastructure into presentation.
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/domain',
              from: ['./src/application', './src/infrastructure', './src/presentation', './src/app', './src/composition'],
              message: 'domain must not import from outer layers',
            },
            {
              target: './src/application',
              from: ['./src/infrastructure', './src/presentation', './src/app', './src/composition'],
              message: 'application may only import domain',
            },
            {
              target: './src/infrastructure',
              from: ['./src/presentation', './src/app'],
              message: 'infrastructure must not import presentation',
            },
            {
              target: ['./src/presentation', './src/app'],
              from: './src/infrastructure',
              message: 'presentation reaches infrastructure only through the composition root',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ['dist/*', 'node_modules/*'],
  },
]);
