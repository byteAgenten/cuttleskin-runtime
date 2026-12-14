export declare const MODES: readonly ["embedded", "editor"];
/** Host environment the runtime is embedded in. */
export type Mode = (typeof MODES)[number];
export declare const IMAGE_RENDERINGS: readonly ["quality", "speed"];
/** `speed` renders images pixelated (nearest neighbour), `quality` uses the browser default. */
export type ImageRendering = (typeof IMAGE_RENDERINGS)[number];
/** Runtime options provided by the host when creating a graphic. */
export interface Settings {
  readonly mode: Mode;
  readonly imageRendering: ImageRendering;
}
export declare const DEFAULT_SETTINGS: Settings;
export declare function resolveSettings(overrides?: Partial<Settings>): Settings;
export declare const EASING_NAMES: readonly ["step", "linear", "easein", "easeout", "easeinout", "backin", "backout", "elastic", "bounce", "easeoutqart"];
export type EasingName = (typeof EASING_NAMES)[number];
export declare const VARIABLE_TYPES: readonly ["number", "boolean", "text", "series", "xy"];
export type VariableType = (typeof VARIABLE_TYPES)[number];
/** Variable types whose values are lists of points; they feed charts, not transformations. */
export type ChartVariableType = 'series' | 'xy';
export declare const CHART_VARIABLE_TYPES: readonly ChartVariableType[];
/** Whether values of the type are lists of points for charts (`series`, `xy`). */
export declare function isChartVariableType(type: VariableType): type is ChartVariableType;
/** Variable types whose values are single values, i.e. all types that drive transformations. */
export type ScalarVariableType = Exclude<VariableType, ChartVariableType>;
/** One point of a series: time in milliseconds since 1970 and value; `null` marks a gap. */
export interface SeriesPoint {
  readonly t: number;
  readonly v: number | null;
}
/**
 * Value of a `series` variable: points sorted by time (each time once) and the optional time
 * range of the time axis, in milliseconds since 1970. Without `from`/`to` the axis spans the
 * points.
 */
export interface SeriesValue {
  readonly from?: number;
  readonly to?: number;
  readonly points: readonly SeriesPoint[];
}
/** One point of an x/y curve: position on the x axis and value; `null` marks a gap. */
export interface XyPoint {
  readonly x: number;
  readonly v: number | null;
}
/** Value of an `xy` variable: points sorted by x (each x once), e.g. power over speed. */
export interface XyValue {
  readonly points: readonly XyPoint[];
}
/** Maps each variable type to the JavaScript type of its values. */
export interface VariableValueByType {
  number: number;
  boolean: boolean;
  text: string;
  series: SeriesValue;
  xy: XyValue;
}
export type VariableValue = VariableValueByType[VariableType];
/** Value of a variable of a scalar type (number, boolean, text). */
export type ScalarValue = VariableValueByType[ScalarVariableType];
/** Reserved frame names generated from the variable domain. */
/** Positions at the ends of a number variable's range; frames there follow range changes. */
export declare const RANGE_ENDS: {
  readonly min: "$min";
  readonly max: "$max";
};
export type RangeEnd = (typeof RANGE_ENDS)[keyof typeof RANGE_ENDS];
/**
 * Position of a frame on the variable's domain: a number within the range or `$min`/`$max` for
 * number variables (see `RangeEnd`), `false`/`true` for boolean variables, the text for text
 * variables.
 */
export type FramePosition = ScalarValue;
/** Properties shared by all variable configurations. */
interface VariableConfigBase<T extends VariableType> {
  readonly name: string;
  readonly type: T;
  readonly defaultValue?: VariableValueByType[T];
}
/** Numeric variable; values are clamped to [minimum, maximum], which also define the `$min`/`$max` frames. */
export interface NumberVariableConfig extends VariableConfigBase<'number'> {
  readonly minimum: number;
  readonly maximum: number;
}
export type BooleanVariableConfig = VariableConfigBase<'boolean'>;
export type TextVariableConfig = VariableConfigBase<'text'>;
/**
 * Time series, shown by charts (see `ChartConfig`). The value always comes complete from
 * outside; `defaultValue` serves as sample data. Series variables drive no transformations.
 */
export type SeriesVariableConfig = VariableConfigBase<'series'>;
/**
 * Curve over a numeric x axis instead of time (e.g. engine power over speed), shown by charts
 * with an `xAxis`. Like `series`, the value comes complete from outside and drives no
 * transformations.
 */
export type XyVariableConfig = VariableConfigBase<'xy'>;
export type VariableConfig = NumberVariableConfig | BooleanVariableConfig | TextVariableConfig | SeriesVariableConfig | XyVariableConfig;
/** Variable configuration of a chart type, see `ChartVariableType`. */
export type ChartVariableConfig = SeriesVariableConfig | XyVariableConfig;
/** Variable configuration of a scalar type, see `ScalarVariableType`. */
export type ScalarVariableConfig = Exclude<VariableConfig, ChartVariableConfig>;
/** Whether the variable feeds charts (`series`, `xy`) rather than transformations. */
export declare function isChartVariable(variable: VariableConfig): variable is ChartVariableConfig;
/**
 * Value a transformation takes at a position of its variable. Between the frames of a number
 * variable the runtime interpolates; boolean and text variables switch to the frame located
 * exactly at the value.
 */
export interface FrameConfig<V = unknown> {
  /** Position on the variable's domain; unique within the transformation. */
  readonly at: FramePosition;
  /** `null` marks a frame that is configured but explicitly empty (falls back to the default value). */
  readonly value: V | null;
  /** Easing of the curve from this frame towards the next frame (over the variable's range). */
  readonly easing?: EasingName;
  /** Optional description, e.g. what a threshold means; not used by the runtime. */
  readonly label?: string;
}
/** Animation applied when a transformation changes its value at runtime. */
export interface TransitionConfig {
  /** Duration in milliseconds. */
  readonly duration: number;
  readonly easing: EasingName;
}
export declare const TRANSFORMATION_TYPES: readonly ["translate", "rotate", "scale", "text", "image-url", "opacity", "fill-color", "stroke-color", "stroke-width", "motion-path"];
export type TransformationType = (typeof TRANSFORMATION_TYPES)[number];
export declare const TRANSFORMATION_AXES: readonly ["x", "y"];
/** Single axis that a `translate` or `scale` transformation changes, see `axis`. */
export type TransformationAxis = (typeof TRANSFORMATION_AXES)[number];
/** Whether a transformation of `type` can be restricted to one axis. */
export declare function hasAxis(type: TransformationType): type is 'translate' | 'scale';
export declare const ANCHOR_NAMES: readonly ["center", "top-left", "top", "top-right", "left", "right", "bottom-left", "bottom", "bottom-right"];
/** Named reference point on an element's bounding box. */
export type AnchorName = (typeof ANCHOR_NAMES)[number];
/** Reference point as anchor name or explicit coordinate in the element's user space. */
export type Anchor = AnchorName | {
  readonly x: number;
  readonly y: number;
};
/** Binds a variable to a visual property (rotation, color, ...) of an SVG element. */
export interface TransformationConfig<V = unknown> {
  readonly name?: string;
  readonly type: TransformationType;
  /** ID of the SVG element. */
  readonly element: string;
  /** Name of the driving variable. */
  readonly variable: string;
  /** Values at positions of the variable, each position at most once. */
  readonly frames: readonly FrameConfig<V>[];
  /** Value wherever no frame applies, e.g. text values without a frame; default: drawn state. */
  readonly default?: V;
  /** Higher priorities are applied first; default 0. */
  readonly priority?: number;
  readonly transition?: TransitionConfig;
  /** Use the formatted variable value directly instead of frames (`text`, `image-url`). */
  readonly bind?: boolean;
  /**
   * Origin like CSS `transform-origin`: pivot for `rotate`, center of `scale`, point of the
   * element placed on the path for `motion-path`; default `center`.
   */
  readonly origin?: Anchor;
  /** ID of the path (or other shape) followed by `motion-path`; frame values are percentages of its length. */
  readonly path?: string;
  /**
   * `motion-path` only: rotates the element along the direction of the path. The element is
   * drawn facing right (positive x axis); default `false`.
   */
  readonly orient?: boolean;
  /**
   * `translate` and `scale` only: the transformation changes just this axis, and frame values
   * and `default` are single numbers instead of `{ x, y }`. Without it both axes change, e.g.
   * for a diagonal move. So two variables can drive x and y of one element independently.
   */
  readonly axis?: TransformationAxis;
  /** Further type specific options. */
  readonly [option: string]: unknown;
}
/** Runtime options of an SVG element independent of transformations. */
export interface ElementConfig {
  /** ID of the SVG element. */
  readonly id: string;
  /**
   * Name under which the element reports its events, e.g. `doorFrontLeft`. It decouples the
   * application from the SVG: the application reacts to the name, the ID may change with the
   * drawing. Defaults to the ID.
   */
  readonly name?: string;
  /** DOM events forwarded to the graphic as `element.<event>`. */
  readonly events?: readonly string[];
}
/** Time zone value meaning: the one set by the application, else the one of the device. */
export declare const AUTO_TIME_ZONE = "auto";
/**
 * Ticks of one chart axis. The runtime copies the drawn templates (groups of tick line, optional
 * label and optional grid line) for every tick; the templates themselves are hidden.
 */
