import { useState, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Polygon } from 'react-native-svg';
import { FIRST_CAP, LAST_RANK, recap, titleFor, type Gain, type Goal, type LinkGain, type MinorGain, type Outcome, type RankUp as RankGain } from '../lib/game';
import { BASE_TITLES, LINK_RANK, linksByArcana, type Link, type LogEntry } from '../lib/model';
import { MINOR_LEVEL } from '../lib/minor';
import { burst } from '../lib/shapes';
import { dialogue, farewell, FINALE_VERSES, SELF, UNIVERSE, WORLD, type Finale } from '../lib/dialogues';
import { useStore } from '../lib/store';
import { DECK } from '../lib/tarot';
import { ArcanaCard, Portrait, UniverseCard } from './card-art';
import { Flash, Float, Flurry, Ring, Rise, Slam, Spark, Sway, useEntrance, useLoop } from './effects';
import { MinorCard } from './minor-card';
import { Oath } from './oath';
import { NameAllRanks } from './rank-names';
import { Scenery, SHOWS, type Show } from './shows';
import { SCENE } from './skin';
import { OnSurface, useTheme } from './theme';
import { Badge, Button, Collage, FitText, Plate, Slab, Txt } from './ui';

const WHITE = '#FFFFFF';

/** Una nota por cada punto de estadística; una estrella por cada punto de un Social Link. */
function Note({ index, color, symbol = '♪' }: { index: number; color: string; symbol?: string }) {
  const v = useEntrance(150 + index * 160);
  return (
    <Animated.Text style={{ color, fontSize: 40, lineHeight: 52, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }, { rotate: index % 2 ? '10deg' : '-10deg' }] }}>
      {symbol}
    </Animated.Text>
  );
}

function GainRow({ gain }: { gain: Gain }) {
  const { type } = useTheme();
  return (
    <View accessible accessibilityLabel={`${gain.stat.name}, ${gain.points} puntos`}>
      <Txt kind="name" style={{ ...type(26), color: gain.stat.color }}>{gain.stat.name}</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {Array.from({ length: gain.points }, (_, i) => <Note key={i} index={i} color={gain.stat.color} />)}
      </View>
    </View>
  );
}

/** Un arcano menor sube de nivel. Al último, su carta entra con una celebración pequeña, sin dejar el cuadro. */
function MinorUp({ gain: { minor, level } }: { gain: MinorGain }) {
  const { theme, C, type } = useTheme();
  const full = level === MINOR_LEVEL;
  return (
    <View style={full && { alignItems: 'center', gap: 8 }}>
      {full && (
        <Spark width={210} height={210} colors={[C.gold, theme.id === 'espinas' ? C.accent : WHITE]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <MinorCard card={minor.card} width={92} color={C.gold} />
            <View style={{ marginLeft: -26, marginBottom: -8 }}><Portrait name={minor.name} photo={minor.photo} size={62} color={C.gold} /></View>
          </View>
        </Spark>
      )}
      <Txt kind="name">{minor.name}</Txt>
      <Txt style={{ ...type(30), color: C.gold }}>Nivel {level}</Txt>
      <View accessible accessibilityLabel={`${level} estrellas`} style={{ flexDirection: 'row', gap: 10 }}>
        {Array.from({ length: level }, (_, i) => <Note key={i} index={i} color={C.gold} symbol="★" />)}
      </View>
    </View>
  );
}

/** Pantalla completa con su decorado y todo centrado. Si no cabe, se desplaza. */
function Stage({ show, bits, front, children }: { show: Show; /** Lo que vuela, por detrás de los textos. */ bits?: ReactNode; front?: ReactNode; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: SHOWS[theme.id][show].base, overflow: 'hidden' }}>
      <Scenery theme={theme.id} show={show} />
      {bits}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 18 }}>
            <OnSurface surface="card">{children}</OnSurface>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
      {front}
    </View>
  );
}

/** Título de una celebración, siempre sobre su rótulo para que se lea en cualquier decorado. */
function Banner({ text, max, color }: { text: string; max: number; color: string }) {
  const { width } = useWindowDimensions();
  const { C } = useTheme();
  return <Plate face={C.ink} style={{ paddingHorizontal: 34 }}><FitText header text={text} width={width - 116} max={max} color={color} /></Plate>;
}

