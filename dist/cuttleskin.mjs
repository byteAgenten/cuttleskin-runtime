// config/settings.ts
const MODES = ["embedded", "editor"];
const IMAGE_RENDERINGS = ["quality", "speed"];
const DEFAULT_SETTINGS = Object.freeze({
	mode: "embedded",
	imageRendering: "quality"
});
function resolveSettings(overrides = {}) {
	return Object.freeze({
		...DEFAULT_SETTINGS,
		...overrides
	});
}
// config/graphic-config.ts
const EASING_NAMES = [
	"step",
	"linear",
	"easein",
	"easeout",
	"easeinout",
	"backin",
	"backout",
	"elastic",
	"bounce",
	"easeoutqart"
];
const VARIABLE_TYPES = [
	"number",
	"boolean",
	"text",
	"series",
	"xy"
];
const CHART_VARIABLE_TYPES = ["series", "xy"];
/** Whether values of the type are lists of points for charts (`series`, `xy`). */
function isChartVariableType(type) {
	return type === "series" || type === "xy";
}
/** Reserved frame names generated from the variable domain. */
/** Positions at the ends of a number variable's range; frames there follow range changes. */
const RANGE_ENDS = {
	min: "$min",
	max: "$max"
};
/** Whether the variable feeds charts (`series`, `xy`) rather than transformations. */
function isChartVariable(variable) {
	return isChartVariableType(variable.type);
}
const TRANSFORMATION_TYPES = [
	"translate",
	"rotate",
	"scale",
	"text",
	"image-url",
	"opacity",
	"fill-color",
	"stroke-color",
	"stroke-width",
	"motion-path"
];
const TRANSFORMATION_AXES = ["x", "y"];
/** Whether a transformation of `type` can be restricted to one axis. */
function hasAxis(type) {
	return type === "translate" || type === "scale";
}
const ANCHOR_NAMES = [
	"center",
	"top-left",
	"top",
	"top-right",
	"left",
	"right",
	"bottom-left",
	"bottom",
	"bottom-right"
];
/** Time zone value meaning: the one set by the application, else the one of the device. */
const AUTO_TIME_ZONE = "auto";
// config/frame-position.ts
/** Whether the position is one of the ends `$min`/`$max` of a number variable's range. */
function isRangeEnd(at) {
	return at === RANGE_ENDS.min || at === RANGE_ENDS.max;
}
/**
* Variable value at which a frame is located: `$min`/`$max` resolve to the range of a number
* variable, all other positions are values of the variable already.
*/
function resolveFramePosition(variable, at) {
	if (variable.type === "number") {
		if (at === RANGE_ENDS.min) return variable.minimum;
		if (at === RANGE_ENDS.max) return variable.maximum;
	}
	return at;
}
// config/parse/issues.ts
/** Thrown by strict parsing when the configuration contains issues. */
var ConfigError = class extends Error {
	issues;
	constructor(issues) {
		const summary = issues.map((issue) => `${issue.path}: ${issue.message}`).join("\n");
		super(`Invalid graphic configuration:\n${summary}`);
		this.name = "ConfigError";
		this.issues = issues;
	}
};
/** Marker for a value that failed validation; the issue has already been recorded. */
const INVALID = Symbol("invalid");
/** Collects issues and builds paths while walking the input. */
var IssueCollector = class {
	issues = [];
	add(path, message, code, params) {
		this.issues.push({
			path,
			message,
			code,
			...params ? { params } : {}
		});
		return INVALID;
	}
};
function joinPath$1(base, key) {
	if (typeof key === "number") return `${base}[${String(key)}]`;
	return base ? `${base}.${key}` : key;
}
// config/series.ts
/** Time as milliseconds since 1970: from a finite number or an ISO 8601 text; else `undefined`. */
function parseTime(value) {
	if (typeof value === "number") return Number.isFinite(value) ? value : void 0;
	if (typeof value !== "string" || !value.trim()) return void 0;
	const time = Date.parse(value);
	return Number.isNaN(time) ? void 0 : time;
}
function isRecord$3(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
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
function normalizeSeries(input) {
	let entries;
	let range;
	if (Array.isArray(input)) entries = input;
	else if (isRecord$3(input) && Array.isArray(input.points)) {
		entries = input.points;
		range = input;
	} else return null;
	const byTime = /* @__PURE__ */ new Map();
	for (const entry of entries) {
		if (!isRecord$3(entry)) continue;
		const t = parseTime(entry.t);
		const v = entry.v;
		if (t === void 0) continue;
		if (v !== null && !(typeof v === "number" && Number.isFinite(v))) continue;
		byTime.set(t, v);
	}
	const points = [...byTime].map(([t, v]) => ({
		t,
		v
	})).sort((a, b) => a.t - b.t);
	const from = parseTime(range?.from);
	const to = parseTime(range?.to);
	if (from !== void 0 && to !== void 0 && from >= to) return { points };
	return {
		...from === void 0 ? {} : { from },
		...to === void 0 ? {} : { to },
		points
	};
}
/** Finite number, also from a numeric text; else `undefined`. */
function parseX(value) {
	if (typeof value === "number") return Number.isFinite(value) ? value : void 0;
	if (typeof value !== "string" || !value.trim()) return void 0;
	const number = Number(value);
	return Number.isFinite(number) ? number : void 0;
}
/**
* Normalizes external x/y data: either a list of points `{ x, v }` or an object `{ points }`.
* `x` is a number (also as text), `v` a number or `null` (a gap).
*
* - Points are sorted by x; for duplicate x the last value wins.
* - Points without a valid x or with a value that is neither a number nor `null` are skipped.
*
* Returns `null` if the input is neither a list nor an object with a `points` list.
*/
function normalizeXy(input) {
	let entries;
	if (Array.isArray(input)) entries = input;
	else if (isRecord$3(input) && Array.isArray(input.points)) entries = input.points;
	else return null;
	const byX = /* @__PURE__ */ new Map();
	for (const entry of entries) {
		if (!isRecord$3(entry)) continue;
		const x = parseX(entry.x);
		const v = entry.v;
		if (x === void 0) continue;
		if (v !== null && !(typeof v === "number" && Number.isFinite(v))) continue;
		byX.set(x, v);
	}
	return { points: [...byX].map(([x, v]) => ({
		x,
		v
	})).sort((a, b) => a.x - b.x) };
}
// config/parse/primitives.ts
function isRecord$2(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function describe(value) {
	if (value === null) return "null";
	if (Array.isArray(value)) return "array";
	return typeof value;
}
function record(value, path, issues) {
	return isRecord$2(value) ? value : expectedType(issues, path, "object", value);
}
/** Records a value of the wrong type; `expected` is a type name like `object` or `number`. */
function expectedType(issues, path, expected, value) {
	const actual = describe(value);
	return issues.add(path, `Expected ${expected}, got ${actual}`, "config.expectedType", {
		expected,
		actual
	});
}
function string(value, path, issues) {
	return typeof value === "string" ? value : expectedType(issues, path, "string", value);
}
function nonEmptyString(value, path, issues) {
	const result = string(value, path, issues);
	if (result === INVALID) return INVALID;
	return result.trim() ? result : issues.add(path, "Must not be empty", "config.empty");
}
function finiteNumber(value, path, issues) {
	return typeof value === "number" && Number.isFinite(value) ? value : expectedType(issues, path, "finite number", value);
}
function boolean(value, path, issues) {
	return typeof value === "boolean" ? value : expectedType(issues, path, "boolean", value);
}
function oneOf(allowed, value, path, issues) {
	if (allowed.includes(value)) return value;
	const actual = typeof value === "string" ? JSON.stringify(value) : describe(value);
	const options = allowed.join(", ");
	return issues.add(path, `Expected one of ${options}, got ${actual}`, "config.expectedOneOf", {
		options,
		actual
	});
}
function point(value, path, issues) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const x = finiteNumber(input.x, joinPath$1(path, "x"), issues);
	const y = finiteNumber(input.y, joinPath$1(path, "y"), issues);
	return x === INVALID || y === INVALID ? INVALID : {
		x,
		y
	};
}
/** Validates each item; invalid items are dropped (their issues are recorded). */
function list(value, path, issues, item) {
	if (value === void 0 || value === null) return [];
	if (!Array.isArray(value)) {
		expectedType(issues, path, "array", value);
		return [];
	}
	const result = [];
	value.forEach((entry, index) => {
		const parsed = item(entry, joinPath$1(path, index));
		if (parsed !== INVALID) result.push(parsed);
	});
	return result;
}
/** Runs `parse` for a present value; `undefined` and `null` count as absent. */
function optional(value, parse) {
	return value === void 0 || value === null ? void 0 : parse(value);
}
// config/parse/upgrade-graphic-config.ts
/** Positions of the former reserved frame names. */
const RESERVED_POSITIONS = {
	$min: "$min",
	$max: "$max",
	$false: false,
	$true: true
};
/** Copy of `record` without the property `key`. */
function withoutKey(record, key) {
	return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
}
/**
* Converts one frame of the former object format (`name -> { at?, value, transition? }`) into
* an entry of the frame list. `keyFrames` are the named positions of the variable in the oldest
* format. Names that only repeat the position are dropped, other names are kept as `label`.
*/
function upgradeFrame(name, frame, keyFrames) {
	const at = Object.hasOwn(RESERVED_POSITIONS, name) ? RESERVED_POSITIONS[name] : "at" in frame ? frame.at : Object.hasOwn(keyFrames, name) ? keyFrames[name] : name.startsWith("$") ? name : void 0;
	const label = name.startsWith("$") || name === String(at) ? void 0 : name;
	const easing = frame.easing ?? frame.transition;
	return {
		...at === void 0 ? {} : { at },
		value: frame.value,
		...easing === void 0 || easing === null ? {} : { easing },
		...label === void 0 ? {} : { label }
	};
}
function upgradeTransformation(transformation, keyFramesByVariable) {
	if (!isRecord$2(transformation) || !isRecord$2(transformation.frames)) return transformation;
	const keyFrames = (typeof transformation.variable === "string" ? keyFramesByVariable.get(transformation.variable) : void 0) ?? {};
	let fallback;
	const frames = [];
	for (const [name, frame] of Object.entries(transformation.frames)) if (!isRecord$2(frame)) frames.push({
		at: name,
		value: frame
	});
	else if (name === "$default") fallback = frame.value;
	else frames.push(upgradeFrame(name, frame, keyFrames));
	const rest = withoutKey(transformation, "frames");
	const keepDefault = "default" in rest || fallback === void 0 || fallback === null;
	return {
		...rest,
		frames,
		...keepDefault ? {} : { default: fallback }
	};
}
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
function upgradeGraphicConfig(input) {
	if (!isRecord$2(input)) return input;
	const variables = Array.isArray(input.variables) ? input.variables : [];
	const transformations = Array.isArray(input.transformations) ? input.transformations : [];
	const keyFramesByVariable = /* @__PURE__ */ new Map();
	for (const variable of variables) if (isRecord$2(variable) && "keyFrames" in variable && typeof variable.name === "string") keyFramesByVariable.set(variable.name, isRecord$2(variable.keyFrames) ? variable.keyFrames : {});
	const formerFrames = transformations.some((transformation) => isRecord$2(transformation) && isRecord$2(transformation.frames));
	if (keyFramesByVariable.size === 0 && !formerFrames) return input;
	return {
		...input,
		...Array.isArray(input.variables) ? { variables: variables.map((variable) => {
			if (!isRecord$2(variable) || !("keyFrames" in variable)) return variable;
			return withoutKey(variable, "keyFrames");
		}) } : {},
		...Array.isArray(input.transformations) ? { transformations: transformations.map((transformation) => upgradeTransformation(transformation, keyFramesByVariable)) } : {}
	};
}
// config/parse/parse-graphic-config.ts
const SCALAR_VALUE_PARSERS = {
	number: finiteNumber,
	boolean,
	text: string
};
const parseSeries = (value, path, issues) => normalizeSeries(value) ?? issues.add(path, "Expected a list of points { t, v } or an object with points", "config.expectedSeries");
const parseXy = (value, path, issues) => normalizeXy(value) ?? issues.add(path, "Expected a list of points { x, v } or an object with points", "config.expectedXy");
const VARIABLE_VALUE_PARSERS = {
	...SCALAR_VALUE_PARSERS,
	series: parseSeries,
	xy: parseXy
};
const FRAME_VALUE_PARSERS = {
	translate: point,
	scale: point,
	rotate: finiteNumber,
	"stroke-width": finiteNumber,
	opacity: (value, path, issues) => {
		const result = finiteNumber(value, path, issues);
		if (result === INVALID) return INVALID;
		return result >= 0 && result <= 1 ? result : issues.add(path, "Opacity must be between 0 and 1", "config.opacityRange");
	},
	"fill-color": nonEmptyString,
	"stroke-color": nonEmptyString,
	text: string,
	"image-url": string,
	"motion-path": (value, path, issues) => {
		const result = finiteNumber(value, path, issues);
		if (result === INVALID) return INVALID;
		return result >= 0 && result <= 100 ? result : issues.add(path, "Path position must be between 0 and 100 (percent)", "config.pathPositionRange");
	}
};
/**
* Position (`at`) of a frame: a number within the range or `$min`/`$max` for number variables,
* `false`/`true` for boolean variables, any text for text variables.
*/
function parseFramePosition(value, path, issues, variable) {
	if (value === void 0 || value === null) return issues.add(path, "Missing frame position", "config.missingFramePosition");
	if (variable.type === "number") {
		if (value === RANGE_ENDS.min || value === RANGE_ENDS.max) return value;
		if (typeof value !== "number") return issues.add(path, `Expected a number, ${RANGE_ENDS.min} or ${RANGE_ENDS.max}`, "config.expectedFramePosition", {
			min: RANGE_ENDS.min,
			max: RANGE_ENDS.max
		});
		const at = finiteNumber(value, path, issues);
		if (at === INVALID) return INVALID;
		if (at < variable.minimum || at > variable.maximum) return issues.add(path, `Position must be between ${String(variable.minimum)} and ${String(variable.maximum)}`, "config.positionRange", {
			minimum: variable.minimum,
			maximum: variable.maximum
		});
		return at;
	}
	return SCALAR_VALUE_PARSERS[variable.type](value, path, issues);
}
function parseVariable(value, path, issues, names) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const name = nonEmptyString(input.name, joinPath$1(path, "name"), issues);
	const type = oneOf(VARIABLE_TYPES, input.type, joinPath$1(path, "type"), issues);
	if (name === INVALID || type === INVALID) return INVALID;
	if (names.has(name)) return issues.add(joinPath$1(path, "name"), `Duplicate variable name: ${name}`, "config.duplicateVariable", { name });
	const parseValue = VARIABLE_VALUE_PARSERS[type];
	const defaultValue = optional(input.defaultValue, (v) => parseValue(v, joinPath$1(path, "defaultValue"), issues));
	if (defaultValue === INVALID) return INVALID;
	const common = {
		name,
		...defaultValue === void 0 ? {} : { defaultValue }
	};
	let result;
	if (type === "number") {
		const minimum = finiteNumber(input.minimum, joinPath$1(path, "minimum"), issues);
		const maximum = finiteNumber(input.maximum, joinPath$1(path, "maximum"), issues);
		if (minimum === INVALID || maximum === INVALID) return INVALID;
		if (minimum > maximum) return issues.add(joinPath$1(path, "maximum"), "Maximum must not be less than minimum", "config.maximumBelowMinimum");
		result = {
			...common,
			type,
			minimum,
			maximum
		};
	} else result = {
		...common,
		type
	};
	names.add(name);
	return result;
}
/**
* Number of one axis. A point is accepted as well and counts with its coordinate on that axis:
* configurations restricted to an axis while their frames still held points stay usable
* instead of losing the whole transformation.
*/
function axisNumber(axis) {
	return (value, path, issues) => {
		if (typeof value === "object" && value !== null && !Array.isArray(value)) {
			const single = value[axis];
			if (typeof single === "number") return finiteNumber(single, `${path}.${axis}`, issues);
		}
		return finiteNumber(value, path, issues);
	};
}
/** Parser of frame values and `default`: single numbers when restricted to one axis. */
function frameValueParser(type, axis) {
	return axis !== void 0 && hasAxis(type) ? axisNumber(axis) : FRAME_VALUE_PARSERS[type];
}
function parseFrames(value, path, issues, parseValue, variable) {
	if (value === void 0 || value === null) return [];
	if (!Array.isArray(value)) return expectedType(issues, path, "array", value);
	const result = [];
	const taken = /* @__PURE__ */ new Map();
	let valid = true;
	for (const [index, entry] of value.entries()) {
		const framePath = joinPath$1(path, String(index));
		const frame = record(entry, framePath, issues);
		if (frame === INVALID) {
			valid = false;
			continue;
		}
		const at = parseFramePosition(frame.at, joinPath$1(framePath, "at"), issues, variable);
		const parsedValue = frame.value === null ? null : parseValue(frame.value, joinPath$1(framePath, "value"), issues);
		const easing = optional(frame.easing, (v) => oneOf(EASING_NAMES, v, joinPath$1(framePath, "easing"), issues));
		const label = optional(frame.label, (v) => string(v, joinPath$1(framePath, "label"), issues));
		if (at === INVALID || parsedValue === INVALID || easing === INVALID || label === INVALID) {
			valid = false;
			continue;
		}
		const position = resolveFramePosition(variable, at);
		const other = taken.get(position);
		if (other !== void 0) {
			issues.add(joinPath$1(framePath, "at"), `Frame ${String(other)} is already at this position`, "config.framePositionTaken", { frame: other });
			valid = false;
			continue;
		}
		taken.set(position, index);
		result.push({
			at,
			value: parsedValue,
			...easing === void 0 ? {} : { easing },
			...label === void 0 || label === "" ? {} : { label }
		});
	}
	return valid ? result : INVALID;
}
function parseTransition(value, path, issues) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const duration = finiteNumber(input.duration, joinPath$1(path, "duration"), issues);
	const easing = oneOf(EASING_NAMES, input.easing ?? "linear", joinPath$1(path, "easing"), issues);
	if (duration === INVALID || easing === INVALID) return INVALID;
	if (duration < 0) return issues.add(joinPath$1(path, "duration"), "Duration must not be negative", "config.negativeDuration");
	return {
		duration,
		easing
	};
}
function parseAnchor(value, path, issues) {
	return typeof value === "string" ? oneOf(ANCHOR_NAMES, value, path, issues) : point(value, path, issues);
}
/** Accepts `true` and the legacy editor export value `"value"`. */
function parseBind(value, path, issues) {
	if (value === "value") return true;
	return boolean(value, path, issues);
}
/** `path` is required for `motion-path` and not used by other types. */
function parsePathOption(type, value, path, issues) {
	if (type !== "motion-path") return void 0;
	if (value === void 0 || value === null) return issues.add(path, "Missing path element for motion-path", "config.missingMotionPath");
	return nonEmptyString(value, path, issues);
}
function parseTransformation(value, path, issues, variables) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const type = oneOf(TRANSFORMATION_TYPES, input.type, joinPath$1(path, "type"), issues);
	const element = nonEmptyString(input.element, joinPath$1(path, "element"), issues);
	const variableName = nonEmptyString(input.variable, joinPath$1(path, "variable"), issues);
	if (type === INVALID || element === INVALID || variableName === INVALID) return INVALID;
	const variable = variables.get(variableName);
	if (!variable) return issues.add(joinPath$1(path, "variable"), `Unknown variable: ${variableName}`, "config.unknownVariable", { name: variableName });
	if (isChartVariable(variable)) return issues.add(joinPath$1(path, "variable"), `Variable ${variableName} of type ${variable.type} drives charts, not transformations`, "config.seriesTransformation", { name: variableName });
	const at = (key) => joinPath$1(path, key);
	const name = optional(input.name, (v) => nonEmptyString(v, at("name"), issues));
	const axis = hasAxis(type) ? optional(input.axis, (v) => oneOf(TRANSFORMATION_AXES, v, at("axis"), issues)) : void 0;
	if (axis === INVALID) return INVALID;
	const parseValue = frameValueParser(type, axis);
	const frames = parseFrames(input.frames, at("frames"), issues, parseValue, variable);
	const fallback = optional(input.default, (v) => parseValue(v, at("default"), issues));
	const priority = optional(input.priority, (v) => finiteNumber(v, at("priority"), issues));
	const transition = optional(input.transition, (v) => parseTransition(v, at("transition"), issues));
	const bind = optional(input.bind, (v) => parseBind(v, at("bind"), issues));
	const origin = optional(input.origin, (v) => parseAnchor(v, at("origin"), issues));
	const pathId = parsePathOption(type, input.path, at("path"), issues);
	const orient = type === "motion-path" ? optional(input.orient, (v) => boolean(v, at("orient"), issues)) : void 0;
	if (name === INVALID || frames === INVALID || fallback === INVALID || priority === INVALID || transition === INVALID || bind === INVALID || origin === INVALID || pathId === INVALID || orient === INVALID) return INVALID;
	return {
		type,
		element,
		variable: variableName,
		frames,
		...fallback === void 0 ? {} : { default: fallback },
		...name === void 0 ? {} : { name },
		...priority === void 0 ? {} : { priority },
		...transition === void 0 ? {} : { transition },
		...bind === true ? { bind } : {},
		...origin === void 0 ? {} : { origin },
		...pathId === void 0 ? {} : { path: pathId },
		...orient === true ? { orient } : {},
		...axis === void 0 ? {} : { axis }
	};
}
function parseElement(value, path, issues, ids) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const id = nonEmptyString(input.id, joinPath$1(path, "id"), issues);
	if (id === INVALID) return INVALID;
	if (ids.has(id)) return issues.add(joinPath$1(path, "id"), `Duplicate element id: ${id}`, "config.duplicateId", { id });
	const name = optional(input.name, (v) => nonEmptyString(v, joinPath$1(path, "name"), issues));
	if (name === INVALID) return INVALID;
	const eventsPath = joinPath$1(path, "events");
	const before = issues.issues.length;
	const events = list(input.events, eventsPath, issues, (v, p) => nonEmptyString(v, p, issues));
	if (issues.issues.length > before) return INVALID;
	ids.add(id);
	return {
		id,
		...name === void 0 ? {} : { name },
		...events.length ? { events } : {}
	};
}
/** Whether `name` is a time zone known to `Intl`, e.g. `Europe/Berlin` or `UTC`. */
function isTimeZone$1(name) {
	try {
		new Intl.DateTimeFormat("en", { timeZone: name });
		return true;
	} catch {
		return false;
	}
}
/** Optional element ID, e.g. a tick template. */
function optionalId(value, path, issues) {
	return optional(value, (v) => nonEmptyString(v, path, issues));
}
function parseAxisBase(input, path, issues) {
	const majorTick = optionalId(input.majorTick, joinPath$1(path, "majorTick"), issues);
	const minorTick = optionalId(input.minorTick, joinPath$1(path, "minorTick"), issues);
	const maxTicksPath = joinPath$1(path, "maxTicks");
	const maxTicks = optional(input.maxTicks, (v) => {
		const result = finiteNumber(v, maxTicksPath, issues);
		if (result === INVALID) return INVALID;
		return Number.isInteger(result) && result >= 2 ? result : issues.add(maxTicksPath, "Must be a whole number of at least 2", "config.maxTicksRange");
	});
	if (majorTick === INVALID || minorTick === INVALID || maxTicks === INVALID) return INVALID;
	return {
		...majorTick === void 0 ? {} : { majorTick },
		...minorTick === void 0 ? {} : { minorTick },
		...maxTicks === void 0 ? {} : { maxTicks }
	};
}
function parseTimeAxis(value, path, issues) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const base = parseAxisBase(input, path, issues);
	const zonePath = joinPath$1(path, "timeZone");
	const timeZone = optional(input.timeZone, (v) => {
		const name = nonEmptyString(v, zonePath, issues);
		if (name === INVALID) return INVALID;
		return name === "auto" || isTimeZone$1(name) ? name : issues.add(zonePath, `Unknown time zone: ${name}`, "config.unknownTimeZone", { name });
	});
	if (base === INVALID || timeZone === INVALID) return INVALID;
	return {
		...base,
		...timeZone === void 0 ? {} : { timeZone }
	};
}
function parseValueAxis(value, path, issues) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const base = parseAxisBase(input, path, issues);
	const minimum = optional(input.minimum, (v) => finiteNumber(v, joinPath$1(path, "minimum"), issues));
	const maximum = optional(input.maximum, (v) => finiteNumber(v, joinPath$1(path, "maximum"), issues));
	if (base === INVALID || minimum === INVALID || maximum === INVALID) return INVALID;
	if (minimum !== void 0 && maximum !== void 0 && maximum <= minimum) return issues.add(joinPath$1(path, "maximum"), "Maximum must be greater than minimum", "config.maximumBelowMinimum");
	return {
		...base,
		...minimum === void 0 ? {} : { minimum },
		...maximum === void 0 ? {} : { maximum }
	};
}
function parseChart(value, path, issues, variables) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const at = (key) => joinPath$1(path, key);
	const variableName = nonEmptyString(input.variable, at("variable"), issues);
	const plot = optionalId(input.plot, at("plot"), issues);
	if (variableName === INVALID || plot === INVALID) return INVALID;
	const variable = variables.get(variableName);
	if (!variable) return issues.add(at("variable"), `Unknown variable: ${variableName}`, "config.unknownVariable", { name: variableName });
	if (!isChartVariableType(variable.type)) return issues.add(at("variable"), `Chart needs a series or xy variable: ${variableName}`, "config.expectedSeriesVariable", { name: variableName });
	const xy = variable.type === "xy";
	const wrongAxis = xy ? "timeAxis" : "xAxis";
	if (input[wrongAxis] !== void 0) return issues.add(at(wrongAxis), xy ? "An xy chart has an xAxis, not a timeAxis" : "A series chart has a timeAxis, not an xAxis", "config.chartAxisMismatch", {
		name: variableName,
		type: variable.type
	});
	const name = optional(input.name, (v) => nonEmptyString(v, at("name"), issues));
	const series = optionalId(input.series, at("series"), issues);
	const area = optionalId(input.area, at("area"), issues);
	const point = optionalId(input.point, at("point"), issues);
	const timeAxis = optional(input.timeAxis, (v) => parseTimeAxis(v, at("timeAxis"), issues));
	const xAxis = optional(input.xAxis, (v) => parseValueAxis(v, at("xAxis"), issues));
	const valueAxis = optional(input.valueAxis, (v) => parseValueAxis(v, at("valueAxis"), issues));
	const pointX = !xy && input.pointX !== void 0 ? issues.add(at("pointX"), "Only xy charts have a pointX", "config.pointXNeedsXy") : optional(input.pointX, (v) => numberVariableName(v, at("pointX"), issues, variables));
	const pointValue = optional(input.pointValue, (v) => numberVariableName(v, at("pointValue"), issues, variables));
	const before = issues.issues.length;
	const placeholders = list(input.placeholders, at("placeholders"), issues, (v, p) => nonEmptyString(v, p, issues));
	if (name === INVALID || series === INVALID || area === INVALID || point === INVALID || timeAxis === INVALID || xAxis === INVALID || valueAxis === INVALID || pointX === INVALID || pointValue === INVALID || issues.issues.length > before) return INVALID;
	return {
		...name === void 0 ? {} : { name },
		variable: variableName,
		...plot === void 0 ? {} : { plot },
		...series === void 0 ? {} : { series },
		...area === void 0 ? {} : { area },
		...point === void 0 ? {} : { point },
		...pointX === void 0 ? {} : { pointX },
		...pointValue === void 0 ? {} : { pointValue },
		...timeAxis === void 0 ? {} : { timeAxis },
		...xAxis === void 0 ? {} : { xAxis },
		...valueAxis === void 0 ? {} : { valueAxis },
		...placeholders.length ? { placeholders } : {}
	};
}
/** Name of a number variable, e.g. the position of a chart's point. */
function numberVariableName(value, path, issues, variables) {
	const name = nonEmptyString(value, path, issues);
	if (name === INVALID) return INVALID;
	const variable = variables.get(name);
	if (!variable) return issues.add(path, `Unknown variable: ${name}`, "config.unknownVariable", { name });
	return variable.type === "number" ? name : issues.add(path, `Expected a number variable: ${name}`, "config.expectedNumberVariable", { name });
}
function parseSettings(value, path, issues) {
	const input = record(value, path, issues);
	if (input === INVALID) return INVALID;
	const mode = optional(input.mode, (v) => oneOf(MODES, v, joinPath$1(path, "mode"), issues));
	const imageRendering = optional(input.imageRendering, (v) => oneOf(IMAGE_RENDERINGS, v, joinPath$1(path, "imageRendering"), issues));
	if (mode === INVALID || imageRendering === INVALID) return INVALID;
	return {
		...mode === void 0 ? {} : { mode },
		...imageRendering === void 0 ? {} : { imageRendering }
	};
}
const EMPTY_CONFIG$1 = Object.freeze({
	variables: [],
	transformations: []
});
/**
* Validates a graphic configuration (already parsed JSON) and normalizes legacy editor output.
* Invalid variables, transformations and elements are dropped as a whole and reported in `issues`;
* transformations referencing a dropped or unknown variable are dropped as well.
*/
function parseGraphicConfig(input) {
	const issues = new IssueCollector();
	const root = record(upgradeGraphicConfig(input), "", issues);
	if (root === INVALID) return {
		config: EMPTY_CONFIG$1,
		issues: issues.issues
	};
	const variableNames = /* @__PURE__ */ new Set();
	const variables = list(root.variables, "variables", issues, (v, p) => parseVariable(v, p, issues, variableNames));
	const variablesByName = new Map(variables.map((variable) => [variable.name, variable]));
	const transformations = list(root.transformations, "transformations", issues, (v, p) => parseTransformation(v, p, issues, variablesByName));
	const charts = list(root.charts, "charts", issues, (v, p) => parseChart(v, p, issues, variablesByName));
	const elementIds = /* @__PURE__ */ new Set();
	const elements = list(root.elements, "elements", issues, (v, p) => parseElement(v, p, issues, elementIds));
	const settings = optional(root.settings, (v) => parseSettings(v, "settings", issues));
	return {
		config: {
			variables,
			transformations,
			...charts.length ? { charts } : {},
			...elements.length ? { elements } : {},
			...settings === void 0 || settings === INVALID ? {} : { settings }
		},
		issues: issues.issues
	};
}
/** Parses JSON text; syntax errors are reported as an issue with an empty configuration. */
function parseGraphicConfigJson(text) {
	let input;
	try {
		input = JSON.parse(text);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return {
			config: EMPTY_CONFIG$1,
			issues: [{
				path: "",
				message: `Invalid JSON: ${message}`,
				code: "config.invalidJson",
				params: { message }
			}]
		};
	}
	return parseGraphicConfig(input);
}
/** Like `parseGraphicConfig`, but throws a `ConfigError` if there is any issue. */
function parseGraphicConfigStrict(input) {
	const { config, issues } = parseGraphicConfig(input);
	if (issues.length) throw new ConfigError(issues);
	return config;
}
// config/safe-url.ts
/** URL schemes allowed in links and image references of graphics; relative URLs have none. */
const SAFE_SCHEMES = /* @__PURE__ */ new Set([
	"http",
	"https",
	"blob"
]);
/** Images as data URLs; an SVG image runs no script when shown through `<image>`. */
const SAFE_DATA_URL = /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]/i;
/**
* Whether a URL may be used as `href` in a graphic: relative URLs and fragments, `http(s):`,
* `blob:` and data URLs of images. Everything else, in particular `javascript:`, is refused.
* Whitespace and control characters are ignored like browsers do (`java\tscript:`).
*/
function isSafeUrl(value) {
	const url = value.replace(/[\u0000- \u007f]/g, "");
	const scheme = /^([a-z][a-z\d+.-]*):/i.exec(url)?.[1]?.toLowerCase();
	if (scheme === void 0) return true;
	if (scheme === "data") return SAFE_DATA_URL.test(url);
	return SAFE_SCHEMES.has(scheme);
}
// config/composition-config.ts
/** Transformations that move, turn, scale or fade whole instances. */
const COMPOSITION_TRANSFORMATION_TYPES = [
	"translate",
	"rotate",
	"scale",
	"opacity",
	"motion-path"
];
/**
* Format of instance IDs: a letter, then letters, digits and `_`. No dot: it separates the
* levels of a path such as `station1.pump2.speed`.
*/
const INSTANCE_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
/** Separator of the levels in variable and element paths of compositions. */
const PATH_SEPARATOR = ".";
// config/parse/parse-composition-config.ts
const EMPTY_COMPOSITION = {
	stage: {
		width: 1920,
		height: 1080
	},
	items: []
};
function positiveNumber(value, path, issues) {
	const parsed = finiteNumber(value, path, issues);
	if (parsed === INVALID) return INVALID;
	return parsed > 0 ? parsed : issues.add(path, "Must be greater than 0", "config.notPositive");
}
function parseStage(value, path, issues) {
	const stage = record(value, path, issues);
	if (stage === INVALID) return INVALID;
	const width = positiveNumber(stage.width, joinPath$1(path, "width"), issues);
	const height = positiveNumber(stage.height, joinPath$1(path, "height"), issues);
	return width === INVALID || height === INVALID ? INVALID : {
		width,
		height
	};
}
function parseSource(value, path, issues) {
	if (typeof value === "string") return nonEmptyString(value, path, issues);
	const source = record(value, path, issues);
	if (source === INVALID) return INVALID;
	const graphicId = nonEmptyString(source.graphicId, joinPath$1(path, "graphicId"), issues);
	const versionPath = joinPath$1(path, "version");
	const version = finiteNumber(source.version, versionPath, issues);
	if (version !== INVALID && (!Number.isInteger(version) || version < 1)) {
		issues.add(versionPath, "Must be a whole number of at least 1", "config.versionNumber");
		return INVALID;
	}
	return graphicId === INVALID || version === INVALID ? INVALID : {
		graphicId,
		version
	};
}
function parseInstanceId(value, path, issues, taken) {
	const id = nonEmptyString(value, path, issues);
	if (id === INVALID) return INVALID;
	if (!INSTANCE_ID_PATTERN.test(id)) return issues.add(path, `Invalid instance id "${id}": a letter, then letters, digits or _`, "config.instanceIdFormat", { id });
	if (taken.has(id)) return issues.add(path, `Duplicate instance id: ${id}`, "config.duplicateInstanceId", { id });
	taken.add(id);
	return id;
}
function parseItem(value, path, issues, taken) {
	const item = record(value, path, issues);
	if (item === INVALID) return INVALID;
	const source = parseSource(item.source, joinPath$1(path, "source"), issues);
	const x = finiteNumber(item.x, joinPath$1(path, "x"), issues);
	const y = finiteNumber(item.y, joinPath$1(path, "y"), issues);
	const width = positiveNumber(item.width, joinPath$1(path, "width"), issues);
	const height = positiveNumber(item.height, joinPath$1(path, "height"), issues);
	const rotation = optional(item.rotation, (v) => finiteNumber(v, joinPath$1(path, "rotation"), issues));
	if (source === INVALID || x === INVALID || y === INVALID || width === INVALID || height === INVALID || rotation === INVALID) return INVALID;
	const id = parseInstanceId(item.id, joinPath$1(path, "id"), issues, taken);
	if (id === INVALID) return INVALID;
	const values = parseItemValues(item.values, joinPath$1(path, "values"), issues);
	const locked = item.locked === true;
	return {
		id,
		source,
		x,
		y,
		width,
		height,
		rotation: rotation ?? 0,
		...values === void 0 ? {} : { values },
		...locked ? { locked } : {}
	};
}
/**
* Start values of an instance: variable paths with a number, true/false or a text. Invalid
* entries are dropped one by one and reported, the instance stays; whether the variables exist
* is only known with the content (the portal checks it on save, the runtime ignores unknown
* ones). Without valid entries the field is left out.
*/
function parseItemValues(value, path, issues) {
	if (value === void 0 || value === null) return void 0;
	const entries = record(value, path, issues);
	if (entries === INVALID) return void 0;
	const values = {};
	for (const [name, entry] of Object.entries(entries)) if (typeof entry === "boolean" || typeof entry === "string" || typeof entry === "number" && Number.isFinite(entry)) values[name] = entry;
	else issues.add(joinPath$1(path, name), "Expected a number, true/false or a text", "config.invalidStartValue", { name });
	return Object.keys(values).length > 0 ? values : void 0;
}
/**
* Validates a composition configuration (parsed JSON). Like graphic configurations, invalid
* items are dropped and reported as issues; a missing or invalid stage falls back to
* 1920 × 1080.
*/
function parseCompositionConfig(input) {
	const issues = new IssueCollector();
	const root = record(input, "", issues);
	if (root === INVALID) return {
		config: EMPTY_COMPOSITION,
		issues: issues.issues
	};
	const stage = parseStage(root.stage, "stage", issues);
	const taken = /* @__PURE__ */ new Set();
	const items = list(root.items, "items", issues, (value, path) => parseItem(value, path, issues, taken));
	const paths = list(root.paths, "paths", issues, (value, path) => parsePath(value, path, issues, taken));
	const { config: animated, issues: animatedIssues } = parseGraphicConfig({
		variables: root.variables ?? [],
		transformations: root.transformations ?? []
	});
	for (const issue of animatedIssues) issues.issues.push(issue);
	const itemIds = new Set(items.map((item) => item.id));
	const pathNames = new Set(paths.map((entry) => entry.name));
	const transformations = animated.transformations.filter((transformation, index) => isInstanceTransformation(transformation, `transformations[${String(index)}]`, {
		issues,
		itemIds,
		pathNames
	}));
	return {
		config: {
			stage: stage === INVALID ? EMPTY_COMPOSITION.stage : stage,
			items,
			...animated.variables.length ? { variables: animated.variables } : {},
			...transformations.length ? { transformations } : {},
			...paths.length ? { paths } : {}
		},
		issues: issues.issues
	};
}
/** A path of the stage; its name must differ from instance IDs and other paths. */
function parsePath(value, path, issues, taken) {
	const entry = record(value, path, issues);
	if (entry === INVALID) return INVALID;
	const d = nonEmptyString(entry.d, joinPath$1(path, "d"), issues);
	if (d === INVALID) return INVALID;
	const name = parseInstanceId(entry.name, joinPath$1(path, "name"), issues, taken);
	return name === INVALID ? INVALID : {
		name,
		d
	};
}
/**
* Whether a parsed transformation can be applied to an instance: an allowed type, an existing
* instance as target and, for `motion-path`, an existing path. Reports the reason otherwise.
*/
function isInstanceTransformation(transformation, path, context) {
	const { issues, itemIds, pathNames } = context;
	if (!COMPOSITION_TRANSFORMATION_TYPES.includes(transformation.type)) {
		issues.add(joinPath$1(path, "type"), `Transformation type not available for instances: ${transformation.type}`, "config.instanceTransformationType", { type: transformation.type });
		return false;
	}
	if (!itemIds.has(transformation.element)) {
		issues.add(joinPath$1(path, "element"), `Unknown instance: ${transformation.element}`, "config.unknownInstance", { id: transformation.element });
		return false;
	}
	if (transformation.type === "motion-path" && (transformation.path === void 0 || !pathNames.has(transformation.path))) {
		issues.add(joinPath$1(path, "path"), `Unknown path: ${String(transformation.path)}`, "config.unknownPath", { name: String(transformation.path) });
		return false;
	}
	return true;
}
// src/util/easing.ts
const BACK_OVERSHOOT = 1.70158;
function cubeRoot(value) {
	return Math.sign(value) * Math.pow(Math.abs(value), 1 / 3);
}
/** Curves match the former Snap.svg `mina` easings so existing graphics animate identically. */
const EASINGS = Object.freeze({
	step: () => 0,
	linear: (t) => t,
	easein: (t) => Math.pow(t, 1.7),
	easeout: (t) => Math.pow(t, .48),
	easeinout: (t) => {
		if (t === 0 || t === 1) return t;
		const q = .48 - t / 1.04;
		const root = Math.sqrt(.1734 + q * q);
		const x = cubeRoot(root - q) + cubeRoot(-root - q) + .5;
		return (1 - x) * 3 * x * x + x * x * x;
	},
	backin: (t) => {
		if (t === 1) return 1;
		return t * t * (2.70158 * t - BACK_OVERSHOOT);
	},
	backout: (t) => {
		if (t === 0) return 0;
		const u = t - 1;
		return u * u * (2.70158 * u + BACK_OVERSHOOT) + 1;
	},
	elastic: (t) => {
		if (t === 0 || t === 1) return t;
		return Math.pow(2, -10 * t) * Math.sin((t - .075) * (2 * Math.PI) / .3) + 1;
	},
	bounce: (t) => {
		const s = 7.5625;
		const p = 2.75;
		if (t < 1 / p) return s * t * t;
		if (t < 2 / p) {
			const u = t - 1.5 / p;
			return s * u * u + .75;
		}
		if (t < 2.5 / p) {
			const u = t - 2.25 / p;
			return s * u * u + .9375;
		}
		const u = t - 2.625 / p;
		return s * u * u + .984375;
	},
	easeoutqart: (t) => {
		const u = t - 1;
		return 1 - u * u * u * u;
	}
});
function isEasingName(name) {
	return EASING_NAMES.includes(name);
}
/** Resolves an easing by name; unknown or missing names fall back to `linear`. */
function resolveEasing(name) {
	return isEasingName(name) ? EASINGS[name] : EASINGS.linear;
}
// src/util/animate.ts
function animate(options) {
	const { duration, easing = EASINGS.linear, onUpdate, onComplete } = options;
	let frameId;
	let running = true;
	const finish = () => {
		running = false;
		onUpdate(1);
		onComplete?.();
	};
	if (!(duration > 0)) finish();
	else {
		const start = performance.now();
		const tick = (now) => {
			const t = Math.min(Math.max((now - start) / duration, 0), 1);
			if (t >= 1) {
				frameId = void 0;
				finish();
				return;
			}
			onUpdate(easing(t));
			frameId = requestAnimationFrame(tick);
		};
		frameId = requestAnimationFrame(tick);
	}
	return {
		stop() {
			running = false;
			if (frameId !== void 0) cancelAnimationFrame(frameId);
			frameId = void 0;
		},
		get running() {
			return running;
		}
	};
}
// src/util/assert.ts
function assert(condition, message) {
	if (!condition) throw new Error(message);
}
// src/util/assets.ts
const SCHEME = /^[a-z][\w.+-]*:/i;
function assetName(url) {
	return url.split("/").at(-1) ?? url;
}
/**
* Resolves asset names relative to `root` (e.g. `assets/`). Names listed in `urls` resolve to
* their own URL instead, e.g. content-addressed URLs that do not end with the name.
*/
function createAssetResolver(root = "", urls = {}) {
	const byName = new Map(Object.entries(urls));
	const byUrl = new Map([...byName].map(([name, url]) => [url, name]));
	return Object.freeze({
		resolve(nameOrUrl) {
			if (SCHEME.test(nameOrUrl)) return nameOrUrl;
			const name = assetName(nameOrUrl);
			return byName.get(name) ?? root + name;
		},
		nameOf: (url) => byUrl.get(url) ?? assetName(url)
	});
}
// src/util/color.ts
const cache = /* @__PURE__ */ new Map();
let context;
function getContext() {
	context ??= new OffscreenCanvas(1, 1).getContext("2d");
	return context;
}
const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const RGBA = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;
function parseSerialized(value) {
	const hex = HEX.exec(value);
	if (hex) {
		const [, r = "", g = "", b = ""] = hex;
		return {
			r: parseInt(r, 16),
			g: parseInt(g, 16),
			b: parseInt(b, 16),
			opacity: 1
		};
	}
	const rgba = RGBA.exec(value);
	if (rgba) {
		const [, r = "", g = "", b = "", a] = rgba;
		return {
			r: Number(r),
			g: Number(g),
			b: Number(b),
			opacity: a === void 0 ? 1 : Number(a)
		};
	}
	return null;
}
/**
* Parses any CSS color (hex, rgb(), hsl(), named colors, ...) using the browser's canvas color parser.
* Returns `null` for `none` and invalid values.
*/
function parseColor(value) {
	const key = value.trim().toLowerCase();
	const cached = cache.get(key);
	if (cached !== void 0) return cached;
	let result = null;
	const ctx = getContext();
	if (ctx && key !== "" && key !== "none") {
		ctx.fillStyle = "#000000";
		ctx.fillStyle = key;
		const first = ctx.fillStyle;
		ctx.fillStyle = "#ffffff";
		ctx.fillStyle = key;
		if (first === ctx.fillStyle) result = parseSerialized(first);
	}
	cache.set(key, result);
	return result;
}
function hex(channel) {
	return Math.round(Math.min(255, Math.max(0, channel))).toString(16).padStart(2, "0");
}
/** Formats as `#rrggbb`, or `rgba(...)` when translucent; `null` becomes `none`. */
function formatColor(color) {
	if (!color) return "none";
	if (color.opacity < 1) {
		const opacity = Math.max(0, Number(color.opacity.toFixed(3)));
		return `rgba(${String(Math.round(color.r))}, ${String(Math.round(color.g))}, ${String(Math.round(color.b))}, ${String(opacity)})`;
	}
	return `#${hex(color.r)}${hex(color.g)}${hex(color.b)}`;
}
/**
* Linear RGB interpolation. A missing color fades in/out using the other color's channels with opacity 0.
*/
function interpolateColor(from, to, t) {
	if (t === 0) return from;
	if (t === 1) return to;
	if (!from && !to) return null;
	const start = from ?? {
		...to,
		opacity: 0
	};
	const end = to ?? {
		...start,
		opacity: 0
	};
	return {
		r: Math.round(start.r + t * (end.r - start.r)),
		g: Math.round(start.g + t * (end.g - start.g)),
		b: Math.round(start.b + t * (end.b - start.b)),
		opacity: start.opacity + t * (end.opacity - start.opacity)
	};
}
// src/util/observable.ts
/**
* Event emitter with optional bubbling to a parent.
* Events emitted here are re-dispatched on the parent as `<prefix>.<event>`,
* so `graphic.on('element.click', ...)` captures clicks of all elements.
*/
var Observable = class {
	#listeners = /* @__PURE__ */ new Map();
	#parent;
	#prefix;
	constructor(parent, prefix) {
		this.#parent = parent;
		this.#prefix = prefix;
	}
	/** Registers a listener and returns a function that removes it again. */
	on(event, listener) {
		let listeners = this.#listeners.get(event);
		if (!listeners) {
			listeners = /* @__PURE__ */ new Set();
			this.#listeners.set(event, listeners);
		}
		listeners.add(listener);
		return () => {
			this.off(event, listener);
		};
	}
	off(event, listener) {
		const listeners = this.#listeners.get(event);
		if (!listeners) return;
		listeners.delete(listener);
		if (listeners.size === 0) this.#listeners.delete(event);
	}
	emit(event, ...args) {
		this.#dispatch(event, args);
		this.#parent?.bubble(this.#prefix ? `${this.#prefix}.${event}` : event, args);
	}
	bubble(event, args) {
		this.#dispatch(event, args);
		this.#parent?.bubble(event, args);
	}
	listenerCount(event) {
		return this.#listeners.get(event)?.size ?? 0;
	}
	destroy() {
		this.#listeners.clear();
	}
	#dispatch(event, args) {
		const listeners = this.#listeners.get(event);
		if (!listeners) return;
		for (const listener of [...listeners]) listener(...args);
	}
};
// src/util/screen-bbox.ts
function outermostSvg(element) {
	let result = element;
	let owner = element instanceof SVGElement ? element.ownerSVGElement : null;
	while (owner) {
		result = owner;
		owner = owner.ownerSVGElement;
	}
	return result;
}
function screenBBox(element) {
	const bounds = element.getBoundingClientRect();
	const containerBounds = outermostSvg(element).getBoundingClientRect();
	return {
		x: bounds.left - containerBounds.left,
		y: bounds.top - containerBounds.top,
		width: bounds.width,
		height: bounds.height,
		clientX: bounds.left,
		clientY: bounds.top,
		pageX: bounds.left + window.scrollX,
		pageY: bounds.top + window.scrollY
	};
}
// src/util/dom-observable.ts
/**
* Observable that forwards DOM events of an element.
* Exactly one native listener is registered per event type, regardless of the number of subscribers,
* and it is removed once the last subscriber is gone.
*/
var DomObservable = class extends Observable {
	#element;
	#name;
	#attached = /* @__PURE__ */ new Set();
	/** `name` is passed to the listeners; without it, the ID of the element. */
	constructor(element, parent, prefix, name) {
		super(parent, prefix);
		this.#element = element;
		this.#name = name;
	}
	on(event, listener) {
		const unsubscribe = super.on(event, listener);
		if (!this.#attached.has(event)) {
			this.#element.addEventListener(event, this.#handleEvent);
			this.#attached.add(event);
		}
		return unsubscribe;
	}
	off(event, listener) {
		super.off(event, listener);
		if (this.listenerCount(event) === 0) this.#detach(event);
	}
	destroy() {
		super.destroy();
		for (const event of [...this.#attached]) this.#detach(event);
	}
	#detach(event) {
		if (!this.#attached.delete(event)) return;
		this.#element.removeEventListener(event, this.#handleEvent);
	}
	#handleEvent = (event) => {
		this.emit(event.type, this.#name ?? this.#element.id, this.#element, event, screenBBox(this.#element));
	};
};
// src/util/fetch-text.ts
/** Loads a text resource (markup, configuration). Rejects on network errors and non-2xx responses. */
async function fetchText(url, init) {
	const response = await fetch(url, init);
	if (!response.ok) throw new Error(`Failed to load ${String(url)}: ${String(response.status)} ${response.statusText}`);
	return response.text();
}
// src/util/geometry.ts
/** Resolves a named anchor of `box`; an explicit point is returned unchanged. */
function boxPosition(box, anchor = "center") {
	if (typeof anchor !== "string") return anchor;
	const { x, y, width, height } = box;
	const right = x + width;
	const bottom = y + height;
	const cx = x + width / 2;
	const cy = y + height / 2;
	switch (anchor) {
		case "top-left": return {
			x,
			y
		};
		case "top": return {
			x: cx,
			y
		};
		case "top-right": return {
			x: right,
			y
		};
		case "left": return {
			x,
			y: cy
		};
		case "center": return {
			x: cx,
			y: cy
		};
		case "right": return {
			x: right,
			y: cy
		};
		case "bottom-left": return {
			x,
			y: bottom
		};
		case "bottom": return {
			x: cx,
			y: bottom
		};
		case "bottom-right": return {
			x: right,
			y: bottom
		};
	}
}
/**
* Bounding box of all elements after their transforms, in the coordinate system of the nearest viewport
* (`getCTM`). Returns `null` for an empty list.
*/
function combinedBoundingBox(elements, padding = 0) {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const element of elements) {
		const bbox = element.getBBox();
		const matrix = element.getCTM() ?? new DOMMatrix();
		const corners = [
			new DOMPoint(bbox.x, bbox.y),
			new DOMPoint(bbox.x + bbox.width, bbox.y),
			new DOMPoint(bbox.x + bbox.width, bbox.y + bbox.height),
			new DOMPoint(bbox.x, bbox.y + bbox.height)
		];
		for (const corner of corners) {
			const p = corner.matrixTransform(matrix);
			minX = Math.min(minX, p.x);
			minY = Math.min(minY, p.y);
			maxX = Math.max(maxX, p.x);
			maxY = Math.max(maxY, p.y);
		}
	}
	if (minX === Infinity) return null;
	return {
		x: minX - padding,
		y: minY - padding,
		width: maxX - minX + 2 * padding,
		height: maxY - minY + 2 * padding
	};
}
// src/util/interpolate.ts
function ease(t, easing) {
	return easing ? easing(t) : t;
}
const interpolateNumber = (from, to, t, easing) => from + (to - from) * ease(t, easing);
const interpolatePoint = (from, to, t, easing) => {
	const f = ease(t, easing);
	return {
		x: from.x + (to.x - from.x) * f,
		y: from.y + (to.y - from.y) * f
	};
};
/**
* Interpolates CSS color strings; intermediate results are hex/rgba strings or `none`.
* The bounds are returned unchanged, so non-color paints such as `url(#gradient)` survive.
*/
const interpolateCssColor = (from, to, t, easing) => {
	const f = ease(t, easing);
	if (f === 0) return from;
	if (f === 1) return to;
	return formatColor(interpolateColor(parseColor(from), parseColor(to), f));
};
/** Discrete values (text, urls) keep the start value until the end is reached. */
const interpolateDiscrete = (from, to, t, easing) => ease(t, easing) < 1 ? from : to;
// src/util/logger.ts
const enabledLevels = /* @__PURE__ */ new Set(["warn", "error"]);
function setLogLevel(level, enabled) {
	if (enabled) enabledLevels.add(level);
	else enabledLevels.delete(level);
}
function isLogLevelEnabled(level) {
	return enabledLevels.has(level);
}
function createLogger(name) {
	const prefix = `[${name}]`;
	const log = (level) => (...args) => {
		if (enabledLevels.has(level)) console[level](prefix, ...args);
	};
	return Object.freeze({
		debug: log("debug"),
		info: log("info"),
		warn: log("warn"),
		error: log("error")
	});
}
// src/model/frames.ts
/**
* Frames of a transformation: its configured frames plus the ends of the domain (minimum and
* maximum, false and true) without a value where the transformation configures none. The ends
* keep interpolation and lookup defined over the whole domain.
*/
function createFrames(variable, domainEnds, configs) {
	const byIndex = /* @__PURE__ */ new Map();
	for (const index of domainEnds) byIndex.set(index, {
		index,
		exists: false,
		value: null,
		easing: resolveEasing(void 0)
	});
	for (const config of configs) {
		const index = resolveFramePosition(variable, config.at);
		byIndex.set(index, {
			index,
			exists: true,
			value: config.value,
			easing: resolveEasing(config.easing)
		});
	}
	const series = Array.from(byIndex.values());
	if (variable.type === "number") series.sort((left, right) => left.index - right.index);
	return {
		series,
		byIndex
	};
}
// src/model/transformation.ts
function createTransformationModel(config, variable) {
	const frames = createFrames(variable.config, variable.domainEnds, config.frames);
	const configured = config.default;
	return Object.freeze({
		config,
		name: config.name ?? `${config.type}_${config.element}`,
		type: config.type,
		element: config.element,
		variable,
		frames,
		priority: config.priority ?? 0,
		defaultValue: (fallback) => configured ?? fallback
	});
}
// src/model/variable.ts
function createDomainEnds(config) {
	switch (config.type) {
		case "number": return [config.minimum, config.maximum];
		case "boolean": return [false, true];
		case "text":
		case "series":
		case "xy": return [];
	}
}
function createVariableModel(config) {
	return Object.freeze({
		config,
		name: config.name,
		type: config.type,
		domainEnds: Object.freeze(createDomainEnds(config))
	});
}
// src/translation/mapping.ts
/** Discrete lookup of the frame located exactly at the variable value (boolean and text variables). */
function mapping(frames) {
	return (index, fallback) => {
		if (index == null) return fallback;
		return frames.byIndex.get(index)?.value ?? fallback;
	};
}
// src/translation/transition.ts
/** Configured frames enclosing `index`; falls back to the first/last frame of the series. */
function boundaries(index, series) {
	const first = series[0];
	const last = series.at(-1);
	assert(first && last, "Need at least one frame");
	let lower;
	let upper;
	for (const frame of series) {
		if (!frame.exists) continue;
		if (frame.index > index) {
			upper = frame;
			break;
		}
		lower = frame;
	}
	return {
		lower: lower ?? first,
		upper: upper ?? last
	};
}
function progress(index, { lower, upper }) {
	const min = lower.index;
	const max = upper.index;
	const t = (Math.min(Math.max(index, min), max) - min) / (max - min);
	return Number.isFinite(t) ? t : 0;
}
/** Continuous interpolation between the frames enclosing the value (number variables). */
function transition(frames, interpolate) {
	return (index, fallback) => {
		if (typeof index !== "number" || Number.isNaN(index)) return fallback;
		const bounds = boundaries(index, frames.series);
		const lowerValue = bounds.lower.value ?? fallback;
		return interpolate(lowerValue, bounds.upper.value ?? (bounds.upper.exists ? fallback : lowerValue), progress(index, bounds), bounds.lower.easing);
	};
}
// src/translation/factory.ts
function createTranslation(indexType, frames, interpolate) {
	switch (indexType) {
		case "number": return transition(frames, interpolate);
		case "boolean":
		case "text":
		case "series":
		case "xy": return mapping(frames);
	}
}
// src/runtime/scheduler.ts
const PHASES = [
	"reset",
	"transform",
	"render"
];
const log$7 = createLogger("cuttleskin.scheduler");
/**
* Executes scheduled tasks once per animation frame in the phases reset, transform and render.
* - Higher priorities run first; equal priorities keep their scheduling order
* - Tasks scheduled while a frame runs are executed in the same frame if their phase has not passed yet,
*   otherwise in the next frame
* - A failing task is logged and does not affect other tasks
*/
var Scheduler = class extends Observable {
	#queues = {
		reset: [],
		transform: [],
		render: []
	};
	#frameId;
	#running = false;
	constructor(parent) {
		super(parent, "scheduler");
	}
	scheduleReset(task, priority = 0) {
		return this.#schedule("reset", task, priority);
	}
	scheduleTransform(task, priority = 0) {
		return this.#schedule("transform", task, priority);
	}
	scheduleRender(task, priority = 0) {
		return this.#schedule("render", task, priority);
	}
	/** Number of tasks waiting for execution. */
	get pending() {
		return PHASES.reduce((sum, phase) => sum + this.#queues[phase].length, 0);
	}
	/** Executes all pending tasks synchronously instead of waiting for the next animation frame. */
	flush() {
		this.#cancelFrame();
		this.#execute();
	}
	destroy() {
		this.#cancelFrame();
		for (const phase of PHASES) this.#queues[phase] = [];
		super.destroy();
	}
	#schedule(phase, task, priority) {
		const entry = {
			task,
			priority
		};
		const queue = this.#queues[phase];
		const index = queue.findIndex((other) => other.priority < priority);
		queue.splice(index < 0 ? queue.length : index, 0, entry);
		this.#requestFrame();
		return () => {
			const position = this.#queues[phase].indexOf(entry);
			if (position >= 0) this.#queues[phase].splice(position, 1);
		};
	}
	#requestFrame() {
		if (this.#frameId !== void 0 || this.#running) return;
		this.#frameId = requestAnimationFrame(() => {
			this.#frameId = void 0;
			this.#execute();
		});
	}
	#cancelFrame() {
		if (this.#frameId !== void 0) cancelAnimationFrame(this.#frameId);
		this.#frameId = void 0;
	}
	#execute() {
		if (this.#running) return;
		this.#running = true;
		try {
			this.emit("start");
			for (const phase of PHASES) {
				this.#executePhase(phase);
				this.emit(phase);
			}
			this.emit("complete");
		} finally {
			this.#running = false;
		}
		if (this.pending > 0) this.#requestFrame();
	}
	#executePhase(phase) {
		const queue = this.#queues[phase];
		for (let entry = queue.shift(); entry; entry = queue.shift()) try {
			entry.task();
		} catch (error) {
			log$7.error(`Error executing task in ${phase} phase`, error);
		}
	}
};
// src/chart/time-scale.ts
const SECOND = 1e3;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Approximate length of one unit, used to estimate tick counts. */
const UNIT_MS = {
	second: SECOND,
	minute: MINUTE,
	hour: HOUR,
	day: DAY,
	month: 30.44 * DAY,
	year: 365.25 * DAY
};
/** Nice major steps, smallest first, each with the step of its minor ticks (if any). */
const STEPS = [
	[{
		unit: "second",
		count: 1
	}, void 0],
	[{
		unit: "second",
		count: 5
	}, {
		unit: "second",
		count: 1
	}],
	[{
		unit: "second",
		count: 15
	}, {
		unit: "second",
		count: 5
	}],
	[{
		unit: "second",
		count: 30
	}, {
		unit: "second",
		count: 10
	}],
	[{
		unit: "minute",
		count: 1
	}, {
		unit: "second",
		count: 15
	}],
	[{
		unit: "minute",
		count: 5
	}, {
		unit: "minute",
		count: 1
	}],
	[{
		unit: "minute",
		count: 15
	}, {
		unit: "minute",
		count: 5
	}],
	[{
		unit: "minute",
		count: 30
	}, {
		unit: "minute",
		count: 10
	}],
	[{
		unit: "hour",
		count: 1
	}, {
		unit: "minute",
		count: 15
	}],
	[{
		unit: "hour",
		count: 3
	}, {
		unit: "hour",
		count: 1
	}],
	[{
		unit: "hour",
		count: 6
	}, {
		unit: "hour",
		count: 1
	}],
	[{
		unit: "hour",
		count: 12
	}, {
		unit: "hour",
		count: 3
	}],
	[{
		unit: "day",
		count: 1
	}, {
		unit: "hour",
		count: 6
	}],
	[{
		unit: "day",
		count: 2
	}, {
		unit: "day",
		count: 1
	}],
	[{
		unit: "day",
		count: 7
	}, {
		unit: "day",
		count: 1
	}],
	[{
		unit: "month",
		count: 1
	}, void 0],
	[{
		unit: "month",
		count: 3
	}, {
		unit: "month",
		count: 1
	}],
	[{
		unit: "month",
		count: 6
	}, {
		unit: "month",
		count: 1
	}],
	[{
		unit: "year",
		count: 1
	}, {
		unit: "month",
		count: 3
	}],
	[{
		unit: "year",
		count: 2
	}, {
		unit: "year",
		count: 1
	}],
	[{
		unit: "year",
		count: 5
	}, {
		unit: "year",
		count: 1
	}],
	[{
		unit: "year",
		count: 10
	}, {
		unit: "year",
		count: 2
	}],
	[{
		unit: "year",
		count: 25
	}, {
		unit: "year",
		count: 5
	}],
	[{
		unit: "year",
		count: 50
	}, {
		unit: "year",
		count: 10
	}],
	[{
		unit: "year",
		count: 100
	}, {
		unit: "year",
		count: 20
	}]
];
const partsFormats = /* @__PURE__ */ new Map();
/** Formatter that splits a time into the wall clock fields of `timeZone`. */
function partsFormat(timeZone) {
	let format = partsFormats.get(timeZone);
	if (!format) {
		format = new Intl.DateTimeFormat("en-US", {
			timeZone,
			hourCycle: "h23",
			year: "numeric",
			month: "numeric",
			day: "numeric",
			hour: "numeric",
			minute: "numeric",
			second: "numeric"
		});
		partsFormats.set(timeZone, format);
	}
	return format;
}
/** Wall clock time in `timeZone`, written as if it were UTC (milliseconds since 1970). */
function toWallClock(time, timeZone) {
	const fields = {};
	for (const part of partsFormat(timeZone).formatToParts(time)) if (part.type !== "literal") fields[part.type] = Number(part.value);
	return Date.UTC(fields.year ?? 1970, (fields.month ?? 1) - 1, fields.day ?? 1, (fields.hour ?? 0) % 24, fields.minute ?? 0, fields.second ?? 0) + (time % SECOND + SECOND) % SECOND;
}
/** Inverse of `toWallClock`; for wall clock times that occur twice the earlier offset wins. */
function fromWallClock(wall, timeZone) {
	let time = wall - (toWallClock(wall, timeZone) - wall);
	time = wall - (toWallClock(time, timeZone) - time);
	return time;
}
/** Start of the step containing the wall clock time `wall`. */
function floorWall(wall, { unit, count }) {
	const date = new Date(wall);
	switch (unit) {
		case "second":
		case "minute":
		case "hour": {
			const size = UNIT_MS[unit] * count;
			const day = Math.floor(wall / DAY) * DAY;
			return day + Math.floor((wall - day) / size) * size;
		}
		case "day": {
			const days = Math.floor(wall / DAY);
			const offset = count === 7 ? 3 : 0;
			return (Math.floor((days + offset) / count) * count - offset) * DAY;
		}
		case "month": {
			const months = date.getUTCFullYear() * 12 + date.getUTCMonth();
			const start = Math.floor(months / count) * count;
			return Date.UTC(Math.floor(start / 12), start % 12, 1);
		}
		case "year": return Date.UTC(Math.floor(date.getUTCFullYear() / count) * count, 0, 1);
	}
}
/** Wall clock time `wall` moved forward by one step. */
function addWall(wall, { unit, count }) {
	if (unit === "month" || unit === "year") {
		const date = new Date(wall);
		const months = unit === "month" ? count : count * 12;
		return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1);
	}
	return wall + UNIT_MS[unit] * count;
}
/** Times of the steps within [from, to]; `undefined` if there would be more than `limit`. */
function stepTimes(from, to, step, timeZone, limit) {
	const result = [];
	let wall = floorWall(toWallClock(from, timeZone), step);
	for (;;) {
		const time = fromWallClock(wall, timeZone);
		if (time > to) return result;
		if (time >= from) {
			if (result.length === limit) return void 0;
			result.push(time);
		}
		wall = addWall(wall, step);
	}
}
const LABEL_OPTIONS = {
	second: {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	},
	minute: {
		hour: "2-digit",
		minute: "2-digit"
	},
	hour: {
		hour: "2-digit",
		minute: "2-digit"
	},
	day: {
		day: "numeric",
		month: "short"
	},
	month: {
		month: "short",
		year: "numeric"
	},
	year: { year: "numeric" }
};
/**
* Nice time axis between `from` and `to`: the smallest step of the list above with at most
* `maxTicks` major ticks, aligned to the wall clock of `timeZone` (full hours, midnight, Mondays,
* first of the month). Labels follow the language of the page.
*/
function timeScale(from, to, maxTicks, timeZone) {
	const limit = Math.max(2, maxTicks);
	const span = to - from;
	for (const [major, minor] of STEPS) {
		if (span / (UNIT_MS[major.unit] * major.count) > limit + 1) continue;
		const times = stepTimes(from, to, major, timeZone, limit);
		if (!times) continue;
		const format = new Intl.DateTimeFormat(void 0, {
			...LABEL_OPTIONS[major.unit],
			timeZone
		});
		const majorSet = new Set(times);
		const minorTimes = minor ? (stepTimes(from, to, minor, timeZone, 1e4) ?? []).filter((time) => !majorSet.has(time)) : [];
		return {
			from,
			to,
			major: times.map((time) => ({
				time,
				label: format.format(time)
			})),
			minor: minorTimes
		};
	}
	return {
		from,
		to,
		major: [],
		minor: []
	};
}
// src/chart/time-zone.ts
const log$6 = createLogger("cuttleskin.chart");
/**
* Shared through `globalThis`, so that it applies to all charts on the page, even if several
* copies of the runtime are loaded (e.g. a page script and the Home Assistant card).
*/
const KEY = Symbol.for("cuttleskin.timeZone");
function state() {
	const store = globalThis;
	const existing = store[KEY];
	if (existing) return existing;
	const created = {
		zone: void 0,
		listeners: /* @__PURE__ */ new Set()
	};
	store[KEY] = created;
	return created;
}
/** Whether `name` is a time zone known to `Intl`, e.g. `Europe/Berlin` or `UTC`. */
function isTimeZone(name) {
	try {
		new Intl.DateTimeFormat("en", { timeZone: name });
		return true;
	} catch {
		return false;
	}
}
/**
* Sets the time zone for all charts on the page whose configuration says `auto` (the default);
* charts with a fixed time zone keep it. Without an argument the charts use the time zone of the
* device again. Unknown names are ignored with a warning.
*/
function setTimeZone(name) {
	if (name !== void 0 && !isTimeZone(name)) {
		log$6.warn(`Unknown time zone: ${name}`);
		return;
	}
	const current = state();
	if (current.zone === name) return;
	current.zone = name;
	for (const listener of [...current.listeners]) listener();
}
/** Time zone set with `setTimeZone`; `undefined` if the application has set none. */
function getTimeZone() {
	return state().zone;
}
/** Calls `listener` whenever `setTimeZone` changes the time zone; returns the unsubscribe function. */
function onTimeZoneChange(listener) {
	const { listeners } = state();
	listeners.add(listener);
	return () => listeners.delete(listener);
}
/** Time zone a chart uses: its fixed one, else the one set by the application, else the device's. */
function resolveTimeZone(configured) {
	if (configured !== void 0 && configured !== "auto") return configured;
	return getTimeZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}