export interface ChartAxisConfig {
  /** ID of the template of labeled ticks. Its first `<tspan>` or `<text>` receives the label. */
  readonly majorTick?: string;
  /** ID of the template of the ticks between two major ticks. */
  readonly minorTick?: string;
  /** Most major ticks on the axis; default 6. */
  readonly maxTicks?: number;
}
export interface ChartValueAxisConfig extends ChartAxisConfig {
  /** Fixed lower end; without it the runtime takes it from the data, rounded to a nice value. */
  readonly minimum?: number;
  /** Fixed upper end; without it the runtime takes it from the data, rounded to a nice value. */
  readonly maximum?: number;
}
export interface ChartTimeAxisConfig extends ChartAxisConfig {
  /**
   * IANA name such as `Europe/Berlin`, or `auto` (default): the time zone set by the application
   * through the runtime, else the time zone of the device.
   */
  readonly timeZone?: string;
}
/**
 * A chart drawn in the SVG. The configuration only assigns roles to drawn elements; the runtime
 * adapts them to the data of a `series` variable (time axis) or an `xy` variable (numeric x
 * axis) without changing their look. Only `variable` is required: an unfinished chart (e.g. while
 * the editor assigns the roles) is valid and draws nothing until it has a plot area and a line
 * or an area.
 */
export interface ChartConfig {
  readonly name?: string;
  /** Name of the `series` or `xy` variable. */
  readonly variable: string;
  /** ID of a `<rect>` whose bounds are the plot area: left/right = time or x, bottom/top = values. */
  readonly plot?: string;
  /** ID of the `<path>` or `<polyline>` of the data line; `d` or `points` is rewritten. */
  readonly series?: string;
  /** ID of a `<path>` for the area below the line, closed to the bottom of the plot area. */
  readonly area?: string;
  /** Time axis of a `series` chart. */
  readonly timeAxis?: ChartTimeAxisConfig;
  /** Numeric x axis of an `xy` chart; like the value axis with optional fixed ends. */
  readonly xAxis?: ChartValueAxisConfig;
  readonly valueAxis?: ChartValueAxisConfig;
  /**
   * ID of a drawn marker (e.g. a dot) moved to the current point: its bounding box center is
   * placed there. Without `pointX`/`pointValue` that is the last point of the data.
   */
  readonly point?: string;
  /** Number variable with the x of the point (`xy` charts only); the value follows the line. */
  readonly pointX?: string;
  /** Number variable with the value of the point; else the line's value at its x. */
  readonly pointValue?: string;
  /** IDs of drawn example elements (e.g. example ticks) that are hidden while the chart runs. */
  readonly placeholders?: readonly string[];
}
/** Root of `cuttleskin.config.json`. */
export interface GraphicConfig {
  readonly variables: readonly VariableConfig[];
  readonly transformations: readonly TransformationConfig[];
  /** Charts drawn in the SVG, see `ChartConfig`. */
  readonly charts?: readonly ChartConfig[];
  readonly elements?: readonly ElementConfig[];
  /** Settings overrides stored with the graphic. */
  readonly settings?: Partial<Settings>;
}
/** Whether the position is one of the ends `$min`/`$max` of a number variable's range. */
export declare function isRangeEnd(at: FramePosition): at is (typeof RANGE_ENDS)[keyof typeof RANGE_ENDS];
/**
 * Variable value at which a frame is located: `$min`/`$max` resolve to the range of a number
 * variable, all other positions are values of the variable already.
 */
export declare function resolveFramePosition(variable: VariableConfig, at: FramePosition): ScalarValue;
/** Values inserted into the translated text of an issue. */
type IssueParams = Readonly<Record<string, string | number>>;
/** Problem found while parsing a configuration. */
interface ConfigIssue {
  /** Location in the input, e.g. `transformations[2].frames.$min.value`. */
  readonly path: string;
  /** English description. */
  readonly message: string;
  /**
   * Stable identifier of the kind of problem, e.g. `config.expectedType`, so that user
   * interfaces can show the issue in their own language with `params`.
   */
  readonly code: string;
  readonly params?: IssueParams;
}
/** Thrown by strict parsing when the configuration contains issues. */
export declare class ConfigError extends Error {
  readonly issues: readonly ConfigIssue[];
  constructor(issues: readonly ConfigIssue[]);
}
/** Result of lenient parsing: all valid entries plus the issues of the dropped ones. */
interface ParseResult {
  readonly config: GraphicConfig;
  readonly issues: readonly ConfigIssue[];
}
/**
 * Validates a graphic configuration (already parsed JSON) and normalizes legacy editor output.
 * Invalid variables, transformations and elements are dropped as a whole and reported in `issues`;
 * transformations referencing a dropped or unknown variable are dropped as well.
 */
export declare function parseGraphicConfig(input: unknown): ParseResult;
/** Parses JSON text; syntax errors are reported as an issue with an empty configuration. */
export declare function parseGraphicConfigJson(text: string): ParseResult;
/** Like `parseGraphicConfig`, but throws a `ConfigError` if there is any issue. */
export declare function parseGraphicConfigStrict(input: unknown): GraphicConfig;
/**
 * Converts configurations of former formats into the current one, in which every transformation
 * lists its frames with their position (`frames: [{ at, value }]`):
 *
 * - Frames as object keyed by name: `$min`/`$max` and `$false`/`$true` become positions, other
 *   frames keep their `at`, `$default` becomes the transformation's `default`, the frame option
 *   `transition` becomes `easing`.
 * - Named key frames of variables (`variables[].keyFrames`): referenced frames get the position
 *   of their key frame; the `keyFrames` are removed.
 *
 * Returns the input unchanged if there is nothing to convert, otherwise a converted copy; the
 * input is never modified.
 */
export declare function upgradeGraphicConfig(input: unknown): unknown;
/**
 * Whether a URL may be used as `href` in a graphic: relative URLs and fragments, `http(s):`,
 * `blob:` and data URLs of images. Everything else, in particular `javascript:`, is refused.
 * Whitespace and control characters are ignored like browsers do (`java\tscript:`).
 */
export declare function isSafeUrl(value: string): boolean;
/** Time as milliseconds since 1970: from a finite number or an ISO 8601 text; else `undefined`. */
export declare function parseTime(value: unknown): number | undefined;
/**
 * Normalizes external series data: either a list of points `{ t, v }` or an object
 * `{ from?, to?, points }`. Times are ISO 8601 texts or milliseconds since 1970; `v` is a number
 * or `null` (a gap).
 *
 * - Points are sorted by time; for duplicate times the last value wins.
 * - Points without a valid time or with a value that is neither a number nor `null` are skipped.
 * - `from`/`to` that are invalid, or do not form a range with `from` before `to`, are ignored.
 *
 * Returns `null` if the input is neither a list nor an object with a `points` list.
 */
export declare function normalizeSeries(input: unknown): SeriesValue | null;
/**
 * Normalizes external x/y data: either a list of points `{ x, v }` or an object `{ points }`.
 * `x` is a number (also as text), `v` a number or `null` (a gap).
 *
 * - Points are sorted by x; for duplicate x the last value wins.
 * - Points without a valid x or with a value that is neither a number nor `null` are skipped.
 *
 * Returns `null` if the input is neither a list nor an object with a `points` list.
 */
export declare function normalizeXy(input: unknown): XyValue | null;
/**
 * Configuration of a composition: a stage of fixed logical size on which graphics and other
 * compositions are placed as items. Each item has its own instance ID, which prefixes the
 * variables and events of what it shows (`pump1.speed`, nested `station1.pump2.speed`).
 */
