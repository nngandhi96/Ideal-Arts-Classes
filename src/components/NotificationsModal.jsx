import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { isSupabaseConfigured, announcementService } from '../lib/supabaseClient';

const DEFAULT_NOTIFICATIONS = [
  {
    id: 'default-1',
    title: '🔴 12वीं इतिहास: हड़प्पा सभ्यता लाइव क्लास',
    desc: 'Prof. Anand Kumar स्मार्ट बोर्ड पर लाइव हैं। तुरंत जुड़ें।',
    time: 'Today',
    priority: 'urgent',
    unread: true
  },
  {
    id: 'default-2',
    title: '📚 बिहार बोर्ड 2026: 50/50 OMR मॉडल सेट जारी',
    desc: 'नया हस्तलिखित PDF और OMR प्रैक्टिस सेट अब लाइब्रेरी में उपलब्ध है।',
    time: 'Yesterday',
    priority: 'normal',
    unread: true
  }
];

export function NotificationsModal({ onClose }) {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('ideal_admin_notices');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(n => ({
            id: n.id,
            title: n.title,
            desc: n.content,
            time: n.date || 'Just now',
            unread: n.priority === 'urgent'
          }));
        }
      }
    } catch {}
    return DEFAULT_NOTIFICATIONS;
  });

  useEffect(() => {
    const syncNotices = () => {
      try {
        const saved = localStorage.getItem('ideal_admin_notices');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setNotifications(parsed.map(n => ({
              id: n.id,
              title: n.title,
              desc: n.content,
              time: n.date || 'Just now',
              unread: n.priority === 'urgent'
            })));
          }
        }
      } catch {}
    };
    window.addEventListener('storage', syncNotices);
    return () => window.removeEventListener('storage', syncNotices);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let isMounted = true;
    async function fetchNotices() {
      try {
        const { data, error } = await announcementService.getAnnouncements('all');
        if (!isMounted || error || !data || data.length === 0) return;
        setNotifications(data.map(n => ({
          id: n.id,
          title: n.title,
          desc: n.message,
          time: n.created_at ? new Date(n.created_at).toLocaleDateString('en-IN') : 'Recent',
          unread: n.priority === 'urgent' || n.priority === 'high'
        })));
      } catch {}
    }
    fetchNotices();
    return () => { isMounted = false; };
  }, []);

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'rgba(0, 0, 0, 0.65)',
      backdropFilter: 'blur(4px)',
      zIndex: 85,
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div className="art-card animate-fade-in" style={{
        width: '100%',
        maxHeight: '90%',
        borderRadius: 20,
        background: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="var(--color-accent-teal)" />
            <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>
              Notifications
            </h3>
            <span style={{
              fontSize: 10,
              fontWeight: 700,
              background: '#EF4444',
              color: '#FFFFFF',
              padding: '1px 6px',
              borderRadius: 9999
            }}>
              {unreadCount > 0 ? `${unreadCount} New` : `${notifications.length} Total`}
            </span>
          </div>

          <button 
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: 4
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '12px 14px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notifications.map(n => (
            <div 
              key={n.id}
              style={{
                padding: '12px',
                borderRadius: 12,
                background: n.unread ? 'var(--color-accent-teal-tint)' : 'var(--bg-surface-subtle)',
                border: n.unread ? '1px solid rgba(13, 148, 136, 0.3)' : '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {n.title}
                </h4>
                <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>{n.time}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {n.desc}
              </p>
            </div>
          ))}
        </div>

        <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-accent-teal)',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Mark all as read
          </button>
        </div>
      </div>
    </div>
  );
}