// src/chart/value-scale.ts
const MANTISSAS = [
	1,
	2,
	5
];
/** Minor ticks per major interval for each mantissa of the major step. */
const MINOR_DIVISIONS = {
	1: 5,
	2: 4,
	5: 5
};
function roundTo(value, decimals) {
	return Number(value.toFixed(Math.min(Math.max(decimals, 0), 20)));
}
/** Decimal places needed to write multiples of `step` exactly. */
function decimalsOf(step) {
	return Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
}
/** Multiples of `step` within [min, max], rounded to the step's precision. */
function multiples(min, max, step, decimals) {
	const result = [];
	const epsilon = step * 1e-6;
	for (let k = Math.ceil((min - epsilon) / step); k * step <= max + epsilon; k++) result.push(roundTo(k * step, decimals + 1));
	return result;
}
/** Range to show: fixed ends win, the others come from the data or a sensible fallback. */
function initialRange(input) {
	let lo = input.minimum ?? input.dataMin;
	let hi = input.maximum ?? input.dataMax;
	if (lo === void 0 && hi === void 0) return [0, 1];
	lo ??= Math.min(0, hi ?? 0);
	hi ??= lo + 1;
	if (hi > lo) return [lo, hi];
	const span = Math.abs(lo) > 0 ? Math.abs(lo) * .1 : 1;
	return [input.minimum ?? lo - span, input.maximum ?? hi + span];
}
/**
* Nice value axis: the smallest step of 1, 2 or 5 × 10ⁿ with at most `maxTicks` major ticks.
* Free ends are rounded outwards to the step, fixed ends stay as configured.
*/
function valueScale(input) {
	const [lo, hi] = initialRange(input);
	const maxTicks = Math.max(2, input.maxTicks);
	let exponent = Math.floor(Math.log10((hi - lo) / maxTicks));
	for (;;) {
		for (const mantissa of MANTISSAS) {
			const step = mantissa * 10 ** exponent;
			const decimals = decimalsOf(step);
			const min = input.minimum ?? roundTo(Math.floor(lo / step + 1e-9) * step, decimals + 1);
			const max = input.maximum ?? roundTo(Math.ceil(hi / step - 1e-9) * step, decimals + 1);
			const major = multiples(min, max, step, decimals);
			if (major.length > maxTicks) continue;
			const minorStep = step / MINOR_DIVISIONS[mantissa];
			return {
				min,
				max,
				major,
				minor: multiples(min, max, minorStep, decimalsOf(minorStep)).filter((value) => !major.some((tick) => Math.abs(tick - value) < minorStep / 2)),
				decimals
			};
		}
		exponent++;
	}
}
/** Position of `value` between the ends of the scale, 0 at `min` and 1 at `max`, clamped. */
function valueFraction(scale, value) {
	const fraction = (value - scale.min) / (scale.max - scale.min);
	return Math.min(Math.max(fraction, 0), 1);
}
/** Label of a major tick in the language of the page. */
function formatTickValue(value, decimals) {
	return new Intl.NumberFormat(void 0, {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals
	}).format(value);
}
// src/chart/chart.ts
const DEFAULT_MAX_TICKS = 6;
/** Marks tick copies made by the runtime. */
const COPY_ATTRIBUTE = "data-cuttleskin-copy";
/** Matrix from the user space of `from` to the user space of `to`; identity if not rendered. */
function between(from, to) {
	const source = from.getCTM();
	const target = to.getCTM();
	if (!source || !target) return new DOMMatrix();
	return DOMMatrix.fromMatrix(target).inverse().multiply(DOMMatrix.fromMatrix(source));
}
function apply(matrix, [x, y]) {
	const point = matrix.transformPoint({
		x,
		y
	});
	return [point.x, point.y];
}
/** Bounds of the plot area in its own user space; read from the attributes for `<rect>`. */
function plotRect(node) {
	if (node instanceof SVGRectElement) return {
		x: node.x.baseVal.value,
		y: node.y.baseVal.value,
		width: node.width.baseVal.value,
		height: node.height.baseVal.value
	};
	return node.getBBox();
}
function format(value) {
	return String(Math.round(value * 100) / 100);
}
/** Center of a bounding box in the user space of `target`. */
function boxCenter(node, target) {
	const box = node.getBBox();
	return apply(between(node, target), [box.x + box.width / 2, box.y + box.height / 2]);
}
/**
* Point of a tick template that lies on the axis, in the user space of its parent: the center of
* its first `<line>`, else the center of the whole template.
*/
function tickAnchor(template, parent) {
	const display = template.style.display;
	template.style.display = "";
	const line = template.querySelector("line");
	const anchor = boxCenter(line instanceof SVGGraphicsElement ? line : template, parent);
	template.style.display = display;
	return anchor;
}
/**
* Points of the series within [from, to] in plot coordinates (0..1 on both axes, y upwards),
* split at gaps. Segments crossing `from` or `to` are cut at the edge.
*/
function seriesRuns(series, from, to, value) {
	const result = [[]];
	const span = to - from;
	const x = (t) => (t - from) / span;
	let previous;
	for (const { t, v } of series.points) {
		if (v === null) {
			result.push([]);
			previous = void 0;
			continue;
		}
		const current = result[result.length - 1];
		if (previous && previous.t < from && t > from) {
			const at = previous.v + (v - previous.v) * (from - previous.t) / (t - previous.t);
			current.push([0, value(at)]);
		}
		if (t >= from && t <= to) current.push([x(t), value(v)]);
		if (previous && previous.t < to && t > to) {
			const at = previous.v + (v - previous.v) * (to - previous.t) / (t - previous.t);
			current.push([1, value(at)]);
		}
		previous = {
			t,
			v
		};
	}
	return result;
}
/** Time range of the axis: the given range, else the extent of the points. */
function timeRange(series) {
	const first = series.points[0]?.t;
	const last = series.points[series.points.length - 1]?.t;
	const from = series.from ?? first;
	const to = series.to ?? last;
	if (from === void 0 || to === void 0) return void 0;
	return to > from ? [from, to] : [from - 3e4, from + 3e4];
}
function valueExtent(series) {
	let min;
	let max;
	for (const { v } of series.points) {
		if (v === null) continue;
		min = min === void 0 ? v : Math.min(min, v);
		max = max === void 0 ? v : Math.max(max, v);
	}
	return [min, max];
}
/**
* Data of a chart variable as series along the horizontal axis: `t` is the time of a `series`
* or the x of an `xy` value. Anything else counts as no data.
*/
function asSeries(value, xy) {
	if (value === null || typeof value !== "object" || !("points" in value)) return { points: [] };
	if (!xy) return value;
	return { points: value.points.map(({ x, v }) => ({
		t: x,
		v
	})) };
}
/**
* Value of the line at `t`: the point there or the straight line between its neighbours;
* `undefined` outside the data and in gaps.
*/
function lineValueAt(series, t) {
	const { points } = series;
	for (let i = 0; i < points.length; i++) {
		const current = points[i];
		if (current.t === t) return current.v ?? void 0;
		const next = points[i + 1];
		if (next && current.t < t && t < next.t) {
			if (current.v === null || next.v === null) return void 0;
			return current.v + (next.v - current.v) * (t - current.t) / (next.t - current.t);
		}
	}
}
/** Last point with a value; the default position of a chart's point. */
function lastPoint(series) {
	for (let i = series.points.length - 1; i >= 0; i--) {
		const entry = series.points[i];
		if (entry && entry.v !== null) return {
			t: entry.t,
			v: entry.v
		};
	}
}
function finiteValue(variable) {
	const value = variable?.value;
	return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
/** A drawn element whose attributes or visibility the chart changes, with the original state. */
var Saved = class {
	#node;
	#attributes = /* @__PURE__ */ new Map();
	#display;
	constructor(node) {
		this.#node = node;
		this.#display = node.style.display;
	}
	/** Attribute as drawn, before the chart changed it. */
	original(name) {
		return this.#attributes.has(name) ? this.#attributes.get(name) ?? null : this.#node.getAttribute(name);
	}
	set(name, value) {
		if (!this.#attributes.has(name)) this.#attributes.set(name, this.#node.getAttribute(name));
		this.#node.setAttribute(name, value);
	}
	hide() {
		this.#node.style.display = "none";
	}
	/** Shows the element as drawn again after `hide`. */
	show() {
		this.#node.style.display = this.#display;
	}
	restore() {
		for (const [name, value] of this.#attributes) if (value === null) this.#node.removeAttribute(name);
		else this.#node.setAttribute(name, value);
		this.#node.style.display = this.#display;
	}
};
/**
* Whether a chart has the roles it needs to draw: a plot area and a line or an area. The format
* allows unfinished charts (e.g. while the editor assigns the roles); they leave the SVG as drawn.
*/
function isChartComplete(config) {
	return config.plot !== void 0 && (config.series !== void 0 || config.area !== void 0);
}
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
var Chart = class extends Observable {
	config;
	#variable;
	#xy;
	#pointX;
	#pointValue;
	#plot;
	#scheduler;
	#getNode;
	#saved = /* @__PURE__ */ new Map();
	#unsubscribe = [];
	#copies = [];
	#unschedule;
	#timeScale;
	#xScale;
	#valueScale;
	/** Center of the point marker as drawn, in the user space of its parent; measured once. */
	#pointAnchor;
	/** Throws if the variable or the plot area do not exist, or the chart is not complete. */
	constructor(config, context) {
		super(context.events, "chart");
		assert(isChartComplete(config), "Chart needs a plot area and a line or an area");
		const variable = context.getVariable(config.variable);
		const plot = context.getNode(config.plot);
		assert(variable, `Variable does not exist: ${config.variable}`);
		assert(plot, `Plot element does not exist: ${config.plot}`);
		this.config = config;
		this.#variable = variable;
		this.#xy = variable.model.type === "xy";
		this.#pointX = config.pointX === void 0 ? void 0 : context.getVariable(config.pointX);
		this.#pointValue = config.pointValue === void 0 ? void 0 : context.getVariable(config.pointValue);
		this.#plot = plot;
		this.#scheduler = context.scheduler;
		this.#getNode = (id) => context.getNode(id);
		for (const id of config.placeholders ?? []) {
			const node = this.#getNode(id);
			if (node) this.#save(node).hide();
		}
		for (const axis of [
			config.timeAxis,
			config.xAxis,
			config.valueAxis
		]) for (const id of [axis?.majorTick, axis?.minorTick]) {
			const node = id === void 0 ? null : this.#getNode(id);
			if (node) this.#save(node).hide();
		}
		for (const source of [
			variable,
			this.#pointX,
			this.#pointValue
		]) {
			if (!source) continue;
			this.#unsubscribe.push(source.on("change", () => {
				this.schedule();
			}));
		}
		this.#unsubscribe.push(onTimeZoneChange(() => {
			this.schedule();
		}));
	}
	get name() {
		return this.config.name ?? `chart_${this.config.plot ?? this.config.variable}`;
	}
	/** Scale of the time axis of the last render; `undefined` without data and for xy charts. */
	get timeScale() {
		return this.#timeScale;
	}
	/** Scale of the x axis of the last render; `undefined` for series charts. */
	get xScale() {
		return this.#xScale;
	}
	/** Scale of the value axis of the last render. */
	get valueScale() {
		return this.#valueScale;
	}
	/** Schedules a render in the next render phase. */
	schedule() {
		this.#unschedule?.();
		this.#unschedule = this.#scheduler.scheduleRender(() => {
			this.#unschedule = void 0;
			this.#render();
		});
	}
	destroy() {
		this.#unschedule?.();
		for (const unsubscribe of this.#unsubscribe) unsubscribe();
		this.#removeCopies();
		for (const saved of this.#saved.values()) saved.restore();
		this.#saved.clear();
		this.emit("destroy", this);
		super.destroy();
	}
	#save(node) {
		let saved = this.#saved.get(node);
		if (!saved) {
			saved = new Saved(node);
			this.#saved.set(node, saved);
		}
		return saved;
	}
	/** Range along the horizontal axis and its ticks as fractions (0..1) with labels. */
	#horizontalAxis(series) {
		const { config } = this;
		if (this.#xy) {
			const first = series.points[0]?.t;
			const last = series.points[series.points.length - 1]?.t;
			const xs = valueScale({
				dataMin: first,
				dataMax: last,
				minimum: config.xAxis?.minimum,
				maximum: config.xAxis?.maximum,
				maxTicks: config.xAxis?.maxTicks ?? DEFAULT_MAX_TICKS
			});
			this.#xScale = xs;
			return {
				range: [xs.min, xs.max],
				major: xs.major.map((x) => ({
					at: valueFraction(xs, x),
					label: formatTickValue(x, xs.decimals)
				})),
				minor: xs.minor.map((x) => valueFraction(xs, x))
			};
		}
		const range = timeRange(series);
		const times = range ? timeScale(range[0], range[1], config.timeAxis?.maxTicks ?? DEFAULT_MAX_TICKS, resolveTimeZone(config.timeAxis?.timeZone)) : void 0;
		this.#timeScale = times;
		if (!range || !times) return void 0;
		const fraction = (time) => (time - times.from) / (times.to - times.from);
		return {
			range,
			major: times.major.map(({ time, label }) => ({
				at: fraction(time),
				label
			})),
			minor: times.minor.map(fraction)
		};
	}
	#render() {
		const series = asSeries(this.#variable.value, this.#xy);
		const { config } = this;
		const [dataMin, dataMax] = valueExtent(series);
		const values = valueScale({
			dataMin,
			dataMax,
			minimum: config.valueAxis?.minimum,
			maximum: config.valueAxis?.maximum,
			maxTicks: config.valueAxis?.maxTicks ?? DEFAULT_MAX_TICKS
		});
		const horizontal = this.#horizontalAxis(series);
		const range = horizontal?.range;
		this.#valueScale = values;
		const rect = plotRect(this.#plot);
		const toPlot = ([fx, fy]) => [rect.x + fx * rect.width, rect.y + (1 - fy) * rect.height];
		const lines = range ? seriesRuns(series, range[0], range[1], (v) => valueFraction(values, v)).filter((run) => run.length > 0) : [];
		this.#drawLine(lines, toPlot);
		this.#drawArea(lines, toPlot);
		this.#drawPoint(series, range, (v) => valueFraction(values, v), toPlot);
		this.#removeCopies();
		if (horizontal) this.#drawTicks("horizontal", this.#xy ? config.xAxis : config.timeAxis, toPlot, horizontal);
		this.#drawTicks("vertical", config.valueAxis, toPlot, {
			major: values.major.map((v) => ({
				at: valueFraction(values, v),
				label: formatTickValue(v, values.decimals)
			})),
			minor: values.minor.map((v) => valueFraction(values, v))
		});
		this.emit("render", this);
	}
	#drawLine(lines, toPlot) {
		const id = this.config.series;
		const node = id === void 0 ? null : this.#getNode(id);
		if (!node) return;
		const matrix = between(this.#plot, node);
		const local = lines.map((run) => run.map((point) => apply(matrix, toPlot(point))));
		if (node instanceof SVGPolylineElement) {
			const points = local.flat().map(([x, y]) => `${format(x)},${format(y)}`);
			this.#save(node).set("points", points.join(" "));
			return;
		}
		const d = local.map((run) => run.map(([x, y], i) => `${i ? "L" : "M"}${format(x)} ${format(y)}`).join("")).join("");
		this.#save(node).set("d", d);
	}
	#drawArea(lines, toPlot) {
		const id = this.config.area;
		const node = id === void 0 ? null : this.#getNode(id);
		if (!node) return;
		const matrix = between(this.#plot, node);
		const local = (point) => apply(matrix, toPlot(point));
		const d = lines.map((run) => {
			const first = run[0];
			const last = run[run.length - 1];
			if (!first || !last) return "";
			return `${[
				[first[0], 0],
				...run,
				[last[0], 0]
			].map(local).map(([x, y], i) => `${i ? "L" : "M"}${format(x)} ${format(y)}`).join("")}Z`;
		}).join("");
		this.#save(node).set("d", d);
	}
	/**
	* Moves the point marker to the current point: x from `pointX` (xy charts) or the last point,
	* the value from `pointValue` or the line at that x. Hidden without such a point or when x lies
	* outside the horizontal axis.
	*/
	#drawPoint(series, range, fraction, toPlot) {
		const id = this.config.point;
		const node = id === void 0 ? null : this.#getNode(id);
		const parent = node?.parentElement;
		if (!node || !(parent instanceof SVGGraphicsElement)) return;
		const saved = this.#save(node);
		if (this.#pointAnchor === void 0) {
			saved.show();
			this.#pointAnchor = boxCenter(node, parent);
		}
		const last = lastPoint(series);
		const x = this.#xy && this.#pointX ? finiteValue(this.#pointX) : last?.t;
		const v = finiteValue(this.#pointValue) ?? (x === void 0 ? void 0 : x === last?.t ? last.v : lineValueAt(series, x));
		if (!range || x === void 0 || v === void 0 || x < range[0] || x > range[1]) {
			saved.hide();
			return;
		}
		const [px, py] = apply(between(this.#plot, parent), toPlot([(x - range[0]) / (range[1] - range[0]), fraction(v)]));
		const [ax, ay] = this.#pointAnchor;
		const original = saved.original("transform") ?? "";
		saved.set("transform", `translate(${format(px - ax)} ${format(py - ay)}) ${original}`.trim());
		saved.show();
	}
	#drawTicks(axis, config, toPlot, ticks) {
		const place = (id, entries) => {
			const template = id === void 0 ? null : this.#getNode(id);
			const parent = template?.parentElement;
			if (!template || !(parent instanceof SVGGraphicsElement)) return;
			const toParent = between(this.#plot, parent);
			const [ax, ay] = tickAnchor(template, parent);
			const original = template.getAttribute("transform") ?? "";
			let insertAfter = template;
			entries.forEach((entry, index) => {
				const horizontal = axis === "horizontal";
				const [px, py] = apply(toParent, toPlot(horizontal ? [entry.at, 0] : [0, entry.at]));
				const dx = horizontal ? px - ax : 0;
				const dy = horizontal ? 0 : py - ay;
				const copy = this.#copy(template, index);
				copy.setAttribute("transform", `translate(${format(dx)} ${format(dy)}) ${original}`.trim());
				if (entry.label !== void 0) setLabel(copy, entry.label);
				insertAfter.after(copy);
				insertAfter = copy;
				this.#copies.push(copy);
			});
		};
		place(config?.minorTick, ticks.minor.map((at) => ({ at })));
		place(config?.majorTick, ticks.major);
	}
	/** Copy of a tick template with unique IDs, visible and marked as copy. */
	#copy(template, index) {
		const copy = template.cloneNode(true);
		for (const node of [copy, ...copy.querySelectorAll("[id]")]) if (node.id) node.id = `${node.id}--${String(index)}`;
		copy.style.display = "";
		copy.setAttribute(COPY_ATTRIBUTE, "");
		return copy;
	}
	#removeCopies() {
		for (const copy of this.#copies) copy.remove();
		this.#copies = [];
	}
};
/** Writes the label into the first `<tspan>`, else the first `<text>` of a tick copy. */
function setLabel(copy, label) {
	const target = copy.querySelector("tspan") ?? copy.querySelector("text");
	if (target) target.textContent = label;
}
// src/runtime/element/attributes.ts
const XLINK_NS$2 = "http://www.w3.org/1999/xlink";
function localMatrix(node) {
	if (!(node instanceof SVGGraphicsElement)) return new DOMMatrix();
	const consolidated = node.transform.baseVal.consolidate();
	return consolidated ? DOMMatrix.fromMatrix(consolidated.matrix) : new DOMMatrix();
}
/** Transforms of the node and its ancestors up to the nearest `<svg>`. */
function totalMatrix(node) {
	let matrix = localMatrix(node);
	for (let parent = node.parentElement; parent && !(parent instanceof SVGSVGElement); parent = parent.parentElement) matrix = localMatrix(parent).multiply(matrix);
	return matrix;
}
function attributeRestorer(node, name, namespace = null) {
	const value = node.getAttributeNS(namespace, name);
	return () => {
		if (value === null) node.removeAttributeNS(namespace, name);
		else node.setAttributeNS(namespace, name, value);
	};
}
/** Accessor for a CSS property; writes inline styles so they override attributes and stylesheet rules. */
function styleAccessor(property, parse, serialize) {
	return (node) => ({
		read: () => parse(getComputedStyle(node).getPropertyValue(property)),
		write: (value) => {
			node.style.setProperty(property, serialize(value));
		},
		capture: () => {
			const value = node.style.getPropertyValue(property);
			const priority = node.style.getPropertyPriority(property);
			return () => {
				if (value) node.style.setProperty(property, value, priority);
				else node.style.removeProperty(property);
			};
		}
	});
}
const identity = (value) => value;
const ACCESSORS = {
	transform: (node) => ({
		read: () => ({
			local: localMatrix(node),
			total: totalMatrix(node)
		}),
		write: (value) => {
			node.setAttribute("transform", value.local.toString());
		},
		capture: () => attributeRestorer(node, "transform")
	}),
	bbox: (node) => ({
		read: () => {
			const { x, y, width, height } = node.getBBox();
			return {
				x,
				y,
				width,
				height
			};
		},
		write: () => {},
		capture: () => () => {}
	}),
	text: (node) => ({
		read: () => node.textContent,
		write: (value) => {
			node.textContent = value;
		},
		capture: () => {
			const text = node.textContent;
			return () => {
				node.textContent = text;
			};
		}
	}),
	href: (node, assets) => ({
		read: () => {
			const url = node.getAttribute("href") ?? node.getAttributeNS(XLINK_NS$2, "href") ?? "";
			return url ? assets.nameOf(url) : "";
		},
		write: (value) => {
			const url = value ? assets.resolve(value) : "";
			if (url && isSafeUrl(url)) node.setAttribute("href", url);
			else {
				node.removeAttribute("href");
				node.removeAttributeNS(XLINK_NS$2, "href");
			}
		},
		capture: () => {
			const restoreHref = attributeRestorer(node, "href");
			const restoreXlink = attributeRestorer(node, "href", XLINK_NS$2);
			return () => {
				restoreHref();
				restoreXlink();
			};
		}
	}),
	fill: styleAccessor("fill", identity, identity),
	stroke: styleAccessor("stroke", identity, identity),
	"stroke-width": styleAccessor("stroke-width", parseFloat, (value) => `${String(value)}px`),
	opacity: styleAccessor("opacity", parseFloat, String),
	display: styleAccessor("display", identity, identity),
	visibility: styleAccessor("visibility", identity, identity)
};
function createAccessor(node, attribute, assets) {
	return ACCESSORS[attribute](node, assets);
}
// src/runtime/element/element-state.ts
/**
* Buffered attribute access for one element.
* - Default values: effective values before any modification, read once and cached
* - Modifications are collected and written to the DOM in `apply()`
* - Attributes modified earlier but not in the current frame are restored to their original markup state
*/
var ElementState = class {
	#node;
	#assets;
	#accessors = /* @__PURE__ */ new Map();
	#defaults = /* @__PURE__ */ new Map();
	#modified = /* @__PURE__ */ new Map();
	/** Attributes currently differing from markup, with their restore functions. */
	#restorers = /* @__PURE__ */ new Map();
	constructor(node, assets) {
		this.#node = node;
		this.#assets = assets;
	}
	getDefaultValue(attribute) {
		if (!this.#defaults.has(attribute)) this.#defaults.set(attribute, this.#accessor(attribute).read());
		return this.#defaults.get(attribute);
	}
	getDefaultValues(attributes) {
		return Object.fromEntries(attributes.map((attribute) => [attribute, this.getDefaultValue(attribute)]));
	}
	/** Value modified in the current frame, otherwise the default value. */
	getValue(attribute) {
		return this.#modified.has(attribute) ? this.#modified.get(attribute) : this.getDefaultValue(attribute);
	}
	getValues(attributes) {
		return Object.fromEntries(attributes.map((attribute) => [attribute, this.getValue(attribute)]));
	}
	setValue(attribute, value) {
		this.getDefaultValue(attribute);
		if (!this.#restorers.has(attribute)) this.#restorers.set(attribute, this.#accessor(attribute).capture());
		this.#modified.set(attribute, value);
	}
	setValues(values) {
		const entries = Object.entries(values);
		for (const [attribute, value] of entries) if (value !== void 0) this.setValue(attribute, value);
	}
	/** Writes modifications to the DOM, restores attributes that are no longer modified and starts a new frame. */
	apply() {
		for (const [attribute, restore] of this.#restorers) if (this.#modified.has(attribute)) this.#accessor(attribute).write(this.#modified.get(attribute));
		else {
			restore();
			this.#restorers.delete(attribute);
		}
		this.#modified.clear();
	}
	/** Discards modifications of the current frame. */
	clear() {
		this.#modified.clear();
	}
	#accessor(attribute) {
		let accessor = this.#accessors.get(attribute);
		if (!accessor) {
			accessor = createAccessor(this.#node, attribute, this.#assets);
			this.#accessors.set(attribute, accessor);
		}
		return accessor;
	}
};
// src/runtime/element/element.ts
const log$5 = createLogger("cuttleskin.element");
/**
* Runtime wrapper of an SVG element.
* - Collects transform functions and renders them in priority order in the render phase
* - Restores the original markup state when transforms are removed or the element is destroyed
* - Forwards DOM events via `dom` (e.g. `element.dom.on('click', ...)`, bubbled as `element.click`)
*/
var RuntimeElement = class extends Observable {
	node;
	/** DOM events of the node. */
	dom;
	#state;
	#scheduler;
	#transforms = [];
	#unscheduleRender;
	constructor(node, context, config) {
		super(context.events, "element");
		this.node = node;
		this.dom = new DomObservable(node, context.events, "element", config?.name);
		this.#state = new ElementState(node, context.assets);
		this.#scheduler = context.scheduler;
		for (const event of config?.events ?? []) this.dom.on(event, () => void 0);
	}
	get id() {
		return this.node.id;
	}
	getDefaultValue(attribute) {
		return this.#state.getDefaultValue(attribute);
	}
	getDefaultValues(attributes) {
		return this.#state.getDefaultValues(attributes);
	}
	/**
	* Adds a transform function executed on every render; higher priorities run first.
	* Returns a function that removes it again and re-renders the element.
	*/
	transform(fn, priority = 0) {
		const entry = {
			fn,
			priority
		};
		this.#transforms.push(entry);
		this.#scheduleRender();
		return () => {
			const index = this.#transforms.indexOf(entry);
			if (index < 0) return;
			this.#transforms.splice(index, 1);
			this.#scheduleRender();
		};
	}
	/** Current position and size on screen. */
	screenBBox() {
		return screenBBox(this.node);
	}
	/** Removes all transforms, restores the original markup state in the next reset phase and removes listeners. */
	destroy() {
		this.#transforms = [];
		this.#state.clear();
		this.#unscheduleRender?.();
		this.#scheduler.scheduleReset(() => {
			this.#state.apply();
		});
		this.emit("destroy", this);
		this.dom.destroy();
		super.destroy();
	}
	#scheduleRender() {
		this.#unscheduleRender?.();
		this.#unscheduleRender = this.#scheduler.scheduleRender(() => {
			this.#render();
		});
	}
	#render() {
		this.#unscheduleRender = void 0;
		const ordered = [...this.#transforms].sort((left, right) => right.priority - left.priority);
		for (const { fn } of ordered) fn(this.#state);
		this.#state.apply();
		this.emit("render", this);
		log$5.debug("Rendered element", this.id);
	}
};
// src/runtime/transformation/types/appearance.ts
/**
* Sets the opacity. At opacity 0 the element is also hidden (`visibility: hidden`) so it no longer receives
* pointer events; this is skipped in the editor to keep the visibility defined in the markup.
*/
function opacity(model, settings) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateNumber);
	const toggleVisibility = settings.mode !== "editor";
	return {
		attributes: ["opacity", "visibility"],
		calculate: (value, defaults) => translation(value, model.defaultValue(defaults.opacity)),
		interpolate: interpolateNumber,
		apply: (value) => toggleVisibility ? {
			opacity: value,
			visibility: value === 0 ? "hidden" : "inherit"
		} : { opacity: value }
	};
}
/** Sets the fill paint. */
function fillColor(model) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateCssColor);
	return {
		attributes: ["fill"],
		calculate: (value, defaults) => translation(value, model.defaultValue(defaults.fill)),
		interpolate: interpolateCssColor,
		apply: (fill) => ({ fill })
	};
}
/** Sets the stroke paint. */
function strokeColor(model) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateCssColor);
	return {
		attributes: ["stroke"],
		calculate: (value, defaults) => translation(value, model.defaultValue(defaults.stroke)),
		interpolate: interpolateCssColor,
		apply: (stroke) => ({ stroke })
	};
}
/** Sets the stroke width in user units. */
function strokeWidth(model) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateNumber);
	return {
		attributes: ["stroke-width"],
		calculate: (value, defaults) => translation(value, model.defaultValue(defaults["stroke-width"])),
		interpolate: interpolateNumber,
		apply: (width) => ({ "stroke-width": width })
	};
}
/** Replaces the text content; supports `bind` to show the formatted variable value. */
function text(model) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateDiscrete);
	return {
		attributes: ["text"],
		calculate: (value, defaults) => translation(value, model.defaultValue(defaults.text)),
		interpolate: interpolateDiscrete,
		apply: (content) => ({ text: content }),
		fromText: (content) => content
	};
}
/** Replaces the image of an `<image>` element by asset name; supports `bind`. */
function imageUrl(model) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateDiscrete);
	return {
		attributes: ["href"],
		calculate: (value, defaults) => translation(value, model.defaultValue(defaults.href)),
		interpolate: interpolateDiscrete,
		apply: (href) => ({ href }),
		fromText: (name) => name
	};
}
// src/runtime/transformation/types/geometric.ts
/**
* Applies `matrix`, given in the coordinate system of the nearest `<svg>`, on top of the current transform.
* The element's local transform becomes `local * total^-1 * matrix * total`.
*/
function applyInSvgSpace(transform, matrix) {
	return {
		local: transform.local.multiply(transform.total.inverse()).multiply(matrix).multiply(transform.total),
		total: matrix.multiply(transform.total)
	};
}
/**
* Point values of a `translate` or `scale` transformation. With `axis`, the frames hold single
* numbers for that axis and the other axis keeps `neutral` (0 for moves, 1 for scaling).
*/
function pointValues(model, neutral) {
	const axis = model.config.axis;
	if (axis === "x" || axis === "y") {
		const numbers = model;
		const translation = createTranslation(model.variable.type, numbers.frames, interpolateNumber);
		return (value) => {
			const single = translation(value, numbers.defaultValue(neutral));
			return axis === "x" ? {
				x: single,
				y: neutral
			} : {
				x: neutral,
				y: single
			};
		};
	}
	const translation = createTranslation(model.variable.type, model.frames, interpolatePoint);
	return (value) => translation(value, model.defaultValue({
		x: neutral,
		y: neutral
	}));
}
/** Moves the element by a point value in `<svg>` coordinates. */
function translate(model) {
	return {
		attributes: ["transform"],
		calculate: pointValues(model, 0),
		interpolate: interpolatePoint,
		apply: (offset, { transform }) => ({ transform: applyInSvgSpace(transform, new DOMMatrix().translate(offset.x, offset.y)) })
	};
}
/** Rotates the element by an angle in degrees around `origin` (anchor of its bounding box). */
function rotate(model) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateNumber);
	return {
		attributes: ["transform", "bbox"],
		calculate: (value) => translation(value, model.defaultValue(0)),
		interpolate: interpolateNumber,
		apply: (angle, { transform, bbox }) => {
			const origin = boxPosition(bbox, model.config.origin);
			const pivot = new DOMPoint(origin.x, origin.y).matrixTransform(transform.total);
			return { transform: applyInSvgSpace(transform, new DOMMatrix().translate(pivot.x, pivot.y).rotate(angle).translate(-pivot.x, -pivot.y)) };
		}
	};
}
/** Scales the element by a point factor around `origin` in its own user space. */
function scale(model) {
	return {
		attributes: ["transform", "bbox"],
		calculate: pointValues(model, 1),
		interpolate: interpolatePoint,
		apply: (factor, { transform, bbox }) => {
			const pivot = boxPosition(bbox, model.config.origin);
			const scaling = new DOMMatrix().translate(pivot.x, pivot.y).scale(factor.x, factor.y).translate(-pivot.x, -pivot.y);
			return { transform: {
				local: transform.local.multiply(scaling),
				total: transform.total.multiply(scaling)
			} };
		}
	};
}
/**
* Position and direction on a path, given as percentage of its length, in `<svg>` coordinates.
* The direction is the chord between two points just before and after the position, so it is the
* mean direction exactly at a corner; at the ends only the inner side is used.
*/
function pathPose(path, percent) {
	const length = path.getTotalLength();
	const at = Math.min(Math.max(percent, 0), 100) / 100 * length;
	const matrix = totalMatrix(path);
	const point = (distance) => {
		const local = path.getPointAtLength(Math.min(Math.max(distance, 0), length));
		return new DOMPoint(local.x, local.y).matrixTransform(matrix);
	};
	const { x, y } = point(at);
	const delta = Math.max(length * 1e-4, .001);
	const before = point(at - delta);
	const after = point(at + delta);
	const dx = after.x - before.x;
	const dy = after.y - before.y;
	return {
		x,
		y,
		angle: dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx) * 180 / Math.PI
	};
}
/**
* Moves the element along `path` so that its `origin` anchor lies on the path; the value is the position
* in percent of the path length (0–100). Overrides the position reached by higher-priority transforms.
* With `orient`, the element is also rotated around the anchor by the direction of the path; it is
* drawn facing right (positive x axis), and a rotation it already has is kept on top.
*/
function motionPath(model, path) {
	const translation = createTranslation(model.variable.type, model.frames, interpolateNumber);
	const orient = model.config.orient === true;
	return {
		attributes: ["transform", "bbox"],
		calculate: (value) => translation(value, model.defaultValue(0)),
		interpolate: interpolateNumber,
		apply: (percent, { transform, bbox }) => {
			const target = pathPose(path, percent);
			const anchor = boxPosition(bbox, model.config.origin);
			const current = new DOMPoint(anchor.x, anchor.y).matrixTransform(transform.total);
			let matrix = new DOMMatrix().translate(target.x - current.x, target.y - current.y);
			if (orient) matrix = new DOMMatrix().translate(target.x, target.y).rotate(target.angle).translate(-target.x, -target.y).multiply(matrix);
			return { transform: applyInSvgSpace(transform, matrix) };
		}
	};
}
// src/runtime/transformation/factory.ts
/**
* Creates the behaviour for the model's transformation type.
* Frame values are trusted to match the type; validating them is the job of the config parser.
*/
function createTransformType(model, settings, path) {
	switch (model.type) {
		case "translate": return translate(model);
		case "rotate": return rotate(model);
		case "scale": return scale(model);
		case "opacity": return opacity(model, settings);
		case "fill-color": return fillColor(model);
		case "stroke-color": return strokeColor(model);
		case "stroke-width": return strokeWidth(model);
		case "text": return text(model);
		case "image-url": return imageUrl(model);
		case "motion-path":
			assert(path, `Path element missing: ${String(model.config.path)}`);
			return motionPath(model, path);
	}
}
// src/runtime/transformation/updater.ts
/** Applies every value immediately. */
function discreteUpdater(apply) {
	return {
		update: apply,
		destroy: () => void 0
	};
}
/**
* Animates from the currently displayed value to the next one. The first value is applied immediately;
* a new value during a running animation starts from the intermediate value reached so far.
*/
function transitionUpdater(transition, interpolate, apply) {
	const easing = resolveEasing(transition.easing);
	let animation;
	let current;
	return {
		update(next) {
			animation?.stop();
			if (!current) {
				current = { value: next };
				apply(next);
				return;
			}
			const from = current.value;
			const state = current;
			animation = animate({
				duration: transition.duration,
				easing,
				onUpdate: (progress) => {
					state.value = interpolate(from, next, progress);
					apply(state.value);
				}
			});
		},
		destroy() {
			animation?.stop();
		}
	};
}
// src/runtime/transformation/transformation.ts
const log$4 = createLogger("cuttleskin.transformation");
/** Shape followed by a `motion-path` transformation; throws if it does not exist or has no geometry. */
function resolvePath(config, context) {
	if (config.type !== "motion-path" || config.path === void 0) return void 0;
	const node = context.getElement(config.path)?.node;
	assert(node, `Path element does not exist: ${config.path}`);
	assert(node instanceof SVGGeometryElement, `Element is not a path or shape: ${config.path}`);
	return node;
}
/**
* Connects a variable with an element:
* - On variable changes, computes the new value in the transform phase
* - Applies the value (optionally animated) as transform function on the element
*/
var Transformation = class extends Observable {
	model;
	#variable;
	#element;
	#type;
	#updater;
	#scheduler;
	#unobserve;
	#unschedule;
	#removeTransform;
	/** Throws if variable or element do not exist. */
	constructor(config, context) {
		super(context.events, "transformation");
		const variable = context.getVariable(config.variable);
		const element = context.getElement(config.element);
		assert(variable, `Variable does not exist: ${config.variable}`);
		assert(element, `Element does not exist: ${config.element}`);
		this.#variable = variable;
		this.#element = element;
		this.#scheduler = context.scheduler;
		this.model = createTransformationModel(config, variable.model);
		this.#type = createTransformType(this.model, context.settings, resolvePath(config, context));
		if (config.bind && !this.#type.fromText) log$4.warn(`Transformation type does not support bind: ${config.type}`, this.model.name);
		const apply = (value) => {
			this.#apply(value);
		};
		const transition = config.transition;
		this.#updater = transition && Number.isFinite(transition.duration) && transition.duration > 0 ? transitionUpdater(transition, (from, to, t) => this.#type.interpolate(from, to, t), apply) : discreteUpdater(apply);
		this.#unobserve = variable.on("change", () => {
			this.schedule();
		});
	}
	/** Schedules a recalculation in the next transform phase. */
	schedule() {
		this.#unschedule?.();
		this.#unschedule = this.#scheduler.scheduleTransform(() => {
			this.#update();
		}, this.model.priority);
	}
	destroy() {
		this.#removeTransform?.();
		this.#updater.destroy();
		this.#unobserve();
		this.#unschedule?.();
		this.emit("destroy", this);
		super.destroy();
	}
	#update() {
		this.#unschedule = void 0;
		const type = this.#type;
		const value = this.model.config.bind && type.fromText ? type.fromText(this.#variable.formattedValue) : type.calculate(this.#variable.value, this.#element.getDefaultValues(type.attributes));
		this.#updater.update(value);
		this.emit("update", this);
	}
	#apply(value) {
		const type = this.#type;
		this.#removeTransform?.();
		this.#removeTransform = this.#element.transform((state) => {
			state.setValues(type.apply(value, state.getValues(type.attributes)));
		}, this.model.priority);
	}
};
// src/runtime/variable/value.ts
function parseNumber(value) {
	const parsed = parseFloat(value);
	return Number.isNaN(parsed) ? null : parsed;
}
/** Converts external input into the variable's type; `null` if it cannot be represented. */
function convertValue(value, type) {
	switch (type) {
		case "number":
			if (typeof value === "number") return Number.isFinite(value) ? value : null;
			if (typeof value === "string") return parseNumber(value);
			if (typeof value === "boolean") return value ? 1 : 0;
			return null;
		case "boolean":
			if (typeof value === "boolean") return value;
			if (typeof value === "number") return value > 0;
			if (typeof value === "string") {
				const number = parseNumber(value);
				return number === null ? value.trim().toLowerCase() === "true" : number > 0;
			}
			return null;
		case "text":
			if (typeof value === "string") return value;
			if (typeof value === "number" || typeof value === "boolean") return String(value);
			return null;
		case "series":
		case "xy": {
			const normalize = type === "series" ? normalizeSeries : normalizeXy;
			if (typeof value === "string") try {
				return normalize(JSON.parse(value));
			} catch {
				return null;
			}
			return normalize(value);
		}
	}
}
/** Clamps number values into the configured domain. */
function sanitizeValue(value, config) {
	if (config.type !== "number" || typeof value !== "number") return value;
	return Math.min(Math.max(value, config.minimum), config.maximum);
}
/** Display text of a value; numbers are rounded to integers, series give their last value. */
function formatValue(value) {
	if (value === null) return "";
	if (typeof value === "number") return String(Math.round(value));
	if (typeof value === "object") {
		for (let i = value.points.length - 1; i >= 0; i--) {
			const v = value.points[i]?.v;
			if (v !== void 0 && v !== null) return String(Math.round(v));
		}
		return "";
	}
	return String(value);
}
/** Value used when no `defaultValue` is configured. */
function domainDefault(config) {
	switch (config.type) {
		case "number": return config.minimum;
		case "boolean": return false;
		case "text": return "";
		case "series":
		case "xy": return { points: [] };
	}
}
// src/runtime/variable/variable.ts
/** Runtime state of a configured variable: converts, clamps and formats values and notifies on change. */
var Variable = class extends Observable {
	model;
	#value = null;
	#formattedValue = "";
	constructor(config, parent) {
		super(parent, "variable");
		this.model = createVariableModel(config);
		this.reset();
	}
	get name() {
		return this.model.name;
	}
	/** Current value; `null` if the last input could not be converted. */
	get value() {
		return this.#value;
	}
	/** Display text of the current value. */
	get formattedValue() {
		return this.#formattedValue;
	}
	/**
	* Sets a new value. The input is converted to the variable type and clamped to the domain.
	* `formattedValue` overrides the generated display text.
	*/
	setValue(value, formattedValue) {
		const config = this.model.config;
		this.#value = sanitizeValue(convertValue(value, config.type), config);
		this.#formattedValue = formattedValue ?? formatValue(this.#value);
		this.emit("change", this, this.#value, this.#formattedValue);
	}
	/** Restores the configured default value. */
	reset() {
		this.setValue(this.model.config.defaultValue ?? domainDefault(this.model.config));
	}
	destroy() {
		this.emit("destroy", this);
		super.destroy();
	}
};
// src/runtime/runtime.ts
const EMPTY_CONFIG = Object.freeze({
	variables: [],
	transformations: []
});
const log$3 = createLogger("cuttleskin.runtime");
/**
* Builds variables, elements and transformations from a graphic configuration and manages their lifecycle.
* Entries that fail to initialize (e.g. missing SVG element) are logged and skipped.
*/
var Runtime = class {
	#context;
	#config = EMPTY_CONFIG;
	#variables = /* @__PURE__ */ new Map();
	#elements = /* @__PURE__ */ new Map();
	#transformations = [];
	#charts = [];
	constructor(context) {
		this.#context = context;
	}
	/** The currently loaded configuration. */
	get config() {
		return this.#config;
	}
	get variables() {
		return this.#variables;
	}
	get transformations() {
		return this.#transformations;
	}
	get charts() {
		return this.#charts;
	}
	/** Replaces the current configuration; the previous one is destroyed and its DOM changes restored. */
	load(config) {
		this.#clear();
		this.#config = config;
		for (const element of config.elements ?? []) this.#createElement(element);
		for (const variable of config.variables) this.#createVariable(variable);
		const context = this.#transformationContext();
		for (const transformation of config.transformations) this.#createTransformation(transformation, context);
		for (const transformation of this.#transformations) transformation.schedule();
		for (const chart of config.charts ?? []) this.#createChart(chart);
		for (const chart of this.#charts) chart.schedule();
		log$3.debug(`Loaded ${String(this.#variables.size)} variables, ${String(this.#transformations.length)} transformations`);
	}
	getVariable(name) {
		return this.#variables.get(name);
	}
	/** Sets a variable value; logs a warning if the variable does not exist. */
	setValue(name, value, formattedValue) {
		const variable = this.#variables.get(name);
		if (!variable) {
			log$3.warn(`Variable does not exist: ${name}`);
			return;
		}
		variable.setValue(value, formattedValue);
	}
	getValue(name) {
		return this.#variables.get(name)?.value;
	}
	/**
	* Runtime wrapper for an element of the document, created on first access.
	* Elements with an ID are cached; `undefined` if no such element exists.
	*/
	getElement(elementOrId) {
		const id = typeof elementOrId === "string" ? elementOrId : elementOrId.id;
		const cached = id ? this.#elements.get(id) : void 0;
		if (cached) return cached;
		const node = typeof elementOrId === "string" ? this.#context.document.getElement(elementOrId) : elementOrId;
		if (!node) return void 0;
		const element = this.#newElement(node);
		if (id) this.#elements.set(id, element);
		return element;
	}
	destroy() {
		this.#clear();
		this.#config = EMPTY_CONFIG;
	}
	#clear() {
		for (const chart of this.#charts) chart.destroy();
		this.#charts = [];
		for (const transformation of this.#transformations) transformation.destroy();
		for (const variable of this.#variables.values()) variable.destroy();
		for (const element of this.#elements.values()) element.destroy();
		this.#transformations = [];
		this.#variables = /* @__PURE__ */ new Map();
		this.#elements = /* @__PURE__ */ new Map();
	}
	#newElement(node, config) {
		const { scheduler, assets, events } = this.#context;
		return new RuntimeElement(node, events ? {
			scheduler,
			assets,
			events
		} : {
			scheduler,
			assets
		}, config);
	}
	#createElement(config) {
		const node = this.#context.document.getElement(config.id);
		if (!node) {
			log$3.error(`Error initializing element: ${config.id}`, "Element does not exist");
			return;
		}
		this.#elements.set(config.id, this.#newElement(node, config));
	}
	#createVariable(config) {
		this.#variables.set(config.name, new Variable(config, this.#context.events));
	}
	#createTransformation(config, context) {
		try {
			this.#transformations.push(new Transformation(config, context));
		} catch (error) {
			log$3.error(`Error initializing transformation: ${config.name ?? `${config.type}_${config.element}`}`, error);
		}
	}
	#createChart(config) {
		if (!isChartComplete(config)) return;
		const { scheduler, document, events } = this.#context;
		const context = {
			scheduler,
			getVariable: (name) => this.getVariable(name),
			getNode: (id) => document.getElement(id)
		};
		try {
			this.#charts.push(new Chart(config, events ? {
				...context,
				events
			} : context));
		} catch (error) {
			log$3.error(`Error initializing chart: ${config.name ?? config.plot}`, error);
		}
	}
	#transformationContext() {
		const { scheduler, settings, events } = this.#context;
		const lookups = {
			getVariable: (name) => this.getVariable(name),
			getElement: (id) => this.getElement(id)
		};
		return events ? {
			scheduler,
			settings,
			events,
			...lookups
		} : {
			scheduler,
			settings,
			...lookups
		};
	}
};
// src/runtime/load-config.ts
/**
* Loads and validates a graphic configuration.
* Rejects on network errors; JSON and schema problems are returned as `issues`.
*/
async function loadGraphicConfig(url, init) {
	return parseGraphicConfigJson(await fetchText(url, init));
}
// src/document/sanitize.ts
const SVG_NS$3 = "http://www.w3.org/2000/svg";
/** SVG elements that can run script or embed HTML; removed with their content. */
const BLOCKED_ELEMENTS = /* @__PURE__ */ new Set([
	"script",
	"foreignobject",
	"handler",
	"listener"
]);
/** SMIL elements that could set an event handler or a link at runtime. */
const ANIMATION_ELEMENTS = /* @__PURE__ */ new Set([
	"animate",
	"set",
	"animatetransform",
	"animatemotion"
]);
/** Whether an attribute name is an event handler (`onload`, `onclick`, …). */
function isEventHandler(name) {
	return name.toLowerCase().startsWith("on");
}
/** Whether a SMIL animation targets an event handler or a link. */
function animatesUnsafeAttribute(element) {
	const target = (element.getAttribute("attributeName") ?? "").trim().toLowerCase();
	const name = target.includes(":") ? target.slice(target.indexOf(":") + 1) : target;
	return isEventHandler(name) || name === "href";
}
/** Whether the element must be removed with its content. */
function isBlocked(element) {
	if (element.namespaceURI !== SVG_NS$3) return true;
	const name = element.localName.toLowerCase();
	if (BLOCKED_ELEMENTS.has(name)) return true;
	return ANIMATION_ELEMENTS.has(name) && animatesUnsafeAttribute(element);
}
/** Removes event handlers and unsafe links from the attributes of one element. */
function cleanAttributes(element) {
	for (const attribute of [...element.attributes]) {
		const name = attribute.localName;
		if (isEventHandler(name) || name.toLowerCase() === "href" && !isSafeUrl(attribute.value)) element.removeAttributeNode(attribute);
	}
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
function sanitizeSvg(root) {
	const visit = (node) => {
		for (const child of [...node.childNodes]) if (child.nodeType === Node.PROCESSING_INSTRUCTION_NODE) child.remove();
		else if (child instanceof Element) {
			if (isBlocked(child)) child.remove();
			else {
				cleanAttributes(child);
				visit(child);
			}
		}
	};
	if (root instanceof Element) {
		if (isBlocked(root)) return false;
		cleanAttributes(root);
	} else if (root.nodeType === Node.PROCESSING_INSTRUCTION_NODE) return false;
	visit(root);
	return true;
}
// src/document/document.ts
const SVG_NS$2 = "http://www.w3.org/2000/svg";
const XLINK_NS$1 = "http://www.w3.org/1999/xlink";
/** Parses SVG markup; markup with several root elements is parsed as children of a wrapper. */
function parseMarkup(markup) {
	const parser = new DOMParser();
	const document = parser.parseFromString(markup, "image/svg+xml");
	if (!document.querySelector("parsererror")) return [document.documentElement];
	const wrapped = parser.parseFromString(`<svg xmlns="${SVG_NS$2}" xmlns:xlink="${XLINK_NS$1}">${markup}</svg>`, "image/svg+xml");
	const error = wrapped.querySelector("parsererror");
	assert(!error, `Invalid SVG markup: ${error?.textContent ?? ""}`);
	return [...wrapped.documentElement.childNodes];
}
/** First `<svg>` element among or inside the nodes. */
function findSvg(nodes) {
	for (const node of nodes) {
		if (node instanceof SVGSVGElement) return node;
		if (node instanceof Element || node instanceof Document || node instanceof DocumentFragment) {
			const found = node.querySelector("svg");
			if (found instanceof SVGSVGElement) return found;
		}
	}
	return null;
}
/** Length in pixels for unitless or `px` values, otherwise `null`. */
function pixelSize(value) {
	return value && /^\s*[\d.]+(px)?\s*$/.test(value) ? parseFloat(value) : null;
}
/** Bounds declared by an SVG root via `viewBox` or pixel `width`/`height`. */
function declaredBounds(svg) {
	const viewBox = svg.getAttribute("viewBox");
	if (viewBox) {
		const [x = 0, y = 0, width = 0, height = 0] = viewBox.trim().split(/[\s,]+/).map(Number);
		if ([
			x,
			y,
			width,
			height
		].every(Number.isFinite)) return {
			x,
			y,
			width,
			height
		};
	}
	const width = pixelSize(svg.getAttribute("width"));
	const height = pixelSize(svg.getAttribute("height"));
	return width && height ? {
		x: 0,
		y: 0,
		width,
		height
	} : null;
}
/**
* The SVG content of a graphic inside its container.
* - Owns the content layer (`<svg>`) that view and runtime work on
* - Loads markup, adapts nested SVGs and resolves image URLs against the asset root
* - Provides content bounds (declared by the SVG or measured) and the container size
*/
var GraphicDocument = class extends Observable {
	container;
	contentLayer;
	#assets = createAssetResolver();
	#assetRoot = "";
	#assetUrls = {};
	#bounds = null;
	/** Removes all existing children of `container`. */
	constructor(container, parent) {
		super(parent, "document");
		this.container = container;
		this.contentLayer = container.ownerDocument.createElementNS(SVG_NS$2, "svg");
		this.contentLayer.setAttribute("overflow", "hidden");
		this.contentLayer.style.display = "block";
		container.replaceChildren(this.contentLayer);
	}
	/**
	* Replaces the content with an SVG document. Its `viewBox` or pixel size becomes the document bounds.
	* Throws if the content is not and does not contain an `<svg>` element.
	*/
	load(content) {
		const svg = findSvg(typeof content === "string" ? parseMarkup(content) : [content]);
		assert(svg, "Content must be or contain an SVG element");
		this.contentLayer.replaceChildren();
		this.#bounds = declaredBounds(svg);
		this.append(svg);
	}
	/**
	* Adds content to the content layer or to `parent`. The content is sanitized first: scripts,
	* event handlers, HTML and unsafe links are removed (see `sanitizeSvg`).
	*/
	append(content, parent = this.contentLayer) {
		const nodes = typeof content === "string" ? parseMarkup(content) : [content];
		for (const node of nodes) {
			const imported = node.ownerDocument === this.contentLayer.ownerDocument ? node : this.contentLayer.ownerDocument.importNode(node, true);
			if (!sanitizeSvg(imported)) continue;
			this.#prepare(imported);
			parent.append(imported);
		}
		this.emit("contentChange");
	}
	remove(node) {
		node.parentNode?.removeChild(node);
		this.emit("contentChange");
	}
	clear() {
		this.contentLayer.replaceChildren();
		this.#bounds = null;
		this.emit("contentChange");
	}
	/** First element in the content matching a CSS selector. */
	find(selector) {
		return this.contentLayer.querySelector(selector);
	}
	/** Graphics element with the given ID inside the content. */
	getElement(id) {
		const element = this.find(`#${CSS.escape(id)}`);
		return element instanceof SVGGraphicsElement ? element : null;
	}
	/** Topmost content element at a viewport position. */
	elementAt(clientX, clientY) {
		const element = this.contentLayer.ownerDocument.elementFromPoint(clientX, clientY);
		return element && element !== this.contentLayer && this.contentLayer.contains(element) ? element : null;
	}
	/** Root for relative image URLs, e.g. `assets/`; a trailing slash is added if missing. */
	setAssetRoot(root) {
		this.#assetRoot = root && !root.endsWith("/") ? `${root}/` : root;
		this.#assets = createAssetResolver(this.#assetRoot, this.#assetUrls);
	}
	/**
	* URLs of individual images by file name; they take precedence over the asset root. Takes
	* effect for markup loaded afterwards and for all values set by transformations.
	*/
	setAssetUrls(urls) {
		this.#assetUrls = { ...urls };
		this.#assets = createAssetResolver(this.#assetRoot, this.#assetUrls);
	}
	resolve(nameOrUrl) {
		return this.#assets.resolve(nameOrUrl);
	}
	nameOf(url) {
		return this.#assets.nameOf(url);
	}
	/** Overrides the bounds declared by the loaded SVG; `null` uses the measured content bounds. */
	setDocumentBounds(bounds) {
		this.#bounds = bounds;
	}
	/** Declared or explicitly set bounds, otherwise the bounding box of the content. */
	contentBounds() {
		if (this.#bounds) return this.#bounds;
		const { x, y, width, height } = this.contentLayer.getBBox();
		return {
			x,
			y,
			width,
			height
		};
	}
	/** Inner size of the container. */
	viewSize() {
		const style = getComputedStyle(this.container);
		return {
			width: parseFloat(style.width) || 0,
			height: parseFloat(style.height) || 0
		};
	}
	destroy() {
		this.contentLayer.remove();
		super.destroy();
	}
	/**
	* Adapts content for display:
	* - Nested SVGs lose their `viewBox` (conflicts with zooming) and get `overflow: visible` (no clipping)
	* - Relative image URLs are resolved against the asset root
	*/
	#prepare(node) {
		if (!(node instanceof Element)) return;
		const svgs = [...node.querySelectorAll("svg"), ...node.localName === "svg" ? [node] : []];
		for (const svg of svgs) {
			svg.setAttribute("overflow", "visible");
			svg.removeAttribute("viewBox");
		}
		const images = [...node.querySelectorAll("image"), ...node.localName === "image" ? [node] : []];
		for (const image of images) for (const [namespace, name] of [[null, "href"], [XLINK_NS$1, "href"]]) {
			const url = image.getAttributeNS(namespace, name);
			if (url) image.setAttributeNS(namespace, namespace ? "xlink:href" : "href", this.resolve(url));
		}
	}
};
// src/view/viewport.ts
const MIN_ZOOM_LEVEL = .01;
const MAX_ZOOM_LEVEL = 99.99;
function clampZoom(level) {
	return Math.min(Math.max(level, MIN_ZOOM_LEVEL), MAX_ZOOM_LEVEL);
}
const INITIAL_STATE = {
	x: 0,
	y: 0,
	width: 0,
	height: 0,
	zoomLevel: 1,
	viewSize: {
		width: 0,
		height: 0
	},
	contentBounds: {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	}
};
/** Immutable visible area of the content; all operations return a new viewport. */
var Viewport = class Viewport {
	x;
	y;
	width;
	height;
	zoomLevel;
	viewSize;
	contentBounds;
	constructor(state = INITIAL_STATE) {
		this.x = state.x;
		this.y = state.y;
		this.width = state.width;
		this.height = state.height;
		this.zoomLevel = state.zoomLevel;
		this.viewSize = state.viewSize;
		this.contentBounds = state.contentBounds;
		Object.freeze(this);
	}
	/** Center of the content bounds. */
	get contentCenter() {
		const { x, y, width, height } = this.contentBounds;
		return {
			x: x + width / 2,
			y: y + height / 2
		};
	}
	/** Center of the visible area. */
	get center() {
		return {
			x: this.x + this.width / 2,
			y: this.y + this.height / 2
		};
	}
	/** `viewBox` attribute value. */
	get viewBox() {
		return [
			this.x,
			this.y,
			this.width,
			this.height
		].join(" ");
	}
	with(changes) {
		const { x, y, width, height, zoomLevel, viewSize, contentBounds } = this;
		return new Viewport({
			x,
			y,
			width,
			height,
			zoomLevel,
			viewSize,
			contentBounds,
			...changes
		});
	}
	/** Adapts the visible area to the view size, keeping the zoom level and the top-left corner. */
	resize() {
		return this.with({
			width: this.viewSize.width / this.zoomLevel,
			height: this.viewSize.height / this.zoomLevel
		});
	}
	moveBy(dx, dy) {
		return this.with({
			x: this.x + dx,
			y: this.y + dy
		});
	}
	centerAt(x, y) {
		return this.with({
			x: x - this.width / 2,
			y: y - this.height / 2
		});
	}
	/** Zooms so that `target` (content coordinates, default: center) stays at the same screen position. */
	zoomTo(zoomLevel, target = this.center) {
		const level = clampZoom(zoomLevel);
		const width = this.viewSize.width / level;
		const height = this.viewSize.height / level;
		const ratioX = this.width ? (target.x - this.x) / this.width : .5;
		const ratioY = this.height ? (target.y - this.y) / this.height : .5;
		return this.with({
			zoomLevel: level,
			x: this.x - (width - this.width) * ratioX,
			y: this.y - (height - this.height) * ratioY,
			width,
			height
		});
	}
	zoomIn(factor, target) {
		return this.zoomTo(this.zoomLevel * factor, target);
	}
	zoomOut(factor, target) {
		return this.zoomTo(this.zoomLevel / factor, target);
	}
	/** Shows the whole content, centered, with `padding` content units on each side. */
	zoomToFit(padding = 0) {
		const { width, height } = this.contentBounds;
		const level = Math.min(this.viewSize.width / (width + 2 * padding), this.viewSize.height / (height + 2 * padding));
		const center = this.contentCenter;
		return this.zoomTo(level).centerAt(center.x, center.y);
	}
	/** Zoom level 1, centered on the content. */
	zoomToOriginal() {
		const center = this.contentCenter;
		return this.zoomTo(1).centerAt(center.x, center.y);
	}
	/** Shows `bounds` completely and centered, keeping the aspect ratio of the view. */
	setBounds(bounds) {
		const level = clampZoom(Math.min(this.viewSize.width / bounds.width, this.viewSize.height / bounds.height));
		const width = this.viewSize.width / level;
		const height = this.viewSize.height / level;
		return this.with({
			zoomLevel: level,
			x: bounds.x - (width - bounds.width) / 2,
			y: bounds.y - (height - bounds.height) / 2,
			width,
			height
		});
	}
	/** Keeps the center of the visible area within the content bounds. */
	sanitize() {
		const { x, y, width, height } = this.contentBounds;
		const halfWidth = this.width / 2;
		const halfHeight = this.height / 2;
		return this.with({
			x: Math.min(Math.max(this.x, x - halfWidth), x + width - halfWidth),
			y: Math.min(Math.max(this.y, y - halfHeight), y + height - halfHeight)
		});
	}
	/** Converts a distance in content units to pixels. */
	toPx(point) {
		return {
			x: point.x * this.zoomLevel,
			y: point.y * this.zoomLevel
		};
	}
	/** Converts a distance in pixels to content units. */
	fromPx(point) {
		return {
			x: point.x / this.zoomLevel,
			y: point.y / this.zoomLevel
		};
	}
	/** Content coordinate at a position relative to the container's top-left corner (pixels). */
	toContent(offset) {
		return {
			x: this.x + offset.x / this.zoomLevel,
			y: this.y + offset.y / this.zoomLevel
		};
	}
};
// src/view/pointer-control.ts
const WHEEL_ZOOM_FACTOR = .001;
const WHEEL_ZOOM_MAX_STEP = 1.25;
const WHEEL_ZOOM_MIN_STEP = .8;
/** Trackpad pinch gestures arrive as wheel events with `ctrlKey` and small deltas. */
const TRACKPAD_PINCH_BOOST = 5;
/** A drag released within this time (ms) after the last move keeps gliding. */
const FLING_THRESHOLD = 100;
const FLING_FACTOR = 5;
const FLING_DURATION = 600;
function distance(a, b) {
	return Math.hypot(b.x - a.x, b.y - a.y);
}
/**
* Pan and zoom interaction for a view, based on Pointer Events (mouse, touch and pen):
* - Drag with one pointer pans, with a short glide after a fast release
* - Two pointers pinch-zoom around their center
* - Mouse wheel and trackpad pinch zoom around the pointer position
*/
var PointerControl = class {
	#view;
	#container;
	#pointers = /* @__PURE__ */ new Map();
	#pan = false;
	#zoom = false;
	#pinch;
	#lastMove;
	constructor(view, container) {
		this.#view = view;
		this.#container = container;
	}
	enable(pan, zoom) {
		this.#detach();
		this.#pan = pan;
		this.#zoom = zoom;
		if (!pan && !zoom) return;
		this.#container.addEventListener("pointerdown", this.#onPointerDown);
		if (zoom) this.#container.addEventListener("wheel", this.#onWheel, { passive: false });
		this.#container.style.touchAction = "none";
	}
	#detach() {
		this.#container.removeEventListener("pointerdown", this.#onPointerDown);
		this.#container.removeEventListener("wheel", this.#onWheel);
		this.#stopTracking();
		this.#container.style.removeProperty("touch-action");
	}
	#stopTracking() {
		window.removeEventListener("pointermove", this.#onPointerMove);
		window.removeEventListener("pointerup", this.#onPointerUp);
		window.removeEventListener("pointercancel", this.#onPointerUp);
		this.#pointers.clear();
		this.#pinch = void 0;
		this.#lastMove = void 0;
	}
	/** Content coordinate under a viewport (client) position. */
	#contentAt(client) {
		const rect = this.#container.getBoundingClientRect();
		return this.#view.viewport.toContent({
			x: client.x - rect.left,
			y: client.y - rect.top
		});
	}
	#startPinch() {
		const [a, b] = [...this.#pointers.values()];
		if (!a || !b) return;
		this.#pinch = {
			startDistance: distance(a, b),
			startZoom: this.#view.zoomLevel,
			target: this.#contentAt({
				x: (a.x + b.x) / 2,
				y: (a.y + b.y) / 2
			})
		};
	}
	#onPointerDown = (event) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		if (this.#pointers.size === 0) {
			window.addEventListener("pointermove", this.#onPointerMove);
			window.addEventListener("pointerup", this.#onPointerUp);
			window.addEventListener("pointercancel", this.#onPointerUp);
		}
		this.#pointers.set(event.pointerId, {
			x: event.clientX,
			y: event.clientY
		});
		this.#lastMove = void 0;
		if (this.#pointers.size === 2 && this.#zoom) this.#startPinch();
	};
	#onPointerMove = (event) => {
		const previous = this.#pointers.get(event.pointerId);
		if (!previous) return;
		const current = {
			x: event.clientX,
			y: event.clientY
		};
		this.#pointers.set(event.pointerId, current);
		if (this.#pinch) {
			const [a, b] = [...this.#pointers.values()];
			if (!a || !b) return;
			const { startDistance, startZoom, target } = this.#pinch;
			this.#view.zoomTo(startZoom * distance(a, b) / startDistance, target);
			event.preventDefault();
			return;
		}
		if (this.#pan && this.#pointers.size === 1) {
			const delta = {
				x: current.x - previous.x,
				y: current.y - previous.y
			};
			this.#lastMove = {
				time: performance.now(),
				delta
			};
			const move = this.#view.viewport.fromPx({
				x: -delta.x,
				y: -delta.y
			});
			this.#view.moveBy(move.x, move.y);
			event.preventDefault();
		}
	};
	#onPointerUp = (event) => {
		if (!this.#pointers.delete(event.pointerId)) return;
		if (this.#pinch) {
			this.#pinch = void 0;
			this.#lastMove = void 0;
			return;
		}
		if (this.#pointers.size === 0) {
			this.#fling();
			this.#stopTracking();
		}
	};
	#fling() {
		const last = this.#lastMove;
		if (!last || performance.now() - last.time >= FLING_THRESHOLD) return;
		const viewport = this.#view.viewport;
		const move = viewport.fromPx({
			x: -last.delta.x * FLING_FACTOR,
			y: -last.delta.y * FLING_FACTOR
		});
		this.#view.setViewport(viewport.moveBy(move.x, move.y), {
			easing: EASINGS.easeoutqart,
			duration: FLING_DURATION
		});
	}
	#onWheel = (event) => {
		event.preventDefault();
		const delta = event.ctrlKey ? event.deltaY * TRACKPAD_PINCH_BOOST : event.deltaY;
		const step = Math.min(Math.max(1 - delta * WHEEL_ZOOM_FACTOR, WHEEL_ZOOM_MIN_STEP), WHEEL_ZOOM_MAX_STEP);
		this.#view.zoomTo(this.#view.zoomLevel * step, this.#contentAt({
			x: event.clientX,
			y: event.clientY
		}));
	};
};
// src/view/view.ts
/** Surface of a graphic: the viewport becomes the `viewBox` of the content layer. */
function documentSurface(document) {
	return {
		container: document.container,
		viewSize: () => document.viewSize(),
		contentBounds: () => document.contentBounds(),
		show(viewport) {
			document.contentLayer.setAttribute("viewBox", viewport.viewBox);
		},
		resized({ width, height }) {
			document.contentLayer.setAttribute("width", String(width));
			document.contentLayer.setAttribute("height", String(height));
		},
		onContentChange: (listener) => document.on("contentChange", listener)
	};
}
const DEFAULT_DURATION = 400;
/**
* Visible area of a graphic or composition: zooming, panning and fitting the content into the
* container. Viewport changes are shown on the surface (for graphics the content layer's
* `viewBox`) once per animation frame.
*/
var View = class extends Observable {
	#surface;
	#pointer;
	#resizeObserver;
	#unsubscribe;
	#viewport = new Viewport();
	#applied;
	#animation;
	#frameId;
	constructor(target, parent) {
		super(parent, "view");
		const surface = target instanceof GraphicDocument ? documentSurface(target) : target;
		this.#surface = surface;
		this.#pointer = new PointerControl(this, surface.container);
		this.#unsubscribe = surface.onContentChange?.(() => {
			this.resize();
		}) ?? (() => void 0);
		this.#resizeObserver = new ResizeObserver(() => {
			const { width, height } = this.#surface.viewSize();
			const current = this.#viewport.viewSize;
			if (width !== current.width || height !== current.height) this.resize();
		});
		this.#resizeObserver.observe(surface.container);
		this.resize();
	}
	get viewport() {
		return this.#viewport;
	}
	get zoomLevel() {
		return this.#viewport.zoomLevel;
	}
	/**
	* Re-reads container size and content bounds. Called automatically on content and size changes.
	* When the content bounds change, the visible area starts at the content's top-left corner.
	*/
	resize() {
		const viewSize = this.#surface.viewSize();
		const contentBounds = this.#surface.contentBounds();
		const previous = this.#viewport.contentBounds;
		const contentMoved = previous.x !== contentBounds.x || previous.y !== contentBounds.y || previous.width !== contentBounds.width || previous.height !== contentBounds.height;
		this.#surface.resized?.(viewSize);
		this.setViewport(this.#viewport.with({
			viewSize,
			contentBounds,
			...contentMoved ? {
				x: contentBounds.x,
				y: contentBounds.y
			} : {}
		}).resize());
	}
	/** Shows `viewport`, restricted to the content bounds, optionally animated. */
	setViewport(viewport, animation = false) {
		this.#animation?.stop();
		this.#animation = void 0;
		const target = viewport.sanitize();
		if (!animation) {
			this.#viewport = target;
			this.#scheduleApply();
			return;
		}
		const { duration = DEFAULT_DURATION, easing = EASINGS.easeinout } = animation === true ? {} : animation;
		const from = this.#viewport;
		this.#animation = animate({
			duration,
			easing,
			onUpdate: (t) => {
				this.#viewport = target.with({
					x: from.x + (target.x - from.x) * t,
					y: from.y + (target.y - from.y) * t,
					width: from.width + (target.width - from.width) * t,
					height: from.height + (target.height - from.height) * t
				});
				this.#scheduleApply();
			}
		});
	}
	zoomTo(zoomLevel, target, animation) {
		this.setViewport(this.#viewport.zoomTo(zoomLevel, target), animation);
	}
	zoomIn(factor, target, animation) {
		this.setViewport(this.#viewport.zoomIn(factor, target), animation);
	}
	zoomOut(factor, target, animation) {
		this.setViewport(this.#viewport.zoomOut(factor, target), animation);
	}
	zoomToFit(padding, animation) {
		this.setViewport(this.#viewport.zoomToFit(padding), animation);
	}
	zoomToOriginal(animation) {
		this.setViewport(this.#viewport.zoomToOriginal(), animation);
	}
	/** Shows the given elements completely; does nothing for an empty list. */
	zoomToElements(elements, padding, animation) {
		const bounds = combinedBoundingBox(elements, padding);
		if (bounds) this.setViewport(this.#viewport.setBounds(bounds), animation);
	}
	moveBy(dx, dy, animation) {
		this.setViewport(this.#viewport.moveBy(dx, dy), animation);
	}
	centerAt(x, y, animation) {
		this.setViewport(this.#viewport.centerAt(x, y), animation);
	}
	/** Enables panning (drag) and zooming (wheel, pinch) with mouse, touch and pen. */
	enablePointer(pan, zoom) {
		this.#pointer.enable(pan, zoom);
	}
	destroy() {
		this.#animation?.stop();
		if (this.#frameId !== void 0) cancelAnimationFrame(this.#frameId);
		this.#resizeObserver.disconnect();
		this.#unsubscribe();
		this.#pointer.enable(false, false);
		super.destroy();
	}
	#scheduleApply() {
		if (this.#frameId !== void 0) return;
		this.#frameId = requestAnimationFrame(() => {
			this.#frameId = void 0;
			this.#apply();
		});
	}
	#apply() {
		const viewport = this.#viewport;
		this.#surface.show(viewport);
		if (this.#applied?.zoomLevel !== viewport.zoomLevel) this.emit("zoomChange", viewport.zoomLevel);
		this.#applied = viewport;
		this.emit("viewportChange", viewport);
	}
};
// src/graphic.ts
const log$2 = createLogger("cuttleskin.graphic");
/**
* An interactive SVG graphic in a container element: loads markup and configuration,
* connects variables with the SVG and manages the visible area.
*/
var Graphic = class extends Observable {
	document;
	scheduler;
	view;
	runtime;
	#settings;
	/** Replaces the content of `container`. */
	constructor(container, settings = {}) {
		super();
		this.#settings = resolveSettings(settings);
		this.document = new GraphicDocument(container, this);
		this.scheduler = new Scheduler(this);
		this.view = new View(this.document, this);
		const currentSettings = () => this.#settings;
		this.runtime = new Runtime({
			scheduler: this.scheduler,
			document: this.document,
			assets: this.document,
			get settings() {
				return currentSettings();
			},
			events: this
		});
		this.#applySettings();
	}
	get settings() {
		return this.#settings;
	}
	/** The loaded configuration. */
	get config() {
		return this.runtime.config;
	}
	/** Changes settings; `mode` takes effect with the next `load`. */
	setSettings(settings) {
		this.#settings = resolveSettings({
			...this.#settings,
			...settings
		});
		this.#applySettings();
	}
	/** Root for relative image URLs in markup and configuration, e.g. `assets/`. */
	setAssetRoot(root) {
		this.document.setAssetRoot(root);
	}
	/**
	* URLs of individual images by file name, e.g. `{ "car.png": "/images/3f2a…" }`; they take
	* precedence over the asset root. Set before `load`, so that the markup uses them.
	*/
	setAssetUrls(urls) {
		this.document.setAssetUrls(urls);
	}
	/**
	* Loads SVG markup and configuration (JSON text or parsed JSON). Invalid configuration entries are
	* skipped and returned as issues. Emits `ready` on success; on failure emits `error` and throws.
	*/
	load(markup, config) {
		try {
			const { config: parsed, issues } = typeof config === "string" ? parseGraphicConfigJson(config) : parseGraphicConfig(config);
			for (const issue of issues) log$2.warn(`Invalid configuration at ${issue.path || "/"}: ${issue.message}`);
			if (parsed.settings) this.setSettings(parsed.settings);
			this.document.load(markup);
			this.runtime.load(parsed);
			this.emit("ready");
			return issues;
		} catch (error) {
			log$2.error("Error initializing graphic", error);
			this.emit("error", error);
			throw error;
		}
	}
	/** Fetches markup and configuration in parallel and loads them; see `load`. */
	async loadUrl(markupUrl, configUrl) {
		let markup;
		let config;
		try {
			[markup, config] = await Promise.all([fetchText(markupUrl), fetchText(configUrl)]);
		} catch (error) {
			log$2.error("Could not load graphic files", error);
			this.emit("error", error);
			throw error;
		}
		return this.load(markup, config);
	}
	/** Runtime element for an SVG element ID or node. */
	element(elementOrId) {
		return this.runtime.getElement(elementOrId);
	}
	variable(name) {
		return this.runtime.getVariable(name);
	}
	getValue(name) {
		return this.runtime.getValue(name);
	}
	setValue(name, value, formattedValue) {
		this.runtime.setValue(name, value, formattedValue);
	}
	/** Removes the graphic from its container and releases all listeners. */
	destroy() {
		this.view.destroy();
		this.runtime.destroy();
		this.scheduler.destroy();
		this.document.destroy();
		super.destroy();
	}
	#applySettings() {
		this.document.contentLayer.style.imageRendering = this.#settings.imageRendering === "speed" ? "pixelated" : "auto";
	}
};
/** Creates a graphic in `container`. */
function create(container, settings) {
	return new Graphic(container, settings);
}
// src/composition/instance-motion.ts
const SVG_NS$1 = "http://www.w3.org/2000/svg";
const IDENTITY_MATRIX = Object.freeze({
	a: 1,
	b: 0,
	c: 0,
	d: 1,
	e: 0,
	f: 0
});
function isIdentity({ a, b, c, d, e, f }) {
	return a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0;
}
const NO_EFFECT = Object.freeze({
	matrix: IDENTITY_MATRIX,
	opacity: 1
});
/**
* Variables and transformations of a composition (`variables`, `transformations`, `paths`).
* They act on stand-ins: an invisible SVG in stage size holds a group with the box of every
* instance and the paths. The runtime of graphics transforms these groups exactly as it
* transforms elements of a graphic (frames, easing, transitions, anchors, motion along
* paths); after every render the resulting matrix and opacity are reported for the instance.
*/
var InstanceMotion = class {
	#svg;
	#groups = /* @__PURE__ */ new Map();
	#nodes = /* @__PURE__ */ new Map();
	#scheduler;
	#runtime;
	#events = new Observable();
	/** Axes on which `translate` gives the position on the stage, per instance. */
	#positioned = /* @__PURE__ */ new Map();
	/** Distance from the box of each instance to its stand-in. */
	#boxes = /* @__PURE__ */ new Map();
	#onEffect;
	/**
	* Builds the stand-ins in `parent` (the stage) and loads the configuration. `onEffect`
	* receives every change; `onVariableChange` the changes of the composition's variables.
	*/
	constructor(parent, config, onEffect, onVariableChange) {
		const document = parent.ownerDocument;
		const svg = document.createElementNS(SVG_NS$1, "svg");
		const { width, height } = config.stage;
		svg.setAttribute("viewBox", `0 0 ${String(width)} ${String(height)}`);
		svg.setAttribute("width", String(width));
		svg.setAttribute("height", String(height));
		svg.setAttribute("aria-hidden", "true");
		svg.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;overflow:visible;";
		for (const transformation of config.transformations ?? []) {
			if (transformation.type !== "translate") continue;
			const axes = this.#positioned.get(transformation.element) ?? {
				x: false,
				y: false
			};
			this.#positioned.set(transformation.element, {
				x: axes.x || transformation.axis !== "y",
				y: axes.y || transformation.axis !== "x"
			});
		}
		for (const item of config.items) {
			const group = document.createElementNS(SVG_NS$1, "g");
			group.id = item.id;
			const box = document.createElementNS(SVG_NS$1, "rect");
			box.setAttribute("fill", "none");
			group.append(box);
			this.#placeStandIn(item.id, box, item);
			svg.append(group);
			this.#groups.set(item.id, group);
			this.#nodes.set(item.id, group);
		}
		for (const path of config.paths ?? []) {
			const node = document.createElementNS(SVG_NS$1, "path");
			node.id = path.name;
			node.setAttribute("d", path.d);
			node.setAttribute("fill", "none");
			svg.append(node);
			this.#nodes.set(path.name, node);
		}
		parent.append(svg);
		this.#svg = svg;
		this.#onEffect = onEffect;
		this.#events.on("element.render", (element) => {
			this.#report(element.id);
		});
		this.#events.on("variable.change", (variable, value, formatted) => {
			onVariableChange(variable.name, value, String(formatted));
		});
		this.#scheduler = new Scheduler(this.#events);
		const settings = resolveSettings();
		this.#runtime = new Runtime({
			scheduler: this.#scheduler,
			document: { getElement: (id) => this.#nodes.get(id) ?? null },
			assets: createAssetResolver(),
			settings,
			events: this.#events
		});
		this.#runtime.load({
			variables: config.variables ?? [],
			transformations: config.transformations ?? []
		});
	}
	/** The composition's own variables. */
	get variables() {
		return this.#runtime.variables;
	}
	setValue(name, value, formattedValue) {
		this.#runtime.setValue(name, value, formattedValue);
	}
	getValue(name) {
		return this.#runtime.getValue(name);
	}
	/** Moves the stand-in of an instance with its box, e.g. while the editor drags it. */
	place(id, box) {
		const rect = this.#groups.get(id)?.firstElementChild;
		if (!rect) return;
		this.#placeStandIn(id, rect, box);
		this.#report(id);
	}
	/**
	* Puts the stand-in of an instance at its box, except on the axes where `translate` gives the
	* position on the stage: there it starts at 0, so the value of `translate` is that position.
	*/
	#placeStandIn(id, rect, box) {
		const axes = this.#positioned.get(id);
		const x = axes?.x ? 0 : box.x;
		const y = axes?.y ? 0 : box.y;
		this.#boxes.set(id, {
			dx: x - box.x,
			dy: y - box.y
		});
		rect.setAttribute("x", String(x));
		rect.setAttribute("y", String(y));
		rect.setAttribute("width", String(box.width));
		rect.setAttribute("height", String(box.height));
	}
	/** Reports what the runtime did to the stand-in of `id`, relative to the box of the instance. */
	#report(id) {
		const group = this.#groups.get(id);
		if (!group) return;
		const effect = effectOf(group);
		const { dx, dy } = this.#boxes.get(id) ?? {
			dx: 0,
			dy: 0
		};
		if (dx === 0 && dy === 0) {
			this.#onEffect(id, effect);
			return;
		}
		const { a, b, c, d, e, f } = effect.matrix;
		this.#onEffect(id, {
			...effect,
			matrix: {
				a,
				b,
				c,
				d,
				e: a * dx + c * dy + e,
				f: b * dx + d * dy + f
			}
		});
	}
	destroy() {
		this.#runtime.destroy();
		this.#scheduler.destroy();
		this.#events.destroy();
		this.#svg.remove();
	}
};
/** Matrix and opacity the runtime has written to the stand-in of an instance. */
function effectOf(group) {
	const consolidated = group.transform.baseVal.consolidate();
	let matrix = IDENTITY_MATRIX;
	if (consolidated) {
		const { a, b, c, d, e, f } = consolidated.matrix;
		matrix = {
			a,
			b,
			c,
			d,
			e,
			f
		};
	}
	const opacity = parseFloat(group.style.opacity);
	return {
		matrix,
		opacity: Number.isFinite(opacity) ? opacity : 1
	};
}
// src/composition/start-values.ts
function isRecord$1(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
* `value` as start value of a variable of `type`, numbers limited to `minimum` … `maximum`;
* `undefined` when the type does not fit.
*/
function fitting(variable, value) {
	switch (variable.type) {
		case "number": {
			if (typeof value !== "number") return void 0;
			const min = typeof variable.minimum === "number" ? variable.minimum : -Infinity;
			const max = typeof variable.maximum === "number" ? variable.maximum : Infinity;
			return Math.min(Math.max(value, min), max);
		}
		case "boolean": return typeof value === "boolean" ? value : void 0;
		case "text": return typeof value === "string" ? value : void 0;
		default: return;
	}
}
/**
* Replaces the `defaultValue` of the variables named in `values`, so that they start with these
* values right away (without transitions). Returns the new list, the replaced defaults and the
* names that matched no variable or whose value has the wrong type.
*/
function replaceDefaults(variables, values) {
	const replaced = /* @__PURE__ */ new Map();
	return {
		variables: variables.map((variable) => {
			if (!isRecord$1(variable) || typeof variable.name !== "string") return variable;
			const value = values[variable.name];
			if (value === void 0) return variable;
			const start = fitting(variable, value);
			if (start === void 0) return variable;
			replaced.set(variable.name, variable.defaultValue);
			return {
				...variable,
				defaultValue: start
			};
		}),
		replaced,
		ignored: Object.keys(values).filter((name) => !replaced.has(name))
	};
}
/**
* Graphic configuration (JSON text or parsed JSON) whose variables start with `values`. Values
* of unknown variables and of the wrong type are returned in `ignored`; a configuration without
* a list of variables stays as it is.
*/
function graphicWithStartValues(config, values) {
	if (!values || Object.keys(values).length === 0) return {
		config,
		replaced: /* @__PURE__ */ new Map(),
		ignored: []
	};
	let parsed = config;
	if (typeof config === "string") try {
		parsed = JSON.parse(config);
	} catch {
		return {
			config,
			replaced: /* @__PURE__ */ new Map(),
			ignored: Object.keys(values)
		};
	}
	if (!isRecord$1(parsed) || !Array.isArray(parsed.variables)) return {
		config,
		replaced: /* @__PURE__ */ new Map(),
		ignored: Object.keys(values)
	};
	const { variables, replaced, ignored } = replaceDefaults(parsed.variables, values);
	return {
		config: {
			...parsed,
			variables
		},
		replaced,
		ignored
	};
}
/**
* Composition configuration with start values given from above (its own item in the parent):
* names without a dot replace the defaults of its own variables, paths with a dot go into the
* start values of the instance they begin with. Values from above win over the instance's own.
*/
function compositionWithStartValues(config, values) {
	if (!values || Object.keys(values).length === 0) return {
		config,
		replaced: /* @__PURE__ */ new Map(),
		ignored: []
	};
	const own = {};
	const byItem = /* @__PURE__ */ new Map();
	for (const [path, value] of Object.entries(values)) {
		const index = path.indexOf(".");
		if (index === -1) {
			own[path] = value;
			continue;
		}
		const id = path.slice(0, index);
		const entries = byItem.get(id) ?? {};
		entries[path.slice(index + 1)] = value;
		byItem.set(id, entries);
	}
	const itemIds = new Set(config.items.map((item) => item.id));
	const { variables, replaced, ignored } = replaceDefaults(config.variables ?? [], own);
	return {
		config: {
			...config,
			...config.variables ? { variables } : {},
			items: config.items.map((item) => {
				const given = byItem.get(item.id);
				return given ? {
					...item,
					values: {
						...item.values,
						...given
					}
				} : item;
			})
		},
		replaced,
		ignored: [...ignored, ...[...byItem.keys()].filter((id) => !itemIds.has(id)).flatMap((id) => Object.keys(byItem.get(id) ?? {}).map((rest) => `${id}.${rest}`))]
	};
}
// src/composition/composition.ts
const log$1 = createLogger("cuttleskin.composition");
/**
* Key of a version in `CompositionBundle.contents`: `<graphicId>@<version>` for portal
* sources, the key itself for export sources (`"pumpe-v3"`).
*/
function sourceKey(source) {
	return typeof source === "string" ? source : `${source.graphicId}@${String(source.version)}`;
}
/** Format name in the manifest of an exported composition. */
const MANIFEST_FORMAT = "cuttleskin-composition";
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** Checks the structure of a manifest; throws a `CompositionError` naming the first problem. */
function checkManifest(value) {
	if (!isRecord(value) || value.format !== "cuttleskin-composition") throw new CompositionError(`Not a composition manifest (format must be "${MANIFEST_FORMAT}")`);
	if (value.version !== 1) throw new CompositionError(`Unsupported manifest version ${String(value.version)}`);
	if (typeof value.root !== "string" || !isRecord(value.contents)) throw new CompositionError("Manifest needs \"root\" and \"contents\"");
	for (const [key, entry] of Object.entries(value.contents)) if (!(isRecord(entry) && typeof entry.config === "string" && (entry.kind === "composition" || entry.kind === "graphic" && typeof entry.svg === "string" && (entry.assetRoot === void 0 || typeof entry.assetRoot === "string")))) throw new CompositionError(`Invalid manifest entry "${key}"`);
	return value;
}
/** Thrown when a composition cannot be built: missing content, cycle or exceeded limit. */
var CompositionError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "CompositionError";
	}
};
const DEFAULT_MAX_DEPTH = 5;
const DEFAULT_MAX_INSTANCES = 200;
/** Splits `a.b.c` into `a` and `b.c`; without a separator the rest is empty. */
function splitPath(path) {
	const index = path.indexOf(".");
	return index === -1 ? [path, ""] : [path.slice(0, index), path.slice(index + 1)];
}
function joinPath(id, rest) {
	return `${id}.${rest}`;
}
/** Logs start values that matched no variable of an instance (or had the wrong type). */
function warnIgnored(prefix, ignored) {
	for (const name of ignored) log$1.warn(`Start value ignored, no fitting variable: ${prefix ? joinPath(prefix, name) : name}`);
}
/**
* Places the host of an instance at its box in stage units, rotated around the center; then
* applies what the composition's variables do to it (matrix in stage units, opacity).
*/
function applyBox(host, item, effect) {
	host.style.width = `${String(item.width)}px`;
	host.style.height = `${String(item.height)}px`;
	if (isIdentity(effect.matrix)) {
		host.style.left = `${String(item.x)}px`;
		host.style.top = `${String(item.y)}px`;
		host.style.removeProperty("transform-origin");
		host.style.transform = `rotate(${String(item.rotation)}deg)`;
	} else {
		const { a, b, c, d, e, f } = effect.matrix;
		const halfWidth = item.width / 2;
		const halfHeight = item.height / 2;
		host.style.left = "0px";
		host.style.top = "0px";
		host.style.transformOrigin = "0 0";
		host.style.transform = [
			`matrix(${[
				a,
				b,
				c,
				d,
				e,
				f
			].map(String).join(", ")})`,
			`translate(${String(item.x + halfWidth)}px, ${String(item.y + halfHeight)}px)`,
			`rotate(${String(item.rotation)}deg)`,
			`translate(${String(-halfWidth)}px, ${String(-halfHeight)}px)`
		].join(" ");
	}
	if (effect.opacity === 1) host.style.removeProperty("opacity");
	else host.style.opacity = String(effect.opacity);
	if (effect.opacity <= 0) host.style.visibility = "hidden";
	else host.style.removeProperty("visibility");
}
/**
* Graphics and other compositions placed on a stage of fixed logical size, which is scaled
* proportionally into the container. Every item is shown in its own shadow root, so that
* equal IDs, gradients and styles of different graphics do not interfere. Variables and
* events are addressed by path: the instance IDs from the root down, then the variable or
* element name (`station1.pump2.speed`).
*/
var Composition = class Composition extends Observable {
	container;
	/**
	* Visible area of the stage: zooming and panning like for a graphic, in stage coordinates.
	* Events come as `view.zoomChange` and `view.viewportChange`.
	*/
	view;
	/**
	* Whether the stage is fitted into the container on every load and whenever the container is
	* resized (default). Switch it off to keep a zoom level chosen by the user.
	*/
	autoFit = true;
	#options;
	#stage;
	#resize;
	#config = null;
	/** Defaults of the own variables that start values from above replaced. */
	#replaced = /* @__PURE__ */ new Map();
	#instances = /* @__PURE__ */ new Map();
	#fitPadding = 0;
	/** The composition's own variables and transformations of instances, if it has any. */
	#motion = null;
	/** Replaces the content of `container`. `parent` is used for nested compositions. */
	constructor(container, options = {}, parent) {
		super(parent);
		this.container = container;
		this.#options = options;
		const document = container.ownerDocument;
		this.#stage = document.createElement("div");
		this.#stage.className = "cuttleskin-stage";
		this.#stage.style.cssText = "position:absolute;left:0;top:0;transform-origin:0 0;";
		if (getComputedStyle(container).position === "static") container.style.position = "relative";
		container.style.overflow = "hidden";
		container.replaceChildren(this.#stage);
		this.view = new View(this.#surface(), this);
		this.#resize = new ResizeObserver(() => {
			if (this.autoFit) this.fit();
		});
		this.#resize.observe(container);
	}
	/** The stage as surface of the view: the viewport becomes a CSS transform of the stage. */
	#surface() {
		return {
			container: this.container,
			viewSize: () => ({
				width: this.container.clientWidth,
				height: this.container.clientHeight
			}),
			contentBounds: () => {
				const size = this.#config?.stage;
				return {
					x: 0,
					y: 0,
					width: size?.width ?? 0,
					height: size?.height ?? 0
				};
			},
			show: (viewport) => {
				this.#show(viewport);
			}
		};
	}
	#show({ x, y, zoomLevel }) {
		const left = String(-x * zoomLevel || 0);
		const top = String(-y * zoomLevel || 0);
		this.#stage.style.transform = `translate(${left}px, ${top}px) scale(${String(zoomLevel)})`;
	}
	/** The loaded configuration of this composition (not of nested ones). */
	get config() {
		return this.#config;
	}
	/**
	* Shows the composition `bundle.root` with everything it contains. Invalid entries of the
	* configurations are skipped and returned as issues, with the instance path in front.
	* Throws a `CompositionError` (and emits `error`) for missing content, cycles and exceeded
	* limits; then nothing is shown.
	*/
	load(bundle) {
		const context = {
			bundle,
			maxDepth: this.#options.maxDepth ?? DEFAULT_MAX_DEPTH,
			maxInstances: this.#options.maxInstances ?? DEFAULT_MAX_INSTANCES,
			instances: 0,
			issues: []
		};
		try {
			this.build(bundle.root, [], context, "");
			this.emit("ready");
			return context.issues;
		} catch (error) {
			this.clear();
			log$1.error("Error building composition", error);
			this.emit("error", error);
			throw error;
		}
	}
	/**
	* Loads an exported composition: reads the manifest (`<name>.composition.json`), fetches all
	* files it lists in parallel, relative to the manifest, and shows the root like `load`.
	* Images of each graphic are resolved against its `assetRoot`, also relative to the manifest.
	*/
	async loadUrl(manifestUrl) {
		let bundle;
		try {
			const base = new URL(manifestUrl, this.container.ownerDocument.baseURI);
			const manifest = checkManifest(JSON.parse(await fetchText(base)));
			const url = (path) => new URL(path, base).href;
			const entries = await Promise.all(Object.entries(manifest.contents).map(async ([key, entry]) => {
				if (entry.kind === "composition") return [key, {
					kind: "composition",
					config: await fetchText(url(entry.config))
				}];
				const [svg, config] = await Promise.all([fetchText(url(entry.svg)), fetchText(url(entry.config))]);
				return [key, {
					kind: "graphic",
					svg,
					config,
					...entry.assetRoot === void 0 ? {} : { assetRoot: url(entry.assetRoot) }
				}];
			}));
			bundle = {
				root: manifest.root,
				contents: Object.fromEntries(entries)
			};
		} catch (error) {
			log$1.error("Could not load composition files", error);
			this.emit("error", error);
			throw error;
		}
		return this.load(bundle);
	}
	/**
	* Builds this composition from the content `key`. `ancestors` are the keys of the
	* compositions above it (cycle check), `prefix` its path for issues, `startValues` those of
	* its item in the parent. Internal: used by `load` and by the parent of a nested composition.
	*/
	build(key, ancestors, context, prefix, startValues) {
		if (ancestors.includes(key)) throw new CompositionError(`Cycle: ${[...ancestors, key].join(" → ")}`);
		if (ancestors.length + 1 > context.maxDepth) throw new CompositionError(`Composition nested deeper than ${String(context.maxDepth)} levels at ${prefix || "root"}`);
		const content = context.bundle.contents[key];
		if (!content) throw new CompositionError(`Missing content ${key}`);
		if (content.kind !== "composition") throw new CompositionError(`${key} is a graphic, not a composition`);
		const { config: stored, issues } = parseCompositionConfig(typeof content.config === "string" ? JSON.parse(content.config) : content.config);
		for (const issue of issues) context.issues.push({
			...issue,
			path: prefix ? joinPath(prefix, issue.path) : issue.path
		});
		const { config, replaced, ignored } = compositionWithStartValues(stored, startValues);
		warnIgnored(prefix, ignored);
		this.clear();
		this.#config = config;
		this.#replaced = replaced;
		this.#stage.style.width = `${String(config.stage.width)}px`;
		this.#stage.style.height = `${String(config.stage.height)}px`;
		for (const item of config.items) {
			const path = prefix ? joinPath(prefix, item.id) : item.id;
			this.#instances.set(item.id, this.#createInstance(item, [...ancestors, key], context, path));
		}
		if (config.variables?.length || config.transformations?.length) this.#motion = new InstanceMotion(this.#stage, config, (id, effect) => {
			this.#applyEffect(id, effect);
		}, (name, value, formatted) => {
			this.emit("variable.change", name, value, formatted);
		});
		this.view.resize();
		if (this.autoFit) this.fit();
	}
	/**
	* Scales the stage into the container, keeping its aspect ratio, and centers it;
	* `padding` in stage units on each side. Without `padding`, the last one given is used
	* (initially 0), also when fitting again on resizes.
	*/
	fit(padding) {
		if (padding !== void 0) this.#fitPadding = padding;
		if (!this.#config) return;
		const { clientWidth: width, clientHeight: height } = this.container;
		if (width === 0 || height === 0) return;
		this.view.zoomToFit(this.#fitPadding);
		this.#show(this.view.viewport);
	}
	/**
	* Moves, resizes or rotates an instance of this composition without rebuilding anything,
	* e.g. while it is dragged in an editor. The content is fitted into the new box. Returns
	* `false` for an unknown instance.
	*/
	place(id, box) {
		const instance = this.#instances.get(id);
		const config = this.#config;
		if (!instance || !config) return false;
		const item = {
			...instance.item,
			...box
		};
		this.#instances.set(id, {
			...instance,
			item
		});
		this.#config = {
			...config,
			items: config.items.map((entry) => entry.id === id ? item : entry)
		};
		applyBox(instance.host, item, instance.effect);
		this.#motion?.place(id, item);
		if (instance.content instanceof Graphic) instance.content.view.zoomToFit();
		return true;
	}
	/** The graphic or nested composition of an instance of this composition. */
	instance(id) {
		return this.#instances.get(id)?.content;
	}
	/**
	* Sets a variable by path: of the composition itself without a dot (`position`), of an
	* instance with its ID in front (`pump1.speed`, nested `station1.pump2.speed`).
	*/
	setValue(path, value, formattedValue) {
		const [id, rest] = splitPath(path);
		if (!rest) {
			if (this.#motion?.variables.has(path)) this.#motion.setValue(path, value, formattedValue);
			else log$1.warn(`Unknown variable path: ${path}`);
			return;
		}
		const content = this.#instances.get(id)?.content;
		if (!content) {
			log$1.warn(`Unknown variable path: ${path}`);
			return;
		}
		content.setValue(rest, value, formattedValue);
	}
	/** Value of a variable by path; `undefined` for unknown paths. */
	getValue(path) {
		const [id, rest] = splitPath(path);
		if (!rest) return this.#motion?.getValue(path);
		const content = this.#instances.get(id)?.content;
		return content ? content.getValue(rest) : void 0;
	}
	/**
	* All variables with their paths: first the composition's own, then those of the instances
	* in drawing order.
	*/
	variables() {
		const contentDefault = (replaced, config) => replaced.has(config.name) ? replaced.get(config.name) : config.defaultValue;
		const result = (this.#config?.variables ?? []).map((config) => ({
			path: config.name,
			instance: this,
			name: config.name,
			config,
			contentDefault: contentDefault(this.#replaced, config)
		}));
		for (const [id, { content, replaced }] of this.#instances) if (content instanceof Composition) for (const variable of content.variables()) result.push({
			...variable,
			path: joinPath(id, variable.path)
		});
		else for (const config of content.config.variables) result.push({
			path: joinPath(id, config.name),
			instance: content,
			name: config.name,
			config,
			contentDefault: contentDefault(replaced, config)
		});
		return result;
	}
	/**
	* What the composition's variables currently do to an instance, in stage units; no change
	* without variables. Used e.g. when rastering.
	*/
	effectOf(id) {
		return this.#instances.get(id)?.effect ?? NO_EFFECT;
	}
	/** Removes all instances; the stage stays empty until the next `load`. */
	clear() {
		this.#motion?.destroy();
		this.#motion = null;
		for (const { content, host } of this.#instances.values()) {
			content.destroy();
			host.remove();
		}
		this.#instances = /* @__PURE__ */ new Map();
		this.#config = null;
		this.#replaced = /* @__PURE__ */ new Map();
	}
	#applyEffect(id, effect) {
		const instance = this.#instances.get(id);
		if (!instance) return;
		this.#instances.set(id, {
			...instance,
			effect
		});
		applyBox(instance.host, instance.item, effect);
		this.emit("instance.effect", id, effect);
	}
	destroy() {
		this.clear();
		this.#resize.disconnect();
		this.view.destroy();
		this.#stage.remove();
		super.destroy();
	}
	/** Box of an item on the stage with its own shadow root, and what the item shows in it. */
	#createInstance(item, ancestors, context, path) {
		const key = sourceKey(item.source);
		const content = context.bundle.contents[key];
		if (!content) throw new CompositionError(`Missing content ${key} for ${path}`);
		const document = this.container.ownerDocument;
		const host = document.createElement("div");
		host.dataset.instance = item.id;
		host.style.position = "absolute";
		applyBox(host, item, NO_EFFECT);
		this.#stage.append(host);
		const shadow = host.attachShadow({ mode: "open" });
		const box = document.createElement("div");
		box.style.cssText = "width:100%;height:100%;";
		shadow.append(box);
		if (content.kind === "composition") {
			const nested = new Composition(box, this.#options, { bubble: (event, args) => {
				this.#forward(item.id, event, args);
			} });
			nested.build(key, ancestors, context, path, item.values);
			return {
				item,
				host,
				content: nested,
				effect: NO_EFFECT,
				replaced: /* @__PURE__ */ new Map()
			};
		}
		context.instances += 1;
		if (context.instances > context.maxInstances) throw new CompositionError(`More than ${String(context.maxInstances)} graphics in the composition`);
		const graphic = new Graphic(box);
		if (content.assetRoot !== void 0) graphic.setAssetRoot(content.assetRoot);
		if (content.assetUrls) graphic.setAssetUrls(content.assetUrls);
		const started = graphicWithStartValues(content.config, item.values);
		warnIgnored(path, started.ignored);
		const issues = graphic.load(content.svg, started.config);
		for (const issue of issues) context.issues.push({
			...issue,
			path: joinPath(path, issue.path || "config")
		});
		graphic.view.zoomToFit();
		this.#connectGraphic(item.id, graphic);
		return {
			item,
			host,
			content: graphic,
			effect: NO_EFFECT,
			replaced: started.replaced
		};
	}
	/** Re-emits element events and variable changes of a graphic with the instance path. */
	#connectGraphic(id, graphic) {
		const events = new Set(graphic.config.elements?.flatMap((element) => element.events ?? []));
		for (const event of events) graphic.on(`element.${event}`, (name, ...rest) => {
			this.emit(`element.${event}`, joinPath(id, String(name)), ...rest);
		});
		graphic.on("variable.change", (variable, value, formatted) => {
			const name = variable.name;
			this.emit("variable.change", joinPath(id, name), value, String(formatted));
		});
	}
	/** Re-emits an event of a nested composition with this instance in front of its path. */
	#forward(id, event, args) {
		if (!event.startsWith("element.") && event !== "variable.change") return;
		const [path, ...rest] = args;
		this.emit(event, joinPath(id, String(path)), ...rest);
	}
};
/** Creates an empty composition in `container`; fill it with `load`. */
function createComposition(container, options) {
	return new Composition(container, options);
}
// src/raster/rasterize.ts
const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";
const log = createLogger("cuttleskin.raster");
/** Reads a blob as data URL. */
function toDataUrl(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			resolve(typeof reader.result === "string" ? reader.result : "");
		};
		reader.onerror = () => {
			reject(reader.error ?? /* @__PURE__ */ new Error("Could not read blob"));
		};
		reader.readAsDataURL(blob);
	});
}
/** Fetches a URL as data URL; `null` (with a warning) if it cannot be loaded. */
async function fetchDataUrl(url) {
	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${String(response.status)} ${response.statusText}`);
		return await toDataUrl(await response.blob());
	} catch (error) {
		log.warn(`Could not embed ${url} for rastering`, error);
		return null;
	}
}
/**
* Embeds the images of `svg` as data URLs. An SVG shown as image may not load other files, so
* referenced images would stay empty otherwise.
*/
async function inlineImages(svg) {
	const images = [...svg.querySelectorAll("image, feImage")];
	await Promise.all(images.map(async (image) => {
		for (const [namespace, name] of [[null, "href"], [XLINK_NS, "href"]]) {
			const url = image.getAttributeNS(namespace, name);
			if (!url || url.startsWith("data:") || url.startsWith("#")) continue;
			const dataUrl = await fetchDataUrl(new URL(url, document.baseURI).href);
			if (dataUrl) image.setAttributeNS(namespace, namespace ? "xlink:href" : "href", dataUrl);
		}
	}));
}
/** `url(...)` references inside a CSS text, with optional quotes. */
const CSS_URL = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
/** `@font-face { ... }` rules inside a CSS text. */
const FONT_FACE = /@font-face\s*\{[^}]*\}/gi;
/**
* Embeds the font files of the `@font-face` rules in the `<style>` elements of `svg` as data
* URLs. Graphics bring their fonts only this way; fonts of the surrounding page are not part
* of the graphic and are not considered.
*/
async function inlineFonts(svg) {
	for (const style of svg.querySelectorAll("style")) {
		const css = style.textContent;
		const urls = /* @__PURE__ */ new Set();
		for (const [rule] of css.matchAll(FONT_FACE)) for (const [, , url = ""] of rule.matchAll(CSS_URL)) if (!url.startsWith("data:")) urls.add(url);
		if (urls.size === 0) continue;
		const embedded = /* @__PURE__ */ new Map();
		await Promise.all([...urls].map(async (url) => {
			const dataUrl = await fetchDataUrl(new URL(url, document.baseURI).href);
			if (dataUrl) embedded.set(url, dataUrl);
		}));
		style.textContent = css.replace(FONT_FACE, (rule) => rule.replace(CSS_URL, (match, _quote, url) => {
			const dataUrl = embedded.get(url);
			return dataUrl ? `url("${dataUrl}")` : match;
		}));
	}
}
/**
* Standalone copy of the content of a graphic: a new `<svg>` with the declared bounds as
* `viewBox` and the given pixel size, holding copies of the current elements, i.e. with all
* values the runtime has set. Images and fonts are embedded.
*/
async function standaloneSvg(graphic, width, height) {
	const { x, y, width: boundsWidth, height: boundsHeight } = graphic.document.contentBounds();
	const layer = graphic.document.contentLayer;
	const svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("xmlns", SVG_NS);
	svg.setAttribute("xmlns:xlink", XLINK_NS);
	svg.setAttribute("viewBox", `${String(x)} ${String(y)} ${String(boundsWidth)} ${String(boundsHeight)}`);
	svg.setAttribute("width", String(width));
	svg.setAttribute("height", String(height));
	svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
	if (layer.style.imageRendering) svg.style.imageRendering = layer.style.imageRendering;
	for (const child of layer.childNodes) svg.append(child.cloneNode(true));
	await Promise.all([inlineImages(svg), inlineFonts(svg)]);
	return new XMLSerializer().serializeToString(svg);
}
/** Loads SVG text as image, ready to be drawn on a canvas. */
async function loadImage(svgText) {
	const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
	try {
		const image = new Image();
		image.src = url;
		await image.decode();
		return image;
	} finally {
		URL.revokeObjectURL(url);
	}
}
/** Canvas of the given size, optionally filled with a background. */
function createCanvas(width, height, background) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas 2D is not available");
	if (background) {
		context.fillStyle = background;
		context.fillRect(0, 0, width, height);
	}
	return [canvas, context];
}
function toBlob(canvas, options) {
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(/* @__PURE__ */ new Error("The canvas could not be encoded"));
		}, options.type ?? "image/webp", options.quality ?? .85);
	});
}
/** Height for `width` that keeps the aspect ratio of `bounds`, at least one pixel. */
function heightFor(width, bounds) {
	return Math.max(1, Math.round(width * bounds.height / bounds.width));
}
/** Draws a graphic fitted into `box` (canvas pixels). */
async function drawGraphic(context, graphic, box) {
	const image = await loadImage(await standaloneSvg(graphic, Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height))));
	context.drawImage(image, box.x, box.y, box.width, box.height);
}
/**
* Draws a composition into `box` (canvas pixels): its stage is fitted and centered like in
* the container, then every item is drawn at its place and rotation, nested compositions
* recursively. Items are drawn in their order, so later ones lie on top.
*/
async function drawComposition(context, composition, box) {
	const config = composition.config;
	if (!config) return;
	const scale = Math.min(box.width / config.stage.width, box.height / config.stage.height);
	const offsetX = box.x + (box.width - config.stage.width * scale) / 2;
	const offsetY = box.y + (box.height - config.stage.height * scale) / 2;
	for (const item of config.items) {
		const content = composition.instance(item.id);
		if (!content) continue;
		const { matrix, opacity } = composition.effectOf(item.id);
		if (opacity <= 0) continue;
		const width = item.width * scale;
		const height = item.height * scale;
		context.save();
		context.globalAlpha *= opacity;
		context.translate(offsetX, offsetY);
		context.scale(scale, scale);
		context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
		context.scale(1 / scale, 1 / scale);
		context.translate(item.x * scale + width / 2, item.y * scale + height / 2);
		context.rotate(item.rotation * Math.PI / 180);
		const itemBox = {
			x: -width / 2,
			y: -height / 2,
			width,
			height
		};
		if (content instanceof Composition) await drawComposition(context, content, itemBox);
		else await drawGraphic(context, content, itemBox);
		context.restore();
	}
}
/**
* Bitmap of a graphic in its current state: every value the runtime has set (rotations,
* colors, texts) is visible. The declared bounds of the graphic are drawn at `options.width`
* pixels; images and `@font-face` fonts of the SVG are embedded first.
*/
async function rasterizeGraphic(graphic, options) {
	const width = Math.round(options.width);
	const height = heightFor(width, graphic.document.contentBounds());
	const [canvas, context] = createCanvas(width, height, options.background);
	await drawGraphic(context, graphic, {
		x: 0,
		y: 0,
		width,
		height
	});
	return toBlob(canvas, options);
}
/**
* Bitmap of a composition in its current state, with the aspect ratio of its stage. Every
* graphic is rastered on its own and drawn at its place and rotation.
*/
async function rasterizeComposition(composition, options) {
	const stage = composition.config?.stage;
	if (!stage) throw new Error("The composition is not loaded");
	const width = Math.round(options.width);
	const height = heightFor(width, stage);
	const [canvas, context] = createCanvas(width, height, options.background);
	await drawComposition(context, composition, {
		x: 0,
		y: 0,
		width,
		height
	});
	return toBlob(canvas, options);
}
export { ANCHOR_NAMES, AUTO_TIME_ZONE, CHART_VARIABLE_TYPES, COMPOSITION_TRANSFORMATION_TYPES, Chart, Composition, CompositionError, ConfigError, DEFAULT_SETTINGS, DomObservable, EASINGS, EASING_NAMES, ElementState, Graphic, GraphicDocument, IDENTITY_MATRIX, IMAGE_RENDERINGS, INSTANCE_ID_PATTERN, MANIFEST_FORMAT, MAX_ZOOM_LEVEL, MIN_ZOOM_LEVEL, MODES, Observable, PATH_SEPARATOR, PointerControl, RANGE_ENDS, Runtime, RuntimeElement, Scheduler, TRANSFORMATION_AXES, TRANSFORMATION_TYPES, Transformation, VARIABLE_TYPES, Variable, View, Viewport, animate, assert, assetName, boxPosition, combinedBoundingBox, convertValue, create, createAccessor, createAssetResolver, createComposition, createFrames, createLogger, createTransformType, createTransformationModel, createTranslation, createVariableModel, discreteUpdater, documentSurface, domainDefault, fetchText, formatColor, formatTickValue, formatValue, fromWallClock, getTimeZone, hasAxis, interpolateColor, interpolateCssColor, interpolateDiscrete, interpolateNumber, interpolatePoint, isChartComplete, isChartVariable, isChartVariableType, isEasingName, isIdentity, isLogLevelEnabled, isRangeEnd, isSafeUrl, lineValueAt, loadGraphicConfig, mapping, normalizeSeries, normalizeXy, onTimeZoneChange, parseColor, parseCompositionConfig, parseGraphicConfig, parseGraphicConfigJson, parseGraphicConfigStrict, parseTime, rasterizeComposition, rasterizeGraphic, resolveEasing, resolveFramePosition, resolveSettings, resolveTimeZone, sanitizeSvg, sanitizeValue, screenBBox, seriesRuns, setLogLevel, setTimeZone, sourceKey, timeScale, toWallClock, totalMatrix, transition, transitionUpdater, upgradeGraphicConfig, valueFraction, valueScale };