export interface CompositionConfig {
  readonly stage: CompositionStage;
  /** Items in drawing order: the first is at the bottom, the last on top. */
  readonly items: readonly CompositionItem[];
  /**
   * Variables of the composition itself, addressed without a dot (`position`), unlike the
   * variables of its instances (`pump1.speed`). Same format as in graphics.
   */
  readonly variables?: readonly VariableConfig[];
  /**
   * Transformations of whole instances by the composition's variables, in the format of graphic
   * transformations: `element` names an instance ID, `motion-path` follows one of `paths`.
   * Only `COMPOSITION_TRANSFORMATION_TYPES` are allowed. Unlike in graphics, `translate` gives
   * the position of the instance's top left corner on the stage, not an offset; with `axis`
   * only on that axis, the other one comes from the item's box.
   */
  readonly transformations?: readonly TransformationConfig[];
  /** Paths in stage coordinates that instances can follow (`motion-path`). */
  readonly paths?: readonly CompositionPath[];
}
/** Transformations that move, turn, scale or fade whole instances. */
export declare const COMPOSITION_TRANSFORMATION_TYPES: readonly ["translate", "rotate", "scale", "opacity", "motion-path"];
/** A path in stage coordinates, e.g. the track of a vehicle. */
export interface CompositionPath {
  /** Unique name, referenced by `path` of `motion-path`; same format as instance IDs. */
  readonly name: string;
  /** SVG path data, e.g. `M 100 500 L 1800 500`. */
  readonly d: string;
}
/**
 * Logical size of the stage. It is scaled proportionally into the container like the
 * `viewBox` of an SVG; item placement uses these coordinates.
 */
export interface CompositionStage {
  readonly width: number;
  readonly height: number;
}
/**
 * Version of a graphic or composition shown by an item; fixed until the author updates it. In
 * the portal a graphic ID with version; in exports a key of the export's contents, e.g.
 * `"pumpe-v3"`.
 */
export type CompositionSource = {
  readonly graphicId: string;
  readonly version: number;
} | string;
/** A graphic or composition placed on the stage. */
export interface CompositionItem {
  /** Instance ID, unique within the composition; see `INSTANCE_ID_PATTERN`. */
  readonly id: string;
  readonly source: CompositionSource;
  /** Box in stage coordinates; the content is fitted into it, keeping its aspect ratio. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Rotation in degrees around the center of the box, clockwise. */
  readonly rotation: number;
  /**
   * Start values of variables of this instance, by their path relative to it (`title`, or
   * `pump2.title` in a nested composition). They replace the defaults of the graphic for this
   * instance only; values set later (controls, live data, `setValue`) change them as usual.
   */
  readonly values?: Readonly<Record<string, VariableValue>>;
  /**
   * Protected against changes in the editor: it cannot be selected, moved or deleted on the
   * stage. Has no effect on how the composition is shown.
   */
  readonly locked?: boolean;
}
/**
 * Format of instance IDs: a letter, then letters, digits and `_`. No dot: it separates the
 * levels of a path such as `station1.pump2.speed`.
 */
export declare const INSTANCE_ID_PATTERN: RegExp;
/** Separator of the levels in variable and element paths of compositions. */
export declare const PATH_SEPARATOR = ".";
interface CompositionParseResult {
  readonly config: CompositionConfig;
  readonly issues: readonly ConfigIssue[];
}
/**
 * Validates a composition configuration (parsed JSON). Like graphic configurations, invalid
 * items are dropped and reported as issues; a missing or invalid stage falls back to
 * 1920 × 1080.
 */
export declare function parseCompositionConfig(input: unknown): CompositionParseResult;
/** Maps linear progress `t` in [0, 1] to eased progress. */
export type Easing = (t: number) => number;
/** Curves match the former Snap.svg `mina` easings so existing graphics animate identically. */
export declare const EASINGS: Readonly<Record<EasingName, Easing>>;
export declare function isEasingName(name: unknown): name is EasingName;
/** Resolves an easing by name; unknown or missing names fall back to `linear`. */
export declare function resolveEasing(name: string | null | undefined): Easing;
/** Parameters of a single progress animation from 0 to 1. */
export interface AnimateOptions {
  /** Duration in milliseconds. Values <= 0 complete synchronously. */
  readonly duration: number;
  readonly easing?: Easing;
  /** Receives eased progress (may overshoot for back/elastic easings); the last update is always 1. */
  readonly onUpdate: (progress: number) => void;
  readonly onComplete?: () => void;
}
/** Handle of a running animation. */
export interface Animation {
  /** Stops the animation without a final update and without calling `onComplete`. */
  stop(): void;
  /** `false` once the animation has completed or was stopped. */
  readonly running: boolean;
}
export declare function animate(options: AnimateOptions): Animation;
export declare function assert(condition: unknown, message: string): asserts condition;
/** Translates between asset names stored in markup/config and the URLs they are served from. */
export interface AssetResolver {
  /** URL for an asset name; absolute URLs (`http:`, `data:`, ...) are returned unchanged. */
  resolve(nameOrUrl: string): string;
  /** Asset name (file name) of a URL. */
  nameOf(url: string): string;
}
export declare function assetName(url: string): string;
/**
 * Resolves asset names relative to `root` (e.g. `assets/`). Names listed in `urls` resolve to
 * their own URL instead, e.g. content-addressed URLs that do not end with the name.
 */
export declare function createAssetResolver(root?: string, urls?: Readonly<Record<string, string>>): AssetResolver;
/** sRGB color, channels 0-255, opacity 0-1. */
export interface Rgba {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly opacity: number;
}
/** `null` represents "no color" (`none` or an unparseable value). */
export type Color = Rgba | null;
/**
 * Parses any CSS color (hex, rgb(), hsl(), named colors, ...) using the browser's canvas color parser.
 * Returns `null` for `none` and invalid values.
 */
export declare function parseColor(value: string): Color;
/** Formats as `#rrggbb`, or `rgba(...)` when translucent; `null` becomes `none`. */
export declare function formatColor(color: Color): string;
/**
 * Linear RGB interpolation. A missing color fades in/out using the other color's channels with opacity 0.
 */
export declare function interpolateColor(from: Color, to: Color, t: number): Color;
/** Event name -> listener argument tuple. */
export type EventMap = Record<string, unknown[]>;
export type Listener<Args extends unknown[]> = (...args: Args) => void;
/** Receiver of bubbled events, usually the parent observable. */
export interface EventSink {
  bubble(event: string, args: readonly unknown[]): void;
}
/**
 * Event emitter with optional bubbling to a parent.
 * Events emitted here are re-dispatched on the parent as `<prefix>.<event>`,
 * so `graphic.on('element.click', ...)` captures clicks of all elements.
 */
export declare class Observable<Events extends EventMap = EventMap> implements EventSink {
  #private;
  constructor(parent?: EventSink, prefix?: string);
  /** Registers a listener and returns a function that removes it again. */
  on<K extends keyof Events & string>(event: K, listener: Listener<Events[K]>): () => void;
  off<K extends keyof Events & string>(event: K, listener: Listener<Events[K]>): void;
  emit<K extends keyof Events & string>(event: K, ...args: Events[K]): void;
  bubble(event: string, args: readonly unknown[]): void;
  listenerCount(event: keyof Events & string): number;
  destroy(): void;
}
/** Rendered bounds of an element in several screen coordinate systems. */
export interface ScreenBBox {
  /** Position relative to the outermost SVG element. */
  readonly x: number;
  readonly y: number;
  /** Size in screen pixels, including element and viewBox transforms. */
  readonly width: number;
  readonly height: number;
  /** Position relative to the browser viewport. */
  readonly clientX: number;
  readonly clientY: number;
  /** Position relative to the document. */
  readonly pageX: number;
  readonly pageY: number;
}
export declare function screenBBox(element: Element): ScreenBBox;
/**
 * Every DOM event type maps to `(name, element, event, bbox)`. The name identifies the element
 * for the application (see `ElementConfig.name`), so it does not need to know SVG IDs.
 */
export type DomEventMap = Record<string, [name: string, element: Element, event: Event, bbox: ScreenBBox]>;
/**
 * Observable that forwards DOM events of an element.
 * Exactly one native listener is registered per event type, regardless of the number of subscribers,
 * and it is removed once the last subscriber is gone.
 */
