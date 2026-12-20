import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import { runRule } from './validators';
import type {
    FieldData,
    FormInstance,
    FormProps,
    NamePath,
    RuleRender,
    Rules,
    ScrollOptions,
    ValidateInfo,
} from './types';
import { stringifyNamePath } from './types';

interface FieldMeta {
    rules: Rules;
    initialValue: unknown;
    notify: () => void;
}

export type FormCallbacks<T = Record<string, unknown>> = Pick<
    FormProps<T>,
    'onValuesChange' | 'onFinish' | 'onFinishFailed'
>;

interface FormOptions extends FormCallbacks {
    initialValues?: Record<string, unknown>;
}

interface FormStore<T> {
    registerField: (key: string, field: FieldMeta) => () => void;
    updateRules: (key: string, rules: Rules) => void;
    setInitialValues: (values: Record<string, unknown>) => void;
    bindCallbacks: (callbacks: FormCallbacks<T>) => () => void;
}

export function getFormStore<T>(form: FormInstance<T>): FormStore<T> | undefined {
    return (form as FormInstance<T> & { __store?: FormStore<T> }).__store;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    if (value === null || typeof value !== 'object') return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

// 初始值和校验都需要保留比较基准，调用方可能复用同一对象并修改其中的值。
export function snapshotValue(value: unknown, seen = new Map<object, unknown>()): unknown {
    if (value instanceof Date) return new Date(value.getTime());
    if (!Array.isArray(value) && !isPlainObject(value)) return value;
    if (seen.has(value)) return seen.get(value);
    if (Array.isArray(value)) {
        const copy: unknown[] = new Array(value.length);
        seen.set(value, copy);
        value.forEach((item, i) => {
            copy[i] = snapshotValue(item, seen);
        });
        return copy;
    }
    const copy = { ...value };
    seen.set(value, copy);
    for (const key of Object.keys(copy)) copy[key] = snapshotValue(copy[key], seen);
    return copy;
}

// JSON 序列化会把 Date 和对应的 ISO 字符串视为同一个值。
export function sameFormValues(a: unknown, b: unknown, seen = new Map<object, object>()): boolean {
    if (Object.is(a, b)) return true;
    if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
    if (typeof a !== 'object' || !a || typeof b !== 'object' || !b) return false;
    if (seen.get(a) === b) return true;
    seen.set(a, b);
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((item, index) => sameFormValues(item, b[index], seen));
    }
    if (!isPlainObject(a) || !isPlainObject(b)) return false;
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && sameFormValues(a[key], b[key], seen))
    );
}

function flattenValues(values: Record<string, unknown>, prefix = '', out = new Map<string, unknown>()) {
    for (const [key, value] of Object.entries(values)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (isPlainObject(value)) flattenValues(value, path, out);
        else out.set(path, value);
    }
    return out;
}

