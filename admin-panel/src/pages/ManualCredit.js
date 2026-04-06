import React, { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000';

const s = {
    page: { padding: '30px', fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: '700px', margin: '0 auto' },
    title: { fontSize: '28px', fontWeight: '900', margin: '0 0 6px', color: '#000' },
    sub: { color: '#888', fontSize: '14px', fontWeight: '600', marginBottom: '30px' },
    label: { fontWeight: '800', fontSize: '13px', color: '#555', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '6px' },
    input: { width: '100%', height: '52px', border: '2px solid #E0E0E0', borderRadius: '12px', padding: '0 16px', fontSize: '15px', fontWeight: '600', boxSizing: 'border-box', outline: 'none', background: '#FAFAFA' },
    searchedUser: { background: '#F0FBE6', border: '2px solid #A1F480', borderRadius: '16px', padding: '20px', marginTop: '16px' },
    row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    badge: { background: '#000', color: '#fff', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '800' },
    coin: { fontSize: '26px', fontWeight: '900', color: '#000' },
    coinSub: { color: '#666', fontSize: '12px', fontWeight: '700' },
    formGroup: { marginBottom: '20px' },
    btn: { width: '100%', height: '58px', background: '#8B75F3', color: '#fff', border: 'none', borderRadius: '16px', fontSize: '18px', fontWeight: '900', cursor: 'pointer', marginTop: '8px' },
    resultBox: { borderRadius: '16px', padding: '20px', marginTop: '20px', textAlign: 'center', fontWeight: '800', fontSize: '16px' },
    error: { background: '#FFE5E5', color: '#C00', border: '2px solid #FFAAAA', borderRadius: '12px', padding: '14px', marginTop: '12px', fontWeight: '700' },
    presets: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' },
    presetBtn: { padding: '8px 16px', borderRadius: '20px', border: '2px solid #8B75F3', color: '#8B75F3', fontWeight: '800', cursor: 'pointer', fontSize: '13px', background: '#EDE9FF' },
};

const PRESETS = [49, 100, 200, 500, 1000];

export default function ManualCredit() {
    const [query, setQuery] = useState('');
    const [users, setUsers] = useState([]);
    const [selected, setSelected] = useState(null);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('Payment received');
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [searching, setSearching] = useState(false);
    const [crediting, setCrediting] = useState(false);
    const token = localStorage.getItem('adminToken');
    const headers = { Authorization: `Bearer ${token}` };

    const search = async () => {
        if (query.length < 2) return;
        setSearching(true); setUsers([]); setSelected(null); setResult(null); setError('');
        try {
            const res = await axios.get(`${API}/api/admin/users/search?q=${encodeURIComponent(query)}`, { headers });
            setUsers(res.data);
            if (res.data.length === 0) setError('No users found matching "' + query + '"');
        } catch (e) { setError(e.response?.data?.error || e.message); }
        finally { setSearching(false); }
    };

    const credit = async () => {
        if (!selected || !amount) return;
        setCrediting(true); setResult(null); setError('');
        try {
            const res = await axios.post(`${API}/api/admin/users/credit`, {
                userId: selected.id,
                amount: parseInt(amount),
                description: note || `Manual credit — Payment received`
            }, { headers });
            setResult(res.data);
            setSelected({ ...selected, points: res.data.newBalance });
            setAmount('');
        } catch (e) { setError(e.response?.data?.error || e.message); }
        finally { setCrediting(false); }
    };

    return (
        <div style={s.page}>
            <h2 style={s.title}>💰 Manual Credit</h2>
            <p style={s.sub}>Search a user by email or username, then add SubKo Coins after confirming payment.</p>

            {/* Search */}
            <div style={s.formGroup}>
                <label style={s.label}>Search User (Email or Username)</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                        style={{ ...s.input, flex: 1 }}
                        placeholder="e.g. john@email.com or @username"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && search()}
                    />
                    <button
                        onClick={search}
                        style={{ ...s.btn, width: '110px', height: '52px', borderRadius: '12px', fontSize: '14px', marginTop: 0 }}
                    >
                        {searching ? '...' : '🔍 Search'}
                    </button>
                </div>
            </div>

            {error && <div style={s.error}>{error}</div>}

            {/* Search results */}
            {users.length > 0 && !selected && (
                <div style={{ marginBottom: '20px' }}>
                    {users.map(u => (
                        <div key={u.id}
                            onClick={() => { setSelected(u); setUsers([]); setError(''); }}
                            style={{ background: '#FFF', border: '2px solid #EEE', borderRadius: '14px', padding: '16px 20px', marginBottom: '10px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                            <div>
                                <div style={{ fontWeight: '800', color: '#000', fontSize: '15px' }}>@{u.username}</div>
                                <div style={{ color: '#888', fontSize: '13px', marginTop: '2px' }}>{u.email}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontWeight: '900', fontSize: '18px', color: '#8B75F3' }}>{u.points} 🪙</div>
                                <div style={{ color: '#AAA', fontSize: '11px' }}>Select →</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Selected user card */}
            {selected && (
                <>
                    <div style={s.searchedUser}>
                        <div style={s.row}>
                            <div>
                                <div style={s.badge}>SELECTED USER</div>
                                <div style={{ fontWeight: '900', fontSize: '20px', marginTop: '10px' }}>@{selected.username}</div>
                                <div style={{ color: '#555', fontSize: '14px', marginTop: '2px' }}>{selected.email}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={s.coin}>{selected.points} 🪙</div>
                                <div style={s.coinSub}>Current Balance</div>
                                <button onClick={() => { setSelected(null); setQuery(''); }}
                                    style={{ marginTop: '8px', background: 'none', border: '1px solid #CCC', borderRadius: '8px', padding: '4px 10px', cursor: 'pointer', fontSize: '12px', color: '#888' }}>
                                    Change
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Amount */}
                    <div style={{ ...s.formGroup, marginTop: '24px' }}>
                        <label style={s.label}>Amount to Credit (SubKo Coins)</label>
                        <input
                            style={s.input}
                            type="number"
                            min="1"
                            placeholder="e.g. 100"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                        />
                        <div style={s.presets}>
                            {PRESETS.map(p => (
                                <button key={p} style={s.presetBtn} onClick={() => setAmount(String(p))}>
                                    +{p} 🪙
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Note */}
                    <div style={s.formGroup}>
                        <label style={s.label}>Payment Note (shown in transaction history)</label>
                        <input style={s.input} placeholder="e.g. UPI payment ₹49 received" value={note} onChange={e => setNote(e.target.value)} />
                    </div>

                    {/* Preview */}
                    {amount && parseInt(amount) > 0 && (
                        <div style={{ background: '#F5F0FF', border: '2px solid #8B75F3', borderRadius: '14px', padding: '16px 20px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between' }}>
                            <div>
                                <div style={{ fontWeight: '700', color: '#555', fontSize: '13px' }}>New balance after credit:</div>
                                <div style={{ fontSize: '22px', fontWeight: '900', color: '#8B75F3' }}>{selected.points + parseInt(amount)} 🪙</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontWeight: '700', color: '#555', fontSize: '13px' }}>Adding:</div>
                                <div style={{ fontSize: '22px', fontWeight: '900', color: '#22C55E' }}>+{amount} 🪙</div>
                            </div>
                        </div>
                    )}

                    <button style={s.btn} onClick={credit} disabled={crediting || !amount}>
                        {crediting ? 'Processing...' : `✅ Credit ${amount || '0'} 🪙 to @${selected.username}`}
                    </button>
                </>
            )}

            {/* Result */}
            {result && (
                <div style={{ ...s.resultBox, background: '#EDFCE5', color: '#1a7a00', border: '2px solid #A1F480' }}>
                    {result.message}<br />
                    <span style={{ fontSize: '14px', fontWeight: '700', color: '#555' }}>New balance: {result.newBalance} 🪙</span>
                </div>
            )}
        </div>
    );
}
