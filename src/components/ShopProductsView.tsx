import { useMemo, useState } from 'react';
import { Plus, Search, X, CheckCircle2 } from 'lucide-react';
import { CatalogProduct, ProductAvailability } from '../types/cakeshop';
import { formatINR } from '../utils/formatters';
import { SmartImage } from './SmartImage';
import { PaginationBar } from './PaginationBar';
import { ImageUploadField, STUDIO_PRESET_IMAGES } from './ImageUploadField';

interface ShopProductsViewProps {
  products: CatalogProduct[];
  contained?: boolean;
  onAddProduct: (product: CatalogProduct) => void;
  onUpdateAvailability: (productId: string, availability: ProductAvailability) => void;
}

export function ShopProductsView({
  products,
  contained = false,
  onAddProduct,
  onUpdateAvailability,
}: ShopProductsViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Add Product Form State
  const [name, setName] = useState('');
  const [sku, setSku] = useState(`VC-CAK-${Math.floor(100 + Math.random() * 899)}`);
  const [barcode, setBarcode] = useState(`8901${Math.floor(10 + Math.random() * 89)}`);
  const [prodCategory, setProdCategory] = useState<CatalogProduct['category']>('Cakes');
  const [flavour, setFlavour] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [servings, setServings] = useState('8–10 slices (1 kg)');
  const [price500g, setPrice500g] = useState('690');
  const [price1kg, setPrice1kg] = useState('1290');
  const [stockQty, setStockQty] = useState('12');
  const [eggless, setEggless] = useState(true);
  const [imageUrl, setImageUrl] = useState(STUDIO_PRESET_IMAGES[0].url);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.flavour.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, search, category]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSubmitNewProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const p1 = Math.max(50, Number(price500g) || 550);
    const p2 = Math.max(p1, Number(price1kg) || p1 * 2);
    const qty = Math.max(0, Number(stockQty) || 0);

    const created: CatalogProduct = {
      id: `PRD-${Date.now().toString().slice(-4)}`,
      sku: sku.trim() || `VC-NEW-${products.length + 1}`,
      barcode: barcode.trim() || `8901${products.length + 10}`,
      name: name.trim(),
      category: prodCategory,
      shortDesc: shortDesc.trim() || `Freshly crafted ${flavour || 'signature'} specialty.`,
      detailedDescription:
        shortDesc.trim() ||
        `Freshly prepared in-house by Velvet Crumb Patisserie with premium ingredients.`,
      flavour: flavour.trim() || 'Signature House Blend',
      ingredients: ingredients.trim() || 'Dairy cream, organic sugar, cocoa & natural flavouring.',
      servings: servings.trim() || '8–10 servings',
      shelfLife: '3 days refrigerated',
      storageInstructions: 'Keep chilled at 4°C before serving.',
      egglessAvailable: eggless,
      weights: [
        { label: '500 g / Pack', price: p1 },
        { label: '1 kg / Large', price: p2 },
      ],
      originalPrice: Math.round(p2 * 1.15),
      rating: 4.9,
      prepHours: 3,
      stockQty: qty,
      reservedQty: 0,
      availability: qty === 0 ? 'Out of Stock' : qty <= 4 ? 'Low Stock' : 'Available',
      imageUrl,
      tag: 'Newly Added',
    };

    onAddProduct(created);
    setShowAddForm(false);
    setName('');
    setFlavour('');
    setShortDesc('');
    setIngredients('');
    setImageUrl(STUDIO_PRESET_IMAGES[0].url);
    setToast(`Added "${created.name}" to Customer App, Website & POS Counter!`);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--t-border)] pb-5">
        <div>
          <p className="text-xs font-medium text-[var(--t-muted)]">
            Shared Storefront, Mobile App & POS Product Catalog ({products.length} items)
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--t-text)]">
            Products & Add Product
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {toast && (
        <div
          style={{
            backgroundColor: 'var(--t-success-bg)',
            borderColor: 'var(--t-success-border)',
            color: 'var(--t-success-text)',
          }}
          className="border rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            'All',
            'Cakes',
            'Bakery Items',
            'Party Supplies',
            'Chocolates & Sweets',
            'Party Combos',
          ].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-[var(--t-primary)] text-[var(--t-primary-text)]'
                  : 'bg-[var(--t-card)] border border-[var(--t-border)] text-[var(--t-text-secondary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search products or SKU..."
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[var(--t-card)] border border-[var(--t-border)] text-[var(--t-text)]"
          />
        </div>
      </div>

      {/* Paginated Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {paged.map((prod) => (
          <div
            key={prod.id}
            className="bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[4/3] bg-[var(--t-subtle)] overflow-hidden">
                <SmartImage
                  src={prod.imageUrl}
                  alt={prod.name}
                  fallbackType="product"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--t-muted)]">
                  <span>{prod.sku}</span>
                  <span>Stock: {prod.stockQty}</span>
                </div>
                <h3 className="text-sm font-semibold text-[var(--t-text)]">{prod.name}</h3>
                <p className="text-xs text-[var(--t-text-secondary)] line-clamp-2">
                  {prod.shortDesc}
                </p>
              </div>
            </div>

            <div className="px-4 pb-4 pt-2 border-t border-[var(--t-border)] flex items-center justify-between gap-2">
              <span className="text-sm font-mono font-semibold text-[var(--t-text)]">
                {formatINR(prod.weights[0]?.price ?? 0)}
              </span>
              <select
                value={prod.availability}
                onChange={(e) =>
                  onUpdateAvailability(prod.id, e.target.value as ProductAvailability)
                }
                className="px-2 py-1 text-[11px] rounded border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
              >
                <option value="Available">Available</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Pre-Booking Only">Pre-Booking Only</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      <PaginationBar
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      {/* Add Product Modal */}
      {showAddForm && (
        <div
          className={`${
            contained ? 'absolute inset-0 z-40' : 'fixed inset-0 z-50'
          } bg-black/50 flex items-center justify-center p-4`}
        >
          <form
            onSubmit={handleSubmitNewProduct}
            className={`w-full max-w-2xl ${
              contained ? 'max-h-[92%]' : 'max-h-[90vh]'
            } overflow-y-auto bg-[var(--t-card)] border border-[var(--t-border)] rounded-xl p-6 space-y-4 shadow-2xl`}
          >
            <div className="flex items-start justify-between border-b border-[var(--t-border)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--t-text)]">
                  Add Product to Catalog
                </h2>
                <p className="text-xs text-[var(--t-muted)]">
                  Syncs immediately across Customer App, Customer Website, POS & Inventory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="p-1 text-[var(--t-muted)] cursor-pointer"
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Pistachio Rose Tres Leches Cake"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Category
                </label>
                <select
                  value={prodCategory}
                  onChange={(e) =>
                    setProdCategory(e.target.value as CatalogProduct['category'])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                >
                  <option value="Cakes">Cakes</option>
                  <option value="Bakery Items">Bakery Items</option>
                  <option value="Chocolates & Sweets">Chocolates & Sweets</option>
                  <option value="Party Combos">Party Combos</option>
                  <option value="Party Supplies">Party Supplies</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Flavour
                </label>
                <input
                  type="text"
                  value={flavour}
                  onChange={(e) => setFlavour(e.target.value)}
                  placeholder="e.g. Roasted Pistachio & Rose"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  SKU
                </label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  POS Barcode
                </label>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  500 g / Pack Price (INR)
                </label>
                <input
                  type="number"
                  min={50}
                  value={price500g}
                  onChange={(e) => setPrice500g(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  1 kg / Large Price (INR)
                </label>
                <input
                  type="number"
                  min={50}
                  value={price1kg}
                  onChange={(e) => setPrice1kg(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Opening Stock Qty
                </label>
                <input
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Servings
                </label>
                <input
                  type="text"
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[var(--t-text-secondary)] mb-1">
                  Description & Ingredients
                </label>
                <input
                  type="text"
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  placeholder="Short description shown on storefront & app..."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
                />
              </div>

              {/* Image Upload Dropzone + URL + Studio Presets */}
              <div className="sm:col-span-2">
                <ImageUploadField value={imageUrl} onChange={setImageUrl} />
              </div>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[var(--t-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={eggless}
                  onChange={(e) => setEggless(e.target.checked)}
                />
                <span>Eggless option available for customers</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--t-border)]">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[var(--t-border)] text-[var(--t-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--t-primary)] text-[var(--t-primary-text)] cursor-pointer"
              >
                Save & Publish Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