export declare class DomObservable extends Observable<DomEventMap> {
  #private;
  /** `name` is passed to the listeners; without it, the ID of the element. */
  constructor(element: Element, parent?: EventSink, prefix?: string, name?: string);
  on(event: string, listener: Listener<DomEventMap[string]>): () => void;
  off(event: string, listener: Listener<DomEventMap[string]>): void;
  destroy(): void;
}
/** Loads a text resource (markup, configuration). Rejects on network errors and non-2xx responses. */
export declare function fetchText(url: string | URL, init?: RequestInit): Promise<string>;
/** 2D coordinate. */
export interface Point {
  readonly x: number;
  readonly y: number;
}
/** Axis-aligned rectangle given by its top-left corner and size. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
/** Named reference point on a box. */
export type BoxAnchor = AnchorName;
/** Resolves a named anchor of `box`; an explicit point is returned unchanged. */
export declare function boxPosition(box: Box, anchor?: BoxAnchor | Point): Point;
/**
 * Bounding box of all elements after their transforms, in the coordinate system of the nearest viewport
 * (`getCTM`). Returns `null` for an empty list.
 */
export declare function combinedBoundingBox(elements: Iterable<SVGGraphicsElement>, padding?: number): Box | null;
/** Interpolates between two values; `t` in [0, 1] is passed through `easing` first. */
export type Interpolator<V> = (from: V, to: V, t: number, easing?: Easing) => V;
export declare const interpolateNumber: Interpolator<number>;
export declare const interpolatePoint: Interpolator<Point>;
/**
 * Interpolates CSS color strings; intermediate results are hex/rgba strings or `none`.
 * The bounds are returned unchanged, so non-color paints such as `url(#gradient)` survive.
 */
export declare const interpolateCssColor: Interpolator<string>;
/** Discrete values (text, urls) keep the start value until the end is reached. */
export declare const interpolateDiscrete: <V>(from: V, to: V, t: number, easing?: Easing) => V;
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type Logger = Readonly<Record<LogLevel, (...args: unknown[]) => void>>;
export declare function setLogLevel(level: LogLevel, enabled: boolean): void;
export declare function isLogLevelEnabled(level: LogLevel): boolean;
export declare function createLogger(name: string): Logger;
/** Position on the variable's domain combined with the value a transformation configures there. */
export interface Frame<V> {
  /** Variable value at which this frame is located. */
  readonly index: VariableValue;
  /** Whether the transformation configures a value for this frame. */
  readonly exists: boolean;
  readonly value: V | null;
  /** Easing from this frame towards the next one. */
  readonly easing: Easing;
}
/** All frames of a transformation, as ordered series and as lookup by variable value. */
export interface Frames<V> {
  /** All frames; sorted by index for number variables. */
  readonly series: readonly Frame<V>[];
  /** Frames keyed by their variable value. */
  readonly byIndex: ReadonlyMap<VariableValue, Frame<V>>;
}
/**
 * Frames of a transformation: its configured frames plus the ends of the domain (minimum and
 * maximum, false and true) without a value where the transformation configures none. The ends
 * keep interpolation and lookup defined over the whole domain.
 */
export declare function createFrames<V>(variable: VariableConfig, domainEnds: readonly VariableValue[], configs: readonly FrameConfig<V>[]): Frames<V>;
/** Normalized, immutable view of a variable configuration. */
export interface VariableModel {
  readonly config: VariableConfig;
  readonly name: string;
  readonly type: VariableType;
  /** Ends of the domain (minimum and maximum, false and true); text and series have none. */
  readonly domainEnds: readonly VariableValue[];
}
export declare function createVariableModel(config: VariableConfig): VariableModel;
/** Normalized, immutable view of a transformation configuration, linked to its variable model. */
export interface TransformationModel<V = unknown> {
  readonly config: TransformationConfig<V>;
  /** Configured name, or `<type>_<element>`. */
  readonly name: string;
  readonly type: TransformationType;
  readonly element: string;
  readonly variable: VariableModel;
  readonly frames: Frames<V>;
  /** Higher priorities are applied first. */
  readonly priority: number;
  /** Configured `default` value, or `fallback` (usually the drawn state) if there is none. */
  defaultValue(fallback: V): V;
}
export declare function createTransformationModel<V>(config: TransformationConfig<V>, variable: VariableModel): TransformationModel<V>;
/** Translates a variable value into a transformation value; `fallback` is used where no frame value applies. */
export type Translation<V> = (index: VariableValue | null | undefined, fallback: V) => V;
export declare function createTranslation<V>(indexType: VariableType, frames: Frames<V>, interpolate: Interpolator<V>): Translation<V>;
/** Discrete lookup of the frame located exactly at the variable value (boolean and text variables). */
export declare function mapping<V>(frames: Frames<V>): Translation<V>;
/** Continuous interpolation between the frames enclosing the value (number variables). */
export declare function transition<V>(frames: Frames<V>, interpolate: Interpolator<V>): Translation<V>;
export type Task = () => void;
/** Removes a scheduled task before it runs. */
export type Unschedule = () => void;
/**
 * Frame scheduler with three phases executed in order once per animation frame:
 * reset (restore DOM), transform (compute values), render (write DOM).
 * Within a phase, higher priorities run first.
 */
export interface TaskScheduler {
  scheduleReset(task: Task, priority?: number): Unschedule;
  scheduleTransform(task: Task, priority?: number): Unschedule;
  scheduleRender(task: Task, priority?: number): Unschedule;
}
/** Lifecycle events of a frame; bubbled to the parent as `scheduler.<event>`. */
export type SchedulerEvents = {
  start: [];
  reset: [];
  transform: [];
  render: [];
  complete: [];
};
/**
 * Executes scheduled tasks once per animation frame in the phases reset, transform and render.
 * - Higher priorities run first; equal priorities keep their scheduling order
 * - Tasks scheduled while a frame runs are executed in the same frame if their phase has not passed yet,
 *   otherwise in the next frame
 * - A failing task is logged and does not affect other tasks
 */
export declare class Scheduler extends Observable<SchedulerEvents> implements TaskScheduler {
  #private;
  constructor(parent?: EventSink);
  scheduleReset(task: Task, priority?: number): Unschedule;
  scheduleTransform(task: Task, priority?: number): Unschedule;
  scheduleRender(task: Task, priority?: number): Unschedule;
  /** Number of tasks waiting for execution. */
  get pending(): number;
  /** Executes all pending tasks synchronously instead of waiting for the next animation frame. */
  flush(): void;
  destroy(): void;
}
/** Events of a variable; bubbled to the parent as `variable.<event>`. */
export type VariableEvents = {
  change: [variable: Variable, value: VariableValue | null, formattedValue: string];
  destroy: [variable: Variable];
};
/** Runtime state of a configured variable: converts, clamps and formats values and notifies on change. */
export declare class Variable extends Observable<VariableEvents> {
  #private;
  readonly model: VariableModel;
  constructor(config: VariableConfig, parent?: EventSink);
  get name(): string;
  /** Current value; `null` if the last input could not be converted. */
  get value(): VariableValue | null;
  /** Display text of the current value. */
  get formattedValue(): string;
  /**
   * Sets a new value. The input is converted to the variable type and clamped to the domain.
   * `formattedValue` overrides the generated display text.
   */
  setValue(value: unknown, formattedValue?: string): void;
  /** Restores the configured default value. */
  reset(): void;
  destroy(): void;
}
/** Ticks of a time axis, times in milliseconds since 1970. */
export interface TimeScale {
  readonly from: number;
  readonly to: number;
  readonly major: readonly {
    readonly time: number;
    readonly label: string;
  }[];
  readonly minor: readonly number[];
}
/** Wall clock time in `timeZone`, written as if it were UTC (milliseconds since 1970). */
export declare function toWallClock(time: number, timeZone: string): number;
/** Inverse of `toWallClock`; for wall clock times that occur twice the earlier offset wins. */
export declare function fromWallClock(wall: number, timeZone: string): number;
/**
 * Nice time axis between `from` and `to`: the smallest step of the list above with at most
 * `maxTicks` major ticks, aligned to the wall clock of `timeZone` (full hours, midnight, Mondays,
 * first of the month). Labels follow the language of the page.
 */
