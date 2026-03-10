import React from 'react';
import { Package, ChevronRight } from 'lucide-react';
import { toBanglaNumber } from '../../utils';

export default function OrderHistory({ userData }: { userData: any }) {
  const orders = [
    { id: 'ORD-12345', date: '১০ মার্চ, ২০২৬', total: '১২৫০', status: 'Delivered' },
    { id: 'ORD-67890', date: '০৫ মার্চ, ২০২৬', total: '৮৯০', status: 'Processing' }
  ];

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold">অর্ডার ইতিহাস</h3>
      <div className="space-y-4">
        {orders.map((order, i) => (
          <div key={i} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Package className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-bold text-sm">{order.id}</p>
                <p className="text-xs text-gray-500">{order.date} • {toBanglaNumber(order.total)} টাকা</p>
                <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">{order.status}</span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </div>
        ))}
      </div>
    </div>
  );
}
