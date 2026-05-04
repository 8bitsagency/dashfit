import { useState, useEffect } from 'react';
import { Search, Plus, Minus, Trash2, ShoppingCart, CheckCircle, X } from 'lucide-react';
import api from '../api/client';
import { formatGs } from '../utils/format';

export default function Sales() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientRuc, setClientRuc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const fetchProducts = (q = '') => {
    setLoading(true);
    const params = { limit: 100 };
    if (q) params.search = q;
    api.get('/products', { params })
      .then(({ data }) => setProducts(data.products || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProducts(); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProducts(search);
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      if (product.stock <= 0) return prev;
      return [...prev, {
        product_id: product.id,
        name: product.name,
        price: parseInt(product.sale_price),
        quantity: 1,
        stock: product.stock,
      }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.product_id !== productId) return item;
      const newQty = item.quantity + delta;
      if (newQty < 1 || newQty > item.stock) return item;
      return { ...item, quantity: newQty };
    }));
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(i => i.product_id !== productId));
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleSubmit = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      await api.post('/sales', {
        items: cart.map(({ product_id, quantity }) => ({ product_id, quantity })),
        payment_method: paymentMethod,
        invoice_number: invoiceNumber || null,
        client_name: clientName || null,
        client_ruc: clientRuc || null,
        member_id: null,
      });
      setCart([]);
      setInvoiceNumber('');
      setClientName('');
      setClientRuc('');
      setPaymentMethod('cash');
      setSuccess(true);
      fetchProducts(search);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      const msg = err.response?.data?.error || 'Error al procesar la venta';
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Punto de Venta</h1>
        <p className="text-gray-500">Selecciona productos y confirma la venta</p>
      </div>

      {success && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-2">
          <CheckCircle size={20} />
          <span className="font-medium">Venta registrada exitosamente</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Products */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSearch} className="bg-white rounded-xl p-4 shadow-sm mb-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar por nombre, código o código de barras..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-700">Buscar</button>
          </form>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            {loading ? (
              <div className="px-6 py-8 text-center text-gray-400">Cargando productos...</div>
            ) : products.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-400">No se encontraron productos</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 p-4">
                {products.filter(p => p.stock > 0).map(p => {
                  const inCart = cart.find(i => i.product_id === p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p)}
                      className={`relative text-left p-3 rounded-xl border-2 transition-all hover:shadow-md ${
                        inCart ? 'border-primary-400 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {inCart && (
                        <span className="absolute -top-2 -right-2 bg-primary-600 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                          {inCart.quantity}
                        </span>
                      )}
                      <p className="font-medium text-sm text-gray-800 truncate">{p.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{p.code || p.category || ''}</p>
                      <p className="text-sm font-bold text-primary-600 mt-1">{formatGs(p.sale_price)}</p>
                      <p className="text-xs text-gray-400">Stock: {p.stock}</p>
                    </button>
                  );
                })}
                {products.filter(p => p.stock <= 0).map(p => (
                  <div
                    key={p.id}
                    className="text-left p-3 rounded-xl border-2 border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
                  >
                    <p className="font-medium text-sm text-gray-500 truncate">{p.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{p.code || p.category || ''}</p>
                    <p className="text-sm font-bold text-gray-400 mt-1">{formatGs(p.sale_price)}</p>
                    <p className="text-xs text-red-400 font-medium">Sin stock</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Cart + Checkout */}
        <div>
          <div className="bg-white rounded-xl shadow-sm sticky top-4">
            <div className="px-4 py-3 border-b bg-gray-50 rounded-t-xl flex items-center gap-2">
              <ShoppingCart size={18} className="text-gray-600" />
              <h2 className="font-bold text-gray-700">Carrito</h2>
              {cart.length > 0 && (
                <span className="ml-auto text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full font-medium">
                  {cart.reduce((s, i) => s + i.quantity, 0)} items
                </span>
              )}
            </div>

            <div className="p-4">
              {cart.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Agrega productos al carrito</p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
                  {cart.map(item => (
                    <div key={item.product_id} className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{item.name}</p>
                        <p className="text-xs text-gray-400">{formatGs(item.price)} c/u</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateQuantity(item.product_id, -1)}
                          className="p-1 rounded hover:bg-gray-100 text-gray-500"><Minus size={14} /></button>
                        <span className="w-7 text-center text-sm font-medium">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product_id, 1)}
                          disabled={item.quantity >= item.stock}
                          className="p-1 rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30"><Plus size={14} /></button>
                      </div>
                      <p className="text-sm font-semibold text-gray-700 w-24 text-right">{formatGs(item.price * item.quantity)}</p>
                      <button onClick={() => removeFromCart(item.product_id)}
                        className="p-1 text-gray-400 hover:text-red-500"><X size={14} /></button>
                    </div>
                  ))}
                </div>
              )}

              {cart.length > 0 && (
                <>
                  <div className="border-t pt-3 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-gray-700">Total</span>
                      <span className="text-2xl font-black text-primary-600">{formatGs(total)}</span>
                    </div>
                  </div>

                  {/* Invoice data */}
                  <div className="space-y-3 mb-4 border-t pt-3">
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Datos de factura</p>
                    <input
                      type="text"
                      placeholder="Nombre del cliente"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                    <input
                      type="text"
                      placeholder="RUC / Cédula"
                      value={clientRuc}
                      onChange={(e) => setClientRuc(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Nro. Factura"
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>

                  {/* Payment method */}
                  <div className="mb-4 border-t pt-3">
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-2">Método de pago</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { value: 'cash', label: 'Efectivo' },
                        { value: 'card', label: 'Tarjeta' },
                        { value: 'transfer', label: 'Transferencia' },
                      ].map(m => (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => setPaymentMethod(m.value)}
                          className={`py-2 px-2 rounded-lg text-sm font-medium transition-colors ${
                            paymentMethod === m.value
                              ? 'bg-primary-600 text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Submit */}
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || cart.length === 0}
                    className="w-full py-3 bg-primary-600 text-white rounded-xl font-bold text-lg hover:bg-primary-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={20} />
                    {submitting ? 'Procesando...' : 'Confirmar Venta'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
