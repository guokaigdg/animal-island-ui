import React, { useMemo, useRef } from 'react';
import classNames from 'classnames';
import styles from './Form.module.less';
import { FormContext, type FormContextValue } from './context';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';
import { type FormCallbacks, getFormStore, sameFormValues, snapshotValue, useForm } from './useForm';
import { FormItem } from './FormItem';
import type { FormInstance, FormProps, ValidateInfo } from './types';

const prefixCls = 'island-form';

/**
 * 表单容器组件。
 *
 * - 监听原生 onSubmit：阻止默认提交后校验，触发 onFinish / onFinishFailed
 * - 通过 FormContext 向 Form.Item 注入 form 实例、布局配置
 */
function FormInner<T extends Record<string, unknown>>(
    props: FormProps<T>,
    ref: React.Ref<HTMLFormElement>
): React.ReactElement {
    const {
        form: formProp,
        initialValues,
        layout = 'horizontal',
        labelAlign = layout === 'horizontal' ? 'right' : 'left',
        labelCol,
        wrapperCol,
        size = 'middle',
        disabled = false,
        colon = true,
        requiredMark = false,
        onFinish,
        onFinishFailed,
        onValuesChange,
        onReset,
        className,
        children,
        ...rest
    } = props;

    const [defaultForm] = useForm<T>();
    const formInstance = formProp ?? defaultForm;
    const store = getFormStore(formInstance);
    // 每次绑定使用独立的回调对象，即使切回同一实例，之前的提交也不能再回调。
    const callbacksRef = useRef<FormCallbacks<T>>({});
    useIsomorphicLayoutEffect(() => {
        const unbind = store?.bindCallbacks(callbacksRef.current);
        return () => {
            callbacksRef.current = {};
            unbind?.();
        };
    }, [formInstance, store]);
    useIsomorphicLayoutEffect(() => {
        const callbacks = callbacksRef.current;
        callbacks.onFinish = onFinish;
        callbacks.onFinishFailed = onFinishFailed;
        callbacks.onValuesChange = onValuesChange;
    });

    // 父组件常内联传入 initialValues，同内容的新引用不能覆盖正在编辑的值。
    const lastInitial = useRef<{ form: FormInstance<T>; values: unknown } | null>(null);
    useIsomorphicLayoutEffect(() => {
        if (lastInitial.current?.form === formInstance && sameFormValues(lastInitial.current.values, initialValues))
            return;
        lastInitial.current = { form: formInstance, values: snapshotValue(initialValues) };
        if (store) store.setInitialValues(initialValues ?? {});
        else if (initialValues) formInstance.setFieldsValue(initialValues);
    });

    const ctxValue = useMemo<FormContextValue>(
        () => ({
            form: formInstance as unknown as FormContextValue['form'],
            prefixCls,
            layout,
            labelAlign,
            labelCol,
            wrapperCol,
            size,
            disabled,
            colon,
            requiredMark,
        }),
        [formInstance, layout, labelAlign, labelCol, wrapperCol, size, disabled, colon, requiredMark]
    );

    const handleSubmit: React.FormEventHandler<HTMLFormElement> = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const callbacks = callbacksRef.current;
        formInstance.validateFields().then(
            (values) => {
                if (callbacksRef.current === callbacks) callbacks.onFinish?.(values);
            },
            (err: Partial<ValidateInfo>) => {
                if (callbacksRef.current === callbacks && Array.isArray(err?.errorFields)) {
                    callbacks.onFinishFailed?.({
                        values: err.values ?? {},
                        errorFields: err.errorFields,
                        outOfDate: err.outOfDate ?? false,
                    });
                }
            }
        );
    };

    const handleReset: React.FormEventHandler<HTMLFormElement> = (e) => {
        // 由原生 <button type="reset"> 触发，e.preventDefault 阻止清空已注册的初始值
        e.preventDefault();
        formInstance.resetFields();
        onReset?.(e);
    };

    const cls = classNames(
        styles[prefixCls],
        styles[`${prefixCls}-${layout}`],
        styles[`${prefixCls}-${size}`],
        {
            [styles[`${prefixCls}-disabled`]]: disabled,
        },
        className
    );

    return (
        <FormContext.Provider value={ctxValue}>
            <form ref={ref} className={cls} onSubmit={handleSubmit} onReset={handleReset} {...rest}>
                {children}
            </form>
        </FormContext.Provider>
    );
}

type FormComponent = ((
    props: FormProps<Record<string, unknown>> & { ref?: React.Ref<HTMLFormElement> }
) => React.ReactElement) & {
    Item: typeof FormItem;
    useForm: typeof useForm;
    Provider: typeof FormProvider;
    displayName?: string;
};

/** 透传 ref 渲染 <form> 的主组件 */
export const Form = React.forwardRef(FormInner) as unknown as FormComponent;
Form.displayName = 'Form';

// ============================================
// 静态方法
// ============================================

/** 创建 form 实例（等价于 Form.useForm()） */
Form.useForm = useForm;

// ============================================
// Form.Provider：在表单树外层注入 form 实例，供嵌套组件读值
// ============================================

export interface FormProviderProps {
    form: FormInstance;
    children: React.ReactNode;
}

function FormProviderInner({ form, children }: FormProviderProps): React.ReactElement {
    const ctxValue = useMemo<FormContextValue>(
        () => ({
            form,
            prefixCls,
            layout: 'vertical',
            labelAlign: 'left',
            size: 'middle',
            disabled: false,
            colon: true,
            requiredMark: false,
        }),
        [form]
    );
    return <FormContext.Provider value={ctxValue}>{children}</FormContext.Provider>;
}

const FormProvider = FormProviderInner as unknown as React.FC<FormProviderProps>;
FormProvider.displayName = 'FormProvider';

// 把 Form.Item 挂上
Form.Item = FormItem;
Form.Provider = FormProvider;

// 默认导出：方便 `import Form from './Form'` 后使用 Form.Item
export default Form;
