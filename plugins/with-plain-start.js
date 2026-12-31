const { withAndroidStyles } = require('expo/config-plugins');

/**
 * Al abrir, Android enseña el fondo de la ventana mientras carga la app. La plantilla de Expo pone ahí un dibujo
 * de ejemplo, estirado; aquí queda el color de fondo de la app (`backgroundColor` de app.json).
 */
module.exports = (config) =>
  withAndroidStyles(config, (c) => {
    const splash = c.modResults.resources.style?.find((s) => s.$.name === 'Theme.App.SplashScreen');
    const background = splash?.item?.find((i) => i.$.name === 'android:windowBackground');
    // Si la plantilla cambia, mejor enterarse al compilar que volver a ver el dibujo.
    if (!background) throw new Error('with-plain-start: falta el fondo de Theme.App.SplashScreen');
    background._ = '@color/activityBackground';
    return c;
  });
