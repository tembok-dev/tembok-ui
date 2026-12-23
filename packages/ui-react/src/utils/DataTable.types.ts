// DataTable.types.ts
import type { ReactNode } from "react";

export type TableColumnId = string;
export type RowId = string | number;

export type SortDirection = "asc" | "desc";
export interface TableSortState {
    columnId: TableColumnId;
    direction: SortDirection;
}

export type DataMode = "client" | "server";

export interface PaginationState {
    /** 0-based page index */
    pageIndex: number;
    /** rows per page */
    pageSize: number;
}

export interface TableColumn<TData> {
    id: TableColumnId;
    label: ReactNode;
    accessor?: (row: TData) => unknown;
    cell?: (ctx: {
        row: TData;
        value: unknown;
        rowIndex: number;
        column: TableColumn<TData>;
    }) => ReactNode;

    isPrimary?: boolean;
    /** Render body cells as native row headers, independently of the primary column. */
    rowHeader?: boolean;
    alwaysVisible?: boolean;
    defaultVisible?: boolean;

    sortable?: boolean;
    filterable?: boolean;
    format?: TableFormat | ((value: unknown, row: TData) => ReactNode);
    sortAccessor?: (row: TData) => string | number | Date;
    filterAccessor?: (row: TData) => unknown;
    matchesFilter?: (row: TData, query: string) => boolean;

    summaryLabel?: ReactNode;
    summaryValue?: (rows: TData[]) => ReactNode;

    /** Layout hints */
    width?: string | number;
    /** 🔹 New: minimum width to avoid crushed cells */
    minWidth?: string | number;
    align?: "left" | "center" | "right";
}

export interface DataTableProps<TData> {
    /** Rows to render (full dataset in client mode, one page in server mode). */
    data: TData[];
    density?: 'compact' | 'comfortable';
    naturalWidth?: boolean;
    columnVisibility?: Record<string, boolean>;
    enableSearch?: boolean;
    enableColumnFilters?: boolean;
    filters?: TableFilters;
    defaultFilters?: TableFilters;
    onFiltersChange?: (next: TableFilters) => void;
    summaryScope?: 'all' | 'filtered' | 'page';
    summary?: Record<string, ReactNode>;
    stickySummary?: boolean;
    maxHeight?: number | string;
    /** Accessible table name; visible by default. */
    caption?: ReactNode;
    captionHidden?: boolean;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    renderDetail?: (row: TData) => ReactNode;
    /** Retain collapsed details for DOM-based exports. Only rendered page rows are retained. */
    keepDetailsMounted?: boolean;
    canExpand?: (row: TData) => boolean;
    expandedRowIds?: RowId[];
    defaultExpandedRowIds?: RowId[];
    onExpansionChange?: (ids: RowId[]) => void;
    loading?: boolean;
    loadingText?: ReactNode;
    error?: ReactNode;
    /** Column definitions, including optional sortable/accessor/cell renderer. */
    columns: TableColumn<TData>[];

    /** Stable row identifier. Recommended for selection and reordered datasets. */
    getRowId?:  (row: TData, index: number) => RowId;
    /** Human-readable name for row selection and disclosure controls. Defaults to the row ID. */
    getRowLabel?: (row: TData) => string;
    onRowClick?: (row: TData) => void;

    /** --- Selection API (already done) --- */
    /** Show row-selection checkboxes. Disabled by default. */
    enableSelection?: boolean;
    selectedRowIds?: RowId[];
    defaultSelectedRowIds?: RowId[];
    onSelectionChange?: (payload: {
        selectedIds: RowId[];
        selectedRows: TData[];
    }) => void;

    /** --- Sorting API --- */
    /** Enable sortable headers for columns marked sortable. @defaultValue true */
    enableSorting?: boolean;
    /** Controlled sorting; null explicitly means unsorted. */
    sortState?: TableSortState | null;
    defaultSort?: TableSortState | null;
    onSortChange?: (state: TableSortState | null) => void;

    /** --- Data strategy + pagination --- */

    /**
     * client  → data is full dataset, table can sort + paginate locally.
     * server  → data is a single page, table only renders and emits page/sort changes.
     */
    dataMode?: DataMode;

    /** Enable pagination UI */
    enablePagination?: boolean;

    /** Controlled pagination (for server mode or advanced cases) */
    pagination?: PaginationState;

    /** Default pagination when uncontrolled */
    defaultPagination?: PaginationState;

    /**
     * Total items available.
     * - client mode: optional (falls back to data.length)
     * - server mode: should be provided so we can compute page count
     */
    totalItems?: number;

    onPaginationChange?: (state: PaginationState) => void;

    /** Text for the empty data state. Defaults to English. */
    emptyText?: string;
    /** Localizable pagination and row-control labels. */
    labels?: {
        previous?: string; next?: string; page?: string; of?: string; records?: string;
        expandRow?: (label: string) => string;
        collapseRow?: (label: string) => string;
        selectRow?: (label: string) => string;
    };

    /** Styles */
    className?: string;
    tableClassName?: string;
    headerClassName?: string;
    rowClassName?: string;
    cellClassName?: string;
}

export type TableFilters = { search?: string; columns?: Record<string, string> };
type NumberOptions = { precision?: number; locale?: string };
export type TableFormat =
  | ({ type: 'number'; unit?: string } & NumberOptions)
  | ({ type: 'currency'; currency: string } & NumberOptions)
  | ({ type: 'percent'; scale: 'fraction' | 'whole' } & NumberOptions)
  | ({ type: 'duration'; unit: 'millisecond' | 'second' | 'minute' | 'hour' | 'day' } & NumberOptions)
  | { type: 'date' | 'datetime'; locale?: string; options?: Intl.DateTimeFormatOptions }
  | { type: 'text' | 'status'; labels?: Record<string, string> };
