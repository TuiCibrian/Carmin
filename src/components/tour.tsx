import { useIsFocused } from 'expo-router';
import { use, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Modal, ScrollView, View, type StyleProp, type ViewInstance, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useStore } from '../lib/store';
import { DECK } from '../lib/tarot';
import { ALL_TOURS, CARDS, TOURS, type CardId, type TourId } from '../lib/tour';
import { ArcanaCard, Portrait } from './card-art';
import { Float, Rise, Slam, Sway } from './effects';
import { MinorCard } from './minor-card';
import { FACE, GROUND, Shape } from './skin';
import { OnSurface, ScrollerContext, useTheme, type Scroller } from './theme';
import { Badge, Bar, Button, FitText, Slab, Txt } from './ui';

const SPOTS = new Map<string, { view: RefObject<ViewInstance | null>; scroller: RefObject<Scroller> | null }>();
/** Marca una parte de la pantalla para que el tutorial pueda señalarla. */
export function Spot({ id, style, children }: { id: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const view = useRef<ViewInstance>(null);
  const scroller = use(ScrollerContext);
  useEffect(() => {
    SPOTS.set(id, { view, scroller });
    return () => { SPOTS.delete(id); };
  }, [id, scroller]);
  return <View ref={view} collapsable={false} style={style}>{children}</View>;
}

type Box = { x: number; y: number; w: number; h: number };
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const measure = (view: ViewInstance) => new Promise<Box>((done) => view.measureInWindow((x, y, w, h) => done({ x, y, w, h })));

const ROW = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 } as const;
/** Dibujo de cada tarjeta. */
function Art({ card }: { card: CardId }) {
  const { theme, C, type } = useTheme();
  const { data } = useStore();
  const [a, b] = data.stats;
  const me = data.profile;
  switch (card) {
    case 'intro': return <Float delay={600}><Portrait name={me?.name ?? ''} photo={me?.photo} size={116} color={C.gold} /></Float>;
    case 'stats': return (
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        <View style={ROW}><Badge rank={1} color={a.color} label="Rango 1" /><Txt style={{ ...type(30), color: C.gold }}>››</Txt><Slam delay={500}><Badge rank={2} color={a.color} glow="on" label="Rango 2" /></Slam></View>
        <Bar value={0.7} color={a.color} /><Bar value={0.35} color={b.color} />
      </View>
    );
    case 'links': return (
      <View style={ROW}>
        <View style={{ width: 118, height: 134 }}><ArcanaCard arcana={DECK[17]} width={76} color={C.gold} /><View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name="Ana" size={66} color={C.gold} /></View></View>
        <Txt style={{ ...type(34), color: C.gold }}>★★★</Txt>
      </View>
    );
    case 'arcana': return (
      <View style={{ ...ROW, gap: 0 }}>
        {[<ArcanaCard key="a" arcana={DECK[0]} width={78} color={C.gold} />, <ArcanaCard key="b" arcana={DECK[18]} width={78} color={C.gold} reversed />, <MinorCard key="c" card="copas-3" width={66} />, <MinorCard key="d" card="espadas-14" width={66} />].map((view, i) => (
          <View key={i} style={{ marginLeft: i ? -14 : 0, transform: [{ rotate: `${(i - 1.5) * 6}deg` }, { translateY: i === 0 || i === 3 ? 8 : 0 }] }}>{view}</View>
        ))}
      </View>
    );
    case 'create': return (
      <View style={ROW}>
        {data.stats.slice(0, 3).map((s, i) => <Slam key={s.id} delay={200 + i * 160}><Badge rank={i + 1} color={s.color} label={s.name} /></Slam>)}
        <Sway to={{ s: 1.15 }} ms={1100}><Txt style={{ ...type(54), color: C.gold }}>+</Txt></Sway>
      </View>
    );
    case 'profile': return (
      <View style={{ ...ROW, gap: 10 }}>
        {[9, 11, 7, 18].map((n) => <ArcanaCard key={n} arcana={DECK[n]} width={66} color={n === 9 ? C.gold : theme.C.text} />)}
      </View>
    );
  }
}

