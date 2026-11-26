import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../utils/api';
import { formatDay, toIsoDay } from '../../utils/format';

const byStart = (a, b) => toIsoDay(a.from).localeCompare(toIsoDay(b.from));

const RoomDatesManager = ({ room, onClose, onSave }) => {
    const [loading, setLoading] = useState(false);

    // State clones to edit live
    const [unavailableDates, setUnavailableDates] = useState(() => [...(room.unavailableDates || [])].sort(byStart));
    // New Block Form
    const [newBlock, setNewBlock] = useState({ from: '', to: '', notes: '' });

    const handleSave = async () => {
        try {
            setLoading(true);
            const payload = unavailableDates.map(({ from, to, notes }) => ({ from: toIsoDay(from) || from, to: toIsoDay(to) || to, notes: notes || '' }));
            await api.put(`/rooms/${room._id}`, { unavailableDates: payload });
            onSave(); // Refreshes room list in parent
        } catch (err) {
            alert(getErrorMessage(err, 'Failed to update blocked dates.'));
        } finally {
            setLoading(false);
        }
    };

    // --- Block Handlers ---
    const addBlock = () => {
        if (!newBlock.from || !newBlock.to) return alert("Select dates");
        if (newBlock.from > newBlock.to) return alert("The end date must be on or after the start date");
        setUnavailableDates([...unavailableDates, { ...newBlock }].sort(byStart));
        setNewBlock({ from: '', to: '', notes: '' });
    };

    const removeBlock = (index) => {
        setUnavailableDates(unavailableDates.filter((_, i) => i !== index));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-gray-100 pb-4">
                    <div>
                        <h2 className="text-2xl font-bold font-serif">{room.name}</h2>
                        <p className="text-gray-500 text-sm">Block dates when this room can't be booked (maintenance, private use…)</p>
                    </div>
                    <button onClick={onClose} aria-label="Close" className="p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto bg-gray-50 flex-1">
                    
                    {/* BLOCKED DATES */}
                    <div className="space-y-6">
                            <div className="bg-white p-5 rounded-xl border border-gray-200">
                                <h3 className="font-bold mb-4 text-gray-900">Add Blocked Range</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">From Date</label>
                                        <input type="date" value={newBlock.from} onChange={e => setNewBlock({...newBlock, from: e.target.value})} className="input-field mt-1 w-full" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">To Date</label>
                                        <input type="date" value={newBlock.to} onChange={e => setNewBlock({...newBlock, to: e.target.value})} className="input-field mt-1 w-full" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Reason/Notes</label>
                                        <input type="text" maxLength={200} placeholder="e.g. Maintenance (only visible to admins)" value={newBlock.notes} onChange={e => setNewBlock({...newBlock, notes: e.target.value})} className="input-field mt-1 w-full" />
                                    </div>
                                </div>
                                <button onClick={addBlock} className="mt-4 flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-md hover:bg-black transition text-sm">
                                    <Plus size={16} /> Add Block
                                </button>
                            </div>

                            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-semibold">
                                        <tr>
                                            <th className="px-4 py-3">From Date</th>
                                            <th className="px-4 py-3">To Date</th>
                                            <th className="px-4 py-3">Notes</th>
                                            <th className="px-4 py-3 text-right">Remove</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {unavailableDates.map((u, i) => (
                                            <tr key={i}>
                                                <td className="px-4 py-3 font-medium">{formatDay(u.from)}</td>
                                                <td className="px-4 py-3 font-medium">{formatDay(u.to)}</td>
                                                <td className="px-4 py-3 text-gray-500">{u.notes || '-'}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <button onClick={() => removeBlock(i)} className="text-red-500 hover:text-red-700 p-1" aria-label="Remove this blocked range"><Trash2 size={16} /></button>
                                                </td>
                                            </tr>
                                        ))}
                                        {unavailableDates.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-gray-400">No blocked dates.</td></tr>}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 bg-white flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-2 rounded-md text-gray-600 font-medium hover:bg-gray-100">Cancel</button>
                    <button onClick={handleSave} disabled={loading} className="btn-primary px-8 rounded-md">
                        {loading ? 'Saving...' : 'Save Blocked Dates'}
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default RoomDatesManager;