export declare function timeScale(from: number, to: number, maxTicks: number, timeZone: string): TimeScale;
/** Ticks and range of a value axis. */
export interface ValueScale {
  readonly min: number;
  readonly max: number;
  /** Values of the major ticks, ascending. */
  readonly major: readonly number[];
  /** Values of the minor ticks between the major ticks, ascending. */
  readonly minor: readonly number[];
  /** Decimal places of the labels. */
  readonly decimals: number;
}
/** Ends that are not fixed come from the data; both are `undefined` without data. */
export interface ValueScaleInput {
  readonly dataMin: number | undefined;
  readonly dataMax: number | undefined;
  readonly minimum?: number | undefined;
  readonly maximum?: number | undefined;
  readonly maxTicks: number;
}
/**
 * Nice value axis: the smallest step of 1, 2 or 5 × 10ⁿ with at most `maxTicks` major ticks.
 * Free ends are rounded outwards to the step, fixed ends stay as configured.
 */
export declare function valueScale(input: ValueScaleInput): ValueScale;
/** Position of `value` between the ends of the scale, 0 at `min` and 1 at `max`, clamped. */
export declare function valueFraction(scale: Pick<ValueScale, 'min' | 'max'>, value: number): number;
/** Label of a major tick in the language of the page. */
export declare function formatTickValue(value: number, decimals: number): string;
/** Events of a chart; bubbled to the parent as `chart.<event>`. */
export type ChartEvents = {
  render: [chart: Chart];
  destroy: [chart: Chart];
};
/** Services and lookups a chart depends on. */
export interface ChartContext {
  readonly scheduler: TaskScheduler;
  getVariable(name: string): Variable | undefined;
  getNode(id: string): SVGGraphicsElement | null;
  readonly events?: EventSink;
}
type Point$1 = readonly [x: number, y: number];
/**
 * Points of the series within [from, to] in plot coordinates (0..1 on both axes, y upwards),
 * split at gaps. Segments crossing `from` or `to` are cut at the edge.
 */
export declare function seriesRuns(series: SeriesValue, from: number, to: number, value: (v: number) => number): Point$1[][];
/**
 * Value of the line at `t`: the point there or the straight line between its neighbours;
 * `undefined` outside the data and in gaps.
 */
export declare function lineValueAt(series: SeriesValue, t: number): number | undefined;
/**
 * Whether a chart has the roles it needs to draw: a plot area and a line or an area. The format
 * allows unfinished charts (e.g. while the editor assigns the roles); they leave the SVG as drawn.
 */
export declare function isChartComplete(config: ChartConfig): config is ChartConfig & {
  readonly plot: string;
};
/**
 * A chart drawn in the SVG, driven by a `series` variable (time axis) or an `xy` variable
 * (numeric x axis):
 * - Rewrites the geometry of the data line and the area below it
 * - Builds the ticks of both axes from copies of the drawn templates
 * - Moves the point marker to the current point
 * - Hides the templates and placeholders while it runs
 *
 * Colors, fonts and other presentation stay as drawn. Renders on value changes (also of the
 * point's variables) and when the application changes the time zone.
 */
export declare class Chart extends Observable<ChartEvents> {
  #private;
  readonly config: ChartConfig;
  /** Throws if the variable or the plot area do not exist, or the chart is not complete. */
  constructor(config: ChartConfig, context: ChartContext);
  get name(): string;
  /** Scale of the time axis of the last render; `undefined` without data and for xy charts. */
  get timeScale(): TimeScale | undefined;
  /** Scale of the x axis of the last render; `undefined` for series charts. */
  get xScale(): ValueScale | undefined;
  /** Scale of the value axis of the last render. */
  get valueScale(): ValueScale | undefined;
  /** Schedules a render in the next render phase. */
  schedule(): void;
  destroy(): void;
}
/** Transform state of an element. */
export interface TransformValue {
  /** The element's own `transform`. */
  readonly local: DOMMatrixReadOnly;
  /** Transforms of all ancestors up to the nearest `<svg>` multiplied with `local`. */
  readonly total: DOMMatrixReadOnly;
}
/** Attributes a transformation can read and write, with their value types. */
export interface AttributeTypes {
  transform: TransformValue;
  /** Read-only: `getBBox()` in the element's user space. */
  bbox: Box;
  text: string;
  /** Asset name of an image; empty string removes the reference. */
  href: string;
  /** Computed paint (`rgb(...)`, `none`, `url(...)`). */
  fill: string;
  stroke: string;
  'stroke-width': number;
  opacity: number;
  display: string;
  visibility: string;
}
export type AttributeName = keyof AttributeTypes;
/** Typed subset of attribute values. */
export type AttributeValues<A extends AttributeName> = { readonly [K in A]: AttributeTypes[K]; };
/** Read/write access to one attribute of a DOM element. */
export interface Accessor<T> {
  /** Current effective value (computed styles, resolved transforms). */
  read(): T;
  write(value: T): void;
  /** Captures the original markup state and returns a function restoring it. */
  capture(): () => void;
}
/** Transforms of the node and its ancestors up to the nearest `<svg>`. */
export declare function totalMatrix(node: SVGGraphicsElement): DOMMatrix;
export declare function createAccessor<K extends AttributeName>(node: SVGGraphicsElement, attribute: K, assets: AssetResolver): Accessor<AttributeTypes[K]>;
/**
 * Buffered attribute access for one element.
 * - Default values: effective values before any modification, read once and cached
 * - Modifications are collected and written to the DOM in `apply()`
 * - Attributes modified earlier but not in the current frame are restored to their original markup state
 */
export declare class ElementState {
  #private;
  constructor(node: SVGGraphicsElement, assets: AssetResolver);
  getDefaultValue<K extends AttributeName>(attribute: K): AttributeTypes[K];
  getDefaultValues<A extends AttributeName>(attributes: readonly A[]): AttributeValues<A>;
  /** Value modified in the current frame, otherwise the default value. */
  getValue<K extends AttributeName>(attribute: K): AttributeTypes[K];
  getValues<A extends AttributeName>(attributes: readonly A[]): AttributeValues<A>;
  setValue<K extends AttributeName>(attribute: K, value: AttributeTypes[K]): void;
  setValues<A extends AttributeName>(values: Partial<AttributeValues<A>>): void;
  /** Writes modifications to the DOM, restores attributes that are no longer modified and starts a new frame. */
  apply(): void;
  /** Discards modifications of the current frame. */
  clear(): void;
}
/** Function modifying the element state for the next render. */
export type TransformFn = (state: ElementState) => void;
/** Runtime events of an element; bubbled to the parent as `element.<event>`. */
export type ElementEvents = {
  render: [element: RuntimeElement];
  destroy: [element: RuntimeElement];
};
/** Services an element depends on. */
export interface ElementContext {
  readonly scheduler: TaskScheduler;
  readonly assets: AssetResolver;
  /** Receives bubbled runtime and DOM events, usually the graphic. */
  readonly events?: EventSink;
}
/**
 * Runtime wrapper of an SVG element.
 * - Collects transform functions and renders them in priority order in the render phase
 * - Restores the original markup state when transforms are removed or the element is destroyed
 * - Forwards DOM events via `dom` (e.g. `element.dom.on('click', ...)`, bubbled as `element.click`)
 */
export declare class RuntimeElement extends Observable<ElementEvents> {
  #private;
  readonly node: SVGGraphicsElement;
  /** DOM events of the node. */
  readonly dom: DomObservable;
  constructor(node: SVGGraphicsElement, context: ElementContext, config?: ElementConfig);
  get id(): string;
  getDefaultValue<K extends AttributeName>(attribute: K): AttributeTypes[K];
  getDefaultValues<A extends AttributeName>(attributes: readonly A[]): AttributeValues<A>;
  /**
   * Adds a transform function executed on every render; higher priorities run first.
   * Returns a function that removes it again and re-renders the element.
   */
  transform(fn: TransformFn, priority?: number): () => void;
  /** Current position and size on screen. */
  screenBBox(): ScreenBBox;
  /** Removes all transforms, restores the original markup state in the next reset phase and removes listeners. */
  destroy(): void;
}
/** Events of a transformation; bubbled to the parent as `transformation.<event>`. */
export type TransformationEvents = {
  update: [transformation: Transformation];
  destroy: [transformation: Transformation];
};
/** Services and lookups a transformation depends on. */
export interface TransformationContext {
  readonly scheduler: TaskScheduler;
  readonly settings: Settings;
  getVariable(name: string): Variable | undefined;
  getElement(id: string): RuntimeElement | undefined;
  /** Receives bubbled events, usually the graphic. */
  readonly events?: EventSink;
}
/**
 * Connects a variable with an element:
 * - On variable changes, computes the new value in the transform phase
 * - Applies the value (optionally animated) as transform function on the element
 */
