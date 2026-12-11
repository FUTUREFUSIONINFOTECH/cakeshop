import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Minus, Package, Plus, RefreshCw, X } from 'lucide-react';
import { CatalogProduct, RawMaterialItem } from '../types/cakeshop';
import { SmartImage } from './SmartImage';
import { PaginationBar } from './PaginationBar';
import { ImageUploadField, STUDIO_PRESET_IMAGES } from './ImageUploadField';

interface ShopInventoryViewProps {
  products: CatalogProduct[];
  rawMaterials: RawMaterialItem[];
  contained?: boolean;
  onAddProduct?: (product: CatalogProduct) => void;
  onAdjustProductStock: (productId: string, delta: number) => void;
  onRestockRawMaterial: (materialId: string, addQty: number) => void;
}

export function ShopInventoryView({
  products,
  rawMaterials,
  contained = false,
  onAddProduct,
  onAdjustProductStock,
  onRestockRawMaterial,
}: ShopInventoryViewProps) {
  const [section, setSection] = useState<'finished' | 'raw'>('finished');
  const [filterAlertOnly, setFilterAlertOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<CatalogProduct['category']>('Cakes');
  const [newFlavour, setNewFlavour] = useState('');
  const [newSku, setNewSku] = useState(`VC-INV-${Math.floor(100 + Math.random() * 899)}`);
  const [newBarcode, setNewBarcode] = useState(`8901${Math.floor(20 + Math.random() * 79)}`);
  const [newPrice500, setNewPrice500] = useState('590');
  const [newPrice1k, setNewPrice1k] = useState('1090');
  const [newStockQty, setNewStockQty] = useState('15');
  const [newImageUrl, setNewImageUrl] = useState(STUDIO_PRESET_IMAGES[0].url);

  const handleInventoryAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !onAddProduct) return;
    const p1 = Math.max(40, Number(newPrice500) || 490);
    const p2 = Math.max(p1, Number(newPrice1k) || Math.round(p1 * 1.8));
    const qty = Math.max(0, Number(newStockQty) || 0);

    const created: CatalogProduct = {
      id: `PRD-${Date.now().toString().slice(-4)}`,
      sku: newSku.trim() || `VC-INV-${products.length + 1}`,
      barcode: newBarcode.trim() || `8901${products.length + 21}`,
      name: newName.trim(),
      category: newCategory,
      shortDesc: `Added via Inventory · Fresh ${newFlavour || 'bakery'} batch.`,
      detailedDescription: `Crafted fresh and stocked into inventory by Velvet Crumb Patisserie.`,
      flavour: newFlavour.trim() || 'Signature House Blend',
      ingredients: 'Curated bakery ingredients & food-grade packaging.',
      servings: 'Pack / Standard Portion',
      shelfLife: '4 days refrigerated',
      storageInstructions: 'Keep sealed in dry or chilled shelf.',
      egglessAvailable: true,
      weights: [
        { label: '500 g / Pack', price: p1 },
        { label: '1 kg / Combo', price: p2 },
      ],
      originalPrice: Math.round(p2 * 1.15),
      rating: 4.9,
      prepHours: 2,
      stockQty: qty,
      reservedQty: 0,
      availability: qty === 0 ? 'Out of Stock' : qty <= 4 ? 'Low Stock' : 'Available',
      imageUrl: newImageUrl,
      tag: 'In Stock',
    };

    onAddProduct(created);
    setShowAddModal(false);
    setNewName('');
    setNewFlavour('');
    setNewImageUrl(STUDIO_PRESET_IMAGES[0].url);
    setPage(1);
    setAddedToast(`"${created.name}" (${qty} units) added to Inventory, Storefront & POS!`);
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

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedProducts = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-5">
        <div>
          <p className="text-xs font-medium text-[var(--t-muted)]">
            Synchronized Online + POS Counter Stock & Kitchen Raw Materials
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--t-text)]">
            Inventory & Stock Management
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {onAddProduct && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product to Stock</span>
            </button>
          )}
          <div className="inline-flex items-center p-1 bg-[var(--t-subtle)] border border-[var(--t-border)] rounded-lg">
            <button
              type="button"
              onClick={() => setSection('finished')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                section === 'finished'
                  ? 'bg-[var(--t-card)] text-[var(--t-text)] shadow-xs'
                  : 'text-[var(--t-text-secondary)]'
              }`}
            >
              Finished Products ({products.length})
            </button>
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
          <div className="text-xs text-[var(--t-muted)]">Ready Stock Units</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[var(--t-text)]">
            {metrics.totalUnits}
          </div>
        </div>
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Pre-Booking Reserved</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-[var(--t-text)]">
            {metrics.reservedUnits}
          </div>
        </div>
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Low Stock Products</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-600">
            {metrics.lowStockProducts}
          </div>
        </div>
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-4">
          <div className="text-xs text-[var(--t-muted)]">Low Raw Materials</div>
          <div className="mt-1 text-2xl font-mono font-semibold tabular-nums text-rose-600">
            {metrics.lowRawMaterials}
          </div>
        </div>
      </div>

      {section === 'finished' ? (
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[var(--t-border)] flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--t-text)]">
              <Package className="w-4 h-4 text-[var(--t-primary)]" />
              <span>Synchronized Finished Product Stock</span>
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
      ) : (
        <div className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--t-border)] bg-[var(--t-subtle)] text-xs font-medium text-[var(--t-text-secondary)]">
                  <th className="py-3 px-5">Ingredient / Packaging</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4 text-right">Current Stock</th>
                  <th className="py-3 px-4 text-right">Min Threshold</th>
                  <th className="py-3 px-5 text-right">Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--t-border)] text-sm">
                {rawMaterials.map((mat) => {
                  const isLow = mat.currentStock <= mat.minThreshold;
                  return (
                    <tr key={mat.id} className="hover:bg-[var(--t-subtle)]">
                      <td className="py-3.5 px-5">
                        <div className="text-xs font-semibold text-[var(--t-text)]">{mat.name}</div>
                        <div className="text-[11px] text-[var(--t-muted)]">
                          Last restocked {mat.lastRestocked}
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
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onRestockRawMaterial(mat.id, 10)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>+10 {mat.unit}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contained Add Product to Inventory Modal */}
      {showAddModal && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4`}
          role="dialog"
          aria-modal="true"
          aria-label="Add product to inventory"
        >
          <form
            onSubmit={handleInventoryAddProduct}
            className={`w-full max-w-2xl ${
              contained ? 'max-h-[92%]' : 'max-h-[90vh]'
            } overflow-y-auto bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4 shadow-2xl`}
          >
            <div className="flex items-start justify-between border-b border-[var(--t-border)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--t-text)]">
                  Add Product & Opening Inventory
                </h2>
                <p className="text-xs text-[var(--t-muted)]">
                  Creates SKU, barcode, photo & live stock across all 4 frames immediately
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Golden Sparkler Candle Set or Lotus Biscoff Jar Cake"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as CatalogProduct['category'])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                >
                  <option value="Cakes">Cakes</option>
                  <option value="Bakery Items">Bakery Items</option>
                  <option value="Party Supplies">Party Supplies</option>
                  <option value="Chocolates & Sweets">Chocolates & Sweets</option>
                  <option value="Party Combos">Party Combos</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Flavour / Variant Note
                </label>
                <input
                  type="text"
                  value={newFlavour}
                  onChange={(e) => setNewFlavour(e.target.value)}
                  placeholder="e.g. Caramel Biscuit / Metallic Gold"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  SKU Code
                </label>
                <input
                  type="text"
                  value={newSku}
                  onChange={(e) => setNewSku(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  POS Barcode
                </label>
                <input
                  type="text"
                  value={newBarcode}
                  onChange={(e) => setNewBarcode(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Base Pack / 500g Price (INR)
                </label>
                <input
                  type="number"
                  min={40}
                  value={newPrice500}
                  onChange={(e) => setNewPrice500(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Large Pack / 1kg Price (INR)
                </label>
                <input
                  type="number"
                  min={40}
                  value={newPrice1k}
                  onChange={(e) => setNewPrice1k(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Opening Stock Quantity (Units)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newStockQty}
                  onChange={(e) => setNewStockQty(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div className="sm:col-span-2">
                <ImageUploadField value={newImageUrl} onChange={setNewImageUrl} />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--t-border)]">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
              >
                Add Product & Sync Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
