import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000';

const cardStyle = {
    border: '1px solid #e0e0e0', borderRadius: '12px', padding: '20px',
    marginBottom: '16px', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
};
const badgeStyle = (color) => ({
    display: 'inline-block', padding: '4px 10px', borderRadius: '20px',
    background: color, fontSize: '12px', fontWeight: '700', marginBottom: '8px'
});
const btnStyle = (color) => ({
    padding: '8px 18px', background: color, color: '#fff',
    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', marginRight: '8px'
});

export default function ReviewSubmissions() {
    const [submissions, setSubmissions] = useState([]);
    const [promotions,  setPromotions]  = useState([]);
    const [tab, setTab] = useState('submissions'); // 'submissions' | 'promotions'
    const [error, setError] = useState('');
    const token = localStorage.getItem('adminToken');
    const headers = { Authorization: `Bearer ${token}` };

    useEffect(() => {
        if (!token) return setError('Not authenticated');
        axios.get(`${API}/api/admin/submissions/pending`, { headers })
            .then(r => setSubmissions(r.data)).catch(e => setError(e.response?.data?.error || e.message));
        axios.get(`${API}/api/admin/promotions/pending`, { headers })
            .then(r => setPromotions(r.data)).catch(e => console.error(e));
    }, [token]);

    const approveSubmission = async (id) => {
        try {
            await axios.post(`${API}/api/admin/submissions/${id}/approve`, {}, { headers });
            setSubmissions(prev => prev.filter(s => s.id !== id));
            alert('✅ Submission approved and points credited!');
        } catch(e) { alert('Error: ' + (e.response?.data?.error || e.message)); }
    };

    const approvePromotion = async (id) => {
        try {
            await axios.post(`${API}/api/admin/promotions/${id}/approve`, {}, { headers });
            setPromotions(prev => prev.filter(p => p.id !== id));
            alert('✅ Promotion approved! Task created in task list.');
        } catch(e) { alert('Error: ' + (e.response?.data?.error || e.message)); }
    };

    const rejectPromotion = async (id) => {
        if (!window.confirm('Reject this promotion and refund 49 points?')) return;
        try {
            await axios.post(`${API}/api/admin/promotions/${id}/reject`, {}, { headers });
            setPromotions(prev => prev.filter(p => p.id !== id));
            alert('❌ Promotion rejected. 49 points refunded.');
        } catch(e) { alert('Error: ' + (e.response?.data?.error || e.message)); }
    };

    if (error) return <div style={{color:'red', padding:'20px'}}>{error}</div>;

    const tabStyle = (active) => ({
        padding: '10px 24px', cursor: 'pointer', fontWeight: '800', fontSize: '15px',
        borderBottom: active ? '3px solid #8B75F3' : '3px solid transparent',
        color: active ? '#8B75F3' : '#888', background: 'none', border: 'none', borderBottom: active ? '3px solid #8B75F3' : '3px solid transparent'
    });

    return (
        <div style={{ padding: '20px', fontFamily: 'system-ui, sans-serif', maxWidth: '900px', margin: '0 auto' }}>
            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #eee', marginBottom: '24px' }}>
                <button style={tabStyle(tab === 'submissions')} onClick={() => setTab('submissions')}>
                    Task Submissions {submissions.length > 0 && <span style={{background:'#FF5B5B',color:'#fff',borderRadius:'10px',padding:'1px 7px',fontSize:'11px',marginLeft:'6px'}}>{submissions.length}</span>}
                </button>
                <button style={tabStyle(tab === 'promotions')} onClick={() => setTab('promotions')}>
                    Channel Promotions {promotions.length > 0 && <span style={{background:'#FF5B5B',color:'#fff',borderRadius:'10px',padding:'1px 7px',fontSize:'11px',marginLeft:'6px'}}>{promotions.length}</span>}
                </button>
            </div>

            {tab === 'submissions' && (
                <div>
                    <h2 style={{margin:'0 0 16px',fontWeight:'900'}}>Pending Task Submissions</h2>
                    {submissions.length === 0 ? <p style={{color:'#888'}}>No pending submissions. 🎉</p> : submissions.map(sub => (
                        <div key={sub.id} style={cardStyle}>
                            <div style={badgeStyle('#A1F480')}>TASK SUBMISSION</div>
                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                                <div>
                                    <p style={{margin:'4px 0',fontWeight:'700'}}>👤 {sub.users?.username || sub.user_id}</p>
                                    <p style={{margin:'4px 0',color:'#666'}}>📋 Task: {sub.tasks?.title || sub.task_id}</p>
                                    <p style={{margin:'4px 0',color:'#666'}}>📅 {new Date(sub.created_at).toLocaleDateString()}</p>
                                </div>
                                <div style={{textAlign:'right'}}>
                                    {sub.screenshot_url && <a href={sub.screenshot_url} target="_blank" rel="noreferrer" style={{display:'block',marginBottom:'8px',color:'#8B75F3',fontWeight:'700'}}>📸 View Screenshot</a>}
                                    <button style={btnStyle('#22C55E')} onClick={() => approveSubmission(sub.id)}>✓ Approve</button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {tab === 'promotions' && (
                <div>
                    <h2 style={{margin:'0 0 16px',fontWeight:'900'}}>Pending Channel Promotions</h2>
                    {promotions.length === 0 ? <p style={{color:'#888'}}>No pending promotion requests. 🎉</p> : promotions.map(promo => (
                        <div key={promo.id} style={cardStyle}>
                            <div style={badgeStyle('#FFB4E4')}>CHANNEL PROMOTION</div>
                            <div>
                                <p style={{margin:'4px 0',fontWeight:'800',fontSize:'16px'}}>{promo.title}</p>
                                <p style={{margin:'4px 0',color:'#666'}}>👤 {promo.users?.username} ({promo.users?.email})</p>
                                <p style={{margin:'4px 0'}}>🔗 <a href={promo.video_url} target="_blank" rel="noreferrer" style={{color:'#8B75F3',fontWeight:'700'}}>{promo.video_url}</a></p>

                                {promo.mcq_question && (
                                    <div style={{background:'#f9f9f9',borderRadius:'10px',padding:'14px',marginTop:'12px'}}>
                                        <p style={{fontWeight:'800',margin:'0 0 8px'}}>❓ MCQ Question:</p>
                                        <p style={{margin:'0 0 10px',color:'#333'}}>{promo.mcq_question}</p>
                                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'}}>
                                            {(promo.mcq_options || []).map((opt, i) => (
                                                <div key={i} style={{
                                                    padding:'8px 12px', borderRadius:'8px',
                                                    background: opt === promo.mcq_answer ? '#EDFCE5' : '#fff',
                                                    border: `2px solid ${opt === promo.mcq_answer ? '#A1F480' : '#e0e0e0'}`,
                                                    fontWeight: opt === promo.mcq_answer ? '800' : '600',
                                                    color: opt === promo.mcq_answer ? '#1a7a00' : '#333'
                                                }}>
                                                    {String.fromCharCode(65+i)}. {opt} {opt === promo.mcq_answer && '✓'}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div style={{marginTop:'16px'}}>
                                    <button style={btnStyle('#22C55E')} onClick={() => approvePromotion(promo.id)}>✓ Approve & Create Task</button>
                                    <button style={btnStyle('#EF4444')} onClick={() => rejectPromotion(promo.id)}>✗ Reject & Refund 49pts</button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