/** El dibujo tras el rango. Las alas de Mariposa aletean y el dial de Sintonía gira; los demás van con el resto. */
function Emblem({ size, children }: { size: number; children: ReactNode }) {
  const { theme } = useTheme();
  const turn = useLoop(14000, 600);
  const art = <Svg width={size * 1.3} height={size * 1.3} viewBox="-60 -60 520 520">{children}</Svg>;
  if (theme.id === 'mariposa') return <Sway to={{ sx: 0.62 }} ms={1500} delay={700} style={{ position: 'absolute' }}>{art}</Sway>;
  return <Animated.View style={{ position: 'absolute', transform: [{ rotate: theme.id === 'sintonia' ? turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) : '0deg' }] }}>{art}</Animated.View>;
}

/** Una estadística sube de rango. */
function RankUp({ gain, onNext }: { gain: RankGain; onNext: () => void }) {
  const { data } = useStore();
  const { theme, C } = useTheme();
  const { width, height } = useWindowDimensions();
  // Los nombres pueden haber cambiado hace un momento, al abrirse los niveles extra.
  const stat = data.stats.find((s) => s.id === gain.stat.id) ?? gain.stat;
  const scene = SCENE[theme.id];
  const size = Math.min(width - 16, 380, height * 0.46);
  const inside = size * 0.68;
  const title = titleFor(stat, gain.after);
  const name = <FitText text={stat.name} width={inside} max={32} color={stat.color} />;
  return (
    <Stage
      show="statUp">
      <Slam delay={180}><Float delay={560}>
        <View style={{ width: size, height: scene.emblem ? size : size * 0.7, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          {scene.emblem && <Emblem size={size}>{scene.emblem()}</Emblem>}
          {scene.chip ? <Plate face={scene.chip}>{name}</Plate> : name}
          {theme.id === 'golpe' ? (
            <View accessible accessibilityRole="header" accessibilityLabel={`Rango ${gain.after}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, transform: [{ rotate: '-6deg' }] }}>
              <Collage text="Rango" size={size * 0.1} />
              <View style={{ width: size * 0.21, backgroundColor: C.accent, transform: [{ rotate: '5deg' }] }}><FitText text={String(gain.after)} width={size * 0.19} max={size * 0.18} color={C.text} /></View>
            </View>
          ) : (
            <FitText header text={`Rango ${gain.after}`} width={size * (theme.id === 'espinas' ? 0.64 : 0.78)} max={76} color={scene.text} />
          )}
        </View>
      </Float></Slam>
      <Rise delay={520}>
        <View style={{ backgroundColor: C.ink, paddingHorizontal: 12, paddingVertical: 3 }}><Text style={{ color: C.text, fontSize: 18, fontWeight: '700', textDecorationLine: 'line-through' }}>{titleFor(stat, gain.before)}</Text></View>
        <Plate face={theme.buttons.card.light.face} style={{ paddingHorizontal: 34, paddingVertical: 10 }}><FitText text={title} width={width - 124} max={42} color={C.ink} /></Plate>
        {theme.id === 'mariposa' && <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ marginTop: -12, opacity: 0.28, transform: [{ scaleY: -1 }] }}><FitText text={title} width={width - 124} max={42} color={C.text} /></View>}
        <View style={{ marginTop: 14 }}><Button light label="Continuar" onPress={onNext} /></View>
      </Rise>
    </Stage>
  );
}

/** Un peldaño de la escalera: salta a su sitio y se queda. */
function Rung({ rank, color, delay, size }: { rank: number; color: string; delay: number; size: number }) {
  const v = useEntrance(delay, 260);
  return <Animated.View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, size / 64] }) }] }}><Badge rank={rank} color={color} label={`Rango ${rank}`} /></Animated.View>;
}

/** Una estadística llega a su techo: sube la escalera entera, peldaño a peldaño, y se corona. */
function StatMax({ gain, onNext }: { gain: RankGain; onNext: () => void }) {
  const { data } = useStore();
  const { theme, C } = useTheme();
  const { width } = useWindowDimensions();
  const stat = data.stats.find((s) => s.id === gain.stat.id) ?? gain.stat;
  const top = gain.after;
  const step = top > FIRST_CAP ? 130 : 200;
  const end = 450 + top * step;
  const pulse = useLoop(1500, end);
  const size = Math.min(64, (width - 72) / 5);
  return (
    <Stage show="statMax" bits={<Flurry count={16} colors={[stat.color, C.gold, WHITE]} />} front={<><Flash delay={end} color={stat.color} /></>}>
      <Slam delay={60}><Banner text={stat.name} max={38} color={stat.color} /></Slam>
      <Slam delay={160}>
        <Slab style={{ width: size * 5 + 16, marginHorizontal: 0, paddingVertical: 12, paddingHorizontal: 8, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
          {Array.from({ length: top }, (_, i) => <Rung key={i} rank={i + 1} color={stat.color} delay={400 + i * step} size={size} />)}
        </Slab>
      </Slam>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Ring delay={end} color={C.gold} size={200} />
        <Slam delay={end}>
          <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] }) }] }}><Banner text={`Rango ${top}`} max={72} color={C.gold} /></Animated.View>
        </Slam>
      </View>
      <Rise delay={end + 280}>
        <Plate face={C.gold}><FitText text="★ Al máximo ★" width={width - 130} max={20} color="#1A1206" /></Plate>
        <Plate face={theme.buttons.card.light.face} style={{ paddingHorizontal: 34, paddingVertical: 10 }}><FitText text={titleFor(stat, top)} width={width - 124} max={38} color={C.ink} /></Plate>
        <View style={{ marginTop: 8 }}><Button light label="Continuar" onPress={onNext} /></View>
      </Rise>
    </Stage>
  );
}

/** Todas las estadísticas han llegado al 5: la estrella se abre en un sol y aparecen los niveles 6 a 10. */
function Unlock({ log, onNext }: { log: LogEntry[]; onNext: () => void }) {
  const { data } = useStore();
  const { theme, C, ui } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 40, 300, height * 0.36);
  const star = useEntrance(150, 420);
  const sun = useEntrance(1050, 700);
  const { days, count, favorite } = recap(log);
  const turn = useLoop(40000, 1800);
  const n = data.stats.length;
  return (
    <Stage
      show="unlock"
      bits={<Flurry count={14} colors={[...data.stats.map((s) => s.color), WHITE]} />} front={<><Flash delay={1050} /></>}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Ring delay={1050} color={WHITE} size={size * 0.8} />
        <Animated.View style={{ position: 'absolute', width: size, height: size, opacity: sun, transform: [{ scale: sun.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }, { rotate: sun.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) }] }}>
          <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><Svg width={size} height={size} viewBox="0 0 200 200"><Polygon points={burst(100, 100, n * 2, 62, 96, 78)} fill="#F28C00" stroke={WHITE} strokeWidth={3} strokeLinejoin="round" /></Svg></Animated.View>
        </Animated.View>
        <Animated.View style={{ position: 'absolute', width: size, height: size, opacity: star, transform: [{ scale: Animated.multiply(star, sun.interpolate({ inputRange: [0, 1], outputRange: [1, 0.72] })) }] }}>
          <Float delay={1800}><Svg width={size} height={size} viewBox="0 0 200 200"><Polygon points={burst(100, 100, n, 42, 92)} fill={theme.star.fill} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" /></Svg></Float>
        </Animated.View>
      </View>
      <Slam delay={1250} turn={-4}>
        <FitText header text="Despertar" width={width - 40} max={68} color="#1A1206" />
      </Slam>
      <Rise delay={1650}>
        <Slab style={ui.card}>
          <Txt kind="name">Se abren los niveles 6 a 10</Txt>
          <Txt>{days === 1 ? '1 día' : `${days} días`} de camino y {count} registros.</Txt>
          <Txt>Lo que más has hecho: {favorite}.</Txt>
          <Txt kind="dim">Lo que seguiste haciendo mientras esperabas también contaba.</Txt>
          <View style={ui.row}><Button label="Continuar" onPress={onNext} /></View>
        </Slab>
      </Rise>
    </Stage>
  );
}

/** Con los niveles 6 a 10 abiertos, toca ponerles nombre. */
function Naming({ onNext }: { onNext: () => void }) {
  const { theme, ui } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.ground }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.screen}>
            <NameAllRanks onDone={onNext} />
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const ORBIT = 10;
/** Una de las diez estrellas que coronan un vínculo completo. */
function OrbitStar({ i, radius, delay }: { i: number; radius: number; delay: number }) {
  const v = useEntrance(delay + i * 90, 360);
  const a = (2 * Math.PI * i) / ORBIT - Math.PI / 2;
  const go = (to: number) => v.interpolate({ inputRange: [0, 1], outputRange: [0, to] });
  return <Animated.Text style={{ position: 'absolute', color: '#FFC933', fontSize: 28, lineHeight: 36, opacity: v, transform: [{ translateX: go(Math.cos(a) * radius) }, { translateY: go(Math.sin(a) * radius) }] }}>★</Animated.Text>;
}
/** Las diez, girando despacio alrededor de la carta. */
function Crown({ radius, delay }: { radius: number; delay: number }) {
  const turn = useLoop(32000, delay + 1300);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
      {Array.from({ length: ORBIT }, (_, i) => <OrbitStar key={i} i={i} radius={radius} delay={delay} />)}
    </Animated.View>
  );
}

/** Un Social Link sube de rango: la carta cae y se da la vuelta. En el 10 gira más y se corona de estrellas. */
function LinkUp({ gain, story, onNext, onUndo }: { gain: LinkGain; story?: string; onNext: () => void; onUndo: () => void }) {
  const { data } = useStore();
  const { theme, C, ui } = useTheme();
  const { width } = useWindowDimensions();
  const { link, after } = gain;
  const full = after === LINK_RANK;
  const slam = useEntrance(120, 380);
  const flip = useEntrance(full ? 380 : 320, full ? 900 : 460, Easing.out(Easing.cubic));
  const arcana = data.arcana.find((a) => a.id === link.arcana);
  const color = full ? C.gold : C.text;
  // Medias vueltas: con un número impar se empieza viendo el reverso y se acaba en la carta.
  const turns = full ? 5 : 1;
  const steps = Array.from({ length: turns * 2 + 1 }, (_, i) => i / (turns * 2));
  const squeeze = flip.interpolate({ inputRange: steps, outputRange: steps.map((_, i) => (i % 2 ? 0.02 : 1)) });
  // El reverso se quita justo cuando la carta está de canto.
  const cuts = Array.from({ length: turns }, (_, i) => (i + 0.5) / turns);
  const backOpacity = flip.interpolate({ inputRange: [0, ...cuts.flatMap((c) => [c - 0.001, c + 0.001]), 1], outputRange: [1, ...cuts.flatMap((_, i) => (i % 2 ? [0, 1] : [1, 0])), 0] });
  const reveal = full ? 1500 : 620;
  return (
    <Stage
      show={full ? 'linkMax' : 'linkUp'}
      bits={full && <Flurry count={18} colors={[C.gold, WHITE]} />} front={full && <><Flash delay={1200} color={C.gold} /></>}>
      <Float delay={reveal}><Animated.View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: full ? 34 : 0, marginBottom: full ? 44 : 0, opacity: slam, transform: [{ rotate: '-5deg' }, { scale: slam.interpolate({ inputRange: [0, 1], outputRange: [1.8, 1] }) }] }}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          {full && <Crown radius={Math.min(146, width / 2 - 49)} delay={900} />}
          <Animated.View style={{ transform: [{ scaleX: squeeze }] }}>
            {arcana && <ArcanaCard arcana={arcana} width={150} color={color} />}
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: backOpacity, backgroundColor: C.accent, borderWidth: 3, borderColor: color, borderRadius: theme.id === 'sintonia' ? 18 : 0, alignItems: 'center', justifyContent: 'center' }]}>
              <Svg width={110} height={110} viewBox="0 0 200 200"><Polygon points={burst(100, 100, 10, 48, 96, 72)} fill={C.ink} /><Polygon points={burst(100, 100, 5, 22, 52)} fill={C.gold} /></Svg>
            </Animated.View>
          </Animated.View>
        </View>
        <View style={{ marginLeft: -36, marginBottom: -12 }}><Portrait name={link.name} photo={link.photo} size={110} color={color} /></View>
      </Animated.View></Float>
      <Plate face={C.ink}><FitText text={link.name} width={width - 110} max={30} color={color} /></Plate>
      <Slam delay={full ? 1200 : 480}><Banner text={full ? `Rango ${after} MAX` : `Rango ${after}`} max={56} color={color} /></Slam>
      <Rise delay={reveal}>
        {(full || !!story) && (
          <Slab style={ui.card}>
            {full && <Txt style={{ textAlign: 'center' }}>Vínculo completo. {arcana && farewell(arcana)}</Txt>}
            {!!story && <Txt style={{ textAlign: 'center' }}>«{story}»</Txt>}
          </Slab>
        )}
        <View style={[ui.row, { justifyContent: 'center' }]}>
          <Button light label="Continuar" onPress={onNext} />
          <Button quiet label="Deshacer" onPress={onUndo} />
        </View>
      </Rise>
    </Stage>
  );
}

/** Vuela desde fuera hasta su sitio en un círculo. */
function Fly({ i, count, radius, delay, children }: { i: number; count: number; radius: number; delay: number; children: ReactNode }) {
  const v = useEntrance(delay + i * Math.min(140, 1100 / count), 480);
  const a = (2 * Math.PI * i) / count - Math.PI / 2;
  const go = (k: number) => v.interpolate({ inputRange: [0, 1], outputRange: [k * radius * 3.4, k * radius] });
  return <Animated.View style={{ position: 'absolute', opacity: v, transform: [{ translateX: go(Math.cos(a)) }, { translateY: go(Math.sin(a)) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [2, 1] }) }] }}>{children}</Animated.View>;
}

/** Lo común a las tres metas: el título, el texto y el botón. */
function GoalText({ delay, title, max, text, onNext }: { delay: number; title: string; max: number; text: string; onNext: () => void }) {
  const { C, ui } = useTheme();
  return (
    <>
      <Slam delay={delay} turn={-3}><Banner text={title} max={max} color={C.gold} /></Slam>
      <Rise delay={delay + 350}>
        <Slab style={ui.card}><Txt style={{ textAlign: 'center' }}>{text}</Txt></Slab>
        <Button light label="Continuar" onPress={onNext} />
      </Rise>
    </>
  );
}

/** Todas las estadísticas al 10: cada una es un astro y entre todas dibujan una constelación. */
function AllStats({ onNext }: { onNext: () => void }) {
  const { data } = useStore();
  const { theme, C } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 24, 350, height * 0.44);
  const n = data.stats.length;
  const boom = 700 + n * 160;
  const net = useEntrance(boom, 500);
  const sun = useEntrance(boom + 350, 600);
  const turn = useLoop(60000, boom + 900);
  const at = (i: number) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [100 + Math.cos(a) * 78, 100 + Math.sin(a) * 78]; };
  // Cada astro se une con todos los demás.
  const web = data.stats.flatMap((_, i) => data.stats.slice(i + 1).map((__, k) => `M${at(i).join(' ')}L${at(i + k + 1).join(' ')}`)).join('');
  return (
    <Stage show="stats" bits={<Flurry count={20} colors={[C.gold, WHITE, ...data.stats.map((s) => s.color)]} />} front={<><Flash delay={boom + 350} color={C.gold} /></>}>
      <View accessible accessibilityLabel={data.stats.map((s) => s.name).join(', ')} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: net, transform: [{ scale: net }] }]}><Svg width={size} height={size} viewBox="0 0 200 200"><Path d={web} stroke={WHITE} strokeWidth={1.5} /></Svg></Animated.View>
        <Animated.View style={{ position: 'absolute', opacity: sun, transform: [{ scale: sun }, { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Svg width={size * 0.52} height={size * 0.52} viewBox="0 0 200 200"><Polygon points={burst(100, 100, n * 2, 62, 97, 78)} fill={theme.star.sun} stroke={WHITE} strokeWidth={4} strokeLinejoin="round" /></Svg>
        </Animated.View>
        {data.stats.map((s, i) => (
          <Fly key={s.id} i={i} count={n} radius={size * 0.39} delay={400}><View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: s.color, borderWidth: 3, borderColor: WHITE }} /></Fly>
        ))}
      </View>
      <GoalText delay={boom + 500} title="Transformado" max={64} text={`Tus ${n} estadísticas han llegado al rango\u00a010.`} onNext={onNext} />
    </Stage>
  );
}

/** Una carta que se reparte desde el mazo y se da la vuelta al caer. */
function Dealt({ i, count, dx, dy, width, link }: { i: number; count: number; dx: number; dy: number; width: number; link: Link }) {
  const { data } = useStore();
  const { theme, C } = useTheme();
  const v = useEntrance(250 + i * Math.min(170, 1600 / count), 520, Easing.out(Easing.cubic));
  const arcana = data.arcana.find((a) => a.id === link.arcana);
  if (!arcana) return null;
  return (
    <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 1, 1] }), transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['160deg', `${((i * 37) % 9) - 4}deg`] }) }, { scaleX: v.interpolate({ inputRange: [0, 0.6, 0.8, 1], outputRange: [1, 1, 0.03, 1] }) }] }}>
      <Float delay={1900 + i * 130}><ArcanaCard arcana={arcana} width={width} color={C.gold} /></Float>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.accent, borderWidth: 3, borderColor: C.gold, borderRadius: theme.id === 'sintonia' ? width * 0.12 : 0, opacity: v.interpolate({ inputRange: [0, 0.8, 0.801, 1], outputRange: [1, 1, 0, 0] }) }]} />
    </Animated.View>
  );
}

/** Todos los Social Links al 10: se reparten sus cartas sobre la mesa y quedan todas a la vista. */
function AllLinks({ onNext }: { onNext: () => void }) {
  const { data } = useStore();
  const { C } = useTheme();
  const { width, height } = useWindowDimensions();
  const cards = linksByArcana(data).slice(0, 24);
  const n = cards.length;
  const across = n <= 4 ? Math.min(n, 2) : n <= 9 ? 3 : n <= 16 ? 4 : 6;
  const rows = Math.ceil(n / across);
  const space = Math.min(width - 40, 340);
  // La carta mide de alto unas 1,75 veces su ancho.
  const w = Math.min(110, space / across - 10, (height * 0.46) / rows / 1.75 - 8);
  const boom = 900 + Math.min(n * 170, 1600);
  return (
    <Stage show="links" bits={<Flurry count={16} colors={[C.gold, WHITE]} />} front={<><Flash delay={boom} color={C.gold} /></>}>
      <View accessible accessibilityLabel={cards.map((k) => k.name).join(', ')} style={{ width: across * (w + 10), flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {cards.map((k, i) => <Dealt key={k.id} i={i} count={n} width={w} link={k} dx={((across - 1) / 2 - (i % across)) * (w + 8)} dy={height * 0.6} />)}
      </View>
      <GoalText delay={boom} title="Entregado" max={64} text={`Tus ${data.links.length} Social Links están al rango\u00a010. Nadie se queda atrás.`} onNext={onNext} />
    </Stage>
  );
}

/** Todo al 10: estadísticas y cartas giran en dos órbitas alrededor del mismo sol. */
function Everything({ entry, onNext }: { entry: LogEntry; onNext: () => void }) {
  const { data } = useStore();
  const { theme, C } = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 24, 370, height * 0.46);
  const cards = linksByArcana(data).slice(0, 24);
  const turn = useLoop(36000);
  const spin = (sign: 1 | -1) => turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${sign * 360}deg`] });
  const outer = size * 0.39;
  const card = Math.max(22, Math.min(58, ((2 * Math.PI * outer) / cards.length) * 0.62));
  const { days, count } = recap([entry, ...data.log.filter((l) => l.id !== entry.id)]);
  const boom = 2300;
  const sun = useEntrance(boom, 700);
  const orbit = [StyleSheet.absoluteFill, { alignItems: 'center' as const, justifyContent: 'center' as const }];
  return (
    <Stage show="all" bits={<Flurry count={30} colors={[C.gold, WHITE, ...data.stats.map((s) => s.color)]} />} front={<><Flash delay={boom} color={C.gold} /><Flash delay={boom + 500} /></>}>
      <View accessible accessibilityLabel={[...data.stats, ...cards].map((s) => s.name).join(', ')} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Ring delay={boom} color={C.gold} size={size * 0.7} />
        <Ring delay={boom + 500} color={WHITE} size={size * 0.7} />
        <Animated.View style={{ position: 'absolute', opacity: sun, transform: [{ scale: sun.interpolate({ inputRange: [0, 1], outputRange: [6, 1] }) }, { rotate: spin(1) }] }}>
          <Svg width={size * 0.36} height={size * 0.36} viewBox="0 0 200 200"><Polygon points={burst(100, 100, 10, 62, 97, 78)} fill={theme.star.sun} stroke={WHITE} strokeWidth={5} strokeLinejoin="round" /><Polygon points={burst(100, 100, 5, 24, 54)} fill={C.ink} /></Svg>
        </Animated.View>
        <Animated.View style={[orbit, { transform: [{ rotate: spin(-1) }] }]}>
          {data.stats.map((s, i) => <Fly key={s.id} i={i} count={data.stats.length} radius={size * 0.225} delay={300}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: s.color, borderWidth: 3, borderColor: WHITE }} /></Fly>)}
        </Animated.View>
        <Animated.View style={[orbit, { transform: [{ rotate: spin(1) }] }]}>
          {cards.map((k, i) => {
            const arcana = data.arcana.find((a) => a.id === k.arcana);
            return arcana && <Fly key={k.id} i={i} count={cards.length} radius={outer} delay={900}><ArcanaCard arcana={arcana} width={card} color={C.gold} /></Fly>;
          })}
        </Animated.View>
      </View>
      <GoalText delay={boom + 300} title="Realizado" max={72} text={`${data.stats.length} estadísticas y ${cards.length === 1 ? '1 Social Link' : `${data.links.length} Social Links`}, todo al rango\u00a010. ${days === 1 ? '1 día' : `${days} días`} de camino y ${count} registros.`} onNext={onNext} />
    </Stage>
  );
}

const LIGHT = burst(100, 100, 16, 34, 99, 72, 0.5);
/** El Universo con la luz desbordando el hueco de la ilustración. */
function Shining({ width }: { width: number }) {
  const turn = useLoop(26000);
  const beat = useLoop(2400);
  const size = width * 2.7;
  const glow = beat.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.55, 0.9, 0.55] });
  const rotate = (sign: 1 | -1) => turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${sign * 360}deg`] });
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', opacity: glow, transform: [{ rotate: rotate(1) }] }}><Svg width={size} height={size} viewBox="0 0 200 200"><Polygon points={LIGHT} fill="#FFD75E" /></Svg></Animated.View>
      <UniverseCard width={width} />
      {/* Por delante del marco: la luz sale del hueco de la ilustración. */}
      <Animated.View style={{ position: 'absolute', pointerEvents: 'none', opacity: Animated.multiply(glow, 0.7), transform: [{ rotate: rotate(-1) }] }}><Svg width={size * 0.86} height={size * 0.86} viewBox="0 0 200 200"><Polygon points={LIGHT} fill="#FFF6D2" /></Svg></Animated.View>
      <Animated.View style={{ position: 'absolute', width: width * 0.72, height: width * 1.1, backgroundColor: WHITE, opacity: beat.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.45, 0] }), boxShadow: '0 0 40px 24px #FFF3C4' }} />
    </View>
  );
}

/** Uno de los números por los que pasa la subida del 1 al 10. */
function Tick({ n, delay, color }: { n: number; delay: number; color: string }) {
  const v = useEntrance(delay, 230, Easing.linear);
  const { type } = useTheme();
  return <Animated.Text style={[type(64, true), { position: 'absolute', color, opacity: v.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.7, 0.9] }) }] }]}>{n}</Animated.Text>;
}

/** La última carta es para ti: sube de golpe del 1 al 10 y se queda contigo. */
function FinaleScreen({ card, onNext }: { card: Finale; onNext: () => void }) {
  const { data } = useStore();
  const { C, ui } = useTheme();
  const { width, height } = useWindowDimensions();
  const rise = useEntrance(100, 900, Easing.out(Easing.cubic));
  const world = card === 'world';
  const arcana = data.arcana.find((a) => a.id === WORLD) ?? DECK[21];
  const w = Math.min(150, height * 0.18);
  const boom = 1200 + LINK_RANK * 170;
  return (
    <Stage show={card} bits={<Flurry count={24} colors={[C.gold, WHITE]} />} front={<><Flash delay={boom} color={world ? C.gold : WHITE} /></>}>
      <View style={{ marginTop: 40, marginBottom: 46, alignItems: 'center', justifyContent: 'center' }}>
        <Ring delay={boom} color={C.gold} size={w * 1.7} />
        {world && <Crown radius={Math.min(w * 1.06, width / 2 - 24)} delay={boom} />}
        <Animated.View style={{ opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [height * 0.4, 0] }) }, { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }] }}>
          <Float delay={boom}>{world ? <ArcanaCard arcana={arcana} width={w} color={C.gold} /> : <Shining width={w} />}
            <View style={{ position: 'absolute', right: -w * 0.3, bottom: -w * 0.14 }}><Portrait name={data.profile?.name ?? SELF} photo={data.profile?.photo} size={w * 0.62} color={C.gold} /></View>
          </Float>
        </Animated.View>
      </View>
      <Slam delay={700}><Plate face={C.ink}><FitText text={`${SELF} · ${world ? arcana.name : UNIVERSE.name}`} width={width - 110} max={28} color={C.gold} /></Plate></Slam>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        {Array.from({ length: LINK_RANK - 1 }, (_, i) => <Tick key={i} n={i + 1} delay={1150 + i * 170} color={C.gold} />)}
        <Slam delay={boom}><Banner text={`Rango ${LINK_RANK} MAX`} max={60} color={C.gold} /></Slam>
      </View>
      <Rise delay={boom + 350}>
        <Slab style={ui.card}><Txt style={{ textAlign: 'center' }}>{world ? 'El Mundo es tuyo. Todo lo que has hecho te trajo hasta aquí.' : 'El Universo es tuyo. No tiene final, y tú tampoco.'}</Txt></Slab>
        <Button light label="Continuar" onPress={onNext} />
      </Rise>
    </Stage>
  );
}

/** Los puntos ganados y, a pantalla completa, cada cosa que provocan: subidas, desbloqueo y metas cumplidas. */
export function Celebration({ outcome, log, onUndo, onClose }: { outcome: Outcome; log: LogEntry[]; onUndo: () => void; onClose: () => void }) {
  const { entry, gains, rankUps, unlocked, link, minor, cap, goals } = outcome;
  const { theme, ui, C } = useTheme();
  // Un avance no da puntos: va directo a su pantalla.
  const [step, setStep] = useState(entry.up ? 1 : 0);
  // Las de fábrica ya traen sus diez nombres. Se decide al abrir: nombrarlas no debe mover las pantallas.
  const { data } = useStore();
  const [naming] = useState(() => unlocked && data.stats.some((s) => s.ranks.length === BASE_TITLES));
  // El arcano habla solo cuando su vínculo se completa.
  const arcana = entry.up && link && link.before < LINK_RANK && link.after === LINK_RANK ? data.arcana.find((a) => a.id === link.link.arcana) : undefined;
  // Fijo mientras esté a la vista: si cambiara en cada dibujo, el mensaje volvería a esperar.
  const [oath] = useState(() => (arcana && link ? dialogue(arcana, link.link.name, theme.id) : []));
  const { finale } = entry;
  // El rango 5 que abre el resto va antes del desbloqueo; los que suben gracias a él, después.
  const opener = unlocked ? rankUps.filter((r) => r.before < FIRST_CAP).map((r) => ({ ...r, after: Math.min(r.after, FIRST_CAP) })) : rankUps;
  const later = unlocked ? rankUps.filter((r) => r.after > FIRST_CAP).map((r) => ({ ...r, before: FIRST_CAP })) : [];
  const screens: (RankGain | 'unlock' | 'names' | 'talk' | 'link' | 'gift' | 'finale' | { goal: Goal })[] = [...(arcana ? (['talk'] as const) : []), ...(entry.up ? (['link'] as const) : []), ...opener, ...(unlocked ? (['unlock'] as const) : []), ...(naming ? (['names'] as const) : []), ...later, ...goals.map((goal) => ({ goal })), ...(finale ? (['gift', 'finale'] as const) : [])];
  const next = () => (step < screens.length ? setStep(step + 1) : onClose());
  const screen = screens[step - 1];
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={screen === 'talk' || screen === 'gift' ? undefined : next}>
      {step === 0 ? (
        <ScrollView style={{ flex: 1, backgroundColor: '#000D' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingVertical: 40 }}>
          <Slab style={{ padding: 26, gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Txt>{entry.name}</Txt>
            {link && (
              <View accessible accessibilityLabel={`${link.link.name}, ${link.affinity === 1 ? '1 estrella' : `${link.affinity} estrellas`}`}>
                <Txt kind="name">{link.link.name}</Txt>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {Array.from({ length: link.affinity }, (_, i) => <Note key={i} index={i} color={C.gold} symbol="★" />)}
                </View>
              </View>
            )}
            {minor && <MinorUp gain={minor} />}
            {gains.map((g) => <GainRow key={g.stat.id} gain={g} />)}
            {entry.bonus && <Txt kind="dim">Incluye +1 por la stat de la semana.</Txt>}
            <View style={ui.row}>
              <Button label="Continuar" onPress={next} />
              <Button quiet label="Deshacer" onPress={onUndo} />
            </View>
          </Slab>
        </ScrollView>
      ) : (
        screen === 'link' ? <LinkUp gain={link!} story={entry.memory} onNext={next} onUndo={onUndo} />
        : screen === 'talk' ? <Oath key={step} dim verses={oath} onNext={next} />
        : screen === 'gift' ? <Oath key={step} verses={FINALE_VERSES[finale!]} onNext={next} />
        : screen === 'finale' ? <FinaleScreen key={step} card={finale!} onNext={next} />
        : screen === 'unlock' ? <Unlock key={step} log={log} onNext={next} />
        : screen === 'names' ? <Naming onNext={next} />
        : 'goal' in screen ? (screen.goal === 'stats' ? <AllStats key={step} onNext={next} /> : screen.goal === 'links' ? <AllLinks key={step} onNext={next} /> : <Everything key={step} entry={entry} onNext={next} />)
        : screen.after === LAST_RANK || (cap === FIRST_CAP && screen.after === FIRST_CAP) ? <StatMax key={step} gain={screen} onNext={next} />
        : <RankUp key={step} gain={screen} onNext={next} />
      )}
    </Modal>
  );
}
