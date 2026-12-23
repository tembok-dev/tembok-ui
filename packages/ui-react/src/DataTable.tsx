// DataTable.tsx
import type { ReactNode } from "react";
import { Fragment, useEffect, useId, useMemo, useState } from "react";
import type {
  DataTableProps,
  TableColumn,
  RowId,
  TableSortState,
  DataMode,
  PaginationState,
} from "./utils/DataTable.types";
import { formatter, numeric } from './utils/tableFormat';
import type { TableFilters } from './utils/DataTable.types';
export type { TableFilters, TableFormat } from './utils/DataTable.types';
import { Button } from "./Button";

export type {
  DataTableProps,
  TableColumn,
  RowId,
  TableSortState,
  DataMode,
  PaginationState,
} from "./utils/DataTable.types";

const DEFAULT_COLUMN_MIN_WIDTH = 120;

function getCellValue<T>(row: T, column: TableColumn<T>): unknown {
  if (column.accessor) return column.accessor(row);
  const key = column.id as keyof T;
  const value = row[key];
  if (typeof value === "function") return undefined;
  return value;
}

function getSortValue<T>(row: T, column: TableColumn<T>): string | number {
  const raw = column.sortAccessor ? column.sortAccessor(row) : getCellValue(row, column);
  if (!column.sortAccessor && raw != null && typeof column.format === 'object') {
    if (column.format.type === 'date' || column.format.type === 'datetime') return new Date(raw as string).getTime();
    if (numeric(column)) return Number(raw);
  }
  if (raw == null) return "";
  if (typeof raw === "number") return raw;
  if (raw instanceof Date) return raw.getTime();
  return String(raw);
}

const DEFAULT_PAGINATION: PaginationState = {
  pageIndex: 0,
  pageSize: 20,
};


/**
 * DataTable — generic table with sorting, selection and optional pagination.
 *
 * - `data`: array of rows (`TData`)
 * - `columns`: column config (id, label, optional accessor/cell, width, align)
 * - Selection: `enableSelection` + `onSelectionChange`
 * - Sorting (client): `enableSorting`, `defaultSort` or controlled `sortState`
 * - Pagination: `enablePagination` + `dataMode="client" | "server"` and
 *   optional `pagination` / `totalItems` / `onPaginationChange`
 *
 * Basic usage:
 * const columns = [
 *   { id: "name", label: "Name", isPrimary: true },
 *   { id: "email", label: "Email" },
 * ];
 *
 * <DataTable
 *   data={rows}
 *   columns={columns}
 *   getRowId={(row) => row.id}
 *   enableSorting
 *   enablePagination
 *   dataMode="client"
 *   onRowClick={(row) => openDetail(row)}
 * />;
 */


/**
 * Accessible data table with optional sorting, row selection and pagination.
 * Client-side pagination defaults to 20 rows per page; pass getRowId for stable selection.
 * Enable selection with enableSelection. Localize footer text via labels/emptyText.
 * @example
 * <DataTable data={rows} columns={[{id: 'name', label: 'Name', sortable: true}]}
 *   getRowId={row => row.id} enableSelection enablePagination />
 */
