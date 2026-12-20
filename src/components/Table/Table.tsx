import React, { HTMLAttributes, useRef, useState } from 'react';
import { Pagination, type PaginationProps } from '../Pagination';
import styles from './table.module.less';
import { useIsomorphicLayoutEffect } from '../../internal/useIsomorphicLayoutEffect';

export interface TableColumn<T = Record<string, unknown>> {
    title: React.ReactNode;
    dataIndex?: keyof T;
    render?: (value: unknown, record: T, index: number) => React.ReactNode;
    width?: string | number;
    align?: 'left' | 'center' | 'right';
    fixed?: 'left' | 'right';
    style?: React.CSSProperties;
}

export interface TableProps {
    columns?: TableColumn[];
    dataSource?: Record<string, unknown>[];
    rowKey?: string | ((record: Record<string, unknown>) => string);
    striped?: boolean;
    showHeader?: boolean;
    rowClassName?: string | ((record: Record<string, unknown>, index: number) => string);
    onRow?: (record: Record<string, unknown>, index: number) => HTMLAttributes<HTMLTableRowElement>;
    loading?: boolean;
    emptyText?: React.ReactNode;
    scroll?: {
        x?: number | string;
        y?: number | string;
    };
    /** 分页配置；传入对象开启客户端分页，false 或缺省不分页（total 由 Table 内部按数据量计算，无需传入） */
    pagination?: false | Omit<PaginationProps, 'total'>;
    className?: string;
    style?: React.CSSProperties;
}

