import { useEffect, useState } from 'react';
import { Trash2, Mail, MailOpen } from 'lucide-react';
import api, { getErrorMessage } from '../../utils/api';

const formatWhen = (value) => new Date(value).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
});

const AdminMessages = () => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deleteId, setDeleteId] = useState(null);

    useEffect(() => {
        let active = true;
        api.get('/messages')
            .then((res) => active && setMessages(res.data.data || []))
            .catch((err) => active && setError(getErrorMessage(err, 'Could not load messages.')))
            .finally(() => active && setLoading(false));
        return () => { active = false; };
    }, []);

    const confirmDelete = async (id) => {
        try {
            await api.delete(`/messages/${id}`);
            setMessages((list) => list.filter((m) => m._id !== id));
            setDeleteId(null);
        } catch (err) {
            alert(getErrorMessage(err, 'Failed to delete message'));
        }
    };

    const toggleRead = async (msg) => {
        const isRead = !msg.isRead;
        setMessages((list) => list.map((m) => (m._id === msg._id ? { ...m, isRead } : m)));
        try {
            await api.patch(`/messages/${msg._id}`, { isRead });
        } catch {
            setMessages((list) => list.map((m) => (m._id === msg._id ? { ...m, isRead: !isRead } : m)));
        }
    };

    if (loading) return <div className="p-8">Loading messages…</div>;
    if (error) return <div className="p-8 text-red-600" role="alert">{error}</div>;

    const unread = messages.filter((m) => !m.isRead).length;

    return (
        <div>
            <h1 className="mb-8 text-3xl font-bold tracking-tight text-gray-900">
                Inbox {unread > 0 && <span className="ml-2 rounded-full bg-black px-3 py-1 align-middle text-sm text-white">{unread} new</span>}
            </h1>

            {messages.length === 0 ? (
                <div className="card p-16 text-center text-gray-400">No messages in inbox.</div>
            ) : (
                <ul className="space-y-4">
                    {messages.map((msg) => (
                        <li key={msg._id} className={`card p-5 ${msg.isRead ? '' : 'border-l-4 border-l-black'}`}>
                            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                                <div className="min-w-0 flex-1">
                                    <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
                                        <h2 className={`font-sans text-base ${msg.isRead ? 'font-medium' : 'font-bold'} text-gray-900`}>{msg.subject}</h2>
                                        <span className="font-mono text-xs text-gray-400">{formatWhen(msg.createdAt)}</span>
                                    </div>
                                    <p className="mb-3 text-sm text-gray-500">
                                        <span className="font-semibold text-gray-800">{msg.name}</span> · {msg.email}{msg.phone ? ` · ${msg.phone}` : ''}
                                    </p>
                                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-600">{msg.message}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
                                    <a href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`} className="text-gray-900 hover:underline">Reply</a>
                                    <button type="button" onClick={() => toggleRead(msg)} className="flex items-center gap-1 text-gray-500 hover:text-black" title={msg.isRead ? 'Mark as unread' : 'Mark as read'}>
                                        {msg.isRead ? <Mail size={15} aria-hidden="true" /> : <MailOpen size={15} aria-hidden="true" />}
                                        <span className="sr-only md:not-sr-only">{msg.isRead ? 'Unread' : 'Read'}</span>
                                    </button>
                                    {deleteId === msg._id ? (
                                        <span className="flex items-center gap-2">
                                            <span className="font-bold text-red-600">Delete?</span>
                                            <button type="button" onClick={() => confirmDelete(msg._id)} className="font-bold text-red-600 hover:underline">Yes</button>
                                            <button type="button" onClick={() => setDeleteId(null)} className="text-gray-400 hover:text-gray-600">No</button>
                                        </span>
                                    ) : (
                                        <button type="button" onClick={() => setDeleteId(msg._id)} className="text-gray-400 transition-colors hover:text-red-600" aria-label="Delete message">
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default AdminMessages;
