module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // drizzle's bundled migrations import raw .sql files as strings
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