export const Table: React.FC<TableProps> = ({
    columns = [],
    dataSource = [],
    rowKey = 'key',
    striped = true,
    showHeader = true,
    rowClassName,
    onRow,
    loading = false,
    emptyText = '暂无数据',
    scroll,
    pagination,
    className,
    style,
}) => {
    // 分页状态：pagination.current / pagination.pageSize 受控时优先，否则走内部状态（初值取 default*）
    const paginated = pagination !== false && pagination !== undefined;
    const [innerPage, setInnerPage] = useState(() => (paginated ? (pagination.defaultCurrent ?? 1) : 1));
    const [innerPageSize, setInnerPageSize] = useState(() => (paginated ? (pagination.defaultPageSize ?? 10) : 10));
    const pageSize = paginated ? (pagination.pageSize ?? innerPageSize) : dataSource.length;
    const pageCount = Math.max(1, Math.ceil(dataSource.length / Math.max(1, pageSize)));
    const currentPage = paginated ? Math.min(pagination.current ?? innerPage, pageCount) : 1;
    const pageData = paginated ? dataSource.slice((currentPage - 1) * pageSize, currentPage * pageSize) : dataSource;
    const getRowKey = (record: Record<string, unknown>, index: number): string => {
        if (typeof rowKey === 'function') {
            return rowKey(record);
        }
        return (record[rowKey] as string) || String(index);
    };

    const getRowClassName = (record: Record<string, unknown>, index: number): string => {
        const classNames: string[] = [styles.row];
        if (striped && index % 2 === 1) {
            classNames.push(styles.striped);
        }
        if (rowClassName) {
            if (typeof rowClassName === 'function') {
                classNames.push(rowClassName(record, index));
            } else {
                classNames.push(rowClassName);
            }
        }
        return classNames.join(' ');
    };

    const renderCell = (column: TableColumn, record: Record<string, unknown>, index: number) => {
        const value = column.dataIndex ? record[column.dataIndex as string] : undefined;
        if (column.render) {
            return column.render(value, record, index);
        }
        return value as React.ReactNode;
    };

    const tableCls = [styles.table, loading && styles.loading, className].filter(Boolean).join(' ');

    const tableRef = useRef<HTMLTableElement>(null);
    const [offsets, setOffsets] = useState<number[]>([]);
    const firstRowKey = !showHeader && pageData.length ? getRowKey(pageData[0], 0) : undefined;
    const hasFixed = columns.some((column) => column.fixed);

    useIsomorphicLayoutEffect(() => {
        if (!hasFixed || (!showHeader && firstRowKey === undefined)) return;
        const row = tableRef.current?.rows[0];
        if (!row) return;

        // 自动表格布局会按内容和剩余空间重新分配列宽，不能直接累加 column.width。
        const left: number[] = [];
        const right: number[] = [];
        columns.forEach(({ fixed }, index) => {
            if (fixed === 'left') left.push(index);
            if (fixed === 'right') right.push(index);
        });
        right.reverse();
        if (left.length <= 1 && right.length <= 1) {
            setOffsets([]);
            return;
        }
        const measure = () => {
            const next: number[] = [];
            for (const indices of [left, right]) {
                let offset = 0;
                for (const index of indices) {
                    next[index] = offset;
                    offset += row.cells[index].offsetWidth;
                }
            }
            setOffsets((current) => (next.every((offset, i) => current[i] === offset) ? current : next));
        };
        measure();
        if (typeof ResizeObserver === 'undefined') {
            window.addEventListener('resize', measure);
            return () => window.removeEventListener('resize', measure);
        }
        const observer = new ResizeObserver(measure);
        for (const index of [...left, ...right]) observer.observe(row.cells[index]);
        return () => observer.disconnect();
    }, [columns, hasFixed, showHeader, firstRowKey]);

    const cellStyles = columns.map((column, index): React.CSSProperties => ({
        textAlign: column.align ?? 'left',
        ...column.style,
        ...(column.fixed && { position: 'sticky', [column.fixed]: offsets[index] ?? 0 }),
    }));

    const table = (
        <table ref={tableRef} className={tableCls} style={{ minWidth: scroll?.x }}>
            {showHeader && (
                <thead className={styles.thead}>
                    <tr className={styles.headerRow}>
                        {columns.map((column, index) => (
                            <th
                                key={index}
                                className={column.fixed ? `${styles.headerCell} ${styles.fixed}` : styles.headerCell}
                                style={{ width: column.width, ...cellStyles[index] }}
                            >
                                {column.title}
                            </th>
                        ))}
                    </tr>
                </thead>
            )}
            <tbody className={styles.tbody}>
                {dataSource.length === 0 ? (
                    <tr>
                        <td colSpan={columns.length} className={styles.emptyCell}>
                            <div className={styles.emptyContent}>
                                <svg className={styles.emptyIcon} viewBox="0 0 24 24" width="48" height="48">
                                    <path
                                        fill="currentColor"
                                        d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z"
                                    />
                                </svg>
                                <div>{emptyText}</div>
                            </div>
                        </td>
                    </tr>
                ) : (
                    pageData.map((record, index) => (
                        <tr
                            key={getRowKey(record, index)}
                            className={getRowClassName(record, index)}
                            {...onRow?.(record, index)}
                        >
                            {columns.map((column, colIndex) => (
                                <td
                                    key={colIndex}
                                    className={column.fixed ? `${styles.cell} ${styles.fixed}` : styles.cell}
                                    style={
                                        showHeader
                                            ? cellStyles[colIndex]
                                            : { width: column.width, ...cellStyles[colIndex] }
                                    }
                                >
                                    {renderCell(column, record, index)}
                                </td>
                            ))}
                        </tr>
                    ))
                )}
            </tbody>
        </table>
    );

    return (
        <div className={styles.wrapper} style={style}>
            {scroll || hasFixed ? (
                <div className={styles.scrollable} style={{ maxHeight: scroll?.y }}>
                    {table}
                </div>
            ) : (
                table
            )}
            {paginated && (
                <div className={styles.paginationWrapper}>
                    <Pagination
                        {...pagination}
                        total={dataSource.length}
                        current={currentPage}
                        pageSize={pageSize}
                        onChange={(page, size) => {
                            if (pagination.current === undefined) setInnerPage(page);
                            if (pagination.pageSize === undefined) setInnerPageSize(size);
                            pagination.onChange?.(page, size);
                        }}
                    />
                </div>
            )}
            {loading && (
                <div className={styles.loadingOverlay}>
                    <div className={styles.loadingSpinner}>
                        <svg viewBox="0 0 50 50" width="40" height="40">
                            <circle
                                cx="25"
                                cy="25"
                                r="20"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeDasharray="31.4 31.4"
                            />
                        </svg>
                    </div>
                </div>
            )}
        </div>
    );
};

Table.displayName = 'Table';
