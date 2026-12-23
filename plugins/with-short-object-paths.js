const { withAppBuildGradle } = require('expo/config-plugins');

// En Windows las rutas de compilación nativa superan 260 caracteres; CMake las acorta con esta opción.
const LINE = 'externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=240" } }';

module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes(LINE))
      c.modResults.contents = c.modResults.contents.replace(/defaultConfig \{\r?\n/, (m) => `${m}        ${LINE}\n`);
    return c;
  });