function createFormInstance(options: { current: FormOptions | undefined }): FormInstance {
    const defaults = flattenValues(options.current?.initialValues ?? {});
    let initialStore = defaults;
    const store = new Map(defaults);
    const fields = new Map<string, FieldMeta>();
    const errorsStore = new Map<string, string[]>();
    const touchedSet = new Set<string>();
    const validating = new Map<string, symbol>();
    let validationRevision = 0;
    let callbacks: FormCallbacks = {};

    function notifyAll(): void {
        fields.forEach((field) => field.notify());
    }

    const fieldStore: FormStore<Record<string, unknown>> = {
        registerField(key, field) {
            validationRevision++;
            fields.set(key, field);
            if (!store.has(key) && field.initialValue !== undefined) {
                writeValue(key, field.initialValue);
                field.notify();
            }
            return () => {
                if (fields.get(key) !== field) return;
                fields.delete(key);
                validating.delete(key);
                validationRevision++;
            };
        },
        updateRules(key, rules) {
            const field = fields.get(key);
            if (field) field.rules = rules;
        },
        setInitialValues(values) {
            const flat = flattenValues(values);
            initialStore = new Map([...defaults, ...flat]);
            flat.forEach((value, key) => writeValue(key, value));
            if (flat.size) notifyAll();
        },
        bindCallbacks(next) {
            callbacks = next;
            return () => {
                if (callbacks === next) callbacks = {};
            };
        },
    };

    function getFieldValue(name: NamePath): unknown {
        return store.get(stringifyNamePath(name));
    }

    function getFieldsValue(nameList?: NamePath[] | true): Record<string, unknown> {
        const result: Record<string, unknown> = {};
        if (nameList === true || !nameList) {
            store.forEach((v, k) => {
                result[k] = v;
            });
        } else {
            nameList.forEach((n) => {
                const k = stringifyNamePath(n);
                if (store.has(k)) result[k] = store.get(k);
            });
        }
        return result;
    }

    function writeValue(key: string, value: unknown): void {
        if (store.has(key) && Object.is(store.get(key), value)) return;
        store.set(key, value);
        validationRevision++;
        validating.delete(key);
    }

    function setFieldValue(name: NamePath, value: unknown): void {
        const key = stringifyNamePath(name);
        const prev = store.get(key);
        writeValue(key, value);
        touchedSet.add(key);
        fields.get(key)?.notify();
        if (prev !== value) {
            (callbacks.onValuesChange ?? options.current?.onValuesChange)?.({ [key]: value }, getFieldsValue(true));
        }
    }

    function setFieldsValue(values: Record<string, unknown>): void {
        flattenValues(values).forEach((value, key) => writeValue(key, value));
        notifyAll();
    }

    function resetFields(nameList?: NamePath[]): void {
        // 未输入的必填字段也可能已经有校验状态，但还没有写入 store。
        const keys = nameList
            ? new Set(nameList.map(stringifyNamePath))
            : new Set([...store.keys(), ...fields.keys(), ...errorsStore.keys(), ...touchedSet, ...validating.keys()]);
        validationRevision++;
        keys.forEach((key) => {
            const field = fields.get(key);
            const initialValue = initialStore.has(key) ? initialStore.get(key) : field?.initialValue;
            if (initialValue === undefined && !initialStore.has(key)) store.delete(key);
            else store.set(key, initialValue);
            validating.delete(key);
            errorsStore.delete(key);
            touchedSet.delete(key);
            field?.notify();
        });
    }

    function isFieldTouched(name: NamePath): boolean {
        return touchedSet.has(stringifyNamePath(name));
    }

    function isFieldValidating(name: NamePath): boolean {
        return validating.has(stringifyNamePath(name));
    }

    function getFieldError(name: NamePath): string[] | undefined {
        return errorsStore.get(stringifyNamePath(name));
    }

    function setFields(fields: FieldData[]): void {
        fields.forEach((f) => {
            const key = stringifyNamePath(f.name);
            if ('value' in f) writeValue(key, f.value);
            if (f.errors !== undefined) {
                if (f.errors.length === 0) errorsStore.delete(key);
                else errorsStore.set(key, f.errors);
            }
            if (f.touched) touchedSet.add(key);
            else if (f.touched === false) touchedSet.delete(key);
            if (f.validating) validating.set(key, Symbol());
            else if (f.validating === false || f.errors !== undefined) validating.delete(key);
        });
        notifyAll();
    }

    function resolveRule(entry: RuleRender) {
        try {
            const rule = typeof entry === 'function' ? entry(formInstance) : entry;
            // 工厂可以每次返回新的内联函数，复核期间用工厂本身标识规则来源。
            const settings = { ...rule, pattern: rule.pattern?.toString(), validator: !!rule.validator };
            return {
                rule,
                settings,
                validator: rule.validator,
                source: typeof entry === 'function' ? entry : rule.validator,
            };
        } catch (e) {
            const error = e instanceof Error ? e.message : String(e);
            return { error, settings: error };
        }
    }

    type ResolvedRule = ReturnType<typeof resolveRule>;
    type CheckedRule = { resolved: ResolvedRule; error?: string };

    async function ruleError(resolved: ResolvedRule, value: unknown) {
        if (resolved.error !== undefined) return resolved.error;
        try {
            await runRule(resolved.rule, value);
        } catch (e) {
            return e instanceof Error ? e.message : String(e);
        }
    }

    async function validateFields(nameList?: NamePath[]): Promise<Record<string, unknown>> {
        // 规则可以读取其他字段，且提交值包含未注册字段，不能只比较当前字段的值。
        const current = getFieldsValue(true);
        const values = snapshotValue(current) as Record<string, unknown>;
        const revision = validationRevision;
        const targets: { key: string; field: FieldMeta; checks: CheckedRule[] }[] = [];
        fields.forEach((field, key) => {
            if (!nameList || nameList.some((n) => stringifyNamePath(n) === key)) {
                targets.push({ key, field, checks: [] });
            }
        });

        // 同值也可能重复校验；互不重叠的字段则可以并行校验。
        const token = Symbol();
        targets.forEach(({ key }) => validating.set(key, token));
        notifyAll();

        const results = await Promise.all(
            targets.map(async ({ key, field, checks }) => {
                const value = store.has(key) ? values[key] : undefined;
                const errors: string[] = [];
                for (const r of field.rules) {
                    if (revision !== validationRevision || validating.get(key) !== token) break;
                    const resolved = resolveRule(r);
                    const error = await ruleError(resolved, value);
                    checks.push({ resolved, error });
                    if (error !== undefined) errors.push(error);
                }
                return { name: key, errors };
            })
        );

        // 内联 validator 随父组件重渲染换引用时，只复核变化的规则一次。结论改变或复核
        // 期间规则再次被替换时丢弃旧结果，避免不稳定的回调导致无限重试。
        function isStale(rechecks?: (() => Promise<boolean>)[]) {
            if (revision !== validationRevision || !sameFormValues(values, current)) return true;
            for (const { key, field, checks } of targets) {
                if (validating.get(key) !== token || field.rules.length !== checks.length) return true;
                for (const [index, entry] of field.rules.entries()) {
                    const check = checks[index];
                    const latest = resolveRule(entry);
                    if (!sameFormValues(check.resolved.settings, latest.settings)) return true;
                    if (!rechecks) {
                        if (latest.source !== check.resolved.source) return true;
                        continue;
                    }
                    if (latest.validator !== check.resolved.validator) {
                        rechecks.push(async () => (await ruleError(latest, values[key])) !== check.error);
                    }
                    check.resolved = latest;
                }
            }
            return false;
        }

        const rechecks: (() => Promise<boolean>)[] = [];
        let outOfDate = isStale(rechecks);
        if (!outOfDate && rechecks.length) {
            const changed = await Promise.all(rechecks.map((check) => check()));
            outOfDate = changed.some(Boolean) || isStale();
        }
        for (const { name, errors } of results) {
            if (validating.get(name) === token) validating.delete(name);
            if (outOfDate) continue;
            if (errors.length) {
                errorsStore.set(name, errors);
                touchedSet.add(name);
            } else {
                errorsStore.delete(name);
            }
        }
        notifyAll();

        const errorFields = outOfDate ? [] : results.filter(({ errors }) => errors.length > 0);
        if (outOfDate || errorFields.length) {
            throw Object.assign(new Error('Validation failed'), { values, errorFields, outOfDate });
        }
        return values;
    }

    function submit(): void {
        const owner = callbacks;
        validateFields()
            .then((values) => {
                if (owner !== callbacks) return;
                (owner.onFinish ?? options.current?.onFinish)?.(values);
            })
            .catch((err: ValidateInfo) => {
                if (owner !== callbacks) return;
                if (err && err.errorFields && err.values !== undefined) {
                    (owner.onFinishFailed ?? options.current?.onFinishFailed)?.({
                        values: err.values,
                        errorFields: err.errorFields,
                        outOfDate: err.outOfDate,
                    });
                }
            });
    }

    function scrollToField(name: NamePath, _options?: ScrollOptions): void {
        // 占位：实际滚动交给消费者，组件库不强耦合 DOM API
        const key = stringifyNamePath(name);
        // 找到对应 FormItem 渲染的 DOM 元素（通过 data-field-name 属性）
        if (typeof document !== 'undefined') {
            const el = document.querySelector(`[data-field-name="${key}"]`);
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    const formInstance: FormInstance & { __store: typeof fieldStore } = {
        __store: fieldStore,
        getFieldValue,
        getFieldsValue,
        setFieldValue,
        setFieldsValue,
        resetFields,
        validateFields,
        submit,
        setFields,
        isFieldTouched,
        isFieldValidating,
        getFieldError,
        scrollToField,
    };

    return formInstance;
}

export function useForm<T = Record<string, unknown>>(options?: FormOptions): [FormInstance<T>] {
    const optionsRef = useRef(options);
    useIsomorphicLayoutEffect(() => {
        optionsRef.current = options;
    }, [options]);
    const formRef = useRef<FormInstance<T> | null>(null);
    if (!formRef.current) {
        formRef.current = createFormInstance(optionsRef) as FormInstance<T>;
    }
    return [formRef.current];
}
