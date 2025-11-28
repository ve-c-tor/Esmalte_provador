import React, { useEffect, useState } from 'react';
import { ExternalLink, Loader2, ShoppingBag } from 'lucide-react';
import { RealProduct } from '../types';
import { findRealProducts } from '../services/geminiService';

interface RealProductsProps {
  colorName: string;
  colorDescription: string;
  colorHex: string;
}

const RealProducts: React.FC<RealProductsProps> = ({ colorName, colorDescription, colorHex }) => {
  const [products, setProducts] = useState<RealProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    setSearched(true);
    try {
      const results = await findRealProducts(colorName, colorDescription);
      setProducts(results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Auto fetch when component mounts or color changes
  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorName]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-sm border border-pink-100 min-h-[150px]">
        <Loader2 className="animate-spin text-primary mb-2" size={24} />
        <p className="text-sm text-gray-500">Buscando esmaltes reais...</p>
      </div>
    );
  }

  if (searched && products.length === 0) {
    return (
        <div className="p-4 bg-gray-50 rounded-xl text-center text-gray-500 text-sm">
            Nenhum produto específico encontrado. Tente buscar "{colorName}" no Google.
        </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
        <ShoppingBag size={16} />
        Produtos Encontrados
      </h3>
      <div className="grid gap-3">
        {products.map((product, idx) => (
          <a 
            key={idx}
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-lg hover:shadow-md transition-all hover:border-pink-200 group"
          >
            <div className="flex items-center gap-3 overflow-hidden">
               <div className="w-2 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: colorHex }}></div>
               <div className="min-w-0">
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{product.brand}</p>
                 <p className="text-sm font-medium text-gray-800 truncate group-hover:text-primary transition-colors">{product.title}</p>
               </div>
            </div>
            <ExternalLink size={16} className="text-gray-400 flex-shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );
};

export default RealProducts;
