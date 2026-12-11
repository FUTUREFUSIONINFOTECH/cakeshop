import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Minus, Package, Plus, RefreshCw, X } from 'lucide-react';
import { CatalogProduct, RawMaterialItem } from '../types/cakeshop';
import { SmartImage } from './SmartImage';
import { PaginationBar } from './PaginationBar';

interface ShopInventoryViewProps {
  products: CatalogProduct[];
  rawMaterials: RawMaterialItem[];
  contained?: boolean;
  onAddRawMaterial?: (material: RawMaterialItem) => void;
  onAdjustProductStock: (productId: string, delta: number) => void;
  onRestockRawMaterial: (materialId: string, addQty: number) => void;
  onAdjustRawMaterialStock?: (materialId: string, delta: number) => void;
}

const RAW_MATERIAL_UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'packs', 'boxes'];

export function ShopInventoryView({
  products,
  rawMaterials,
  contained = false,
  onAddRawMaterial,
  onAdjustProductStock,
  onRestockRawMaterial,
  onAdjustRawMaterialStock,
}: ShopInventoryViewProps) {
  const [section, setSection] = useState<'raw' | 'finished'>('raw');
  const [filterAlertOnly, setFilterAlertOnly] = useState(false);
  const [filterRawAlertOnly, setFilterRawAlertOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [rawPage, setRawPage] = useState(1);
  const [showAddRawModal, setShowAddRawModal] = useState(false);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const [rawName, setRawName] = useState('');
  const [rawUnit, setRawUnit] = useState('kg');
  const [rawSupplier, setRawSupplier] = useState('');
  const [rawCurrentStock, setRawCurrentStock] = useState('20');
  const [rawMinThreshold, setRawMinThreshold] = useState('8');

  const handleInventoryAddRawMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawName.trim() || !onAddRawMaterial) return;

    const currentStock = Math.max(0, Number(rawCurrentStock) || 0);
    const minThreshold = Math.max(1, Number(rawMinThreshold) || 5);
    const todayLabel = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const created: RawMaterialItem = {
      id: `RAW-${Date.now().toString().slice(-4)}`,
      name: rawName.trim(),
      unit: rawUnit,
      currentStock,
      minThreshold,
      supplier: rawSupplier.trim() || 'Direct Wholesale Supplier',
      lastRestocked: todayLabel,
    };

    onAddRawMaterial(created);
    setShowAddRawModal(false);
    setSection('raw');
    setRawName('');
    setRawUnit('kg');
    setRawSupplier('');
    setRawCurrentStock('20');
    setRawMinThreshold('8');
    setRawPage(1);
    setAddedToast(
      `"${created.name}" (${created.currentStock} ${created.unit} from ${created.supplier}) added to Raw Material Stock!`
    );
    setTimeout(() => setAddedToast(null), 4000);
  };

  const metrics = useMemo(() => {
    const totalUnits = products.reduce((s, p) => s + p.stockQty, 0);
    const reservedUnits = products.reduce((s, p) => s + p.reservedQty, 0);
    const lowStockProducts = products.filter((p) => p.stockQty <= 4).length;
    const lowRawMaterials = rawMaterials.filter((r) => r.currentStock <= r.minThreshold).length;
    return { totalUnits, reservedUnits, lowStockProducts, lowRawMaterials };
  }, [products, rawMaterials]);

  const filteredProducts = useMemo(() => {
    return filterAlertOnly ? products.filter((p) => p.stockQty <= 4) : products;
  }, [products, filterAlertOnly]);

  const filteredRawMaterials = useMemo(() => {
    return filterRawAlertOnly
      ? rawMaterials.filter((r) => r.currentStock <= r.minThreshold)
      : rawMaterials;
  }, [rawMaterials, filterRawAlertOnly]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  const rawPageSize = 6;
  const rawTotalPages = Math.max(1, Math.ceil(filteredRawMaterials.length / rawPageSize));
  const safeRawPage = Math.min(rawPage, rawTotalPages);
  const pagedRawMaterials = filteredRawMaterials.slice(
    (safeRawPage - 1) * rawPageSize,
    safeRawPage * rawPageSize
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-5">
        <div>
          <p className="text-xs font-medium text-[var(--t-muted)]">
            Purchased Kitchen Raw Materials, Suppliers & Ready Shelf Stock
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--t-text)]">
            Inventory & Stock Management
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {onAddRawMaterial && (
            <button
              type="button"
              onClick={() => setShowAddRawModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Raw Material</span>
            </button>
          )}
          <div className="inline-flex items-center p-1 bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-lg">
            <button
              type="button"
              onClick={() => setSection('raw')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                section === 'raw'
                  ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                  : 'text-[var(--t-text-secondary)]'
              }`}
            >
              Raw Materials ({rawMaterials.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('finished')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                section === 'finished'
                  ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                  : 'text-[var(--t-text-secondary)]'
              }`}
            >
              Finished Products Stock ({products.length})
            </button>
          </div>
        </div>
      </div>

      {addedToast && (
        <div
          style={{
            backgroundColor: 'var(--t-success-bg)',
            borderColor: 'var(--t-success-border)',
            color: 'var(--t-success-text)',
          }}
          className="border rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{addedToast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Raw Material Items</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[var(--t-text)]">
            {rawMaterials.length}
          </div>
        </div>
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Low Raw Materials</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-rose-600">
            {metrics.lowRawMaterials}
          </div>
        </div>
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Ready Stock Units</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[var(--t-text)]">
            {metrics.totalUnits}
          </div>
        </div>
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Pre-Booking Reserved</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-600">
            {metrics.reservedUnits}
          </div>
        </div>
      </div>

      {section === 'raw' ? (
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[var(--t-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--t-text)]">
              <Package className="w-4 h-4 text-[var(--t-primary)]" />
              <span>Bakery Raw Materials & Packaging Stock (Purchased from Suppliers)</span>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--t-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={filterRawAlertOnly}
                onChange={(e) => {
                  setFilterRawAlertOnly(e.target.checked);
                  setRawPage(1);
                }}
              />
              <span>Show low-stock raw materials only</span>
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--t-border)] bg-[var(--t-subtle)] text-xs font-medium text-[var(--t-text-secondary)]">
                  <th className="py-3 px-5">Raw Material / Ingredient</th>
                  <th className="py-3 px-4">Supplier / Vendor</th>
                  <th className="py-3 px-4 text-right">Current Stock</th>
                  <th className="py-3 px-4 text-right">Min Threshold</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Stock Adjust / Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--t-border)] text-sm">
                {pagedRawMaterials.map((mat) => {
                  const isLow = mat.currentStock <= mat.minThreshold;
                  return (
                    <tr key={mat.id} className="hover:bg-[var(--t-subtle)]">
                      <td className="py-3.5 px-5">
                        <div className="text-xs font-semibold text-[var(--t-text)]">{mat.name}</div>
                        <div className="text-[11px] text-[var(--t-muted)]">
                          {mat.id} · Last restocked {mat.lastRestocked}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--t-text-secondary)]">
                        {mat.supplier}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold ${
                          isLow ? 'text-rose-600' : 'text-[var(--t-text)]'
                        }`}
                      >
                        {mat.currentStock} {mat.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[var(--t-muted)]">
                        {mat.minThreshold} {mat.unit}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {mat.currentStock === 0 ? (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Reorder Soon
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            In Stock
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {onAdjustRawMaterialStock && (
                            <>
                              <button
                                type="button"
                                onClick={() => onAdjustRawMaterialStock(mat.id, -1)}
                                className="p-1.5 rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] cursor-pointer"
                                title={`Use 1 ${mat.unit} (-1)`}
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustRawMaterialStock(mat.id, 1)}
                                className="p-1.5 rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] cursor-pointer"
                                title={`Add 1 ${mat.unit} (+1)`}
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onRestockRawMaterial(mat.id, 10)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>+10 {mat.unit}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4">
            <PaginationBar
              page={safeRawPage}
              totalPages={rawTotalPages}
              totalItems={filteredRawMaterials.length}
              onPageChange={setRawPage}
            />
          </div>
        </div>
      ) : (
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[var(--t-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--t-text)]">
              <Package className="w-4 h-4 text-[var(--t-primary)]" />
              <span>Synchronized Finished Product Stock (Manage Catalog Items in Products & Add)</span>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--t-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={filterAlertOnly}
                onChange={(e) => {
                  setFilterAlertOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Show low/out-of-stock only</span>
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--t-border)] bg-[var(--t-subtle)] text-xs font-medium text-[var(--t-text-secondary)]">
                  <th className="py-3 px-5">Product & SKU</th>
                  <th className="py-3 px-4 text-right">Reserved</th>
                  <th className="py-3 px-4 text-right">Available Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Stock In / Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--t-border)] text-sm">
                {pagedProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-[var(--t-subtle)]">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={prod.imageUrl}
                          alt={prod.name}
                          fallbackType="product"
                          className="w-10 h-10 rounded-lg object-cover border border-[var(--t-border)] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--t-text)] truncate">
                            {prod.name}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--t-muted)]">
                            {prod.sku} · Barcode {prod.barcode}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[var(--t-text-secondary)]">
                      {prod.reservedQty}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[var(--t-text)]">
                      {prod.stockQty} units
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {prod.stockQty === 0 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Out of Stock
                        </span>
                      ) : prod.stockQty <= 4 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {prod.availability}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustProductStock(prod.id, -1)}
                          className="p-1.5 rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] cursor-pointer"
                          title="Stock Out (-1)"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustProductStock(prod.id, 1)}
                          className="p-1.5 rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)] cursor-pointer"
                          title="Stock In (+1)"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustProductStock(prod.id, 5)}
                          className="px-2.5 py-1 text-[11px] font-medium rounded bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                        >
                          +5 Batch
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4">
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredProducts.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Contained Add Raw Material Modal */}
      {showAddRawModal && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4`}
          role="dialog"
          aria-modal="true"
          aria-label="Add raw material to stock"
        >
          <form
            onSubmit={handleInventoryAddRawMaterial}
            className={`w-full max-w-lg ${
              contained ? 'max-h-[92%]' : 'max-h-[90vh]'
            } overflow-y-auto bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4 shadow-2xl`}
          >
            <div className="flex items-start justify-between border-b border-[var(--t-border)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--t-text)]">
                  Add Raw Material to Stock
                </h2>
                <p className="text-xs text-[var(--t-muted)]">
                  Track ingredients, dairy, cocoa, or packaging purchased from suppliers for baking
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRawModal(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Raw Material / Ingredient Name *
                </label>
                <input
                  type="text"
                  required
                  value={rawName}
                  onChange={(e) => setRawName(e.target.value)}
                  placeholder="e.g. Almond Flour, Madagascan Vanilla Extract, 500g Cake Boxes"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Supplier / Vendor Name *
                </label>
                <input
                  type="text"
                  required
                  value={rawSupplier}
                  onChange={(e) => setRawSupplier(e.target.value)}
                  placeholder="e.g. CocoaCraft Imports"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Measurement Unit *
                </label>
                <select
                  value={rawUnit}
                  onChange={(e) => setRawUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                >
                  {RAW_MATERIAL_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Purchased Stock Qty ({rawUnit}) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={rawCurrentStock}
                  onChange={(e) => setRawCurrentStock(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Min Reorder Threshold ({rawUnit}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={rawMinThreshold}
                  onChange={(e) => setRawMinThreshold(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--t-border)]">
              <button
                type="button"
                onClick={() => setShowAddRawModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
              >
                Save Raw Material
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