export declare class Transformation extends Observable<TransformationEvents> {
  #private;
  readonly model: TransformationModel;
  /** Throws if variable or element do not exist. */
  constructor(config: TransformationConfig, context: TransformationContext);
  /** Schedules a recalculation in the next transform phase. */
  schedule(): void;
  destroy(): void;
}
/** Lookup of SVG elements by ID, implemented by `GraphicDocument`. */
export interface ElementSource {
  getElement(id: string): SVGGraphicsElement | null;
}
/** Services the runtime depends on. */
export interface RuntimeContext {
  readonly scheduler: TaskScheduler;
  readonly document: ElementSource;
  readonly assets: AssetResolver;
  /** Read whenever a configuration is loaded. */
  readonly settings: Settings;
  /** Receives bubbled events of variables, elements and transformations, usually the graphic. */
  readonly events?: EventSink;
}
/**
 * Builds variables, elements and transformations from a graphic configuration and manages their lifecycle.
 * Entries that fail to initialize (e.g. missing SVG element) are logged and skipped.
 */
export declare class Runtime {
  #private;
  constructor(context: RuntimeContext);
  /** The currently loaded configuration. */
  get config(): GraphicConfig;
  get variables(): ReadonlyMap<string, Variable>;
  get transformations(): readonly Transformation[];
  get charts(): readonly Chart[];
  /** Replaces the current configuration; the previous one is destroyed and its DOM changes restored. */
  load(config: GraphicConfig): void;
  getVariable(name: string): Variable | undefined;
  /** Sets a variable value; logs a warning if the variable does not exist. */
  setValue(name: string, value: unknown, formattedValue?: string): void;
  getValue(name: string): Variable['value'] | undefined;
  /**
   * Runtime wrapper for an element of the document, created on first access.
   * Elements with an ID are cached; `undefined` if no such element exists.
   */
  getElement(elementOrId: string | SVGGraphicsElement): RuntimeElement | undefined;
  destroy(): void;
}
/**
 * Loads and validates a graphic configuration.
 * Rejects on network errors; JSON and schema problems are returned as `issues`.
 */
export declare function loadGraphicConfig(url: string | URL, init?: RequestInit): Promise<ParseResult>;
/** Events of the document; bubbled to the parent as `document.<event>`. */
export type DocumentEvents = {
  contentChange: [];
};
/** Content accepted by `load` and `append`: SVG markup or DOM nodes. */
export type DocumentContent = string | Node;
/** Size of the container in CSS pixels. */
export interface ViewSize {
  readonly width: number;
  readonly height: number;
}
/**
 * The SVG content of a graphic inside its container.
 * - Owns the content layer (`<svg>`) that view and runtime work on
 * - Loads markup, adapts nested SVGs and resolves image URLs against the asset root
 * - Provides content bounds (declared by the SVG or measured) and the container size
 */
export declare class GraphicDocument extends Observable<DocumentEvents> implements AssetResolver {
  #private;
  readonly container: HTMLElement;
  readonly contentLayer: SVGSVGElement;
  /** Removes all existing children of `container`. */
  constructor(container: HTMLElement, parent?: EventSink);
  /**
   * Replaces the content with an SVG document. Its `viewBox` or pixel size becomes the document bounds.
   * Throws if the content is not and does not contain an `<svg>` element.
   */
  load(content: DocumentContent): void;
  /**
   * Adds content to the content layer or to `parent`. The content is sanitized first: scripts,
   * event handlers, HTML and unsafe links are removed (see `sanitizeSvg`).
   */
  append(content: DocumentContent, parent?: Element): void;
  remove(node: Node): void;
  clear(): void;
  /** First element in the content matching a CSS selector. */
  find(selector: string): Element | null;
  /** Graphics element with the given ID inside the content. */
  getElement(id: string): SVGGraphicsElement | null;
  /** Topmost content element at a viewport position. */
  elementAt(clientX: number, clientY: number): Element | null;
  /** Root for relative image URLs, e.g. `assets/`; a trailing slash is added if missing. */
  setAssetRoot(root: string): void;
  /**
   * URLs of individual images by file name; they take precedence over the asset root. Takes
   * effect for markup loaded afterwards and for all values set by transformations.
   */
  setAssetUrls(urls: Readonly<Record<string, string>>): void;
  resolve(nameOrUrl: string): string;
  nameOf(url: string): string;
  /** Overrides the bounds declared by the loaded SVG; `null` uses the measured content bounds. */
  setDocumentBounds(bounds: Box | null): void;
  /** Declared or explicitly set bounds, otherwise the bounding box of the content. */
  contentBounds(): Box;
  /** Inner size of the container. */
  viewSize(): ViewSize;
  destroy(): void;
}
/**
 * Removes everything from SVG content that could run script in the page that shows it:
 * - elements outside the SVG namespace (HTML, MathML, editor metadata), `<script>` and
 *   `<foreignObject>`
 * - event handler attributes (`onload`, `onclick`, …)
 * - links and image references with other schemes than `http(s):`, `blob:`, relative URLs and
 *   image data URLs, e.g. `javascript:`
 * - SMIL animations that would set an event handler or a link
 *
 * Works in place on `root` and its descendants; call it before the content is inserted into a
 * live document. Returns `false` if `root` itself must not be inserted at all.
 */
export declare function sanitizeSvg(root: Node): boolean;
export declare const MIN_ZOOM_LEVEL = 0.01;
export declare const MAX_ZOOM_LEVEL = 99.99;
/** Mutable fields of a viewport. */
export interface ViewportState {
  /** Visible area (SVG `viewBox`) in content coordinates. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Screen pixels per content unit. */
  readonly zoomLevel: number;
  /** Size of the container in pixels. */
  readonly viewSize: ViewSize;
  /** Bounds of the content in content coordinates. */
  readonly contentBounds: Box;
}
/** Immutable visible area of the content; all operations return a new viewport. */
export declare class Viewport implements ViewportState {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly zoomLevel: number;
  readonly viewSize: ViewSize;
  readonly contentBounds: Box;
  constructor(state?: ViewportState);
  /** Center of the content bounds. */
  get contentCenter(): Point;
  /** Center of the visible area. */
  get center(): Point;
  /** `viewBox` attribute value. */
  get viewBox(): string;
  with(changes: Partial<ViewportState>): Viewport;
  /** Adapts the visible area to the view size, keeping the zoom level and the top-left corner. */
  resize(): Viewport;
  moveBy(dx: number, dy: number): Viewport;
  centerAt(x: number, y: number): Viewport;
  /** Zooms so that `target` (content coordinates, default: center) stays at the same screen position. */
  zoomTo(zoomLevel: number, target?: Point): Viewport;
  zoomIn(factor: number, target?: Point): Viewport;
  zoomOut(factor: number, target?: Point): Viewport;
  /** Shows the whole content, centered, with `padding` content units on each side. */
  zoomToFit(padding?: number): Viewport;
  /** Zoom level 1, centered on the content. */
  zoomToOriginal(): Viewport;
  /** Shows `bounds` completely and centered, keeping the aspect ratio of the view. */
  setBounds(bounds: Box): Viewport;
  /** Keeps the center of the visible area within the content bounds. */
  sanitize(): Viewport;
  /** Converts a distance in content units to pixels. */
  toPx(point: Point): Point;
  /** Converts a distance in pixels to content units. */
  fromPx(point: Point): Point;
  /** Content coordinate at a position relative to the container's top-left corner (pixels). */
  toContent(offset: Point): Point;
}
/**
 * What a view shows its visible area on: the SVG content layer of a graphic, or the stage of
 * a composition.
 */
export interface ViewSurface {
  /** Element whose size is the view size; receives the pointer input. */
  readonly container: HTMLElement;
  /** Inner size of the container in pixels. */
  viewSize(): ViewSize;
  /** Bounds of the content in content coordinates. */
  contentBounds(): Box;
  /** Shows `viewport`; called at most once per animation frame. */
  show(viewport: Viewport): void;
  /** Size of the container changed; e.g. to size a content layer. */
  resized?(viewSize: ViewSize): void;
  /** Subscribes to content changes, after which the view re-reads the bounds. */
  onContentChange?(listener: () => void): () => void;
}
/** Surface of a graphic: the viewport becomes the `viewBox` of the content layer. */
export declare function documentSurface(document: GraphicDocument): ViewSurface;
/** Events of the view; bubbled to the parent as `view.<event>`. */
export type ViewEvents = {
  zoomChange: [zoomLevel: number];
  viewportChange: [viewport: Viewport];
};
/** Animation of a viewport change; `true` uses the defaults. */
export type ViewAnimation = boolean | {
  readonly duration?: number;
  readonly easing?: Easing;
};
/**
 * Visible area of a graphic or composition: zooming, panning and fitting the content into the
 * container. Viewport changes are shown on the surface (for graphics the content layer's
 * `viewBox`) once per animation frame.
 */