/** Una tarjeta a pantalla completa. */
function FullCard({ card, children }: { card: CardId; children: ReactNode }) {
  const { theme, C, ui } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  // Sin aviso, en una pantalla pequeña el texto cortado parece terminado.
  const [size, setSize] = useState({ view: 0, text: 0, y: 0 });
  const more = size.view > 0 && size.text - size.view - size.y > 24;
  const Ground = GROUND[theme.id];
  const { title, points } = CARDS[card];
  return (
    <View style={{ flex: 1, backgroundColor: theme.ground }}>
      <Ground />
      <ScrollView
        onLayout={({ nativeEvent: { layout } }) => setSize((v) => ({ ...v, view: layout.height }))}
        onContentSizeChange={(_, text) => setSize((v) => ({ ...v, text }))}
        onScroll={({ nativeEvent: { contentOffset } }) => setSize((v) => ({ ...v, y: contentOffset.y }))}
        scrollEventThrottle={64}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: top + 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <Slam><Slab style={{ paddingVertical: 18, paddingHorizontal: 22, gap: 14, alignItems: 'center', minWidth: 270 }}>
          <View style={{ alignSelf: 'stretch', alignItems: 'center' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>{width > 0 && <FitText header text={title} width={width} max={38} color={C.gold} />}</View>
          <Art card={card} />
        </Slab></Slam>
        <Rise delay={220}>
          <Slab style={{ paddingVertical: 18, paddingHorizontal: 22, gap: 12 }}>
            {points.map((p) => <View key={p.head} style={{ gap: 2 }}><Txt kind="name" style={{ color: C.gold }}>{p.head}</Txt><Txt style={{ fontSize: 15, fontWeight: '500' }}>{p.text}</Txt></View>)}
          </Slab>
        </Rise>
      </ScrollView>
      {more && <OnSurface surface="ground"><Txt kind="dim" style={{ textAlign: 'center', paddingTop: 8 }}>▼ Desliza, hay más</Txt></OnSurface>}
      <View style={[ui.row, { justifyContent: 'center', padding: 14, paddingBottom: bottom + 14 }]}>{children}</View>
    </View>
  );
}

const PAD = 8;
/** Oscurece todo menos una parte, y la explica al lado. */
function Focus({ spot, title, text, onMissing, children }: { spot: string; title: string; text: string; onMissing: () => void; children: ReactNode }) {
  const { theme, C, ui } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [screen, setScreen] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const tall = screen?.h ?? 0;
  useEffect(() => {
    if (!tall) return;
    let alive = true;
    const find = async () => {
      const target = SPOTS.get(spot);
      const view = target?.view.current;
      if (!view) return onMissing();
      let at = await measure(view);
      const scroll = target.scroller?.current;
      // Deja sitio al globo: si lo señalado no cabe a la vista con él, se sube hasta arriba.
      if (scroll?.list && (at.y < top + PAD || at.y + at.h > tall - bottom - 290)) {
        scroll.list.scrollTo({ y: Math.max(0, scroll.y + at.y - top - 24), animated: false });
        await wait(160);
        at = await measure(view);
      }
      if (alive) setBox(at);
    };
    void find();
    return () => { alive = false; };
    // Solo al cambiar de foco: `onMissing` es nueva en cada dibujo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot, tall]);

  const hole = box && screen && (() => {
    const x = Math.max(3, box.x - PAD), y = Math.max(3, box.y - PAD);
    const w = Math.min(screen.w - 3, box.x + box.w + PAD) - x;
    return { x, y, w, h: Math.min(box.y + box.h + PAD, tall - 3, y + tall - 330) - y };
  })();
  const below = hole ? tall - bottom - hole.y - hole.h >= hole.y - top : true;
  return (
    <View style={{ flex: 1 }} onLayout={({ nativeEvent: { layout } }) => setScreen({ w: layout.width, h: layout.height })}>
      {screen && <Svg width={screen.w} height={tall} style={{ position: 'absolute' }}><Path fillRule="evenodd" fill="#000" fillOpacity={0.8} d={`M0 0H${screen.w}V${tall}H0Z${hole ? `M${hole.x} ${hole.y}v${hole.h}h${hole.w}v${-hole.h}Z` : ''}`} /></Svg>}
      {hole && (
        <>
          <Sway to={{ s: 1.02, o: 0.6 }} ms={900} style={{ position: 'absolute', left: hole.x, top: hole.y, width: hole.w, height: hole.h }}><Shape draw={FACE[theme.id].draw({ face: 'transparent', line: C.gold })} /></Sway>
          <View style={[{ position: 'absolute', left: 0, right: 0, paddingHorizontal: 16 }, below ? { top: hole.y + hole.h + 14 } : { bottom: tall - hole.y + 14 }]}>
            <Slam key={spot} duration={260}>
              <Slab edge={C.gold} style={[ui.card, { width: '100%', maxWidth: 440, alignSelf: 'center' }]}>
                <Txt kind="name" accessibilityLiveRegion="polite">{title}</Txt>
                <Txt style={{ fontWeight: '500' }}>{text}</Txt>
                {children}
              </Slab>
            </Slam>
          </View>
        </>
      )}
    </View>
  );
}

function Guide({ id }: { id: TourId }) {
  const { ui } = useTheme();
  const { update } = useStore();
  const steps = TOURS[id];
  const [at, setAt] = useState(0);
  // Da tiempo a que la pantalla termine de entrar y colocarse.
  const [ready, setReady] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setReady(true), 450); return () => clearTimeout(timer); }, []);
  const see = (seen: TourId[]) => update((d) => ({ ...d, tour: [...new Set([...(d.tour ?? []), ...seen])] }));
  const next = () => (at + 1 < steps.length ? setAt(at + 1) : see([id]));
  const step = steps[at];
  const first = id === 'stats' && at === 0;
  const dots = steps.length > 1 && <Txt accessibilityLabel={`Paso ${at + 1} de ${steps.length}`} kind="dim" style={{ letterSpacing: 4, fontSize: 12 }}>{steps.map((_, i) => (i === at ? '◆' : '◇')).join('')}</Txt>;
  const buttons = (
    <>
      <Button label={first ? 'Enséñame' : at + 1 < steps.length ? 'Siguiente' : 'Entendido'} onPress={next} />
      {first ? <Button quiet label="Sin tutorial" onPress={() => see(ALL_TOURS)} /> : at + 1 < steps.length && <Button quiet label="Saltar" onPress={() => see([id])} />}
    </>
  );
  return (
    <Modal visible={ready} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setAt(Math.max(0, at - 1))}>
      {'card' in step
        ? <FullCard key={step.card} card={step.card}>{buttons}{dots && <OnSurface surface="ground">{dots}</OnSurface>}</FullCard>
        : <Focus spot={step.spot} title={step.title} text={step.text} onMissing={next}><View style={ui.row}>{buttons}{dots}</View></Focus>}
    </Modal>
  );
}

/** Va al final de cada pantalla: la primera vez que se ve, la explica. */
export function Tour({ id }: { id: TourId }) {
  const focused = useIsFocused();
  const { data } = useStore();
  return focused && data.profile && !data.tour?.includes(id) ? <Guide id={id} /> : null;
}
