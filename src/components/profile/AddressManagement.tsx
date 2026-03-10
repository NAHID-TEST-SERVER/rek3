import React from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';

export default function AddressManagement({ userData }: { userData: any }) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold">ঠিকানা ব্যবস্থাপনা</h3>
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-4">
        {userData?.addresses?.map((addr: any, i: number) => (
          <div key={i} className="p-4 bg-gray-50 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-bold">{addr.label}</p>
                <p className="text-xs text-gray-500">{addr.fullAddress}</p>
              </div>
            </div>
            <button className="text-red-500 p-2">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <button className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm font-bold text-gray-500 flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" /> নতুন ঠিকানা যোগ করুন
        </button>
      </div>
    </div>
  );
}