export declare class View extends Observable<ViewEvents> {
  #private;
  constructor(target: GraphicDocument | ViewSurface, parent?: EventSink);
  get viewport(): Viewport;
  get zoomLevel(): number;
  /**
   * Re-reads container size and content bounds. Called automatically on content and size changes.
   * When the content bounds change, the visible area starts at the content's top-left corner.
   */
  resize(): void;
  /** Shows `viewport`, restricted to the content bounds, optionally animated. */
  setViewport(viewport: Viewport, animation?: ViewAnimation): void;
  zoomTo(zoomLevel: number, target?: Point, animation?: ViewAnimation): void;
  zoomIn(factor: number, target?: Point, animation?: ViewAnimation): void;
  zoomOut(factor: number, target?: Point, animation?: ViewAnimation): void;
  zoomToFit(padding?: number, animation?: ViewAnimation): void;
  zoomToOriginal(animation?: ViewAnimation): void;
  /** Shows the given elements completely; does nothing for an empty list. */
  zoomToElements(elements: Iterable<SVGGraphicsElement>, padding?: number, animation?: ViewAnimation): void;
  moveBy(dx: number, dy: number, animation?: ViewAnimation): void;
  centerAt(x: number, y: number, animation?: ViewAnimation): void;
  /** Enables panning (drag) and zooming (wheel, pinch) with mouse, touch and pen. */
  enablePointer(pan: boolean, zoom: boolean): void;
  destroy(): void;
}
/**
 * Pan and zoom interaction for a view, based on Pointer Events (mouse, touch and pen):
 * - Drag with one pointer pans, with a short glide after a fast release
 * - Two pointers pinch-zoom around their center
 * - Mouse wheel and trackpad pinch zoom around the pointer position
 */
export declare class PointerControl {
  #private;
  constructor(view: View, container: HTMLElement);
  enable(pan: boolean, zoom: boolean): void;
}
/**
 * Own events of the graphic. All events of document, view, scheduler, variables, elements and
 * transformations bubble here as `<source>.<event>`, e.g. `variable.change` or `element.click`.
 */
export type GraphicEvents = EventMap & {
  ready: [];
  error: [error: unknown];
};
/**
 * An interactive SVG graphic in a container element: loads markup and configuration,
 * connects variables with the SVG and manages the visible area.
 */
export declare class Graphic extends Observable<GraphicEvents> {
  #private;
  readonly document: GraphicDocument;
  readonly scheduler: Scheduler;
  readonly view: View;
  readonly runtime: Runtime;
  /** Replaces the content of `container`. */
  constructor(container: HTMLElement, settings?: Partial<Settings>);
  get settings(): Settings;
  /** The loaded configuration. */
  get config(): GraphicConfig;
  /** Changes settings; `mode` takes effect with the next `load`. */
  setSettings(settings: Partial<Settings>): void;
  /** Root for relative image URLs in markup and configuration, e.g. `assets/`. */
  setAssetRoot(root: string): void;
  /**
   * URLs of individual images by file name, e.g. `{ "car.png": "/images/3f2a…" }`; they take
   * precedence over the asset root. Set before `load`, so that the markup uses them.
   */
  setAssetUrls(urls: Readonly<Record<string, string>>): void;
  /**
   * Loads SVG markup and configuration (JSON text or parsed JSON). Invalid configuration entries are
   * skipped and returned as issues. Emits `ready` on success; on failure emits `error` and throws.
   */
  load(markup: DocumentContent, config: unknown): readonly ConfigIssue[];
  /** Fetches markup and configuration in parallel and loads them; see `load`. */
  loadUrl(markupUrl: string | URL, configUrl: string | URL): Promise<readonly ConfigIssue[]>;
  /** Runtime element for an SVG element ID or node. */
  element(elementOrId: string | SVGGraphicsElement): RuntimeElement | undefined;
  variable(name: string): Variable | undefined;
  getValue(name: string): Variable['value'] | undefined;
  setValue(name: string, value: unknown, formattedValue?: string): void;
  /** Removes the graphic from its container and releases all listeners. */
  destroy(): void;
}
/** Creates a graphic in `container`. */
export declare function create(container: HTMLElement, settings?: Partial<Settings>): Graphic;
/** 2D affine matrix like the one of SVG and canvas (`a b c d e f`). */
interface EffectMatrix {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}
export declare const IDENTITY_MATRIX: EffectMatrix;
export declare function isIdentity({ a, b, c, d, e, f }: EffectMatrix): boolean;
/** What the variables of a composition do to one instance: a matrix and an opacity. */
interface InstanceEffect {
  /** Transformation in stage coordinates, applied after the placement of the box. */
  readonly matrix: EffectMatrix;
  readonly opacity: number;
}
/** Start values by variable path relative to an instance (see `CompositionItem.values`). */
type StartValues = Readonly<Record<string, VariableValue>>;
/** Content of a graphic or composition version, as delivered for a composition. */
export type CompositionContent = {
  readonly kind: 'graphic';
  readonly svg: DocumentContent;
  /** Graphic configuration (JSON text or parsed JSON). */
  readonly config: unknown;
  /** Image URLs by file name, see `Graphic.setAssetUrls`. */
  readonly assetUrls?: Readonly<Record<string, string>>;
  /** Root for relative image URLs, see `Graphic.setAssetRoot`. */
  readonly assetRoot?: string;
} | {
  readonly kind: 'composition';
  /** Composition configuration (JSON text or parsed JSON). */
  readonly config: unknown;
};
/**
 * Everything a composition shows: the root and the contents of all versions in its tree, each
 * once, keyed by `sourceKey`. A version used by several items is delivered only once.
 */
export interface CompositionBundle {
  readonly root: string;
  readonly contents: Readonly<Record<string, CompositionContent>>;
}
/**
 * Key of a version in `CompositionBundle.contents`: `<graphicId>@<version>` for portal
 * sources, the key itself for export sources (`"pumpe-v3"`).
 */
export declare function sourceKey(source: CompositionSource): string;
/** Format name in the manifest of an exported composition. */
export declare const MANIFEST_FORMAT = "cuttleskin-composition";
/**
 * Manifest of an exported composition (`<name>.composition.json`): the root and every content
 * of the tree once, with file paths relative to the manifest.
 */
export interface CompositionManifest {
  readonly format: typeof MANIFEST_FORMAT;
  readonly version: 1;
  readonly root: string;
  readonly contents: Readonly<Record<string, {
    readonly kind: 'graphic';
    readonly svg: string;
    readonly config: string;
    readonly assetRoot?: string;
  } | {
    readonly kind: 'composition';
    readonly config: string;
  }>>;
}
export interface CompositionOptions {
  /** Levels of compositions including the root; deeper trees are refused. Default 5. */
  readonly maxDepth?: number;
  /** Graphics in the whole tree; larger trees are refused. Default 200. */
  readonly maxInstances?: number;
}
/**
 * Events of a composition. Element events of all instances arrive as `element.<event>` with the
 * path of the element instead of its name (`pump1.button`, nested `station1.pump2.button`);
 * variable changes as `variable.change` with the path of the variable.
 */
export type CompositionEvents = EventMap & {
  ready: [];
  error: [error: unknown];
  'variable.change': [path: string, value: VariableValue, formattedValue: string];
  /** The own variables of this composition changed what one of its instances looks like. */
  'instance.effect': [id: string, effect: InstanceEffect];
};
/**
 * A variable with its path in the composition: of an instance (`pump1.speed`, `instance` is
 * the graphic) or of a composition itself (`position`, `instance` is that composition).
 */
