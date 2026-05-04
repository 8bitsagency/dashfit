import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, X, Save, AlertTriangle } from 'lucide-react';
import api from '../api/client';
import { formatGs } from '../utils/format';

const emptyProduct = { name: '', code: '', barcode: '', category: '', description: '', purchase_price: '', sale_price: '', stock: '', min_stock: '' };

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [total, setTotal] = useState(0);

  const fetchProducts = () => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    api.get('/products', { params })
      .then(({ data }) => { setProducts(data.products); setTotal(data.total); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProducts(); }, []);

  const handleCreate = () => {
    setEditing(null);
    setForm(emptyProduct);
    setShowForm(true);
  };

  const handleEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name, code: product.code || '', barcode: product.barcode || '',
      category: product.category || '', description: product.description || '',
      purchase_price: product.purchase_price || '', sale_price: product.sale_price || '',
      stock: product.stock || '', min_stock: product.min_stock || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`¿Desactivar "${product.name}"?`)) return;
    await api.delete(`/products/${product.id}`);
    fetchProducts();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {};
      for (const [key, val] of Object.entries(form)) {
        data[key] = val === '' ? null : (['purchase_price', 'sale_price', 'stock', 'min_stock'].includes(key) ? parseInt(val) || 0 : val);
      }
      if (editing) {
        await api.put(`/products/${editing.id}`, data);
      } else {
        await api.post('/products', data);
      }
      setShowForm(false);
      fetchProducts();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSearch = (e) => { e.preventDefault(); fetchProducts(); };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Inventario</h1>
          <p className="text-gray-500">{total} productos</p>
        </div>
        <button onClick={handleCreate}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2 self-start sm:self-auto">
          <Plus size={18} /> Nuevo Producto
        </button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="bg-white rounded-xl p-4 shadow-sm mb-6 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input type="text" placeholder="Buscar por nombre, código o código de barras..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
        </div>
        <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700">Buscar</button>
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Código</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Producto</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Categoría</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Costo</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Precio Venta</th>
              <th className="text-center px-6 py-3 text-xs font-medium text-gray-500 uppercase">Stock</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-400">Cargando...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-400">No hay productos</td></tr>
            ) : products.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-mono">{p.code || '-'}</td>
                <td className="px-6 py-4 text-sm font-medium">{p.name}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{p.category || '-'}</td>
                <td className="px-6 py-4 text-sm text-right text-gray-500">{formatGs(p.purchase_price)}</td>
                <td className="px-6 py-4 text-sm text-right font-semibold text-primary-600">{formatGs(p.sale_price)}</td>
                <td className="px-6 py-4 text-center">
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                    p.stock <= (p.min_stock || 0) ? 'bg-red-100 text-red-700' : 'bg-primary-100 text-primary-700'
                  }`}>
                    {p.stock <= (p.min_stock || 0) && <AlertTriangle size={12} />}
                    {p.stock}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(p)} className="text-gray-500 hover:text-blue-600 p-1"><Edit size={16} /></button>
                    <button onClick={() => handleDelete(p)} className="text-gray-500 hover:text-red-600 p-1"><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50 rounded-t-xl">
              <h2 className="text-lg font-bold">{editing ? 'Editar Producto' : 'Nuevo Producto'}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-200 rounded-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                <input value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Código</label>
                  <input value={form.code} onChange={(e) => setForm(prev => ({ ...prev, code: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Código de Barras</label>
                  <input value={form.barcode} onChange={(e) => setForm(prev => ({ ...prev, barcode: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                <input value={form.category} onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))}
                  placeholder="Ej: Suplementos, Bebidas, Ropa..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Precio Compra (Gs)</label>
                  <input type="number" value={form.purchase_price} onChange={(e) => setForm(prev => ({ ...prev, purchase_price: e.target.value }))} min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Precio Venta (Gs) *</label>
                  <input type="number" value={form.sale_price} onChange={(e) => setForm(prev => ({ ...prev, sale_price: e.target.value }))} required min="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock Actual</label>
                  <input type="number" value={form.stock} onChange={(e) => setForm(prev => ({ ...prev, stock: e.target.value }))} min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stock Mínimo</label>
                  <input type="number" value={form.min_stock} onChange={(e) => setForm(prev => ({ ...prev, min_stock: e.target.value }))} min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" disabled={saving}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2">
                  <Save size={18} /> {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
