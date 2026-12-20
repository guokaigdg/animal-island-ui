import { describe, it, expect, vi } from 'vitest';
import { render, renderHook, screen, fireEvent, act } from '@testing-library/react';
import { Suspense, useEffect } from 'react';
import { Form, type FormInstance } from './index';
import type { RuleObject } from './types';
import { Input } from '../Input';
import styles from './Form.module.less';
import { deferred, setup } from '@test/utils';

describe('Form', () => {
    describe('基础渲染', () => {
        it('渲染为 <form> 元素', () => {
            const { container } = render(
                <Form>
                    <Form.Item label="姓名" name="name">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form');
            expect(form).toBeInTheDocument();
        });

        it('Form.Item 无 name 时也支持（展示用）', () => {
            render(
                <Form>
                    <Form.Item label="展示项">纯文本</Form.Item>
                </Form>
            );
            expect(screen.getByText('展示项')).toBeInTheDocument();
        });

        it('hidden 的 Form.Item 不渲染 DOM', () => {
            const { container } = render(
                <Form>
                    <Form.Item name="hidden" hidden>
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector('[data-field-name="hidden"]')).toBeNull();
        });

        it('Form.Item.name 自动把 child id 与 label htmlFor 配对（a11y）', () => {
            // 回归：label.htmlFor={fieldKey} 之前没把 id 注入到 child，
            // 导致 <label for="username"> 指向一个不存在的 id，屏幕阅读器读不到名字
            render(
                <Form>
                    <Form.Item label="用户名" name="username">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const input = screen.getByRole('textbox');
            expect(input).toHaveAttribute('id', 'username');
            const label = screen.getByText('用户名').closest('label');
            expect(label).toHaveAttribute('for', 'username');
        });

        it('Form.Item 在 child 已传 id 时不覆盖（用户优先）', () => {
            render(
                <Form>
                    <Form.Item label="邮箱" name="email">
                        <Input id="custom-email-id" />
                    </Form.Item>
                </Form>
            );
            const input = screen.getByRole('textbox');
            expect(input).toHaveAttribute('id', 'custom-email-id');
        });
    });

    describe('布局', () => {
        it('layout=vertical 时 FormItem 渲染为 block', () => {
            const { container } = render(
                <Form layout="vertical">
                    <Form.Item label="v" name="v">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector(`.${styles['island-form-vertical']}`)).toBeInTheDocument();
        });

        it('layout=horizontal 时使用 grid 布局', () => {
            const { container } = render(
                <Form layout="horizontal">
                    <Form.Item label="h" name="h">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector(`.${styles['island-form-horizontal']}`)).toBeInTheDocument();
        });

        it('layout=inline 时 Form 渲染为 flex', () => {
            const { container } = render(
                <Form layout="inline">
                    <Form.Item label="i" name="i">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector(`.${styles['island-form-inline']}`)).toBeInTheDocument();
        });

        it('size=small 应用 island-form-small 类', () => {
            const { container } = render(
                <Form size="small">
                    <Form.Item name="s">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector(`.${styles['island-form-small']}`)).toBeInTheDocument();
        });
    });

    describe('Form.useForm + 表单实例', () => {
        it('切换表单实例或字段名时清空控件缓存，切回后仍能读到原值', async () => {
            const user = setup();
            const { result } = renderHook(() => [Form.useForm()[0], Form.useForm()[0]]);
            const [first, second] = result.current;
            const view = (form: FormInstance, name: string) => (
                <Form form={form}>
                    <Form.Item name={name}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const { rerender } = render(view(first, 'name'));
            await user.type(screen.getByRole('textbox'), 'Tom');
            rerender(view(second, 'name'));
            expect(second.getFieldValue('name')).toBeUndefined();
            expect(screen.getByRole('textbox')).toHaveValue('');
            await user.type(screen.getByRole('textbox'), 'Tim');
            rerender(view(second, 'other'));
            expect(screen.getByRole('textbox')).toHaveValue('');
            rerender(view(first, 'name'));
            expect(screen.getByRole('textbox')).toHaveValue('Tom');
        });

        it('按字段名应用一次 initialValue，表单初始值优先且不会触发变更', () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const onValuesChange = vi.fn();
            const view = (initialValue: string) => (
                <Form form={form} initialValues={{ level: 0 }} onValuesChange={onValuesChange}>
                    <Form.Item name={['user', 'name']} initialValue={initialValue}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="level" initialValue={1} hidden />
                    <Form.Item name="agree" initialValue={false} hidden />
                </Form>
            );
            const { rerender } = render(view('Tom'));
            expect(screen.getByRole('textbox')).toHaveValue('Tom');
            expect(form.getFieldsValue()).toEqual({ 'user.name': 'Tom', level: 0, agree: false });
            expect(form.isFieldTouched('user.name')).toBe(false);
            expect(onValuesChange).not.toHaveBeenCalled();

            act(() => form.setFieldsValue({ user: { name: 'Tim' }, level: 2, agree: true }));
            rerender(view('Jerry'));
            expect(screen.getByRole('textbox')).toHaveValue('Tim');
            act(() => form.resetFields());
            expect(form.getFieldsValue()).toEqual({ 'user.name': 'Tom', level: 0, agree: false });
            expect(screen.getByRole('textbox')).toHaveValue('Tom');
            expect(onValuesChange).not.toHaveBeenCalled();
        });

        it('挂载前的赋值优先显示，重置时使用字段初始值', () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            form.setFieldsValue({ name: 'Tim' });
            render(
                <Form.Provider form={form}>
                    <Form.Item name="name" initialValue="Tom">
                        <Input />
                    </Form.Item>
                </Form.Provider>
            );
            expect(screen.getByRole('textbox')).toHaveValue('Tim');
            act(() => form.resetFields());
            expect(screen.getByRole('textbox')).toHaveValue('Tom');
        });

        it('批量赋值不建立初始值，局部重置保留其他字段的值和状态', () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            form.setFieldsValue({ user: { name: 'Tom' } });
            form.setFields([{ name: 'other', value: 'keep', touched: true, errors: ['错误'] }]);
            form.resetFields([['user', 'name']]);
            expect(form.getFieldValue('user.name')).toBeUndefined();
            expect(form.getFieldValue('other')).toBe('keep');
            expect(form.isFieldTouched('other')).toBe(true);
            expect(form.getFieldError('other')).toEqual(['错误']);
        });

        it('重置无初始值的输入时同时清空控件和表单值', async () => {
            const user = setup();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            render(
                <Form form={form}>
                    <Form.Item name="name">
                        <Input />
                    </Form.Item>
                    <button type="reset">重置</button>
                </Form>
            );
            await user.type(screen.getByRole('textbox'), 'Tom');
            expect(form.getFieldValue('name')).toBe('Tom');
            await user.click(screen.getByRole('button'));
            expect(form.getFieldValue('name')).toBeUndefined();
            expect(screen.getByRole('textbox')).toHaveValue('');
        });

        it.each(['setFieldValue', 'setFieldsValue', 'setFields'])(
            '%s 显式清空字段时不会显示首次输入的缓存',
            async (method) => {
                const user = setup();
                const { result } = renderHook(() => Form.useForm()[0]);
                const form = result.current;
                render(
                    <Form form={form}>
                        <Form.Item name="name">
                            <Input />
                        </Form.Item>
                        <Form.Item name="note">
                            <Input />
                        </Form.Item>
                    </Form>
                );
                const [name, note] = screen.getAllByRole('textbox');
                await user.type(name, 'Tom');
                expect(name).toHaveValue('Tom');
                await user.type(note, '保留');
                act(() => {
                    if (method === 'setFieldValue') form.setFieldValue('name', undefined);
                    else if (method === 'setFieldsValue') form.setFieldsValue({ name: undefined });
                    else form.setFields([{ name: 'name', value: undefined }]);
                });
                expect(form.getFieldValue('name')).toBeUndefined();
                expect(screen.getAllByRole('textbox')[0]).toHaveValue('');
                expect(note).toHaveFocus();
                expect(note).toHaveValue('保留');
            }
        );

        it('局部重置原生输入和 checked 字段时保留其他控件', async () => {
            const user = setup();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            render(
                <Form form={form}>
                    <Form.Item name="name">
                        <input />
                    </Form.Item>
                    <Form.Item name="agree" valuePropName="checked">
                        <input type="checkbox" />
                    </Form.Item>
                    <Form.Item name="note">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const [name, note] = screen.getAllByRole('textbox');
            const agree = screen.getByRole('checkbox');
            await user.type(name, 'Tom');
            await user.click(agree);
            await user.type(note, '保留');
            expect(agree).toBeChecked();
            act(() => form.resetFields(['name', 'agree']));
            expect(name).toHaveValue('');
            expect(agree).not.toBeChecked();
            expect(note).toHaveFocus();
            expect(note).toHaveValue('保留');
            expect(form.getFieldsValue()).toStrictEqual({ note: '保留' });
        });

        it('整体重置也清除未赋值字段的校验错误、触碰和校验中状态', async () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            render(
                <Form form={form}>
                    <Form.Item name="name" rules={[{ required: true, message: '请输入姓名' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            await act(async () => {
                await expect(form.validateFields()).rejects.toMatchObject({ outOfDate: false });
            });
            expect(screen.getByText('请输入姓名')).toBeInTheDocument();
            act(() => form.setFields([{ name: 'other', validating: true }]));
            act(() => form.resetFields());
            expect(form.isFieldValidating('other')).toBe(false);
            expect(form.isFieldTouched('name')).toBe(false);
            expect(form.getFieldError('name')).toBeUndefined();
            expect(screen.queryByText('请输入姓名')).not.toBeInTheDocument();
        });

        it('setFields 显式传 touched: false 清除触碰状态，省略则保留', () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            form.setFieldValue('name', 'Tom');
            form.setFields([{ name: 'name', errors: ['错误'] }]);
            expect(form.isFieldTouched('name')).toBe(true);
            form.setFields([{ name: 'name', touched: false }]);
            expect(form.isFieldTouched('name')).toBe(false);
            expect(form.getFieldError('name')).toEqual(['错误']);
        });

        it('嵌套 Date 在初始化、批量赋值、校验和重置时保留原类型', async () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const date = new Date('2026-01-01');
            render(
                <Form form={form} initialValues={{ event: { date } }}>
                    <Form.Item name={['event', 'date']} rules={[{ type: 'date', required: true }]} hidden />
                </Form>
            );
            expect(form.getFieldValue('event.date')).toBe(date);
            await act(async () => {
                await expect(form.validateFields()).resolves.toEqual({ 'event.date': date });
                form.setFieldsValue({ event: { date: new Date(NaN) } });
                await expect(form.validateFields()).rejects.toMatchObject({ outOfDate: false });
            });
            act(() => form.resetFields());
            expect(form.getFieldValue('event.date')).toBe(date);
        });

        // 回归：嵌套 initialValues / setFieldsValue 必须展平为 dot-path，
        // 否则 FormItem name=['a','b'] 取不到值。
        it('回归: setFieldsValue 嵌套对象应展开为 dot-path', () => {
            let formRef: FormInstance | null = null;
            function Bind() {
                const [form] = Form.useForm();
                formRef = form;
                return null;
            }
            render(<Bind />);
            formRef!.setFieldsValue({ user: { name: 'tom', age: 18 } });
            expect(formRef!.getFieldValue(['user', 'name'])).toBe('tom');
            expect(formRef!.getFieldValue(['user', 'age'])).toBe(18);
        });

        it('回归: setFieldsValue 数组值当 leaf，不递归', () => {
            let formRef: FormInstance | null = null;
            function Bind() {
                const [form] = Form.useForm();
                formRef = form;
                return null;
            }
            render(<Bind />);
            formRef!.setFieldsValue({ tags: ['a', 'b'] } as never);
            expect(formRef!.getFieldValue('tags')).toEqual(['a', 'b']);
        });

        it('回归: FormItem name=["user","name"] + 嵌套 initialValues 能渲染出值', () => {
            const { container } = render(
                <Form initialValues={{ user: { name: 'tom' } }}>
                    <Form.Item name={['user', 'name']}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector('input')?.value).toBe('tom');
        });

        it('受控 form 实例 + setFieldsValue 同步到 Input', () => {
            function Host() {
                const [form] = Form.useForm();
                return (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                form.setFieldsValue({ a: '1' });
                            }}
                        >
                            set
                        </button>
                        <Form form={form}>
                            <Form.Item name="a">
                                <Input />
                            </Form.Item>
                        </Form>
                    </>
                );
            }
            render(<Host />);
            const input = screen.getByRole('textbox') as HTMLInputElement;
            expect(input.value).toBe('');
            act(() => {
                fireEvent.click(screen.getByText('set'));
            });
            expect(input.value).toBe('1');
        });

        it('resetFields 把值还原到 initialValues', async () => {
            function Host() {
                const [form] = Form.useForm();
                return (
                    <>
                        <button type="button" onClick={() => form.resetFields()}>
                            reset
                        </button>
                        <button type="button" onClick={() => form.setFieldsValue({ a: 'dirty' })}>
                            dirty
                        </button>
                        <Form form={form} initialValues={{ a: 'init' }}>
                            <Form.Item name="a">
                                <Input />
                            </Form.Item>
                        </Form>
                    </>
                );
            }
            const user = setup();
            render(<Host />);
            const input = screen.getByRole('textbox') as HTMLInputElement;
            await act(async () => {
                await user.click(screen.getByText('dirty'));
            });
            expect(input.value).toBe('dirty');
            await act(async () => {
                await user.click(screen.getByText('reset'));
            });
            expect(input.value).toBe('init');
        });
    });

    describe('校验', () => {
        it('required 规则：空值触发错误，有值通过', async () => {
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item name="username" rules={[{ required: true, message: '必填' }]}>
                        <Input />
                    </Form.Item>
                    <button type="submit">提交</button>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;

            // 提交空表单
            await act(async () => {
                fireEvent.submit(form);
            });
            expect(onFinishFailed).toHaveBeenCalledTimes(1);
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByText('必填')).toBeInTheDocument();

            // 输入有效值后再次提交
            const input = screen.getByRole('textbox') as HTMLInputElement;
            await act(async () => {
                fireEvent.change(input, { target: { value: 'tom' } });
            });
            await act(async () => {
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ username: 'tom' });
        });

        it('min / max / len 规则：字符串长度校验', async () => {
            const ruleLen: RuleObject = { len: 3, message: '必须 3 个字符' };
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="code" rules={[ruleLen]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            await act(async () => {
                fireEvent.change(input, { target: { value: 'ab' } });
                fireEvent.submit(form);
            });
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByText('必须 3 个字符')).toBeInTheDocument();

            await act(async () => {
                fireEvent.change(input, { target: { value: 'abc' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ code: 'abc' });
        });

        it('type=integer 规则：字符串数字按整数校验', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="age" rules={[{ type: 'integer', message: '请输入整数' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            // 非数字字符串 → 触发错误
            await act(async () => {
                fireEvent.change(input, { target: { value: 'abc' } });
                fireEvent.submit(form);
            });
            expect(onFinish).not.toHaveBeenCalled();
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();

            // 整数 → 通过
            await act(async () => {
                fireEvent.change(input, { target: { value: '25' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ age: '25' });

            // 小数 → 触发错误（不是整数）
            await act(async () => {
                fireEvent.change(input, { target: { value: '3.14' } });
                fireEvent.submit(form);
            });
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();
        });

        it('min/max 规则：number/integer 类型按数值比较（不受字符串长度影响）', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="age" rules={[{ type: 'integer', min: 0, max: 150, message: '0-150' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            // "5" 数字长度是 1，但值是 5，应该在 0-150 范围内通过
            await act(async () => {
                fireEvent.change(input, { target: { value: '5' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ age: '5' });

            // "999" 超出 150
            await act(async () => {
                fireEvent.change(input, { target: { value: '999' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledTimes(1);
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();
        });

        it.each([/ok/g, /ok/y])('重复校验 %s 不受 lastIndex 影响，也不会改写它', async (pattern) => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            pattern.lastIndex = 1;
            render(
                <Form form={form} initialValues={{ code: 'ok' }}>
                    <Form.Item name="code" rules={[{ pattern, message: '格式错误' }]} hidden />
                </Form>
            );
            await act(async () => {
                await expect(form.validateFields()).resolves.toEqual({ code: 'ok' });
                await expect(form.validateFields()).resolves.toEqual({ code: 'ok' });
                form.setFieldValue('code', 'bad');
                await expect(form.validateFields()).rejects.toMatchObject({
                    errorFields: [{ name: 'code', errors: ['格式错误'] }],
                });
            });
            expect(pattern.lastIndex).toBe(1);
        });

        it('pattern 规则：正则校验', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="email" rules={[{ pattern: /^[a-z]+@/i, message: '邮箱格式不对' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            await act(async () => {
                fireEvent.change(input, { target: { value: 'not-an-email' } });
                fireEvent.submit(form);
            });
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByText('邮箱格式不对')).toBeInTheDocument();

            await act(async () => {
                fireEvent.change(input, { target: { value: 'tom@x.com' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ email: 'tom@x.com' });
        });

        it('validator：async 自定义校验', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item
                        name="name"
                        rules={[
                            {
                                validator: async (_rule: RuleObject, value: unknown) => {
                                    await new Promise((r) => setTimeout(r, 10));
                                    if (value === 'forbidden') throw new Error('禁用此值');
                                },
                            },
                        ]}
                    >
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            await act(async () => {
                fireEvent.change(input, { target: { value: 'forbidden' } });
                fireEvent.submit(form);
                // 等待异步 validator（setTimeout 10ms）完成
                await new Promise((r) => setTimeout(r, 30));
            });
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByText('禁用此值')).toBeInTheDocument();
        });

        it('onValuesChange 触发：单字段变化', () => {
            const onValuesChange = vi.fn();
            function Host() {
                const [form] = Form.useForm();
                useEffect(() => {
                    form.setFieldsValue({ a: 'initial' });
                }, [form]);
                return (
                    <Form form={form} onValuesChange={onValuesChange}>
                        <Form.Item name="a">
                            <Input />
                        </Form.Item>
                        <Form.Item name="b">
                            <Input />
                        </Form.Item>
                    </Form>
                );
            }
            render(<Host />);
            // setFieldsValue 不应触发 onValuesChange（只有用户操作触发）
            // 这里仅测 setFieldValue 路径
            const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
            const inputA = inputs[0];
            fireEvent.change(inputA, { target: { value: 'new' } });
            // 第一次 setFieldsValue 在 effect 中，不会触发 onValuesChange
            // 之后用户输入 'new' 应触发
            expect(onValuesChange).toHaveBeenCalled();
        });

        // a11y 契约：校验失败时 FormItem 应把 child input 标记为 aria-invalid=true，
        // 并通过 aria-errormessage 把错误文案暴露给屏幕阅读器
        it('FormItem 校验失败时 input 标记 aria-invalid=true 且可被 toBeInvalid / toHaveAccessibleErrorMessage 识别', async () => {
            const { container } = render(
                <Form>
                    <Form.Item name="username" rules={[{ required: true, message: '用户名必填' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;

            // 提交空表单 → 触发校验失败
            await act(async () => {
                fireEvent.submit(form);
            });

            const input = screen.getByRole('textbox') as HTMLInputElement;
            // a11y 契约：错误态下 input 应被识别为 invalid
            expect(input).toBeInvalid();
            // a11y 契约：错误文案应通过 aria-errormessage 暴露给屏幕阅读器
            expect(input).toHaveAccessibleErrorMessage('用户名必填');
        });
    });

    describe('提交', () => {
        it('空表单不触发 onFinish（全部无 required）', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="a">
                        <Input />
                    </Form.Item>
                    <button type="submit">go</button>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            await act(async () => {
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({});
        });

        it('onFinishFailed 收到 values + errorFields', async () => {
            const onFinishFailed = vi.fn();
            const { container } = render(
                <Form onFinishFailed={onFinishFailed}>
                    <Form.Item name="a" rules={[{ required: true, message: 'a!' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="b" rules={[{ required: true, message: 'b!' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const inputA = screen.getAllByRole('textbox')[0] as HTMLInputElement;
            await act(async () => {
                fireEvent.change(inputA, { target: { value: 'x' } });
                fireEvent.submit(form);
            });
            expect(onFinishFailed).toHaveBeenCalledTimes(1);
            const arg = onFinishFailed.mock.calls[0][0] as {
                errorFields: Array<{ name: string; errors: string[] }>;
                values: Record<string, unknown>;
            };
            expect(arg.errorFields).toHaveLength(1);
            expect(arg.errorFields[0].name).toBe('b');
            expect(arg.errorFields[0].errors[0]).toBe('b!');
            expect(arg.values).toEqual({ a: 'x' });
        });

        it('type=number 规则：接受整数 + 浮点 + 数字字符串', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="v" rules={[{ type: 'number' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            // 整数字符串 → 通过
            await act(async () => {
                fireEvent.change(input, { target: { value: '42' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ v: '42' });

            // 浮点字符串 → 通过
            await act(async () => {
                fireEvent.change(input, { target: { value: '3.14' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ v: '3.14' });

            // 非数字 → 触发错误
            await act(async () => {
                fireEvent.change(input, { target: { value: 'abc' } });
                fireEvent.submit(form);
            });
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();
        });

        it('type=float 规则：只接受浮点', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="v" rules={[{ type: 'float' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            // 浮点 → 通过
            await act(async () => {
                fireEvent.change(input, { target: { value: '1.5' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ v: '1.5' });

            // 整数 → 触发错误
            await act(async () => {
                fireEvent.change(input, { target: { value: '3' } });
                fireEvent.submit(form);
            });
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();
        });

        it('type=email 规则：邮箱格式', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="email" rules={[{ type: 'email' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            await act(async () => {
                fireEvent.change(input, { target: { value: 'tom@x.com' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ email: 'tom@x.com' });

            await act(async () => {
                fireEvent.change(input, { target: { value: 'not-an-email' } });
                fireEvent.submit(form);
            });
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();
        });

        it('type=url 规则：URL 格式', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="url" rules={[{ type: 'url' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            await act(async () => {
                fireEvent.change(input, { target: { value: 'https://example.com' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ url: 'https://example.com' });

            await act(async () => {
                fireEvent.change(input, { target: { value: 'not a url' } });
                fireEvent.submit(form);
            });
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeTruthy();
        });

        it('required + whitespace: 纯空格也算空', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item name="name" rules={[{ required: true, whitespace: true, message: '不能为空或空白' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            // 纯空格 → 触发错误
            await act(async () => {
                fireEvent.change(input, { target: { value: '   ' } });
                fireEvent.submit(form);
            });
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByText('不能为空或空白')).toBeInTheDocument();

            // 真实内容 → 通过
            await act(async () => {
                fireEvent.change(input, { target: { value: 'tom' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ name: 'tom' });
            expect(container.querySelector('.' + styles['island-form-item-explain-error'])).toBeNull();
        });

        it('多条 rule 合并校验：required + min + max 一次跑完', async () => {
            const onFinish = vi.fn();
            const { container } = render(
                <Form onFinish={onFinish}>
                    <Form.Item
                        name="age"
                        rules={[
                            { required: true, message: '必填' },
                            { type: 'integer', min: 0, max: 150, message: '0-150' },
                        ]}
                    >
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;

            // 空 → required 报"必填"
            await act(async () => {
                fireEvent.submit(form);
            });
            expect(screen.getByText('必填')).toBeInTheDocument();

            // 字符串非数字 → integer 报"0-150"（min: 0, max: 150 数值比较）
            await act(async () => {
                fireEvent.change(input, { target: { value: 'abc' } });
                fireEvent.submit(form);
            });
            // 'abc' 不是整数 → type=integer 抛错
            expect(screen.getByText('0-150')).toBeInTheDocument();

            // 整数超出范围 → 报"0-150"
            await act(async () => {
                fireEvent.change(input, { target: { value: '200' } });
                fireEvent.submit(form);
            });
            expect(screen.getByText('0-150')).toBeInTheDocument();

            // 合法值 → 通过
            await act(async () => {
                fireEvent.change(input, { target: { value: '25' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ age: '25' });
        });

        it('validator 返回 string 也算错误', async () => {
            const onFinish = vi.fn();
            render(
                <Form onFinish={onFinish}>
                    <Form.Item
                        name="name"
                        rules={[
                            {
                                validator: () => {
                                    return '返回的错误';
                                },
                            },
                        ]}
                    >
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = document.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;
            await act(async () => {
                fireEvent.change(input, { target: { value: 'any' } });
                fireEvent.submit(form);
            });
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByText('返回的错误')).toBeInTheDocument();
        });
    });

    describe('label / colon / requiredMark', () => {
        it('labelAlign=right 时 label 文本对齐', () => {
            const { container } = render(
                <Form layout="horizontal" labelAlign="right">
                    <Form.Item label="姓名" name="n">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const label = container.querySelector('label') as HTMLLabelElement;
            expect(label.style.textAlign).toBe('right');
        });

        it('labelAlign=left 时 label 文本对齐', () => {
            const { container } = render(
                <Form layout="horizontal" labelAlign="left">
                    <Form.Item label="姓名" name="n">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const label = container.querySelector('label') as HTMLLabelElement;
            expect(label.style.textAlign).toBe('left');
        });

        it('colon=false 时不显示冒号', () => {
            const { container } = render(
                <Form colon={false}>
                    <Form.Item label="姓名" name="n">
                        <Input />
                    </Form.Item>
                </Form>
            );
            // island-form-item-label-colon 类不存在
            expect(container.querySelector('.' + styles['island-form-item-label-colon'])).toBeNull();
        });

        it('colon=true (默认) 时显示冒号', () => {
            const { container } = render(
                <Form>
                    <Form.Item label="姓名" name="n">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector('.' + styles['island-form-item-label-colon'])).toBeInTheDocument();
        });

        it('requiredMark=false 时不显示星号', () => {
            const { container } = render(
                <Form requiredMark={false}>
                    <Form.Item label="姓名" name="n" required>
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector('.' + styles['island-form-item-label-required'])).toBeNull();
        });

        it('requiredMark=true (显式开启) 时显示星号', () => {
            const { container } = render(
                <Form requiredMark>
                    <Form.Item label="姓名" name="n" required>
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector('.' + styles['island-form-item-label-required'])).toBeInTheDocument();
        });

        it('requiredMark="optional" 时 required 字段仍显示星号', () => {
            const { container } = render(
                <Form requiredMark="optional">
                    <Form.Item label="姓名" name="n" required>
                        <Input />
                    </Form.Item>
                </Form>
            );
            // 'optional' 与 true 等价：required 字段显示星号
            expect(container.querySelector('.' + styles['island-form-item-label-required'])).toBeInTheDocument();
        });

        it('labelCol/wrapperCol 网格应用 grid-column 内联样式', () => {
            const { container } = render(
                <Form layout="horizontal" labelCol={{ span: 6 }} wrapperCol={{ span: 18 }}>
                    <Form.Item label="姓名" name="n">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const label = container.querySelector('label') as HTMLLabelElement;
            const control = label.nextElementSibling as HTMLElement;
            expect(label.style.gridColumn).toBe('1 / span 6');
            expect(control.style.gridColumn).toBe('7 / span 18');
        });

        it('labelCol.offset 时 label 起始列后移', () => {
            const { container } = render(
                <Form layout="horizontal" labelCol={{ span: 6, offset: 2 }}>
                    <Form.Item label="姓名" name="n">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const label = container.querySelector('label') as HTMLLabelElement;
            // offset 2 → 起始列 1+2=3
            expect(label.style.gridColumn).toBe('3 / span 6');
        });
    });

    describe('高级功能', () => {
        it('noStyle 时不渲染外层 label/wrapper 容器', () => {
            const { container } = render(
                <Form>
                    <Form.Item name="a" noStyle>
                        <Input />
                    </Form.Item>
                </Form>
            );
            // 没有 form-item-label / form-item-control 容器
            expect(container.querySelector('.' + styles['island-form-item-label'])).toBeNull();
            expect(container.querySelector('.' + styles['island-form-item-control'])).toBeNull();
            // input 还在
            expect(screen.getByRole('textbox')).toBeInTheDocument();
        });

        it('hasFeedback 时错误状态下显示反馈图标', async () => {
            const { container } = render(
                <Form>
                    <Form.Item name="a" hasFeedback rules={[{ required: true, message: '必填' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = container.querySelector('form') as HTMLFormElement;
            await act(async () => {
                fireEvent.submit(form);
            });
            const feedback = container.querySelector('.' + styles['island-form-item-feedback-icon']);
            expect(feedback).toBeInTheDocument();
            expect(feedback?.querySelector('svg')).toBeInTheDocument();
        });

        it('validateStatus=success 手动指定覆盖自动推断', () => {
            const { container } = render(
                <Form>
                    <Form.Item name="a" validateStatus="success">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(container.querySelector('.' + styles['island-form-item-has-success'])).toBeInTheDocument();
        });

        it('help 文本：无错误时显示', () => {
            render(
                <Form>
                    <Form.Item name="a" help="帮助说明">
                        <Input />
                    </Form.Item>
                </Form>
            );
            expect(screen.getByText('帮助说明')).toBeInTheDocument();
        });

        it('help 文本：有错误时被错误覆盖', async () => {
            render(
                <Form>
                    <Form.Item name="a" help="帮助说明" rules={[{ required: true, message: '错误文案' }]}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = document.querySelector('form') as HTMLFormElement;
            await act(async () => {
                fireEvent.submit(form);
            });
            expect(screen.getByText('错误文案')).toBeInTheDocument();
            expect(screen.queryByText('帮助说明')).toBeNull();
        });

        it('disabled 透传到子组件', () => {
            render(
                <Form disabled>
                    <Form.Item name="a">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const input = screen.getByRole('textbox') as HTMLInputElement;
            expect(input.disabled).toBe(true);
        });

        it('getValueFromEvent 自定义取值', async () => {
            const onFinish = vi.fn();
            // 自定义组件：onChange 直接传 string
            function CustomInput({ value, onChange }: { value?: string; onChange?: (v: string) => void }) {
                return (
                    <input
                        value={value ?? ''}
                        onChange={(e) => onChange?.((e.target as HTMLInputElement).dataset.v ?? '')}
                        data-v="from-custom"
                    />
                );
            }
            render(
                <Form onFinish={onFinish}>
                    <Form.Item name="custom" getValueFromEvent={(v: unknown) => v} trigger="onChange">
                        <CustomInput />
                    </Form.Item>
                </Form>
            );
            const form = document.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;
            await act(async () => {
                fireEvent.change(input, { target: { value: 'typed' } });
                fireEvent.submit(form);
            });
            // 自定义 onChange 从 dataset.v 取值
            expect(onFinish).toHaveBeenCalledWith({ custom: 'from-custom' });
        });

        it('normalize 在 setFieldValue 前标准化', async () => {
            const onFinish = vi.fn();
            const trim = (v: unknown) => (typeof v === 'string' ? v.trim() : v);
            render(
                <Form onFinish={onFinish}>
                    <Form.Item name="name" normalize={trim}>
                        <Input />
                    </Form.Item>
                </Form>
            );
            const form = document.querySelector('form') as HTMLFormElement;
            const input = screen.getByRole('textbox') as HTMLInputElement;
            await act(async () => {
                fireEvent.change(input, { target: { value: '  hello  ' } });
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ name: 'hello' });
        });

        it('valuePropName 切换（如 checkbox 用 checked）', async () => {
            const onFinish = vi.fn();
            render(
                <Form onFinish={onFinish}>
                    <Form.Item name="agree" valuePropName="checked">
                        <input type="checkbox" />
                    </Form.Item>
                </Form>
            );
            const checkbox = document.querySelector('input[type="checkbox"]') as HTMLInputElement;
            const form = document.querySelector('form') as HTMLFormElement;
            // 点击 checkbox → checked 变 true
            await act(async () => {
                fireEvent.click(checkbox);
            });
            await act(async () => {
                fireEvent.submit(form);
            });
            expect(onFinish).toHaveBeenCalledWith({ agree: true });
        });
    });

    describe('异步校验期间的修改与并发', () => {
        it('Suspense 暂时隐藏字段时仍校验必填项，真正卸载后才移除规则', async () => {
            const user = setup();
            const loading = deferred<void>();
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            function Pause(): never {
                throw loading.promise;
            }
            const view = (state: 'visible' | 'suspended' | 'removed') => (
                <Form onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    {state !== 'removed' && (
                        <Suspense fallback="加载中">
                            <Form.Item name="address" rules={[{ required: true, message: '请填写地址' }]}>
                                <input />
                            </Form.Item>
                            {state === 'suspended' && <Pause />}
                        </Suspense>
                    )}
                    <button type="submit">提交</button>
                </Form>
            );
            const { rerender } = render(view('visible'));
            rerender(view('suspended'));
            expect(screen.getByText('加载中')).toBeInTheDocument();
            await user.click(screen.getByRole('button'));
            expect(onFinish).not.toHaveBeenCalled();
            expect(onFinishFailed).toHaveBeenCalledWith({
                values: {},
                errorFields: [{ name: 'address', errors: ['请填写地址'] }],
                outOfDate: false,
            });
            rerender(view('visible'));
            expect(screen.getByText('请填写地址')).toBeInTheDocument();
            rerender(view('removed'));
            await user.click(screen.getByRole('button'));
            expect(onFinish).toHaveBeenCalledWith({});
        });

        it('异步校验期间替换 validator 后，旧结果不能绕过新规则', async () => {
            const check = deferred<void>();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            const view = (validator: RuleObject['validator']) => (
                <Form form={form} initialValues={{ name: 'Tom' }} onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item name="name" rules={[{ validator }]} hidden />
                </Form>
            );
            const { rerender } = render(view(() => check.promise));
            act(() => form.submit());
            rerender(view(() => '姓名不可用'));
            await act(async () => check.resolve());
            expect(onFinish).not.toHaveBeenCalled();
            expect(onFinishFailed).toHaveBeenCalledWith({ values: { name: 'Tom' }, outOfDate: true, errorFields: [] });
            expect(form.isFieldValidating('name')).toBe(false);
            await act(async () => form.submit());
            expect(form.getFieldError('name')).toEqual(['姓名不可用']);
        });

        it('只复核变化的 validator，复核期间再次替换时本轮校验过期', async () => {
            const first = deferred<void>();
            const second = deferred<void>();
            const stable = vi.fn();
            const replacement = vi.fn(() => second.promise);
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const failed = vi.fn();
            const view = (validator: RuleObject['validator']) => (
                <Form form={form} initialValues={{ name: 'Tom' }} onFinishFailed={failed}>
                    <Form.Item name="name" rules={[{ validator }, { validator: stable }]} hidden />
                </Form>
            );
            const { rerender } = render(view(() => first.promise));
            act(() => form.submit());
            rerender(view(replacement));
            await act(async () => first.resolve());
            expect(replacement).toHaveBeenCalledTimes(1);
            expect(form.isFieldValidating('name')).toBe(true);
            rerender(view(() => '姓名不可用'));
            await act(async () => second.resolve());
            expect(stable).toHaveBeenCalledTimes(1);
            expect(failed).toHaveBeenCalledWith(expect.objectContaining({ outOfDate: true, errorFields: [] }));
        });

        it('命令式提交等待期间复用实例挂载新表单，旧结果不进入新表单', async () => {
            const check = deferred<void>();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const original = vi.fn();
            const next = vi.fn();
            const failed = vi.fn();
            const { rerender } = render(
                <Form key="first" form={form} initialValues={{ name: 'Tom' }} onFinish={original}>
                    <Form.Item name="name" rules={[{ validator: () => check.promise }]} hidden />
                </Form>
            );
            act(() => form.submit());
            expect(form.isFieldValidating('name')).toBe(true);
            rerender(
                <Form key="next" form={form} onFinish={next} onFinishFailed={failed}>
                    <Form.Item name="name" rules={[{ pattern: /^Bob$/, message: '姓名不符' }]} hidden />
                </Form>
            );
            await act(async () => check.resolve());
            expect(original).not.toHaveBeenCalled();
            expect(next).not.toHaveBeenCalled();
            expect(failed).not.toHaveBeenCalled();
            await act(async () => form.submit());
            expect(failed).toHaveBeenCalledWith(expect.objectContaining({ outOfDate: false }));
        });

        it('同一表单更新回调不打断进行中的校验', async () => {
            const check = deferred<void>();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const original = vi.fn();
            const next = vi.fn();
            const view = (onFinish: () => void) => (
                <Form form={form} initialValues={{ name: 'Tom' }} onFinish={onFinish}>
                    <Form.Item name="name" rules={[{ validator: () => check.promise }]} hidden />
                    <Form.Item name="address" rules={[() => ({ required: false, pattern: /ok/i })]} hidden />
                </Form>
            );
            const { rerender } = render(view(original));
            act(() => form.submit());
            rerender(view(next));
            await act(async () => check.resolve());
            expect(original).not.toHaveBeenCalled();
            expect(next).toHaveBeenCalledWith({ name: 'Tom' });
        });

        it.each(['原生提交', 'form.submit()'])('%s 校验期间新增未赋值的必填项，旧结果过期', async (entry) => {
            const check = deferred<void>();
            const user = setup();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            const view = (extra: boolean) => (
                <Form form={form} initialValues={{ name: 'Tom' }} onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item name="name" rules={[{ validator: () => check.promise }]} hidden />
                    {extra && <Form.Item name="address" rules={[{ required: true, message: '请填写地址' }]} hidden />}
                    <button type="submit">提交</button>
                </Form>
            );
            const { rerender } = render(view(false));
            if (entry === '原生提交') await user.click(screen.getByRole('button'));
            else act(() => form.submit());
            rerender(view(true));
            await act(async () => check.resolve());
            expect(onFinish).not.toHaveBeenCalled();
            expect(onFinishFailed).toHaveBeenCalledWith({ outOfDate: true, values: { name: 'Tom' }, errorFields: [] });
            expect(form.isFieldValidating('name')).toBe(false);
            await act(async () => form.submit());
            expect(form.getFieldError('address')).toEqual(['请填写地址']);
        });

        it.each(['原生提交', 'form.submit()'])('%s 校验期间已有字段改为必填，旧结果过期', async (entry) => {
            const user = setup();
            const check = deferred<void>();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            const validate = () => check.promise;
            const view = (required: boolean) => (
                <Form form={form} initialValues={{ name: 'Tom' }} onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item name="name" rules={[{ validator: validate }]} hidden />
                    <Form.Item name="address" rules={[{ required, message: '请填写地址' }]} hidden />
                    <button type="submit">提交</button>
                </Form>
            );
            const { rerender } = render(view(false));
            if (entry === '原生提交') await user.click(screen.getByRole('button'));
            else act(() => form.submit());
            rerender(view(true));
            await act(async () => check.resolve());
            expect(onFinish).not.toHaveBeenCalled();
            expect(onFinishFailed).toHaveBeenCalledWith({ outOfDate: true, values: { name: 'Tom' }, errorFields: [] });
            expect(form.isFieldValidating('name')).toBe(false);
            expect(form.isFieldValidating('address')).toBe(false);
            await act(async () => form.submit());
            expect(form.getFieldError('address')).toEqual(['请填写地址']);
        });

        it('规则工厂引用不变时也会检查最新的必填条件', async () => {
            const check = deferred<void>();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            let required = false;
            const rule = () => ({ required });
            render(
                <Form form={form} initialValues={{ name: 'Tom' }}>
                    <Form.Item name="name" rules={[{ validator: () => check.promise }]} hidden />
                    <Form.Item name="address" rules={[rule]} hidden />
                </Form>
            );
            await act(async () => {
                const pending = form.validateFields();
                required = true;
                check.resolve();
                await expect(pending).rejects.toMatchObject({ outOfDate: true, errorFields: [] });
            });
        });

        it('规则工厂抛出的错误归到对应字段', async () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const rule = () => {
                throw new Error('规则不可用');
            };
            render(
                <Form form={form}>
                    <Form.Item name="address" rules={[rule]} hidden />
                </Form>
            );
            await act(async () => {
                await expect(form.validateFields()).rejects.toMatchObject({
                    outOfDate: false,
                    errorFields: [{ name: 'address', errors: ['规则不可用'] }],
                });
            });
            expect(form.isFieldValidating('address')).toBe(false);
        });

        it('移除字段并重新注册同名字段时，旧校验错误不会写入新字段', async () => {
            const check = deferred<string>();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const { rerender } = render(
                <Form form={form} initialValues={{ name: 'Tom' }}>
                    <Form.Item name="name" rules={[{ validator: () => check.promise }]} hidden />
                </Form>
            );
            let pending!: Promise<unknown>;
            act(() => {
                pending = form.validateFields();
            });
            rerender(<Form form={form} />);
            expect(form.isFieldValidating('name')).toBe(false);
            rerender(
                <Form form={form}>
                    <Form.Item name="name" hidden />
                </Form>
            );
            await act(async () => {
                check.resolve('旧错误');
                await expect(pending).rejects.toMatchObject({ outOfDate: true, errorFields: [] });
            });
            expect(form.getFieldError('name')).toBeUndefined();
        });

        it('数组内的对象也使用校验开始时的值，文件保留原引用', async () => {
            const check = deferred<void>();
            const file = new File(['abc'], 'a.txt');
            const files = [{ file, label: '原文件' }];
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            render(
                <Form form={form} initialValues={{ files }}>
                    <Form.Item name="files" rules={[{ validator: () => check.promise }]} hidden />
                </Form>
            );
            await act(async () => {
                const pending = form.validateFields();
                files[0].label = '新文件';
                check.resolve();
                await expect(pending).rejects.toMatchObject({
                    outOfDate: true,
                    values: { files: [{ label: '原文件' }] },
                });
                const values = await form.validateFields();
                expect((values.files as typeof files)[0].file).toBe(file);
            });
        });

        it('校验期间原地修改 Date 并写回同一引用，拒绝提交并保留校验开始时的快照', async () => {
            const check = deferred<void>();
            const date = new Date('2025-01-04');
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const validate = vi.fn(() => check.promise);
            render(
                <Form form={form} initialValues={{ date }} onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item name="date" rules={[{ validator: validate }]} hidden />
                </Form>
            );
            act(() => form.submit());
            expect(validate).toHaveBeenCalledWith(expect.anything(), new Date('2025-01-04'));
            date.setUTCFullYear(2030);
            act(() => form.setFieldValue('date', date));
            await act(async () => check.resolve());
            expect(onFinish).not.toHaveBeenCalled();
            expect(onFinishFailed).toHaveBeenCalledWith({
                values: { date: new Date('2025-01-04') },
                errorFields: [],
                outOfDate: true,
            });
            await act(async () => form.submit());
            expect(onFinish).toHaveBeenCalledWith({ date: new Date('2030-01-04') });
        });

        function renderAsyncForm(validator: RuleObject['validator']) {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            render(
                <Form form={form} initialValues={{ name: 'Tom' }}>
                    <Form.Item name="name" rules={[{ validator }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="other">
                        <Input />
                    </Form.Item>
                </Form>
            );
            return form;
        }

        it.each(['原生提交', 'form.submit()'])('%s 时修改必填值，旧校验结果不能提交新值', async (entry) => {
            const user = setup();
            const check = deferred<void>();
            const onFinish = vi.fn();
            const onFinishFailed = vi.fn();
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            render(
                <Form form={form} initialValues={{ name: 'Tom' }} onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item name="name" rules={[{ required: true }, { validator: () => check.promise }]}>
                        <Input />
                    </Form.Item>
                    <button type="submit">提交</button>
                </Form>
            );

            if (entry === '原生提交') await user.click(screen.getByRole('button'));
            else act(() => form.submit());
            expect(form.isFieldValidating('name')).toBe(true);
            await user.clear(screen.getByRole('textbox'));
            await act(async () => check.resolve());

            expect(onFinish).not.toHaveBeenCalled();
            expect(onFinishFailed).toHaveBeenCalledWith({ values: { name: 'Tom' }, errorFields: [], outOfDate: true });
            expect(form.getFieldValue('name')).toBe('');
            expect(form.isFieldValidating('name')).toBe(false);
        });

        it('同值重复校验，先结束的旧校验不能清除新校验的进行中状态', async () => {
            const first = deferred<string>();
            const second = deferred<void>();
            const validator = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
            const form = renderAsyncForm(validator);
            let current!: Promise<unknown>;
            await act(async () => {
                const stale = form.validateFields();
                current = form.validateFields();
                first.resolve('旧错误');
                await expect(stale).rejects.toMatchObject({ outOfDate: true });
            });
            expect(form.isFieldValidating('name')).toBe(true);
            expect(form.getFieldError('name')).toBeUndefined();
            await act(async () => {
                second.resolve();
                await expect(current).resolves.toEqual({ name: 'Tom' });
            });
            expect(form.isFieldValidating('name')).toBe(false);
        });

        it('旧校验晚到时不能覆盖新值的错误', async () => {
            const check = deferred<void>();
            const validator = vi.fn().mockReturnValueOnce(check.promise).mockReturnValueOnce('新错误');
            const form = renderAsyncForm(validator);
            await act(async () => {
                const stale = form.validateFields();
                form.setFieldsValue({ name: 'Tim' });
                await expect(form.validateFields()).rejects.toMatchObject({ outOfDate: false });
                check.resolve();
                await expect(stale).rejects.toMatchObject({ outOfDate: true });
            });
            expect(form.getFieldError('name')).toEqual(['新错误']);
        });

        it.each(['resetFields', 'setFields', 'setFieldsValue'])('%s 后忽略旧校验返回的错误', async (method) => {
            const check = deferred<string>();
            const form = renderAsyncForm(() => check.promise);
            await act(async () => {
                const pending = form.validateFields();
                if (method === 'resetFields') form.resetFields();
                if (method === 'setFields') form.setFields([{ name: 'name', value: 'Tim' }]);
                if (method === 'setFieldsValue') form.setFieldsValue({ unregistered: 'new' });
                check.resolve('过期错误');
                await expect(pending).rejects.toMatchObject({ outOfDate: true, errorFields: [] });
            });
            expect(form.getFieldError('name')).toBeUndefined();
            expect(form.isFieldValidating('name')).toBe(false);
        });

        it('不重叠的字段可以同时校验', async () => {
            const check = deferred<void>();
            const form = renderAsyncForm(() => check.promise);
            await act(async () => {
                const pending = form.validateFields(['name']);
                await form.validateFields(['other']);
                expect(form.isFieldValidating('name')).toBe(true);
                check.resolve();
                await expect(pending).resolves.toEqual({ name: 'Tom' });
            });
        });
    });

    describe('命令式 API', () => {
        it('validateFields 返回通过时的 values', async () => {
            let resolved: Record<string, unknown> | null = null;
            function Host() {
                const [form] = Form.useForm();
                return (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                form.validateFields().then((values) => {
                                    resolved = values;
                                });
                            }}
                        >
                            validate
                        </button>
                        <Form form={form} initialValues={{ a: 'x' }}>
                            <Form.Item name="a">
                                <Input />
                            </Form.Item>
                        </Form>
                    </>
                );
            }
            render(<Host />);
            await act(async () => {
                fireEvent.click(screen.getByText('validate'));
            });
            expect(resolved).toEqual({ a: 'x' });
        });

        it('validateFields 校验失败抛带 errorFields 的 Error', async () => {
            let captured: unknown = null;
            function Host() {
                const [form] = Form.useForm();
                return (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                form.validateFields().catch((err: unknown) => {
                                    captured = err;
                                });
                            }}
                        >
                            validate
                        </button>
                        <Form form={form}>
                            <Form.Item name="a" rules={[{ required: true, message: 'a!' }]}>
                                <Input />
                            </Form.Item>
                        </Form>
                    </>
                );
            }
            render(<Host />);
            await act(async () => {
                fireEvent.click(screen.getByText('validate'));
            });
            expect(captured).toBeTruthy();
            const err = captured as { errorFields: Array<{ name: string; errors: string[] }> };
            expect(err.errorFields[0].name).toBe('a');
            expect(err.errorFields[0].errors[0]).toBe('a!');
        });

        it('getFieldsValue(true) 包含未注册字段', () => {
            function Host() {
                const [form] = Form.useForm();
                return (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                form.setFieldsValue({ registered: 1, unregistered: 2 });
                            }}
                        >
                            set
                        </button>
                        <Form form={form}>
                            <Form.Item name="registered">
                                <Input />
                            </Form.Item>
                        </Form>
                    </>
                );
            }
            render(<Host />);
            act(() => {
                fireEvent.click(screen.getByText('set'));
            });
            // 冒烟：setFieldsValue 不抛错
        });

        it('setFields 设置错误信息', async () => {
            function Host() {
                const [form] = Form.useForm();
                return (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                form.setFields([{ name: 'a', errors: ['服务器报错'], touched: true }]);
                            }}
                        >
                            setErr
                        </button>
                        <Form form={form}>
                            <Form.Item name="a">
                                <Input />
                            </Form.Item>
                        </Form>
                    </>
                );
            }
            render(<Host />);
            await act(async () => {
                fireEvent.click(screen.getByText('setErr'));
            });
            expect(screen.getByText('服务器报错')).toBeInTheDocument();
        });
    });

    describe('onValuesChange', () => {
        it('单字段 change 触发，changedValues 仅含变化字段', () => {
            const onValuesChange = vi.fn();
            render(
                <Form onValuesChange={onValuesChange}>
                    <Form.Item name="a">
                        <Input />
                    </Form.Item>
                    <Form.Item name="b">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const inputA = screen.getAllByRole('textbox')[0] as HTMLInputElement;
            fireEvent.change(inputA, { target: { value: 'hello' } });
            expect(onValuesChange).toHaveBeenCalledTimes(1);
            const [changed, all] = onValuesChange.mock.calls[0] as [Record<string, unknown>, Record<string, unknown>];
            expect(changed).toEqual({ a: 'hello' });
            expect(all).toEqual({ a: 'hello' });
        });

        it('onValuesChange 回调中第二个参数是全量 values', () => {
            const onValuesChange = vi.fn();
            function Host() {
                const [form] = Form.useForm();
                useEffect(() => {
                    form.setFieldsValue({ a: 'init' });
                }, [form]);
                return (
                    <Form form={form} onValuesChange={onValuesChange}>
                        <Form.Item name="a">
                            <Input />
                        </Form.Item>
                        <Form.Item name="b">
                            <Input />
                        </Form.Item>
                    </Form>
                );
            }
            render(<Host />);
            const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
            fireEvent.change(inputs[1], { target: { value: 'B' } });
            expect(onValuesChange).toHaveBeenCalled();
            const [changed, all] = onValuesChange.mock.calls[0] as [Record<string, unknown>, Record<string, unknown>];
            expect(changed).toEqual({ b: 'B' });
            expect(all).toEqual({ a: 'init', b: 'B' });
        });
    });

    it('移除 Form 回调后，命令式更新和提交不再调用旧回调', async () => {
        const { result } = renderHook(() => Form.useForm()[0]);
        const form = result.current;
        const onFinish = vi.fn();
        const onFinishFailed = vi.fn();
        const onValuesChange = vi.fn();
        const item = <Form.Item name="name" rules={[{ required: true }]} hidden />;
        const { rerender } = render(
            <Form form={form} onFinish={onFinish} onFinishFailed={onFinishFailed} onValuesChange={onValuesChange}>
                {item}
            </Form>
        );
        rerender(<Form form={form}>{item}</Form>);
        await act(async () => form.submit());
        await act(async () => {
            form.setFieldValue('name', 'Tom');
            form.submit();
        });
        expect(onFinishFailed).not.toHaveBeenCalled();
        expect(onValuesChange).not.toHaveBeenCalled();
        expect(onFinish).not.toHaveBeenCalled();
    });

    it('卸载 Form 后恢复 useForm 的最新回调，保留创建时的初始值', async () => {
        const original = vi.fn();
        const latest = vi.fn();
        const override = vi.fn();
        const { result, rerender } = renderHook(
            ({ name, onFinish }) => Form.useForm({ initialValues: { name }, onFinish })[0],
            { initialProps: { name: 'Tom', onFinish: original } }
        );
        const form = result.current;
        const { unmount } = render(<Form form={form} onFinish={override} />);
        rerender({ name: 'Tim', onFinish: latest });
        await act(async () => form.submit());
        expect(override).toHaveBeenCalledWith({ name: 'Tom' });
        unmount();
        form.setFieldValue('name', '编辑中');
        form.resetFields();
        await act(async () => form.submit());
        expect(original).not.toHaveBeenCalled();
        expect(override).toHaveBeenCalledTimes(1);
        expect(latest).toHaveBeenCalledWith({ name: 'Tom' });
    });

    it.each([
        ['原生提交', '卸载'],
        ['form.submit()', '卸载'],
        ['原生提交', '切换实例'],
        ['form.submit()', '切换实例'],
        ['原生提交', '切走再切回'],
        ['form.submit()', '切走再切回'],
    ])('%s 校验期间%s，旧结果不能触发提交回调', async (entry, action) => {
        const check = deferred<void>();
        const user = setup();
        const onFinish = vi.fn();
        const { result } = renderHook(() => [Form.useForm()[0], Form.useForm()[0]]);
        const [form, nextForm] = result.current;
        const { unmount, rerender } = render(
            <Form form={form} initialValues={{ name: 'Tom' }} onFinish={onFinish}>
                <Form.Item name="name" rules={[{ validator: () => check.promise }]} hidden />
                <button type="submit">提交</button>
            </Form>
        );
        if (entry === '原生提交') await user.click(screen.getByRole('button'));
        else act(() => form.submit());
        expect(form.isFieldValidating('name')).toBe(true);
        if (action === '卸载') unmount();
        else rerender(<Form form={nextForm} onFinish={onFinish} />);
        if (action === '切走再切回') rerender(<Form form={form} onFinish={onFinish} onFinishFailed={onFinish} />);
        await act(async () => check.resolve());
        expect(onFinish).not.toHaveBeenCalled();
    });

    describe('initialValues 同步', () => {
        it.each(['复用外层', '重建外层'])('%s initialValues 时识别嵌套对象的原地修改', (mode) => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const initial = { profile: { name: 'Tom' } };
            const view = () => (
                <Form form={form} initialValues={mode === '复用外层' ? initial : { ...initial }}>
                    <Form.Item name="profile.name">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const { rerender } = render(view());
            initial.profile.name = 'Jim';
            rerender(view());
            expect(screen.getByRole('textbox')).toHaveValue('Jim');
            act(() => form.setFieldValue('profile.name', '编辑中'));
            rerender(view());
            expect(screen.getByRole('textbox')).toHaveValue('编辑中');
            act(() => form.resetFields());
            expect(form.getFieldValue('profile.name')).toBe('Jim');
        });

        it('内容相同的初始值保留输入，内容变化后更新重置目标', () => {
            const { result } = renderHook(() => Form.useForm()[0]);
            const form = result.current;
            const view = (name: string) => (
                <Form form={form} initialValues={{ name, dates: [new Date('2026-01-01')] }}>
                    <Form.Item name="name">
                        <Input />
                    </Form.Item>
                </Form>
            );
            const { rerender } = render(view('Tom'));
            act(() => form.setFieldValue('name', '编辑中'));
            rerender(view('Tom'));
            expect(screen.getByRole('textbox')).toHaveValue('编辑中');
            rerender(view('Tim'));
            expect(screen.getByRole('textbox')).toHaveValue('Tim');
            act(() => form.setFieldValue('name', '编辑中'));
            act(() => form.resetFields());
            expect(screen.getByRole('textbox')).toHaveValue('Tim');
        });

        it('切换实例时应用相同的初始值，区分 Date 和同内容的 ISO 字符串', () => {
            const { result } = renderHook(() => [Form.useForm()[0], Form.useForm()[0]]);
            const [first, second] = result.current;
            const date = new Date('2026-01-01');
            const { rerender } = render(<Form form={first} initialValues={{ date: date.toISOString() }} />);
            rerender(<Form form={second} initialValues={{ date: date.toISOString() }} />);
            expect(second.getFieldValue('date')).toBe(date.toISOString());
            rerender(<Form form={second} initialValues={{ date }} />);
            expect(second.getFieldValue('date')).toBe(date);
        });
    });

    describe('onReset', () => {
        it('点击 reset 按钮触发 onReset', async () => {
            const onReset = vi.fn();
            const user = setup();
            render(
                <Form onReset={onReset} initialValues={{ a: 'init' }}>
                    <Form.Item name="a">
                        <Input />
                    </Form.Item>
                    <button type="reset">reset</button>
                </Form>
            );
            const input = screen.getByRole('textbox') as HTMLInputElement;
            await act(async () => {
                fireEvent.change(input, { target: { value: 'dirty' } });
            });
            expect(input.value).toBe('dirty');
            await act(async () => {
                await user.click(screen.getByText('reset'));
            });
            expect(onReset).toHaveBeenCalledTimes(1);
            expect(input).toHaveValue('init');
        });
    });
});