export interface CompositionVariable {
  readonly path: string;
  readonly instance: Graphic | Composition;
  readonly name: string;
  /** Configuration as it is used; `defaultValue` is the start value where one is set. */
  readonly config: VariableConfig;
  /**
   * Default of the variable in its own graphic or composition, before start values of the
   * items above (`CompositionItem.values`) replaced it; e.g. to show what resetting gives.
   */
  readonly contentDefault: VariableValue | undefined;
}
/** Thrown when a composition cannot be built: missing content, cycle or exceeded limit. */
export declare class CompositionError extends Error {
  constructor(message: string);
}
/** Shared state while the tree of a composition is built. */
interface BuildContext {
  readonly bundle: CompositionBundle;
  readonly maxDepth: number;
  readonly maxInstances: number;
  /** Graphics created so far in the whole tree. */
  instances: number;
  /** Issues of all configurations, with paths prefixed by the instance path. */
  readonly issues: ConfigIssue[];
}
/**
 * Graphics and other compositions placed on a stage of fixed logical size, which is scaled
 * proportionally into the container. Every item is shown in its own shadow root, so that
 * equal IDs, gradients and styles of different graphics do not interfere. Variables and
 * events are addressed by path: the instance IDs from the root down, then the variable or
 * element name (`station1.pump2.speed`).
 */
export declare class Composition extends Observable<CompositionEvents> {
  #private;
  readonly container: HTMLElement;
  /**
   * Visible area of the stage: zooming and panning like for a graphic, in stage coordinates.
   * Events come as `view.zoomChange` and `view.viewportChange`.
   */
  readonly view: View;
  /**
   * Whether the stage is fitted into the container on every load and whenever the container is
   * resized (default). Switch it off to keep a zoom level chosen by the user.
   */
  autoFit: boolean;
  /** Replaces the content of `container`. `parent` is used for nested compositions. */
  constructor(container: HTMLElement, options?: CompositionOptions, parent?: EventSink);
  /** The loaded configuration of this composition (not of nested ones). */
  get config(): CompositionConfig | null;
  /**
   * Shows the composition `bundle.root` with everything it contains. Invalid entries of the
   * configurations are skipped and returned as issues, with the instance path in front.
   * Throws a `CompositionError` (and emits `error`) for missing content, cycles and exceeded
   * limits; then nothing is shown.
   */
  load(bundle: CompositionBundle): readonly ConfigIssue[];
  /**
   * Loads an exported composition: reads the manifest (`<name>.composition.json`), fetches all
   * files it lists in parallel, relative to the manifest, and shows the root like `load`.
   * Images of each graphic are resolved against its `assetRoot`, also relative to the manifest.
   */
  loadUrl(manifestUrl: string | URL): Promise<readonly ConfigIssue[]>;
  /**
   * Builds this composition from the content `key`. `ancestors` are the keys of the
   * compositions above it (cycle check), `prefix` its path for issues, `startValues` those of
   * its item in the parent. Internal: used by `load` and by the parent of a nested composition.
   */
  build(key: string, ancestors: readonly string[], context: BuildContext, prefix: string, startValues?: StartValues): void;
  /**
   * Scales the stage into the container, keeping its aspect ratio, and centers it;
   * `padding` in stage units on each side. Without `padding`, the last one given is used
   * (initially 0), also when fitting again on resizes.
   */
  fit(padding?: number): void;
  /**
   * Moves, resizes or rotates an instance of this composition without rebuilding anything,
   * e.g. while it is dragged in an editor. The content is fitted into the new box. Returns
   * `false` for an unknown instance.
   */
  place(id: string, box: Partial<Pick<CompositionItem, 'x' | 'y' | 'width' | 'height' | 'rotation'>>): boolean;
  /** The graphic or nested composition of an instance of this composition. */
  instance(id: string): Graphic | Composition | undefined;
  /**
   * Sets a variable by path: of the composition itself without a dot (`position`), of an
   * instance with its ID in front (`pump1.speed`, nested `station1.pump2.speed`).
   */
  setValue(path: string, value: unknown, formattedValue?: string): void;
  /** Value of a variable by path; `undefined` for unknown paths. */
  getValue(path: string): ReturnType<Graphic['getValue']>;
  /**
   * All variables with their paths: first the composition's own, then those of the instances
   * in drawing order.
   */
  variables(): CompositionVariable[];
  /**
   * What the composition's variables currently do to an instance, in stage units; no change
   * without variables. Used e.g. when rastering.
   */
  effectOf(id: string): InstanceEffect;
  /** Removes all instances; the stage stays empty until the next `load`. */
  clear(): void;
  destroy(): void;
}
/** Creates an empty composition in `container`; fill it with `load`. */
export declare function createComposition(container: HTMLElement, options?: CompositionOptions): Composition;
/** Options of the raster functions. */
export interface RasterOptions {
  /** Width of the image in pixels; the height follows from the aspect ratio of the content. */
  readonly width: number;
  /** Image type; browsers that cannot encode it return PNG (see the type of the blob). */
  readonly type?: 'image/webp' | 'image/png' | 'image/jpeg';
  /** Quality for WebP and JPEG, 0 to 1. Default 0.85. */
  readonly quality?: number;
  /** Fill behind the content, e.g. `#ffffff`; transparent by default (JPEG turns it black). */
  readonly background?: string;
}
/**
 * Bitmap of a graphic in its current state: every value the runtime has set (rotations,
 * colors, texts) is visible. The declared bounds of the graphic are drawn at `options.width`
 * pixels; images and `@font-face` fonts of the SVG are embedded first.
 */
export declare function rasterizeGraphic(graphic: Graphic, options: RasterOptions): Promise<Blob>;
/**
 * Bitmap of a composition in its current state, with the aspect ratio of its stage. Every
 * graphic is rastered on its own and drawn at its place and rotation.
 */
export declare function rasterizeComposition(composition: Composition, options: RasterOptions): Promise<Blob>;
/**
 * Sets the time zone for all charts on the page whose configuration says `auto` (the default);
 * charts with a fixed time zone keep it. Without an argument the charts use the time zone of the
 * device again. Unknown names are ignored with a warning.
 */
export declare function setTimeZone(name?: string): void;
/** Time zone set with `setTimeZone`; `undefined` if the application has set none. */
export declare function getTimeZone(): string | undefined;
/** Calls `listener` whenever `setTimeZone` changes the time zone; returns the unsubscribe function. */
export declare function onTimeZoneChange(listener: () => void): () => void;
/** Time zone a chart uses: its fixed one, else the one set by the application, else the device's. */
export declare function resolveTimeZone(configured: string | undefined): string;
/** Converts external input into the variable's type; `null` if it cannot be represented. */
export declare function convertValue(value: unknown, type: VariableType): VariableValue | null;
/** Clamps number values into the configured domain. */
export declare function sanitizeValue(value: VariableValue | null, config: VariableConfig): VariableValue | null;
/** Display text of a value; numbers are rounded to integers, series give their last value. */
export declare function formatValue(value: VariableValue | null): string;
/** Value used when no `defaultValue` is configured. */
export declare function domainDefault(config: VariableConfig): VariableValue;
/**
 * Behaviour of one transformation type (rotate, fill-color, ...).
 * Methods use method syntax on purpose, so specific types are assignable to `TransformType<unknown>`.
 */
export interface TransformType<V, A extends AttributeName = AttributeName> {
  /** Attributes read in `calculate`/`apply` and written in `apply`. */
  readonly attributes: readonly A[];
  /** Transformation value for a variable value; `defaults` are the element's unmodified attribute values. */
  calculate(value: VariableValue | null, defaults: AttributeValues<A>): V;
  /** Intermediate value of an animated transition. */
  interpolate(from: V, to: V, t: number): V;
  /** Attribute changes for a transformation value, based on the attribute values of the current frame. */
  apply(value: V, current: AttributeValues<A>): Partial<AttributeValues<A>>;
  /** Converts a bound variable's display text into a value; only types supporting `bind` define it. */
  fromText?(text: string): V;
}
/**
 * Creates the behaviour for the model's transformation type.
 * Frame values are trusted to match the type; validating them is the job of the config parser.
 */
export declare function createTransformType(model: TransformationModel, settings: Settings,
/** Followed path of `motion-path`. */
path?: SVGGeometryElement): TransformType<unknown>;
/** Applies new transformation values, either immediately or animated. */
export interface Updater<V> {
  update(next: V): void;
  destroy(): void;
}
/** Applies every value immediately. */
export declare function discreteUpdater<V>(apply: (value: V) => void): Updater<V>;
/**
 * Animates from the currently displayed value to the next one. The first value is applied immediately;
 * a new value during a running animation starts from the intermediate value reached so far.
 */
export declare function transitionUpdater<V>(transition: TransitionConfig, interpolate: (from: V, to: V, t: number) => V, apply: (value: V) => void): Updater<V>;
export type { CompositionParseResult, ConfigIssue, EffectMatrix, InstanceEffect, IssueParams, ParseResult };