export function DataTable<TData>(props: DataTableProps<TData>) {
  const {
    data,
    columns,
    emptyText = 'No data to display.',
    labels,
    getRowId,
    onRowClick,

    enableSelection,
    selectedRowIds,
    defaultSelectedRowIds,
    onSelectionChange,

    enableSorting = true,
    sortState,
    defaultSort = null,
    onSortChange,

    dataMode = "client",
    enablePagination,
    pagination,
    defaultPagination = DEFAULT_PAGINATION,
    totalItems,
    onPaginationChange,

    className,
    tableClassName,
    headerClassName,
    rowClassName,
    cellClassName,
  } = props;

  const mode: DataMode = dataMode;

  const wrapperClassName = ["tmbk-theme tmbk-datatable", className]
    .filter(Boolean)
    .join(" ");
  const tableCls = ["tmbk-datatable__table", tableClassName]
    .filter(Boolean)
    .join(" ");
  const headCls = ["tmbk-datatable__head", headerClassName]
    .filter(Boolean)
    .join(" ");

  const visibleColumns = useMemo(() => columns.filter(c =>
    c.alwaysVisible || (props.columnVisibility?.[c.id] ?? c.defaultVisible ?? true)
  ), [columns, props.columnVisibility]);
  const formats = useMemo(() => new Map(visibleColumns.map(c => [c.id, formatter(c)])), [visibleColumns]);
  const primaryColumnId = visibleColumns.find(c => c.isPrimary)?.id ?? visibleColumns[0]?.id;
  const natural = props.naturalWidth ?? props.density === 'compact';
  const columnCount = visibleColumns.length + Number(!!enableSelection) + Number(!!props.renderDetail);
  const detailPrefix = useId();
  const [localExpanded, setExpanded] = useState<RowId[]>(props.defaultExpandedRowIds ?? []);
  const expanded = new Set(props.expandedRowIds ?? localExpanded);
  function toggleDetail(id: RowId) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    if (props.expandedRowIds === undefined) setExpanded([...next]);
    props.onExpansionChange?.([...next]);
  }

  // --- rows with IDs ---

  const rawRows = useMemo(
    () =>
      data.map((row, index) => ({
        row,
        rowId: getRowId ? getRowId(row, index) : (index as RowId),
      })),
    [data, getRowId],
  );

  // --- sorting state ---

  const [internalSort, setInternalSort] = useState<TableSortState | null>(
    () => defaultSort,
  );
  const currentSort = sortState !== undefined ? sortState : internalSort;

  function setSort(next: TableSortState | null) {
    if (sortState === undefined) setInternalSort(next);
    onSortChange?.(next);
  }

  function handleHeaderClick(column: TableColumn<TData>) {
    if (!enableSorting || !column.sortable) return;
    if (!column.id) return;

    if (!currentSort || currentSort.columnId !== column.id) {
      setSort({ columnId: column.id, direction: "asc" });
    } else if (currentSort.direction === "asc") {
      setSort({ columnId: column.id, direction: "desc" });
    } else {
      setSort(null);
    }
  }

  const [localFilters, setLocalFilters] = useState<TableFilters>(props.defaultFilters ?? {});
  const filters = props.filters ?? localFilters;
  function changeFilters(next: TableFilters) {
    if (!props.filters) setLocalFilters(next);
    props.onFiltersChange?.(next);
    if (enablePagination && currentPagination.pageIndex) goToPage(0);
  }
  const filteredRows = useMemo(() => {
    if (mode === 'server') return rawRows;
    const search = filters.search?.trim().toLocaleLowerCase();
    const active = visibleColumns.filter(c => c.filterable !== false && filters.columns?.[c.id]?.trim());
    if (!search && !active.length) return rawRows;
    function text(row: TData, c: TableColumn<TData>) {
      const value = c.filterAccessor ? c.filterAccessor(row) : getCellValue(row, c);
      return String(value ?? '').toLocaleLowerCase();
    }
    return rawRows.filter(({row}) =>
      (!search || visibleColumns.some(c => c.filterable !== false && text(row,c).includes(search))) &&
      active.every(c => {
        const query = filters.columns![c.id].trim();
        return c.matchesFilter ? c.matchesFilter(row, query) : text(row,c).includes(query.toLocaleLowerCase());
      }));
  }, [filters, mode, rawRows, visibleColumns]);

  const sortedRows = useMemo(() => {
    if (!currentSort || mode === "server") return filteredRows;

    const sortCol = columns.find((c) => c.id === currentSort.columnId);
    if (!sortCol) return filteredRows;

    const sorted = [...filteredRows].sort((a, b) => {
      const av = getSortValue(a.row, sortCol);
      const bv = getSortValue(b.row, sortCol);
      if (av < bv) return -1;
      if (av > bv) return 1;
      return 0;
    });

    if (currentSort.direction === "desc") sorted.reverse();
    return sorted;
  }, [filteredRows, currentSort, columns, mode]);

  // --- pagination state ---

  const [internalPagination, setInternalPagination] =
    useState<PaginationState>(() => defaultPagination);

  const currentPagination = pagination ?? internalPagination;

  const effectiveTotalItems =
    mode === "client"
      ? sortedRows.length
      : totalItems ?? sortedRows.length;

  const pageCount =
    enablePagination && effectiveTotalItems > 0
      ? Math.max(1, Math.ceil(effectiveTotalItems / currentPagination.pageSize))
      : 1;

  const clampedPageIndex = Math.min(
    currentPagination.pageIndex,
    pageCount - 1,
  );

  function setPaginationState(next: PaginationState) {
    if (!pagination) setInternalPagination(next);
    onPaginationChange?.(next);
  }

  function goToPage(newIndex: number) {
    const clamped = Math.max(0, Math.min(newIndex, pageCount - 1));
    if (clamped === clampedPageIndex) return;
    setPaginationState({ ...currentPagination, pageIndex: clamped });
  }

  function nextPage() {
    goToPage(clampedPageIndex + 1);
  }

  function prevPage() {
    goToPage(clampedPageIndex - 1);
  }

  const pageRows = useMemo(() => {
    if (!enablePagination) return sortedRows;

    if (mode === "server") {
      return sortedRows;
    }

    const start = clampedPageIndex * currentPagination.pageSize;
    const end = start + currentPagination.pageSize;
    return sortedRows.slice(start, end);
  }, [sortedRows, enablePagination, mode, clampedPageIndex, currentPagination]);

  // --- selection ---

  const [internalSelected, setInternalSelected] = useState<Set<RowId>>(
    () => new Set(defaultSelectedRowIds ?? []),
  );

  const selectedSet = useMemo<Set<RowId>>(() => {
    if (selectedRowIds) return new Set(selectedRowIds);
    return internalSelected;
  }, [selectedRowIds, internalSelected]);

  useEffect(() => {
    if (!selectedRowIds && defaultSelectedRowIds) {
      setInternalSelected(new Set(defaultSelectedRowIds));
    }
  }, [defaultSelectedRowIds, selectedRowIds]);

  function emitSelectionChange(next: Set<RowId>) {
    const ids = Array.from(next);
    const selectedRows = rawRows
      .filter((r) => next.has(r.rowId))
      .map((r) => r.row);
    onSelectionChange?.({ selectedIds: ids, selectedRows });
  }

  function updateSelection(next: Set<RowId>) {
    if (!selectedRowIds) setInternalSelected(next);
    emitSelectionChange(next);
  }

  function toggleRowSelection(rowId: RowId) {
    const next = new Set(selectedSet);
    if (next.has(rowId)) next.delete(rowId);
    else next.add(rowId);
    updateSelection(next);
  }

  const visibleIds = pageRows.map((r) => r.rowId);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

  function toggleAllVisible() {
    const next = new Set<RowId>(selectedSet);
    if (allVisibleSelected) {
      visibleIds.forEach((id) => next.delete(id));
    } else {
      visibleIds.forEach((id) => next.add(id));
    }
    updateSelection(next);
  }

  // --- render ---

  const scope = props.summaryScope ?? 'filtered';
  const summaryRows = scope === 'page' ? pageRows : scope === 'all' ? rawRows : filteredRows;
  const showSummary = !!props.summary || ((mode === 'client' || scope === 'page') &&
    visibleColumns.some(c => c.summaryLabel != null || c.summaryValue));
  const totals = useMemo(() => showSummary ? summaryRows.map(r => r.row) : [], [summaryRows, showSummary]);
  const filterInput = (column?: TableColumn<TData>) => {
    const name = column && (typeof column.label === 'string' ? column.label : column.id);
    return <input type="search" className="tmbk-table-filter"
      aria-label={column ? 'Filter ' + name : 'Search table'} placeholder={column ? 'Filter' : 'Search'}
      value={(column ? filters.columns?.[column.id] : filters.search) ?? ''}
      onChange={e => changeFilters(column
        ? {...filters, columns:{...filters.columns, [column.id]:e.target.value}}
        : {...filters, search:e.target.value})} />;
  };

  return (
    <div className={wrapperClassName} data-density={props.density} aria-busy={props.loading}>
      {props.enableSearch && filterInput()}
      {/* Scrollable region: header + rows */}
      <div className="tmbk-datatable__scroll" style={props.maxHeight != null ? {maxHeight:props.maxHeight, overflowY:'auto'} : undefined}>
        <div className="tmbk-datatable__scroll-hint" />

        <table className={tableCls} aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']}>
          {props.caption != null && <caption className={props.captionHidden ? 'tmbk-datatable__caption--hidden' : 'tmbk-datatable__caption'}>{props.caption}</caption>}
          <thead className={headCls}>
            <tr>
              {props.renderDetail && <th aria-label="Details" />}
              {enableSelection && (
                <th className="tmbk-datatable__header-cell tmbk-datatable__cell--select">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    aria-checked={
                      someVisibleSelected ? "mixed" : allVisibleSelected
                    }
                    aria-label="Select all rows on this page"
                    onChange={toggleAllVisible}
                  />
                </th>
              )}

              {visibleColumns.map((column) => {
                const isPrimary = column.id === primaryColumnId;
                const isSorted =
                  !!currentSort && currentSort.columnId === column.id;
                const sortDir = isSorted ? currentSort!.direction : undefined;
                const sortable = enableSorting && column.sortable;

                const headerClasses = [
                  "tmbk-datatable__header-cell",
                  isPrimary && "tmbk-datatable__header-cell--primary",
                  sortable && "tmbk-datatable__header-cell--sortable",
                ]
                  .filter(Boolean)
                  .join(" ");

                const style: React.CSSProperties = {
                  width: column.width as any,
                  minWidth:
                    (column.minWidth as any) ??
                    (natural ? 0 : DEFAULT_COLUMN_MIN_WIDTH),
                  textAlign: column.align ?? (numeric(column) ? "right" : "left"),
                  fontVariantNumeric: numeric(column) ? 'tabular-nums' : undefined,
                };

                return (
                  <th
                    key={column.id}
                    className={headerClasses}
                    style={style}
                    aria-sort={sortable ? (sortDir === "asc" ? "ascending" : sortDir === "desc" ? "descending" : "none") : undefined}
                  >
                    <span className="tmbk-datatable__header-label">
                      {sortable ? <button type="button" className="tmbk-datatable__sort-button" onClick={() => handleHeaderClick(column)}>{column.label}</button> : column.label}
                      {sortable && (
                        <span className="tmbk-datatable__sort-indicator">
                          {isSorted ? (sortDir === "asc" ? "↑" : "↓") : ""}
                        </span>
                      )}
                    </span>
                    {props.enableColumnFilters && column.filterable && filterInput(column)}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {props.loading || props.error != null || pageRows.length === 0 ? (
              <tr>
                <td
                  className="tmbk-datatable__empty"
                  colSpan={columnCount}
                >
                  {props.loading ? props.loadingText ?? 'Loading…' : props.error ?? emptyText}
                </td>
              </tr>
            ) : (
              pageRows.map(({ row, rowId }, rowIndex) => {
                const expandable = !!props.renderDetail && (props.canExpand?.(row) ?? true);
                const open = expandable && expanded.has(rowId);
                const mountDetail = expandable && (open || props.keepDetailsMounted);
                const rowLabel = props.getRowLabel?.(row) ?? String(rowId);
                const detailId = detailPrefix + '-' + encodeURIComponent(String(rowId));
                const clickable = !!onRowClick;
                const isSelected = selectedSet.has(rowId);

                const rowClasses = [
                  "tmbk-datatable__row",
                  rowClassName,
                  clickable && "tmbk-datatable__row--clickable",
                  isSelected && "tmbk-datatable__row--selected",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <Fragment key={rowId}>
                  <tr
                    className={rowClasses}
                    data-retained-stripe={props.keepDetailsMounted ? rowIndex % 2 === 0 : undefined}
                    onClick={
                      clickable ? event => {
                        if (event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
                        if ((event.target as Element).closest('button,a,input,textarea,select,label,[contenteditable],[role="button"]')) return;
                        onRowClick?.(row);
                      } : undefined
                    }
                  >
                    {props.renderDetail && <td className="tmbk-table-detail-toggle">
                      {expandable && <button type="button" aria-expanded={open} aria-controls={mountDetail ? detailId : undefined}
                        aria-label={open ? labels?.collapseRow?.(rowLabel) ?? 'Collapse ' + rowLabel
                          : labels?.expandRow?.(rowLabel) ?? 'Expand ' + rowLabel} onClick={() => toggleDetail(rowId)}>
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14">
                          <path d="M5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                        </svg>
                      </button>}
                    </td>}
                    {enableSelection && (
                      <td
                        className="tmbk-datatable__cell tmbk-datatable__cell--select"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          aria-label={labels?.selectRow?.(rowLabel) ?? 'Select row ' + rowLabel}
                          onChange={() => toggleRowSelection(rowId)}
                        />
                      </td>
                    )}

                    {visibleColumns.map((column) => {
                      const value = getCellValue(row, column);
                      const isPrimary = column.id === primaryColumnId;

                      let content: ReactNode;
                      if (column.cell) {
                        content = column.cell({
                          row,
                          value,
                          rowIndex,
                          column,
                        });
                      } else {
                        const display = formats.get(column.id);
                        content = value == null ? null : display ? display(value, row) : value as ReactNode;
                      }

                      const cellClasses = [
                        "tmbk-datatable__cell",
                        isPrimary && "tmbk-datatable__cell--primary",
                        cellClassName,
                      ]
                        .filter(Boolean)
                        .join(" ");

                      const style: React.CSSProperties = {
                        textAlign: column.align ?? (numeric(column) ? "right" : "left"),
                  fontVariantNumeric: numeric(column) ? 'tabular-nums' : undefined,
                        minWidth:
                          (column.minWidth as any) ??
                          (natural ? 0 : DEFAULT_COLUMN_MIN_WIDTH),
                      };

                      const Cell = column.rowHeader ? 'th' : 'td';
                      return (
                        <Cell key={column.id} scope={column.rowHeader ? 'row' : undefined} className={cellClasses} style={style}>
                          {content}
                        </Cell>
                      );
                    })}
                  </tr>
                  {mountDetail && <tr id={detailId} hidden={!open} className="tmbk-datatable__detail-row"><td className="tmbk-datatable__detail-cell" colSpan={columnCount}>{props.renderDetail?.(row)}</td></tr>}
                  </Fragment>
                );
              })
            )}
          </tbody>
          {showSummary && !props.loading && props.error == null && <tfoot data-sticky={props.stickySummary}>
            <tr>
              {props.renderDetail && <td />}
              {enableSelection && <td />}
              {visibleColumns.map(c => <td key={c.id} className="tmbk-datatable__cell"
                style={{textAlign:c.align ?? (numeric(c) ? 'right' : 'left'), minWidth:c.minWidth ?? 0}}>
                {props.summary ? props.summary[c.id] : c.summaryValue ? c.summaryValue(totals) : c.summaryLabel}
              </td>)}
            </tr>
          </tfoot>}
        </table>
      </div>

      {enablePagination && (
        <div className="tmbk-datatable__footer">
          <span className="tmbk-datatable__footer-text">
            {labels?.page ?? 'Page'} {clampedPageIndex + 1} {labels?.of ?? 'of'} {pageCount}
            {effectiveTotalItems > 0 && (
              <span className="tmbk-datatable__footer-meta">
                {" "}
                · {effectiveTotalItems} {labels?.records ?? 'records'}
              </span>
            )}
          </span>
          <div className="tmbk-datatable__footer-actions">
            <Button
              intent="neutral"
              size="sm"
              disabled={clampedPageIndex === 0}
              onClick={prevPage}
            >
              {labels?.previous ?? 'Previous'}
            </Button>
            <Button
              intent="neutral"
              size="sm"
              disabled={clampedPageIndex >= pageCount - 1}
              onClick={nextPage}
            >
              {labels?.next ?? 'Next'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
